import { STY, plain } from '../../src/world/assets/landmarks/styles.js';
import { letters, width } from '../../src/world/assets/landmarks/kit.js';
import { bench, drift, hedge, layers, pieces, railing } from './garden.js';
import { stand } from './japan.js';
import { DITCH, GREENS, WALK } from './sport.plan.js';

// The three greens of the San Francisco Lawn Bowling Club: red-brown boards round the turf, the long green bench on the path between the two western greens, railings, roses, and the clubhouse of 1915 on the south side of the eastern green.
// Turf, sand and paths: sport.ground.js. Photographs of 2007 and 2014, laser scan of 2023 (notes.md).
plain('spWood', 'concrete', { weather: [0.16, 0.16, 0.16, 0] });
plain('spWall', 'concrete', { weather: [0.07, 0.16, 0.05, 0] });
const { PI, hypot, atan2, round } = Math, RAD = PI / 180, GREEN = 0x234a33, IRON = 0x1f4a35, PLINTH = 0x4d261d, CREAM = 0xaa9c8a, BROWN = 0x33211d, PALE = 0x98969c, GLASS = 0x14181a, STONE = 0x7c786f;
const frame = g => stand(g.at[0], g.at[1], -g.turn * RAD), [NORTH, SOUTH, EAST] = GREENS;

// Boards along the ditch, a lighter cap on them.
function boards(G, g, near) {
  const a = g.l / 2 + DITCH.wide - 0.02, b = g.w / 2 + DITCH.wide - 0.02, t = DITCH.board, y0 = g.y - DITCH.deep - 0.15, y1 = g.y + DITCH.over; G.use(PLINTH, { sty: STY.spWood, rough: 0.8 });
  G.box(-a - t, y0, -b - t, a + t, y1, -b, 'b'); G.box(-a - t, y0, b, a + t, y1, b + t, 'b'); G.box(-a - t, y0, -b, -a, y1, b, 'bfk'); G.box(a, y0, -b, a + t, y1, b, 'bfk'); if (!near) return;
  G.use(0x50301f, { sty: STY.spWood, rough: 0.75 }); const c = 0.03; G.box(-a - t - c, y1, -b - t - c, a + t + c, y1 + 0.03, -b + c, ''); G.box(-a - t - c, y1, b - c, a + t + c, y1 + 0.03, b + t + c, ''); G.box(-a - t - c, y1, -b + c, -a + c, y1 + 0.03, b - c, 'fk'); G.box(a - c, y1, -b + c, a + t + c, y1 + 0.03, b - c, 'fk');
}
// The bench that runs the whole length of the path: slats on solid supports. It looks to +z.
function long(G, x0, x1, z, y, near) {
  G.use(GREEN, { sty: STY.ggClay, rough: 0.5 });
  if (near) { for (let i = 0; i < 4; i++) G.box(x0, y + 0.42, z - 0.17 + i * 0.115, x1, y + 0.455, z - 0.07 + i * 0.115, ''); for (let i = 0; i < 3; i++) { const h = y + 0.56 + i * 0.15, d = z - 0.235 - i * 0.035; G.box(x0, h, d - 0.03, x1, h + 0.11, d, ''); } } else { G.box(x0, y + 0.41, z - 0.17, x1, y + 0.45, z + 0.26, ''); G.box(x0, y + 0.56, z - 0.3, x1, y + 0.97, z - 0.27, ''); }
  const n = round((x1 - x0) / 1.55); for (let i = 0; i <= n; i++) { const x = x0 + 0.12 + (x1 - x0 - 0.24) * i / n; G.box(x - 0.045, y - 0.1, z - 0.18, x + 0.045, y + 0.42, z + 0.2, 'bt'); if (near) G.beam(x, y + 0.3, z - 0.21, x, y + 1.0, z - 0.345, 0.07, 0.05); }
}

// ---- the clubhouse: x along its front from the corner with the flagpole, z towards the green, b = the terrace before the door
const A = [-3445.7, 3660.2], B = [-3460.3, 3664.8], LONG = hypot(B[0] - A[0], B[1] - A[1]), DEEP = 16.5, HOUSE = stand(A[0], A[1], atan2(A[1] - B[1], B[0] - A[0])), b = 76.16;
function club(G, near) {
  const L = LONG, D = DEEP, wall = () => G.use(CREAM, { sty: STY.spWall, rough: 0.9 }), brown = (k = 1) => G.use(k === 1 ? BROWN : 0x43302a, { sty: STY.spWood, rough: 0.7 }), glass = () => G.use(GLASS, { sty: STY.smooth, rough: 0.12 }), pale = () => G.use(PALE, { sty: STY.smooth, rough: 0.6 });
  // panes[nx, ny] on a front turned by `side`: 0 the front, 1 the west side (x runs to the back)
  const face = side => side === 1 ? HOUSE(G, L, 0, 0, PI / 2) : side === 2 ? HOUSE(G, 0, 0, -D, -PI / 2) : HOUSE(G);
  const pane = (x0, x1, y0, y1, z) => G.quad(x0, y0, z, x1, y0, z, x1, y1, z, x0, y1, z), panes = (x0, x1, y0, y1, nx, ny, z, bar = 0.035) => { glass(); if (!near) return pane(x0, x1, y0, y1, z); const w = (x1 - x0 + bar) / nx, h = (y1 - y0 + bar) / ny; for (let i = 0; i < nx; i++) for (let j = 0; j < ny; j++) pane(x0 + i * w, x0 + (i + 1) * w - bar, y0 + j * h, y0 + (j + 1) * h - bar, z); };
  const batten = (x0, x1, y0, y1, w = 0.09, z = 0.035) => { brown(); G.box(x0, y0, 0, x1, y0 + w, z, 'k'); G.box(x0, y1 - w, 0, x1, y1, z, 'k'); G.box(x0, y0 + w, 0, x0 + w, y1 - w, z, 'kbt'); G.box(x1 - w, y0 + w, 0, x1, y1 - w, z, 'kbt'); };
  face(0); wall(); G.box(0, b - 1.4, -D, L, b + 2.9, 0, 'bt'); if (near) { G.box(-0.03, b + 0.5, -D - 0.03, L + 0.03, b + 0.55, 0.03, ''); }
  brown(); G.box(-0.05, b + 2.8, -D - 0.05, L + 0.05, b + 3.2, 0.05, 't'); G.box(-0.7, b + 3.18, -D - 0.7, L + 0.7, b + 3.54, 0.7, ''); G.use(0x6f7568, { sty: STY.smooth, rough: 0.5 }); G.box(-0.74, b + 3.54, -D - 0.74, L + 0.74, b + 3.575, 0.74, 'b');
  // the parapet behind the eaves, the white roof with its lantern
  const p = 0.4, y0 = b + 3.57, y1 = b + 3.86; pale(); G.box(-p, y0, p - 0.12, L + p, y1, p, 'b'); G.box(-p, y0, -D - p, L + p, y1, -D - p + 0.12, 'b'); G.box(-p, y0, -D - p + 0.12, -p + 0.12, y1, p - 0.12, 'bfk'); G.box(L + p - 0.12, y0, -D - p + 0.12, L + p, y1, p - 0.12, 'bfk');
  G.use(0x9d9b95, { sty: STY.roof, rough: 0.9 }); G.box(-p + 0.12, y0, -D - p + 0.12, L + p - 0.12, y0 + 0.06, p - 0.12, 'bfklr'); pale(); for (const [x, z, r] of [[8.4, -7.6, 0.95], [3.2, -9.4, 0.55]]) G.lathe(x, z, [[r, y0 + 0.05], [r, y0 + 0.42], [r * 1.18, y0 + 0.44], [r * 0.7, y0 + 0.72], [r * 0.66, y0 + 0.86], [0, y0 + 0.96]], 8);
  // brackets under the eaves
  brown(2); for (const [side, len] of [[0, L], [1, D], [2, D]]) { face(side); const n = round(len / 1.42); if (near) for (let i = 0; i <= n; i++) { const x = 0.35 + (len - 0.7) * i / n; G.box(x - 0.08, b + 2.98, 0.05, x + 0.08, b + 3.18, 0.6, 'kt'); } }
  // the front, from left to right: a panel, the notices, the first door, a panel with a plaque, the second door, a panel with the badge
  face(0); batten(0.45, 3.65, b + 0.93, b + 2.55); batten(4.19, 5.21, b + 0.93, b + 2.55); batten(8.47, 10.8, b + 0.93, b + 2.55); batten(14.14, 15.08, b + 0.93, b + 2.55); brown(); if (near) G.box(3.93, b - 0.1, 0, 3.97, b + 2.8, 0.02, 'kb');
  for (const [x0, x1] of [[5.45, 8.23], [11.01, 13.91]]) { brown(); G.box(x0, b - 0.2, 0, x1, b + 2.8, 0.04, 'kb'); if (near) for (const x of [x0, x1 - 0.2]) G.box(x, b - 0.2, 0.04, x + 0.2, b + 2.8, 0.1, 'kb'); }
  panes(5.72, 7.98, b + 2.34, b + 2.7, 11, 2, 0.045); panes(5.74, 6.2, b + 0.92, b + 2.12, 2, 4, 0.045); panes(7.54, 7.98, b + 0.92, b + 2.12, 2, 4, 0.045); brown(2); G.box(6.36, b, 0.04, 7.38, b + 2.2, 0.075, 'kb');
  panes(11.28, 13.66, b + 2.34, b + 2.74, 2, 1, 0.045, 0.1); panes(11.26, 11.76, b + 0.75, b + 2.12, 3, 6, 0.045); panes(11.98, 12.62, b + 0.75, b + 2.05, 3, 5, 0.045); panes(12.98, 13.62, b + 0.75, b + 2.05, 3, 5, 0.045);
  G.use(0x54575c, { sty: STY.smooth, rough: 0.4 }); G.box(4.42, b + 1.14, 0, 4.98, b + 2.2, 0.09, 'k'); G.use(0x2f3236, { sty: STY.smooth, rough: 0.5 }); G.box(9.45, b + 1.42, 0, 9.78, b + 1.84, 0.03, 'k');
  if (near) { G.use(0xa9aaa4, { sty: STY.smooth, rough: 0.6 }); for (const [x, y, w, h] of [[4.5, 1.72, 0.19, 0.3], [4.72, 1.72, 0.18, 0.3], [4.5, 1.34, 0.4, 0.32], [1.85, 1.6, 0.42, 0.34]]) G.box(x, b + y, 0, x + w, b + y + h, 0.095, 'k'); G.use(0x5b4a34, { sty: STY.smooth, rough: 0.5 }); for (const x of [0.2, 4.02, 8.36, 10.92, 15.2]) { G.use(0x231a18, { sty: STY.smooth, rough: 0.5 }); G.box(x - 0.05, b + 1.62, 0, x + 0.05, b + 1.86, 0.12, 'k'); } }
  G.use(0xb9b7ae, { sty: STY.smooth, rough: 0.6 }); if (near) { for (const [text, x, h, l] of [['SAN FRANCISCO LAWN BOWLING CLUB', 4.85, 0.145, 2.75], ['ESTABLISHED 1901', 7.82, 0.105, 0.95]]) letters(G, text, x, b + 3.3, 0.725, h, { t: 0.17, d: 0.02, a: 0, wide: l / width(text, h) }); } else G.box(4.85, b + 3.34, 0.7, 8.8, b + 3.4, 0.712, 'k');
  // the sides: pairs of brown windows
  for (const side of [1, 2]) { face(side); for (const x of side === 1 ? [1.2, 5.1, 9.0, 12.9] : [3.0, 8.2, 13.0]) { brown(); G.box(x, b + 0.75, 0, x + 1.9, b + 2.6, 0.05, 'k'); panes(x + 0.14, x + 0.9, b + 0.9, b + 2.45, 2, 4, 0.055); panes(x + 1.0, x + 1.76, b + 0.9, b + 2.45, 2, 4, 0.055); } }
  // the step before the doors, the flagpole at the corner
  face(0); G.use(STONE, { sty: STY.concrete, rough: 0.9 }); G.box(3.6, b - 0.5, 0, L + 1.2, b, 1.7, 'bk'); G.use(0xb4b3ad, { sty: STY.smooth, rough: 0.4 }); G.lathe(-0.3, 0.35, [[0.05, b - 0.3], [0.045, b + 4], [0.025, 82.8], [0, 82.85]], near ? 7 : 4);
}

export default (ctx, near) => {
  const G = ctx.geo(), H = ctx.geo(), W = ctx.thin(), T = layers(ctx, near), at = (F, y, P) => P.map(([u, v, h]) => { const [x, z] = F.w(u, v); return [x, h ?? y, z]; });
  for (const g of GREENS) { frame(g)(G); boards(G, g, near); }
  const S = frame(SOUTH), N = frame(NORTH), E = frame(EAST), y = WALK.y; S(G); long(G, WALK.u0 + 0.4, WALK.u1 - 0.9, WALK.v0 + 0.42, y, true);
  // single benches: beside the railing of the south green, round the others; the last number turns them (0 looks to +z of the green)
  const seat = (F, u, v, h, t, l = 2.4) => { F(G, u, 0, v, t); bench(G, 0, 0, h, l, { wood: GREEN, iron: IRON, supports: 2 }); };
  for (const v of [-14, -7, 0.5, 8, 14.5]) seat(S, 20.0, v, 78.17, -PI / 2); for (const v of [-11, 0, 11]) seat(N, 20.3, v, 77.08, -PI / 2); for (const u of [-11, -1, 9]) seat(S, u, 20.1, 78.5, PI, 3);
  for (const u of [-13, -4.5, 4.5, 13]) seat(E, u, -20.6, 76.12, 0); for (const v of [-9, 2]) seat(E, 20.7, v, 76.08, -PI / 2); for (const v of [-10, 0, 10]) seat(E, -20.7, v, 76.05, PI / 2);
  // railings: along the drive, round the roses at the corner, a lower one before the clubhouse
  const rail = (P, o = {}) => railing(W, P, { high: 1.02, gap: 0.14, post: 2.6, col: IRON, bars: near, knob: 0.08, ...o });
  rail(at(S, 78.16, [[20.7, -17.8], [20.7, 20.6]])); rail([...at(S, 0, [[19.7, -21.4, 78.2], [24.4, -21.7, 78.0], [25.7, -25.2, 77.35]]), ...at(N, 77.08, [[21, 13.5], [21, -17.6]])]); rail(at(E, 76.02, [[-18.6, 19.75], [18.8, 19.75]]), { high: 0.84, gap: 0.12 });
  // the white flagpole at the end of the path
  S(G); G.use(0xb9b8b2, { sty: STY.smooth, rough: 0.35 }); G.lathe(19.15, -20.5, [[0.075, y - 0.2], [0.07, y + 5], [0.04, y + 9.4], [0.07, y + 9.44], [0, y + 9.56]], near ? 9 : 5);
  // plants: roses and a golden shrub in the corner, low beds in rows on the bank west of the north green
  S(T.mean); if (near) { S(T.dark); S(T.leaf); } drift(T, [[21.9, -19.9, 78.02, 0.95, 1.05], [23.3, -20.1, 77.95, 0.9, 0.95], [22.4, -18.6, 78.0, 0.8, 0.9]], { cols: [0x33471f, 0x5e7433], bloom: [0xc9a6a2, 0.16], size: 0.07, seed: 3 }); drift(T, [[24.6, -19.2, 77.9, 1.15, 1.35]], { cols: [0x5d6a20, 0x97a03c], size: 0.08, seed: 9 });
  N(T.mean); if (near) { N(T.dark); N(T.leaf); } const ROWS = [[21.4, 77.85, 78.0], [23, 78.25, 78.55], [24.6, 78.65, 79.0], [26.2, 78.95, 79.4]], SORTS = [[[0x3a4f24, 0x687c38], null], [[0x44351f, 0x7a4a34], [0x9a4a3a, 0.12]], [[0x46582c, 0x86924a], null], [[0x3d4a26, 0x6f7a3c], [0xc2a13a, 0.14]]];
  ROWS.forEach(([u, lo, hi], i) => { for (let k = 0; k < 4; k++) { const v0 = -16.5 + k * 8.3, h = v => lo + (hi - lo) * Math.max(0, 1 - ((v - 4) / 20) ** 2) - 0.05, [cols, bloom] = SORTS[(i + k * 3) % 4]; hedge(T, [[-u, v0, h(v0)], [-u, v0 + 3.6, h(v0 + 3.6)], [-u, v0 + 7.2, h(v0 + 7.2)]], { wide: 0.95, high: 0.42, side: cols, bloom, many: 150, size: 0.075, wave: 0.09, step: 0.4, seed: 20 + i * 4 + k }); } });
  club(H, near);
  ctx.put('greens', G, { shadow: true }); ctx.put('clubhouse', H); ctx.wires('railings', W, {}); for (const [name, g, o] of pieces(T, 0.075)) if (g?.n) ctx.put(name, g, o);
};
