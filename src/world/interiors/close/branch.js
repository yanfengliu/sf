// The perch beside the kitchen window of house 77, as fine meshes: a piece of plum branch on two wooden arms, and a dish of seeds that hangs from its end. No three.js.
// Frame: origin on the face of the wall, level with the top of the branch at the place where the bird sits; +x along the wall to the north (towards the open window), y up, +z out of the wall. Metres.
import { Shape, add, cross, through, unit } from './shape.js';

const { sin, cos, exp, sqrt, abs, min, max, PI, hypot, atan2 } = Math, TAU = 2 * PI, S = (x, a, b) => { const u = max(0, min(1, (x - a) / (b - a))); return u * u * (3 - 2 * u); }, chance = (n, k) => { const v = sin(n * 12.9898 + k * 78.233) * 43758.5453; return v - Math.floor(v); };
export const SORT = { BARK: 0, SAWN: 1, BOARD: 2, SCREW: 3, JUTE: 4, CLAY: 5, SEED: 6, HEAP: 7 };
// OUT: how far the branch lies from the wall, R: its radius where the bird sits (exactly this for 4 cm to both sides), FROM, TO: its ends, ARMS: where the arms stand, HANG: where the dish hangs. PLATE: how thick the boards on the wall are.
export const OUT = 0.22, R = 0.011, FROM = -0.27, TO = 0.15, ARMS = [0.048, -0.205], HANG = -0.2435, PLATE = 0.012;
export const SCREWS = ARMS.flatMap(x => [[x, 0.0145], [x, -0.1005]]);

// ---- the branch. s: along it (x), a: around it, 0 facing the street, a quarter turn further on top
const wild = s => S(abs(s), 0.045, 0.13), axis = s => [s, -R - wild(s) * 0.0035 * sin(s * 23 + 0.6) - wild(s) * 0.0012, OUT + wild(s) * 0.0042 * sin(s * 17 + 2)], turnTo = (a, b) => { let v = (a - b) % TAU; if (v > PI) v -= TAU; if (v < -PI) v += TAU; return v; };
const KNOTS = [[-0.1480, 0.75, 0.0024, 0.0085, 0.55], [0.1020, 2.35, 0.0019, 0.0070, 0.50], [-0.0880, 4.10, 0.0012, 0.0060, 0.45], [-0.2290, 2.60, 0.0014, 0.0060, 0.5]]; // where, which side, how high, how long, how wide
const TWIGS = [[-0.1480, 0.75, 0.0046, 0.0130, -0.45], [0.1020, 2.35, 0.0036, 0.0085, 0.5]]; // cut off long ago: where, which side, radius, length, how far they lean along the branch
// Where the parrots have gnawed: along, around, half as long, half as wide (metres on the bark), how deep.
const GNAWED = [[0.1240, 0.55, 0.0190, 0.0100, 0.0012], [-0.1130, 1.75, 0.0130, 0.0070, 0.0009], [-0.1840, 0.10, 0.0230, 0.0095, 0.0015], [-0.2560, 1.25, 0.0160, 0.0120, 0.0013], [0.0720, 2.90, 0.0100, 0.0060, 0.0008]];
export const gnawed = (s, a) => { let best = 0, deep = 0; for (const [s0, a0, l, w, d] of GNAWED) { const x = (s - s0) / l, y = turnTo(a, a0) * R / w, th = atan2(y, x), r = hypot(x, y) * (1 + 0.13 * sin(th * 5 + s0 * 90) + 0.08 * sin(th * 9 + 1)), m = 1 - S(r, 0.55, 1.15); if (m > best) { best = m; deep = d * (1 - S(r, 0.62, 1.0)); } } return [best, deep]; };
const thick = (s, a) => { let r = R * (1 + wild(s) * (0.055 * sin(-s * 9) + 0.028 * sin(s * 61) + 0.018 * sin(s * 131 + 1) + 0.03 * sin(a * 2 + s * 14) + 0.015 * sin(a * 3 - s * 31))); for (const [s0, a0, h, l, w] of KNOTS) r += h * exp(-(((s - s0) / l) ** 2) - (turnTo(a, a0) / w) ** 2); const e = min(s - FROM, TO - s), b = 0.0006; if (e < b) r -= b * (1 - sqrt(max(0, 1 - (1 - e / b) ** 2))); return r - gnawed(s, a)[1]; };
const around = (s, a, r = thick(s, a)) => { const c = axis(s); return [s, c[1] + sin(a) * r, c[2] + cos(a) * r]; };

// A round bar from p along d with a sawn end.
function peg(s, p, d, r0, len, flare) { const x = unit(cross(d, [0.3, 0.2, 0.9])), y = cross(d, x), R1 = t => r0 * (1 + flare * exp(-t * 6)); s.as(SORT.BARK).grid(s.seg(26, 7), s.seg(14, 4), (q, t) => { const a = q * TAU, e = min(1, (1 - t) * len / 0.0004), r = R1(t) - 0.0004 * (1 - sqrt(1 - (1 - e) ** 2)), o = add(p, d, t * len); return [...add(add(o, x, cos(a) * r), y, sin(a) * r), q, t * len, 1]; });
  s.as(SORT.SAWN, 1).grid(s.seg(26, 7), 3, (q, t) => { const a = q * TAU, r = t * (R1(1) - 0.0004), o = add(p, d, len); return [...add(add(o, x, cos(a) * r), y, sin(a) * r), cos(a) * r, sin(a) * r, 1]; }, { normal: () => d }); }

// ---- an arm: sawn from a board, thick at the wall, with a round notch in which the branch lies
const NOSE = 0.247, W = 0.018, B = 0.0011, up = z => { let y = z > 0.2 ? -0.0112 : 0.004 - 0.0152 * S(z, 0.012, 0.2); const n = 0.0113 ** 2 - (z - OUT) ** 2; if (n > 0) y = min(y, -R - sqrt(n)); if (z > NOSE - 0.005) y -= 0.005 - sqrt(max(0, 0.005 ** 2 - (z - NOSE + 0.005) ** 2)); return y; };
const low = z => { const u = max(0, 1 - (z - 0.012) / 0.20); let y = -0.0375 - 0.0505 * u ** 2.3; if (z > NOSE - 0.009) y += 0.009 - sqrt(max(0, 0.009 ** 2 - (z - NOSE + 0.009) ** 2)); return y; };
function arm(s, x, id) {
  const fine = s.fine > 0.5, Z = []; for (let z = PLATE; z < NOSE; z += abs(z - OUT) < 0.0125 ? (fine ? 0.0006 : 0.003) : z > NOSE - 0.0095 ? (fine ? 0.0005 : 0.0022) : (fine ? 0.004 : 0.02)) Z.push(z); Z.push(NOSE); const L = [...Z.map(z => [z, up(z)]), ...[...Z].reverse().map(z => [z, low(z)])], n = L.length, N = L.map((_, i) => { const a = L[max(0, i - 1)], b = L[min(n - 1, i + 1)], d = [b[0] - a[0], b[1] - a[1]], l = hypot(...d) || 1; return [-d[1] / l, d[0] / l]; }), at = q => Math.round(q * (n - 1)), T = [0, 1, 2, 3, 4, 5].map(i => i / 5), shape = [[-W / 2, -B, -0.9, 0.4], [-W / 2 + B * 0.3, -B * 0.3, -0.7, 0.7], [-W / 2 + B, 0, 0, 1], [W / 2 - B, 0, 0, 1], [W / 2 - B * 0.3, -B * 0.3, 0.7, 0.7], [W / 2, -B, 0.9, 0.4]], ao = z => 0.55 + 0.45 * S(z, PLATE, 0.05);
  s.as(SORT.BOARD, id).grid(L.map((_, i) => i / (n - 1)), T, (q, t) => { const i = at(q), [z, y] = L[i], [nz, ny] = N[i], [dx, off] = shape[Math.round(t * 5)]; return [x + dx, y + ny * off, z + nz * off, dx + y, z, ao(z)]; }, { normal: (q, t) => { const [nz, ny] = N[at(q)], k = shape[Math.round(t * 5)]; return [k[2], ny * k[3], nz * k[3]]; } });
  for (const side of [-1, 1]) s.grid(Z.map((_, i) => i / (Z.length - 1)), 4, (q, t) => { const z = Z[Math.round(q * (Z.length - 1))], a = low(z) + B, b = max(a + 1e-5, up(z) - B), y = a + (b - a) * t; return [x + side * W / 2, y, min(z, NOSE - B), y, z, ao(z)]; }, { normal: () => [side, 0, 0] });
}
// ---- a screw with a slot: two half heads and the groove between them. X, Y: its own axes across, Z: out of the wood
function screw(s, o, X, Y, Z, r) { s.at(o, () => { const h = r * 0.15, dome = q => 0.00025 + 0.00055 * (1 - (q / r) ** 2), n = s.seg(20, 6); for (const k of [-1, 1]) { s.as(SORT.SCREW).grid(n, s.seg(8, 3), (q, t) => { const y = h + (r - h) * sin(t * PI / 2), x = (q * 2 - 1) * sqrt(max(0, r * r - y * y)); return [x, k * y, dome(hypot(x, y)), x, k * y, 1]; }, { normal: (q, t) => { const y = h + (r - h) * sin(t * PI / 2), x = (q * 2 - 1) * sqrt(max(0, r * r - y * y)); return [x * 90, k * y * 90, 1]; } });
    s.as(SORT.SCREW, 1).grid(n, 2, (q, t) => { const x = (q * 2 - 1) * sqrt(r * r - h * h) * 0.995; return [x, k * h, dome(hypot(x, h)) * (1 - t) - 0.0011 * t, x, k * h, 1 - 0.7 * t]; }, { normal: () => [0, -k, 0] }); } s.as(SORT.SCREW, 1).grid(2, 1, (q, t) => [(q * 2 - 1) * r, (t * 2 - 1) * h, -0.0011, q * r, t * h, 0.3], { normal: () => [0, 0, 1] }); s.as(SORT.SCREW).grid(s.seg(40, 10), 1, (q, t) => [cos(q * TAU) * r, sin(q * TAU) * r, 0.00025 - t * 0.0009, q * r, 0, 0.6], { normal: q => [cos(q * TAU), sin(q * TAU), 0] }); }, X, Y, Z); }
// ---- twine of three strands
const TURN = 0.0068; function twine(s, path, r, len, m, more = {}) { s.as(SORT.JUTE).tube(path, (t, a) => r * (0.84 + 0.17 * abs(cos(1.5 * (a - TAU * t * len / TURN)))), { n: 20, m, ...more }); }

export function branchShape(fine = 1) {
  const s = new Shape(fine), far = fine < 0.5, steps = far ? 46 : 340, E = far ? [] : [0.0001, 0.0003, 0.0006, 0.001], len = TO - FROM, T = [...new Set([0, ...E.map(e => e / len), ...Array.from({ length: steps - 1 }, (_, i) => (i + 1) / steps), ...E.map(e => 1 - e / len), 1])].sort((a, b) => a - b);
  s.as(SORT.BARK); { const B0 = s.n, Q = s.seg(72, 12); s.grid(Q, T, (q, t) => { const x = FROM + len * t, a = q * TAU - PI / 2; return [...around(x, a), q, x, 1]; }, { out: -1 }); for (let i = B0; i < s.n; i++) { const x = s.P[i * 3], a = s.U[i * 2] * TAU - PI / 2; s.K[i * 4 + 1] = Math.round(gnawed(x, a)[0] * 255); } }
  for (const [x, k] of [[FROM, -1], [TO, 1]]) { const c = axis(x), rim = a => thick(x, a) - 1e-5; s.as(SORT.SAWN, 0).grid(s.seg(72, 12), 6, (q, t) => { const a = q * TAU - PI / 2, r = rim(a) * t; return [x + k * 0.00005, c[1] + sin(a) * r, c[2] + cos(a) * r, cos(a) * r, sin(a) * r, 1]; }, { normal: () => [k, 0, 0] }); }
  for (const [x, a, r, l, lean] of TWIGS) { const c = axis(x), d = unit([lean, sin(a), cos(a)]); peg(s, add(c, d, R * 0.7), d, r, l, 0.9); }
  ARMS.forEach((x, i) => { arm(s, x, i); s.as(SORT.BOARD, i + 2).box([x - 0.023, -0.112, 0.0002], [x + 0.023, 0.026, PLATE], 0.0022, { n: 4 }); });
  SCREWS.forEach(([x, y], i) => { const a = 0.4 + 1.9 * i, X = [cos(a), sin(a), 0], Y = [-sin(a), cos(a), 0]; screw(s, [x, y, PLATE], X, Y, [0, 0, 1], 0.0037); });
  { // the twine that carries the dish, wound round the branch
    const n = 3.35, r = thick(HANG, 0) + 0.0009, c = axis(HANG); twine(s, t => { const a = TAU * n * t - PI / 2; return [HANG + (t - 0.5) * n * 0.0023, c[1] + sin(a) * r, c[2] + cos(a) * r]; }, 0.00115, TAU * n * r, far ? 40 : 150); }
  return s.done();
}

// ---- the dish, in the frame in which it swings: origin on the axis of the branch above it
export const DISH = { rim: -0.0950, r: 0.0430, deep: 0.0135 };
const heap = r => DISH.rim - 0.0036 - 0.0032 * (r / 0.0352) ** 2; // how high the seeds lie; at its edge the heap meets the wall of the dish
function seed(s, sort, id, o, d, v, L, w, h, n, m) { const u = cross(v, d), wide = t => max(0, sin(PI * min(1, max(0, t)) ** (sort === 2 ? 1 : 0.72))) ** (sort === 2 ? 1 : 0.8); s.as(SORT.SEED, sort, id); s.grid(n, m, (q, t) => { const a = q * TAU, k = wide(t), p = add(add(add(o, d, (t - 0.5) * L), u, cos(a) * w * 0.5 * k), v, sin(a) * h * 0.5 * k); return [...p, q, t, 0.75 + 0.25 * sin(a)]; }, { normal: (q, t) => { const a = q * TAU, e = 0.01, f = -(wide(t + e) - wide(t - e)) / (2 * e) / L, x = cos(a) * 2 / w, y = sin(a) * 2 / h; return unit([0, 1, 2].map(i => u[i] * x + v[i] * y + d[i] * f)); } }); }
export function dishShape(fine = 1) {
  const s = new Shape(fine), far = fine < 0.5, y0 = DISH.rim, knot = [0, -0.0370, 0], r = R + 0.0010;
  s.as(SORT.CLAY).lathe([[0.0004, y0 - 0.0172, 0.5], [0.0210, y0 - 0.0174, 0.5], [0.0228, y0 - 0.0182, 0.6], [0.0248, y0 - 0.0180, 0.8], [0.0262, y0 - 0.0162], [0.0350, y0 - 0.0100], [0.0412, y0 - 0.0040], [0.0430, y0 - 0.0010], [0.0428, y0 + 0.0008], [0.0416, y0 + 0.0011], [0.0404, y0 - 0.0002], [0.0350, y0 - 0.0068, 0.9], [0.0250, y0 - 0.0122, 0.75], [0.0004, y0 - 0.0135, 0.6]], { n: 120, m: 5 });
  for (const k of [-1, 1]) { const p = through([[k * 0.0012, -r + 0.0006, k * 0.0009], [k * 0.0014, -0.0180, k * 0.0012], [k * 0.0009, -0.0290, k * 0.0006], [k * 0.0005, -0.0365, 0]]); twine(s, p, 0.00115, 0.026, 40); }
  s.as(SORT.JUTE).at(knot, () => { for (const [a, b, c] of [[0, 0.0016, 0], [0.0006, -0.0008, 0.0008], [-0.0006, -0.0030, -0.0004]]) s.at([a, b, c], () => s.tube(t => { const q = t * TAU * 1.12; return [cos(q) * 0.0022, 0.0009 * sin(q * 2 + b * 900), sin(q) * 0.0022]; }, (t, w) => 0.00125 * (0.84 + 0.17 * abs(cos(1.5 * (w - TAU * t * 2.2)))), { n: 16, m: 34, up: [0, 1, 0] })); });
  for (let i = 0; i < 3; i++) { const a = PI / 2 + i * TAU / 3, e = [cos(a) * 0.0412, y0 + 0.0014, sin(a) * 0.0412], p = through([[cos(a) * 0.0006, -0.0385, sin(a) * 0.0006], [cos(a) * 0.0128, -0.0560, sin(a) * 0.0128], [cos(a) * 0.0272, -0.0755, sin(a) * 0.0272], e]); twine(s, p, 0.00095, 0.075, 90); twine(s, through([[e[0], e[1] + 0.0004, e[2]], [cos(a) * 0.0441, y0 + 0.0006, sin(a) * 0.0441], [cos(a) * 0.0428, y0 - 0.0040, sin(a) * 0.0428], [cos(a) * 0.0418, y0 - 0.0068, sin(a) * 0.0418]]), 0.00095, 0.012, 20); s.as(SORT.JUTE).at([cos(a) * 0.0432, y0 - 0.0044, sin(a) * 0.0432], () => s.lathe([[0.0002, -0.0017], [0.0012, -0.0013], [0.0017, 0], [0.0012, 0.0013], [0.0002, 0.0017]], { n: 14, m: 3 })); }
  s.as(SORT.HEAP).grid(s.seg(40, 10), s.seg(8, 3), (q, t) => { const a = q * TAU, l = t * 0.0354; return [cos(a) * l, heap(l) - 0.0012, sin(a) * l, cos(a) * l, sin(a) * l, 0.6]; }, { normal: () => [0, 1, 0] });
  const put = (n, k0, sort, L, w, h, a, b, rim) => { for (let i = 0; i < n; i++) { const f = i * 2.39996 + k0, l = rim * sqrt((i + 0.3 + 0.4 * chance(i, k0)) / n), y = heap(l) + h * (0.15 + 0.55 * chance(i, k0 + 1)), g = TAU * chance(i, k0 + 2), tilt = 0.5 * (chance(i, k0 + 3) - 0.5), d = unit([cos(g), tilt - 0.35 * l / 0.037 * cos(g - f), sin(g)]), z = unit([0.5 * (chance(i, k0 + 4) - 0.5) + 0.3 * l / 0.037 * cos(f), 1, 0.5 * (chance(i, k0 + 5) - 0.5) + 0.3 * l / 0.037 * sin(f)]), u = unit(cross(z, d)), v = cross(d, u), k = 0.86 + 0.28 * chance(i, k0 + 6); seed(s, sort, Math.floor(255 * chance(i, k0 + 7)), [cos(f) * l, y, sin(f) * l], d, v, L * k, w * k, h * k, a, b); } };
  if (far) put(24, 1, 0, 0.012, 0.0066, 0.0044, 5, 4, 0.0310); else { put(104, 1, 0, 0.0112, 0.0060, 0.0038, 12, 9, 0.0318); put(44, 20, 1, 0.0068, 0.0040, 0.0034, 9, 7, 0.0325); put(230, 40, 2, 0.0021, 0.0021, 0.0020, 8, 5, 0.0345); }
  return s.done();
}

