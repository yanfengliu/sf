import { STY, plain, ribbon, letters, width, arc } from '../../src/world/assets/landmarks/kit.js';
import { settle, settleLines } from './kit.js';

// Signs of the old picture palaces: glass tubes, channel letters, boards with loose letters.
// A sign is drawn in its own plane, x to the right and y up as one reads it. T holds the writers of a part: G body, D what only the near version has, M the same from afar, W thin members; `aim` turns all of them.
plain('thSheet', 'smooth', { joint: [0, 0, 0, 0], weather: [0.05, 0.05, 0, 0] });
plain('thWarm', 'smooth', { joint: [0, 0, 0, 0], weather: [0.03, 0.03, 0, 1] });
export const GAS = { red: 0xd8452c, rose: 0xe08a6c, aqua: 0x8fcfd2, green: 0x62c07e, white: 0xe6e0cc };
// One piece of a building drawn at rest and set in its place: `build` gets the writers T.
export const workshop = (ctx, near, place, feature = 0.08) => (name, build) => {
  const G = ctx.geo(), g = () => near ? ctx.geo() : G, T = { G, D: g(), M: g(), W: ctx.thin(), near }; aim(T); build(T); ctx.put(name, settle(G, place)); if (!near) return;
  if (T.D.n) ctx.put(`${name}, details`, settle(T.D, place), { feature }); if (T.M.n) ctx.put(`${name}, details, simple`, settle(T.M, place), { until: 10 }); if (T.W.n) ctx.wires(`${name}, frame`, settleLines(T.W, place), { round: true });
};
export const aim = (T, x = 0, y = 0, z = 0, rot = 0) => { for (const X of new Set([T.G, T.D, T.M])) X.at(x, y, z, rot); };
export const paint = (G, c, { rough = 0.45, ex = 0, warm = false } = {}) => G.use(c, { sty: warm ? STY.thWarm : STY.thSheet, rough, ex });
export const flat = (G, x0, y0, x1, y1, z) => G.quad(x0, y0, z, x1, y0, z, x1, y1, z, x0, y1, z);
// Convex field from its corners, anticlockwise as one sees it.
export const fan = (G, P, z) => { for (let i = 1; i + 1 < P.length; i++) G.tri(...P[0], z, ...P[i], z, ...P[i + 1], z); };
// The line at the distance d to the left of a line.
export function beside(P, d, closed = false) {
  const n = P.length, u = (a, b) => { const x = b[0] - a[0], y = b[1] - a[1], l = Math.hypot(x, y) || 1; return [x / l, y / l]; };
  return P.map((p, i) => { const e = closed || i > 0 ? u(P[(i + n - 1) % n], p) : null, f = closed || i < n - 1 ? u(p, P[(i + 1) % n]) : null, g = e ?? f, k = f ?? e, m = Math.max(0.3, 1 + g[0] * k[0] + g[1] * k[1]); return [p[0] - (g[1] + k[1]) / m * d, p[1] + (g[0] + k[0]) / m * d]; });
}
// A lit tube: by day dull glass, from afar a flat line.
export function gas(T, P, z, c, { closed = false, r = 0.011, ex = 205, wide = 2.2 } = {}) {
  if (T.near) { paint(T.D, c, { rough: 0.2, ex }); ribbon(T.D, P, 2 * r, z + 1.6 * r, 1.6 * r, { closed }); }
  if (wide) { paint(T.M, c, { rough: 0.5, ex: Math.round(ex * 0.88) }); ribbon(T.M, P, 2 * r * wide, z, 0, { closed }); }
}
// Channel letters 0.6 wide and 0.73 high as middle lines of their strokes, some closed; `a` is an A with a round head.
const w = 0.212, l = 0.088, h = 0.642, CUT = [[-w, 0.16], [-0.14, l], [0.14, l], [w, 0.16], [w, 0.57], [0.14, h], [-0.14, h], [-w, 0.57]];
const BLOCK = {
  A: [[[[-w, 0], [-w, 0.57], [-0.14, h], [0.14, h], [w, 0.57], [w, 0]]], [[[-0.13, 0.26], [0.13, 0.26]]]],
  B: [[[[-w, l], [0.15, l], [w, 0.15], [w, 0.3], [0.165, 0.365], [w, 0.43], [w, 0.58], [0.15, h], [-w, h]], true], [[[-0.13, 0.365], [0.1, 0.365]]]],
  L: [[[[-w, 0.73], [-w, l], [0.3, l]]]],
  O: [[CUT, true]],
  a: [[[[-w, 0], ...arc(0, 0.43, w, 0.212, 180, 0, 8), [w, 0]]], [[[-0.13, 0.27], [0.13, 0.27]]]],
  D: [[[[-w, l], [0, l], ...arc(0, 0.3, w, 0.212, -90, 0, 4), ...arc(0, 0.43, w, 0.212, 0, 90, 4), [-w, h]], true]],
  E: [[[[0.2, h], ...arc(-0.01, 0.43, 0.2, 0.212, 90, 180, 4), ...arc(-0.01, 0.3, 0.2, 0.212, 180, 270, 4), [0.2, l]]], [[[-0.13, 0.365], [0.12, 0.365]]]],
  I: [[[[0, 0], [0, 0.73]]]],
  R: [[[[-w, 0], [-w, h], [0.02, h], ...arc(0.02, 0.48, 0.18, 0.162, 90, -90, 6), [-w, 0.318]]], [[[0.02, 0.318], [w, 0]]]],
  X: [[[[-w, 0], [w, 0.73]]], [[[-w, 0.73], [w, 0]]]],
};
// The letter c with the middle of its foot at (x, y): a channel of sheet metal, two tubes along every stroke (none without `tube`).
export function block(T, c, x, y, z, k, { face, tube, ex = 60, d = 0.05 } = {}) {
  BLOCK[c].forEach(([L, closed], i) => {
    const P = L.map(([a, b]) => [x + a * k, y + b * k]), g = T.near ? T.G : T.M; paint(g, face, { rough: 0.4, ex, warm: true }); ribbon(g, P, 0.176 * k, z + d + i * 0.003, T.near ? d : 0, { closed });
    if (tube) for (const s of [0.05, -0.05]) gas(T, beside(P, s * k, closed), z + d + 0.02, tube, { closed, r: 0.012 * k, wide: 2, ex: 250 });
  });
}
// Rows of milky plastic with loose black letters: rows [y0, y1], one text a row, seams at these x.
export function board(T, x0, x1, rows, L, z, { h = 0.25, wide = 0.86, seams = [], ex = 118 } = {}) {
  const { G, D, M, near } = T;
  rows.forEach(([a, b], i) => {
    paint(G, 0xdfe2dc, { rough: 0.3, ex }); flat(G, x0, a, x1, b, z); const y = (a + b - h) / 2;
    if (near) { paint(D, 0x8b908c, { rough: 0.4, ex: 40 }); for (const k of [y - 0.02, y + h + 0.02]) flat(D, x0, k - 0.005, x1, k + 0.005, z + 0.006); for (const s of seams) flat(D, s - 0.005, a, s + 0.005, b, z + 0.004); }
    let u = (x0 + x1) / 2 - width(L[i], h) * wide / 2; if (near) { paint(D, 0x17181a, { rough: 0.35 }); letters(D, L[i], u, y, z + 0.016, h, { t: 0.2, d: 0.01, a: 0, wide }); }
    for (const word of L[i].split(' ')) { const l = width(word, h) * wide; paint(M, 0x7c7f7d, { rough: 0.4, ex: 56 }); flat(M, u, y + 0.01, u + l, y + h - 0.01, z + 0.012); u += l + (0.16 + 0.42) * h * wide; }
  });
}
