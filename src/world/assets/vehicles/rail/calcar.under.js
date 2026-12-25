// What the California car runs on: a four-wheeled truck with arch bars, one coil spring to a side, wheel brakes and wooden blocks that press on the rails; the frame under the floor; wire netting between the trucks.
import { spring } from './bogie.js';
import { LOOK } from './look.js';
import { rivets, round3, hose, bend, PI, sin, cos } from './shape.js';
import { q4 } from './milan.shape.js';
import { TRUCK, BASE, WHEEL, RAIL } from './calcar.shape.js';
import { ribbon } from './calcar.open.js';
// Wheel: hidden behind steps and netting for the most part, so tread, flange and web are enough
export function rolling(m, q) { const n = q ? 12 : 14, X = [1, 0, 0], O = [0, 0, 0], r = WHEEL, w = 0.036; m.use(LOOK.tyre ?? LOOK.rim); round3(m, O, X, q ? [[r + 0.022, -0.05], [r, -0.028], [r, w], [r - 0.045, w]] : [[r + 0.021, -0.062], [r + 0.021, -0.046], [r + 0.001, -0.028], [r - 0.003, w], [r - 0.045, w]], n); m.use({ color: '#38302a', kind: 'PLAIN', rough: 0.85 }); round3(m, O, X, q ? [[r - 0.045, w - 0.005], [0, w - 0.02]] : [[r - 0.045, w], [r - 0.070, w - 0.034], [0.080, w - 0.020], [0, w - 0.004]], n); round3(m, O, [-1, 0, 0], [[r + 0.021, 0.062], [0, 0.045]], n); }
// Truck around z = c; k: +1 when its outer end looks to -z
export function truck(m, q, F, c = -TRUCK) {
  const a = c - BASE / 2, b = c + BASE / 2, X = 0.705; m.use(F.cast); for (const z of [a, b]) m.rod([-0.62, WHEEL, z], [0.62, WHEEL, z], 0.038, q ? 4 : 8, { caps: false });
  for (const s of [1, -1]) {
    for (const z of [a, b]) { m.box(0.11, 0.17, 0.15, { at: [s * 0.715, 0.285, z] }); if (!q) { m.box(0.02, 0.10, 0.10, { at: [s * 0.780, 0.275, z] }); rivets(m, [[-0.055, 0.075], [0.055, 0.075], [-0.055, -0.065], [0.055, -0.065]].map(([u, v]) => [[s * 0.77, 0.285 + v, z + u], [s, 0, 0]]), 0.011, 0.009, 5); } }
    m.use(F.beam); ribbon(m, s * X, [[a - 0.14, 0.375], [a + 0.12, 0.385], [c - 0.17, 0.445], [c + 0.17, 0.445], [b - 0.12, 0.385], [b + 0.14, 0.375]], 0.075, 0.016, true); ribbon(m, s * X, [[a - 0.09, 0.195], [a + 0.13, 0.190], [c - 0.15, 0.125], [c + 0.15, 0.125], [b - 0.13, 0.190], [b + 0.09, 0.195]], 0.075, 0.016, true);
    if (!q) ribbon(m, s * (X + 0.002), [[a + 0.07, 0.3877], [c - 0.11, 0.1288]], 0.045, 0.012), ribbon(m, s * (X + 0.002), [[b - 0.07, 0.3877], [c + 0.11, 0.1288]], 0.045, 0.012);
    m.use(F.coil); if (q) m.rod([s * X, 0.14, c], [s * X, 0.43, c], 0.075, 5, { caps: false }); else { m.rod([s * X, 0.135, c], [s * X, 0.155, c], 0.088, 9, { caps: true }); spring(m, s * X, c, 0.155, 0.415, 0.080, 4, 8); m.rod([s * X, 0.415, c], [s * X, 0.438, c], 0.088, 9, { caps: true }); }
    // wooden track brake on its hangers, wheel brake shoes at the outer sides
    m.use(F.pine); m.box(0.070, 0.062, 0.56, { at: [s * RAIL, 0.056, c - 0.06] }); m.use(F.beam); m.box(0.080, 0.028, 0.60, { at: [s * RAIL, 0.100, c - 0.06] }); for (const z of [c - 0.27, c + 0.15]) m.rod([s * RAIL, 0.11, z], [s * (RAIL + 0.02), 0.34, z + 0.03], 0.013, q ? 3 : 5);
    m.use(F.cast); for (const [z, k] of [[a, -1], [b, 1]]) { const P = [-34, -12, 12, 34].map(d => { const t = d * PI / 180, r = WHEEL + 0.030; return [z + k * r * cos(t), WHEEL + r * sin(t)]; }); ribbon(m, s * RAIL, q ? [P[0], P[3]] : P, 0.075, 0.034, true); m.rod([s * RAIL, 0.26, z + k * 0.335], [s * RAIL, 0.52, z + k * 0.350], 0.014, q ? 3 : 5); }
  }
  // bolster, cross beams, brake beams, the grip or its dummy in the middle, rods to the levers
  m.use(F.beam); m.box(1.52, 0.10, 0.24, { at: [0, 0.480, c] }); for (const z of [a - 0.37, b + 0.37]) m.box(1.30, 0.06, 0.05, { at: [0, 0.245, z] }); m.box(0.95, 0.09, 0.09, { at: [0, 0.35, c - 0.32] }); m.box(0.95, 0.09, 0.09, { at: [0, 0.35, c + 0.32] }); if (!q) { m.use(F.cast); m.box(0.09, 0.26, 0.34, { at: [0.03, 0.30, c - 0.18] }); m.use(F.iron); m.rod([0.03, 0.17, c - 0.30], [0.03, 0.17, c - 0.06], 0.026, 6, { caps: true }); for (const x of [-0.24, 0.27]) m.rod([x, 0.40, a - 0.3], [x * 0.9, 0.34, b + 1.2], 0.011, 5); }
}
// Frame: a dark deck under the floor, long beams behind the sills, cross beams, boxes and rods between the trucks
export function frame(m, q, F) {
  const y = 0.600, L = 4.36; m.use(F.under); q4(m, [-1.03, y, 0], [1.03, y, 0], [1.03, y, -L], [-1.03, y, -L], [0, -1, 0]); m.use(F.beam); for (const s of [1, -1]) { m.box(0.09, 0.15, L, { at: [s * 0.955, 0.530, -L / 2] }); m.box(0.10, 0.15, L - 0.2, { at: [s * 0.36, 0.530, -L / 2 + 0.1] }); } for (const z of [-1.46, -0.52, -4.22, ...(q ? [] : [-2.35, -3.56])]) m.box(1.90, 0.12, 0.10, { at: [0, 0.545, z] });
  if (q) return; m.use(F.cast); m.box(0.42, 0.22, 0.60, { at: [-0.55, 0.42, -0.95] }); m.use(F.iron); m.rod([0.62, 0.40, -1.35], [0.62, 0.40, -0.35], 0.105, 10, { caps: true }); for (const x of [0.12, -0.16]) m.rod([x, 0.385, -2.0], [x, 0.385, 0], 0.012, 5, { caps: false }); hose(m, bend([[0.62, 0.44, -1.35], [0.62, 0.46, -1.55], [0.40, 0.50, -1.75], [0.36, 0.52, -2.30]], 0.08, 3), 0.014, 5);
}
// Netting on the right side: iron frame with round lower corners, two sets of slanting wires
export function net(m, q, F) {
  const X = 1.032, z0 = -1.485, z1 = 1.485, y0 = 0.268, y1 = 0.592, r = 0.055, P = [[z0, y1], [z0, y0 + r], ...(q ? [] : [[z0 + r * 0.29, y0 + r * 0.29]]), [z0 + r, y0], [z1 - r, y0], ...(q ? [] : [[z1 - r * 0.29, y0 + r * 0.29]]), [z1, y0 + r], [z1, y1]]; m.use(F.wire); ribbon(m, X, P, 0.022, 0.020); ribbon(m, X, [[z0, 0.552], [z1, 0.552]], 0.010, 0.012);
  const pitch = q ? 0.105 : 0.0525, k = 0.545, h = y1 - y0, w = q ? 0.0065 : 0.0034, run = h / k, d = w * Math.hypot(1, k) / k; for (const s of [1, -1]) for (let i = 0; z0 + i * pitch < z1 + run; i++) { let a = z0 + i * pitch - run, b = a + run, ya = y0, yb = y1; if (a < z0) { ya += (z0 - a) * k; a = z0; } if (b > z1) { yb -= (b - z1) * k; b = z1; } if (b - a < 0.02) continue; const A = s > 0 ? a : -a, B = s > 0 ? b : -b, e = s * d / 2; q4(m, [X + s * 0.0015, ya, A - e], [X + s * 0.0015, ya, A + e], [X + s * 0.0015, yb, B + e], [X + s * 0.0015, yb, B - e], [1, 0, 0]); }
}
export function under(m, q, F) { truck(m, q, F); frame(m, q, F); }
