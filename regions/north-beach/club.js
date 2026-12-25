// 1620 to 1630 Stockton Street, the Italian Athletic Club of 1936, looking at Washington Square: a low pale front with six bundles of rust-red ribs that rise over its edge, a frieze of diamonds,
// a balcony with cut corners over the entrance, two flags on the roof. Laser points of 2023, pictures of June 2016. x: metres from the north end as seen from the square; heights: metres above the sea.
import { House, MAT, bar } from './hand.js';
import { DH, limp, off } from './bits.js';
import { bands } from './joinery.js';
import { column, spot } from './orders.js';

export function club(r, lod) {
  const WALL = 'D6D4C8', CREAM = 'CFC3A8', FRIEZE = 'D3D5D2', RIB = 'A35F55', TAN = 'B4826C', DARK = '2B2927', IRON = '8B9397', BASE = 'A1988D', M = 10, near = lod < 2;
  const h = new House(r, lod, { wall: WALL, trim: CREAM, mat: MAT.STUCCO, side: 'CBC6B7', cope: CREAM, floors: [30.5], win: { trim: 0, sill: false, sashCol: 'E9E7DF', depth: 0.17, revealCol: CREAM } }), f = h.street(2), L = f.L, Q = [0.46, 4.75, 7.5, 12.4, 15.15, L - 0.46];

  // ---- upper floor: pairs of windows with a small column between them, single ones, a wide one with the door to the balcony
  for (const c of [2.55, 17.45]) { f.win(c - 1.12, c - 0.13, 30.58, 32.3, { n: DH }); f.win(c + 0.13, c + 1.12, 30.58, 32.3, { n: DH }); } for (const c of [6.12, 13.78]) f.win(c - 0.58, c + 0.58, 30.58, 32.25, { n: DH }); f.win(8.55, 11.45, 29.9, 32.22, { n: [{ w: 1, split: 0.5 }, { w: 1.5, split: 0.72 }, { w: 1, split: 0.5 }], cover: 1 });

  // ---- ground floor
  f.entry(5.12, 7.48, 29.0, { r: 0.9, doors: 2, col: '4B2F29', frame: RIB }); f.win(2.72, 3.48, 27.45, 29.05, { cover: 1, sashCol: CREAM }); f.win(17.62, 18.22, 28.22, 28.92, { cover: 1, sashCol: CREAM }); f.wall(24.6, 34.05, { capped: true });
  f.box(8.1, 16.95, 24.6, 27.08, 0, 0.035, BASE, MAT.TILE); f.box(18.8, L, 24.6, 27.08, 0, 0.035, BASE, MAT.TILE); f.box(0.1, 4.8, 24.6, 27.4, 0, 0.035, BASE, MAT.TILE);
  if (near) { for (const [a, b] of [[4.98, 5.12], [7.48, 7.62]]) f.box(a, b, 25.4, 29.14, 0, 0.09, RIB); f.box(4.98, 7.62, 29.0, 29.14, 0, 0.09, RIB); for (const [a, b] of [[4.6, 4.98], [7.62, 8.0]]) f.box(a, b, 25.4, 29.42, 0, 0.05, CREAM, MAT.STUCCO, 'FLR'); f.box(8.55, 8.9, 27.95, 28.28, 0, 0.03, '7F7C77', MAT.METAL);
    // lanterns of two drums at both sides of the entrance
    for (const x of [4.76, 7.84]) { for (const [y, w, e] of [[28.0, 0.11, 0.05], [28.28, 0.13, 0.05], [28.56, 0.14, 0.08]]) f.box(x - w, x + w, y, y + e, 0.05, 0.05 + w * 2, DARK, MAT.METAL); const { F, s0 } = f.at(x); h.pen(MAT.LAMP, 'FFF0D6', 3); for (const y of [28.05, 28.33]) F.box(s0 - 0.09, s0 + 0.09, h.y(y), h.y(y + 0.23), 0.07, 0.26, 'FLRTB'); }
    // the side door was walled up: a hood, a shallow recess, squares of tile at its foot
    f.box(17.05, 18.8, 28.02, 28.12, 0, 0.22, CREAM); f.box(17.18, 18.66, 26.95, 28.02, 0, 0.012, 'BDB5A2', MAT.STUCCO, 'F'); f.box(17.5, 18.34, 28.12, 28.22, 0, 0.07, CREAM); const w = 1.48 / 6; for (let i = 0; i < 6; i++) for (let k = 0; k < (lod ? 1 : 9); k++) f.box(17.18 + i * w, 17.18 + i * w + w, lod ? 25.3 : 25.5 + k * 0.16, lod ? 26.94 : 25.66 + k * 0.16, 0, 0.03, lod ? 'BE9A88' : (i + k) % 2 ? 'D8D0BC' : 'A8685A', MAT.TRIM, 'F');
    f.text('ITALIAN', 14.25, 29.27, 0.21, { face: 'sans', how: 'cut', col: 'C6BFAD', on: WALL, bold: 0.3, track: 0.35, max: 3.3 }); f.text('ATHLETIC  CLUB', 14.25, 28.72, 0.42, { face: 'cond', how: 'cut', col: 'C6BFAD', on: WALL, bold: 0.35, track: 0.1, max: 3.4 });
    const m = (pts, k) => pts.map(([x, y]) => [14.4 + x * k, y]), wing = [[0.13, 27.92], [0.34, 28.04], [0.66, 28.27], [0.94, 28.6], [0.68, 28.55], [0.6, 28.64], [0.38, 28.46], [0.3, 28.54], [0.13, 28.33]], third = a => [[a, 28.5], [a + 0.135, 28.5], [a + 0.135, a > 0 ? 27.98 : 27.74], [a, a < -0.1 ? 27.98 : 27.74]];
    f.paint([['C59A4A', m(wing, 1)], ['C59A4A', m(wing, -1)], ['3E6B50', m(third(-0.2025), 1)], ['E8E4DA', m(third(-0.0675), 1)], ['B23A38', m(third(0.0675), 1)]], { d: 0.012, mat: MAT.TRIM }); if (!lod) for (const [x, a, b] of [[13.42, 'SAN', 'FRANCISCO'], [15.4, 'ITALIAN', 'A. C.']]) { f.text(a, x, 28.02, 0.1, { face: 'sans', col: '6A665E', on: WALL, max: 0.6 }); f.text(b, x, 27.86, 0.1, { face: 'sans', col: '6A665E', on: WALL, max: 0.6 }); } }

  // ---- cream borders, ribs, frieze and mouldings
  const C = (a, b, y0, y1) => f.box(a, b, y0, y1, 0, 0.015, CREAM, MAT.STUCCO, 'F'); for (const c of [2.55, 17.45]) { C(c - 1.32, c + 1.32, 32.3, 32.52); C(c - 1.32, c - 1.12, 30.58, 32.3); C(c + 1.12, c + 1.32, 30.58, 32.3); if (near) { f.box(c - 1.38, c + 1.38, 30.44, 30.58, 0, 0.14, CREAM); column(f, c, 0.03, 30.58, 32.28, 0.085, { c: CREAM, order: 'leaf' }); } }
  for (const c of [6.12, 13.78]) { C(c - 0.75, c + 0.75, 32.25, 32.45); C(c - 0.75, c - 0.58, 30.58, 32.25); C(c + 0.58, c + 0.75, 30.58, 32.25); if (near) f.box(c - 0.8, c + 0.8, 30.44, 30.58, 0, 0.14, CREAM); } C(8.3, 11.7, 32.22, 32.42);
  f.box(0, L, 33.28, 34.0, 0, 0.012, FRIEZE, MAT.STUCCO, 'F'); const spans = [[0.92, 4.29, 3], [5.21, 7.04, 2], [7.96, 11.94, 3], [12.86, 14.69, 2], [15.61, L - 0.92, 3]], gems = spans.flatMap(([a, b, n]) => Array.from({ length: n }, (_, i) => [a + (b - a) * (i + 0.62) / n, (b - a) / n]));
  for (const [x, w] of gems) { f.paint([[RIB, [[x - 0.145, 33.66], [x, 33.5], [x + 0.145, 33.66], [x, 33.82]]]], { d: 0.02, mat: MAT.TRIM }); if (!lod) for (let k = 0; k < 3; k++) { const a = x - w * 0.62 + k * 0.1; f.paint([['A7A9A6', [[a, 33.36], [a + 0.022, 33.36], [a + 0.422, 33.9], [a + 0.4, 33.9]]]], { d: 0.016, mat: MAT.TRIM }); } }
  bands(h, f.line(), [[CREAM, [[0, 33.04], [0.045, 33.05], [0.045, 33.13], [0.09, 33.17], [0.09, 33.27], [0, 33.3]]], [CREAM, [[0, 33.96], [0.05, 33.98], [0.05, 34.05], [0.1, 34.08], [0.1, 34.2], [0.13, 34.22], [0.13, 34.28], [-0.28, 34.3], [-0.28, 33.7]]]]);
  for (const x of Q) {
    f.box(x - 0.46, x + 0.46, 29.42, 34.5, 0, 0.1, CREAM, MAT.STUCCO, near ? 'FLRTB' : 'F'); if (near) f.box(x - 0.46, x + 0.46, 34.2, 34.5, -0.3, 0, CREAM, MAT.STUCCO, 'LRTK');
    if (!near) f.box(x - 0.4, x + 0.4, 30.62, 34.58, 0, 0.12, '955850', MAT.TRIM, 'F'); else for (const [k, a, b] of [[-1, 30.68, 34.52], [0, 30.5, 34.7], [1, 30.68, 34.52]]) { f.box(x + k * 0.28 - 0.115, x + k * 0.28 + 0.115, a, b, 0.1, k ? 0.21 : 0.26, RIB, MAT.TRIM, lod ? 'FLRT' : 'FLRTB'); if (!lod && k > -1) f.box(x + k * 0.28 - 0.165, x + k * 0.28 - 0.115, a + 0.12, b - 0.05, 0.1, 0.112, '6E413B', MAT.TRIM, 'F'); }
  }
  // an eagle in low relief over the balcony
  if (near) f.paint([[M - 0.05, 1], [M + 0.05, -1]].flatMap(([x, k]) => [['A79F8C', [[x, 32.5], [x - k * 0.18, 32.56], [x - k * 0.6, 32.62], [x - k * 0.95, 32.82], [x - k * 0.55, 32.8], [x - k * 0.2, 32.88], [x, 32.74]]]]).concat([['A79F8C', [[M - 0.1, 32.6], [M + 0.1, 32.6], [M + 0.07, 32.96], [M - 0.07, 32.96]]]]), { d: 0.014, mat: MAT.TRIM });

  // ---- the balcony: a solid breast with a red edge and bundles of ribs on its cut corners, steps of plaster below, a thin rail above
  { const P = [[12.0, 0], [12.0, 0.75], [11.6, 1.15], [8.5, 1.15], [8.1, 0.75], [8.1, 0]].map(([x, d]) => off(f, x, d)), B = h.free(P), line = B.line(), W = [[M - 1.95, 0], [M + 2, 0]];
    bands(h, line, [[CREAM, [[-0.4, 29.28], [-0.4, 29.4], [-0.24, 29.42], [-0.24, 29.55], [-0.09, 29.58], [-0.09, 29.7], [0, 29.72]]], [WALL, [[0, 29.72], [0, 30.32]]], [RIB, [[0, 30.32], [0.05, 30.33], [0.05, 30.42], [-0.17, 30.42], [-0.17, 30.32]]], [WALL, [[-0.13, 30.34], [-0.13, 29.78]]]]);
    const A = [[11.95, 0], [11.95, 0.72], [11.57, 1.1], [8.53, 1.1], [8.15, 0.72], [8.15, 0]].map(([x, d]) => off(f, x, d)), U = [[11.6, 0], [11.6, 0.58], [11.42, 0.75], [8.68, 0.75], [8.5, 0.58], [8.5, 0]].map(([x, d]) => off(f, x, d)); h.flat(A, 29.79, 1, '9A958B'); h.ceiling(U, 29.29, 'BDB29A', MAT.STUCCO);
    if (near) { for (const s of [1.033, B.L - 1.033]) for (const k of [-1.5, -0.5, 0.5, 1.5]) B.box(s + k * 0.125 - 0.035, s + k * 0.125 + 0.035, 29.74, 30.32, 0, 0.05, TAN, MAT.TRIM, 'FLRTB'); h.pen(MAT.METAL, RIB, 3); const up = y => P.map(([u, v]) => [u, h.y(y), v]), R = up(30.76); for (let i = 0; i < 5; i++) bar(h.g, R[i], R[i + 1], 0.018); const mid = [0.33, 0.66].map(t => [R[2][0] + (R[3][0] - R[2][0]) * t, 0, R[2][2] + (R[3][2] - R[2][2]) * t]); for (const [u, , v] of [...R.slice(1, 5), ...mid]) bar(h.g, [u, h.y(30.42), v], [u, h.y(30.76), v], 0.014); } }
  if (near) f.escape(1.35, 3.95, [30.3], IRON); if (near) for (const x of [6.3, 13.8]) spot(f, x, 29.7, { out: 0.35 });
  for (const [x, k, s] of [[7.62, 'usa', 3], [12.5, 'italy', 8]]) { const [u, v] = off(f, x, -0.45); limp(h, u, v, 34.2, 38.75, k, s, { W: 1.7, H: 1.05 }); }
  return h.rest({ plain: true }).done();
}
