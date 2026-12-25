// Columbus Avenue between Green and Union Street, north-east side: the cream hotel with its round corner over coloured tiles, the coffee house behind olive posts, the white palazzo with five arches under its roof, the small house with the nail salon, and the pink house of 1909 whose round corner looks at Washington Square.
// As photographs of 2016 show them, with the shops of 2023; sizes from the laser scan of 2023. x: metres from the left end of a front as somebody sees it from the street; heights: metres above the sea.
import { House, MAT, bar, blocks, col, shade, sweep } from './hand.js';
import { DH, F0, NONE, balc, flowers, fringe, off, teeth, turn } from './bits.js';
import { irons, pilaster, scroll } from './orders.js';
import { disc } from './mural.js';
import { arcade, caffe } from './stockton.js';

const num = (i, j) => { const v = Math.sin(i * 127.1 + j * 311.7) * 43758.5453; return v - Math.floor(v); }; // one tile, always the same number

// Square glazed tiles in seven colours, laid without order, from y0 up to a height or a curve x => height: near by every tile for itself, on the second level the dark ones on a field as bright as the others, from level `last` on one field of their mean colour.
const GLAZE = ['CDB062', 'CDB062', 'C9C8C0', 'C9C8C0', '4A6E3C', '54709A', '54709A', '9E4038', '85867F', '33323A'], TILE = 0.11;
function mosaic(f, x0, x1, y0, top, last = 2) {
  const d = 0.02, h = f.h, g = h.g, up = typeof top === 'function' ? top : () => top, n = Math.max(1, Math.round((x1 - x0) / TILE)), w = (x1 - x0) / n, { F, s0 } = f.at((x0 + x1) / 2), S = x => s0 + (x0 + x1) / 2 - x, by = GLAZE.map(() => [], 1); if (h.lod >= last) { f.box(x0, x1, y0, (up(x0) + up((x0 + x1) / 2) + up(x1)) / 3, 0, d, '969480', MAT.TRIM, 'F'); return; }
  for (let i = 0; i < n; i++) { const x = x0 + (i + 0.5) * w, m = Math.max(1, Math.round((up(x) - y0) / TILE)); f.box(x - w / 2, x + w / 2, y0, y0 + m * TILE, 0, d, h.lod ? 'BFB793' : '8E8B80', MAT.TRIM, h.lod ? 'F' : 'FT'); for (let j = 0; j < m; j++) by[Math.floor(num(i + x0 * 9, j + y0 * 5) * GLAZE.length)].push([i, j]); }
  const e = h.lod ? 0 : 0.004, z = d + 0.003; by.forEach((list, k) => { if (h.lod && (k < 4 || k === 8)) return; h.pen(MAT.TRIM, GLAZE[k], 3); for (const [i, j] of list) { const a = S(x0 + (i + 1) * w - e), b = S(x0 + i * w + e), u = h.y(y0 + j * TILE + e), v = h.y(y0 + (j + 1) * TILE - e); g.quad(F.p(a, u, z), F.p(b, u, z), F.p(b, v, z), F.p(a, v, z), F.out); } });
}
// A thin canopy of sheet metal on rafters. line: points of the wall from the viewer's right to left; rods: [front, x, height at the wall, how far out]
function canopy(h, line, y, out, c, rods = []) {
  h.pen(MAT.METAL, c, 3); sweep(h.g, line, [[0.02, 0], [out, -0.04], [out, 0.06], [0.02, 0.1]], { y: h.y(y) }); if (h.lod) return; blocks(h.g, line, { every: 0.55, w: 0.05, h: 0.09, d: out - 0.12, y: h.y(y), off: 0.04, col: shade(col(c), 0.8), mat: MAT.METAL });
  h.pen(MAT.METAL, '3A3536', 3); for (const [f, x, v, d] of rods) { const { F, s0 } = f.at(x); bar(h.g, F.p(s0, h.y(v), 0), F.p(s0, h.y(y + 0.06), d), 0.012, 4); }
}

// ---- 500 to 524: the hotel, 1907
export function triangolo(r, lod) {
  const W = 'D2C8B2', TERRA = 'A5705F', FRAME = '5C2C2E', OCHRE = 'CBB98C', RUST = '6E3E36', INK = '26221F', GOLD = 'C6A35A', foot = 26.3, mid = 31.15, TOP = 41.6, Y = [[32.1, 33.95], [35.2, 37.0], [38.25, 39.95]];
  const h = new House(r, lod, { wall: W, trim: W, side: 'CBC1AB', cope: TERRA, lip: 0.05, floors: [31.3, 34.4, 37.45], win: { trim: 0.06, trimCol: 'D8D1C1', depth: 0.1, n: DH, sashCol: 'D8D1C1', sill: { out: 0.1, h: 0.13, w: 0.1, col: W }, cover: 3 } });
  const F = l => h.uv(l, F0), f = h.street(22, 37, [h.P(22), h.P(0)]), s = h.street(1, 11, [h.P(1), h.P(12)]), c = h.street(12, 21, [h.P(12), h.P(15), h.P(18), h.P(22)]), L = f.L, S = s.L;

  // ---- three floors with seven bays, each under a gable like that of a mission
  const bay = (q, a, b) => { q.bay({ x: (a + b) / 2, w: b - a, d: 0.9, k: 0.72, y0: 31.85, y1: TOP, ys: Y, front: [1.0], side: 0.66, foot: 0.42, full: true }); const g = h.free(q.bays.at(-1).P), l = g.L; g.wall(TOP - 0.01, [[0, 0.02], [0.08, 0.08], [0.2, 0.24], [0.28, 0.44], [0.31, 0.5], [0.36, 0.62], [0.43, 0.72], [0.5, 0.75], [0.57, 0.72], [0.64, 0.62], [0.69, 0.5], [0.72, 0.44], [0.8, 0.24], [0.92, 0.08], [1, 0.02]].filter((_, i) => lod < 2 || i % 2 === 0).map(([t, v]) => [t * l, TOP + v]), { cope: 'C9BFA9' }); };
  for (const [a, b] of [[1.34, 4.6], [8.63, 11.67], [15.27, 18.65], [22.45, 25.65]]) bay(f, a, b); for (const [a, b] of [[4.28, 7.35], [10.56, 13.71], [16.77, 20.1]]) bay(s, a, b); f.rows([6.6, 13.5, 20.6], 0.8, Y); s.rows([9.0, 15.3], 0.8, Y).rows([1.15], 0.72, Y.slice(1)); s.door(0.72, 1.6, 31.3, 33.4, { col: '7E6478', depth: 0.12, trim: 0.07, trimCol: 'DAD3C2' });
  f.wall(mid, TOP); s.wall(mid, TOP);

  // ---- the round tower over the corner: windows of one storey over the other, two bands of terracotta round its head
  const C = [420.03, 22.86, 1.75], T = F(turn(...C, [88, 105, 135, 149, 163, 193, 207, 237, 251, 265, 295, 318.5])), q = h.free(T), R = q.spans(), ring = [...T, ...F(turn(...C, [342, 5, 28, 50, 70]))];
  for (const i of [1, 4, 6, 9]) { const [a, b] = R[i], m = (a + b) / 2; for (const [y0, y1] of Y) { q.win(m - 0.36, m + 0.36, y0, y1, { sill: false }); q.box(a - 0.12, b + 0.12, y0 - 0.19, y0 - 0.06, 0, 0.1, W); } }
  q.wall(30.98, 42.28, { capped: true }); { const back = [T.at(-1), ...F(turn(...C, [342, 5, 28, 50, 70])), T[0]]; for (let i = 0; i + 1 < back.length; i++) h.wall(back[i], back[i + 1], 40.4, 42.28, [], { mat: MAT.STUCCO, col: W, low: 40 }); }
  h.ceiling([...T].reverse(), 30.98, shade(col(W), 0.75), MAT.STUCCO); h.flat(ring, 42.26, 1, '8E8A82'); h.strip(T, 41.58, TERRA, 1.9); h.pen(MAT.TRIM, TERRA, 3); sweep(h.g, ring, lod > 1 ? [[0.05, 0], [0.05, 0.22], [-0.24, 0.22]] : [[0, 0], [0.05, 0.01], [0.06, 0.2], [0.03, 0.23], [-0.24, 0.23], [-0.25, 0]], { y: h.y(42.27), closed: true });

  // ---- the corner room: one big window between coloured tiles, a door with glass towards the avenue, two narrow windows towards Stockton Street
  const [A, B, D] = c.spans(), room = { trade: 'restaurant', name: 'Red Window', frame: FRAME }, wave = x => 28.72 + 0.34 * Math.sin((x - 0.4) * 1.15); c.store(0.1, c.L - 0.1, 28.0, 30.8, room);
  c.porch(A[0] + 0.45, A[1] - 0.5, 30.45, { b0: A[0] + 0.47, b1: A[1] - 0.52, r: 0.14, doors: 2, floor: 28.0, left: FRAME, right: FRAME, head: 30.35, lamp: false }); c.pane(B[0] + 0.2, B[1] - 0.2, 29.12, 30.55, { rim: 0.08 }); for (const x of [0.62, 1.25]) c.pane(D[0] + x, D[0] + x + 0.34, 29.25, 30.35, { rim: 0.05 });
  c.wall(foot, 31.0, { col: OCHRE, capped: true }); mosaic(c, B[0] + 0.02, B[1] - 0.02, 27.6, 29.05); mosaic(c, B[0] + 0.02, B[0] + 0.18, 29.05, 30.6); mosaic(c, B[1] - 0.18, B[1] - 0.02, 29.05, 30.6); mosaic(c, B[0] + 0.02, B[1] - 0.02, 30.62, 30.84); mosaic(c, D[0] + 0.02, D[1] - 0.02, 27.6, x => 28.72 + 0.4 * Math.max(0, x - D[0] - 1.0)); mosaic(c, A[0] + 0.02, A[0] + 0.4, 27.6, 28.7); c.box(B[0] + 0.1, B[1] - 0.1, 29.05, 29.13, 0, 0.12, FRAME);

  // ---- the avenue's shops: the way up to the hotel under a black arch, popcorn, ice cream, crêpes, a kitchen, the long room of the corner
  const plain = { fam: 'wood', frame: FRAME, ...NONE, base: { k: 'panel', col: '6A3C34', h: 0.5 } }, band = { sign: 'band', board: FRAME, ink: 'E7DEC9', face: 'script' };
  f.entry(0.78, 1.96, 29.5, { r: 1.5, col: '3A2C26', porch: 'CFC8B8', step: 0.1 }); f.shop(2.5, 4.75, 30.7, { name: 'Cornology', trade: 'bakery', no: '522', look: { ...plain, frame: '3B302B', door: 0.75 } }); f.shop(4.95, 8.45, 30.7, { name: 'Lush Gelato', trade: 'icecream', no: '520', look: { ...plain, frame: 'D9D3C4', door: 0.2 } }); f.shop(8.65, 12.65, 30.45, { name: 'Crepes a Go Go', trade: 'cafe', look: { ...plain, ...band, door: 0.8 } }); f.shop(12.85, 18.4, 30.45, { name: '1st Test Kitchen', trade: 'restaurant', look: { ...plain, ...band, face: 'serif', door: 0.5 } });
  f.store(18.7, L - 0.1, 27.8, 30.8, room); f.pane(18.85, 21.1, 28.35, 30.5, { n: 3, t: 0.07 }); f.porch(21.35, 22.75, 30.5, { b0: 21.45, b1: 22.65, r: 0.35, doors: 2, sill: 0.6 }); f.pane(23.0, 25.9, 28.35, 30.5, { n: 4, t: 0.07 }); f.wall(foot, mid, { col: OCHRE }); mosaic(f, 18.6, L - 0.03, 30.6, 30.82, 1); mosaic(f, 22.85, L - 0.03, 27.4, 28.29, 1); mosaic(f, 18.6, 21.25, 27.3, 28.29, 1);
  f.box(0, 0.33, foot, 31.0, 0, 0.14, '5C332E'); for (const x of [0.35, 2.04]) { f.box(x, x + 0.34, foot, 29.55, 0, 0.07, 'D3CDBF'); if (!lod) [...'HOTEL'].forEach((ch, i) => f.text(ch, x + 0.17, 29.0 - i * 0.28, 0.19, { face: 'slab', col: '6A3A32', on: 'D3CDBF', d: 0.076 })); } f.box(0.33, 2.4, 29.56, 30.02, 0.02, 0.5, INK); if (lod < 2) f.text('HOTEL', 1.36, 29.67, 0.25, { face: 'roman', bold: 1, col: GOLD, on: INK, d: 0.51, how: 'cut', max: 1.5 });
  { const top = f.arc(0.3, 2.42, 30.62, 0.72); f.paint([[INK, [[0.3, 30.08], [2.42, 30.08], ...[...top].reverse()]]], { d: 0.3, mat: MAT.TRIM }); if (lod < 2) { f.mould(top, 0.03, 0.31, GOLD, { d0: 0 }); f.arcText('IL TRIANGOLO', 1.36, 29.72, 1.2, 43, 0.2, { face: 'roman', bold: 1, col: GOLD, on: INK, d: 0.31, how: 'cut' }); } }
  f.awning(2.46, 4.72, 30.02, 30.8, 1.35, 'DDB948', { val: 0.3 }); if (lod < 2) { f.text('cornology', 3.62, 29.86, 0.34, { face: 'round', bold: 1, col: 'F2EFE6', on: 'B8923E', d: 1.42, how: 'cut', max: 2.0 }); teeth(f, 2.46, 4.72, 29.72, 1.385, 'B8923E'); } f.awning(5.1, 8.35, 30.12, 30.95, 1.9, 'C8683E', { val: 0.24, words: 'Lush Gelato', face: 'script', ink: 'F4ECDD' });

  // ---- Stockton Street: more tiles with a waving edge, a balcony, the pipe of the kitchen, a fire escape
  s.store(0.1, 9.6, 27.8, 30.8, room); for (const [a, b] of [[0.7, 1.3], [1.55, 2.15], [3.1, 4.6], [5.0, 6.5], [6.9, 9.3]]) s.pane(a, b, a < 3 ? 29.3 : 28.9, 30.4, { n: a < 3 ? 1 : 2 }); s.entry(10.1, 11.3, 30.1, { r: 0.8, col: '5C2C2E', step: 0.12 }); s.shops(11.7, S - 0.3, 30.7, [{ w: 3.9, trade: 'laundry', look: { ...plain, door: 0.8 } }, { gap: 0.4 }, { w: 3.8, trade: 'salon', look: { ...plain, door: 0.2 } }]); s.wall(foot, mid, { col: OCHRE }); for (let x = 0.03; x < 9.4; x += 3.13) mosaic(s, x, Math.min(9.42, x + 3.13), 26.9, wave, 1); s.awning(11.6, 15.7, 30.05, 30.85, 1.5, 'C8683E', { val: 0.24 });
  s.escape(13.95, 16.5, [32.0, 35.1, 38.15], '4B4744'); balc(s, 0.42, 2.0, 31.24, 0.9, 0.98, '45464A', { foot: 'C5BBA5', slab: 0.13 }); { const n = [12, 8, 5][lod], { F: E, s0 } = s.at(2.35), p = [[0, 31.12, 0.26], [0, 40.1, 0.26], [-0.62, 41.0, 0.42], [-0.62, 42.6, 0.42]].map(([x, y, d]) => E.p(s0 + x, h.y(y), d)); h.pen(MAT.METAL, 'CDC3AD', 3); for (let i = 0; i < 3; i++) bar(h.g, p[i], p[i + 1], 0.17, n); if (!lod) for (let y = 32.4; y < 40; y += 1.22) bar(h.g, E.p(s0, h.y(y), 0.26), E.p(s0, h.y(y) + 0.05, 0.26), 0.185, 12); }

  // ---- the canopy round the corner, the slate board that stands on it, the basket of geraniums
  canopy(h, [off(s, 3.3), h.P(12), h.P(15), h.P(18), h.P(22), off(f, 9.4)], 30.88, 1.8, RUST, [[f, 14.4, 31.75, 1.6], [f, 19.6, 31.9, 1.6], [q, R[0][1], 32.0, 1.35], [q, R[3][0], 31.95, 1.35], [q, R[8][0], 31.95, 1.35], [s, 2.7, 32.0, 1.6]]);
  const E = F([1.04, -1.0].map(w => { const a = 205 * Math.PI / 180, d = 2.55; return [C[0] + Math.cos(a) * d + Math.sin(a) * w, C[1] + Math.sin(a) * d - Math.cos(a) * w]; })), board = h.free(E), l = board.L; board.board(0, l, 31.22, 32.08, '453E3B', [['Red Window', l / 2, 31.5, 0.33, { face: 'deco', col: 'E6E0D2', max: l * 0.86 }]], { deep: 0.05, edge: '6B625C', rim: 0.03 }); h.free([...E].reverse()).box(0, l, 31.22, 32.08, -0.01, 0, '3A3431', MAT.TRIM, 'F'); board.box(0.2, 0.28, 30.95, 31.22, 0, 0.05, '3A3536', MAT.METAL); board.box(l - 0.28, l - 0.2, 30.95, 31.22, 0, 0.05, '3A3536', MAT.METAL);
  if (lod < 2) { for (const e of [0, 0.14, -0.12]) flowers(board, l + 0.42 + e, 31.3 + Math.abs(e) * 0.4, 0.1 + e * 0.6, { r: 0.17, tone: 0, tall: 0.42 }); const { F: G, s0 } = board.at(l + 0.42); h.pen(MAT.METAL, '2E2C2D', 3); bar(h.g, G.p(s0, h.y(32.35), -0.75), G.p(s0, h.y(32.4), 0.12), 0.014, 4); bar(h.g, G.p(s0, h.y(32.4), 0.1), G.p(s0, h.y(31.55), 0.1), 0.006, 3); }
  return h.rest({ plain: true }).done();
}

// ---- 526: one tall room over a coffee house, a front of olive wood with mustard fields
export function roma(r, lod) {
  const WOOD = '7D796D', PALE = '949A91', MUST = 'C2AC6E', DEEP = '5E4A40', BLACK = '2B2C2E', foot = 26.2, mid = 31.1, TOP = 35.4;
  const h = new House(r, lod, { wall: PALE, mat: MAT.TRIM, trim: WOOD, side: 'A59F93', cope: '6B675D', win: { trim: 0, depth: 0.12, sashCol: WOOD, sill: false, cover: 0 } }), f = h.street(3), L = f.L, P = [[0, 0.3], [0.86, 1.12], [L - 1.12, L - 0.86], [L - 0.3, L]];
  f.bank(1.28, L - 1.28, 31.72, 33.6, 5, { t: 0.2, frame: 0, d: 0.06, c: WOOD, n: 2 }); f.wall(mid, TOP);
  f.store(0.35, L - 0.35, 27.05, 30.15, { trade: 'cafe', name: 'Caffè Roma', frame: '3B3D3A' }); f.pane(0.55, 2.7, 27.55, 30.05, { n: 2 }); f.porch(3.0, 4.35, 30.05, { b0: 3.1, b1: 4.25, r: 0.7, doors: 2, sill: 0.5 }); f.pane(4.65, 6.55, 27.55, 30.05, { n: 2 }); f.pane(6.85, L - 0.55, 27.55, 30.05, { n: 2 }); f.wall(foot, mid); for (const x of [0.05, 2.75, 4.4, 6.6, L - 0.45]) f.box(x, x + (x > 1 && x < 8 ? 0.22 : 0.4), foot, 30.2, 0, 0.08, 'A3A99F');
  // from the bottom: sill, windows, a bold moulding, then fields of mustard, pale green and mustard again, a row of dark blocks between them
  f.box(0.3, L - 0.3, 31.32, 31.5, 0, 0.12, WOOD).box(1.12, L - 1.12, 31.56, 31.72, 0, 0.1, WOOD); f.box(1.12, L - 1.12, 33.62, 33.72, 0, 0.12, DEEP).box(1.12, L - 1.12, 33.72, 33.92, 0, 0.36, WOOD);
  for (const [a, b] of [[0.3, 0.86], [1.12, L - 1.12], [L - 0.86, L - 0.3]]) { f.box(a, b, 34.86, 35.3, 0, 0.02, MUST); if (b - a > 1) f.box(a, b, 33.95, 34.2, 0, 0.02, MUST); f.box(a, b, 34.74, 34.86, 0, 0.05, DEEP); if (!lod) for (let x = a + 0.06; x < b - 0.06; x += 0.115) f.box(x, x + 0.06, 34.75, 34.85, 0.05, 0.09, '8A6E58'); } if (lod < 2) for (let i = 1; i < 5; i++) { const x = 1.28 + (L - 2.56 + 0.2) * i / 5 - 0.1; f.box(x - 0.05, x + 0.05, 33.92, 35.3, 0, 0.05, WOOD); }
  f.box(0, L, 35.28, 35.5, 0, 0.12, WOOD); for (const [a, b] of P) { f.box(a, b, 31.1, 35.72, 0, 0.17, WOOD); if (lod < 2) f.box(a - 0.03, b + 0.03, 35.72, 35.82, 0, 0.21, shade(col(WOOD), 0.9)); }
  f.awning(0.2, L - 0.35, 31.02, 31.3, 0.8, BLACK, { val: 0.76 }); if (lod < 2) { f.text('CAFFÈ ROMA', L / 2 + 0.3, 30.48, 0.33, { face: 'sans', col: 'BDBBB4', on: BLACK, d: 0.84, max: 5.5 }); f.paint([['C98A34', [[1.55, 30.42], [1.95, 30.42], [2.02, 30.86], [1.48, 30.86]]], ['C98A34', [[2.02, 30.56], [2.16, 30.6], [2.16, 30.76], [2.01, 30.78]]], [BLACK, [[1.56, 30.8], [1.94, 30.8], [1.95, 30.83], [1.55, 30.83]]]], { d: 0.838 }); }
  caffe(h); return h.rest({ plain: true }).done();
}

// ---- 532: the white palazzo of 1915 with a loggia of five arches under a heavy cornice
export function loggia(r, lod) {
  const W = 'DAD3C5', LIGHT = 'E0DACD', SHADE = '968D69', AMBER = 'A58E5C', CLOTH = 'CDC2A2', BLACK = '2A2B2D', TILE_ = '55504C', foot = 25.4, mid = 30.6, M = 9.42;
  const h = new House(r, lod, { wall: W, trim: LIGHT, side: 'A69B8B', sideMat: MAT.BRICK, cope: LIGHT, win: { trim: 0, depth: 0.22, sashCol: '8C8D78', sill: false, cover: 1, n: 3, stile: 0.07 } }), f = h.street(2), L = f.L, open = [[0, 3.0], [-3.35, 2.5], [3.35, 2.5], [-6.38, 2.35], [6.38, 2.35]], posts = [-7.98, -4.9, -1.8, 1.8, 4.9, 7.98];

  // ---- the arches with deep sides, wide windows below them, a band of amber lights over the shop
  for (const [m, w] of open) { f.win(M + m - w / 2, M + m + w / 2, 36.97, 39.47, lod === 2 ? { seg: 1.1, depth: 0.4 } : { arch: true, spring: 38.33, depth: 0.75, rays: 3, trim: 0.13, proj: 0.07, trimCol: LIGHT }); f.win(M + m - w / 2 - 0.04, M + m + w / 2 + 0.04, 33.72, 35.92); }
  f.wall(mid, 41.7, { capped: true });
  f.store(0.5, L - 0.35, 26.2, 30.5, { trade: 'pizza', name: 'Flour + Water Pizzeria', frame: '33332F' }); f.entry(0.75, 2.0, 29.2, { r: 0.9, col: '4A4436', step: 0.12 }); f.pane(2.4, 5.9, 26.75, 29.3, { n: 3 }); f.pane(6.5, 9.6, 26.75, 29.3, { n: 3 }); f.porch(9.95, 11.75, 29.3, { b0: 10.1, b1: 11.6, r: 0.8, doors: 2, sill: 0.55 }); f.pane(12.1, 15.1, 26.75, 29.3, { n: 3 }); f.pane(15.4, 18.35, 26.75, 29.3, { n: 3 }); f.wall(foot, mid, { capped: true });

  // ---- mouldings from the street upwards
  if (lod < 2) { const ledge = (y, a, k) => h.belt(f.line(), y, a.map(p => [p[0] * k, p[1]]), LIGHT), PR = [[0, -0.16], [0.4, -0.14], [0.55, -0.05], [0.8, -0.02], [1, 0.02], [1, 0.08], [0, 0.14]]; ledge(30.78, PR, 0.55); ledge(32.7, PR.map(p => [p[0], p[1] * 0.7]), 0.22); ledge(33.55, PR, 0.6); ledge(36.1, PR.map(p => [p[0], p[1] * 0.6]), 0.16); ledge(36.86, PR.map(p => [p[0], p[1] * 0.7]), 0.24); ledge(39.68, PR.map(p => [p[0], p[1] * 0.75]), 0.18); } else for (const [y, o] of [[30.78, 0.5], [32.7, 0.2], [33.55, 0.52], [36.1, 0.14], [36.86, 0.22], [39.68, 0.16]]) f.box(0, L, y - 0.12, y + 0.1, 0, o, LIGHT, MAT.TRIM, 'FTB');
  f.box(0.4, L - 0.4, 30.98, 32.4, 0, 0.03, AMBER, MAT.TRIM, lod ? 'F' : null); if (lod < 2) { const n = 26; for (let i = 0; i <= n; i++) { const x = 0.4 + (L - 0.8) * i / n; f.box(x - 0.03, x + 0.03, 30.98, 32.4, 0.03, 0.06, i % 5 ? '8A7A58' : LIGHT, MAT.TRIM, lod ? 'F' : 'FLR'); } f.box(0.4, L - 0.4, 31.62, 31.68, 0.03, 0.06, '8A7A58', MAT.TRIM, lod ? 'F' : 'FTB'); }
  for (const m of posts) { pilaster(f, M + m, Math.abs(m) > 7 ? 0.7 : 0.52, 33.7, 36.0, { d: 0.12, c: W, order: 'plain', cap: 0.16, base: 0.12 }); pilaster(f, M + m, Math.abs(m) > 7 ? 0.62 : 0.48, 36.98, 38.42, { d: 0.12, c: LIGHT, order: 'plain', cap: 0.2, base: 0.12 }); if (lod < 2) f.paint([[SHADE, [[M + m, 38.62], [M + m + 0.2, 39.22], [M + m - 0.2, 39.22]]], [W, [[M + m, 38.75], [M + m + 0.12, 39.15], [M + m - 0.12, 39.15]]]], { d: 0.012, mat: MAT.TRIM }); }
  // a lattice of crosses, scrolls side by side, a cornice under dark tiles
  f.box(0, L, 40.3, 40.62, 0, 0.012, lod ? shade(col(W), 0.8) : shade(col(W), 0.62), MAT.TRIM, 'F'); f.box(0, L, 40.26, 40.31, 0, 0.07, LIGHT).box(0, L, 40.6, 40.66, 0, 0.09, LIGHT); if (!lod) { const n = 58, e = L / n; irons(f, Array.from({ length: n }, (_, i) => [[i * e, 40.31, (i + 1) * e, 40.6], [i * e, 40.6, (i + 1) * e, 40.31]]).flat(), { d: 0.04, r: 0.022, c: LIGHT }); }
  { const n = 33; for (let i = 0; i < n; i++) scroll(f, L * (i + 0.5) / n, 41.3, 0.3, 0.62, 0.72, LIGHT); } const line = f.line(), Q = [off(f, L, 0), off(f, 0, 0)]; h.pen(MAT.TRIM, LIGHT, 3); sweep(h.g, line, lod > 1 ? [[0, 41.3], [0.98, 41.32], [0.98, 41.52]] : [[0, 41.28], [0.84, 41.3], [0.86, 41.38], [0.95, 41.4], [0.98, 41.52]], { y: h.y(0) }); h.pen(MAT.ROOF_TILE, TILE_, 3, 2); sweep(h.g, line, [[1.0, 41.52], [1.01, 41.57], [0, 41.86]], { y: h.y(0) });
  if (!lod) { h.pen(MAT.TRIM, TILE_, 3); const { F: E } = f.at(L / 2); for (let i = 0; i < 80; i++) { const s = L * (i + 0.5) / 80; bar(h.g, E.p(s, h.y(41.57), 1.03), E.p(s, h.y(41.7), 0.55), 0.045, 5); } }
  // the raised middle with its end posts, a post at the corner, the flagpole
  const [a, b] = [6.9, 11.6]; h.free(Q).wall(41.6, [[0, 41.9], [a, 41.9], [a, 42.5], [b, 42.5], [b, 41.9], [L, 41.9]], { mat: MAT.STUCCO, col: W, cope: LIGHT }); for (const [p, q, y] of [[a - 0.05, a + 0.5, 42.78], [b - 0.5, b + 0.05, 42.78], [L - 0.7, L, 42.2], [0, 0.6, 42.2]]) { f.box(p, q, 41.7, y, -0.4, 0.1, W, MAT.STUCCO, 'FLRT'); f.box(p - 0.06, q + 0.06, y, y + 0.14, -0.46, 0.16, LIGHT, MAT.TRIM, 'FLRTB'); } { const p = off(f, 9.6, -0.35), n = [10, 6, 4][lod]; h.pen(MAT.METAL, 'E4E2DC', 3); bar(h.g, [p[0], h.y(41.6), p[1]], [p[0], h.y(45.6), p[1]], 0.075, n); bar(h.g, [p[0], h.y(45.6), p[1]], [p[0], h.y(49.3), p[1]], 0.05, n); if (!lod) bar(h.g, [p[0], h.y(49.3), p[1]], [p[0], h.y(49.45), p[1]], 0.1, 10); }
  // the white end of the front on the brick side wall over the lower neighbour
  { const E = h.face(h.P(1), h.P(2)); h.pen(MAT.STUCCO, W, 3); E.box(E.L - 1.05, E.L, h.y(35.0), h.y(42.0), 0, 0.03, 'FL'); }

  // ---- cream cloth over the panes, its black edge with the name
  for (const [p, q] of [[6.35, 12.2], [12.3, 18.45]]) { f.awning(p, q, 29.95, 30.6, 1.1, CLOTH, { val: 0 }); fringe(f, p, q, 29.12, 29.96, 1.13, BLACK); if (lod < 2) f.text(p < 7 ? 'FLOUR + WATER' : 'PIZZERIA', (p + q) / 2, 29.38, 0.36, { face: 'serif', col: 'D8CDA8', on: BLACK, d: 1.14, max: 4.6 }); }
  arcade(h); return h.rest({ plain: true }).done();
}

// ---- 546 to 548: one storey with a bay over the nail salon
// A round canopy of cloth over a door: a dome on a straight apron, a cook's hat in a ring on its front
function dome(u, x, a, out, c) {
  const h = u.h, lod = h.lod, T = Math.PI / 180, ang = lod > 1 ? [0, 45, 135, 180] : lod ? [0, 35, 72, 108, 145, 180] : [0, 18, 36, 54, 72, 108, 126, 144, 162, 180], arc = ang.map(q => off(u, x + a * Math.cos(q * T), 0.02 + out * Math.sin(q * T))), all = [[0, 27.42], [0, 28.45], [-0.07, 28.74], [-0.2, 28.97], [-0.42, 29.15], [-0.68, 29.26], [-0.95, 29.3]], P = lod ? [all[0], all[1], all[3], all[6]] : all;
  h.pen(MAT.CLOTH, c, 7, 0, 0xff, 0); sweep(h.g, arc, P, { y: h.y(0), ends: false }); if (lod > 1) return; h.pen(MAT.CLOTH, shade(col(c), 0.6), 7, 0, 0xff, 0); sweep(h.g, arc, [...P].reverse().map(([d, y]) => [d - 0.015, y - 0.015]), { y: h.y(0), ends: false });
  const i = ang.indexOf(108), k = h.free([arc[i - 1], arc[i]]), m = k.L / 2, W = 'D8DAD6'; k.paint([[W, disc(m, 27.93, 0.29, 18)], [c, disc(m, 27.93, 0.262, 18)], [W, [[m - 0.1, 27.8], [m + 0.1, 27.8], [m + 0.1, 27.88], [m - 0.1, 27.88]]], [W, [[m - 0.1, 27.9], [m + 0.1, 27.9], [m + 0.13, 28.0], [m + 0.07, 28.07], [m, 28.1], [m - 0.07, 28.07], [m - 0.13, 28.0]]]], { d: 0.008, mat: MAT.CLOTH });
}

export function nails(r, lod) {
  const W = 'D9D3C6', TRIM = 'E4E0D6', WINE = '6E3440', foot = 25.0, mid = 29.72, TOP = 34.2;
  const h = new House(r, lod, { wall: W, trim: TRIM, side: 'CFC9BC', cope: 'C3BDB0', win: { trim: 0.08, trimCol: TRIM, depth: 0.1, n: DH, sashCol: 'DEDAD0', sill: { out: 0.09, h: 0.1, w: 0.06, col: TRIM }, cover: 2 } }), f = h.street(5, 9, [h.P(5), h.P(10)]), L = f.L, Y = [[31.05, 33.65]];
  f.bay({ x: 4.55, w: 2.76, d: 1.08, k: 0.78, y0: 29.92, y1: TOP, ys: Y, front: [0.86], side: 0.72, foot: 0.18, full: true }); f.win(1.25, 2.25, ...Y[0]); f.wall(mid, TOP); h.crown(f.line(), TOP + 0.02, 'mould', { c: TRIM, size: 1.1 }); f.strip(30.5, TRIM, 1);
  f.shops(0.25, L - 0.2, 29.0, [{ w: 4.6, name: 'LV Nail Spa', trade: 'nails', no: '546', look: { fam: 'alu', frame: 'C9C6BE', ...NONE, door: 0.55 } }, { gap: 0.25 }, { door: 1, w: 1.5, r: 0.8, col: '5A3430' }]); f.wall(foot, mid); for (const [a, b, t] of [[0.2, 3.35, 'LV Nail Spa'], [3.6, L - 0.2, 'Manicure']]) f.awning(a, b, 28.72, 29.7, 1.9, WINE, { kind: 'dome', val: 0.24, words: t, face: 'script', ink: 'E8DCC4' });
  f.blade(0.42, 31.0, 33.0, 0.25, 1.35, 'E3E0D6', [['NAIL', 1.42, 0.3, {}], ['SPA', 0.98, 0.3, {}], ['MANICURE', 0.5, 0.15, { col: '6E3440' }], ['WAXING', 0.22, 0.15, { col: '6E3440' }]], { t: 0.09, col: '4A4A50', edge: '9A9994', glow: 0.35 });
  // its other front, on Union Street: slate blue, one floor with two bays over a restaurant with a round black canopy
  const BLUE = '686F75', RED = '86383C', u = h.street(16), up = { d: 0.74, y0: 29.15, y1: 33.95, ys: [[30.2, 32.3]], full: true, col: BLUE };
  u.bay({ ...up, x: 2.06, w: 2.3, k: 0.55, front: [0.86], side: 0.6 }); u.bay({ ...up, x: 5.32, w: 2.6, k: 0.58, front: [0.94], side: 0.62 }); u.wall(28.9, 33.95, { col: BLUE }); u.pipe(6.72, 27.95, 33.9, 'C4C8C8', 0.035, 0.07);
  u.store(4.36, 6.1, 25.0, 28.2, { trade: 'restaurant', frame: RED }); u.pane(4.5, 5.96, 25.75, 27.7, { n: 1 }); u.store(0.35, 1.95, 25.0, 28.2, { trade: 'restaurant', frame: RED }); u.pane(0.5, 1.8, 25.75, 27.7, { n: 1 }); u.entry(2.42, 3.98, 27.55, { doors: 2, r: 0.55, col: RED, step: 0.08 }); u.wall(24.2, 28.9, { col: BLUE });
  dome(u, 3.2, 1.0, 0.96, '2B3034');
  return h.rest({ plain: true }).done();
}

// ---- 552 to 566: the pink house of 1909, made streamlined later: ribs of green round its head, brown reliefs between its windows
