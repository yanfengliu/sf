import * as THREE from 'three';
import { COMMON, GAIN } from '../../../engine/common.js';
import { ON_BAR, lampU } from '../../../engine/lamps.near.js';
import { VIEW } from '../../../engine/renderer.js';
import { SKY_SAMPLE, AERIAL } from '../../../engine/sky.js';
import { gMaterial, frame, FLAG } from '../../../engine/materials.js';
import { LMSUN, sunU } from './material.js';
import { hex } from './mesh.js';

// Cables, suspenders, truss members and antennas. A member thinner than about three pixels is drawn as a camera-facing ribbon with exact analytic coverage,
// lit like a cylinder, blended over the finished frame. A thicker one becomes real geometry in the G-buffer. Both read the same instance data and use
// the same rule, so exactly one of them draws at any moment.
const SWITCH = 3.0;
const PICK = /* glsl */`
uniform float uPx; // pixels covered by one metre at one metre distance
float awayFrom(vec3 a, vec3 b) { vec3 d = b - a; float t = clamp(dot(uCam - a, d) / max(dot(d, d), 1e-6), 0.0, 1.0); return max(distance(uCam, a + d * t), 0.5); }
float widthPx(vec3 a, vec3 b, float r) { return 2.0 * r * uPx / awayFrom(a, b); }
`;
const RIB_V = /* glsl */`precision highp float; precision highp int;
in vec3 position; in vec4 iA, iB, iC; uniform mat4 projectionMatrix, viewMatrix; uniform vec3 uCam; uniform vec2 uRes; ${PICK} ${ON_BAR}
out vec3 vW, vL; out float vD; flat out float vS; flat out vec4 vC; flat out vec3 vT; flat out float vR;
void main() {
  float r = iA.w; vC = iC; vR = r; vT = normalize(iB.xyz - iA.xyz); float away = awayFrom(iA.xyz, iB.xyz); if (2.0 * r * uPx / away > ${SWITCH.toFixed(1)} || (iB.w > 0.0 && iB.w * uPx / away < 0.8)) { gl_Position = vec4(2.0, 2.0, 2.0, 1.0); return; }
  vec4 a = viewMatrix * vec4(iA.xyz, 1.0), b = viewMatrix * vec4(iB.xyz, 1.0); if (a.z > -0.5 && b.z > -0.5) { gl_Position = vec4(2.0, 2.0, 2.0, 1.0); return; } if (a.z > -0.5) a = mix(a, b, (-0.5 - a.z) / (b.z - a.z)); if (b.z > -0.5) b = mix(b, a, (-0.5 - b.z) / (a.z - b.z));
  vec4 ca = projectionMatrix * a, cb = projectionMatrix * b; vec2 sa = ca.xy / ca.w * uRes * 0.5, sb = cb.xy / cb.w * uRes * 0.5, d = sb - sa; float l = length(d); d = l > 1e-4 ? d / l : vec2(1.0, 0.0); vec2 n = vec2(-d.y, d.x);
  vec4 c = position.x < 0.5 ? ca : cb; float hw = r * uPx / c.w + 1.2; vec3 w = mix(iA.xyz, iB.xyz, position.x), sdw = cross(vT, normalize(uCam - w)), sv = mat3(viewMatrix) * sdw; vS = dot(sv.xy, n) < 0.0 ? -1.0 : 1.0; vW = w; vL = lampsOnBar(w, vT, normalize(uCam - w)); vD = position.y * hw * c.w; c.xy += (n * position.y * hw + d * (position.x - 0.5) * 0.5) * 2.0 / uRes * c.w; gl_Position = c; }`;
const RIB_F = COMMON + VIEW + SKY_SAMPLE + AERIAL + GAIN + /* glsl */`
in vec3 vW, vL; in float vD; flat in float vS; flat in vec4 vC; flat in vec3 vT; flat in float vR; out vec4 o; uniform float uPx; uniform vec3 uSH[9], uGroundCol;
vec3 lin(vec3 c) { return c * (c * (c * 0.305306011 + 0.682171111) + 0.012522878); }
vec3 skyIrr(vec3 n) { vec3 e = uSH[0] * 0.282095 * 3.141593 + (uSH[1] * n.y + uSH[2] * n.z + uSH[3] * n.x) * 0.488603 * 2.094395 + (uSH[4] * n.x * n.y + uSH[5] * n.y * n.z + uSH[7] * n.x * n.z) * 1.092548 * 0.785398 + uSH[6] * 0.315392 * (3.0 * n.z * n.z - 1.0) * 0.785398 + uSH[8] * 0.546274 * (n.x * n.x - n.y * n.y) * 0.785398; return max(e, vec3(0.0)) / PI; }
void main() {
  float d = texelFetch(tDepth, ivec2(gl_FragCoord.xy), 0).r; if (d > gl_FragCoord.z * 1.0002) discard;
  float w = 2.0 * vR * uPx * gl_FragCoord.w, F = 1.35, a = clamp((0.5 * (w + F) - abs(vD * gl_FragCoord.w)) / F, 0.0, min(w / F, 1.0)); if (a <= 0.002) discard;
  vec3 v = vW - uCam; float dist = length(v); vec3 V = -v / dist, T = vT, L = uSun, alb = lin(vC.rgb); float tv = dot(T, V), tl = dot(T, L); vec3 vp = V - T * tv, lp = L - T * tl; float lv = max(length(vp), 1e-3), ll = max(length(lp), 1e-3), ph = acos(clamp(dot(vp, lp) / (lv * ll), -1.0, 1.0));
  float sun = ll * 0.25 * ((PI - ph) * cos(ph) + sin(ph)) * vC.a; vec3 n = vp / lv; float near = smoothstep(1.4, 3.0, w); if (near > 0.0) { float x = clamp(vD * gl_FragCoord.w / (0.5 * w), -0.92, 0.92); vec3 sd = cross(T, n), m = n * sqrt(1.0 - x * x) + sd * x * vS; sun = mix(sun, max(dot(m, L), 0.0) * vC.a, near); n = normalize(mix(n, m, near)); } vec3 amb = skyIrr(normalize(n + vec3(0.0, 0.25, 0.0))) + uGroundCol * (uSunCol * max(L.y, 0.0) + uSH[0] * 0.886) / PI * 0.35; vec3 c = alb * (uSunCol * step(0.0, L.y) * sun / PI + amb * mix(0.55, 1.0, vC.a) + vL * uGain);
  vec3 ins, tr; aerial(uCam, -V, dist, ins, tr); o = vec4((c * tr + ins) * a, 1.0 - a); }`;
const BEAM_V = /* glsl */`
in vec3 position; in vec3 normal; in vec4 iA, iB, iC; ${PICK}
#ifndef SHADOW
flat out vec4 vC;
#endif
void main() {
  vec3 a = iA.xyz, b = iB.xyz; float r = iA.w; if (widthPx(a, b, r) <= ${SWITCH.toFixed(1)}) { gl_Position = vec4(2.0, 2.0, 2.0, 1.0);
#ifndef SHADOW
    vC = vec4(0.0); vCur = vPrv = vec4(1.0); vWorld = a; vN = vec3(0.0, 1.0, 0.0);
#endif
    return; }
  vec3 t = normalize(b - a), u = abs(t.y) > 0.98 ? vec3(1.0, 0.0, 0.0) : vec3(0.0, 1.0, 0.0), s = normalize(cross(t, u)); u = cross(s, t); vec3 p = mix(a, b, position.z) + (s * position.x + u * position.y) * r, n = s * normal.x + u * normal.y;
#ifndef SHADOW
  vC = iC;
#endif
  emit(p, p, n); }`;
const BEAM_F = /* glsl */`
flat in vec4 vC; vec3 lin(vec3 c) { return c * (c * (c * 0.305306011 + 0.682171111) + 0.012522878); }
void main() { vec3 c = lin(vC.rgb) * (0.86 + 0.28 * vnoise3(vWorld * 0.7)); writeG(c, normalize(vN), 0.6, 0.0, ${FLAG.GLASS}.0, vC.a, 1.0); }`;

export class Lines {
  constructor() { this.n = 0; this.cap = 0; this.grow(2048); this.C = hex(0xffffff, 1); this.box = 1; }
  grow(cap) { const A = new Float32Array(cap * 4), B = new Float32Array(cap * 4), C = new Uint32Array(cap); if (this.n) { A.set(this.A); B.set(this.B); C.set(this.K); } this.A = A; this.B = B; this.K = C; this.cap = cap; }
  // lit: share of direct sun that reaches the member (1 open, less inside a truss or below a deck).
  use(col, lit = 1) { this.C = hex(col, lit); return this; }
  // round members use r as the radius; square ones as half the side.
  seg(ax, ay, az, bx, by, bz, r) { if (this.n >= this.cap) this.grow(this.cap * 2); const i = this.n++, j = i * 4; this.A[j] = ax; this.A[j + 1] = ay; this.A[j + 2] = az; this.A[j + 3] = r; this.B[j] = bx; this.B[j + 1] = by; this.B[j + 2] = bz; this.B[j + 3] = 1; this.K[i] = this.C; return this; }
  path(P, r) { for (let i = 0; i + 1 < P.length; i++) this.seg(P[i][0], P[i][1], P[i][2], P[i + 1][0], P[i + 1][1], P[i + 1][2], r); return this; }
}

const quad = new THREE.BufferGeometry(); quad.setAttribute('position', new THREE.BufferAttribute(new Float32Array([0, -1, 0, 1, -1, 0, 1, 1, 0, 0, 1, 0]), 3)); quad.setIndex([0, 1, 2, 0, 2, 3]);
function bar(round) { // open prism along z from 0 to 1
  const p = [], n = [], ix = []; if (round) { const S = 8; for (let i = 0; i <= S; i++) { const a = i / S * Math.PI * 2, c = Math.cos(a), s = Math.sin(a); p.push(c, s, 0, c, s, 1); n.push(c, s, 0, c, s, 0); if (i < S) { const k = i * 2; ix.push(k, k + 2, k + 3, k, k + 3, k + 1); } } }
  else for (const [ax, ay, bx, by, nx, ny] of [[1, -1, 1, 1, 1, 0], [1, 1, -1, 1, 0, 1], [-1, 1, -1, -1, -1, 0], [-1, -1, 1, -1, 0, -1]]) { const k = p.length / 3; p.push(ax, ay, 0, bx, by, 0, bx, by, 1, ax, ay, 1); for (let i = 0; i < 4; i++) n.push(nx, ny, 0); ix.push(k, k + 1, k + 2, k, k + 2, k + 3); }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(new Float32Array(p), 3)); g.setAttribute('normal', new THREE.BufferAttribute(new Float32Array(n), 3)); g.setIndex(ix); return g; }
let shared = null;
function materials(engine) {
  if (shared) return shared; const uPx = { value: 1000 };
  const rib = new THREE.RawShaderMaterial({ glslVersion: THREE.GLSL3, name: 'landmark-lines', side: THREE.DoubleSide, transparent: true, depthTest: false, depthWrite: false, blending: THREE.CustomBlending, blendSrc: THREE.OneFactor, blendDst: THREE.SrcAlphaFactor, blendEquation: THREE.AddEquation, uniforms: { ...engine.view, ...engine.skyU, ...engine.sky.haze, ...engine.ambient, ...lampU, uGain: frame.uGain, uPx }, vertexShader: RIB_V, fragmentShader: RIB_F });
  const beam = gMaterial({ name: 'landmark-beam', vert: BEAM_V, frag: BEAM_F, uniforms: { uPx }, side: THREE.DoubleSide }); return shared = { rib, beam, uPx, ribs: new Map(), round: bar(true), square: bar(false) };
}
// Split the members into chunks along x/z so near geometry is only submitted where the camera is close. `feature`: members vanish once this many metres shrink below a pixel.
export function addLines(engine, lines, { round = true, chunk = 260, order = 0, feature = 0 } = {}) {
  const S = materials(engine), { A, B, K, n } = lines, bins = new Map(); for (let i = 0; i < n; i++) { const j = i * 4, k = Math.floor((A[j] + B[j]) / 2 / chunk) * 4096 + Math.floor((A[j + 2] + B[j + 2]) / 2 / chunk); let b = bins.get(k); if (!b) bins.set(k, b = []); b.push(i); }
  const out = []; for (const ids of bins.values()) {
    const m = ids.length, a = new Float32Array(m * 4), b = new Float32Array(m * 4), c = new Uint32Array(m), lo = [1e9, 1e9, 1e9], hi = [-1e9, -1e9, -1e9]; let rm = 0; ids.forEach((i, k) => { for (let q = 0; q < 4; q++) { a[k * 4 + q] = A[i * 4 + q]; b[k * 4 + q] = B[i * 4 + q]; } b[k * 4 + 3] = feature; c[k] = K[i]; rm = Math.max(rm, a[k * 4 + 3]); for (let q = 0; q < 3; q++) { lo[q] = Math.min(lo[q], a[k * 4 + q], b[k * 4 + q]); hi[q] = Math.max(hi[q], a[k * 4 + q], b[k * 4 + q]); } });
    const sphere = new THREE.Sphere(new THREE.Vector3((lo[0] + hi[0]) / 2, (lo[1] + hi[1]) / 2, (lo[2] + hi[2]) / 2), Math.hypot(hi[0] - lo[0], hi[1] - lo[1], hi[2] - lo[2]) / 2 + rm); const at = { iA: new THREE.InstancedBufferAttribute(a, 4), iB: new THREE.InstancedBufferAttribute(b, 4), iC: new THREE.InstancedBufferAttribute(new Uint8Array(c.buffer), 4, true) };
    const geo = base => { const g = new THREE.InstancedBufferGeometry(); g.index = base.index; for (const k in base.attributes) g.setAttribute(k, base.attributes[k]); for (const k in at) g.setAttribute(k, at[k]); g.instanceCount = m; g.boundingSphere = sphere; return g; };
    const mk = (g, mat, scene) => { const o = new THREE.Mesh(g, mat); o.matrixAutoUpdate = false; scene.add(o); return o; }; const thick = geo(round ? S.round : S.square), box = [lo, hi]; const main = mk(thick, S.beam.main, engine.opaque), cast = mk(thick, S.beam.shadow, engine.casters); if (!S.ribs.has(order)) S.ribs.set(order, []); S.ribs.get(order).push([a, b, c]); out.push({ main, cast, box, rm });
  } return out;
}
// Thin members of every landmark together, one draw for each place in the drawing order.
function ribbons(engine, S) {
  for (const [order, sets] of S.ribs) { const m = sets.reduce((k, q) => k + q[0].length / 4, 0), a = new Float32Array(m * 4), b = new Float32Array(m * 4), c = new Uint32Array(m); let k = 0; for (const [x, y, z] of sets) { a.set(x, k * 4); b.set(y, k * 4); c.set(z, k); k += z.length; }
    const g = new THREE.InstancedBufferGeometry(); g.index = quad.index; g.setAttribute('position', quad.attributes.position); g.setAttribute('iA', new THREE.InstancedBufferAttribute(a, 4)); g.setAttribute('iB', new THREE.InstancedBufferAttribute(b, 4)); g.setAttribute('iC', new THREE.InstancedBufferAttribute(new Uint8Array(c.buffer), 4, true)); g.instanceCount = m; const o = new THREE.Mesh(g, S.rib); o.name = 'landmark-lines'; o.matrixAutoUpdate = false; o.frustumCulled = false; o.renderOrder = order; engine.forward.add(o); } S.ribs.clear();
}
// Called once per frame: pixel scale for this camera, and which chunks can hold a member thick enough for real geometry.
export function updateLines(sets, cam, H, engine) {
  const S = materials(engine), k = cam.projectionMatrix.elements[5] * 0.5 * H; if (S.ribs.size) ribbons(engine, S); S.uPx.value = k; const p = cam.position; for (const c of sets) { const [lo, hi] = c.box, dx = Math.max(lo[0] - p.x, 0, p.x - hi[0]), dy = Math.max(lo[1] - p.y, 0, p.y - hi[1]), dz = Math.max(lo[2] - p.z, 0, p.z - hi[2]), d = Math.max(Math.hypot(dx, dy, dz), 0.5), near = 2 * c.rm * k / d > SWITCH; c.main.visible = near; c.cast.visible = near; }
}
