// The Skystar Wheel at Fisherman's Wharf (node of the map: 45.7 m high, wheel of 41.8 m): 36 closed cabins, spokes thin as cables, turning by the city's clock, one turn in three minutes.
// The turning parts have a material of their own (as the moving stairs do); legs, deck and booth are ordinary geometry. Which way the wheel faces is taken from one photograph.
import * as THREE from 'three';
import { gMaterial } from '../../src/engine/materials.js';
import { STY } from '../../src/world/assets/landmarks/styles.js';
import { movingTime } from '../soma/entrances/rise.js';

const AT = [534.5, -805.6], GROUND = 3.45, HUB = 24.8, R = 20.9, CABINS = 36, TURN = 180, D = [Math.cos(0.21), Math.sin(0.21)], TAU = Math.PI * 2;
const WHITE = [0.72, 0.72, 0.7], GLASS = [0.022, 0.035, 0.05], DARK = [0.06, 0.06, 0.065];

const VERT = /* glsl */`
in vec3 position;
#ifdef SPOKE
in vec3 iA, iB; uniform float uH; out float vCover;
#else
in vec3 normal, color; in float aLed;
#ifdef CABIN
in float iPhase;
#endif
#endif
uniform vec3 uHub; uniform vec2 uD, uTheta; uniform float uT, uNight; out vec3 vCol; out float vEmit;
vec3 led(float a) {
  float m = mod(floor(uT / 24.0), 3.0);
  if (m < 0.5) return mix(vec3(0.04, 0.14, 1.0), vec3(1.0, 0.03, 0.03), smoothstep(-0.25, 0.25, sin(a * 4.0 - uT * 0.9)));
  if (m > 1.5) return vec3(1.0, 0.8, 0.55) * (0.5 + 0.5 * smoothstep(0.2, 0.8, sin(a * 9.0 + uT * 1.7)));
  return clamp(abs(fract(a / 6.2831853 + uT * 0.04 + vec3(0.0, 0.667, 0.333)) * 6.0 - 3.0) - 1.0, 0.0, 1.0);
}
vec3 toWorld(vec3 p) { return uHub + vec3(p.x * uD.x - p.z * uD.y, p.y, p.x * uD.y + p.z * uD.x); }
vec3 spin(vec3 p, float t) { float c = cos(t), s = sin(t); return vec3(p.x * c - p.y * s, p.x * s + p.y * c, p.z); }
void main() {
#ifdef SPOKE
  vec3 w = toWorld(mix(spin(iA, uTheta.x), spin(iB, uTheta.x), position.x)), o = toWorld(mix(spin(iA, uTheta.y), spin(iB, uTheta.y), position.x));
  vec3 dir = normalize(toWorld(spin(iB, uTheta.x)) - toWorld(spin(iA, uTheta.x))), eye = uCam - w, side = normalize(cross(dir, eye));
  float wide = max(0.07, length(eye) * 2.2 / (projectionMatrix[1][1] * uH)); vCover = 0.07 / wide;
  w += side * position.y * wide; o += side * position.y * wide;
  float a = atan(iB.y, iB.x); vCol = mix(vec3(0.6), led(a), uNight); vEmit = 4.0;
  emit(w, o, normalize(cross(side, dir)));
#else
  vec3 p = position, q = position, n = normal;
#ifdef CABIN
  float a = uTheta.x + iPhase, b = uTheta.y + iPhase; p += vec3(cos(a), sin(a), 0.0) * ${R.toFixed(2)}; q += vec3(cos(b), sin(b), 0.0) * ${R.toFixed(2)};
  vCol = color; vEmit = 0.0;
  if (aLed > 1.5) { vCol = mix(color, vec3(0.5, 0.28, 0.12), uNight); vEmit = 0.22; } else if (aLed > 0.5) { vCol = mix(color, led(iPhase), uNight); vEmit = 1.3; }
#else
  p = spin(position, uTheta.x); q = spin(position, uTheta.y); n = spin(normal, uTheta.x);
  float a = atan(position.y, position.x); vCol = aLed > 0.5 ? mix(color, led(a), uNight) : color; vEmit = aLed > 0.5 ? 1.3 : 0.0;
#endif
  emit(toWorld(p), toWorld(q), normalize(vec3(n.x * uD.x - n.z * uD.y, n.y, n.x * uD.y + n.z * uD.x)));
#endif
}`;
const FRAG = /* glsl */`
in vec3 vCol; in float vEmit;
#ifdef SPOKE
in float vCover;
#endif
void main() {
#ifdef SPOKE
  if (ign(gl_FragCoord.xy, uFrameNo) > vCover) discard;
#endif
  writeG(vCol, normalize(vN), 0.42, 0.1, 0.0, vEmit * uNight, 1.0);
}`;

// A small writer for the turning parts, in the wheel's own frame: x along the wheel, y up from the hub, z along the axle.
class Parts {
  constructor() { this.P = []; this.N = []; this.C = []; this.L = []; this.I = []; }
  quad(a, b, c, d, col, led = 0) {
    const e = [b[0] - a[0], b[1] - a[1], b[2] - a[2]], f = [d[0] - a[0], d[1] - a[1], d[2] - a[2]], n = [e[1] * f[2] - e[2] * f[1], e[2] * f[0] - e[0] * f[2], e[0] * f[1] - e[1] * f[0]], l = Math.hypot(...n) || 1, i = this.P.length / 3;
    for (const p of [a, b, c, d]) { this.P.push(...p); this.N.push(n[0] / l, n[1] / l, n[2] / l); this.C.push(...col); this.L.push(led); } this.I.push(i, i + 1, i + 2, i, i + 2, i + 3);
  }
  // A square bar from a to b, w thick.
  bar(a, b, w, col, led = 0) {
    const t = [b[0] - a[0], b[1] - a[1], b[2] - a[2]], l = Math.hypot(...t), d = t.map(v => v / l), up = Math.abs(d[2]) > 0.9 ? [0, 1, 0] : [0, 0, 1];
    const s = [d[1] * up[2] - d[2] * up[1], d[2] * up[0] - d[0] * up[2], d[0] * up[1] - d[1] * up[0]], sl = Math.hypot(...s), S = s.map(v => v / sl * w / 2), U = [S[1] * d[2] - S[2] * d[1], S[2] * d[0] - S[0] * d[2], S[0] * d[1] - S[1] * d[0]];
    const at = (p, i, j) => [p[0] + S[0] * i + U[0] * j, p[1] + S[1] * i + U[1] * j, p[2] + S[2] * i + U[2] * j], K = [[-1, -1], [1, -1], [1, 1], [-1, 1]];
    for (let k = 0; k < 4; k++) { const [i, j] = K[k], [m, n] = K[(k + 1) % 4]; this.quad(at(a, i, j), at(a, m, n), at(b, m, n), at(b, i, j), col, led); }
  }
  geometry(g = new THREE.BufferGeometry()) { for (const [k, a, n] of [['position', this.P, 3], ['normal', this.N, 3], ['color', this.C, 3], ['aLed', this.L, 1]]) g.setAttribute(k, new THREE.Float32BufferAttribute(a, n)); g.setIndex(this.I); return g; }
}
const polar = (r, a, z = 0) => [r * Math.cos(a), r * Math.sin(a), z];

function turning(fine) {
  const W = new Parts(), seg = fine ? 72 : 36;
  for (let i = 0; i < seg; i++) {
    const a = i / seg * TAU, b = (i + 1) / seg * TAU;
    for (const z of [-1.12, 1.12]) { W.bar(polar(R, a, z), polar(R, b, z), 0.26, WHITE, 1); W.bar(polar(R * 0.9, a, z * 0.82), polar(R * 0.9, b, z * 0.82), 0.14, WHITE); if (fine) { W.bar(polar(R * 0.9, a, z * 0.82), polar(R, (a + b) / 2, z), 0.08, WHITE); W.bar(polar(R, (a + b) / 2, z), polar(R * 0.9, b, z * 0.82), 0.08, WHITE); } }
  }
  for (let i = 0; i < CABINS; i++) { const a = i / CABINS * TAU; W.bar(polar(R, a, -1.2), polar(R, a, 1.2), 0.13, WHITE); }
  for (const z of [-1.55, 1.55]) for (let i = 0; i < 16; i++) { const a = i / 16 * TAU, b = (i + 1) / 16 * TAU; W.quad(polar(1.45, a, z), polar(1.45, b, z), polar(0, b, z * 1.06), polar(0, a, z * 1.06), WHITE); W.bar(polar(1.45, a, z), polar(1.45, b, z), 0.2, WHITE, 1); }
  W.bar([0, 0, -2.5], [0, 0, 2.5], 0.85, DARK);
  return W.geometry();
}

// One cabin hanging from its pivot: eight bands from the floor to the roof, glass all round above the waist.
function cabin(fine) {
  const C = new Parts(), ROWS = [[-2.62, 0.7, 0.72], [-2.42, 0.93, 0.86], [-1.9, 0.97, 0.88], [-1.82, 0.97, 0.88], [-0.86, 0.94, 0.86], [-0.76, 0.98, 0.9], [-0.6, 0.88, 0.8], [-0.48, 0.55, 0.5]]; // height, half length, half depth
  const COL = [WHITE, WHITE, DARK, GLASS, WHITE, WHITE, WHITE], LED = [1, 0, 0, 2, 0, 0, 0];
  for (let k = 0; k + 1 < ROWS.length; k++) {
    const [y0, x0, z0] = ROWS[k], [y1, x1, z1] = ROWS[k + 1], c = COL[k], l = LED[k];
    C.quad([-x0, y0, z0], [x0, y0, z0], [x1, y1, z1], [-x1, y1, z1], c, l); C.quad([x0, y0, -z0], [-x0, y0, -z0], [-x1, y1, -z1], [x1, y1, -z1], c, l);
    C.quad([x0, y0, z0], [x0, y0, -z0], [x1, y1, -z1], [x1, y1, z1], c, l); C.quad([-x0, y0, -z0], [-x0, y0, z0], [-x1, y1, z1], [-x1, y1, -z1], c, l);
  }
  C.quad([-0.55, -0.48, 0.5], [0.55, -0.48, 0.5], [0.55, -0.48, -0.5], [-0.55, -0.48, -0.5], WHITE); C.quad([-0.7, -2.62, -0.72], [0.7, -2.62, -0.72], [0.7, -2.62, 0.72], [-0.7, -2.62, 0.72], DARK);
  if (fine) for (const x of [-0.33, 0.33]) for (const z of [-0.9, 0.9]) C.bar([x, -1.82, z], [x, -0.86, z * 0.985], 0.05, WHITE);
  for (const x of [-0.5, 0.5]) C.bar([0, 0, 0], [x, -0.52, 0], 0.09, WHITE);
  return C.geometry(new THREE.InstancedBufferGeometry());
}

// What stands still, as a landmark of famous.js: two frames of three legs, the deck under the lowest cabin, the booth.
export default function stand(ctx, near) {
  const rot = Math.atan2(-D[1], D[0]), G = ctx.geo(0, 1 << 12).at(AT[0], GROUND, AT[1], rot);
  // the deck under the lowest cabin, its steps and rail
  G.use(0x8f8b83, { sty: STY.concrete }); G.box(-13, -0.6, -4.6, 13, 1.05, 4.6); for (let k = 0; k < 5; k++) G.box(13 + k * 0.32, -0.6, -1.8, 13.32 + k * 0.32, 0.84 - k * 0.21, 1.8);
  G.use(0xd9d8d2, { sty: STY.metal, rough: 0.4 });
  for (const z of [-4.5, 4.5]) { for (let x = -12.9; x <= 12.9; x += near ? 1.29 : 5.16) G.box(x - 0.03, 1.05, z - 0.03, x + 0.03, 2.15, z + 0.03); G.box(-12.9, 2.12, z - 0.04, 12.9, 2.2, z + 0.04); G.box(-12.9, 1.6, z - 0.025, 12.9, 1.65, z + 0.025); }
  // two frames of three legs carry the axle
  for (const z of [-1, 1]) {
    const top = [0, HUB, z * 2.35];
    for (const [x, f, r] of [[-8.6, 5.4, 0.42], [8.6, 5.4, 0.42], [0, 6.6, 0.3]]) { G.use(0xe4e3dd, { sty: STY.smooth, rough: 0.38 }); G.tube(x, 0.9, z * f, ...top, r, r * 0.72, 10); G.use(0x77736b, { sty: STY.concrete }); G.box(x - 0.8, -0.6, z * f - 0.8, x + 0.8, 1.3, z * f + 0.8); }
    G.use(0xe4e3dd, { sty: STY.smooth, rough: 0.38 }); const at = (x, y) => { const t = (y - 0.9) / (HUB - 0.9); return [x * (1 - t), y, z * (5.4 + (2.35 - 5.4) * t)]; };
    for (const y of [9.5, 17]) G.tube(...at(-8.6, y), ...at(8.6, y), 0.13, 0.13, 6); G.tube(...at(-8.6, 9.5), ...at(8.6, 17), 0.07, 0.07, 5); G.tube(...at(8.6, 9.5), ...at(-8.6, 17), 0.07, 0.07, 5);
    G.use(0x2c3138, { sty: STY.metal }); G.box(-0.9, HUB - 0.9, z * 2.35 - 0.35, 0.9, HUB + 0.9, z * 2.35 + 0.35);
  }
  for (const z of [-4.5, 4.5]) for (let x = -12.9; x <= 12.9; x += 5.16) { G.use(0xffd9a0, { sty: STY.smooth, ex: 40 }); G.box(x - 0.08, 2.2, z - 0.08, x + 0.08, 2.4, z + 0.08, ''); } // lamps on the rail
  // the booth where one pays, with a red roof
  G.use(0xece8dc, { sty: STY.panel }); G.box(15.4, -0.4, 2.2, 18.6, 2.9, 5); G.use(0x2a333c, { sty: STY.glass, ex: 12 }); G.box(15.8, 1.15, 5, 18.2, 2.3, 5.04); G.use(0x9d2a22, { sty: STY.metal }); G.box(15.1, 2.9, 1.9, 18.9, 3.25, 5.6, '');
  ctx.put('Skystar Wheel, legs and deck', G);
}

// What turns, in the page: it needs a material of its own (landmarks.js).
export function skystar(ctx) {
  const e = ctx.e, hub = new THREE.Vector3(AT[0], GROUND + HUB, AT[1]), uTheta = { value: new THREE.Vector2() }, uT = { value: 0 }, uH = { value: 1000 };
  const uniforms = { uHub: { value: hub }, uD: { value: new THREE.Vector2(...D) }, uTheta, uT, uH };
  const mat = (name, defines) => gMaterial({ name, vert: VERT, frag: FRAG, uniforms, defines, side: THREE.DoubleSide });
  const add = (name, g, m) => { g.boundingSphere = new THREE.Sphere(hub.clone(), R + 4); ctx.put(name, g, { mat: m, shadow: false }); };
  add('Skystar Wheel', turning(true), mat('skystar wheel', {}));
  const c = cabin(true), phase = Float32Array.from({ length: CABINS }, (_, i) => i / CABINS * TAU); c.setAttribute('iPhase', new THREE.InstancedBufferAttribute(phase, 1)); c.instanceCount = CABINS; add('Skystar Wheel, cabins', c, mat('skystar cabins', { CABIN: 1 }));
  const s = new THREE.InstancedBufferGeometry(), A = [], B = [];
  s.setAttribute('position', new THREE.Float32BufferAttribute([0, -0.5, 0, 1, -0.5, 0, 1, 0.5, 0, 0, 0.5, 0], 3)); s.setIndex([0, 1, 2, 0, 2, 3]);
  for (const z of [-1, 1]) for (let i = 0; i < CABINS; i++) { const a = (i + (z > 0 ? 0.5 : 0)) / CABINS * TAU; A.push(...polar(1.4, a + (i % 2 ? 0.9 : -0.9), z * 1.55)); B.push(...polar(R * 0.9, a, z * 0.92)); }
  s.setAttribute('iA', new THREE.InstancedBufferAttribute(Float32Array.from(A), 3)); s.setAttribute('iB', new THREE.InstancedBufferAttribute(Float32Array.from(B), 3)); s.instanceCount = A.length / 3; add('Skystar Wheel, spokes', s, mat('skystar spokes', { SPOKE: 1 }));

  let last;
  const flush = () => { const t = movingTime(globalThis.sf), dt = t - last, w = TAU / TURN, th = ((t / TURN) % 1) * TAU; uTheta.value.set(th, th - (Math.abs(dt) < 0.25 ? dt * w : 0)); uT.value = t % 3600; uH.value = e.h || 1000; last = t; };
  flush(); e.sets.push({ main() {}, shadow() {}, flush });
}
