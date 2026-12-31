// The things of Pioneer Park, each a few hundred triangles of real parts: bench, bin, lamp post, notice board, coin telescope, cup and hose. A thing stands in a frame of its own: x to its right, y up, z the way it faces; stand() sets that frame.
import { STY, plain } from '../landmarks/styles.js';
import { shade } from '../landmarks/mesh.js';
plain('hill-lamp', 'concrete', { always: true, weather: [0, 0, 0, 0] });
const { cos, sin, PI } = Math, RAD = PI / 180, GREEN = 0x2f3d34, WOOD = [0x8a755c, 0x7c6850, 0x94806a, 0x86705a], steel = (G, col = GREEN, rough = 0.5) => G.use(col, { sty: STY.smooth, rough }), side = (x, z, h) => [x - h, z, x + h, z];
export const stand = (G, [x, y, z], heading) => G.at(x, y, z, PI - heading * RAD);

// Wooden slats on three frames of cast iron with arm rests, 1.83 m long, seat 44 cm high.
export function bench(G, seed = 0) {
  const L = 0.915;
  for (const x of [-0.74, 0, 0.74]) { steel(G); G.beam(x, -0.02, 0.41, x, 0.40, 0.385, 0.045, 0.032, 0, 0, 1); G.beam(x, -0.02, -0.13, x, 0.40, 0.005, 0.045, 0.034, 0, 0, 1); G.beam(x, 0.40, 0.0, x, 0.88, -0.135, 0.045, 0.028, 0, 0, 1, true); G.beam(x, 0.392, -0.02, x, 0.412, 0.45, 0.045, 0.03, 0, 1, 0, true); for (const z of [0.41, -0.13]) G.box(x - 0.04, -0.01, z - 0.05, x + 0.04, 0.012, z + 0.05, 'b'); if (x) { G.beam(x, 0.42, 0.42, x, 0.63, 0.405, 0.04, 0.026, 0, 0, 1); G.beam(x, 0.625, -0.07, x, 0.645, 0.45, 0.05, 0.022, 0, 1, 0, true); } }
  const slat = (y, z, w, t, uy, uz, k) => { G.use(shade(WOOD[(k + seed) % 4], 0.92 + 0.05 * ((k * 7 + seed) % 4)), { sty: STY.wood ?? STY.smooth, rough: 0.82, seed: seed + k }); G.beam(-L, y, z, L, y, z, t, w, 0, uy, uz, true); };
  for (let k = 0; k < 6; k++) slat(0.430 + 0.003 * k, 0.035 + 0.079 * k, 0.068, 0.034, 0.04, 1, k); for (let k = 0; k < 4; k++) slat(0.545 + 0.096 * k, -0.018 - 0.027 * k, 0.078, 0.028, 1, -0.28, k + 6);
}
// A bin of upright steel slats round a drum, a ring as a lid.
export function bin(G) {
  G.use(0x191c1a, { sty: STY.smooth, rough: 0.7 }); G.lathe(0, 0, [[0.235, 0.05], [0.245, 0.84]], 16); G.use(0x0c0d0c, { sty: STY.dark, rough: 0.9, ao: 0.3 }); G.lathe(0, 0, [[0.19, 0.80], [0, 0.80]], 14); steel(G);
  for (const [y, r] of [[0.10, 0.276], [0.46, 0.276], [0.80, 0.284]]) G.lathe(0, 0, [[r - 0.012, y - 0.018], [r, y - 0.018], [r, y + 0.018], [r - 0.012, y + 0.018]], 22);
  for (let i = 0; i < 24; i++) { const a = i / 24 * 2 * PI, c = cos(a), s = sin(a); G.beam(c * 0.284, 0.03, s * 0.284, c * 0.284, 0.76, s * 0.284, 0.042, 0.008, c, 0, s); G.beam(c * 0.284, 0.76, s * 0.284, c * 0.318, 0.865, s * 0.318, 0.042, 0.008, c, 0, s); }
  G.lathe(0, 0, [[0.318, 0.855], [0.332, 0.868], [0.326, 0.892], [0.27, 0.93], [0.20, 0.938], [0.186, 0.925], [0.19, 0.80]], 24, { smooth: true }); G.lathe(0, 0, [[0.21, -0.02], [0.21, 0.05], [0.0, 0.05]], 14);
}
// A cast post with a globe, the kind that stands on paths in the city's older parks, 3.75 m high. near: with all its rings.
export const GLOBE = 3.36;
export function lamp(G, near) {
  steel(G, 0x29332d, 0.45); if (!near) { G.lathe(0, 0, [[0.13, 0], [0.06, 0.5], [0.055, 3.1]], 5); } else { G.lathe(0, 0, [[0.19, -0.3], [0.19, 0.06], [0.165, 0.09], [0.15, 0.13], [0.14, 0.40], [0.155, 0.43], [0.15, 0.47], [0.10, 0.53], [0.085, 0.60], [0.076, 0.66]], 12); G.lathe(0, 0, [[0.070, 0.64], [0.052, 2.86]], 12); G.lathe(0, 0, [[0.052, 2.84], [0.082, 2.88], [0.082, 2.92], [0.056, 2.97], [0.062, 3.04], [0.115, 3.12], [0.12, 3.15], [0.0, 3.15]], 16, { smooth: true }); for (let i = 0; i < 8; i++) { const a = i / 4 * PI; G.beam(cos(a) * 0.148, 0.14, sin(a) * 0.148, cos(a) * 0.142, 0.39, sin(a) * 0.142, 0.03, 0.02, cos(a), 0, sin(a)); } G.beam(-0.28, 2.70, 0, 0.28, 2.70, 0, 0.022, 0.022, 0, 1, 0, true); }
  G.use(0xfff1d6, { sty: STY['hill-lamp'], rough: 0.35, ex: 176 }); G.lathe(0, 0, [[0.095, 3.15], [0.165, 3.24], [0.188, 3.36], [0.172, 3.47], [0.12, 3.57], [0.075, 3.61]], near ? 20 : 6, { smooth: true }); steel(G, 0x29332d, 0.45); G.lathe(0, 0, near ? [[0.10, 3.585], [0.105, 3.61], [0.05, 3.67], [0.022, 3.69], [0.03, 3.72], [0.012, 3.755], [0, 3.775]] : [[0.1, 3.59], [0, 3.75]], near ? 14 : 5, { smooth: true });
}
// Notice board of the park: two posts, a small roof, behind glass a map of the hill and lines that stand for writing.
export function board(G) {
  steel(G, 0x33413a, 0.6); for (const x of [-0.62, 0.62]) { G.box(x - 0.045, -0.3, -0.045, x + 0.045, 2.02, 0.045, 'b'); G.lathe(x, 0, [[0.05, 2.02], [0.055, 2.05], [0, 2.10]], 8); } G.box(-0.575, 0.93, -0.03, 0.575, 1.88, 0.02, ''); G.beam(-0.70, 1.93, 0.02, 0.70, 1.93, 0.02, 0.19, 0.025, 0, 1, 0.3, true);
  const flat = (x0, y0, x1, y1, z, col) => { G.use(col, { sty: STY.smooth, rough: 0.35 }); G.quad(x0, y0, z, x1, y0, z, x1, y1, z, x0, y1, z); }; for (const z of [1, -1]) { G.at(G.ox, G.oy, G.oz, Math.atan2(G.s, G.c) + (z < 0 ? PI : 0)); const d = z > 0 ? 0.024 : 0.034; flat(-0.53, 0.975, 0.53, 1.835, d, 0xcfc9b6); flat(-0.53, 1.72, 0.53, 1.835, d + 0.003, 0x4a3524); flat(-0.44, 1.76, 0.10, 1.80, d + 0.005, 0xd8d2c0);
    flat(-0.49, 1.02, 0.06, 1.68, d + 0.003, 0xa9b48a); const o = [[-0.30, 1.30, 0.13, 0.10, 0x7f9a62], [-0.13, 1.50, 0.12, 0.08, 0x8fa570], [-0.22, 1.42, 0.05, 0.05, 0xe2dccb]]; for (const [x, y, a, b, c] of o) { G.use(c, { sty: STY.smooth, rough: 0.35 }); const v = G.v(x, y, d + 0.006, 0, 0, 1, 0, 0); for (let i = 0; i <= 12; i++) { const t = i / 6 * PI; G.v(x + cos(t) * a, y + sin(t) * b, d + 0.006, 0, 0, 1, 0, 0); if (i) G.t(v, v + i, v + i + 1); } }
    for (const [x0, y0, x1, y1] of [[-0.47, 1.10, -0.10, 1.24], [-0.10, 1.24, 0.03, 1.60], [-0.40, 1.60, -0.10, 1.24]]) { G.use(0xe6e0cf, { sty: STY.smooth, rough: 0.35 }); G.beam(x0, y0, d + 0.007, x1, y1, d + 0.007, 0.004, 0.016, 0, 0, 1); }
    for (let i = 0; i < 13; i++) flat(0.12, 1.64 - i * 0.045, 0.12 + 0.36 * (0.62 + 0.38 * Math.abs(sin(i * 2.7))) * (i % 5 === 4 ? 0.5 : 1), 1.652 - i * 0.045, d + 0.004, 0x5d564b); }
}
// Coin telescope: a post, a yoke, a drum with two eyes to the bay and two to the visitor, a slot for coins.
export function scope(G, tilt = -4) {
  steel(G, 0x7d868a, 0.42); G.lathe(0, 0, [[0.17, -0.02], [0.17, 0.02], [0.075, 0.05], [0.055, 0.10], [0.050, 1.02], [0.085, 1.05], [0.085, 1.10], [0, 1.10]], 16); for (const x of [-0.16, 0.16]) G.beam(x * 0.35, 1.07, 0, x, 1.17, 0, 0.05, 0.03, 0, 1, 0); for (const x of [-0.165, 0.165]) G.beam(x, 1.15, 0, x, 1.34, 0, 0.045, 0.022, 1, 0, 0, true);
  const t = tilt * RAD, c = cos(t), s = sin(t), p = (x, y, z) => [x, 1.34 + y * c + z * s, z * c - y * s], tube = (x, y, z0, z1, r0, r1, cap) => G.tube(...p(x, y, z0), ...p(x, y, z1), r0, r1, 14, cap); steel(G, 0x8b9498, 0.38); tube(0, 0, -0.15, 0.17, 0.142, 0.142, false); tube(0, 0, 0.17, 0.205, 0.142, 0.10, true); tube(0, 0, -0.15, -0.19, 0.142, 0.10, true); steel(G, 0x202427, 0.3); for (const x of [-0.052, 0.052]) { tube(x, 0.01, 0.19, 0.235, 0.040, 0.043, true); tube(x, 0.02, -0.18, -0.225, 0.024, 0.026, true); } steel(G, 0xb9b3a0, 0.3); G.box(-0.03, 1.20, -0.155, 0.03, 1.27, -0.135, 'k');
}
export function cup(G) { G.use(0xe9e4da, { sty: STY.smooth, rough: 0.7 }); G.lathe(0, 0, [[0.027, 0], [0.038, 0.098]], 14); G.use(0x7a5236, { sty: STY.smooth, rough: 0.85 }); G.lathe(0, 0, [[0.0315, 0.028], [0.0375, 0.075]], 14); G.use(0x2a2724, { sty: STY.smooth, rough: 0.4 }); G.lathe(0, 0, [[0.041, 0.095], [0.041, 0.106], [0.034, 0.112], [0, 0.112]], 14); }
