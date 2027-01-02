import * as THREE from 'three';
import { Pass, rt, SHLIGHT, GAIN } from './common.js';
import { frame } from './materials.js';

// Light that arrives by way of other surfaces, and how much sky each place can see.
// The neighbourhood is photographed once from straight above: height of roofs and ground, height of tree crowns, colour. Rays are then marched through
// that height map from a grid of probes, six layers above the ground. Each probe keeps the visible share of the sky and the light reflected towards it.
// Windows and car paint use the same map to reflect the houses across the street.

export const HEIGHTS = /* glsl */`
uniform sampler2D tTop, tTopC, tSunH, tPG; uniform vec4 uBox; uniform vec3 uTopY; // box: west, north, width, depth. tTop: roofs and ground, tree tops. uTopY: highest roof, highest tree, 0
vec2 boxUv(vec2 p) { return vec2((p.x - uBox.x) / uBox.z, 1.0 - (p.y - uBox.y) / uBox.w); }
vec2 cellMid(vec2 p) { vec2 s = vec2(textureSize(tTop, 0)); return (floor(boxUv(p) * s) + 0.5) / s; } // the middle of a cell: heights are read whole, except by mirror images, which blend them
float insideBox(vec2 p, float m) { vec2 a = (p - uBox.xy) / m, b = (uBox.xy + uBox.zw - p) / m; return sat(min(min(a.x, a.y), min(b.x, b.y))); }
float groundY(vec2 p) { return textureLod(tPG, boxUv(p), 0.0).r; }
// Share of sunlight at a point just off a surface. tSunH holds the height above which the sun is in view: over roofs, over tree crowns.
float sunAtPoint(vec3 p) { vec2 s = textureLod(tSunH, cellMid(p.xz), 0.0).rg; return smoothstep(-0.4, 0.8, p.y - s.x) * mix(0.28, 1.0, smoothstep(-0.8, 1.5, p.y - s.y)); }
#ifndef HU
#define HU cellMid
#endif
#ifdef LEAFSUN
float gLeaves = 0.0; // what the ray has lost to leaves the sun reaches over the roofs: a tree in a shaded yard does not shine like one in the park
#endif
// Walk along a ray until it enters something solid. Returns the distance, or -1 for open sky. thru: what leaves let pass.
float walk(vec3 o, vec3 d, float t, float grow, int steps, float reach, inout float thru, out vec3 q) {
  float dt = t; q = o; for (int i = 0; i < steps; i++) {
    q = o + d * t; if (t > reach || (d.y >= 0.0 && q.y > uTopY.x && q.y > uTopY.y)) return -1.0; vec2 h = textureLod(tTop, HU(q.xz), 0.0).rg; if (q.y < h.x) { // step back to the surface
      float a = t - dt, b = t; for (int k = 0; k < 4; k++) { float m = 0.5 * (a + b); vec3 r = o + d * m; if (r.y < textureLod(tTop, HU(r.xz), 0.0).r) b = m; else a = m; } q = o + d * a; return a; }
    if (q.y < h.y) { float g = groundY(q.xz), low = max(g + 2.2, h.y - 0.72 * (h.y - g)); if (q.y > low) { float left = exp(-0.34 * min(dt, 5.0));
#ifdef LEAFSUN
      gLeaves += thru * (1.0 - left) * smoothstep(-0.4, 0.8, q.y - textureLod(tSunH, cellMid(q.xz), 0.0).r);
#endif
      thru *= left; } }
    dt = t * (grow - 1.0) + 0.05; t += dt; }
  return -1.0; }
// What a ray has hit: outward normal and colour. Steep places in the height map are walls.
void surfaceAt(vec3 q, vec3 d, out vec3 n, out vec3 alb) {
  float e = 1.1; vec2 p = q.xz + normalize(d.xz + 1e-5) * 0.5; float a = textureLod(tTop, HU(p + vec2(e, 0)), 0.0).r, b = textureLod(tTop, HU(p - vec2(e, 0)), 0.0).r, c = textureLod(tTop, HU(p + vec2(0, e)), 0.0).r, f = textureLod(tTop, HU(p - vec2(0, e)), 0.0).r, h = textureLod(tTop, HU(p), 0.0).r;
  vec2 g = vec2(a - b, c - f) / (2.0 * e); if (h - q.y > 0.9 + abs(d.y) * 1.2) { n = length(g) > 0.3 ? normalize(vec3(-g.x, 0.0, -g.y)) : -normalize(vec3(d.x, 0.0, d.z) + 1e-5); if (dot(n, d) > 0.0) n = -normalize(vec3(d.x, 0.0, d.z)); alb = vec3(0.50, 0.475, 0.435); }
  else { g = clamp(g, vec2(-0.7), vec2(0.7)); n = normalize(vec3(-g.x, 1.0, -g.y)); vec3 s = textureLod(tTopC, boxUv(p), 0.0).rgb; alb = s * s; }
}
`;
const LAYERS = [0.7, 3, 7, 13, 22, 38], COLS = 3, ROWS = 2;
export const PROBES = GAIN + /* glsl */`
#ifdef STACKED
uniform sampler2DArray tP;
#define PROBES0(u) textureLod(tP, vec3(u, 0.0), 0.0)
#define PROBES1(u) textureLod(tP, vec3(u, 1.0), 0.0)
#define PROBES2(u) textureLod(tP, vec3(u, 2.0), 0.0)
#else
uniform sampler2D tP0, tP1, tP2;
#define PROBES0(u) textureLod(tP0, u, 0.0)
#define PROBES1(u) textureLod(tP1, u, 0.0)
#define PROBES2(u) textureLod(tP2, u, 0.0)
#endif
uniform vec3 uPN; uniform float uPOn, uLevel; // cells east, cells south, spacing. uLevel: how the daylight of this moment compares with that in which the probes were worked out
void probe(vec3 p, out vec4 v, out vec4 b, out vec4 d) { // everything weighted by validity, which ends up in b.a
  const float H[6] = float[6](${LAYERS.map(v => v.toFixed(1)).join(', ')}); vec2 g = clamp((p.xz - uBox.xy) / uPN.z, vec2(0.5), uPN.xy - 0.5), A = 1.0 / (uPN.xy * vec2(${COLS}.0, ${ROWS}.0)); float h = p.y - groundY(p.xz); int k = 0; for (int i = 0; i < 4; i++) if (h > H[i + 1]) k = i + 1; float f = sat((h - H[k]) / (H[k + 1] - H[k]));
  vec2 u0 = (vec2(k % ${COLS}, k / ${COLS}) * uPN.xy + g) * A, u1 = (vec2((k + 1) % ${COLS}, (k + 1) / ${COLS}) * uPN.xy + g) * A; v = mix(PROBES0(u0), PROBES0(u1), f); b = mix(PROBES1(u0), PROBES1(u1), f); d = mix(PROBES2(u0), PROBES2(u1), f); }
// Sky seen (for a surface facing n, as a share of what an open place would see) and reflected light, already divided by pi.
void probeLight(vec3 p, vec3 n, out float sky, out vec3 lit, out float open, out float ok) {
  vec4 v, b, d; probe(p, v, b, d); float w = b.a; ok = smoothstep(0.02, 0.2, w); w = 1.0 / max(w, 1e-3); v *= w; b *= w; d *= w;
  sky = sat((v.x + 0.6667 * dot(v.yzw, n)) / max(0.5 + 0.5 * n.y, 0.12)); lit = b.rgb * uGain * uLevel * max(0.0, 1.0 + 0.6667 * dot(d.xyz, n)); open = d.w; }
`;
const DIRS = 96, PER = 12;

export class Bounce {
  // box: [west, north, east, south] in metres; texel: size of a height map pixel; space: distance between probes.
  constructor(engine, { box, texel = 0.65, space = 4 }) {
    const [x0, z0, x1, z1] = box, w = x1 - x0, h = z1 - z0, W = Math.ceil(w / texel), H = Math.ceil(h / texel), nx = Math.ceil(w / space), nz = Math.ceil(h / space); this.e = engine; this.size = [W, H]; this.box = box;
    const tG = new THREE.DataTexture(new Uint16Array(nx * nz * 4), nx * 2, nz * 2, THREE.RedFormat, THREE.HalfFloatType); tG.minFilter = tG.magFilter = THREE.LinearFilter; tG.needsUpdate = true; const near = { filter: THREE.NearestFilter, type: THREE.FloatType };
    this.top = rt(W, H); this.topC = rt(W, H, { type: THREE.UnsignedByteType }); this.sunH = rt(W, H, { ...near, format: THREE.RGFormat }); const P = () => { const t = rt(nx * COLS, nz * ROWS, { count: 3 }); return t; }; this.vol = P(); this.N = [nx, nz];
    // Retire the old handles before a restored context can request a different format.
    engine.r.domElement?.addEventListener('webglcontextlost', this.top.dispose.bind(this.top));
    this.u = { tTop: { value: this.top.texture }, tTopC: { value: this.topC.texture }, tSunH: { value: this.sunH.texture }, tPG: { value: tG }, uBox: { value: new THREE.Vector4(x0, z0, w, h) }, uTopY: { value: new THREE.Vector3(1e3, 1e3, 0) }, uPN: { value: new THREE.Vector3(nx, nz, space) }, tP0: { value: null }, tP1: { value: null }, tP2: { value: null }, tP: { value: null }, uPOn: { value: 0 }, uLevel: { value: 1 }, tFarH0: { value: engine.afar.levels[0].h.texture }, tFarH1: { value: engine.afar.levels[1].h.texture } }; this.was = 1; this.sum = 0; this.turn = 0;
    const dirs = new Float32Array(DIRS * 4); for (let i = 0; i < DIRS; i++) { const y = 1 - 2 * (i + 0.5) / DIRS, r = Math.sqrt(1 - y * y), a = i * 2.399963; dirs.set([Math.cos(a) * r, y, Math.sin(a) * r, 0], ((i * 37) % DIRS) * 4); } // each slice gets directions from all round
    const tD = new THREE.DataTexture(dirs, DIRS, 1, THREE.RGBAFormat, THREE.FloatType); tD.needsUpdate = true;
    const depth = { tD0: { value: null }, tG: { value: null }, uCamY: { value: 0 }, uRange: { value: 1 }, uTree: { value: 0 }, tOld: { value: null } };
    // Keep only raw height between the roof and tree passes. Rounding to the final half
    // precision preserves order, so taking the maximum after rounding gives the same height.
    this.pTop = new Pass(`uniform sampler2D tD0, tOld; uniform float uCamY, uRange, uTree; out vec4 o; void main() { ivec2 p = ivec2(gl_FragCoord.xy); float y = uCamY - (1.0 - texelFetch(tD0, p, 0).r) * uRange; if (y > 230.0) y = -1e4; if (uTree > 0.5) { float b = texelFetch(tOld, p, 0).r, roof = max(b, 0.95); o = vec4(roof, max(y, roof), b, 1.0); } else o = vec4(y); }`, depth, { name: 'top height' });
    this.pTopC = new Pass(`uniform highp usampler2D tG; out vec4 o; void main() { uint q = texelFetch(tG, ivec2(gl_FragCoord.xy), 0).r; o = vec4(q == 0u ? vec3(0.14, 0.21, 0.20) : vec3(q & 255u, (q >> 8) & 255u, (q >> 16) & 255u) / 255.0, 1.0); }`, { tG: depth.tG }, { name: 'top colour' });
    this.pSun = new Pass(HEIGHTS.replace('tSunH, ', '') .replace(/float sunAtPoint[^\n]*\n/, '') + /* glsl */`in vec2 vUv; out vec4 o; uniform vec3 uSunL;
      void main() { vec2 p = vec2(uBox.x + vUv.x * uBox.z, uBox.y + (1.0 - vUv.y) * uBox.w), d = normalize(uSunL.xz + 1e-6); float k = max(uSunL.y, 0.01) / max(length(uSunL.xz), 1e-4), t = 0.7, a = -1e4, b = -1e4; for (int i = 0; i < 110; i++) { vec2 q = p + d * t; if (insideBox(q, 1.0) <= 0.0) break; vec2 h = textureLod(tTop, cellMid(q), 0.0).rg; a = max(a, h.x - t * k); if (h.y > h.x + 0.3) b = max(b, h.y - t * k); if (max(uTopY.x, uTopY.y) - t * k < min(a, b)) break; t += max(0.55, t * 0.018); } o = vec4(a, b, 0.0, 1.0); }`, { ...this.u, uSunL: engine.skyU.uSun }, { name: 'sun height' });
    const sky = { ...engine.skyU, ...engine.ambient, ...engine.plain, uGain: { value: 1 } }; // probes keep light as it is, the gain of the night is added where they are read
    this.pProbe = new Pass('#define LEAFSUN\n' + HEIGHTS + PROBES + SHLIGHT + /* glsl */`
      in vec2 vUv; layout(location = 0) out vec4 o0; layout(location = 1) out vec4 o1; layout(location = 2) out vec4 o2; uniform sampler2D tD; uniform int uRays; uniform float uFrom, uAgain; uniform vec3 uSun, uSunCol;
      void main() {
        const float H[6] = float[6](${LAYERS.map(v => v.toFixed(1)).join(', ')}); ivec2 c = ivec2(gl_FragCoord.xy), n = ivec2(uPN.xy), tile = c / n, cell = c - tile * n; int k = tile.y * ${COLS} + tile.x; vec2 xz = uBox.xy + (vec2(cell) + 0.5) * uPN.z; vec3 p = vec3(xz.x, groundY(xz) + H[k], xz.y);
        o0 = o1 = o2 = vec4(0.0); float roof = textureLod(tTop, cellMid(xz), 0.0).r; if (p.y < roof + 0.25) { if (roof > groundY(xz) + 2.0 || k > 0) return; p.y = roof + 0.4; } // inside a house there is nothing to know; on a bank or wall, sit on top of it
        for (int i = 0; i < uRays; i++) { vec3 d = texelFetch(tD, ivec2(int(uFrom) + i, 0), 0).xyz, q; gLeaves = 0.0; float thru = 1.0, t = walk(p, d, 0.35, 1.15, 46, 320.0, thru, q);
          float solid = t < 0.0 ? (d.y > -0.02 ? 1.0 : 0.0) : 0.0; o0 += vec4(1.0, d * 3.0) * solid * thru; o2.w += solid * (d.y > 0.0 ? 2.0 : 0.0); vec3 L = vec3(0.0);
          if (t >= 0.0) { vec3 nn, alb; surfaceAt(q, d, nn, alb); vec3 r = q + nn * 0.9; float s = sunAtPoint(r), sk = 0.55; vec3 more = vec3(0.02) * uSunCol * max(uSun.y, 0.0); if (uAgain > 0.5) { float op, ok; vec3 li; float sv; probeLight(q + nn * 1.6, nn, sv, li, op, ok); sk = mix(sk, sv, ok); more = mix(more, li, ok); } L = 0.82 * alb /* cars, people, railings and dark windows swallow some of it */ * (uSunCol * s * sat(dot(nn, uSun)) / PI + skyIrr(nn) * sk + more) * thru; }
          L += vec3(0.045, 0.062, 0.018) * (gLeaves * uSunCol * max(uSun.y, 0.0) * 0.9 + (1.0 - thru) * uSH[0] * 0.886) / PI * 1.6; // leaves on the way, in the sun or in the shade of houses
          o1 += vec4(L, 1.0); o2.xyz += d * 3.0 * lum(L); }
        o0 /= ${DIRS}.0; o1 /= ${DIRS}.0; o2 /= ${DIRS}.0;
      }`, { ...this.u, ...sky, tD: { value: tD }, uRays: { value: PER }, uFrom: { value: 0 }, uAgain: { value: 0 } }, { name: 'probes', blending: THREE.CustomBlending }); Object.assign(this.pProbe.material, { blendEquation: THREE.AddEquation, blendSrc: THREE.OneFactor, blendDst: THREE.OneFactor, blendSrcAlpha: THREE.OneFactor, blendDstAlpha: THREE.OneFactor });
    // The direction of reflected light is stored relative to its strength, so the two can be blended separately.
    this.pDone = new Pass(`uniform sampler2D tA, tB, tC; layout(location = 0) out vec4 o0; layout(location = 1) out vec4 o1; layout(location = 2) out vec4 o2; void main() { ivec2 p = ivec2(gl_FragCoord.xy); vec4 a = texelFetch(tA, p, 0), b = texelFetch(tB, p, 0), c = texelFetch(tC, p, 0); o0 = a; o1 = vec4(b.rgb, b.a > 0.5 ? 1.0 : 0.0); vec3 d = c.xyz / max(lum(b.rgb), 1e-5); float l = length(d); o2 = vec4(d * min(1.0, 1.4 / max(l, 1e-4)) * o1.a, c.w); }`, { tA: { value: null }, tB: { value: null }, tC: { value: null } }, { name: 'probes done' }); this.work = P(); this.job = null;
  }
  // Bare ground, which the probe layers follow.
  ground(at) { const t = this.u.tPG.value, { data, width: a, height: b } = t.image, [x0, z0, x1, z1] = this.box; for (let j = 0; j < b; j++) for (let i = 0; i < a; i++) data[j * a + i] = THREE.DataUtils.toHalfFloat(at(x0 + (i + 0.5) / a * (x1 - x0), z1 - (j + 0.5) / b * (z1 - z0))); t.needsUpdate = true; }
  // Take the picture from above. trees: meshes that belong to the crown layer; skip(mesh): what to leave out; top: how high roofs and trees reach at most, where a ray may stop looking.
  photograph(trees, skip = () => false, whole = false, top = [230, 230], sheltered = false) {
    // Lighting needs only roofs and crowns. The harbour survey also needs the unclamped height.
    const format = sheltered ? THREE.RGFormat : THREE.RGBAFormat;
    if (this.top.texture.format !== format) { this.top.dispose(); this.top.texture.format = format; }
    const e = this.e, r = e.r, [x0, z0, x1, z1] = this.box, [W, H] = this.size, Y = 2000, range = 2050, w = x1 - x0, h = z1 - z0, cam = new THREE.OrthographicCamera(-w / 2, w / 2, h / 2, -h / 2, 0, range); cam.fov = 1; cam.position.set((x0 + x1) / 2, Y, (z0 + z1) / 2);
    cam.quaternion.setFromRotationMatrix(new THREE.Matrix4().makeBasis(new THREE.Vector3(1, 0, 0), new THREE.Vector3(0, 0, -1), new THREE.Vector3(0, 1, 0))); cam.updateMatrixWorld(true); cam.matrixWorldInverse.copy(cam.matrixWorld).invert(); cam.updateProjectionMatrix();
    // Only the first packed word supplies the colour seen from above.
    const T = THREE, gb = new T.WebGLRenderTarget(W, H, { format: T.RedIntegerFormat, type: T.UnsignedIntType, internalFormat: 'R32UI', minFilter: T.NearestFilter, magFilter: T.NearestFilter, generateMipmaps: false, depthBuffer: true, colorSpace: T.NoColorSpace }); gb.depthTexture = new T.DepthTexture(W, H, T.FloatType); gb.depthTexture.minFilter = gb.depthTexture.magFilter = T.NearestFilter;
    const was = { cam: frame.uCam.value.clone(), sun: frame.uSunDir.value.clone() }; frame.uCam.value.copy(cam.position); for (const s of e.sets) s.flush?.(); e.settle(); for (const s of e.sets) s.main(cam); const all = e.opaque.children.map(o => [o, o.visible]), draw = f => { for (const [o, v] of all) o.visible = v && f(o); r.setRenderTarget(gb); r.setClearColor(0, 0); r.clear(true, true, false); r.render(e.opaque, cam); };
    const u = this.pTop.uniforms; u.tD0.value = gb.depthTexture; this.pTopC.uniforms.tG.value = gb.texture; u.uCamY.value = Y; u.uRange.value = range; const tmp = rt(W, H, { filter: THREE.NearestFilter, format: THREE.RedFormat });
    draw(o => !trees.has(o) && !skip(o)); u.uTree.value = 0; this.pTop.render(r, tmp); this.pTopC.render(r, this.topC); draw(o => trees.has(o)); u.uTree.value = 1; u.tOld.value = tmp.texture; this.pTop.render(r, this.top);
    for (const [o, v] of all) o.visible = v; frame.uCam.value.copy(was.cam); r.setRenderTarget(null); gb.depthTexture.dispose(); gb.dispose(); tmp.dispose(); this.u.uTopY.value.set(Math.min(230, top[0]), Math.min(230, top[1]), 0); e.first = true; this.ready = true; this.relight(whole ? 3 : 1);
  }
  // A shader may ask 16 textures at most, and the light pass of the city asks for 16. One that needs another defines STACKED: it finds the three pictures of the probes as layers of a single one, tP. Call this before it draws; there is something to do only after the light has changed.
  stack() {
    if (this.turn === this.stacked) return; const v = this.vol, r = this.e.r, L = this.layers ??= new THREE.WebGLArrayRenderTarget(v.width, v.height, 3, { type: THREE.HalfFloatType, format: THREE.RGBAFormat, minFilter: THREE.LinearFilter, magFilter: THREE.LinearFilter, depthBuffer: false, stencilBuffer: false, generateMipmaps: false, colorSpace: THREE.NoColorSpace });
    this.pLayer ??= new Pass('uniform sampler2D tA; out vec4 o; void main() { o = texelFetch(tA, ivec2(gl_FragCoord.xy), 0); }', { tA: { value: null } }, { name: 'probe layers' });
    v.textures.forEach((t, i) => { this.pLayer.uniforms.tA.value = t; this.pLayer.render(r, L, i); }); r.setRenderTarget(null); this.u.tP.value = L.texture; this.stacked = this.turn;
  }
  // The sun has moved. Gather light in work, one slice per frame. The final pass reads only work, so it can replace the last completed volume in place.
  relight(now = 0) { if (!this.ready) return; this.job = { step: 0 }; if (now) this.e.sky.update(); for (let i = 0; i < now * DIRS / PER; i++) this.advance(); }
  advance() {
    const P = this.e.plain, L = c => 0.2126 * c.x + 0.7152 * c.y + 0.0722 * c.z, day = L(P.uSunCol.value) * Math.max(P.uSun.value.y, 0) + L(P.uSH.value[0]) * 0.886 + 1e-9; this.u.uLevel.value = Math.min(day / this.was, 8);
    const j = this.job; if (!j) return; const r = this.e.r, n = DIRS / PER; if (j.step === 0) this.pSun.render(r, this.sunH); const round = Math.floor(j.step / n), k = j.step % n;
    if (k === 0) { r.setRenderTarget(this.work); r.setClearColor(0, 0); r.clear(true, false, false); } const u = this.pProbe.uniforms; u.uFrom.value = k * PER; u.uAgain.value = round || (this.u.uPOn.value ? 1 : 0); this.pProbe.render(r, this.work);
    this.sum = (k ? this.sum : 0) + day / n; if (k === n - 1) { this.was = this.sum; this.u.uLevel.value = Math.min(day / this.was, 8); const v = this.vol, d = this.pDone.uniforms; [d.tA.value, d.tB.value, d.tC.value] = this.work.textures; this.pDone.render(r, v); [this.u.tP0.value, this.u.tP1.value, this.u.tP2.value] = v.textures; this.u.uPOn.value = 1; this.turn++; } j.step++; if (j.step >= n * 3) this.job = null; r.setRenderTarget(null);
  }
}
// What the lighting pass adds. Beyond the mapped area: an average street.
export const APPLY = {
  defs: '#define HU boxUv\n' + HEIGHTS + PROBES + /* glsl */`
// Beyond the probes: light from the walls and streets around, for a spot that sees the share fs of the sky. The factors are fitted to what the probes find on eight streets of Russian Hill.
vec3 wallLight() { return vec3(1.0, 0.96, 0.88) * (uSunCol * length(uSun.xz) * sat(uSun.y * 1.9) * 0.127 + uSH[0] * 0.21) / PI; }
vec3 farBounce(vec3 N, float fs) { float up = sat(N.y), side = 1.0 - abs(N.y), dn = sat(-N.y); vec3 g = vec3(1.0, 0.97, 0.90) * uSunCol * max(uSun.y, 0.0) / PI; float f = dot(N.xz, uSun.xz) / max(length(uSun.xz), 1e-3); return wallLight() * (1.0 - fs) * up + (g * (0.073 - 0.0135 * f) + vec3(1.0, 0.96, 0.88) * uSH[0] * 0.112 / PI) * side + (g * 0.098 + uSH[0] * 0.073 / PI) * dn; }
float sunSoft(vec3 p) { vec2 s = vec2(textureSize(tSunH, 0)), u = boxUv(p.xz) * s - 0.5, f = fract(u); ivec2 i = ivec2(floor(u)), m = ivec2(s) - 1; float a = 0.0; for (int k = 0; k < 4; k++) { ivec2 o = ivec2(k & 1, k >> 1); vec2 h = texelFetch(tSunH, clamp(i + o, ivec2(0), m), 0).rg, w = mix(1.0 - f, f, vec2(o)); a += w.x * w.y * smoothstep(-0.4, 0.8, p.y - h.x) * mix(0.28, 1.0, smoothstep(-0.8, 1.5, p.y - h.y)); } return a; }
uniform sampler2D tFarH0, tFarH1; float hashM(float n) { return fract(sin(n * 91.3458) * 47453.5453); }
// Beyond the mapped area: the same from the heights of the whole city (afar.js). They tell where roofs and crowns end against the sky; the walls below get a paint for each house, and windows. The ray starts far enough out for the pane's own house not to stand in its way.
// What a wall opposite looks like at q: u along it, i the number of its house, top and low the heights of its roof and of the street.
vec4 opposite(vec3 q, vec3 m, vec2 T, float u, float i, float top, float low, float far, bool fine, bool lots, float cell) {
  vec2 f = abs(fract(vec2(u / 2.53, q.y / 3.1)) - vec2(0.5, 0.55)); vec3 alb = mix(vec3(0.27, 0.24, 0.21), vec3(0.74, 0.72, 0.68), sqrt(hashM(i))) * (1.0 - (fine || lots ? 0.60 : 0.0) * exp(-0.012 * far) * smoothstep(0.24, 0.18, f.x) * smoothstep(0.30, 0.24, f.y));
  if (lots) { q.xz += T * ((floor(u / 7.6) + 0.5) * 7.6 - u); alb *= 1.0 + 0.13 * cos(6.2832 * (hashM(i + 3.7) + vec3(0.0, 0.33, 0.67))); float w = fract(u / 7.6); if (abs(w - 0.32) < 0.17 && q.y - low < 2.4) alb *= 0.72; alb *= mix(1.0, 0.70, smoothstep(0.035, 0.02, min(w, 1.0 - w))) * mix(1.0, 0.62, smoothstep(0.12, 0.04, abs(top - q.y - 0.55))); } // garage door, the gap between two houses, the shade under the cornice
  float fs = farSky(q, m), lit = farSun(q + m * cell, m, uSun); if (!fine) lit = 0.35 + 0.40 * lit; /* cells of five metres would throw round spots of shade */ return vec4(alb * (uSunCol * lit * sat(dot(m, uSun)) / PI + skyIrr(m) * fs + farBounce(m, fs)), 1.0); }
// Where the heights are coarse (cells of five metres), their slopes would look like a range of hills. A flat pane sees house after house instead: lots 7.6 m wide, each with an upright front where the heights in its middle begin to rise, and behind the first row strips as high as the middle of their lot. Paint is bent, there the lots would swirl.
#define COARSE(q) textureLod(tFarH1, vec2((q).x - uFar1.x, uFar1.y + uFar1.z - (q).y) / uFar1.z, 0.0).rg
// How far the front of a lot stands from the pane, how high it is and how high the street before it. c: the middle of the lot at the pane, o: the way out.
vec3 frontAt(vec2 c, vec2 o, float eye) { float h0 = eye, D = 8.0; for (int k = 0; k < 11; k++) { vec2 h = COARSE(c + o * D); if (h.r > eye + 2.2 && h.g < h.r - 0.5) return vec3(D - 4.0 * sat((h.r - eye - 2.2) / max(h.r - h0, 0.1)), max(h.r, COARSE(c + o * (D + 4.0)).r), min(h0, eye)); h0 = h.r; D += 4.0; } return vec3(1e3, 0.0, 0.0); }
vec4 mirrorFar(vec3 p, vec3 n, vec3 d, bool pane) {
  float away = dot(d, n); if (uFarOn < 0.5 || away < 0.02) return vec4(0.0); vec2 e = abs((p.xz - uFar0.xy) / uFar0.z - 0.5); bool fine = max(e.x, e.y) < 0.47; vec4 B = fine ? uFar0 : uFar1; vec2 s0 = vec2(p.x - B.x, B.y + B.z - p.z) / B.z, ds = vec2(d.x, -d.z) / B.z;
  float t = B.w * 1.6 / max(away, 0.25), a = t, o = 0.0, low = p.y - 1.0; vec2 top = vec2(0.0); vec3 m = -normalize(vec3(n.x, 0.0, n.z) + 1e-5); vec2 T = vec2(-m.z, m.x), Tm = vec2(T.x, -T.y) / B.z; bool lots = pane && !fine; vec2 O = (floor(p.xz / 64.0) + 0.5) * 64.0; /* measured from near by: the stored direction of a pane trembles a little, and kilometres away that is whole houses */ float u0 = dot(p.xz - O, T), ud = dot(d.xz, T), dim = distance(p, uCam), I0 = dot(O, vec2(0.71, 0.37));
  // A ray can find the first row of houses directly or reach a wall farther back.
  // Share the paint, windows and lighting below so the driver only builds them once.
  bool house = false; vec3 q = vec3(0.0); float id = 0.0, u = 0.0;
  if (lots) { vec2 h = -m.xz; float ah = max(dot(d.xz, h), 0.02), tf = 22.0 / ah, L = 0.0; vec3 F = vec3(0.0); for (int k = 0; k < 3; k++) { L = floor((u0 + ud * tf) / 7.6); F = frontAt(O + T * (L + 0.5) * 7.6 + h * dot(p.xz - O, h), h, p.y); tf = min(F.x, 52.0) / ah; }
    if (F.x < 900.0 && tf < 120.0 && floor((u0 + ud * tf) / 7.6) == L /* else the ray goes between two fronts */) {
      q = p + d * tf; if (q.y < F.z + 0.4) return vec4(0.0);
      if (q.y < F.y) { u = clamp(u0 + ud * tf, L * 7.6 + 0.05, L * 7.6 + 7.55); id = L + 31.0 * floor(F.x / 24.0) + I0; low = F.z; top.r = F.y; t = tf; house = true; }
      else t = a = tf + 9.0 / ah;
    }
  }
#define LOT(t) (lots ? Tm * ((floor((u0 + ud * (t)) / 7.6) + 0.5) * 7.6 - (u0 + ud * (t))) : vec2(0.0))
#define FARH(t) (fine ? textureLod(tFarH0, s0 + ds * (t), 0.0).rg : textureLod(tFarH1, s0 + ds * (t) + LOT(t), 0.0).rg)
  if (!house) {
    for (int i = 0; i < 28; i++) { top = FARH(t); o = p.y + d.y * t - top.r; if (o < 0.0 || t > 170.0) break; low = min(low, top.r); a = t; t += lots ? B.w * (t < 62.0 ? 0.9 : 1.8) : max(0.9 * B.w, (pane ? 0.15 : 0.24) * t); }
    if (o >= 0.0) return vec4(0.0); // open sky, or the street itself: as before
    for (int i = 0; i < (pane ? 5 : 3); i++) { float c = 0.5 * (a + t); vec2 h = FARH(c); if (p.y + d.y * c < h.r) { t = c; top = h; } else a = c; } // the very edge, however long the last step was: else the image is grainy
    q = p + d * t; if (q.y < low + 0.5) return vec4(0.0); if (!pane && !fine && top.g <= top.r - 0.5 && top.r - textureLod(tFarH1, s0 + ds * max(t - 1.7 * B.w, a * 0.5), 0.0).r < 2.6) return vec4(vec3(0.115, 0.108, 0.060) * (uSunCol * max(uSun.y, 0.0) + uSH[0] * 0.886) / PI, 1.0); /* it rises slowly: a hillside, no wall */ if (top.g > top.r - 0.5) return vec4(vec3(0.045, 0.062, 0.018) * (uSunCol * max(uSun.y, 0.0) * 0.7 + uSH[0] * 0.886) / PI, 1.0); // a crown
    u = dot(q.xz - O, T); id = floor(u / 7.6) + 31.0 * floor(dot(q.xz - O, m.xz) / 24.0) + I0;
  }
  return opposite(q, m, T, u, id, top.r, low, t + dim, fine, lots, B.w);
}
// Mirror image of the neighbourhood in a pane or polished paint: march, shade what is hit, give the facade opposite its windows.
vec4 mirror(vec3 p, vec3 n, vec3 d, float far, float ns) { float thru = 1.0; vec3 q; if (insideBox(p.xz, 80.0) < 0.5 || uPOn < 0.5) { bool pane = far > 168.0; /* paint: cells of five metres would stand on a car's roof as a comb, so every pixel looks three ways around its mark, others each frame */ if (pane) return mirrorFar(p, n, d, true); vec3 u = normalize(cross(d, vec3(0.31, 0.11, 0.94))), v = cross(d, u); vec4 s = vec4(0.0); for (int i = 0; i < 3; i++) { float f = 6.2831853 * fract(ns * 7.13) + 2.399963 * float(i), w = 0.085 * sqrt((float(i) + fract(ns * 3.71 + 0.37)) / 3.0); s += mirrorFar(p, n, normalize(d + (u * cos(f) + v * sin(f)) * w), false); } return s / 3.0; } float t = walk(p + n * 0.7, d, 0.9 + 0.5 * ns, 1.105, 44, far, thru, q); vec3 leaf = vec3(0.045, 0.062, 0.018) * (uSunCol * max(uSun.y, 0.0) * 0.7 + uSH[0] * 0.886) / PI; if (t < 0.0) return vec4(leaf * (1.0 - thru), 1.0 - thru);
  vec3 m, alb; surfaceAt(q, d, m, alb); if (m.y < 0.3) { const vec2 G = vec2(0.986564, 0.163374); vec2 g = vec2(m.x * G.x - m.z * G.y, m.x * G.y + m.z * G.x), a = abs(g); if (a.x > 2.0 * a.y) g = vec2(sign(g.x), 0.0); else if (a.y > 2.0 * a.x) g = vec2(0.0, sign(g.y)); m = vec3(g.x * G.x + g.y * G.y, 0.0, g.y * G.x - g.x * G.y); } /* walls follow the street grid */ vec3 r = q + m * 0.9; float s = sunSoft(r), sv, op, ok; vec3 li; probeLight(q + m * 1.6, m, sv, li, op, ok); vec3 sk = skyIrr(m) * mix(0.55, sv, ok) + li * ok; if (m.y < 0.3) { float u = dot(q.xz, vec2(-m.z, m.x)) / 2.6, v = (q.y - groundY(q.xz)) / 3.1; vec2 f = abs(fract(vec2(u, v)) - vec2(0.5, 0.55)); if (f.x < 0.21 && f.y < 0.27 && v > 0.9) alb *= 0.32; }
  vec3 c = alb * (uSunCol * s * sat(dot(m, uSun)) / PI + sk); return vec4(mix(leaf, c, thru), 1.0); }
`,
  ambient: /* glsl */`
        { float in0 = uPOn * insideBox(wp.xz, 24.0); vis = mix(1.0, 0.86, sat(1.0 - abs(N.y))); if (in0 < 1.0) { float fs = farSky(wp, N); vis *= leaf ? mix(1.0, fs, 0.5) : fs; bounce = farBounce(N, fs); canyon = vec4(wallLight() * 2.0, step(0.2, rough) /* what is smooth follows its rays: mirrorFar() */ * (1.0 - in0) * sqrt(max(1.0 / (fs * fs) - 1.0, 0.0))); } if (in0 > 0.0) { float sv, op, ok; vec3 li; float off = leaf ? 0.3 : 1.7; probeLight(wp + N * off + vec3(0.0, leaf ? 0.0 : 0.25, 0.0), leaf ? vec3(0.0) : N, sv, li, op, ok); if (leaf) sv = op; in0 *= ok; vis = mix(vis, sv, in0); bounce = mix(bounce, li, in0); } }`,
};
