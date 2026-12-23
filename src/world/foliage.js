import * as THREE from 'three';
import { gMaterial, FLAG } from '../engine/materials.js';
import { COMMON, Pass, rt } from '../engine/common.js';
import { Mesher } from './kit.js';

// Plants are drawn as cards: small photographs of real leaf geometry. `bakeSheet` takes those photographs on the GPU at load,
// `Plant` collects cards and bark into one geometry, and `foliageMaterial` draws it with wind, translucency and dissolving levels of detail.

const BAKE_V = `precision highp float; in vec3 position; in vec4 normal; in vec4 aCol; in vec4 aMat; uniform mat4 projectionMatrix, viewMatrix; out vec3 vN; out vec4 vC; out vec4 vM; out float vZ; void main() { vN = normal.xyz; vC = aCol; vM = aMat; vZ = position.z; gl_Position = projectionMatrix * viewMatrix * vec4(position, 1.0); }`;
const BAKE_F = COMMON + `layout(location = 0) out vec4 a; layout(location = 1) out vec4 b; in vec3 vN; in vec4 vC; in vec4 vM; in float vZ; uniform vec2 uZ;
void main() { vec3 n = normalize(vN); if (!gl_FrontFacing) n = -n; vec3 c = vC.rgb; c = c * (c * (c * 0.305306011 + 0.682171111) + 0.012522878); float ao = mix(0.42, 1.0, smoothstep(uZ.x, uZ.y, vZ)); a = vec4(c, 1.0); b = vec4(n.xy * 0.5 + 0.5, vM.w / 255.0, ao); }`;
// Average the covered part only, so edges keep leaf colour instead of fading to black, and keep the covered area equal in every mip.
const DOWN_F = `
in vec2 vUv; out vec4 o; uniform sampler2D tA, tB; uniform float uLod, uGain, uWhich;
void main() {
  float k = textureLod(tA, vUv, uLod).a, L = uLod; vec4 c = textureLod(tA, vUv, L), d = textureLod(tB, vUv, L);
  for (int i = 0; i < 6; i++) { if (c.a > 0.02) break; L += 1.0; c = textureLod(tA, vUv, L); d = textureLod(tB, vUv, L); }
  float w = max(c.a, 1e-3);
  o = uWhich < 0.5 ? vec4(sqrt(sat(c.rgb / w)), sat(k * uGain)) : sat(d / w);
}`;

// cells: [columns, rows]. build(mesher, index, rng) models one sprig in the square -0.5..0.5, facing +z, stem at the bottom centre.
// Colour comes from `use({ color })`; `aux` is how much light passes through (about 0.8 for thin leaves, 0 for stems).
// Returns { alb, nor, rects }: colour (square-root encoded) with coverage, and normal.xy, translucency, occlusion.
export function bakeSheet(engine, { size = 1024, cells = [2, 2], build, seed = 1, depth = 0.25, over = 2 }) {
  const r = engine.r, S = size * over, [nx, ny] = cells, rects = [];
  let s = seed * 7919; const rng = () => { s = (s + 0x6D2B79F5) | 0; let t = Math.imul(s ^ (s >>> 15), 1 | s); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
  const m = new Mesher();
  for (let k = 0; k < nx * ny; k++) {
    const i = k % nx, j = Math.floor(k / nx);
    m.at({ p: [(i + 0.5) / nx, (j + 0.5) / ny, 0], s: [0.98 / nx, 0.98 / ny, 1 / Math.max(nx, ny)] }, () => build(m, k, rng));
    rects.push([i / nx, j / ny, (i + 1) / nx, (j + 1) / ny]);
  }
  // Photograph the geometry at `over` times the final size.
  const mat = new THREE.RawShaderMaterial({ glslVersion: THREE.GLSL3, vertexShader: BAKE_V, fragmentShader: BAKE_F, side: THREE.DoubleSide, uniforms: { uZ: { value: new THREE.Vector2(-depth, depth * 0.4) } } });
  const mesh = new THREE.Mesh(m.build(), mat), scene = new THREE.Scene(), cam = new THREE.OrthographicCamera(0, 1, 1, 0, -2, 2); mesh.frustumCulled = false; scene.add(mesh);
  const src = rt(S, S, { mips: true, count: 2, depth: true }), oldC = r.getClearColor(new THREE.Color()), oldA = r.getClearAlpha();
  r.setRenderTarget(src); r.setClearColor(0, 0); r.clear(true, true, false); r.render(scene, cam); r.setRenderTarget(null); r.setClearColor(oldC, oldA);
  // The fraction of texels that pass the alpha test must not change with distance, so each mip gets its own gain.
  const first = Math.log2(over), levels = Math.log2(size) + 1, N = 256, probe = rt(N, N, { type: THREE.UnsignedByteType }), read = new Uint8Array(N * N * 4);
  const show = new Pass(`in vec2 vUv; out vec4 o; uniform sampler2D tA; uniform float uLod; void main() { o = vec4(textureLod(tA, vUv, uLod).a); }`, { tA: { value: src.textures[0] }, uLod: { value: 0 } });
  const load = lod => { show.uniforms.uLod.value = lod; show.render(r, probe); r.readRenderTargetPixels(probe, 0, 0, N, N, read); }, cover = g => { let n = 0; for (let i = 0; i < read.length; i += 4) if (read[i] / 255 * g > 0.5) n++; return n; };
  load(first); const want = cover(1), gains = [1]; for (let l = 1; l < levels; l++) { load(first + l); let lo = 0.5, hi = 6; for (let k = 0; k < 10; k++) { const g = (lo + hi) / 2; if (cover(g) < want) lo = g; else hi = g; } gains.push((lo + hi) / 2); }
  const down = new Pass(DOWN_F, { tA: { value: src.textures[0] }, tB: { value: src.textures[1] }, uLod: { value: 0 }, uGain: { value: 1 }, uWhich: { value: 0 } }, { name: 'bake-down' });
  const out = [0, 1].map(which => {
    const t = new THREE.WebGLRenderTarget(size, size, { type: THREE.UnsignedByteType, depthBuffer: false, generateMipmaps: true, minFilter: THREE.LinearMipmapLinearFilter, magFilter: THREE.LinearFilter, colorSpace: THREE.NoColorSpace, anisotropy: 8 }), u = down.uniforms; u.uWhich.value = which;
    for (let l = 0; l < levels; l++) { t.viewport.set(0, 0, size >> l, size >> l); t.scissor.set(0, 0, size >> l, size >> l); u.uLod.value = first + l; u.uGain.value = gains[l]; down.render(r, t, 0, l); t.texture.generateMipmaps = false; }
    return t.texture;
  });
  r.setRenderTarget(null); src.dispose(); probe.dispose(); mesh.geometry.dispose();
  return { alb: out[0], nor: out[1], rects, size };
}

// Attributes: position f32x3, normal i8x4n (crown normal for leaves), aUv f32x3 (u, v, 0 bark / 1 leaf), aData u8x4n (occlusion, sway weight, phase, hue shift)
export class Plant {
  constructor(sheet) { this.sheet = sheet; this.pos = []; this.nor = []; this.uv = []; this.dat = []; this.idx = []; }
  get tris() { return this.idx.length / 3; }
  vert(p, n, u, v, k, ao, sway, phase, hue) { const l = Math.hypot(n[0], n[1], n[2]) || 1; this.pos.push(p[0], p[1], p[2]); this.nor.push(n[0] / l, n[1] / l, n[2] / l); this.uv.push(u, v, k); this.dat.push(ao, sway, phase, hue); return this.pos.length / 3 - 1; }
  // One sprig: stem at `p`, growing along `up`, facing `face`. `bend` curls the card so it never shows as a flat sheet. `crown` is the outward normal used for soft shading.
  card({ p, up, face, w, h = w, cell = 0, crown = face, ao = 1, sway = 0.5, phase = 0, hue = 0.5, bend = 0.25, nx = 1, ny = 2, flip = false, anchor = 0 }) {
    const U = nv(up), F0 = nv(face), R = nv(cross(U, F0)), F = cross(R, U), r = this.sheet.rects[cell % this.sheet.rects.length], id = [];
    for (let j = 0; j <= ny; j++) for (let i = 0; i <= nx; i++) { const u = i / nx, v = j / ny, x = (u - 0.5) * w, y = (v - anchor) * h, c = -bend * w * (4 * (u - 0.5) * (u - 0.5) * 0.5 + v * v * 0.6); const q = [0, 1, 2].map(k => p[k] + R[k] * x + U[k] * y + F[k] * c); const fu = flip ? 1 - u : u; id.push(this.vert(q, crown, r[0] + (r[2] - r[0]) * fu, r[1] + (r[3] - r[1]) * v, 1, ao, sway, phase, hue)); }
    for (let j = 0; j < ny; j++) for (let i = 0; i < nx; i++) { const a = id[j * (nx + 1) + i], b = a + 1, c = a + nx + 1, d = c + 1; this.idx.push(a, b, d, a, d, c); } return this;
  }
  // Tapered limb through `path` ([x,y,z] points) with radii per point.
  limb(path, radii, seg = 7, { ao = 1, sway = (i, t) => 0, phase = 0, vscale = 1 } = {}) {
    const n = path.length; let ref = [0.13, 0.05, 1], prev = null, len = 0; for (let i = 0; i < n; i++) { const t = nv(sub(path[Math.min(n - 1, i + 1)], path[Math.max(0, i - 1)])); let a = cross(t, ref); if (Math.hypot(...a) < 1e-3) a = cross(t, [1, 0, 0]); a = nv(a); const b = cross(a, t); ref = cross(t, a).map(x => -x); if (i) len += Math.hypot(...sub(path[i], path[i - 1])); const row = []; for (let k = 0; k <= seg; k++) { const an = k / seg * Math.PI * 2, d = [0, 1, 2].map(q => a[q] * Math.cos(an) + b[q] * Math.sin(an)); row.push(this.vert([0, 1, 2].map(q => path[i][q] + d[q] * radii[i]), d, k / seg * Math.max(1, Math.round(radii[0] * 12)), len * vscale, 0, typeof ao === 'function' ? ao(i / (n - 1)) : ao, sway(i, i / (n - 1)), phase, 0.5)); } if (prev) for (let k = 0; k < seg; k++) this.idx.push(prev[k], prev[k + 1], row[k + 1], prev[k], row[k + 1], row[k]); prev = row; } return this;
  }
  build() { const g = new THREE.BufferGeometry(), n = this.pos.length / 3, nn = new Int8Array(n * 4), dd = new Uint8Array(n * 4); for (let i = 0; i < n; i++) { for (let k = 0; k < 3; k++) nn[i * 4 + k] = Math.round(this.nor[i * 3 + k] * 127); for (let k = 0; k < 4; k++) dd[i * 4 + k] = Math.round(Math.max(0, Math.min(1, this.dat[i * 4 + k])) * 255); } g.setAttribute('position', new THREE.BufferAttribute(new Float32Array(this.pos), 3)); g.setAttribute('normal', new THREE.BufferAttribute(nn, 4, true)); g.setAttribute('aUv', new THREE.BufferAttribute(new Float32Array(this.uv), 3)); g.setAttribute('aData', new THREE.BufferAttribute(dd, 4, true)); g.setIndex(new THREE.BufferAttribute(n > 65535 ? new Uint32Array(this.idx) : new Uint16Array(this.idx), 1)); g.computeBoundingSphere(); g.computeBoundingBox(); return g; }
}
const sub = (a, b) => [a[0] - b[0], a[1] - b[1], a[2] - b[2]], cross = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]], nv = a => { const l = Math.hypot(a[0], a[1], a[2]) || 1; return [a[0] / l, a[1] / l, a[2] / l]; };
export const vec = { sub, cross, nv };

// Wind: the whole plant leans with slow gusts travelling downwind, limbs sway by weight, leaves flutter. Evaluated for this frame and the last so motion vectors are exact.
export const WIND = /* glsl */`
float gust(vec2 p, float t) { vec2 q = p * 0.021 - uWind.xy * t * 0.16; return 0.35 + 0.9 * vnoise(q) + 0.35 * vnoise(q * 2.7 + 9.1); }
vec3 windAt(vec3 w, vec3 root, float weight, float phase, float leaf, float h, float t) {
  float g = gust(root.xz, t) * uWind.z, ph = phase * 6.2831853 + dot(root.xz, vec2(0.37, 0.51)); vec3 dir = vec3(uWind.x, 0.0, uWind.y), side = vec3(-uWind.y, 0.0, uWind.x);
  float slow = sin(t * 0.9 + ph * 0.35), mid = sin(t * 2.1 + ph) * 0.6 + sin(t * 3.4 + ph * 1.7) * 0.4, fast = sin(t * 7.3 + ph * 3.1 + dot(w, vec3(2.1, 1.3, 1.7))) * 0.6 + sin(t * 11.9 + ph * 5.0 + dot(w, vec3(3.7, 2.9, 4.1))) * 0.4;
  float bend = 0.0011 * h * h / (1.0 + 0.05 * h); vec3 o = dir * g * bend * (0.8 + 0.45 * slow) + side * g * bend * 0.35 * sin(t * 0.7 + ph * 0.2);
  o += (dir * (0.45 + 0.55 * mid) + side * 0.5 * mid + vec3(0.0, 0.35 * mid, 0.0)) * weight * g * 0.075; o += (dir * 0.4 + side * 0.6 + vec3(0.0, 0.7, 0.0)) * fast * weight * leaf * g * 0.018; return o;
}`;
const FADE = /* glsl */`flat in float vFade; float dn(float f) { return fract(52.9829189 * fract(dot(gl_FragCoord.xy + 5.588238 * f, vec2(0.06711056, 0.00583715)))); }`;
// bark: { a, b } two sRGB hex colours, `scale` of the furrows. hue: how far individual plants and sprigs drift from the sheet colour.
export function foliageMaterial(sheet, { bark = { a: '#5a4d40', b: '#8a7f70', scale: 1, style: 0 }, hue = 0.12, trans = 1, rough = 0.5, normalMix = 0.55, windScale = 1, name = 'foliage' } = {}) {
  const c = h => new THREE.Color(h);
  const vert = /* glsl */`
in vec3 position; in vec4 normal; in vec3 aUv; in vec4 aData; in mat4 instanceMatrix; in vec4 iTint; ${WIND}
out vec3 vUv;
#ifndef SHADOW
out vec4 vD; out vec3 vObj; flat out vec4 vI;
#endif
flat out float vFade;
void main() { vFade = iTint.a; vec3 w = (instanceMatrix * vec4(position, 1.0)).xyz, root = instanceMatrix[3].xyz; float h = max(0.0, w.y - root.y); vUv = aUv;
  vec3 now = w + windAt(w, root, aData.y * ${windScale.toFixed(3)}, aData.z, aUv.z, h * ${windScale.toFixed(3)}, uTime);
#ifndef SHADOW
  vD = aData; vObj = position; vI = vec4(iTint.rgb, hash12(floor(root.xz * 3.0))); vec3 before = w + windAt(w, root, aData.y * ${windScale.toFixed(3)}, aData.z, aUv.z, h * ${windScale.toFixed(3)}, uPrevTime);
  emit(now, before, normalize(mat3(instanceMatrix) * normal.xyz));
#else
  emit(now, now, vec3(0.0, 1.0, 0.0));
#endif
}`;
  const frag = /* glsl */`
in vec3 vUv; in vec4 vD; in vec3 vObj; flat in vec4 vI; uniform sampler2D tAlb, tNor; uniform vec3 uBarkA, uBarkB; uniform vec4 uP; ${FADE}
void main() { float n = dn(uFrameNo); if (vFade < 0.999 && (vFade > 0.0 ? n > vFade : n < -vFade)) discard;
  vec3 N = normalize(vN);
  if (vUv.z < 0.5) { // bark: furrows from stretched noise, or smooth and blotched
    vec2 q = vUv.xy * vec2(1.0, 2.2) * uP.x; float f = vnoise(q * vec2(9.0, 2.2) + vnoise(q * 3.0) * 1.5), g = vnoise(q * vec2(31.0, 9.0)), b = smoothstep(0.42, 0.58, fbm(q * vec2(1.4, 1.1) + 3.0)); float t = uP.w > 0.5 ? b * 0.85 + 0.15 * g : f * 0.75 + g * 0.25; vec3 c = mix(uBarkA, uBarkB, t); c *= 0.82 + 0.3 * g; vec2 e = vec2(dFdx(t), dFdy(t)); vec3 dx = dFdx(vWorld), dy = dFdy(vWorld); float amp = uP.w > 0.5 ? 0.002 : 0.012; vec3 r1 = cross(dy, N), r2 = cross(N, dx); float det = dot(dx, r1); vec3 gr = sign(det) * (e.x * r1 + e.y * r2) * amp; N = normalize(abs(det) * N - gr); writeG(c, N, 0.88, 0.0, 0.0, 0.0, vD.x); return; }
  vec4 a = texture(tAlb, vUv.xy, uMipBias), m = texture(tNor, vUv.xy, uMipBias); float al = a.a, w = max(fwidth(al), 1e-3); al = sat((al - 0.5) / w + 0.5); if (al < 0.06 + 0.88 * n) discard;
  vec3 face = normalize(cross(dFdx(vWorld), dFdy(vWorld))); if (dot(face, uCam - vWorld) < 0.0) face = -face; vec2 t2 = (m.xy * 2.0 - 1.0) * (gl_FrontFacing ? 1.0 : -1.0); vec3 leafN = perturb(face, vWorld, vUv.xy, vec3(t2, sqrt(max(0.05, 1.0 - dot(t2, t2)))));
  // Blend the blade's own normal with the outward normal of the crown: close up you see leaves, from afar a rounded mass.
  N = normalize(mix(leafN, N, uP.y)); vec3 c = a.rgb * a.rgb; float h1 = (vD.w - 0.5) * 2.0 * uP.z, h2 = (vI.w - 0.5) * 2.0 * uP.z; c *= vI.rgb * vec3(1.0 + h1 * 0.9 + h2 * 0.7, 1.0 + h1 * 0.35 + h2 * 0.25, 1.0 - h1 * 0.3 - h2 * 0.2); writeG(c, N, ${rough.toFixed(2)}, 0.0, ${FLAG.FOLIAGE}.0, m.z * ${trans.toFixed(2)}, vD.x * m.w);
}`;
  const shadowFrag = /* glsl */`in vec3 vUv; uniform sampler2D tAlb; out vec4 o; void main() { if (vUv.z > 0.5 && texture(tAlb, vUv.xy).a < 0.42) discard; o = vec4(1.0); }`;
  return gMaterial({ name, vert, frag, shadowFrag, side: THREE.DoubleSide, uniforms: { tAlb: { value: sheet.alb }, tNor: { value: sheet.nor }, uBarkA: { value: c(bark.a) }, uBarkB: { value: c(bark.b) }, uP: { value: new THREE.Vector4(bark.scale ?? 1, normalMix, hue, bark.style ?? 0) } } });
}
