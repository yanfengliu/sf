// Pegs, rope, wheels and hooks: the hard parts of a washing line. Small, but seen from a hand's breadth when the camera flies over the rope.
import * as THREE from 'three';
import { gMaterial } from '../../../engine/materials.js';
import { TABLES } from './draw.js';
import { SAMPLES, THICK, WHEEL } from './rope.js';

// Collects corners with a direction and a kind (which colour, how smooth): position, normal, kind
class Shape {
  constructor() { this.p = []; this.n = []; this.k = []; this.i = []; this.w = []; this.only = 0; }
  // Everything built from here on belongs to one kind of holder alone (0: to all)
  part(only) { this.mark(); this.only = only; return this; }
  mark() { while (this.w.length < this.k.length) this.w.push(this.only); }
  // A flat outline of [y, z] corners (against the clock seen from +x), pushed out along x from -w to w, its long edges broken
  slab(ring, w, kind, cut = 0.0006) {
    const n = ring.length, inn = ring.map((q, i) => { const a = ring[(i + n - 1) % n], b = ring[(i + 1) % n], u = [q[0] - a[0], q[1] - a[1]], v = [b[0] - q[0], b[1] - q[1]], lu = Math.hypot(...u), lv = Math.hypot(...v), m = [-(u[1] / lu + v[1] / lv), u[0] / lu + v[0] / lv], l = Math.hypot(...m) || 1; return [q[0] + m[0] / l * cut, q[1] + m[1] / l * cut]; });
    for (let i = 0; i < n; i++) { const j = (i + 1) % n, a = ring[i], b = ring[j], d = [b[1] - a[1], -(b[0] - a[0])], l = Math.hypot(...d) || 1, N = [0, d[0] / l, d[1] / l]; this.quad([-w + cut, ...a], [w - cut, ...a], [w - cut, ...b], [-w + cut, ...b], N, kind); for (const s of [-1, 1]) { const A = [s * w, ...inn[i]], B = [s * w, ...inn[j]], C = [s * (w - cut), ...b], D = [s * (w - cut), ...a], M = [s * 0.7, N[1] * 0.7, N[2] * 0.7]; if (s > 0) this.quad(D, A, B, C, M, kind); else this.quad(C, B, A, D, M, kind); } }
    for (const s of [-1, 1]) { const o = this.p.length / 3; for (const q of inn) { this.p.push(s * w, ...q); this.n.push(s, 0, 0); this.k.push(kind); } for (const t of THREE.ShapeUtils.triangulateShape(inn.map(q => new THREE.Vector2(q[0], q[1])), [])) this.i.push(...(s > 0 ? t : [t[0], t[2], t[1]]).map(v => o + v)); }
    return this;
  }
  quad(a, b, c, d, N, kind) { const o = this.p.length / 3; for (const q of [a, b, c, d]) { this.p.push(...q); this.n.push(...N); this.k.push(kind); } this.i.push(o, o + 1, o + 2, o, o + 2, o + 3); }
  // A wire of radius r through these places
  wire(path, r, kind, sides = 6) { const n = path.length, o = this.p.length / 3, V = path.map(q => new THREE.Vector3(...q)); let side = null; V.forEach((q, i) => { const t = V[Math.min(n - 1, i + 1)].clone().sub(V[Math.max(0, i - 1)]).normalize(); if (!side) side = new THREE.Vector3(Math.abs(t.x) < 0.8 ? 1 : 0, Math.abs(t.x) < 0.8 ? 0 : 1, 0); side.addScaledVector(t, -side.dot(t)).normalize(); const up = t.clone().cross(side); for (let k = 0; k < sides; k++) { const a = k / sides * 2 * Math.PI, N = side.clone().multiplyScalar(Math.cos(a)).addScaledVector(up, Math.sin(a)); this.p.push(q.x + N.x * r, q.y + N.y * r, q.z + N.z * r); this.n.push(N.x, N.y, N.z); this.k.push(kind); } }); for (let i = 0; i + 1 < n; i++) for (let k = 0; k < sides; k++) { const a = o + i * sides + k, b = o + i * sides + (k + 1) % sides, c = a + sides, d = b + sides; this.i.push(a, b, c, b, d, c); } return this; }
  // Turned about the x axis: profile of [x, radius]
  turn(profile, kind, sides = 28) { const o = this.p.length / 3, n = profile.length; for (let k = 0; k <= sides; k++) { const a = k / sides * 2 * Math.PI, c = Math.cos(a), s = Math.sin(a); profile.forEach(([x, r], i) => { const p = profile[Math.max(0, i - 1)], q = profile[Math.min(n - 1, i + 1)], dx = q[0] - p[0], dr = q[1] - p[1], l = Math.hypot(dx, dr) || 1; this.p.push(x, r * c, r * s); this.n.push(-dr / l, dx / l * c, dx / l * s); this.k.push(kind); }); } for (let k = 0; k < sides; k++) for (let i = 0; i + 1 < n; i++) { const a = o + k * n + i, b = a + n; this.i.push(a, b, a + 1, a + 1, b, b + 1); } return this; }
  geometry() { this.mark(); const g = new THREE.InstancedBufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(new Float32Array(this.p), 3)); g.setAttribute('aN', new THREE.BufferAttribute(new Float32Array(this.n), 3)); g.setAttribute('aKind', new THREE.BufferAttribute(new Float32Array(this.k), 1)); g.setAttribute('aOnly', new THREE.BufferAttribute(new Float32Array(this.w), 1)); g.setIndex(this.i); return g; }
}
export const KIND = { BODY: 0, STEEL: 1, IRON: 2, ROPE: 3, WHEEL: 4, TWINE: 5 };
// How a wheel is held. WALL: a screw eye in a wall or a post, RAIL: tied with twine to a rail that runs across, TREE + r: a rope round a limb r metres thick from its middle. HOLD: metres from the axle to the wall or to the middle of the rail
export const HELD = { WALL: 1, RAIL: 2, TREE: 3 }, HOLD = 0.181, RAIL = 0.014;

// A clothes peg on the rope: two halves and a coil spring. y runs up along the peg, 0 is the rope; z across it
export function peg() {
  const s = new Shape(), mm = L => L.map(([y, z]) => [y / 1000, z / 1000]), half = mm([[-17, 1.3], [-17, 3.6], [-14, 5.6], [-6, 7.4], [8, 8.6], [17, 9.0], [18.5, 8.0], [22, 8.0], [23.5, 9.0], [36, 9.6], [57, 12.2], [58.5, 11.4], [58.5, 7.8], [40, 5.4], [26, 3.2], [20, 1.6], [8, 1.4], [4.4, 3.4], [0, 4.7], [-4.4, 3.4], [-7, 1.5]]);
  s.slab(half.map(([y, z]) => [y, -z]), 0.0050, KIND.BODY); s.slab([...half].reverse(), 0.0050, KIND.BODY);
  const coil = []; for (let k = 0; k <= 40; k++) { const a = k / 40 * 4.5 * 2 * Math.PI; coil.push([-0.0044 + 0.0088 * k / 40, 0.0250 + 0.0034 * Math.sin(a), 0.0034 * Math.cos(a)]); } s.wire(coil, 0.0008, KIND.STEEL, 5);
  for (const z of [-1, 1]) s.wire([[-0.0050 * z, 0.0255, 0.0030 * z], [-0.0056 * z, 0.0225, 0.0070 * z], [-0.0046 * z, 0.0202, 0.0088 * z], [0.0046 * z, 0.0202, 0.0088 * z], [0.0056 * z, 0.0216, 0.0076 * z]], 0.0008, KIND.STEEL, 5); return s.geometry();
}
// The same from further off: two sticks
export const stick = () => new Shape().slab([[-0.017, 0.0014], [0.058, 0.0078], [0.058, 0.0120], [-0.017, 0.0072]], 0.005, KIND.BODY, 0).slab([[-0.017, -0.0072], [0.058, -0.0120], [0.058, -0.0078], [-0.017, -0.0014]], 0.005, KIND.BODY, 0).geometry();
export const disc = () => new Shape().turn([[-0.008, 0], [-0.008, WHEEL], [0.008, WHEEL], [0.008, 0]], KIND.WHEEL, 10).geometry();
// The rope loop: lower strand, round the wheel at b, upper strand, round the wheel at a. position: part, share of the way, turn round the rope
export function loop(steps = 300, sides = 8, bend = 16) {
  const p = [], I = [], rows = []; for (let i = 0; i <= steps; i++) rows.push([0, i / steps]); for (let i = 1; i < bend; i++) rows.push([1, i / bend]); for (let i = 0; i <= steps; i++) rows.push([2, i / steps]); for (let i = 1; i <= bend; i++) rows.push([3, i / bend]);
  rows.forEach(([k, t], j) => { for (let i = 0; i <= sides; i++) { p.push(k, t, i / sides); if (j && i < sides) { const a = (j - 1) * (sides + 1) + i, b = a + sides + 1; I.push(a, b, a + 1, a + 1, b, b + 1); } } }); const g = new THREE.InstancedBufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(new Float32Array(p), 3)); g.setIndex(I); return g;
}
// A wheel between two plates with a hook: x is its axle, y up, the rope leaves towards +z. The hook reaches back to whatever it hangs from, 14 cm behind the axle
export function pulley() {
  const s = new Shape(), R = WHEEL; s.turn([[-0.007, 0.006], [-0.007, R + 0.004], [-0.0045, R + 0.005], [-0.002, R - 0.002], [0.002, R - 0.002], [0.0045, R + 0.005], [0.007, R + 0.004], [0.007, 0.006]], KIND.WHEEL);
  for (const x of [-1, 1]) { const ring = []; for (let k = 0; k <= 8; k++) { const a = -Math.PI / 2 + Math.PI * k / 8; ring.push([0.014 * Math.sin(a), 0.014 * Math.cos(a)]); } ring.push([0.010, -R - 0.022], [-0.010, -R - 0.022]); const t = new Shape(); t.slab(ring, 0.0008, KIND.IRON, 0.0003); const o = s.p.length / 3; for (let i = 0; i < t.p.length; i += 3) { s.p.push(t.p[i] + x * 0.0092, t.p[i + 1], t.p[i + 2]); s.n.push(...t.n.slice(i, i + 3)); s.k.push(KIND.IRON); } s.i.push(...t.i.map(v => v + o)); }
  s.turn([[-0.013, 0], [-0.013, 0.0055], [-0.0098, 0.0055], [-0.0098, 0.0035], [0.0098, 0.0035], [0.0098, 0.0055], [0.013, 0.0055], [0.013, 0]], KIND.STEEL, 6);
  const back = -R - 0.016, hook = [[-0.0095, 0, back], [0.0095, 0, back]]; s.wire(hook, 0.003, KIND.STEEL, 8); const h = []; for (let k = 0; k <= 22; k++) { const a = Math.PI * 1.75 * k / 22; h.push([0, 0.014 * Math.sin(a), back - 0.030 - 0.014 + 0.014 * Math.cos(a)]); } s.wire([[0, 0, back + 0.002], [0, 0, back - 0.016], ...h], 0.0026, KIND.STEEL, 8);
  const end = back - 0.058, ring = (z, r, n = 26) => Array.from({ length: n + 1 }, (_, k) => { const a = 2 * Math.PI * k / n; return [r * Math.sin(a), 0, z + r * Math.cos(a)]; });
  // A screw eye: its ring lies flat in the hook, the shank goes into the wall through a small round rose
  s.part(HELD.WALL); { const z = end + 0.0061 - 0.0115; s.wire(ring(z, 0.0115), 0.0033, KIND.STEEL, 8); s.wire([[0, 0, z - 0.011], [0, 0, -HOLD - 0.03]], 0.0033, KIND.STEEL, 8); const o = new Shape(); o.turn([[0.020, 0], [0.020, 0.0040], [0.0195, 0.0075], [0.013, 0.0150], [0.0005, 0.0210], [-0.02, 0.0210]].map(([x, r]) => [x - 0.014, r]), KIND.STEEL, 20); const at = s.p.length / 3; for (let i = 0; i < o.p.length; i += 3) { s.p.push(o.p[i + 1], o.p[i + 2], -HOLD + o.p[i] * 0.8); s.n.push(o.n[i + 1], o.n[i + 2], o.n[i]); s.k.push(KIND.STEEL); } s.i.push(...o.i.map(v => v + at)); }
  // Twine, three turns round the rail and through the hook, and the two ends of the knot
  s.part(HELD.RAIL); { const R = RAIL + 0.0024, r = 0.0050, z1 = end, z0 = -HOLD, l = z1 - z0, tilt = Math.asin((R - r) / l), n = 14; for (const [k, x] of [[0, -0.0060], [1, 0], [2, 0.0058]]) { const p = [], A = Math.PI / 2 + tilt; for (let i = 0; i <= n; i++) { const a = A + (2 * Math.PI - 2 * A) * i / n; p.push([x + 0.0015 * Math.sin(k * 2 + a), R * Math.sin(a), z0 + R * Math.cos(a)]); } for (let i = 0; i <= 8; i++) { const a = -A + 2 * A * i / 8; p.push([x * 0.6, r * Math.sin(a), z1 + r * Math.cos(a)]); } p.push(p[0]); s.wire(p, 0.0023, KIND.TWINE, 6); } s.wire([[0.004, R + 0.001, z0 + 0.010], [0.012, R + 0.007, z0 + 0.012], [0.019, R + 0.002, z0 + 0.017], [0.023, R - 0.016, z0 + 0.020], [0.024, R - 0.041, z0 + 0.019]], 0.0021, KIND.TWINE, 6); s.wire([[-0.002, R + 0.001, z0 + 0.008], [0.004, R + 0.006, z0 + 0.004], [0.013, R + 0.003, z0 - 0.002], [0.017, R - 0.014, z0 - 0.006], [0.0165, R - 0.030, z0 - 0.007]], 0.0021, KIND.TWINE, 6); }
  // Two turns of rope round a limb: these corners say only which way they lie from its middle, one long (WHEEL_V); and the eye that holds the hook
  s.part(HELD.TREE); for (const y of [-0.0055, 0.0055]) { const n = 30, m = 6, o = s.p.length / 3; for (let i = 0; i <= n; i++) for (let k = 0; k < m; k++) { const a = i / n * 2 * Math.PI, b = k / m * 2 * Math.PI, d = [Math.sin(a), Math.cos(a)]; s.p.push(d[0], y + 0.004 * Math.sin(a * 2 + y * 400), d[1]); s.n.push(d[0] * Math.cos(b), Math.sin(b), d[1] * Math.cos(b)); s.k.push(KIND.TWINE); if (i < n) { const p = o + i * m + k, q = o + i * m + (k + 1) % m; s.i.push(p, q, p + m, q, q + m, p + m); } } }
  s.wire([[-0.034, 0, -HOLD - 0.001], [-0.014, 0.001, -HOLD + 0.022], [-0.007, 0.001, end + 0.002], [0, 0, end + 0.0075], [0.007, -0.001, end + 0.002], [0.014, -0.001, -HOLD + 0.022], [0.034, 0, -HOLD - 0.001]], 0.0045, KIND.TWINE, 6); return s.geometry();
}
// Holds the two strands a hand's breadth apart: a flat bar with a small wheel at each end. y: up from the lower strand, x: along it
export function spreader(tall = 0.10) {
  const s = new Shape(), t = new Shape(), ring = []; for (let k = 0; k <= 8; k++) { const a = Math.PI + Math.PI * k / 8; ring.push([-0.011 + 0.010 * Math.sin(a) * 1.0, 0.010 * Math.cos(a)]); } for (let k = 0; k <= 8; k++) { const a = Math.PI * k / 8; ring.push([tall + 0.011 + 0.010 * Math.sin(a), 0.010 * Math.cos(a)]); }
  t.slab(ring, 0.0008, KIND.STEEL, 0.0003); for (const z of [-0.0072, 0.0072]) { const o = s.p.length / 3; for (let i = 0; i < t.p.length; i += 3) { s.p.push(t.p[i + 2], t.p[i + 1], t.p[i] + z); s.n.push(t.n[i + 2], t.n[i + 1], t.n[i]); s.k.push(KIND.STEEL); } s.i.push(...t.i.map(v => v + o)); }
  const w = new Shape(); w.turn([[-0.0055, 0.002], [-0.0055, 0.0095], [-0.002, 0.0066], [0.002, 0.0066], [0.0055, 0.0095], [0.0055, 0.002]], KIND.WHEEL, 16); for (const y of [-0.0101, tall + 0.0101]) { const o = s.p.length / 3; for (let i = 0; i < w.p.length; i += 3) { s.p.push(w.p[i + 2], w.p[i + 1] + y, w.p[i]); s.n.push(w.n[i + 2], w.n[i + 1], w.n[i]); s.k.push(KIND.WHEEL); } s.i.push(...w.i.map(v => v + o)); } return s.geometry();
}

const COMMON_V = TABLES + /* glsl */`
in vec3 position;
#ifndef SHADOW
out vec3 vP; flat out vec4 vLook; flat out float vKind; out vec3 vQ;
#endif
`;
const PEG = COMMON_V + /* glsl */`in vec3 aN; in float aKind; in vec4 iPeg, iKind; /* piece, net, place along the net, metres along the line; plastic?, tone, twist, tilt */
vec3 at(int late, vec3 q, vec3 m, out vec3 n) { int id = int(iPeg.x + 0.5); vec4 A = piece(id, 0), B = piece(id, 1), C = piece(id, 2); vec3 net = texelFetch(tNet, ivec2(int(iPeg.y + 0.5), 0), 0).xyz, pu, pv; float v0 = piece(id, 6).w; if (iPeg.y < 0.0) v0 = 1.0; /* a peg that holds nothing */ else surface(int(A.x), late, net, vec2(iPeg.z, v0), pu, pv); if (iPeg.y > -0.5 && v0 > 0.0) { vec2 o = leans(int(A.x), late, net, iPeg.z, v0, piece(id, 7).x); float lean = 0.5 * (o.x + o.y); pv = vec3(0.0, -cos(lean), sin(lean)); } else if (v0 > 0.0) pv = vec3(0.0, -1.0, 0.0); vec3 up = normalize(vec3(0.0, max(-pv.y, 0.12), -pv.z)); float t = iKind.w; up = vec3(0.0, up.y * cos(t) - up.z * sin(t), up.z * cos(t) + up.y * sin(t)); vec3 across = vec3(0.0, -up.z, up.y), along = vec3(1.0, 0.0, 0.0); along = normalize(along + across * iKind.z); across = cross(along, up);
  vec3 p = along * q.x + up * q.y + across * q.z; n = along * m.x + up * m.y + across * m.z; float s = iPeg.w; vec2 r = rope(int(A.y), late, 0, s, B.w); vec2 h = B.xz + C.xy * (s + p.x) + C.zw * (p.z + r.y); n = vec3(C.x * n.x + C.z * n.z, n.y, C.y * n.x + C.w * n.z); return vec3(h.x, B.y + r.x + p.y, h.y); }
void main() { vec3 q = position, n, m; float hand = piece(int(iPeg.x + 0.5), 2).x * piece(int(iPeg.x + 0.5), 2).w - piece(int(iPeg.x + 0.5), 2).y * piece(int(iPeg.x + 0.5), 2).z; if (iKind.x > 0.5) { q.x *= 1.25; q.z *= 1.06; } vec3 w = at(0, q, aN, n), b = w;
#ifndef SHADOW
  b = at(1, q, aN, m); vP = q; vQ = aN; vKind = aKind; vLook = iKind;
#endif
  emit(w, b, n); }`;
const ROPE_V = COMMON_V + /* glsl */`in float iLine; uniform float uPx;
// Middle of the rope and the way it runs, in the frame of its line
vec3 mid(int id, int late, float k, float t, vec4 B, out vec3 way) { float L = B.w, R = ${WHEEL.toFixed(4)}, dy = piece(id, 3).x * L; if (k < 0.5 || (k > 1.5 && k < 2.5)) { bool low = k < 0.5; float s = low ? t * L : (1.0 - t) * L, e = 0.03; int st = low ? 0 : 1; vec2 a = rope(int(piece(id, 0).y), late, st, s, L), p = rope(int(piece(id, 0).y), late, st, s - e, L), q = rope(int(piece(id, 0).y), late, st, s + e, L); way = normalize(vec3(2.0 * e, q - p)) * (low ? 1.0 : -1.0); return vec3(s, a); }
  bool end = k < 1.5; float a = -PI * 0.5 + PI * t; way = end ? vec3(-sin(a), cos(a), 0.0) : vec3(sin(a), -cos(a), 0.0); return end ? vec3(L + R * cos(a), dy + R * sin(a), 0.0) : vec3(-R * cos(a), -R * sin(a), 0.0); }
vec3 at(int id, int late, out vec3 n, out float r) { vec4 B = piece(id, 1), C = piece(id, 2); vec3 way, c = mid(id, late, position.x, position.y, B, way), side = normalize(cross(way, vec3(0.0, 0.0, 1.0))), up = cross(side, way); vec2 h = B.xz + C.xy * c.x + C.zw * c.z; vec3 w = vec3(h.x, B.y + c.y, h.y); float a = position.z * 2.0 * PI, d = distance(w, uCam); r = max(ROPE, d * uPx * 0.55); /* never thinner than a pixel: what is too much of it is left out by the grain, see below */ vec3 m = side * cos(a) + up * sin(a); n = vec3(C.x * m.x + C.z * m.z, m.y, C.y * m.x + C.w * m.z); return w + n * r; }
void main() { int id = int(iLine + 0.5); vec3 n, m; float r, q; vec3 w = at(id, 0, n, r), b = w;
#ifdef SHADOW
  if (r > ROPE * 2.0) w = vec3(piece(id, 1).xyz); /* too thin to throw a shadow one can see */
#else
  b = at(id, 1, m, q); vKind = 3.0; vLook = vec4(piece(id, 3).y, 0.0, 0.0, r); vP = vec3(position.x + position.y, position.z, piece(id, 1).w); vQ = n;
#endif
  emit(w, b, n); }`;
const WHEEL_V = COMMON_V + /* glsl */`in vec3 aN; in float aKind, aOnly; in vec3 iEnd; /* line, which end, how it is held */
void main() { int id = int(iEnd.x + 0.5); vec4 B = piece(id, 1), C = piece(id, 2); float f = iEnd.y > 0.5 ? -1.0 : 1.0; vec3 X = vec3(C.z, 0.0, C.w), Z = vec3(C.x, 0.0, C.y) * f; vec3 o = vec3(B.x, B.y, B.z) + (iEnd.y > 0.5 ? vec3(C.x * B.w, piece(id, 3).x * B.w, C.y * B.w) : vec3(0.0)); vec3 q = position; if (aOnly > 2.5 && dot(q.xz, q.xz) > 0.8) { float r = fract(iEnd.z); q = vec3(q.x * (r + 0.003), q.y, q.z * (r + 0.003) - r - ${HOLD.toFixed(4)}) + aN * 0.0045; } vec3 w = o + X * q.x + vec3(0.0, q.y, 0.0) + Z * q.z, n = X * aN.x + vec3(0.0, aN.y, 0.0) + Z * aN.z; if (aOnly > 0.5 && abs(aOnly - iEnd.z) > 0.5) w = o;
#ifndef SHADOW
  vP = position; vQ = aN; vKind = aKind; vLook = vec4(piece(id, 3).y, 0.0, 0.0, 0.0);
#endif
  emit(w, w, n); }`;
const SPREAD_V = COMMON_V + /* glsl */`in vec3 aN; in float aKind; in vec2 iSpread; /* line, metres along it */
vec3 at(int id, int late, vec3 q, vec3 m, out vec3 n) { vec4 B = piece(id, 1), C = piece(id, 2); int row = int(piece(id, 0).y); vec2 a = rope(row, late, 0, iSpread.y, B.w), b = rope(row, late, 1, iSpread.y, B.w); vec3 up = normalize(vec3(0.0, b - a)), out_ = normalize(cross(vec3(1.0, 0.0, 0.0), up)); vec3 p = vec3(iSpread.y, a) + vec3(1.0, 0.0, 0.0) * q.x + up * q.y + out_ * q.z; n = vec3(1.0, 0.0, 0.0) * m.x + up * m.y + out_ * m.z; n = vec3(C.x * n.x + C.z * n.z, n.y, C.y * n.x + C.w * n.z); vec2 h = B.xz + C.xy * p.x + C.zw * p.z; return vec3(h.x, B.y + p.y, h.y); }
void main() { int id = int(iSpread.x + 0.5); vec3 n, m, w = at(id, 0, position, aN, n), b = w;
#ifndef SHADOW
  b = at(id, 1, position, aN, m); vP = position; vQ = aN; vKind = aKind; vLook = vec4(piece(id, 3).y, 0.0, 0.0, 0.0);
#endif
  emit(w, b, n); }`;
const FRAG = /* glsl */`const float ROPE = ${THICK.toFixed(5)};
in vec3 vP, vQ; flat in vec4 vLook; flat in float vKind;
uniform float uFar;
void main() { { float d = length(fromCam()), a = 1.0 - smoothstep(uFar - 40.0, uFar - 6.0, d); if (vKind > 2.5 && vKind < 3.5) a *= ROPE / vLook.w; if (a < 1.0 && ign(gl_FragCoord.xy, uFrameNo) >= a) discard; }
  vec3 V = normalize(fromCam()), N = normalize(vN); if (dot(N, V) > 0.0 && vKind != 0.0) N = -N; int k = int(vKind + 0.5); vec3 c = vec3(0.5); float rough = 0.7, metal = 0.0, px = length(fwidth(vP));
  if (k == 0) { float t = vLook.y; if (vLook.x < 0.5) { /* beech that has been out in the rain: grey on top, grain along */ float g = vnoise(vec2(vP.x * 900.0 + t * 71.0 + vP.z * 400.0, vP.y * 60.0)), h = vnoise(vec2(vP.x * 2600.0 + vP.z * 1900.0, vP.y * 90.0 + t * 13.0)); c = mix(vec3(0.50, 0.33, 0.18), vec3(0.36, 0.32, 0.27), sat(t * 1.3 + (g - 0.5) * 0.5)); c *= 0.78 + 0.34 * g + 0.16 * (h - 0.5); rough = 0.82; } else { vec3 P[6] = vec3[](vec3(0.035, 0.16, 0.42), vec3(0.42, 0.035, 0.03), vec3(0.06, 0.30, 0.12), vec3(0.62, 0.42, 0.03), vec3(0.62, 0.62, 0.60), vec3(0.45, 0.10, 0.22)); c = mix(P[int(t * 5.99)], vec3(0.5), 0.10); rough = 0.38; } }
  else if (k == 1) { c = vec3(0.56, 0.55, 0.53); rough = 0.34; metal = 1.0; } else if (k == 2) { float g = vnoise(vP.yz * 160.0); c = mix(vec3(0.42, 0.43, 0.43), vec3(0.30, 0.17, 0.09), smoothstep(0.55, 0.8, g)); rough = 0.6; metal = 0.6; }
  else if (k == 3) { /* laid cotton: three strands, turned */ float s = vP.x * vP.z / 0.021 + vP.y * 3.0, w = 1.0 - smoothstep(0.25, 0.7, fwidth(s)), a = sin(s * 2.0 * PI); c = vec3(0.60, 0.57, 0.50) * (0.80 + 0.14 * vnoise(vec2(vP.x * 40.0, vLook.x * 17.0)) + 0.12 * a * w); vec3 T = normalize(dFdx(vWorld) * dFdy(s) - dFdy(vWorld) * dFdx(s) + 1e-9); N = normalize(N + cross(T, N) * cos(s * 2.0 * PI) * 0.45 * w); rough = 0.92; }
  else if (k == 4) { c = vec3(0.055, 0.057, 0.06); rough = 0.5; } else if (k == 5) { float g = vnoise(vP.xz * 1900.0 + vP.y * 1300.0); c = vec3(0.46, 0.41, 0.31) * (0.72 + 0.5 * g); rough = 0.95; }
  writeG(c, N, rough, metal, 0.0, 0.0, 1.0); }`;
export const gearMaterial = (name, vert, u) => gMaterial({ name, side: THREE.DoubleSide, vert, frag: FRAG, uniforms: u });
export const VERTS = { PEG, ROPE: ROPE_V, WHEEL: WHEEL_V, SPREAD: SPREAD_V };
