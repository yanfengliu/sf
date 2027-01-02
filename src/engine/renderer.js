import * as THREE from 'three';
import { Pass, built, compiled, linked, rt, SHLIGHT, GAIN } from './common.js';
import { Sky, SKY_SAMPLE, BANDS, DISC, AERIAL, LUX } from './sky.js';
import { Shadows, SHADOW } from './shadows.js';
import { FINE, nearby } from './macro.js';
import { frame } from './materials.js';
import { SEALIGHT } from './sea.js';
import { FIELD, fogU } from './fogfield.js';
import { Columns } from './columns.js';
import { Afar } from './afar.js';
import { WallMask } from './occlusion.js';
import { teach } from './batch.js';

// Reconstruct positions from the reversed floating-point depth buffer.
export const VIEW = /* glsl */`
uniform sampler2D tDepth; uniform vec4 uProj; uniform vec2 uDz; uniform mat3 uCamRot; uniform vec3 uCam; uniform vec2 uRes; uniform float uFrame;
float linZ(float d) { return uDz.x / (d + uDz.y); }
vec3 rayAt(vec2 uv) { vec2 n = uv * 2.0 - 1.0; return uCamRot * vec3((n.x + uProj.z) / uProj.x, (n.y + uProj.w) / uProj.y, -1.0); }
vec3 viewAt(vec2 uv, float Z) { vec2 n = uv * 2.0 - 1.0; return vec3((n.x + uProj.z) / uProj.x, (n.y + uProj.w) / uProj.y, -1.0) * Z; }
`;
// The packed surface data of one pixel (see writeG in materials.js). A: square root of albedo, flag. B: normal, roughness, metal. C: motion, aux, occlusion.
export const GBUF = /* glsl */`uniform highp usampler2D tG;
uvec4 gAt(vec2 uv) { ivec2 s = textureSize(tG, 0); return texelFetch(tG, clamp(ivec2(uv * vec2(s)), ivec2(0), s - 1), 0); }
vec2 gOct(uvec4 q) { return vec2(q.y & 4095u, (q.y >> 12) & 4095u) / 4095.0 * 2.0 - 1.0; }
vec4 gA(uvec4 q) { return vec4(vec3(q.x & 255u, (q.x >> 8) & 255u, (q.x >> 16) & 255u) / 255.0, float(q.x >> 24)); }
vec4 gB(uvec4 q) { float m = float((q.w >> 8) & 4095u); return vec4(gOct(q), float(q.w & 255u) / 255.0, (q.x >> 24) == 1u ? m / 64.0 : m / 4095.0); }
vec4 gC(uvec4 q) { float a = float(q.w >> 20) / 4095.0; return vec4(unpackHalf2x16(q.z), a * a * 64.0, float(q.y >> 24) / 255.0); }
`;
export const AO_AT = /* glsl */`uniform sampler2D tAO;
// Ambient occlusion is half resolution: blend the four nearest values that lie at this pixel's own depth.
float aoAt(float Z) { vec2 r = vec2(textureSize(tAO, 0)); if (r.x > uRes.x - 0.5) return textureLod(tAO, vUv, 0.0).r; vec2 p = vUv * r - 0.5, f = fract(p), b = floor(p); float s = 0.0, w = 0.0;
  for (int i = 0; i < 4; i++) { vec2 c = vec2(i & 1, i >> 1), q = (b + c + 0.5) / r; float z = linZ(textureLod(tDepth, (floor(q * uRes) + 0.5) / uRes, 0.0).r); vec2 m = mix(1.0 - f, f, c); float k = (m.x * m.y + 0.02) * (exp(-abs(z - Z) / (0.015 * Z + 0.02)) + 1e-4); s += textureLod(tAO, q, 0.0).r * k; w += k; } return s / w; }
`;
// For pictures from very near (macro.js): neighbours of the half-size corner shade count while they lie within eight pixels of the same depth, not within centimetres.
const AO_NEAR = AO_AT.replace('0.015 * Z + 0.02', '16.0 * Z / (uProj.y * uRes.y)'), FACET = /* glsl */`
      // The facet a pixel lies on, from the depths around it: on each axis the side that goes on in a straight line.
      float depthAt(ivec2 o) { return texelFetch(tDepth, clamp(ivec2(gl_FragCoord.xy) + o, ivec2(0), ivec2(uRes) - 1), 0).r; }
      vec3 facetAt(float d, vec3 p, vec3 N) {
        vec4 a = vec4(depthAt(ivec2(-1, 0)), depthAt(ivec2(1, 0)), depthAt(ivec2(0, -1)), depthAt(ivec2(0, 1))), b = vec4(depthAt(ivec2(-2, 0)), depthAt(ivec2(2, 0)), depthAt(ivec2(0, -2)), depthAt(ivec2(0, 2))), off = abs(2.0 * a - b - d); vec2 px = 1.0 / uRes;
        vec3 x = off.x < off.y ? p - rayAt(vUv - vec2(px.x, 0.0)) * linZ(a.x) : rayAt(vUv + vec2(px.x, 0.0)) * linZ(a.y) - p, y = off.z < off.w ? p - rayAt(vUv - vec2(0.0, px.y)) * linZ(a.z) : rayAt(vUv + vec2(0.0, px.y)) * linZ(a.w) - p, n = cross(x, y); float l = length(n); if (!(l > 0.0)) return N; n /= l; return dot(n, p) > 0.0 ? -n : n; }
      // contact() from the camera and in the measure of the picture: a few cells of the fine map long inside its ball, as far as usual outside.
      float contactNear(vec3 rel, vec3 F, vec3 L, float Z, float cell, float ns) {
        float px = 2.0 * Z / (uProj.y * uRes.y), in_ = step(1e-9, cell), len = mix(min(0.12 + Z * 0.012, 0.9), cell * 8.0, in_), th = mix(0.05 + len * 0.35, len, in_), eps = mix(0.004 * Z + 0.004, 3.0 * px, in_); mat3 T = transpose(uCamRot); vec3 a = T * (rel + F * mix(0.01, 2.0 * px, in_)), b = T * L * len;
        for (int i = 0; i < 10; i++) { vec3 p = a + b * (float(i) + ns) / 10.0; if (p.z > -0.004) return 1.0; vec2 uv = vec2((-p.x / p.z) * uProj.x - uProj.z, (-p.y / p.z) * uProj.y - uProj.w) * 0.5 + 0.5; if (uv.x < 0.0 || uv.y < 0.0 || uv.x > 1.0 || uv.y > 1.0) return 1.0; float dz = -p.z - linZ(textureLod(tDepth, uv, 0.0).r); if (dz > eps && dz < th) return 0.0; } return 1.0; }`, NEAR_AT = /* glsl */`
        // Hair is lifted by six millimetres: light gets that far into it, and strands do not shade themselves.
        vec3 rel = ray * Z, F = facetAt(d, rel, N), lift = hair ? N * 0.001 + L * 0.006 : vec3(0.0), threefold = vec3(1.0); float cell = fineCell(rel);`;
const PIX = new THREE.Matrix3(), DIR = new THREE.Vector3(), halton = (i, b) => { let f = 1, r = 0; while (i > 0) { f /= b; r += f * (i % b); i = Math.floor(i / b); } return r; };

// Glass whose shader can ask the fine maps of pictures from very near and does not do so yet, see EITHER in macro.js.
const farGlass = m => !!m?.fragmentShader?.includes('#ifdef NEARBY') && m.defines?.NEARBY === undefined;
export class Engine {
  constructor(canvas, { shadowSize = 2048 } = {}) {
    const r = this.r = new THREE.WebGLRenderer({ canvas, antialias: false, alpha: false, depth: false, stencil: false, powerPreference: 'high-performance', reversedDepthBuffer: true });
    r.debug.checkShaderErrors = !!import.meta.env?.DEV || /[?&](still|shaders|check)\b/.test(location.search); // asking after errors stops the page once for every shader; tools/shaders.mjs does it before anything is published
    // Three recreates its capabilities and extension cache when the context returns.
    const setup = () => {
      const gl = r.getContext();
      r.capabilities.maxTextures = gl.getParameter(gl.MAX_COMBINED_TEXTURE_IMAGE_UNITS); // the program can sample in both stages
      teach(r); // enable draw IDs and instanced groups before compiling any grouped shaders
    };
    setup(); r.domElement.addEventListener('webglcontextrestored', setup);
    r.capabilities.getMaxAnisotropy(); // the answer is kept; asked later, it would wait for everything the card has been given by then
    // Remember WebGL's defaults before the first partial texture upload. Looking them up
    // mid-frame would wait for the driver to finish the work already queued.
    { const gl = r.getContext(); for (const k of [gl.UNPACK_ROW_LENGTH, gl.UNPACK_SKIP_PIXELS, gl.UNPACK_SKIP_ROWS]) r.state.pixelStorei(k, 0); }
    r.autoClear = false; r.outputColorSpace = THREE.LinearSRGBColorSpace; r.toneMapping = THREE.NoToneMapping; r.sortObjects = false; r.info.autoReset = false;
    this.camera = new THREE.PerspectiveCamera(50, 1, 0.12, 600000); this.opaque = new THREE.Scene(); this.casters = new THREE.Scene(); this.forward = new THREE.Scene(); this.water = new THREE.Scene();
    { const add = this.forward.add; this.forward.add = (...list) => { let glass = false; for (const o of list) o.traverse(({ material: m }) => { if (m?.isRawShaderMaterial && m.fragmentShader.includes('FOGGY')) (m.defines ??= {}).FOGGY = ''; if (this.close && farGlass(m)) glass = true; }); const it = add.apply(this.forward, list); if (glass) (this.baking ??= []).push(this.closeGlass().catch(e => console.error('[engine]', e))); return it; }; } /* what is drawn after the fog bank fades in it by itself */ this.scenes = [this.opaque, this.casters, this.forward, this.water]; for (const s of this.scenes) s.matrixWorldAutoUpdate = false; // what moves writes its own matrixWorld; everything else is placed once, see settle()
    this.sky = new Sky(r); this.shadows = new Shadows(r, shadowSize, (this.afar = new Afar(this)).u); this.frameNo = 0; this.scale = 1; this.jitter = true; this.first = true; this.debug = 0;
    const v = this.view = { tDepth: { value: null }, uProj: { value: new THREE.Vector4() }, uDz: { value: new THREE.Vector2() }, uCamRot: { value: new THREE.Matrix3() }, uCam: frame.uCam, uRes: { value: new THREE.Vector2() }, uFrame: { value: 0 } };
    const none = new THREE.DataTexture(new Uint32Array(4), 1, 1, THREE.RGBAIntegerFormat, THREE.UnsignedIntType); none.internalFormat = 'RGBA32UI'; none.needsUpdate = true; this.g = { tG: { value: none } }; /* whole numbers from the start: whatever draws before the first frame would be refused otherwise */ const S = this.sky, sk = { tSky: S.u.tSky, uSun: S.u.uSun, uSunCol: S.u.uSunCol, uSunE: S.u.uSunE, uTime: S.u.uTime, uAir: S.u.uAir, uCloud: S.u.uCloud, uNoon: S.u.uNoon, uCloudAt: S.u.uCloudAt, uPale: S.u.uPale }; this.skyU = sk; this.plain = S.plain;
    this.pPick = new Pass(VIEW + GBUF + `in vec2 vUv; out vec4 o; uniform vec2 uAt, uStep; void main() { vec2 at = uAt + (floor(gl_FragCoord.xy) - 1.0) * uStep; float d = textureLod(tDepth, at, 0.0).r; vec3 r = rayAt(at); float L = length(r), t = d <= 0.0 ? 0.0 : linZ(d) * L, w = r.y < -1e-4 && uCam.y > 1.0 ? (uCam.y - 0.95) * L / -r.y : 0.0; float k = gA(gAt(at)).a; o = vec4(t > 0.0 && w > 0.0 ? min(t, w) : max(t, w), t > 0.0 && (w <= 0.0 || t < w) && k > 0.5 && k < 1.5 ? 1.0 : 0.0, 0, 1); }`, { ...this.view, ...this.g, uAt: { value: new THREE.Vector2() }, uStep: { value: new THREE.Vector2() } }, { name: 'pick' });
    this.ambient = { uSH: { value: S.sh }, uGroundCol: { value: new THREE.Vector3(0.11, 0.105, 0.095) } };
    this.hooks = { lightDefs: 'vec4 mirror(vec3 p, vec3 n, vec3 d, float far, float ns) { return vec4(0.0); }\n', lightAmbient: '', uniforms: {} }; this.sets = []; this.overlays = []; this.glows = []; /* whatever only shines at night and draws itself: shore lights, strings of lamps */
    this.leaf = { value: new THREE.Vector4(1.0, 1.06, 0.97, 0.97) }; this.crown = { value: new THREE.Vector4(0.028, 0.05, 4, 5) }; // both fitted to drone photographs of the crooked block under an overcast sky
    this.nearby = nearby(); // the fine maps of the sun's shade, for whatever lights itself: see macro.js
    this.exposure = { uExposure: { value: 1 }, uAuto: { value: 1 }, uEV: { value: 0 }, uKey: { value: new THREE.Vector4(-1.8, 0.3, 0.8, -2.12) }, uLocal: { value: new THREE.Vector2(0, 0) } /* brightness by region: see local.js */, uOne: { value: 0 } /* one colour for deep shade, see develop() */ }; this.keyed = 0.103; this.white = 0; /* by day the lens may open by so many stops until something in the picture is white, see pAdapt */ this.shade = 0.55; this.dark = 0.40; // the average share of daylight that a street scene sends back; how far eyes open for a scene in the shade (0 not at all, 1 until it looks as bright as one in the sun)
    this.street = 52 * LUX; this.warmth = 0.70; this.contrast = [2.0, 1.6]; /* by day and by night */ this.lampCol = new THREE.Vector3(1.52, 0.90, 0.45); // light on an average street at night, and its colour
    this.shift = { value: 1 }; this.room = { value: 0 }; this.inside = null; // shift: how much brighter pictures are kept than in the last frame
    this.build();
  }
  build() {
    const v = this.view, g = this.g;
    // near: for pictures from very near (macro.js). There the reach follows the picture, three times as far among leaves, and is walked in more steps over up to half of its height. A horizon found at the end of the reach fades into the surface itself and not into nothing, so near ones stay deep.
    const corners = near => new Pass(VIEW + GBUF + /* glsl */`
      in vec2 vUv; out vec4 o; uniform float uAoR, uThin, uEven; // uThin: how much of a horizon is forgotten when the picture behind it drops back, so that a rail or a twig shades like a rail and not like a wall
      // Ground-truth style horizon search: three slices, inverse-square steps, with a thickness allowance so thin rails do not over-darken. What lies near the edge of the picture counts less and less, and nothing beyond it: there the texture repeats its last dots for ever, so a bar that was just leaving the picture stood there like a wall and darkened all beside it for one picture.
      void main() {
        vec2 at = (floor(vUv * uRes) + 0.5) / uRes; // runs at half resolution: take one whole pixel, never a blend of four
        float d = textureLod(tDepth, at, 0.0).r; if (d <= 0.0) { o = vec4(1.0, 0, 0, 1); return; } uvec4 Q = gAt(at); if ((Q.x >> 24) == 5u) { o = vec4(1.0, 0, 0, 1); return; } float thin = (Q.x >> 24) == 1u ? uThin * 0.15 : uThin; /* leaves stay deep: a crown is many thin things */ float Z = linZ(d); vec3 P = viewAt(at, Z), V = normalize(-P), N = normalize(transpose(uCamRot) * octDec(gOct(Q)));
        float R = uAoR * ${near ? '((Q.x >> 24) == 1u ? 3.0 : 1.0)' : '(1.0 + Z * 0.012)'}, pr = R * uProj.y * 0.5 * uRes.y / Z; if (pr < 1.5) { o = vec4(1.0, 0, 0, 1); return; } pr = min(pr, uRes.y * ${near ? '0.5' : '0.22'});
        float ns = ign(gl_FragCoord.xy, uFrame), no = uEven > 0.5 ? fract(ns * 5.0) /* direction and distance of all moments of a film picture together leave no gap */ : fract(ns * 7.13 + 0.61803 * mod(uFrame, 8.0)), vis = 0.0; const int SL = 3, ST = ${near ? 10 : 7};
        for (int s = 0; s < SL; s++) { float ph = (float(s) + ns) * PI / float(SL); vec2 om = vec2(cos(ph), sin(ph)); vec3 D = vec3(om, 0.0), oD = D - dot(D, V) * V, ax = normalize(cross(oD, V)), pN = N - ax * dot(N, ax); float lN = length(pN) + 1e-5, cN = sat(dot(pN, V) / lN), n = sign(dot(oD, pN)) * acos(cN); float c0 = cos(n + PI * 0.5), c1 = cos(n - PI * 0.5)${near ? ', l0 = c0, l1 = c1' : ''};
          for (int i = 0; i < ST; i++) { float t = (float(i) + no) / float(ST); t = t * t + 1.3 / pr; vec2 off = om * t * pr / uRes;
            for (int k = 0; k < 2; k++) { vec2 uv = at + (k == 0 ? off : -off); float dd = textureLod(tDepth, uv, 0.0).r; if (dd <= 0.0) continue; vec3 q = viewAt(uv, linZ(dd)) - P; float L = length(q), w = sat(1.6 - 1.6 * L / R) * sat(25.0 * min(min(uv.x, 1.0 - uv.x), min(uv.y, 1.0 - uv.y))), sh = mix(${near ? 'k == 0 ? l0 : l1' : '-1.0'}, dot(q / L, V), w); if (k == 0) c0 = sh > c0 ? sh : mix(c0, sh, thin); else c1 = sh > c1 ? sh : mix(c1, sh, thin); } }
          float h0 = n + clamp(-acos(clamp(c1, -1.0, 1.0)) - n, -PI * 0.5, PI * 0.5), h1 = n + clamp(acos(clamp(c0, -1.0, 1.0)) - n, -PI * 0.5, PI * 0.5);
          vis += lN * 0.25 * ((cN + 2.0 * h0 * sin(n) - cos(2.0 * h0 - n)) + (cN + 2.0 * h1 * sin(n) - cos(2.0 * h1 - n))); }
        o = vec4(sat(vis / float(SL)), 0.0, 0.0, 1.0);
      }`, { ...v, ...g, uAoR: { value: 1.6 }, uThin: { value: 0.3 }, uEven: this.shadows.uniforms.uEven }, { name: near ? 'ao-near' : 'ao' });
    const blur = near => new Pass(VIEW + `in vec2 vUv; out vec4 o; uniform sampler2D tIn; void main() { vec2 px = 1.0 / vec2(textureSize(tIn, 0)); float Z = linZ(textureLod(tDepth, (floor(vUv * uRes) + 0.5) / uRes, 0.0).r), s = 0.0, w = 0.0; for (int y = -2; y <= 2; y++) for (int x = -2; x <= 2; x++) { vec2 uv = vUv + vec2(x, y) * px; float z = linZ(textureLod(tDepth, (floor(uv * uRes) + 0.5) / uRes, 0.0).r), k = exp(-float(x*x + y*y) * 0.22) * exp(-abs(z - Z) / (${near ? '24.0 * Z / (uProj.y * uRes.y)' : '0.02 * Z + 0.02'}) ); s += textureLod(tIn, uv, 0.0).r * k; w += k; } o = vec4(s / max(w, 1e-4)); }`, { ...v, tIn: { value: null } }, { name: near ? 'aoblur-near' : 'aoblur' }); this.pAO = corners(false); this.pAOb = blur(false); this.cornersNear = () => this.aoNear ??= [corners(true), blur(true)];
    this.pLight = this.lightPass();
    this.pTAA = new Pass(VIEW + GBUF + /* glsl */`
      in vec2 vUv; out vec4 o; uniform sampler2D tCur, tHist; uniform float uReset, uShift; uniform vec2 uWas, uJit; uniform mat4 uReproj; // uWas: size of the last picture
      float far(float z) { return clamp((log2(z) + 2.0) / 16.0, 0.01, 0.98); }
      vec3 yc(vec3 c) { return vec3(dot(c, vec3(0.25, 0.5, 0.25)), dot(c, vec3(0.5, 0.0, -0.5)), dot(c, vec3(-0.25, 0.5, -0.25))); } vec3 rg(vec3 c) { float t = c.x - c.z; return vec3(t + c.y, c.x + c.z, t - c.y); }
      vec3 tm(vec3 c) { return c / (1.0 + lum(c) * 0.35); } vec3 itm(vec3 c) { return c / max(1.0 - lum(c) * 0.35, 1e-3); }
      vec4 cat(sampler2D t, vec2 uv, vec2 res) { vec2 p = uv * res, c = floor(p - 0.5) + 0.5, f = p - c, w0 = f*(-0.5+f*(1.0-0.5*f)), w1 = 1.0+f*f*(-2.5+1.5*f), w2 = f*(0.5+f*(2.0-1.5*f)), w3 = f*f*(-0.5+0.5*f), w12 = w1+w2, tc0 = (c-1.0)/res, tc3 = (c+2.0)/res, tc12 = (c+w2/w12)/res;
        vec4 s = textureLod(t, vec2(tc12.x, tc0.y), 0.0)*w12.x*w0.y + textureLod(t, vec2(tc0.x, tc12.y), 0.0)*w0.x*w12.y + textureLod(t, tc12, 0.0)*w12.x*w12.y + textureLod(t, vec2(tc3.x, tc12.y), 0.0)*w3.x*w12.y + textureLod(t, vec2(tc12.x, tc3.y), 0.0)*w12.x*w3.y; return s / (w12.x*w0.y + w0.x*w12.y + w12.x*w12.y + w3.x*w12.y + w12.x*w3.y); }
      void main() {
        vec2 px = 1.0 / uRes; float best = -1.0; vec2 bo = vec2(0); vec3 m1 = vec3(0), m2 = vec3(0), mn = vec3(1e9), mx = vec3(-1e9), cur = vec3(0); float wt = 0.0;
        for (int y = -1; y <= 1; y++) for (int x = -1; x <= 1; x++) { vec2 uv = vUv + vec2(x, y) * px; float d = textureLod(tDepth, uv, 0.0).r; if (d > best) { best = d; bo = vec2(x, y); } vec3 c = yc(tm(max(textureLod(tCur, uv, 0.0).rgb, vec3(0)))); m1 += c; m2 += c * c; mn = min(mn, c); mx = max(mx, c); vec2 off = vec2(x, y) + uJit * 0.5 * uRes; float w = exp(-dot(off, off) * 2.29); cur += c * w; wt += w; }
        cur /= wt; vec2 vel; uvec4 hit = uvec4(0); bool sea = false; if (best <= 0.0) { vec4 q = uReproj * vec4(rayAt(vUv - uJit * 0.5), 0.0); /* without this frame's jitter, or wires and lamps before the sky tremble */ vel = vUv - (q.xy / q.w * 0.5 + 0.5); } else { hit = gAt(vUv + bo * px); vel = unpackHalf2x16(hit.z); sea = (hit.x >> 24) == 5u; }
        vec2 h = vUv - vel; if (uReset > 0.5 || h.x < 0.0 || h.y < 0.0 || h.x > 1.0 || h.y > 1.0) { o = vec4(itm(rg(cur)), 1.99); return; }
        vec4 H = cat(tHist, h, uWas); vec3 hist = yc(tm(max(H.rgb * uShift, vec3(0)))); m1 /= 9.0; m2 /= 9.0; vec3 sd = sqrt(max(m2 - m1 * m1, vec3(0))); float mv = length(vel * uRes);
        // Alpha of the picture so far: whole part = frames this spot has been in view (up to 15), fraction = how far away it was. A spot that something nearer has just left starts afresh.
        ivec2 hp = ivec2(h * uWas), hm = ivec2(uWas) - 1; float seen = texelFetch(tHist, clamp(hp, ivec2(0), hm), 0).a, st = max(-seen, 0.0); seen = abs(seen); float zh = fract(seen); for (int i = 0; i < 4; i++) zh = max(zh, fract(abs(texelFetch(tHist, clamp(hp + (i < 2 ? ivec2(i * 2 - 1, 0) : ivec2(0, i * 2 - 5)), ivec2(0), hm), 0).a)));
        float z0 = best > 0.0 ? far(linZ(best)) : 0.99, age = zh < z0 - 0.034 ? 0.0 : st > 0.0 ? 15.0 : floor(seen); bool leaf = (hit.x >> 24) == 1u; if (leaf) z0 = 0.99;
        float gam = mix(1.35, 0.85, sat(mv * 0.35)); vec3 lo = max(mn, m1 - gam * sd), hi = min(mx, m1 + gam * sd); vec3 cen = 0.5 * (lo + hi), ex = 0.5 * (hi - lo) + 1e-5, dv = (hist - cen) / ex; float mm = max(abs(dv.x), max(abs(dv.y), abs(dv.z))); vec3 cl = mm > 1.0 ? cen + (hist - cen) / mm : hist;
        // Thin bars, wires and slats can alternate with the background
        // under subpixel jitter. Negative alpha records the pull direction
        // (16) and a timer. A second, opposite pull holds the line steady.
        float ease = 0.0, was = step(16.0, st), hold = max(floor(st) - 16.0 * was - 1.0, 0.0);
        // A runner's shadow can cross a pixel in a few frames too.
        // On flat ground let light return as the shadow leaves. Keep
        // dark strokes and the textured edges of a court line stable.
        if (mv > 0.35 || sea || leaf || age < 14.5) hold = 0.0;
        else if (abs(hist.x - cl.x) > 0.08 * max(hist.x, 0.04)) {
          float now = step(cl.x, hist.x);
          bool surface = z0 < far(27.0) && (hit.x >> 24) == 0u && octDec(gOct(hit)).y > 0.65;
          if (surface && sd.x < 0.055 * max(m1.x, 0.04)) ease = smoothstep(0.08, 0.2, (cl.x - hist.x) / max(m1.x, 0.04));
          if (ease >= 1.0) hold = 0.0;
          else hold = hold > 5.5 || (hold > 0.5 && now != was) ? 15.0 : 5.0;
          was = now;
        }
        if (hold > 5.5) cl = mix(cl, hist, 0.85 * (1.0 - ease));
        float a = sea ? 0.13 : mix(0.055, 0.12, sat(mv * 0.12)); float lc = cur.x, lh = cl.x, df = abs(lc - lh) / max(lc, max(lh, 0.2)); a *= mix(1.0, 0.55, (1.0 - df) * (1.0 - df)); if (age < 14.5) a = max(a, 1.0 / (age + 1.0)); o = vec4(max(itm(rg(mix(cl, cur, a))), vec3(0)), hold > 0.5 ? -(16.0 * was + hold + z0) : min(age + 1.0, 15.0) + z0);
      }`, { ...v, ...g, tCur: { value: null }, tHist: { value: null }, uReset: { value: 1 }, uShift: this.shift, uWas: { value: new THREE.Vector2(1, 1) }, uJit: { value: new THREE.Vector2() }, uReproj: { value: new THREE.Matrix4() } }, { name: 'taa' });
    this.pLum = new Pass(`in vec2 vUv; out vec4 o; uniform sampler2D tIn; uniform vec3 uFace; float at(vec2 q) { return lum(textureLod(tIn, q, 0.0).rgb); } void main() { float l = at(vUv); vec2 q = vUv - vec2(0.5, 0.45); float w = exp(-dot(q, q) * 3.0);
      // An eye gets used to the sky round the sun, not to its disc. uFace: where that stands in the picture, and how much of the height it takes up; only a long lens makes it so large
      if (uFace.z > 0.0) { float k = float(textureSize(tIn, 0).y) / float(textureSize(tIn, 0).x), d = uFace.z * uFace.z - (vUv.y - uFace.y) * (vUv.y - uFace.y); if (d > 0.0 && abs(vUv.x - uFace.x) < sqrt(d) * k) { float r = (sqrt(d) + 0.06 * uFace.z) * k; l = min(l, 0.5 * (at(vec2(uFace.x - r, vUv.y)) + at(vec2(uFace.x + r, vUv.y)))); } }
      o = vec4(log2(max(l, 2e-5)) * w, w, 0, 1); }`, { tIn: { value: null }, uFace: { value: new THREE.Vector3() } }, { name: 'lum' });
    this.pAdapt = new Pass(`in vec2 vUv; out vec4 o; uniform sampler2D tL, tPrev; uniform float uK, uShift; uniform vec2 uWhite; uniform vec4 uKey; void main() { vec2 l = textureLod(tL, vec2(0.5), 7.0).rg; float t = l.x / l.y, p = texelFetch(tPrev, ivec2(0), 0).r + log2(uShift);
      // By day something in every picture is white, or it looks overcast. The brightest fiftieth of it (32 by 32 spots, so that no glint counts) should reach uWhite.x once it is exposed; if it stays below, the lens opens by up to uWhite.y stops. That is written down as a picture that much darker: so everybody who works with this number does the same.
      if (uWhite.y > 0.0) { float lo = t, hi = t + 8.0; for (int k = 0; k < 7; k++) { float m = 0.5 * (lo + hi), n = 0.0; for (int y = 0; y < 32; y++) for (int x = 0; x < 32; x++) { vec2 s = texelFetch(tL, ivec2(x, y), 2).rg; n += step(m * s.y, s.x); } if (n > 20.0) lo = m; else hi = m; }
        float m = t - uKey.x, up = clamp(uWhite.x - hi - clamp(uKey.w - uKey.x - m * (m < 0.0 ? uKey.y : uKey.z), -5.0, 13.0), 0.0, uWhite.y), a = max(m, 0.0) * uKey.z; t = uKey.x + (up < a ? m - up / uKey.z : min(m, 0.0) - (up - a) / max(uKey.y, 0.05)); } o = vec4(mix(p, t, uK), 0, 0, 1); }`, { tL: { value: null }, tPrev: { value: null }, uK: { value: 1 }, uShift: this.shift, uWhite: { value: new THREE.Vector2(0.6, 0) }, uKey: this.exposure.uKey }, { name: 'adapt' });
    this.pDown = new Pass(`in vec2 vUv; out vec4 o; uniform sampler2D tIn; uniform vec2 uPx; uniform float uFirst; vec3 s(vec2 q) { vec3 c = max(textureLod(tIn, vUv + q * uPx, 0.0).rgb, vec3(0)); return uFirst > 0.5 ? c / (1.0 + lum(c) * 0.02) : c; } void main() { vec3 a = s(vec2(0)) * 0.125 + (s(vec2(-2,-2)) + s(vec2(2,-2)) + s(vec2(-2,2)) + s(vec2(2,2))) * 0.03125 + (s(vec2(0,-2)) + s(vec2(0,2)) + s(vec2(-2,0)) + s(vec2(2,0))) * 0.0625 + (s(vec2(-1,-1)) + s(vec2(1,-1)) + s(vec2(-1,1)) + s(vec2(1,1))) * 0.125; o = vec4(a, 1); }`, { tIn: { value: null }, uPx: { value: new THREE.Vector2() }, uFirst: { value: 0 } }, { name: 'down' });
    this.pUp = new Pass(`in vec2 vUv; out vec4 o; uniform sampler2D tIn, tAdd; uniform vec2 uPx; uniform float uW; void main() { vec3 c = vec3(0); for (int y = -1; y <= 1; y++) for (int x = -1; x <= 1; x++) c += textureLod(tIn, vUv + vec2(x, y) * uPx, 0.0).rgb * (x == 0 ? 2.0 : 1.0) * (y == 0 ? 2.0 : 1.0) / 16.0; o = vec4(mix(textureLod(tAdd, vUv, 0.0).rgb, c, uW), 1); }`, { tIn: { value: null }, tAdd: { value: null }, uPx: { value: new THREE.Vector2() }, uW: { value: 0.6 } }, { name: 'up' });
    const final = this.finalWith = (more, local = '') => new Pass(/* glsl */`
      in vec2 vUv; out vec4 o; uniform sampler2D tIn, tBloom, tExp; uniform vec2 uPx; uniform float uAuto, uEV, uSharp, uSeed, uBloom, uVig, uOne, uHue, uSpill; uniform vec4 uGrade, uKey; uniform vec3 uWB;
      // Picture profile. The curve bends each channel the way a camera does; a part of it (uHue) works on the brightest channel instead, which keeps the hue of bright colours: where the whole sky is golden light, more of it, or gold would turn into the yellow of mustard. uCurve: shoulder power, b, c of x^a / (x^p b + c).
      uniform vec3 uCurve; vec3 bend(vec3 x) { vec3 y = pow(max(x, vec3(1e-7)), vec3(uGrade.x)); return y / (pow(max(x, vec3(1e-7)), vec3(uCurve.x)) * uCurve.y + uCurve.z); }
      // Prints on film lose colour towards the dark, and that ties their pictures together: deep shade gives up half of its own colour, navy, olive or violet, and what it gets instead is the same cool grey everywhere. uOne: how far, 0 to 1
      vec3 develop(vec3 c) { float l = lum(c), deep = uOne * (1.0 - smoothstep(0.03, 0.40, l)); c = max(mix(vec3(l) * mix(vec3(1.0), vec3(0.93, 1.0, 1.16), deep), c, uGrade.y * (1.0 - 0.5 * deep)), vec3(0)); float m = max(max(c.r, max(c.g, c.b)), 1e-5); vec3 k = bend(vec3(m)), t = max((m - c) / m - 0.5, 0.0); c += m * uSpill * smoothstep(0.35, 2.0, m) * t * t; /* bright light is never one pure colour in a picture: what film or sensor cannot hold of it spills over into the other colours. Without that the low sun has no blue at all, and its path on the water came out in the yellow of a lemon instead of gold that turns to cream and white */ return clamp(mix(bend(c), c / m * k, mix(uHue, min(uHue, 0.3), smoothstep(1.5, 8.0, m)) /* what is far brighter than white burns out through yellow and not through pink */), 0.0, 1.0); }
      vec3 S(vec2 q) { return textureLod(tIn, vUv + q * uPx, 0.0).rgb; }${local && '\n      ' + local}
      void main() {
        vec3 c = S(vec2(0)), n = S(vec2(0, 1)), s = S(vec2(0, -1)), e = S(vec2(1, 0)), w = S(vec2(-1, 0)); vec3 mn = min(c, min(min(n, s), min(e, w))), mx = max(c, max(max(n, s), max(e, w))); vec3 amp = sqrt(sat(min(mn, 2.0 * lum(mx) + 1e-4 - mx) / max(mx, 1e-4))); vec3 k = -amp * uSharp; c = max((c + (n + s + e + w) * k) / (1.0 + 4.0 * k), vec3(0));
        c = mix(c, textureLod(tBloom, vUv, 0.0).rgb, uBloom); float ev = uEV; if (uAuto > 0.5) { float m = texelFetch(tExp, ivec2(0), 0).r - uKey.x; ev += clamp(uKey.w - uKey.x - m * (m < 0.0 ? uKey.y : uKey.z), -5.0, 13.0); } // uKey: what this daylight should measure, how far shade and glare may pull away from it, the target
        ${local ? 'ev += local(S(vec2(0)), ev); ' : ''}c *= uWB * exp2(ev);
        vec2 q = vUv - 0.5; c *= 1.0 - uVig * dot(q, q) * 1.3; c = uGrade.w > 0.0 ? c * uGrade.w : develop(c * 1.35); c = mix(c * 12.92, 1.055 * pow(c, vec3(1.0 / 2.4)) - 0.055, step(0.0031308, c));
        float g = hash12(gl_FragCoord.xy + uSeed * 61.7) + hash12(gl_FragCoord.xy + 91.3 + uSeed * 37.1) - 1.0; c += g * (0.004 + 0.010 * (1.0 - lum(c)) * uGrade.z); o = vec4(c, 1.0);
      }`, { tIn: { value: null }, tBloom: { value: null }, tExp: { value: null }, uPx: { value: new THREE.Vector2() }, uAuto: this.exposure.uAuto, uEV: this.exposure.uEV, uKey: this.exposure.uKey, uOne: this.exposure.uOne, uSharp: { value: 0.15 }, uSeed: { value: 0 }, uBloom: { value: 0.022 }, uVig: { value: 0.35 }, uHue: { value: 0.35 }, uSpill: { value: 0.5 }, uGrade: { value: new THREE.Vector4(2.0, 1.03, 1, 0) }, uCurve: { value: new THREE.Vector3() }, uWB: { value: new THREE.Vector3(1, 1, 1) }, ...this.pFinal?.uniforms, ...more }, { name: local ? 'final-local' : 'final' }); this.pFinal = final(); this.picture();
  }
  // contrast, brightness given to middle grey, scene light that becomes pure white
  picture(a = this.pFinal.uniforms.uGrade.value.x, grey = 0.172, white = 8) { const p = a * 0.95, m = 0.18 * 1.35, k = white ** p - m ** p, u = this.pFinal.uniforms; u.uGrade.value.x = a; u.uCurve.value.set(p, (white ** a * grey - m ** a) / (k * grey), (white ** p * m ** a - white ** a * m ** p * grey) / (k * grey)); }
  // White balance: a camera set to automatic cancels most of the tint of daylight, and less and less of it as the sun goes down.
  balance() {
    const s = this.sky.sunCol, a = this.sky.avgUp, y = this.sky.sun.y, n = frame.uNight.value, m = this.lampCol, w = n * this.street * this.sky.gain * 4; let k = THREE.MathUtils.lerp(0.2 + 0.6 * THREE.MathUtils.smoothstep(y, 0.05, 0.36), this.warmth, n); const E = [s.x * 0.55 + a.x * 0.8 + m.x * w, s.y * 0.55 + a.y * 0.8 + m.y * w, s.z * 0.55 + a.z * 0.8 + m.z * w], l = E[0] * 0.2126 + E[1] * 0.7152 + E[2] * 0.0722;
    const S = THREE.MathUtils.smoothstep, into = Math.max(this.gold ?? 0, S(this.sky.sun.dot(this.camera.getWorldDirection(DIR)), 0.77, 0.97)) /* gold: a film keeps the evening's colours also while it looks to the side, or they would swing with every turn */ * (1 - S(y, 0.12, 0.38)) * S(y, -0.10, -0.03); this.into = into; k *= 1 - into; const gold = [1 + 0.07 * into, 1 - 0.11 * into, 1 + (0.02 - 0.14 * S(y, -0.02, 0.02)) * into]; // who looks into the setting sun wants its colours as they are, and film leans from yellow towards orange there
    this.pFinal.uniforms.uHue.value = 0.35 + 0.35 * into * S(y, 0.018, 0.045);
    this.pFinal.uniforms.uWB.value.set(...E.map((v, i) => (l / Math.max(v, 1e-6)) ** k * gold[i])); // at night: a camera set for lamp light, but not quite, so that lamps stay warm and the sky blue
  }
  // The lighting pass is rebuilt when world systems (bounce volume, reflections) register code with it.
  // Four programs, each for its own kind of pixel: sky, water, people (skin, hair, eyes), everything else. One for all of it took the driver five seconds to build, and visitors wait for that; these take one, side by side.
  lightPass() {
    const h = this.hooks, code = (part, near = false) => `#define PART ${part}\n${near ? '#define STACKED // see bounce.js: 16 textures are all a shader may ask\n' : ''}#define SUN_FIND ${part === 2 ? 24 : 8}\n#define SUN_TAPS ${part === 2 ? 36 : 14} // shade that glides over a moving face never settles from one frame to the next: it has to be smooth at once\n` + VIEW + GBUF + SKY_SAMPLE + this.sky.CLOUDS + 'uniform vec3 uSunDir;\n' + (part ? '' : DISC + BANDS) + AERIAL + (near ? FINE : SHADOW) + SHLIGHT + GAIN + h.lightDefs + /* glsl */`
      in vec2 vUv; out vec4 o; uniform sampler2D tEnv; uniform vec3 uGroundCol; uniform float uDebug; uniform vec4 uLeaf, uCrown, uMoon; // living plants: saturation, then red, green, blue. uCrown: share of a leaf's colour that is shine on its surface, strength of that shine, how open crowns are, how open low plants are
      vec3 envAt(vec3 d, float rough) { float el = asin(clamp(d.y, -1.0, 1.0)); return textureLod(tEnv, vec2(atan(d.z, d.x) / (2.0 * PI), el / PI + 0.5), rough * 7.0).rgb; }
      ${near ? AO_NEAR : AO_AT}
      ${SEALIGHT}${FIELD}
      vec3 fr(vec3 f0, float c) { return f0 + (1.0 - f0) * pow(1.0 - c, 5.0); }
      vec2 envBrdf(float r, float nv) { vec4 q = r * vec4(-1.0, -0.0275, -0.572, 0.022) + vec4(1.0, 0.0425, 1.04, -0.04); float a = min(q.x * q.x, exp2(-9.28 * nv)) * q.x + q.y; return vec2(-1.04, 1.04) * a + q.zw; }
      float ggx(vec3 N, vec3 V, vec3 L, float r) { vec3 H = normalize(V + L); float a = max(r * r, 0.0016), nh = sat(dot(N, H)), nl = sat(dot(N, L)), nv = abs(dot(N, V)) + 1e-4, a2 = a * a, d = nh * nh * (a2 - 1.0) + 1.0, k = 0.5 * a; return a2 / (PI * d * d) * nl * 0.25 / ((nv * (1.0 - k) + k) * (nl * (1.0 - k) + k)); }
      vec3 oct8(uint x) { return octDec(vec2(x & 255u, x >> 8 & 255u) / 255.0 * 2.0 - 1.0); }
      // Sunlight on skin spreads under the surface, red furthest: a clamped cosine blurred by how far that is compared with the curve of the face.
      vec3 soft3(vec3 x, vec3 w) { vec3 q = (x + w) * (x + w) / (4.0 * w); return mix(q, max(x, vec3(0.0)), step(w, abs(x))); }
      float gauss1(float b, float x) { return exp(-0.5 * x * x / (b * b)) / (2.5066 * b); }
      // Light scattered by a head of hair: shine off the outside of each strand, light through it, light bounced once inside it. After Marschner 2003 and Karis 2016.
      vec3 strands(vec3 c, vec3 T, vec3 V, vec3 L, float r, float thin, float shift) {
        float sl = dot(T, L), sv = dot(T, V), vl = dot(V, L), cd = cos(0.5 * abs(asin(clamp(sv, -1.0, 1.0)) - asin(clamp(sl, -1.0, 1.0)))); vec3 l = L - sl * T, v = V - sv * T; float cp = dot(l, v) * inversesqrt(dot(l, l) * dot(v, v) + 1e-4), ch = sqrt(sat(0.5 + 0.5 * cp)), s = sl + sv, a = 0.035 + 0.05 * shift;
        float fr0 = 0.046 + 0.954 * pow(1.0 - sqrt(sat(0.5 + 0.5 * vl)), 5.0); vec3 o = vec3(gauss1(r * r * 1.414 * ch + 0.02, s + 2.0 * a) * 0.25 * ch * fr0);
        float n = 1.55, aa = 1.0 / n, h = ch * (1.0 + aa * (0.6 - 0.8 * cp)), f = 0.046 + 0.954 * pow(1.0 - cd * sqrt(sat(1.0 - h * h)), 5.0); vec3 tp = pow(max(c, vec3(0.002)), vec3(0.5 * sqrt(max(0.0, 1.0 - h * h * aa * aa)) / max(cd, 0.1))); o += gauss1(r * r * 0.5 + 0.02, s - a) * (1.0 - f) * (1.0 - f) * tp * exp(-3.65 * cp - 3.98) * thin;
        float f2 = 0.046 + 0.954 * pow(1.0 - cd * 0.5, 5.0); o += gauss1(r * r * 2.0 + 0.02, s - 4.0 * a) * (1.0 - f2) * (1.0 - f2) * f2 * pow(max(c, vec3(0.002)), vec3(0.8 / max(cd, 0.1))) * exp(17.0 * cp - 16.78); return o; }
      float contact(vec3 wp, vec3 L, float Z, float ns) { // short screen-space march grounds what the cascades are too coarse to hold
        float len = min(0.12 + Z * 0.012, 0.9); mat3 T = transpose(uCamRot); vec3 a = T * (wp - uCam), b = T * L * len; float th = 0.05 + len * 0.35;
        for (int i = 0; i < 10; i++) { vec3 p = a + b * (float(i) + ns) / 10.0; if (p.z > -0.1) return 1.0; vec2 uv = vec2((-p.x / p.z) * uProj.x - uProj.z, (-p.y / p.z) * uProj.y - uProj.w) * 0.5 + 0.5; if (uv.x < 0.0 || uv.y < 0.0 || uv.x > 1.0 || uv.y > 1.0) return 1.0; float z = linZ(textureLod(tDepth, uv, 0.0).r), dz = -p.z - z; if (dz > 0.004 * Z + 0.004 && dz < th) return 0.0; } return 1.0; }${near ? FACET : ''}
      #if PART == 0
      // The moon as it stands tonight: lit from where the sun is, the dark seas where they belong. uMoon.w: how bright its bright parts are.
      float sea(vec2 p, float coast, vec2 c, vec2 r, float a) { vec2 q = p - c; q = vec2(q.x * cos(a) + q.y * sin(a), q.y * cos(a) - q.x * sin(a)) / r; return smoothstep(1.25, 0.70, length(q) + coast); }
      vec3 moon(vec3 dir) { vec3 M = uMoon.xyz, P = vec3(0.0, 0.6129, -0.7902), U = normalize(P - dot(P, M) * M), R = cross(M, U); vec2 p = vec2(dot(dir, R), dot(dir, U)) / 0.00452; float r2 = dot(p, p), px = 2.0 / (uProj.y * uRes.y * 0.00452); if (r2 > 1.4) return vec3(0.0); float r = sqrt(r2), edge = clamp((1.0 - r) / max(px, 0.01) + 0.5, 0.0, 1.0); vec3 n = normalize(p.x * R + p.y * U - sqrt(max(1.0 - r2, 0.0)) * M);
        float s = 0.0, coast = 0.35 * (fbm(p * 7.0 + 3.0) - 0.5); s = max(s, sea(p, coast, vec2(-0.24, 0.50), vec2(0.35, 0.30), 0.0)); s = max(s, sea(p, coast, vec2(0.27, 0.45), vec2(0.21, 0.19), 0.0)); s = max(s, sea(p, coast, vec2(0.46, 0.14), vec2(0.26, 0.19), 0.3)); s = max(s, sea(p, coast, vec2(0.83, 0.29), vec2(0.075, 0.14), 0.1)); s = max(s, sea(p, coast, vec2(0.75, -0.10), vec2(0.13, 0.22), 0.1)); s = max(s, sea(p, coast, vec2(0.52, -0.26), vec2(0.12, 0.12), 0.0));
        s = max(s, 0.92 * sea(p, coast, vec2(-0.64, 0.25), vec2(0.27, 0.52), -0.25)); s = max(s, 0.8 * sea(p, coast, vec2(-0.30, -0.28), vec2(0.30, 0.20), 0.2)); s = max(s, sea(p, coast, vec2(-0.59, -0.41), vec2(0.13, 0.13), 0.0)); s = max(s, 0.6 * sea(p, coast, vec2(0.02, 0.83), vec2(0.42, 0.06), 0.0)); s = max(s, 0.7 * sea(p, coast, vec2(0.05, 0.22), vec2(0.13, 0.10), 0.0));
        float a = 1.0 - 0.50 * s + 0.16 * (fbm(p * 9.0) - 0.5); vec2 t = p - vec2(-0.14, -0.68); a += 0.24 * exp(-dot(t, t) / 0.012) + 0.10 * exp(-length(t) * 2.2) * smoothstep(0.55, 0.9, vnoise(vec2(atan(t.y, t.x) * 3.5, 1.0))); vec2 k = p - vec2(-0.33, 0.17); a += 0.22 * exp(-dot(k, k) / 0.006);
        return vec3(1.05, 1.0, 0.90) * uMoon.w * a * edge * smoothstep(-0.04, 0.14, dot(n, uSunDir)) * smoothstep(-0.01, 0.01, dir.y) * mix(vec3(1.0, 0.62, 0.30), vec3(1.0), smoothstep(0.0, 0.28, dir.y)); }
      #endif
      void main() {
        float d = textureLod(tDepth, vUv, 0.0).r; vec3 ray = rayAt(vUv); float rl = length(ray); vec3 dir = ray / rl;
      #if PART == 0
        if (d > 0.0) discard; if (uDebug > 8.5) { o = vec4(dir.y < -0.02 ? 1.0 : 0.0, 0.0, 0.0, 1.0); return; } // view 9: red where one looks down and sees nothing, a hole in the ground
        vec3 up = skyward(dir, uCam.y - 0.95), c = clouds(skyRadiance(up), up); c += aureole(dir); if (dot(uSun, uSunDir) > 0.999) { float px = 2.0 / (uRes.y * uProj.y); c += sunDisc(dir, px) * smoothstep(-px, px, dir.y + horizonDip(uCam.y - 0.95)); } if (uDisc.w > 0.0) c = bands(c, dir); if (dot(dir, uMoon.xyz) > 0.99997) c += moon(dir); o = vec4(c, 0.0); }
      #else
        if (d <= 0.0) discard; uvec4 Q = gAt(vUv); int flag = int(Q.x >> 24);
      #if PART == 1
        if (flag != 5) discard;
      #elif PART == 2
        bool skin = flag == 4, hair = flag == 7, eye = flag == 8, cloth = flag == 9, flesh = !cloth; if (!skin && !hair && !eye && !cloth) discard; const bool leaf = false;
      #else
        if (flag == 4 || flag == 5 || flag == 7 || flag == 8 || flag == 9) discard; bool leaf = flag == 1; const bool cloth = false, skin = false, hair = false, eye = false, flesh = false;
      #endif
        float Z = linZ(d); vec3 wp = uCam + ray * Z; vec4 A = gA(Q), B = gB(Q), C = gC(Q); vec3 alb = A.rgb * A.rgb, N = octDec(B.xy), V = -dir, L = uSun; float rough = clamp(B.z, 0.03, 1.0), metal = B.w, aux = C.z;
        if (uDebug > 8.5) { o = vec4(flag == 5 && wp.x > -200.0 && wp.x < 340.0 && wp.z > -330.0 && wp.z < 190.0 ? 1.0 : 0.0, 0.2, 0.2, 1.0); return; }
      #if PART == 1
        float n0 = ign(gl_FragCoord.xy, uFrame), far = Z * rl, lit = L.y > -0.01 ? sunShadow(wp + vec3(0.0, 0.35, 0.0) /* the last film of water on a beach lies partly below the facets of the sand */, vec3(0.0, 1.0, 0.0), L, n0) * fogSun(wp, L, far) : 0.0; vec3 w = seaLight(wp, V, N, B.z * 0.5, aux, alb, lit, Z, n0, B.w), i0, t0; aerial(uCam, dir, min(far, 80000.0) /* the haze of longer ways would turn violet and draw a line along the horizon */, i0, t0); w = w * t0 + i0; if (uDebug > 0.5) w = uDebug < 1.5 ? alb * 8.0 : uDebug < 2.5 ? N * 0.5 + 0.5 : uDebug < 4.5 ? vec3(lit) : uDebug < 5.5 ? vec3(B.z) : vec3(aux); o = vec4(max(w, vec3(0.0)), 0.0);
      }
      #else
        float ns = ign(gl_FragCoord.xy, uFrame), dist = Z * rl, ao = aoAt(Z), cav = C.w;
        // A visitor has the light of the room, but casts a moving shadow.
        // Recover the marker before looking up any surface response.
        bool room = flag == 10, visitor = room && metal > 0.5;
        if (room) { metal = 0.0; aux *= mix(1.0, ao, 0.85); flag = 0; } float many = leaf ? metal : 0.0; if (leaf) { metal = 0.0; float gr = lum(alb); alb = max(mix(vec3(gr), alb, uLeaf.x), vec3(0.0)) * vec3(uLeaf.y, uLeaf.z, uLeaf.w); alb = max(alb - uCrown.x, alb * 0.3); } // the body of a leaf is deep green; the grey that dilutes it is sky on its waxy surface, added below
        float open = 1.0; uint X = Q.w >> 8; vec3 N2 = N, from = wp; if (flesh) { metal = 0.0; aux = 0.0; if (!hair) N2 = oct8(X); from += (hair ? N : N2) * 0.004 + L * (hair ? 0.012 : 0.005); }${near ? NEAR_AT : ''}
        float nl = dot(N, L), sh = 1.0; float back = leaf || hair ? 1.0 : skin ? step(-0.45, dot(N2, L)) : cloth ? step(-0.44, nl) /* the fibres of cloth catch light until here; who is not asked counts as lit, which drew a bright seam on everybody in the shade */ : eye ? step(-0.15, max(nl, dot(N2, L))) : step(0.0, nl); if (back > 0.0 && L.y > -0.01) { sh = ${near ? '(threefold = sunNear(rel, lift, F, flesh ? 0.0012 / clamp(dot(N2, L), 0.08, 1.0) : flag == 6 ? 0.0 /* it knows its own shade, see FLAG.SHADED */ : min(0.04 * uFineR[0].w, 0.03), skin, from' : 'sunShadow(from'}, visitor || flesh || leaf && (many < 0.25 || many >= 1.0 || nl <= 0.0) /* a leaf; a lawn (0.5) is ground and must not shade itself where the sun grazes it */ ? L : N, L, (PART == 2 || visitor) && uEven < 0.5 ? fract(ign(gl_FragCoord.xy, 0.0) + 0.618034 * mod(uFrame, 64.0) * mod(uFrame, 64.0)) /* in steps that no steady movement can match, or the noise would travel along with a face */ : ns)${near ? ').b' : ''}; if (!visitor && PART != 2 /* people are drawn finely enough in the nearest map, and the march's yes or no would sprinkle a moving face */ && sh > 0.0 && dist < 260.0 && !hair && !(wp.y < 2.6 && wp.x < -7900.0) /* on the ocean's wet sand the film of water, which is drawn a little nearer than it lies, would count as a wall */ && dot(N2, dir) < 0.3 /* a sheet of glass or cloth with the sun behind it is seen from its back */ && !(leaf && nl < 0.0) /* a leaf shows the eye the same side whichever way the light comes: with the sun behind it the march would run along behind the blade and take that for something in the way */) sh *= ${near ? 'contactNear(rel, F, L, Z, cell, ns)' : 'contact(wp + N2 * 0.01, L, Z, ns)'}; }
      #if PART == 2
        { float same = abs(dFdx(float(flag))) + abs(dFdy(float(flag))), flat_ = (abs(dFdx(Z)) + abs(dFdy(Z))) / Z; vec2 q = vec2(ivec2(gl_FragCoord.xy) & 1) - 0.5; float m = sh - dFdx(sh) * q.x; m -= dFdy(m) * q.y; if (same < 0.5 && flat_ < 0.03) sh = m; } // four neighbours share what they have found out about the sun: four times the samples
      #endif
        if (flag == 6) sh *= aux; vec3 sun = uSunCol * sh, f0 = mix(vec3(flag == 2 ? 0.075 : flag == 3 ? 0.0 : 0.04), alb, metal), dif = alb * (1.0 - metal);
        float vis = 1.0; vec3 bent = N; vec3 bounce = uGroundCol * (uSunCol * max(L.y, 0.0) + uSH[0] * 0.886) / PI * sat(0.55 - 0.45 * N.y) * 0.9; vec3 E = skyIrr(N); vec4 canyon = vec4(0.0); // what the houses opposite look like in a mirror, and how high they reach (tangent)
        ${h.lightAmbient}
        float aoT = min(ao, 1.0) * cav; vec3 mb = max(vec3(aoT), ((aoT * (2.0404 * dif - 0.3324) + (-4.7951 * dif + 0.6417)) * aoT + (2.7552 * dif + 0.6903)) * aoT);
        vec3 amb = (E * vis + bounce) * mb, c = vec3(0.0);
        if (many > 0.0) { // trees. fract: one blade up close (~0), a mass of blades at every angle from afar (-> 1). floor: 4 x leaf density per metre
          float dens = floor(many) * 0.25, tx = uShP[3].x; many = fract(many); rough = mix(rough, 0.92, many); for (int i = 2; i >= 0; i--) { vec4 s = uShM[i] * vec4(wp, 1.0); vec2 e = abs(s.xy - 0.5) * 2.0; if (max(e.x, e.y) < 0.97 - 0.08 * ns && s.z > 0.0 && s.z < uShP[i].y) tx = uShP[i].x; }${near ? ' if (cell > 0.0) tx = cell;' : ''}
          // Shadow maps skip whatever stands within two texels of a leaf. In a far cascade that is most of its own crown's shade, so give back the share a medium of this density would cast; none when looking down the sunbeam.
          sun /= 1.0 + 3.0 * sqrt(1.0 - max(dot(V, L), 0.0)) * (1.0 - exp(-dens * (1.95 * tx + 0.004)));
          float mu = dot(V, L); if (many > 0.1) sun *= (many < 0.6 ? 0.88 : 1.00) + many * mu * (0.34 * mu - 0.50); // photographs of shoots keep fewer leaf angles than the shoots themselves: measured against the full model
          float f = mix(sat(nl), 0.28 + 0.28 * nl, many), b = mix(sat(-nl), 0.33 - 0.33 * nl, many), fw = pow(sat(dot(dir, L)), 6.0); open = min(ao * cav * uCrown.z / (1.0 + 0.3 * (1.0 - exp(-max(dist - 12.0, 0.0) / 40.0))), 1.35);
          // Crowns, not lawns: measured against eight photographs of sunlit street trees they were twice too bright and their insides far too green. The gaps between the shoots let little sun in, and what is dark in there is nearly grey.
          float crown = step(0.001, dens); alb = mix(alb, max(mix(vec3(lum(alb)), alb, 0.85), vec3(0.0)) * vec3(0.78, 0.71, 0.71), crown); dif = alb; sun *= mix(1.0, smoothstep(0.10, 0.85, open), 0.55 * crown); open = pow(open, 1.0 + 0.4 * crown);
          vec3 tc = alb * vec3(1.9, 2.2, 1.2) * aux * (1.0 - 0.4 * crown), dim = mix(mix(vec3(0.70, 1.06, 0.52), vec3(1.0), 0.65 * crown), vec3(1.0), sat(open)); // dim: what reaches the inside of a crown has passed through leaves
          c = dif * (sun * f / PI + (E * vis + bounce) * open * dim) + tc * (sun * b * (1.0 + 1.3 * fw) / PI + skyIrr(-N) * vis * open * 0.6) + alb * vec3(0.95, 1.0, 0.5) * uSunCol * max(L.y, 0.0) * (0.028 - 0.018 * crown) * sqrt(open); // last term: sunlight scattered from leaf to leaf inside the crown
        } else if (leaf) { // thin leaves: light through the blade, warmer and more saturated than what reflects
          float wrap = sat((nl + 0.35) / 1.35), thru = sat(-nl * 0.75 + 0.35); float fw = pow(sat(dot(dir, L)), 5.0); vec3 tc = alb * vec3(1.9, 2.2, 1.2) * aux; open = min(aoT * uCrown.w, 1.35);
          amb = (E * vis + bounce) * open * mix(vec3(0.70, 1.06, 0.52), vec3(1.0), sat(open)); c = dif * (sun * wrap / PI + amb) + tc * (sun * (thru * 0.55 + fw * 0.9) / PI + skyIrr(-N) * vis * open * 0.55);
        } else if (skin) {
          float curv = 4.0 * exp2(float(X >> 16 & 15u) * 0.45), th = float(X >> 20 & 15u); vec3 nls = vec3(dot(normalize(mix(N, N2, 0.85)), L), dot(normalize(mix(N, N2, 0.55)), L), dot(normalize(mix(N, N2, 0.25)), L)), w = clamp(curv * vec3(0.0021, 0.0009, 0.00045) + vec3(0.012, 0.006, 0.004), vec3(0.0), vec3(0.50, 0.30, 0.20)); vec3 pen = ${near ? 'threefold' : 'pow(vec3(sh), vec3(0.86, 0.96, 1.0))'}, E2 = skyIrr(N2);
          amb = (mix(E, E2, vec3(0.85, 0.55, 0.25)) * vis + bounce) * pow(max(mb, vec3(0.0)), vec3(0.80, 0.95, 1.0)); c = dif * (uSunCol * pen * soft3(nls, w) / PI + amb);
          if (th < 14.5) { float mm = 1.6 + 1.7 * th, s2 = L.y > -0.01 ? sunShadow(wp + L * (0.012 + 0.001 * mm), L, L, ns) : 0.0; vec3 thru = vec3(0.40, 0.085, 0.03) * exp(-mm * vec3(0.40, 0.85, 1.3)); c += uSunCol * s2 * thru * sat(0.35 - dot(N2, L)) * 0.9; } // ears and nostrils against the sun
        } else if (hair) {
          float an = float(X & 255u) / 255.0 * 2.0 * PI, thin = float(X >> 8 & 15u) / 15.0, lift = float(X >> 12 & 15u) / 7.5, sf = float(X >> 16 & 255u) / 255.0 - 0.5; vec3 ax = normalize(abs(N.y) < 0.9 ? vec3(N.z, 0.0, -N.x) : vec3(0.0, -N.z, N.y)), T = ax * cos(an) + cross(N, ax) * sin(an); N2 = T;
          vec3 fake = normalize(V - T * dot(V, T)); float wr = sat((dot(normalize(fake + N), L) + 1.0) * 0.25); vec3 tint = pow(max(alb, vec3(0.002)) / max(lum(alb), 0.002), vec3(1.0 - sh));
          c = uSunCol * sh * (strands(alb, T, V, L, rough, thin, sf) * sat(nl * 1.5 + 0.7) * min(lift * lift, 1.7) * 0.62 + sqrt(alb) * tint * wr / PI * lum(sqrt(alb)) * 1.35) + dif * (E * vis + bounce) * mb * 0.9;
          vec3 up = normalize(N + fake); float sky = sat(up.y * 0.6 + 0.5); c += (E * vis + bounce) * mb * 0.030 * sky * lift;
        } else if (eye) {
          float lit = float(X >> 16 & 15u) / 15.0; c = dif * (uSunCol * sh * lit * sat(dot(N2, L) * 0.9 + 0.1) / PI + (skyIrr(N2) * vis + bounce) * mb);
        } else if (cloth) { // loose fibres: a soft edge to the light, and a pale bloom where the surface turns away from the eye
          float z = 1.0 - sat(dot(N, V)), fz = z * z * z * smoothstep(0.45, 0.8, rough); c = dif * (sun * sat((nl + 0.06) / 1.06) / PI + amb) + sqrt(alb) * fz * (sun * 0.40 * sat(nl * 0.7 + 0.3) / PI + amb * 0.20);
        } else if (flag == 2) c = dif * (sun * sat(nl) / PI * aux + amb * 0.9); else c = dif * (sun * sat(nl) / PI + amb);
        float nv = sat(dot(N, V)); vec3 R = reflect(dir, N); R.y = max(R.y, -0.98); vec2 eb = envBrdf(rough, nv); float glossy = cloth ? mix(1.0, 0.30, smoothstep(0.5, 0.85, rough)) : 1.0; vec3 sp = (f0 * eb.x + (flag == 3 ? 0.0 : eb.y)) * glossy; float pane = flag == 2 ? 1.0 - smoothstep(0.2, 0.42, rough) : 0.0; /* the landmarks give this flag to stone and steel too, for the shade they hand over in aux: only what is smooth is a pane */ if (pane > 0.0) { float f1 = 0.04 + 0.96 * pow(1.0 - nv, 5.0); vec3 g = vec3(3.0 * f1 / (1.0 + 2.0 * f1)); /* three faces of glass on average: old single panes have two, new ones four. Straight on 11 percent, half at 75 degrees; what is mirrored does not come through */ sp = mix(sp, mix(g, sp, metal), pane); c *= 1.0 - g * (1.0 - metal) * pane; }
        // People never carry a pane or polished paint. Spell it out so the driver need not compile the whole reflected city for cloth.
        vec4 rf = vec4(0.0); if (PART != 2 && (pane > 0.0 || flag == 3 || (flag == 0 && rough < 0.2 && !visitor))) rf = mirror(wp, N, R, flag == 2 ? 170.0 : 165.0 /* bent: see mirrorFar */, ns); float so = sat(pow(nv + aoT, exp2(-16.0 * rough - 1.0)) - 1.0 + aoT);
        vec3 er = envAt(normalize(vec3(R.x, abs(R.y) * 0.85 + 0.02, R.z)), rough); er = mix(er, (uGroundCol * 1.1) * (uSunCol * max(L.y, 0.0) * 0.6 + uSH[0] * 0.886) / PI, sat(0.5 - R.y * 2.2) * 0.85) * mix(vis, 1.0, 0.15); if (visitor) er = vec3(aux * uGain * 0.6); /* what is smooth on somebody indoors mirrors the room, not the sky: eyes would be white discs. A bright window in them comes from whoever draws the eye */
        float opp = canyon.w > 0.0 ? smoothstep(canyon.w * 1.25 + 0.02, canyon.w * 0.55, max(R.y, 0.0) / max(length(R.xz), 1e-3)) : 0.0; er = mix(er, canyon.rgb, opp * 0.85);
        vec3 spec = mix(er * so, rf.rgb, flag == 3 ? rf.a * 0.5 : rf.a); if (leaf) { float deep = sat(dot(R, dir) * 1.5) * 0.85; c += mix(mix(er, dif * E * vis, deep), E * vis, max(many, 0.3) * (1.0 - deep)) * min(open, 1.0) * (uCrown.y + 0.25 * pow(1.0 - nv, 5.0) * (1.0 - many)); } /* a leaf seen edge-on mirrors what lies behind it: more leaves, not the sky */ else c += spec * sp;
        if (hair) c -= spec * sp; if (eye) { float occ = float(X >> 20 & 15u) / 15.0; c += spec * sp * (occ - 1.0); sun *= float(X >> 16 & 15u) / 15.0; } if (skin) { c -= spec * sp * 0.35; if (nl > 0.0 && sh > 0.0) { vec3 H = normalize(V + L); c += sun * (ggx(N, V, L, min(1.0, rough * 1.35)) * 0.55 + ggx(N, V, L, rough * 0.72) * 0.45) * fr(vec3(0.028), sat(dot(V, H))); } }
        if (!flesh && flag == 3) { float k = floor(sqrt(aux / 64.0) * 4095.0 + 0.5), dull = floor(k / 128.0) / 31.0, high = mod(k, 128.0) / 64.0, fc = (0.04 + 0.96 * pow(1.0 - nv, 5.0)) * (1.0 - dull); // what assets/cars/live.js puts into aux: how dull the varnish is with dust, and how high over the road (0: nobody said)
          vec3 cc = mix(envAt(normalize(vec3(R.x, max(R.y, 0.0) * 0.85 + 0.02, R.z)), 0.03), canyon.rgb, opp * 0.85) * so; float down = smoothstep(0.05, -0.05, R.y);
          if (down > 0.0 && rf.a < 1.0) { float t = (high > 0.0 ? high : 0.6) / max(-R.y, 0.015); float lit = L.y > 0.0 ? sunShadow(wp + R * min(t, 40.0) + vec3(0.0, 0.04, 0.0), vec3(0.0, 1.0, 0.0), L, ns) : 0.0; cc = mix(cc, (uSunCol * max(L.y, 0.0) * lit + uSH[0] * 0.886 * mix(0.2, 0.8, smoothstep(0.1, 1.5, t * length(R.xz)))) * 0.09 / PI, down); } // below the horizon it mirrors the road, with the shade that lies on it
          float glint = ggx(N, V, L, 0.09 + 0.25 * dull) * fc; if (glint > 0.1 && sh > 0.0) glint *= smoothstep(0.15, 0.65, sunShadow(wp, N, L, ns)); // through leaves the sun makes no sparks in varnish
          cc = mix(cc, rf.rgb, rf.a); c = c * (1.0 - fc) + cc * fc + sun * glint; }
        if (nl > 0.0 && sh > 0.0 && !skin && !hair) { vec3 H = normalize(V + L); c += min(sun * ggx(N, V, L, rough) * fr(f0, sat(dot(V, H))) * glossy, vec3(400.0)); }
        if (flag == 0) { vec3 g = alb * aux * uGain; c += g * min(1.0, 6000.0 / max(max(g.r, max(g.g, g.b)), 1.0)); } // what shines by itself; too bright for the picture's numbers it keeps its hue
        vec3 ins, tr; aerial(uCam, dir, dist, ins, tr); if (!room) c = c * tr + ins;
        if (uDebug > 0.5) c = uDebug < 1.5 ? alb * 3.0 : uDebug < 2.5 ? N * 0.5 + 0.5 : uDebug < 3.5 ? vec3(aoT) : uDebug < 4.5 ? vec3(sh) : uDebug < 5.5 ? vec3(rough) : uDebug < 6.5 ? vec3(vis) : uDebug < 7.5 ? rf.rgb * rf.a : bounce * 3.0;
        o = vec4(max(c, vec3(0.0)), 0.0); // the fourth number belongs to the lamps drawn on top: their light over their distance, see columns.js
      }
      #endif
      #endif`, U = { ...this.view, ...this.g, ...this.skyU, ...this.sky.disc, ...this.sky.haze, ...fogU, ...this.shadows.uniforms, ...this.ambient, ...h.uniforms, tAO: { value: null }, tPrev: { value: null }, uPrevOn: { value: 0 }, tStand: { value: null }, tReach: { value: null }, uStand: { value: 0 }, uFit: { value: new THREE.Vector2(1, 1) }, tEnv: { value: this.sky.env.texture }, uDebug: { value: 0 }, uLeaf: this.leaf, uCrown: this.crown, uGain: frame.uGain, uSunDir: frame.uSunDir, uMoon: { value: new THREE.Vector4(0, -1, 0, 0) }, uShift: this.shift }, parts = ['sky', 'water', 'people', 'solid'].map((n, i) => new Pass(code(i), U, { name: 'light-' + n }));
    let film = null; const shade = this.shadows, wide = () => film ??= [...parts.slice(0, 3), new Pass('#define SUN_AWAY\n' + code(3), U, { name: 'light-solid-film' })]; // in a finished picture of a film a ridge a mile off throws the wide half-shade it throws in life (shadows.js)
    let close = null; // sky and water are the same from very near; people and solid things ask the fine map (macro.js), in programs of their own that nobody builds before they are wanted
    return { parts, uniforms: parts[0].uniforms, near: () => close ??= [parts[0], parts[1], ...['people', 'solid'].map((n, i) => new Pass((i ? '' : '#define FINE_SKIN\n') + code(i + 2, true), { ...U, ...this.nearby }, { name: `light-${n}-near` }))], render(r, to, near = false) { for (const p of near ? this.near() : shade.moments > 7 ? wide() : parts) p.render(r, to); }, drop() { for (const p of [...parts, ...film ?? [], ...close ?? []]) Pass.all.delete(p); } };
  }
  // Light by way of other surfaces, see bounce.js.
  setBounce(b, { defs, ambient }) { this.bounce = b; this.hooks = { lightDefs: defs, lightAmbient: ambient, uniforms: b.u }; this.pLight.drop(); this.pLight = this.lightPass(); }
  resize(w, h, dpr = 1) {
    this.cssW = w; this.cssH = h; this.dpr = dpr;
    this.r.setPixelRatio(1); const W = Math.round(w * dpr), H = Math.round(h * dpr), same = W === this.outW && H === this.outH; if (!same) this.r.setSize(W, H, false); this.outW = W; this.outH = H; const iw = Math.round(W * this.scale), ih = Math.round(H * this.scale); if (iw === this.w && ih === this.h) { this.camera.aspect = w / h; return; }
    this.w = iw; this.h = ih; this.camera.aspect = w / h; const keep = same && !this.first && this.hist ? this.old ?? this.hist[this.frameNo & 1] : null; /* only sharper or softer: the next frame goes on from the last picture, so nothing flashes */ for (const t of this.targets || []) { if (t === keep) continue; t.depthTexture?.dispose(); t.dispose(); } if (this.old && this.old !== keep) this.old.dispose(); this.old = keep; const T = THREE;
    this.gb = new T.WebGLRenderTarget(iw, ih, { format: T.RGBAIntegerFormat, type: T.UnsignedIntType, internalFormat: 'RGBA32UI', minFilter: T.NearestFilter, magFilter: T.NearestFilter, generateMipmaps: false, depthBuffer: true, colorSpace: T.NoColorSpace });
    this.gb.depthTexture = new T.DepthTexture(iw, ih, T.FloatType); this.gb.depthTexture.minFilter = this.gb.depthTexture.magFilter = T.NearestFilter;
    const aw = this.fine ? iw : Math.ceil(iw / 2), ah = this.fine ? ih : Math.ceil(ih / 2); const ao = { type: T.UnsignedByteType, format: T.RedFormat }; this.ao = rt(aw, ah, ao); this.aoB = rt(aw, ah, ao); this.hdr = rt(iw, ih); this.hist = [rt(iw, ih), rt(iw, ih)]; this.lumT = rt(128, 128, { mips: true }); this.exp ??= [rt(1, 1, { filter: T.NearestFilter }), rt(1, 1, { filter: T.NearestFilter })];
    this.bloom = []; let bw = iw >> 1, bh = ih >> 1; for (let i = 0; i < 6; i++) { this.bloom.push([rt(bw, bh), rt(bw, bh)]); bw = Math.max(2, bw >> 1); bh = Math.max(2, bh >> 1); }
    this.targets = [this.gb, this.ao, this.aoB, this.hdr, ...this.hist, this.lumT, ...this.bloom.flat()]; this.blank = true; /* made anew, nothing drawn into them yet */ const w0 = this.warm; if (!keep) { this.reset(); if (w0 > 4) this.warm = w0; } this.onResize?.(iw, ih);
  }
  // Compile everything at once instead of one after another at first use: the driver works on them in parallel.
  async compile() {
    const r = this.r, all = new Set(); r.setRenderTarget(this.hdr); for (const [s, cam] of [...Pass.all].map(p => [p.scene, Pass.camera]).concat([this.opaque, this.casters, this.water, this.forward].map(s => [s, this.camera]))) for (const m of r.compile(s, cam)) all.add(m); r.setRenderTarget(null); await built(r, [...all]);
    // The first control update reads the depth under the pointer. Cache the pick program's
    // uniform locations now, while the driver has caught up, before drawing the city.
    r.properties.get(this.pPick.material).currentProgram?.getUniforms();
  }
  // Sends the geometry and tables of everything new in the scenes to the graphics card at once, instead of all together at the first picture. Draws nothing: the camera looks at empty space, no triangle is asked for.
  send() {
    const r = this.r, list = []; let seen = this.sent; if (!seen) { seen = this.sent = new WeakSet(); list.push(new THREE.Mesh(new THREE.PlaneGeometry(1, 1))); } const tex = t => { if (!t?.isTexture || seen.has(t) || t.isRenderTargetTexture || t.isExternalTexture || !t.version) return; seen.add(t); r.initTexture(t); };
    for (const s of this.scenes) s.traverse(o => { const g = o.geometry; if (!g) return; for (const u of [o.material?.uniforms, o.own]) for (const k in u ?? {}) { const v = u[k]?.value; if (v?.isTexture) tex(v); else if (Array.isArray(v)) v.forEach(tex); } if (seen.has(g)) return; seen.add(g); list.push(o); }); if (!list.length) return;
    const Q = this.sending ??= { mat: new THREE.RawShaderMaterial({ glslVersion: THREE.GLSL3, vertexShader: 'void main() { gl_Position = vec4(2.0, 2.0, 2.0, 1.0); }', fragmentShader: 'precision mediump float; out vec4 o; void main() { o = vec4(0.0); }' }), cam: new THREE.PerspectiveCamera(1, 1, 0.1, 1), to: rt(1, 1) }; Q.cam.position.set(0, 1e6, 0); Q.cam.lookAt(0, 2e6, 0.1); Q.cam.updateMatrixWorld(true);
    const scene = new THREE.Scene(), was = list.map(o => [o, o.frustumCulled, o.visible, o.geometry.drawRange]), old = r.getRenderTarget(); scene.children = list; scene.overrideMaterial = Q.mat; scene.matrixWorldAutoUpdate = false; for (const o of list) { o.frustumCulled = false; o.visible = true; o.geometry.drawRange = { start: 0, count: 0 }; } r.setRenderTarget(Q.to); try { r.render(scene, Q.cam); } finally { for (const [o, f, v, d] of was) { o.frustumCulled = f; o.visible = v; o.geometry.drawRange = d; } scene.children = []; r.setRenderTarget(old); }
  }
  reset() { this.first = true; this.warm = 0; }
  settle() { for (const s of this.scenes) if (s.children.length !== s.settled) { s.settled = s.children.length; s.updateMatrixWorld(true); if (s === this.forward) s.traverse(({ material: m }) => { if (m?.blending === THREE.CustomBlending && m.blendDst !== THREE.OneFactor && m.blendDstAlpha !== THREE.OneFactor) { m.blendSrcAlpha = THREE.ZeroFactor; m.blendDstAlpha = THREE.OneFactor; } }); } } // wires and glass leave the fourth number of the picture alone, it belongs to the lamps
  // Distance in metres to whatever is drawn at a screen position (0..1, y up), read back without stalling. The sea counts as a surface. 0 means sky; undefined means a reading is already under way.
  async pick(x, y) { return (await this.readAt(x, y, 0))?.[4]; }
  // The same for nine points `step` pixels apart, nearest first: [[distance, x offset, y offset (down) in CSS pixels, is it a leaf], ...].
  async pickAround(x, y, step) { const b = await this.readAt(x, y, step), k = step / this.dpr; return b && [4, 1, 3, 5, 7, 0, 2, 6, 8].map(i => [b[i], (i % 3 - 1) * k, -(Math.floor(i / 3) - 1) * k, b.leaf[i]]); }
  async readAt(x, y, step) {
    if (this.picking || this.first || this.blank) return undefined; /* a buffer without a picture has no texture yet, and the graphics card would refuse the reading */ this.picking = true; this.pickT ??= rt(3, 3, { type: THREE.FloatType, filter: THREE.NearestFilter });
    this.pPick.uniforms.uAt.value.set(x, y); this.pPick.uniforms.uStep.value.set(step / this.outW, step / this.outH); this.pPick.render(this.r, this.pickT); this.r.setRenderTarget(null); const b = new Float32Array(36); let ok = true; try { await this.r.readRenderTargetPixelsAsync(this.pickT, 0, 0, 3, 3, b); } catch { ok = false; } this.picking = false; return ok ? Object.assign(Array.from({ length: 9 }, (_, i) => b[i * 4]), { leaf: Array.from({ length: 9 }, (_, i) => b[i * 4 + 1] > 0.5) }) : undefined;
  }
  // Brightness by region, see local.js: await engine.readyLocal() before engine.exposure.uLocal is set for the first time.
  async readyLocal() { const l = this.local ?? new (await import('./local.js')).Local(this, this.finalWith); await l.ready(); this.local ??= l; }
  // Pictures from very near, see macro.js: await engine.readyMacro() before engine.macro is set for the first time.
  get macro() { return this.focus ?? null; }
  set macro(v) { this.focus = v; if (v) this.soon('fineMap', this.readyMacro); }
  // It throws with the name of the shader if one of them does not work on this computer; the picture would be black. Until all of them do, nothing that stands in the city is touched, and whoever calls again starts from the beginning.
  async readyMacro() { const m = this.fineMap ?? new (await import('./macro.maps.js')).Macro(this); await this.closeGlass(Promise.all([linked(this.r, ...this.pLight.near(), ...this.cornersNear()), this.fog?.ready?.() /* a tower through a long lens: the fog behind it, see fogbank.js */])); this.fineMap ??= m; }
  // From then on glass has to know the fine maps. Its new shader is tried on a copy, and the glass itself changes over when all of it works, together with what has been put up meanwhile. rest: what else has to be ready
  async closeGlass(rest) {
    const far = () => { const list = new Set(); this.forward.traverse(({ material: q }) => { if (farGlass(q)) list.add(q); }); return [...list]; }, tried = new Map();
    try {
      for (let q; (q = far().filter(g => !tried.has(g))).length || rest; rest = null) { for (const g of q) tried.set(g, new g.constructor({ name: g.name, glslVersion: g.glslVersion, vertexShader: g.vertexShader, fragmentShader: g.fragmentShader, uniforms: g.uniforms, defines: { ...g.defines, NEARBY: '' } })); await Promise.all([rest, linked(this.r, ...q.map(g => tried.get(g)))]); }
      for (const g of tried.keys()) { (g.defines ??= {}).NEARBY = ''; g.needsUpdate = true; } this.close = true; if (tried.size) await compiled(this.r, ...tried.keys()); // they take over the finished shaders of their copies, so those may go
    } finally { for (const c of tried.values()) c.dispose(); }
  }
  // Nobody loads the code or the shaders for either before they are asked for. Who has not waited gets ordinary pictures until they are there; sf.settle() waits.
  soon(what, ready) { if (!this[what] && !(this.asked ??= {})[what]) (this.baking ??= []).push(this.asked[what] = ready.call(this).catch(e => console.error('[engine]', e))); return this[what] ?? null; }
  render(dt, time) { try { this.moment(dt, time); } finally { const m = frame.uMacro.value; if (m.w) m.set(0, 0, 0, 0); /* or what is drawn next would think that it is seen from very near, whatever went wrong here */ } }
  moment(dt, time) {
    const r = this.r, cam = this.camera, v = this.view, w = this.w, h = this.h; r.info.reset(); this.frameNo++; this.dt = dt; const near = this.macro && this.sky.light.y > -0.01 ? this.fineMap ?? null : null; if (near) this.nearAt = this.frameNo; else if (this.fineMap?.rt && this.frameNo - this.nearAt > 600) this.fineMap.dispose(); if (!near) for (const b of this.nearby.uFineB.value) b.w = 0; // its 130 MB go back once nobody has looked closely for ten seconds
    frame.uPrevTime.value = this.first ? time : frame.uTime.value; frame.uTime.value = time; v.uFrame.value = this.shutter?.raw ? this.shutter.beat : this.frameNo; frame.uMoment.value.set(...(this.shutter?.raw ? [this.shutter.i, this.shutter.n] : [0, 1])); this.shadows.many(this.shutter?.raw ? this.shutter.n : 1, this.shutter?.i); frame.uFrameNo.value = v.uFrame.value % 64; this.skyU.uTime.value = time; frame.uSunDir.value.copy(this.sky.sun); frame.uNight.value = 1 - THREE.MathUtils.smoothstep(this.sky.sun.y, -0.09, 0.02); frame.uDusk.value = Math.asin(THREE.MathUtils.clamp(this.sky.sun.y, -1, 1)) * 180 / Math.PI - (this.early ?? 0) /* degrees by which a film lets the lamps be ahead of the sun */;
    this.sky.update(); const G = this.sky.gain; this.shift.value = G / (this.gainWas ?? G); this.gainWas = G; frame.uGain.value = G; frame.uLightDir.value.copy(this.sky.light); { const m = this.sky.moon; this.pLight.uniforms.uMoon.value.set(m.dir.x, m.dir.y, m.dir.z, Math.min(2500 * LUX * G, 1.5)); } this.balance(); { const far = THREE.MathUtils.clamp(Math.log(10.125 / Math.tan(cam.fov * Math.PI / 360) / 200) / Math.log(8), 0, 1); /* 0 up to a lens of 200 mm, 1 from 1600 mm on */ this.sky.clear(1 - 0.78 * far, 1 - 0.65 * far); } this.sea?.update(time); this.bounce?.advance(); this.afar.advance(); cam.updateProjectionMatrix(); cam.updateMatrixWorld(true); cam.matrixWorldInverse.copy(cam.matrixWorld).invert();
    const vp = new THREE.Matrix4().multiplyMatrices(cam.projectionMatrix, cam.matrixWorldInverse); if (!cam.reversedDepth) { cam._reversedDepth = true; cam.updateProjectionMatrix(); vp.multiplyMatrices(cam.projectionMatrix, cam.matrixWorldInverse); }
    if (this.first) frame.uPrevVP.value.copy(vp); else frame.uPrevVP.value.copy(frame.uCurVP.value); frame.uCurVP.value.copy(vp); frame.uCam.value.copy(cam.position); { const { x, y, z } = cam.position; frame.uCamLo.value.set(x - Math.fround(x), y - Math.fround(y), z - Math.fround(z)); }
    // Rotation-only reprojection for the sky.
    const rot = new THREE.Matrix4().extractRotation(cam.matrixWorld), pv = this.prevRot && !this.first ? this.prevRot : rot; this.pTAA.uniforms.uReproj.value.multiplyMatrices(this.prevProj && !this.first ? this.prevProj : cam.projectionMatrix, pv.clone().invert()); this.prevRot = rot; this.prevProj = cam.projectionMatrix.clone();
    this.shadows.onCascade = (c, scam, what) => { for (const s of this.sets) if (!what || (what === 'moving' ? s.moves : s.moves !== true)) s.shadow(scam, cam.position, what); }; for (const s of this.sets) s.flush?.(); this.settle(); this.shadows.update(this.casters, cam, this.sky.light, this.first, time); this.stars?.prepare(); this.beams?.prepare(dt); for (const g of this.glows) g.prepare(dt); this.lamps?.prepare(dt, this.first); if (near) { this.bounce?.stack?.(); near.draw(this.macro, this.shutter?.raw ? this.shutter.i : null); }
    const walls = this.roomWalls?.();
    this.opaque.roomMask = walls ? (this.mask ??= new WallMask()).set(cam, walls) : null;
    for (const s of this.sets) s.main(cam);
    const film = this.shutter, n = (film ? film.i : this.frameNo) % 16 + 1, [jx, jy] = !this.jitter ? [0, 0] : film?.raw ? [(film.i + 0.5) * 0.7548777 % 1 - 0.5, (film.i + 0.5) * 0.5698403 % 1 - 0.5] /* even for any number of moments: thin things that glide leave fewer stripes */ : [halton(n, 2) - 0.5, halton(n, 3) - 0.5], pm = cam.projectionMatrix; const p8 = pm.elements[8], p9 = pm.elements[9]; pm.elements[8] -= 2 * jx / w; pm.elements[9] -= 2 * jy / h; cam.projectionMatrixInverse.copy(pm).invert();
    v.uProj.value.set(pm.elements[0], pm.elements[5], pm.elements[8], pm.elements[9]); v.uDz.value.set(pm.elements[14], pm.elements[10]); v.uCamRot.value.setFromMatrix4(cam.matrixWorld); v.uRes.value.set(w, h);
    v.tDepth.value = this.gb.depthTexture; this.g.tG.value = this.gb.texture;
    if (near) { near.from(cam); frame.uRay.value.setFromMatrix4(cam.matrixWorld).multiply(PIX.set(2 / (w * pm.elements[0]), 0, (pm.elements[8] - 1) / pm.elements[0], 0, 2 / (h * pm.elements[5]), (pm.elements[9] - 1) / pm.elements[5], 0, 0, -1)); } else frame.uMacro.value.w = 0.25; r.setRenderTarget(this.gb); r.setClearColor(0, 0); r.clear(true, true, false); r.render(this.opaque, cam); this.opaque.roomMask = null; r.render(this.water, cam);
    { const [a, b] = near ? this.cornersNear() : [this.pAO, this.pAOb]; if (near) { a.uniforms.uAoR.value = near.reach(this.macro); a.uniforms.uThin.value = this.pAO.uniforms.uThin.value; } a.render(r, this.ao); b.uniforms.tIn.value = this.ao.texture; b.render(r, this.aoB); }
    const hist = this.hist[this.frameNo & 1], prev = this.old ?? this.hist[(this.frameNo + 1) & 1]; this.beforeLight?.(prev.texture, this.first); const l = this.pLight.uniforms; l.uStand.value = THREE.MathUtils.smoothstep(frame.uNight.value, 0.25, 0.9); if (l.uStand.value > 0) { this.columns ??= new Columns(this); this.columns.render(r, prev.texture); l.tStand.value = this.columns.out.textures[0]; l.tReach.value = this.columns.out.textures[1]; }
    l.tAO.value = this.aoB.texture; l.tPrev.value = prev.texture; l.uPrevOn.value = this.first ? 0 : 1; l.uDebug.value = this.debug; this.pLight.render(r, this.hdr, !!near); if (!this.debug) { this.lamps?.render(r, this.hdr); this.fog?.render(r, this.hdr); }
    r.setRenderTarget(this.hdr); r.sortObjects = true; r.render(this.forward, cam); r.sortObjects = false; frame.uMacro.value.set(0, 0, 0, 0); for (const o of this.overlays) o(this.hdr);
    pm.elements[8] = p8; pm.elements[9] = p9;
    const t = this.pTAA.uniforms; t.tCur.value = this.hdr.texture; t.tHist.value = prev.texture; t.uReset.value = this.first || film?.raw ? 1 : 0; t.uWas.value.set(prev.width, prev.height); t.uJit.value.set(-2 * jx / w, -2 * jy / h); this.pTAA.render(r, hist); if (this.old) { this.old.dispose(); this.old = null; }
    const whole = film ? film.add(r, hist, this.shift.value, this) : hist; if (!whole) { this.first = this.blank = false; return; } if (film) this.dt = dt = film.dt; // the last of several moments of a film picture: what follows counts whole pictures
    { const E = this.sky.u.uSunCol.value, y = Math.max(this.sky.light.y, 0), H = this.sky.sh[0], L = c => 0.2126 * c.x + 0.7152 * c.y + 0.0722 * c.z; { const y = this.sky.sun.y, S = THREE.MathUtils.smoothstep; this.exposure.uKey.value.w = -2.12 - 0.70 * (1 - S(y, -0.03, 0.12)) + 0.25 * S(-y, 0.09, 0.2); this.exposure.uKey.value.y = this.shade + (this.dark - this.shade) * S(-y, 0.03, 0.15); } /* dusk and night are meant to look like it; eyes open further in the dark */ this.exposure.uKey.value.x = Math.log2((L(E) * y + L(H) * 0.886 + this.street * G * frame.uNight.value) / Math.PI * this.keyed + 1e-4); }
    this.pLum.uniforms.tIn.value = whole.texture; { const F = this.pLum.uniforms.uFace.value.copy(this.sky.sun).transformDirection(cam.matrixWorldInverse), z = this.sky.disc.uDisc.value.x * pm.elements[5] / 2; if (z > 0.03 && F.z < 0 && this.sky.sun.y > -0.012) F.set(0.5 - F.x / F.z * pm.elements[0] / 2, 0.5 - F.y / F.z * pm.elements[5] / 2, z * 1.02); else F.z = 0; } this.pLum.render(r, this.lumT); const eye = this.eye = (this.eye ?? 0) ^ 1, e = this.exp[eye], ep = this.exp[eye ^ 1]; const ad = this.pAdapt.uniforms; ad.uWhite.value.y = this.white * THREE.MathUtils.smoothstep(this.sky.sun.y, 0.0, 0.14) * (1 - this.into) /* a sunset has colours, not white */; ad.tL.value = this.lumT.texture; ad.tPrev.value = ep.texture; ad.uK.value = this.warm++ < 4 ? 1 : 1 - Math.exp(-Math.max(Math.min(dt, 0.1), this.passed ?? 0) * 1.6); this.passed = 0; /* passed: seconds the eye had out there, where a film lets hours go by in a moment */ if (film) { const s = this.shift.value; this.shift.value = film.shift; this.pAdapt.render(r, e); this.shift.value = s; } else this.pAdapt.render(r, e);
    let src = whole.texture; for (let i = 0; i < 6; i++) { const d = this.pDown.uniforms; d.tIn.value = src; d.uPx.value.set(0.5 / this.bloom[i][0].width, 0.5 / this.bloom[i][0].height); d.uFirst.value = i === 0 ? 1 : 0; this.pDown.render(r, this.bloom[i][0]); src = this.bloom[i][0].texture; }
    for (let i = 4; i >= 0; i--) { const u = this.pUp.uniforms; u.tIn.value = src; u.tAdd.value = this.bloom[i][0].texture; u.uPx.value.set(1 / this.bloom[i + 1][0].width, 1 / this.bloom[i + 1][0].height); this.pUp.render(r, this.bloom[i][1]); src = this.bloom[i][1].texture; }
    this.picture(THREE.MathUtils.lerp(...this.contrast, frame.uNight.value)); const f = this.pFinal.uniforms; f.tIn.value = whole.texture; f.tBloom.value = src; f.uBloom.value = 0.022 + 0.05 * Math.min(1, this.pLum.uniforms.uFace.value.z * 2.5) /* a sun that fills much of the picture shines past the edges of whatever stands before it */; f.tExp.value = e.texture; f.uPx.value.set(1 / w, 1 / h); f.uSharp.value = film?.raw ? 0.04 : 0.15; /* makes up for what the smoothing over time blurs. A picture added up from many moments is not blurred: there the same strength would draw a bright line round every roof, and teeth where it runs aslant */ f.uSeed.value = (film ? film.frame : this.frameNo) % 64 / 64; const { x: hold, y: lift } = this.exposure.uLocal.value, region = hold || lift ? this.soon('local', this.readyLocal) : null; region?.measure(r, whole.texture, w, h); this.pFinal.scene.children[0].material = (region?.pass ?? this.pFinal).material; this.pFinal.render(r, null); this.first = this.blank = false;
  }
}
