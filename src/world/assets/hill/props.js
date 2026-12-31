// The things of Pioneer Park, each a few hundred triangles of real parts: bench, bin, lamp post, notice board, coin telescope, sign, cup, pipe rails. A thing stands in a frame of its own: x to its right, y up, z the way it faces; stand() sets that frame.
import { STY, plain } from '../landmarks/styles.js';
import { shade } from '../landmarks/mesh.js';
import { ribbon } from '../landmarks/kit.js';
import { world } from './plan.js';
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
export function board(G) { // its colours are dark ones: at sunrise the panel looks straight into the sun and anything pale on it burns out
  steel(G, 0x33413a, 0.6); for (const x of [-0.62, 0.62]) { G.box(x - 0.045, -0.3, -0.045, x + 0.045, 2.02, 0.045, 'b'); G.lathe(x, 0, [[0.05, 2.02], [0.055, 2.05], [0, 2.10]], 8); } G.box(-0.575, 0.93, -0.03, 0.575, 1.88, 0.02, ''); G.beam(-0.70, 1.93, 0.02, 0.70, 1.93, 0.02, 0.19, 0.025, 0, 1, 0.3, true);
  const flat = (x0, y0, x1, y1, z, col) => { G.use(col, { sty: STY.smooth, rough: 0.35 }); G.quad(x0, y0, z, x1, y0, z, x1, y1, z, x0, y1, z); }; for (const z of [1, -1]) { G.at(G.ox, G.oy, G.oz, Math.atan2(G.s, G.c) + (z < 0 ? PI : 0)); const d = z > 0 ? 0.024 : 0.034; flat(-0.53, 0.975, 0.53, 1.835, d, 0x857d67); flat(-0.53, 1.70, 0.53, 1.835, d + 0.003, 0x1f1a13); flat(-0.46, 1.745, -0.06, 1.79, d + 0.005, 0x9a917a);
    flat(-0.49, 1.02, 0.06, 1.66, d + 0.003, 0x4d5f38); const o = [[-0.30, 1.28, 0.15, 0.13, 0x24361e], [-0.11, 1.50, 0.14, 0.10, 0x2c4224], [-0.22, 1.42, 0.055, 0.055, 0xa79d86]]; for (const [x, y, a, b, c] of o) { G.use(c, { sty: STY.smooth, rough: 0.35 }); const v = G.v(x, y, d + 0.006, 0, 0, 1, 0, 0); for (let i = 0; i <= 12; i++) { const t = i / 6 * PI; G.v(x + cos(t) * a, y + sin(t) * b, d + 0.006, 0, 0, 1, 0, 0); if (i) G.t(v, v + i, v + i + 1); } }
    for (const [x0, y0, x1, y1] of [[-0.47, 1.10, -0.10, 1.24], [-0.10, 1.24, 0.03, 1.60], [-0.40, 1.60, -0.10, 1.24]]) { G.use(0xa1967c, { sty: STY.smooth, rough: 0.35 }); G.beam(x0, y0, d + 0.007, x1, y1, d + 0.007, 0.004, 0.026, 0, 0, 1); }
    for (let i = 0; i < 13; i++) flat(0.12, 1.635 - i * 0.045, 0.12 + 0.36 * (0.62 + 0.38 * Math.abs(sin(i * 2.7))) * (i % 5 === 4 ? 0.5 : 1), 1.654 - i * 0.045, d + 0.004, 0x2b2620); }
}
// A body with a flat face at both ends: half of its outline from the top over the right side to the bottom, carried along z through cuts [z, size]. set(x, y, z) -> place, for a body that is tilted.
function shell(G, half, cuts, set) {
  const O = [...half, ...half.slice(1, -1).reverse().map(([x, y]) => [-x, y])], n = O.length, b = G.n, put = (x, y, z, nx, ny, nz) => { const l = Math.hypot(nx, ny, nz) || 1; return G.v(...set(x, y, z), ...set(nx / l, ny / l, nz / l, true), 0, 0); };
  cuts.forEach(([z, s], j) => { const [z0, s0] = cuts[Math.max(0, j - 1)], [z1, s1] = cuts[Math.min(cuts.length - 1, j + 1)]; for (let i = 0; i < n; i++) { const [x, y] = O[i], p = O[(i + n - 1) % n], q = O[(i + 1) % n], tx = q[0] - p[0], ty = q[1] - p[1], l = Math.hypot(tx, ty) || 1; put(x * s, y * s, z, -ty / l, tx / l, -(s1 - s0) / (z1 - z0) * 0.2); } });
  for (let j = 0; j + 1 < cuts.length; j++) for (let i = 0; i < n; i++) { const k = (i + 1) % n, A = b + j * n + i, B = b + j * n + k; G.t(A, B + n, B); G.t(A, A + n, B + n); }
  for (const e of [-1, 1]) { const [z, s] = e < 0 ? cuts[0] : cuts.at(-1), v = G.n; for (const [x, y] of O) put(x * s, y * s, z, 0, 0, e); for (let i = 1; i + 1 < n; i++) e < 0 ? G.t(v, v + i, v + i + 1) : G.t(v, v + i + 1, v + i); }
}
// Coin telescope: a black post on the wall, a fork, in it a head like a shield with two eyes for the visitor, two lenses to the bay, a slot for coins and a yellow plate.
const SHIELD = [[0, 0.215], [0.07, 0.213], [0.125, 0.2], [0.165, 0.168], [0.186, 0.115], [0.19, 0.05], [0.178, -0.025], [0.15, -0.1], [0.11, -0.17], [0.065, -0.232], [0.025, -0.27], [0, -0.282]];
export function scope(G, tilt = -4) {
  const Y = 1.03, t = tilt * RAD, c = cos(t), s = sin(t), set = (x, y, z, turnOnly) => [x, (turnOnly ? 0 : Y) + y * c + z * s, z * c - y * s], tube = (x, y, z0, z1, r0, r1, cap) => G.tube(...set(x, y, z0), ...set(x, y, z1), r0, r1, 12, cap), flat = (x0, y0, x1, y1, z) => G.quad(...set(x1, y0, z), ...set(x0, y0, z), ...set(x0, y1, z), ...set(x1, y1, z));
  steel(G, 0x1d1f20, 0.4); G.lathe(0, 0, [[0.11, 0], [0.11, 0.016], [0.052, 0.03], [0.042, 0.07], [0.040, 0.58], [0.058, 0.6], [0.058, 0.67], [0, 0.69]], 14); const F = SHIELD.slice(5).map(([x, y]) => [x * 1.12 + 0.004, y * 1.14]), U = [...F, ...F.slice(0, -1).reverse().map(([x, y]) => [-x, y])]; for (let i = 0; i + 1 < U.length; i++) G.beam(...set(...U[i], 0.0), ...set(...U[i + 1], 0.0), 0.02, 0.095, 0, s, c, true);
  for (const e of [-1, 1]) G.tube(e * 0.2, Y + 0.05, 0, e * 0.255, Y + 0.05, 0, 0.026, 0.022, 9, true); G.use(0xcac8c0, { sty: STY.smooth, rough: 0.55 }); G.lathe(0, 0, [[0.06, 0.555], [0.066, 0.56], [0.066, 0.578], [0.06, 0.583]], 12);
  steel(G, 0xa9adae, 0.36); shell(G, SHIELD, [[-0.125, 0.87], [-0.117, 0.93], [-0.095, 0.965], [-0.02, 1], [0.07, 0.97], [0.125, 0.86], [0.15, 0.7]], set); for (const x of [-0.07, 0.07]) tube(x, 0.05, 0.12, 0.185, 0.05, 0.047, false); steel(G, 0x0f1416, 0.12); for (const x of [-0.07, 0.07]) tube(x, 0.05, 0.13, 0.178, 0.046, 0.044, true);
  steel(G, 0x26292a, 0.5); shell(G, [[0, 0.048], [0.06, 0.05], [0.095, 0.035], [0.1, 0], [0.09, -0.028], [0.05, -0.036], [0, -0.03]].map(([x, y]) => [x, y + 0.095]), [[-0.136, 0.98], [-0.120, 1]], set); steel(G, 0x101112, 0.6); for (const x of [-0.048, 0.048]) { tube(x, 0.095, -0.13, -0.17, 0.03, 0.033, false); G.tube(...set(x, 0.095, -0.135), ...set(x, 0.095, -0.171), 0.033, 0.031, 12, true); }
  steel(G, 0xd9b23a, 0.5); flat(-0.046, -0.078, 0.046, 0.004, -0.1275); steel(G, 0x2a2516, 0.6); for (let i = 0; i < 4; i++) flat(-0.036 + 0.004 * (i % 2), -0.066 + i * 0.018, 0.034 - 0.012 * (i % 3), -0.057 + i * 0.018, -0.1285); steel(G, 0xe4e2dc, 0.5); flat(-0.03, -0.165, 0.03, -0.128, -0.1275); steel(G, 0x17191a, 0.4); flat(0.075, -0.05, 0.092, -0.012, -0.1275);
}
// Sign for the bay of the disabled: a square post of galvanised steel, a blue plate with the wheelchair, a white one below it.
export function bay(G) {
  steel(G, 0x9aa0a2, 0.5); G.box(-0.025, -0.3, -0.025, 0.025, 3.9, 0.025, 'b'); const plate = (y0, y1, col) => { steel(G, 0x9a9d9c, 0.45); G.box(-0.1525, y0, 0.026, 0.1525, y1, 0.029, 'f'); steel(G, col, 0.4); G.quad(-0.1525, y0, 0.0292, 0.1525, y0, 0.0292, 0.1525, y1, 0.0292, -0.1525, y1, 0.0292); }, line = (P, w) => ribbon(G, P, w, 0.0312, 0);
  plate(3.42, 3.88, 0x1e4f9c); steel(G, 0xe9ecec, 0.4); line([[-0.142, 3.431], [0.142, 3.431], [0.142, 3.869], [-0.142, 3.869], [-0.142, 3.431]], 0.007); line([[-0.022, 3.765], [-0.014, 3.662], [0.052, 3.662], [0.08, 3.572], [0.104, 3.582]], 0.022); line([[-0.018, 3.714], [0.044, 3.714]], 0.018); line(Array.from({ length: 13 }, (_, i) => { const a = (125 + i * 18) * RAD; return [0.002 + cos(a) * 0.074, 3.615 + sin(a) * 0.074]; }), 0.017);
  const v = G.v(-0.024, 3.8, 0.0312, 0, 0, 1, 0, 0); for (let i = 0; i <= 10; i++) { const a = i / 5 * PI; G.v(-0.024 + cos(a) * 0.023, 3.8 + sin(a) * 0.023, 0.0312, 0, 0, 1, 0, 0); if (i) G.t(v, v + i, v + i + 1); } plate(3.22, 3.40, 0xe6e8e6); steel(G, 0x2a56a0, 0.4); for (let i = 0; i < 4; i++) line([[-0.115 + 0.012 * (i % 2), 3.365 - i * 0.036], [0.115 - 0.02 * (i % 3), 3.365 - i * 0.036]], 0.013);
}
export function cup(G) { G.use(0xe9e4da, { sty: STY.smooth, rough: 0.7 }); G.lathe(0, 0, [[0.027, 0], [0.038, 0.098]], 14); G.use(0x7a5236, { sty: STY.smooth, rough: 0.85 }); G.lathe(0, 0, [[0.0315, 0.028], [0.0375, 0.075]], 14); G.use(0x2a2724, { sty: STY.smooth, rough: 0.4 }); G.lathe(0, 0, [[0.041, 0.095], [0.041, 0.106], [0.034, 0.112], [0, 0.112]], 14); }
// Two bars on posts beside a narrow flight of steps (plan.js: foot, head, y), `off` metres beside its middle.
export function pipes(G, f, off) {
  const [a, b] = f.foot, [c, d] = f.head, L = Math.hypot(c - a, d - b), nx = -(d - b) / L, ny = (c - a) / L, n = Math.max(2, Math.round(L / 2.1)), at = (t, h) => { const [x, z] = world(a + (c - a) * t + nx * off, b + (d - b) * t + ny * off); return [x, f.y[0] + (f.y[1] - f.y[0]) * t + h, z]; }; G.at(0, 0, 0, 0); G.use(0x6f7476, { sty: STY.smooth, rough: 0.45 });
  for (const h of [0.9, 0.5]) G.tube(...at(-0.01, h), ...at(1.01, h), 0.021, 0.021, 8, true); for (let i = 0; i <= n; i++) { const t = 0.01 + 0.98 * i / n; G.tube(...at(t, -0.1), ...at(t, 0.9), 0.021, 0.021, 8); }
}
