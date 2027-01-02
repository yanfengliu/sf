// Ice plant one can stand before: pairs of fleshy three-sided fingers along creeping stems, dead brown ones under them, here and there a flower. Further off than FAR only the coloured skin of the ground itself is left (lands.look.js).
// Where it grows is the rule of the ground (kinds() and mats()). The card itself is asked, tile by tile and once: a picture with one pixel for every place where a tuft could stand says where the ground lies there, how it slopes and what colour the cushion has. What comes back is planted.
import * as THREE from 'three';
import { Pass, compiled, rt, tNoise } from '../../../engine/common.js';
import { sees } from '../../../engine/batch.js';
import { gMaterial } from '../../../engine/materials.js';

const TILE = 12, STEP = 0.12, N = Math.round(TILE / STEP), FAR = 40, LOAD = FAR + 14, FULL = 8; // metres; FULL: as far as every tuft is drawn, beyond it fewer and larger ones
const { max, min, sqrt, sin, cos, ceil, floor, hypot, PI } = Math, clamp = (v, a, b) => v < a ? a : v > b ? b : v;
const norm = v => { const l = hypot(...v) || 1; return v.map(c => c / l); }, cross = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
const chance = seed => () => { seed = Math.imul(seed ^ seed >>> 15, 2246822519) + 1013904223 | 0; const n = Math.imul(seed ^ seed >>> 13, 3266489917); return ((n ^ n >>> 16) >>> 0) / 4294967296; };

// One tuft about its stem (x along it, y away from the ground). bit: how far out on the finger, what it is (0 alive, 1 dead, 2 petal, 3 heart of the flower), a number of its own
function tuft(rings) {
  const P = [], Q = [], B = [], I = [], r = chance(77), T = rings === 3 ? [0, 0.38, 0.74] : [0, 0.55];
  const finger = (at, from, to, long, wide, kind) => { const n = P.length / 3, own = r(), out = norm([from[0] * 0.2, -0.35, from[2]]); // the keel looks down and out
    for (const t of T) { const p = at.map((v, i) => v + long * (from[i] * t + 0.5 * t * t * (to[i] - from[i]))), d = norm(from.map((v, i) => v + t * (to[i] - v))), s = norm(cross(d, out)), k = cross(s, d), w = wide * [0.78, 1, 0.80][rings === 3 ? T.indexOf(t) : t ? 1 : 0];
      for (const [a, b] of [[1, -0.42], [-1, -0.42], [0, 1]]) { P.push(...p.map((v, i) => v + w * (a * s[i] - b * k[i]))); Q.push(...norm(s.map((v, i) => a * 0.9 * v - b * k[i]))); B.push(t, kind, own); } }
    P.push(...at.map((v, i) => v + long * (from[i] + 0.5 * (to[i] - from[i])))); Q.push(...norm(to)); B.push(1, kind, own);
    for (let j = 0; j < T.length; j++) for (let i = 0; i < 3; i++) { const a = n + j * 3 + i, b = n + j * 3 + (i + 1) % 3; if (j < T.length - 1) I.push(a, b, a + 3, b, b + 3, a + 3); else I.push(a, b, n + T.length * 3); } };
  const pairs = rings === 3 ? 7 : 5; finger([-0.10, 0.002, 0.004], [1, 0.02, 0], [1, 0.10, 0.1], 0.19, 0.0048, 1);
  for (let i = 0; i < pairs; i++) { const u = i / (pairs - 1), x = -0.085 + 0.165 * u, z = 0.010 * sin(i * 2.1), tip = u * u; for (const s of [-1, 1]) finger([x, 0.006 + 0.012 * tip, z], norm([0.30 + 0.5 * (r() - 0.5), 0.35 + 0.5 * tip + 0.2 * r(), s * (1 - 0.45 * tip)]), norm([0.35 + 0.5 * (r() - 0.5), 1, s * (0.42 - 0.25 * tip + 0.3 * (r() - 0.3))]), 0.058 + 0.034 * r(), 0.0058 + 0.0018 * r(), 0); }
  for (let i = 0; i < (rings === 3 ? 6 : 2); i++) { const a = r() * 2 * PI; finger([-0.07 + 0.12 * r(), 0.004, 0.03 * (r() - 0.5)], [cos(a), 0.12, sin(a)], [cos(a + 0.9), -0.10, sin(a + 0.9)], 0.05 + 0.04 * r(), 0.0036, 1); }
  // a flower at the end of the stem: thin petals round a pale heart
  for (let i = 0; i < 17; i++) { const a = (i + 0.3 * r()) / 17 * 2 * PI, n = P.length / 3, c = cos(a), s = sin(a), l = 0.030 + 0.006 * r(); for (const [d, e, y] of [[0.007, 0, 0.062], [0.6 * l, 0.0036, 0.068], [0.6 * l, -0.0036, 0.068], [l, 0, 0.070]]) { P.push(0.085 + d * c - e * s, y, d * s + e * c); Q.push(0.3 * c, 0.95, 0.3 * s); B.push(d / l, 2, 0.5); } I.push(n, n + 2, n + 1, n + 1, n + 2, n + 3); }
  for (let i = 0; i < 6; i++) { const n = P.length / 3; for (const [d, a, y] of [[0, 0, 0.071], [0.009, i, 0.064], [0.009, i + 1, 0.064]]) { P.push(0.085 + d * cos(a * PI / 3), y, d * sin(a * PI / 3)); Q.push(0, 1, 0); B.push(0.5, 3, 0.5); } I.push(n, n + 2, n + 1); }
  const f = (a, n) => new THREE.BufferAttribute(Float32Array.from(a), n); return { position: f(P, 3), normal: f(Q, 3), aBit: f(B, 3), index: new THREE.BufferAttribute(Uint16Array.from(I), 1) };
}

const ASK = (rule, lie) => /* glsl */`
uniform highp sampler2D tRise; uniform vec2 uTile; layout(location = 0) out vec4 oAt; layout(location = 1) out vec4 oHow;
${rule}${lie}
vec3 stand(vec2 p, out float leaf) { float y = lie(p); vec2 uv = (p - WEST) / WIDE; vec3 b = vec3(p.x, y, p.y), N = upright(textureLod(tSkin, uv, 2.0)), S = upright(textureLod(tSkin, uv, 1.5)); float e = textureLod(tEdge, uv, 0.0).r * 31.75; Say o = Say(0.0, 0.0, 0.0, 0.0, vec2(0.5)); gAt = p; vec4 k = kinds(y, S, textureLod(tCover, uv, 0.5).rgb, spit(p)); k.xyz *= smoothstep(0.0, 7.0, e); vec3 at = b + N * broad(b - MID, folds(b - MID), k, 0.0, 0.10, o); leaf = o.block > 0.0 || e < 1.0 ? 0.0 : gLeaf; return at; }
void main() {
  vec2 i = floor(gl_FragCoord.xy), p = uTile + (i + 0.5 + 0.9 * (hash22(i + uTile) - 0.5)) * ${STEP}; float leaf, none; vec3 a = stand(p, leaf); oAt = oHow = vec4(0.0); if (leaf <= 0.0) return;
  vec3 b = stand(p + vec2(0.09, 0.0), none), c = stand(p + vec2(0.0, 0.09), none), n = normalize(cross(c - a, b - a)), q = a - MID; oAt = vec4(a.x - uTile.x, a.y, a.z - uTile.y, 1.0); oHow = vec4(n.x, n.z, smoothstep(0.60, 0.80, 0.55 * fract(leaf * 11.3) + 0.55 * n3(q * 0.7 + 3.0)), fract(leaf * 5.71)); }`;
const VERT = /* glsl */`
in vec3 position, normal, aBit, iAt; in vec4 iHow, iOwn; uniform vec4 uNear; uniform vec2 uTile;
#ifndef SHADOW
out vec4 vC;
#endif
void main() {
  vec3 at = iAt + vec3(uTile.x, 0.0, uTile.y); vec2 s = iHow.xy * 2.0 - 1.0; vec3 up = vec3(s.x, sqrt(max(0.04, 1.0 - dot(s, s))), s.y); float far = distance(at, uNear.xyz), keep = clamp(uNear.w * uNear.w / (far * far), 0.03, 1.0), size = smoothstep(1.02 * keep, 0.85 * keep, iOwn.w) * smoothstep(${FAR}.0, ${(FAR * 0.8).toFixed(1)}, far) * min(inversesqrt(keep), 2.0) * (0.62 + 0.42 * iOwn.y), turn = iOwn.x * 6.2832;
  /* the stem runs along the ground and likes to hang down; the fingers turn up to the light */
  vec3 axis = normalize(up + vec3(0.0, 0.45, 0.0)), along = normalize(cross(axis, vec3(cos(turn), 0.0, sin(turn)))); along = normalize(along + vec3(up.x, -length(up.xz), up.z) * 0.9 * length(up.xz)); along = normalize(along - axis * dot(along, axis)); vec3 side = cross(along, axis) * (iOwn.z > 0.5 ? 1.0 : -1.0);
  float kind = aBit.y, flower = step(0.965, fract(iOwn.z * 13.7 + iOwn.x)) * (1.0 - iHow.z); vec3 q = position; if (kind > 1.5) q *= flower; if (kind < 0.5) q.y *= 0.80 + 0.5 * fract(aBit.z * 7.1 + iOwn.z * 3.3); q *= size; vec3 w = at + up * 0.006 + along * q.x + axis * q.y + side * q.z;
#ifndef SHADOW
  float own = fract(aBit.z * 5.3 + iOwn.y * 9.1), old = sat(iHow.z + 0.5 * (own - 0.62)), tip = aBit.x; vec3 c = mix(mix(vec3(0.046, 0.080, 0.026), vec3(0.120, 0.146, 0.048), 0.55 * iHow.w + 0.45 * own), mix(vec3(0.190, 0.066, 0.034), vec3(0.205, 0.138, 0.060), own), 0.85 * old * smoothstep(0.0, 0.6, tip + 0.4 * old)); c = mix(c, vec3(0.170, 0.070, 0.040), 0.35 * smoothstep(0.80, 1.0, tip));
  if (kind > 2.5) c = vec3(0.46, 0.40, 0.14); else if (kind > 1.5) c = mix(vec3(0.60, 0.50, 0.18), vec3(0.52, 0.17, 0.30), step(0.5, fract(iOwn.y * 5.0))) * (0.75 + 0.35 * tip); else if (kind > 0.5) c = mix(vec3(0.062, 0.044, 0.028), vec3(0.150, 0.118, 0.078), own);
  vC = vec4(c, kind > 1.5 ? 1.0 : kind > 0.5 ? 0.42 + 0.2 * own : mix(0.34, 1.0, smoothstep(0.0, 0.85, tip)));
#endif
  vec3 n = along * normal.x + axis * normal.y + side * normal.z; emit(w, w, normalize(mix(n, up, 0.25 + 0.35 * sat(far / 30.0)))); }`;
const FRAG = /* glsl */`
in vec4 vC; void main() { writeG(vC.rgb, normalize(vN), 0.64, 0.0, 0.0, 0.0, vC.a); }`;

export class IcePlant {
  // u: the pictures of the ground (Cliff.take); rule, lie: its programs; told: how far off every tuft stands (0: none), for the skin below them
  constructor(engine, u, rule, lie, told) { this.engine = engine; this.told = told; this.tiles = new Map(); this.busy = null; this.near = { value: new THREE.Vector4() };
    this.ask = new Pass(ASK(rule, lie), { ...u, tNoise, uEight: { value: 8 }, uThree: { value: 3 }, uTile: { value: new THREE.Vector2() } }, { name: 'ice plant, where', defines: { NOISE: 1 } });
    this.mat = gMaterial({ name: 'ice-plant', vert: VERT, frag: FRAG, side: THREE.DoubleSide, uniforms: { uNear: this.near, uTile: { value: new THREE.Vector2() } } }); this.sheet = rt(N, N, { type: THREE.FloatType, filter: THREE.NearestFilter, count: 2 }); this.forms = [tuft(3), tuft(2)]; this.open = compiled(engine.r, this.ask, this.mat.main, this.mat.shadow).then(() => { this.ready = true; }); }
  // One tile: asked, read back and planted. Its tufts stand in an order of chance, so that fewer of them are simply the first ones.
  async plant(i, k) { const key = i + ',' + k, t = { x: i * TILE, z: k * TILE, n: 0 }, r = this.engine.r, old = r.getRenderTarget(); this.tiles.set(key, t); this.ask.uniforms.uTile.value.set(t.x, t.z); this.ask.render(r, this.sheet); r.setRenderTarget(old);
    const A = new Float32Array(N * N * 4), H = new Float32Array(N * N * 4); await Promise.all([r.readRenderTargetPixelsAsync(this.sheet, 0, 0, N, N, A, undefined, 0), r.readRenderTargetPixelsAsync(this.sheet, 0, 0, N, N, H, undefined, 1)]);
    const r_ = chance(i * 7919 + k * 104729 + 5), list = []; for (let p = 0; p < N * N; p++) if (A[p * 4 + 3] > 0.5) { const up = sqrt(max(0.06, 1 - H[p * 4] ** 2 - H[p * 4 + 1] ** 2)); for (let c = min(7, floor(1.3 / up ** 1.5 + r_())); c > 0; c--) list.push([r_(), p, c > 1 ? (r_() - 0.5) * STEP / up : 0]); } /* a steep face has more room than it shows from above: more of them, up and down the slope */ list.sort((a, b) => a[0] - b[0]); const n = t.n = list.length; if (!n) return;
    const at = new Float32Array(n * 3), how = new Uint8Array(n * 4), own = new Uint8Array(n * 4); let lo = 1e9, hi = -1e9; list.forEach(([, p, down], j) => { p *= 4; const nx = H[p], nz = H[p + 1], flat = hypot(nx, nz), up = sqrt(max(0.06, 1 - flat * flat)), s = flat > 0.05 ? down / flat : 0; at.set([A[p] + nx * up * s, A[p + 1] - flat * flat * s, A[p + 2] + nz * up * s], j * 3); lo = min(lo, A[p + 1]); hi = max(hi, A[p + 1]); how.set([(H[p] * 0.5 + 0.5) * 255, (H[p + 1] * 0.5 + 0.5) * 255, H[p + 2] * 255, H[p + 3] * 255], j * 4); own.set([r_() * 255, r_() * 255, r_() * 255, j / n * 255], j * 4); });
    t.y = (lo + hi) / 2; t.r = hypot(TILE * 0.71, (hi - lo) / 2) + 0.3; const data = { iAt: new THREE.InstancedBufferAttribute(at, 3), iHow: new THREE.InstancedBufferAttribute(how, 4, true), iOwn: new THREE.InstancedBufferAttribute(own, 4, true) };
    t.geo = this.forms.map(({ index, ...form }) => { const g = new THREE.InstancedBufferGeometry(); g.setIndex(index); for (const [k, a] of Object.entries({ ...form, ...data })) g.setAttribute(k, a); g.instanceCount = 0; return g; });
    const mesh = (scene, m) => { const o = new THREE.Mesh(t.geo[0], m), here = new THREE.Vector2(t.x, t.z); o.frustumCulled = false; o.matrixAutoUpdate = false; o.visible = false; o.onBeforeRender = () => { m.uniforms.uTile.value.copy(here); m.uniformsNeedUpdate = true; }; scene.add(o); return o; }; t.view = mesh(this.engine.opaque, this.mat.main); t.cast = mesh(this.engine.casters, this.mat.shadow); }
  around(eye, reach) { const R = []; for (let k = floor((eye.z - reach) / TILE); k <= (eye.z + reach) / TILE; k++) for (let i = floor((eye.x - reach) / TILE); i <= (eye.x + reach) / TILE; i++) { const d = hypot(max(i * TILE - eye.x, 0, eye.x - (i + 1) * TILE), max(k * TILE - eye.z, 0, eye.z - (k + 1) * TILE)); if (d < reach) R.push([d, i, k]); } return R.sort((a, b) => a[0] - b[0]); }
  next(eye) { const t = this.around(eye, LOAD).find(([, i, k]) => !this.tiles.has(i + ',' + k)); return t && this.plant(t[1], t[2]); }
  async settle(eye) { await this.open; await this.busy; for (let job; (job = this.next(eye));) await job; }
  // Before the picture; the planes of the camera are set (aim).
  main(eye, zoom, show) { if (!this.ready) return; if (!this.busy && show) { const job = this.next(eye); if (job) this.busy = job.catch(e => console.error('[sf] ice plant:', e)).then(() => { this.busy = null; }); } const reach = FULL * (this.engine.finer ?? 1) * zoom; this.near.value.set(eye.x, eye.y, eye.z, reach); this.told.value = show ? reach : 0;
    for (const [key, t] of this.tiles) { if (!t.view) continue; const d = hypot(max(t.x - eye.x, 0, eye.x - t.x - TILE), max(t.y - eye.y - t.r, 0, eye.y - t.y - t.r), max(t.z - eye.z, 0, eye.z - t.z - TILE)); t.d = d; if (d > 2 * LOAD) { this.drop(key, t); continue; } t.view.visible = show && d < FAR && sees(t.x + TILE / 2, t.y, t.z + TILE / 2, t.r) >= 0; const g = t.geo[d < 1.4 * reach ? 0 : 1], keep = clamp(reach * reach / max(d * d, 1e-3), 0.03, 1); t.view.geometry = t.cast.geometry = g; g.instanceCount = max(1, ceil(t.n * keep)); } }
  // Shade only from what is near: the two finest sheets
  shadow(sheet, show) { for (const t of this.tiles.values()) if (t.cast) t.cast.visible = show && sheet < 2 && t.d < 24 && sees(t.x + TILE / 2, t.y, t.z + TILE / 2, t.r) >= 0; }
  drop(key, t) { for (const o of [t.view, t.cast]) o.removeFromParent(); for (const g of t.geo) g.dispose(); this.tiles.delete(key); }
}
