import { STY, plain, mould, shift, ribbon, arc } from '../../src/world/assets/landmarks/kit.js';
import { rnd } from './kit.js';
import { aim, paint, flat, fan, block } from './signs.js';

// The dead signs of the Alexandria Theatre: the marquee of 1942 over the corner of Geary Boulevard and 18th Avenue, its boards empty and holed, the N of the name fallen; under it the entrance behind bars.
const RED = 0x8f4b2b, DARK = 0x4c2815, YELLOW = 0xc79c58, BOARD = 0xb5b2ac, RAIL = 0xa8a49b, CREAM = 0xc9c0aa, IRON = 0x2b2724, LOW = 48.85, RAD = Math.PI / 180;
plain('alSoot', 'concrete', { weather: [0.1, 0.12, 0.06, 0] });
// The long front is part of a circle; s runs along it in metres from its middle. The two ends run back to the walls in flat curves (corners from the laser scan).
const CX = 5.96, CZ = 24.57, R = 10.8, A0 = 44.2 * RAD, HALF = 5.12, on = (s, r = R) => [CX + r * Math.sin(A0 + s / R), CZ + r * Math.cos(A0 + s / R)];
const SOUTH = [[4.9, 31.35], [5.55, 32.2], [6.41, 33.06], [7.35, 33.88], [8.35, 34.5], [8.95, 34.8]], EAST = [[16.12, 27.72], [15.72, 26.85], [15.04, 25.64], [14.35, 24.85], [13.45, 24.05], [12.55, 23.4]];
const row = (a, b, n, r = R) => Array.from({ length: n + 1 }, (_, i) => on(a + (b - a) * i / n, r));
const set = (T, s, r = R) => { const [x, z] = on(s, r); aim(T, x, 0, z, A0 + s / R); };

export function marquee(T) {
  const { G, D, M, W, near } = T, n = near ? 36 : 10, Q = [...SOUTH, ...row(-HALF, HALF, n), ...EAST], band = (c, prof, o = {}) => { paint(G, c, { rough: 0.62, ...o }); mould(G, Q, prof, { soft: 24 }); };
  band(YELLOW, [[-0.03, LOW], [0.05, 48.88], [0.05, 49.07], [0.01, 49.09]]); band(RED, [[0.01, 49.09], [0.01, 49.44], [-0.06, 49.46]]); band(BOARD, [[-0.06, 49.46], [-0.06, 50.72]], { rough: 0.5 }); band(RAIL, [[-0.06, 50.72], [0.03, 50.735], [0.03, 50.815], [0, 50.83]]); band(RED, [[0, 50.83], [0, 51.14], [-0.25, 51.14], [-0.25, 50.34]]);
  // deck and underside
  const K = [6.4, 25.1], cover = (y, down) => { for (let i = 0; i + 1 < Q.length; i++) { const [a, b] = down ? [Q[i + 1], Q[i]] : [Q[i], Q[i + 1]]; G.tri(K[0], y, K[1], a[0], y, a[1], b[0], y, b[1]); } }; G.use(0x8d8a82, { sty: STY.alSoot, rough: 0.95 }); cover(50.36, false); G.use(0x4b4238, { sty: STY.alSoot, rough: 0.95 }); cover(LOW + 0.012, true);
  // white and orange hourglasses at both ends of the long front, a dark gap beside each
  for (const s of [-1, 1]) { set(T, s * 4.82); paint(G, 0xcdc6b8, { rough: 0.6 }); flat(G, -0.19, 49.46, 0.19, 50.72, -0.02); paint(G, 0xb8723f, { rough: 0.6 }); for (const [y, v] of [[50.72, 50.09], [49.46, 50.09]]) y > v ? G.tri(-0.19, y, -0.014, 0, v, -0.014, 0.19, y, -0.014) : G.tri(-0.19, y, -0.014, 0.19, y, -0.014, 0, v, -0.014); set(T, s * 4.55); paint(G, 0x1c1a18, { rough: 0.8 }); flat(G, -0.07, 49.46, 0.07, 50.72, -0.045); }
  // the crest with the name
  aim(T);
  const L = 4.32, top = s => 51.14 + 0.67 * Math.sqrt(Math.max(0, 1 - Math.max(0, (Math.abs(s) - 3.62) / 0.7) ** 2)), N = near ? 48 : 14, cut = Array.from({ length: N + 1 }, (_, i) => { const t = i / N * 2 - 1; return L * Math.sign(t) * (1 - (1 - Math.abs(t)) ** 1.35); });
  for (let i = 0; i < N; i++) {
    const [a, b] = [cut[i], cut[i + 1]], [ya, yb] = [top(a), top(b)], f = [on(a, R + 0.03), on(b, R + 0.03)], k = [on(a, R - 0.26), on(b, R - 0.26)], q = (p, ...y) => G.quad(p[0][0], y[0], p[0][1], p[1][0], y[1], p[1][1], p[1][0], y[2], p[1][1], p[0][0], y[3], p[0][1]);
    paint(G, DARK, { rough: 0.6 }); q(f, 51.1, 51.1, yb, ya); paint(G, RED, { rough: 0.65 }); q([k[1], k[0]], 50.4, 50.4, ya, yb); G.quad(f[0][0], ya, f[0][1], f[1][0], yb, f[1][1], k[1][0], yb, k[1][1], k[0][0], ya, k[0][1]);
    const e = 0.075, g = [on(a, R + 0.045), on(b, R + 0.045)]; q(g, Math.max(51.1, ya - e), Math.max(51.1, yb - e), yb + 0.012, ya + 0.012);
  }
  for (const [c, s] of [['a', -2.65], ['L', -2.03], ['E', -1.45], ['X', -0.87], ['a', -0.24], ['D', 1.05], ['R', 1.64], ['I', 2.14], ['a', 2.6]]) { set(T, s, R + 0.035); block(T, c, 0, 51.23, 0, 0.67, { face: CREAM, ex: 0 }); }
  if (!near) { for (const s of [-1, 1]) { set(T, s * 3.45, R + 0.035); paint(G, YELLOW, { rough: 0.6 }); flat(G, -0.32, 51.36, 0.32, 51.42, 0.004); flat(G, -0.32, 51.52, 0.32, 51.58, 0.004); } for (const s of [-3.2, -1.6, 0, 1.6, 3.2]) { set(T, s, R - 0.06); paint(G, 0x8d8b89, { rough: 0.6 }); flat(G, -0.02, 49.46, 0.02, 50.72, 0.006); } aim(T); return; }
  // speed lines beside the name, peeled spots where the N hung
  for (const s of [-1, 1]) {
    set(T, s * 3.42, R + 0.035); for (const [r, c] of [[0.5, CREAM], [0.4, YELLOW], [0.3, CREAM]]) { paint(D, c, { rough: 0.6 }); ribbon(D, arc(-s * 0.02, 51.2, r, r, s > 0 ? 0 : 180, 90, 8), 0.045, 0.03, 0.03); }
    paint(D, YELLOW, { rough: 0.6 }); for (const x of [0.04, 0.14]) D.box(-s * x - 0.022, 51.18, 0, -s * x + 0.022, 51.75, 0.035, 'k'); for (const y of [51.46, 51.54]) D.box(Math.min(-s * 0.34, s * 0.2), y, 0, Math.max(-s * 0.34, s * 0.2), y + 0.035, 0.04, 'k');
  }
  set(T, 0.42, R + 0.035); paint(D, 0x6c5a4d, { rough: 0.8 }); fan(D, [[-0.16, 51.3], [0.05, 51.26], [0.17, 51.42], [0.12, 51.63], [-0.1, 51.66]], 0.004); paint(D, 0x2a1512, { rough: 0.8 }); fan(D, [[-0.02, 51.34], [0.09, 51.36], [0.08, 51.5], [-0.05, 51.52]], 0.007);
  // the boards: sheets of metal, rails for the letters, streaks, three holes
  paint(D, 0x77757a, { rough: 0.6 }); for (let i = -6; i <= 6; i++) { set(T, i * 0.69, R - 0.06); D.box(-0.01, 49.46, 0, 0.01, 50.72, 0.012, 'k'); }
  aim(T); for (let i = 1; i < 6; i++) { paint(D, 0x8f8d8c, { rough: 0.5 }); mould(D, row(-4.45, 4.45, 36, R - 0.06), [[0, 49.46 + i * 0.21], [0.016, 49.465 + i * 0.21], [0.016, 49.478 + i * 0.21], [0, 49.483 + i * 0.21]], { soft: 24 }); }
  for (const P of [SOUTH, EAST]) { const B = shift(P, -0.06); paint(D, 0x8f8d8c, { rough: 0.5 }); for (let i = 1; i < 6; i++) mould(D, B, [[0, 49.46 + i * 0.21], [0.014, 49.465 + i * 0.21], [0.014, 49.478 + i * 0.21], [0, 49.483 + i * 0.21]]); paint(D, 0x77757a, { rough: 0.6 }); for (let i = 1; i + 1 < B.length; i++) { const [x, z] = B[i], q = B[i + 1]; aim(T, x, 0, z, Math.atan2(-(q[1] - z), q[0] - x)); D.box(-0.01, 49.46, 0, 0.01, 50.72, 0.014, 'k'); } aim(T); }
  for (let i = 0; i < 44; i++) { const s = -4.4 + 8.8 * rnd(i, 1, 3), y = 49.6 + 1.05 * rnd(i, 2, 3), l = 0.12 + 0.35 * rnd(i, 4, 3), w = 0.012 + 0.03 * rnd(i, 5, 3); set(T, s, R - 0.06); paint(D, i % 3 ? 0xc9c8c6 : 0x94908a, { rough: 0.6 }); D.quad(-w * 0.4, Math.max(49.47, y - l), 0.005, w * 0.4, Math.max(49.47, y - l), 0.005, w, y, 0.005, -w, y, 0.005); }
  paint(D, 0x141210, { rough: 0.9 }); for (const [s, y, k] of [[-3.75, 49.62, 0.12], [-1.55, 49.85, 0.13], [1.3, 49.72, 0.17]]) { set(T, s, R - 0.06); fan(D, Array.from({ length: 7 }, (_, j) => { const a = j / 7 * Math.PI * 2, r = k * (0.6 + 0.4 * rnd(j, Math.round(s * 9) + 60)); return [Math.cos(a) * r, y + Math.sin(a) * r * 1.2]; }), 0.018); }
  for (let i = 0; i < 40; i++) { set(T, -4.9 + 9.8 * rnd(i, 1, 8), R); const top = i % 2, y = top ? 51.12 : 49.42, l = 0.08 + 0.2 * rnd(i, 2, 8), w = 0.02 + 0.06 * rnd(i, 3, 8); paint(D, i % 3 ? 0x7a3f26 : 0xa06a48, { rough: 0.7 }); D.quad(-w * 0.5, y - l, 0.017, w * 0.5, y - l, 0.017, w, y, 0.017, -w, y, 0.017); }
  // the plaster of the underside is gone: joists
  aim(T); paint(D, 0x5d4c3c, { rough: 0.9 }); for (let i = -9; i <= 9; i++) { const [x, z] = on(i * 0.54, R - 0.12), [u, v] = on(i * 0.3, 7.4); D.beam(u, LOW - 0.04, v, x, LOW - 0.04, z, 0.07, 0.1); }
  W.use(0x6e5b4b, 0.8); for (const s of [-4.7, -2.6, 2.6, 4.7]) { const [x, z] = on(s, R - 0.3), [u, v] = on(s * 0.62, 5.75); W.seg(x, 51.14, z, u, 53.1, v, 0.013); }
}

// The entrance under the corner: two rows of boarded doors, the box office between them, bars along both sidewalks.
export function entrance(T) {
  const { G, D, M, W, near } = T, F = 45.93, H = 48.9, soot = (c, seed = 1) => G.use(c, { sty: STY.alSoot, rough: 0.9, seed }), C = [9.3, 28.6], E = [[5.9, 28.6], [5.9, 31.42], [11.8, 32.05], [12.98, 24.95], [9.3, 24.95]];
  soot(0x6e6455); for (let i = 0; i + 1 < E.length; i++) G.tri(C[0], F, C[1], E[i][0], F, E[i][1], E[i + 1][0], F, E[i + 1][1]); G.wall(...E[1], ...E[2], 45, F); G.wall(...E[2], ...E[3], 45, F);
  soot(0x55483b, 2); G.wall(5.9, 31.42, ...E[0], 45, H); G.wall(...E[0], ...C, 45, H); G.wall(...C, ...E[4], 45, H); G.wall(...E[4], 12.6, 24.95, 45, H);
  G.use(0x8a7350, { sty: STY.alBoards, rough: 0.85, seed: 5 }); G.quad(6.1, F, 28.63, 9.1, F, 28.63, 9.1, 48.05, 28.63, 6.1, 48.05, 28.63, 0, 0, 3, 2.12); G.quad(9.33, F, 28.3, 9.33, F, 25.2, 9.33, 48.05, 25.2, 9.33, 48.05, 28.3, 0, 0, 3.1, 2.12);
  const B = [[9.75, 29.15], [9.75, 31.05], [10.95, 31.25], [11.85, 30.25], [11.7, 29.15]]; soot(0x5d4030, 3); for (let i = 0; i < 5; i++) G.wall(...B[i], ...B[(i + 1) % 5], 45, H); G.use(0x9a845c, { sty: STY.alBoards, rough: 0.85, seed: 6 }); for (let i = 1; i < 4; i++) { const [a, b] = [B[i], B[i + 1]], l = Math.hypot(b[0] - a[0], b[1] - a[1]); aim(T, a[0], 0, a[1], Math.atan2(-(b[1] - a[1]), b[0] - a[0])); G.box(0.15, F + 1, 0, l - 0.15, F + 2.05, 0.03, 'k'); }
  // empty showcases on the walls beside the entrance, the bare bulb
  aim(T); for (const [x, z, r] of [[5.3, 31.42, 0], [12.6, 24.35, Math.PI / 2]]) { aim(T, x, 0, z, r); paint(G, 0x6d6759, { rough: 0.5 }); G.box(-0.55, F + 0.55, 0, 0.55, F + 2.2, 0.1, 'k'); paint(G, 0x2f2c28, { rough: 0.4 }); flat(G, -0.47, F + 0.63, 0.47, F + 2.12, 0.104); } aim(T);
  paint(M, 0xffe2b0, { ex: 230, warm: true }); M.box(8.66, 48.42, 29.66, 8.74, 48.52, 29.74); if (!near) return; paint(D, 0x201d1a); D.box(8.69, 48.52, 29.69, 8.71, 48.87, 29.71, 'tb');
  const L = [[5.35, 31.72], [11.7, 32], [12.93, 25.1]]; W.use(IRON, 0.7); for (let k = 0; k < 2; k++) {
    const [a, b] = [L[k], L[k + 1]], l = Math.hypot(b[0] - a[0], b[1] - a[1]), n = Math.round(l / 0.135), p = t => [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t]; for (const y of [46.1, 48.2]) W.seg(a[0], y, a[1], b[0], y, b[1], 0.022);
    for (let i = 0; i <= n; i++) { const [x, z] = p(i / n), big = i % 16 === 0 || i === n; W.seg(x, big ? 45.6 : 46.02, z, x, big ? 48.45 : 48.36, z, big ? 0.032 : 0.011); }
  }
}
