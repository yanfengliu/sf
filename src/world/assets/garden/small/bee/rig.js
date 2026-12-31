// The skeleton of a bee: from a posture to the place of every bone. Pure numbers, no three.js.
// Lengths are millimetres in the axes of the body: x to its right, y up, z behind it, the middle of the chest at 0. A bone is twelve numbers: its x, y and z axis and where it begins (see ./shape.js for what hangs on it).
import { add, cross, dot, len, mul, norm } from '../../math.js';
import { BONE, BONES, KINDS } from './shape.js';

const { sin, cos, tanh, PI, sqrt, abs, min, max } = Math, TAU = 2 * PI, sat = x => max(0, min(1, x)), mix = (a, b, t) => a + (b - a) * t, mix3 = (a, b, t) => [mix(a[0], b[0], t), mix(a[1], b[1], t), mix(a[2], b[2], t)], DEG = PI / 180;
export const BEAT = 230; // beats of the wings in a second
const Rx = a => { const c = cos(a), s = sin(a); return [1, 0, 0, 0, c, s, 0, -s, c, 0, 0, 0]; }, Ry = a => { const c = cos(a), s = sin(a); return [c, 0, -s, 0, 1, 0, s, 0, c, 0, 0, 0]; }, Rz = a => { const c = cos(a), s = sin(a); return [c, s, 0, -s, c, 0, 0, 0, 1, 0, 0, 0]; }, shift = p => [1, 0, 0, 0, 1, 0, 0, 0, 1, ...p];
// A piece from a to b whose z looks as far as it can towards `away`
const piece = (a, b, away) => { const y = norm([b[0] - a[0], b[1] - a[1], b[2] - a[2]]); let z = add(away, y, -dot(away, y)); if (len(z) < 1e-6) z = add([0.31, 0.52, 0.79], y, -dot([0.31, 0.52, 0.79], y)); z = norm(z); return [...cross(y, z), ...y, ...z, ...a]; };

// ---- One leg. T: where the claws hold, n: which way the ground looks there. The hip gives a little, the last joints lie on the ground, and the two long ones between do what is left: every piece keeps its length.
const HIP = [[0.30, -0.80, -0.52], [0.62, -0.78, -0.02], [0.46, -0.72, 0.52]].map(norm), LEAN = [[0, -0.40], [0, 0.05], [0, 0.55]]; // which way each hip points; how far its knee leans back
export function leg(B, i, T, n, { flat = 18 * DEG, steep = [58, 56, 50][i >> 1] * DEG } = {}) {
  const pair = i >> 1, s = i & 1 ? 1 : -1, L = B.leg[pair], h = B.hip[pair], J0 = [h[0] * s, h[1], h[2]], hip = [HIP[pair][0] * s, HIP[pair][1], HIP[pair][2]], to = norm(add(T, J0, -1)), d0 = norm(add(hip, to, 0.45)), J1 = add(J0, d0, L[0]);
  let miss = 0, goal = T; const most = (L[1] + L[2]) * 0.985, least = max(abs(L[1] - L[2]) * 1.05, (L[1] + L[2]) * 0.42), foot = L[4] + L[5];
  const solve = G => { let o = add(add(G, J1, -1), n, -dot(add(G, J1, -1), n)); o = len(o) < 0.05 ? [s, 0, 0] : norm(o); const df = norm(add(o.map(x => x * cos(flat)), n, -sin(flat))), Q = add(G, df, -foot), K = a => add(add(Q, o, -cos(a) * L[3]), n, sin(a) * L[3]), far = a => len(add(K(a), J1, -1)); let a = steep; const d = far(a); if (d > most || d < least) { let lo = d > most ? -0.25 : steep, hi = d > most ? steep : 2.3; for (let k = 0; k < 22; k++) { const m = (lo + hi) / 2; if (far(m) > (d > most ? most : least)) hi = m; else lo = m; } a = (lo + hi) / 2; } return { o, Q, K2: K(a), d: far(a) }; };
  let r = solve(goal); if (r.d > most + 1e-3 || r.d < least - 1e-3) { let lo = 0, hi = 1; const near = add(J1, add([s * 0.7, 0, 0], n, -1.2), 1.4); for (let k = 0; k < 20; k++) { const m = (lo + hi) / 2, q = solve(mix3(T, near, m)); if (q.d > most + 1e-3 || q.d < least - 1e-3) lo = m; else hi = m; } goal = mix3(T, near, hi); miss = len(add(goal, T, -1)); r = solve(goal); }
  const { o, Q, K2 } = r, d = min(max(len(add(K2, J1, -1)), abs(L[1] - L[2]) + 1e-4), L[1] + L[2] - 1e-6), u = norm(add(K2, J1, -1)), a = (L[1] ** 2 - L[2] ** 2 + d * d) / 2 / d, up = sqrt(max(0, L[1] ** 2 - a * a)); let pole = add(add(n, o, 0.35), [0, 0, 1], LEAN[pair][1]); pole = norm(add(pole, u, -dot(pole, u)));
  const K1 = add(add(J1, u, a), pole, up), out = pair === 2 ? [s, 0.05, 0.12] : [s * 0.35, 0.1, -1]; let side = cross(u, pole); if (dot(side, out) < 0) side = side.map(x => -x);
  const claw = add(Q, norm(add(goal, Q, -1)), L[4]); return { bones: [piece(J0, J1, side), piece(J1, K1, side), piece(K1, K2, side), piece(K2, Q, side), piece(Q, goal, n), piece(claw, goal, n)], joints: [J0, J1, K1, K2, Q, goal], miss };
}

// ---- Wings. beat: number of beats since the wing began to swing, k: how far it swings, 1 as in the air; open: 0 folded over the back, 1 spread. Both ends of a beat turn the wing over, so its tip draws an eight.
const PLANE = 57 * DEG, FRONT = [0, -sin(PLANE), -cos(PLANE)], ABOVE = [0, cos(PLANE), -sin(PLANE)]; // the plane in which it swings, fixed to the body: forwards and down, and what is above it
export function wing(B, w, beat, k, open, more = 0) {
  const s = w & 1 ? 1 : -1, hind = w >> 1, h = B.hinge[hind], H = [h[0] * s, h[1], h[2]], a = TAU * beat, fi = (more * 0.10 + 0.05 * (1 - k)) + (0.96 + 0.10 * abs(more)) * k * -cos(a), th = (0.06 + 0.11 * sin(2 * a + 0.5)) * k + 0.10 * (1 - k), S = tanh(2.6 * sin(a + 0.22)) / tanh(2.6), g = PI / 2 - (PI / 2 - 0.72) * S * k - 0.75 * (1 - k); // fi: along the plane, th: out of it, g: how steep the front edge stands
  const X = [s, 0, 0], ex0 = add(X.map(x => x * cos(fi)), FRONT, sin(fi)), et = add(X.map(x => x * -sin(fi)), FRONT, cos(fi)), ex = norm(add(ex0.map(x => x * cos(th)), ABOVE, sin(th))), up = norm(add(ABOVE, ex, -dot(ABOVE, ex))), tz = norm(add(et, ex, -dot(et, ex))); let ey = norm(add(tz.map(x => x * cos(g)), up, sin(g))), E = ex, F = ey, P = H;
  if (hind) { const c = cos(0.45), q = sin(0.45); E = norm(add(ex.map(x => x * c), ey, -q)); F = norm(add(ey.map(x => x * c), ex, q)); const f = B.hinge[0]; P = add([f[0] * s, f[1], f[2]], ey, -0.82 * B.wing[0] / 9.3); } // the hooks of the hind wing hold on to the edge of the fore wing
  if (open < 1) { const rest = hind ? [[0.20 * s, 0.000, 1], [0.94 * s, -0.17, 0]] : [[0.24 * s, 0.045, 1], [0.96 * s, -0.21, 0]], rx = norm(rest[0]), ry = norm(add(rest[1], rx, -dot(rest[1], rx))), t = open * open * (3 - 2 * open); [E, F] = between([rx, ry], [E, F], t); P = mix3(H, P, t); }
  return [...E, ...F, ...cross(E, F), ...P];
}
// From one pair of axes to another, turning about the one axis that leads there
function between([a, b], [c, d], t) { const A = [...a, ...b, ...cross(a, b)], C = [...c, ...d, ...cross(c, d)], q = quat(C), p = quat(A); let k = p[0] * q[0] + p[1] * q[1] + p[2] * q[2] + p[3] * q[3]; const g = k < 0 ? -1 : 1; k = abs(k); let u = 1 - t, v = t; if (k < 0.9995) { const o = Math.acos(min(1, k)), z = sin(o); u = sin((1 - t) * o) / z; v = sin(t * o) / z; } const m = p.map((x, i) => x * u + g * q[i] * v), l = Math.hypot(...m), [x, y, z, w] = m.map(e => e / l); return [[1 - 2 * (y * y + z * z), 2 * (x * y + z * w), 2 * (x * z - y * w)], [2 * (x * y - z * w), 1 - 2 * (x * x + z * z), 2 * (y * z + x * w)]]; }
export function quat(m) { const [a, b, c, d, e, f, g, h, i] = m, t = a + e + i; let q; if (t > 0) { const s = sqrt(t + 1) * 2; q = [(f - h) / s, (g - c) / s, (b - d) / s, s / 4]; } else if (a > e && a > i) { const s = sqrt(1 + a - e - i) * 2; q = [s / 4, (d + b) / s, (g + c) / s, (f - h) / s]; } else if (e > i) { const s = sqrt(1 + e - a - i) * 2; q = [(d + b) / s, s / 4, (h + f) / s, (g - c) / s]; } else { const s = sqrt(1 + i - a - e) * 2; q = [(g + c) / s, (h + f) / s, s / 4, (b - d) / s]; } return q; }
export const axes = ([x, y, z, w]) => [1 - 2 * (y * y + z * z), 2 * (x * y + z * w), 2 * (x * z - y * w), 2 * (x * y - z * w), 1 - 2 * (x * x + z * z), 2 * (y * z + x * w), 2 * (x * z + y * w), 2 * (y * z - x * w), 1 - 2 * (x * x + y * y)];

// ---- The whole bee. A posture:
//   head: [down, left, roll]; belly: [down, curl of each ring, left], breath: -1..1; feelers: [[lift, spread, elbow], [...]]; jaw: 0..1; tongue: [0 folded away under the head .. 1 pointing down and forward, how much of it is out]
//   legs: six times { at, n } in the axes of the body; wings: { beat, k, open, more }
export const CALM = { head: [0.10, 0, 0], belly: [0.10, 0.045, 0], breath: 0, feelers: [[0, 0, 0], [0, 0, 0]], jaw: 0, tongue: [0, 0], wings: { beat: 0, k: 0, open: 0, more: 0 } };
export function bones(kind, p) {
  const B = KINDS[kind], M = new Array(BONES), put = (i, m) => { M[i] = m; }; put(BONE.THORAX, [1, 0, 0, 0, 1, 0, 0, 0, 1, 0, 0, 0]);
  const H = mul(mul(mul(mul(shift(B.neck), Ry(p.head[1])), Rx(-p.head[0])), Rz(p.head[2])), shift([0, 0, 0])); put(BONE.HEAD, H); const big = kind === 'bumble', C = [0, -0.34, -0.98 * (big ? 1.15 : 1)], hd = B.head, q = big ? 1.12 : 1;
  for (const s of [0, 1]) {
    const e = s ? 1 : -1, [lift, spread, bend] = p.feelers[s], a0 = [e * 0.36 * q, C[1] + 0.02, C[2] - hd[2] * 0.95], d1 = norm([e * (0.62 + spread), 0.52 + lift, -0.58]), a1 = add(a0, d1, B.scape), F = B.flag / 11; let d = norm([e * (0.30 + spread * 0.7), -0.50 + lift * 0.9 + bend, -0.80]); const o = [e, 0.2, 0.3], first = piece(a0, a1, o); put(BONE.SCAPE + s, mul(H, first));
    let a = a1; [[BONE.FLAG1, 4], [BONE.FLAG2, 3], [BONE.FLAG3, 4]].forEach(([b, n], k) => { const z = add(a, d, n * F); put(b + s, mul(H, piece(a, z, o))); a = z; d = norm(add(d, [e * 0.02, -0.16, 0.03 * k])); });
    const open = p.jaw * 0.5, j0 = [e * 0.58 * q, C[1] - hd[1] * 0.80, C[2] - 0.18]; put(BONE.JAW + s, mul(H, piece(j0, add(j0, norm([-e * (0.42 - open), -0.86, -0.22])), [e, 0, -0.3])));
  }
  // The sheath of the tongue lies folded back under the head and swings down and forward; the tongue comes out of it.
  { const t = sat(p.tongue[0]), a = mix(0.10, 2.15, t * t * (3 - 2 * t)), b0 = [0, C[1] - hd[1] * 0.93, C[2] + 0.12], d = [0, -sin(a), cos(a)], b1 = add(b0, d, B.tongue[0]), out = sat(p.tongue[1]), c0 = add(b1, d, -B.tongue[1] * (1 - out) * 0.97 - 0.05); put(BONE.SHEATH, mul(H, piece(b0, b1, [0, -d[2], d[1]]))); put(BONE.TONGUE, mul(H, piece(c0, add(c0, d), [0, -d[2], d[1]]))); }
  let R = mul(shift(B.waist), mul(Ry(p.belly[2]), Rx(p.belly[0]))); for (let k = 0; k < 6; k++) { put(BONE.RING + k, R); const step = B.cut[k + 1] - B.cut[k]; R = mul(R, mul(shift([0, 0, step * (1 + (k < 5 ? 0.022 * p.breath : 0))]), mul(Ry(p.belly[2] * 0.3), Rx(p.belly[1])))); }
  let miss = 0; for (let i = 0; i < 6; i++) { const l = leg(B, i, p.legs[i].at, p.legs[i].n, p.legs[i].how); l.bones.forEach((m, k) => put(BONE.LEG + i * 6 + k, m)); miss = max(miss, l.miss); }
  const w = p.wings; for (let i = 0; i < 4; i++) put(BONE.WING + i, wing(B, i, w.beat, w.k, w.open, w.more)); M.miss = miss; return M;
}
// Where the feet of a leg hang in the air: tucked in flight, stretched out for landing (body's axes, millimetres of a honeybee)
export const HANG = { fly: [[0.95, -2.35, -2.35], [2.05, -3.55, 0.75], [1.95, -4.05, 6.1]], land: [[2.3, -4.35, -4.3], [4.0, -4.6, -0.9], [3.3, -5.0, 4.2]], stand: [[2.55, 0, -3.7], [4.25, 0, 0.2], [3.65, 0, 5.0]] };
export const HIGH = { honey: 2.75, bumble: 3.7 }, SIZE = { honey: 1, bumble: 1.28 }; // how high the middle of the chest is over the ground; how much wider everything is
