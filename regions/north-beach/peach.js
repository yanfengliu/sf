// 1600 to 1612 Stockton Street and 576 to 598 Union Street, 1927: the peach-coloured house at the north-east corner. Twin windows two storeys high under flat pointed arches, a table of little arches below the cornice,
// round-cornered shop openings with tracery, a pointed doorway of five steps; a hat shop, an Italian restaurant with a black fork at its corner, a nail salon, an ice-cream parlour.
// One front runs round the corner: x counts from the north end on Stockton Street, U(x) from the corner eastwards on Union Street. Heights: laser points and the photographs of 2016 in notes.md.
import { House, MAT, bar, blocks, col, shade, sweep } from './hand.js';
import { DH, arched, faces, off } from './bits.js';
import { bands, headed, pendants, pointed, rounded, tracery, tudor } from './joinery.js';
import { irons, spot, turned } from './orders.js';
import { disc, mural, stroke } from './mural.js';

const leaf = (x, y, a, l, w = 0.32) => { const u = Math.cos(a) * l, v = Math.sin(a) * l; return [[x, y], [x + u * 0.45 - v * w, y + v * 0.45 + u * w], [x + u, y + v], [x + u * 0.45 + v * w, y + v * 0.45 - u * w]]; };
const sun = (x, y, r) => [['D6A437', Array.from({ length: 28 }, (_, i) => { const t = i / 28 * 6.28319, q = i % 2 ? r * 0.66 : r; return [x + Math.cos(t) * q, y + Math.sin(t) * q]; }), 3], ['5C3C23', disc(x, y, r * 0.42, 10), 4]];
const grapes = (x, y, s) => [[0, 0], [1, 0], [2, 0], [0.5, -0.85], [1.5, -0.85], [1, -1.7]].map(([a, b], i) => [i % 2 ? '7B5D94' : '8E74A6', disc(x + a * s, y + b * s, s * 0.56, 7), 4]);
// Beside the doors of the restaurant: hills, a slanting stream of sky, vines and sunflowers
const garden = x => [['9FBACB', [[x + 0.1, 26.0], [x + 1.5, 28.0], [x + 2.5, 28.0], [x + 1.1, 26.05]], 0], ['8B9A5C', [[x + 0.5, 26.0], [x + 0.7, 26.35], [x + 1.4, 26.6], [x + 2.2, 26.4], [x + 3.1, 26.8], [x + 4.0, 26.5], [x + 4.6, 26.75], [x + 4.55, 26.1]], 1], ['6B7F48', [[x + 1.7, 26.04], [x + 2.4, 26.5], [x + 3.3, 26.35], [x + 3.9, 26.08]], 2],
  ['66804A', stroke([[x + 1.0, 26.5], [x + 1.6, 27.2], [x + 2.5, 27.45], [x + 3.4, 27.75], [x + 4.2, 27.7]], 0.05), 2], ...[[1.2, 26.8, 2.2], [1.7, 27.3, 1.9], [2.1, 27.35, -1.2], [2.8, 27.55, 1.4], [3.2, 27.65, -1.4], [3.7, 27.7, 2.0], [4.3, 27.2, 0.6], [3.9, 26.9, 2.6], [2.6, 26.7, 2.4]].map(([a, y, t]) => ['5F7C44', leaf(x + a, y, t, 0.34), 3]),
  ...sun(x + 4.05, 27.72, 0.3), ...sun(x + 1.95, 27.0, 0.2), ...sun(x + 2.65, 27.12, 0.22), ...sun(x + 3.3, 27.05, 0.25), ...sun(x + 4.25, 26.95, 0.2), ...sun(x + 1.5, 26.72, 0.15), ...sun(x + 2.3, 26.62, 0.16), ...grapes(x + 2.35, 27.72, 0.075), ...grapes(x + 3.5, 27.45, 0.08), ...grapes(x + 1.15, 27.45, 0.07),
  ['D9CBB0', [[x + 3.7, 26.2], [x + 4.3, 26.2], [x + 4.4, 26.42], [x + 3.6, 26.42]], 4], ['B4523B', disc(x + 3.85, 26.47, 0.09, 8), 5], ['C98B3C', disc(x + 4.03, 26.5, 0.1, 8), 5], ['A6413A', disc(x + 4.2, 26.47, 0.085, 8), 5]];

export function acqua(r, lod) {
  const PEACH = 'C8AC99', LIGHT = 'CDB6A6', RUST = '8A5F54', DEEP = '63525A', OCHRE = 'AE8860', FAR = 'AE8F7D', STEP = '9C7058', ROLL = '855546', GROOVE = 'B29C86', SLATE = '42464A', ORANGE = 'C46C4A', VAL = 'A5402E', TERRA = 'B26C4E', BLACK = '232427', RED = 'A23A3C', CREAM = 'CFC4A8', mid = 32.12, W = 2.4, near = lod < 2;
  const h = new House(r, lod, { wall: PEACH, trim: RUST, mat: MAT.STUCCO, side: 'B99E90', cope: 'C2A698', floors: [28.6, 32.4, 35.7], win: { trim: 0, sill: false, sashCol: '7C5650', depth: 0.06 } }), f = h.street(0, 1), C = f.spans()[0][1], L = f.L, U = x => C + x, all = f.line();
  // what stands behind an opening, d metres deep: a front of its own; from far away it lies flat on the closed wall
  const back = (a, b, d) => h.free([off(f, b, near ? -d : 0.02), off(f, a, near ? -d : 0.02)]);

  // ---- eleven twin windows over two storeys, their fields of ochre between them; two on Union Street have shutters of slats
  const mids = [3.05, 6.9, 10.87, 14.6, 19.1, ...[2.6, 5.9, 10.07, 13.75, 17.95, 22.25].map(U)], A = [[0.17, 1.0], [1.4, 2.23]];
  for (const m of mids) headed(f, tudor(m - W / 2, m + W / 2, 37.08, 0.55, 20, lod ? 3 : 7), 32.42, 0.3, RUST); f.wall(mid, 39.4, { capped: true });
  mids.forEach((m, i) => {
    const q = back(m - W / 2, m + W / 2, 0.3), slats = i > 8, low = slats ? 32.9 : 32.5, high = slats ? 35.1 : 34.26;
    for (const [a, b] of A) { if (!slats) q.win(a, b, 35.8, near ? 37.62 : 37.45, near ? arched(lod, b - a, 37.62, { n: DH }) : {}); q.win(a, b, low, high, { n: DH }); }
    q.wall(32.42, near ? 37.9 : 37.6, { col: near ? OCHRE : RUST, mat: MAT.TRIM, capped: true }); if (near) q.box(0.17, W - 0.17, 37.21, 37.88, 0, 0.004, 'C2A38C', MAT.STUCCO, 'F'); if (!near) { q.box(0.1, W - 0.1, high + 0.05, slats ? 37.2 : 35.5, 0, 0.012, slats ? 'B3A48E' : OCHRE, MAT.TRIM, 'F'); return; }
    for (const [a, b, d] of [[0, 0.17, 0.05], [W - 0.17, W, 0.05], [1.0, 1.4, 0.09]]) q.box(a, b, 32.42, 37.1, 0, d, RUST); q.box(0.17, W - 0.17, high, high + 0.1, 0, 0.05, RUST);
    if (slats) for (const [a, b] of A) { q.box(a, b, 35.2, 37.3, 0, 0.03, CREAM, MAT.TRIM, 'F'); if (!lod) for (let k = 0; k < 16; k++) q.box(a, b, 35.25 + k * 0.128, 35.29 + k * 0.128, 0.03, 0.034, '8F836C', MAT.TRIM, 'F'); }
    else { q.box(0, W, 35.58, 35.76, 0, 0.13, RUST); for (const [a, b] of A) { if (lod) q.box(a, b, 35.42, 35.58, 0, 0.03, RUST, MAT.TRIM, 'F'); else pendants(q, a, b, 35.36, 0.22, 3, { t: 0.036, d: 0.05, drop: 0.17, c: RUST }); } }
    if (!lod) { for (const [a, b] of A) q.mould(q.arc(a - 0.06, b + 0.06, 37.205, 0.475), 0.06, 0.05, RUST); q.paint([[0, 0.065], [0.065, 0], [0, -0.065], [-0.065, 0]].map(([a, b]) => ['96685A', disc(W / 2 + a, 37.5 + b, 0.062, 8)]), { d: 0.012, mat: MAT.TRIM }); }
  });

  // ---- mouldings: two steps and a red roll over the shops, the table of arches, a dark band with teeth, the cornice, a light parapet whose back slopes down to the roof
  bands(h, all, [[STEP, [[0, 31.72], [0.05, 31.73], [0.05, 31.9], [0.1, 31.92], [0.1, 32.13]]], [RUST, [[0, 32.12], [0.09, 32.13], [0.17, 32.22], [0.19, 32.32], [0.19, 32.38], [0, 32.42]]], [DEEP, [[0, 38.7], [0.1, 38.71], [0.1, 38.95], [0.36, 38.98]]], [RUST, [[0.36, 38.98], [0.42, 39.06], [0.52, 39.1], [0.56, 39.2], [0.56, 39.34], [0, 39.42]]], [LIGHT, [[0, 39.4], [0.02, 39.58], [0.1, 39.78], [0.1, 40.1], [0.14, 40.12], [0.14, 40.18], [-0.08, 40.2], [-0.55, 39.42]]]]);
  for (const [a, b, n] of [[0, C, 36], [C, L, 43]]) pendants(f, a, b, 38.24, 0.4, n, { t: 0.07, d: 0.08, drop: 0.3, c: RUST, far: FAR }); if (!lod) for (let y = 32.95; y < 38; y += 0.57) for (const [a, b] of [0, ...mids.flatMap(m => [m - W / 2, m + W / 2]), L].reduce((l, v, i, q) => i % 2 ? [...l, [q[i - 1], v]] : l, [])) for (const [u, v] of a < C && b > C ? [[a, C], [C, b]] : [[a, b]]) f.box(u, v, y, y + 0.014, 0, 0.002, 'AD9484', MAT.STUCCO, 'F'); if (!lod) blocks(h.g, all, { every: 0.2, w: 0.1, h: 0.12, d: 0.15, y: h.y(38.93), off: 0.1, col: col(RUST), mat: MAT.TRIM });

  // ---- openings of the ground floor
  const cut = (a, b, y0, y1, d, c = RUST, e = 0.6) => headed(f, rounded(a, b, y1, e, lod ? 3 : 6), y0, d, c), hats = [[0.63, 4.88], [5.3, 10.2]], door = k => pointed(10.8 + k, 14.3 - k, 28.6, 30.44 - k * 1.05, lod ? 5 : 11), tops = [[14.6, 21.25, 28.9, 30.5, 15], [U(0.48), U(4.45), 28.9, 30.55, 7], [U(4.8), U(7.0), 28.75, 30.55, 3], [U(8.95), U(11.2), 28.75, 30.55, 3], [U(12.6), U(14.9), 29.36, 30.95, 3], [U(16.35), U(19.9), 29.3, 30.95, 7]];
  for (const [a, b] of hats) cut(a, b, 24.8, 30.56, 0.4, 'AF8F80', 0.65); headed(f, door(0), 24.8, 0.02, ROLL); for (const [a, b, y0, y1] of tops) cut(a, b, y0, y1, 0.22);
  // the restaurant round the corner: windows over a foot of red tiles, doors, words on the plaster and a painted garden
  f.store(14.7, 21.1, 25.2, 28.6, { trade: 'restaurant', name: 'Acquolina', frame: RUST }); f.pane(14.9, 21.0, 26.38, 28.3, { bars: [17.7, 20.0], t: 0.12, z: 0.2 });
  f.store(U(0.5), U(4.5), 25.1, 28.6, { trade: 'restaurant', name: 'Acquolina', frame: RUST }); f.pane(U(0.5), U(1.75), 26.1, 27.25); f.pane(U(1.9), U(3.25), 25.18, 27.25, { n: 2, door: 2, rim: 0.1, z: 0.3 }); f.pane(U(3.4), U(4.45), 26.15, 27.25); f.entry(U(5.35), U(6.12), 27.5, { r: 0.35, col: '3A2C26', step: 0.05 }); mural(f, garden(U(6.35)), { big: 0.5 });
  f.win(U(12.62), U(14.88), 26.78, 28.05, { n: 3, sashCol: RUST, depth: 0.12, cover: 2 });
  f.store(U(16.2), U(20.3), 26.45, 28.85, { trade: 'nails', name: 'San Zen Nails', frame: '5A4038' }); f.pane(U(16.25), U(18.3), 26.95, 28.8); f.porch(U(18.5), U(20.2), 28.8, { doors: 1, r: 0.6, b0: U(18.8), b1: U(19.9), sill: 0.45 });
  f.store(U(21.15), U(25.35), 26.9, 29.2, { trade: 'icecream', name: 'Gelato Classico', frame: '4A3A34' }); f.pane(U(21.2), U(22.7), 27.35, 29.1); f.porch(U(22.85), U(24.1), 29.1, { doors: 1, r: 0.5, b0: U(23.0), b1: U(23.95), sill: 0.45 }); f.pane(U(24.25), U(25.3), 27.35, 29.1);
  f.wall(23.4, mid, { capped: true });

  // the hat shop: slate frames, a row of narrow arched lights, gilt names
  hats.forEach(([a, b], i) => {
    const q = back(a, b, 0.4), w = b - a, n = Math.round(w / 0.6); q.store(0, w, 25.7, 30.5, { trade: 'clothes', name: 'Goorin Bros. Hat Shop', frame: SLATE });
    q.pane(0.08, w - 0.08, 29.0, near ? 30.5 : 30.35, { rim: 0.03, over: true, z: 0.08 }); if (i) { q.pane(0.08, 1.62, 26.25, 28.56); q.porch(1.75, 3.7, 28.56, { b0: 2.1, b1: 3.35, r: 0.9, doors: 1, sill: 0.45 }); q.pane(3.85, w - 0.08, 26.25, 28.56); } else q.pane(0.08, w - 0.08, 26.25, 28.56, { n: 2 });
    q.wall(24.8, near ? 30.56 : 30.45, { col: SLATE, mat: MAT.TRIM, capped: true }); if (!near) return; tracery(q, 0.08, w - 0.08, 30.56, 30.16, 29.0, n, { t: 0.08, d: 0.05, c: SLATE }); f.box(a, b, 24.8, Math.max(f.low(a), f.low(b)) + 0.03, -0.4, 0, 'A9A59B', MAT.CONCRETE, 'FT');
    q.text(i ? 'CUSTOM  HAT  SHOP' : 'GOORIN  BROS.', w / 2, 28.68, 0.2, { face: 'serif', how: 'gold', bold: 0.3, col: 'BB9C60', on: SLATE, d: 0.012, max: w * 0.8 });
  });
  // the doorway: five steps of plaster, each deeper than the one before
  { const ring = (k, w, d, d0, c, y0 = 24.9, y1 = null) => { const g = door(k); if (!y1) return f.mould([[g[0][0], y0], ...g, [g.at(-1)[0], y0]], w, d, c, { d0, mat: MAT.STUCCO }); for (const [p, s] of [[g[0][0], 1], [g.at(-1)[0], -1]]) f.box(Math.min(p - s * 0.03, p + s * (w + 0.03)), Math.max(p - s * 0.03, p + s * (w + 0.03)), y0, y1, d0, d, c, MAT.STUCCO, 'FLRTB'); };
    if (near) { for (const [k, w, d] of [[0, 0.2, 0.03], [0.34, 0.2, -0.22], [0.68, 0.22, -0.46]]) { ring(k, w, d, d - 0.3, ROLL); if (k < 0.6) ring(k + w, 0.14, d - 0.17, d - 0.4, GROOVE); if (!lod) for (const y of [28.3, 28.56]) ring(k, w, d + 0.035, d - 0.05, ROLL, y, y + 0.13); } } else f.box(10.95, 14.15, 24.9, 30.1, 0, 0.012, 'A07F6C', MAT.TRIM, 'F');
    const a = 11.7, q = back(a, 13.4, 0.8), y = f.low(12.5) + 0.16; q.door(0.27, 1.43, y, 28.05, { col: '5E3B34', glass: true, n: 2, nx: 1, ny: 4, stile: 0.09 }); q.win(0.27, 1.43, 28.2, 29.2, near ? arched(lod, 1.16, 29.2, {}) : {}); q.wall(24.8, 29.6, { col: '8C7063', capped: true }); if (near) f.box(a, 13.4, 24.8, y, -0.8, -0.1, 'A9A59B', MAT.CONCRETE, 'FT'); }
  // the rows of arched lights over the shops
  tops.forEach(([a, b, y0, y1, n], i) => {
    const q = back(a, b, 0.22), w = b - a, t = n > 3 ? 0.085 : 0.12, e = w / n; q.store(0, w, y0, y1, { trade: i < 4 ? 'restaurant' : 'nails', frame: RUST }); q.pane(0.02, w - 0.02, y0 + 0.02, near ? y1 - 0.03 : y1 - 0.12, { rim: 0.03, over: true, z: 0.08, clear: i > 3 ? 2 : undefined }); q.wall(y0, near ? y1 : y1 - 0.08, { col: RUST, mat: MAT.TRIM, capped: true });
    if (near) tracery(q, 0, w, y1, y1 - (e - t) / 2 - 0.03, y0, n, { t, d: 0.05, c: RUST }); if (i === 5) q.box(e * 1 + 0.03, e * 5 - 0.03, y0, y1 - 0.25, 0, 0.025, PEACH, MAT.TRIM, 'F'); if (i && near) f.box(a - 0.07, b + 0.07, y0 - 0.14, y0, 0, 0.13, RUST, MAT.TRIM, lod ? 'FT' : 'FLRTB');
  });

  // ---- what hangs on the walls of the restaurant
  f.box(14.5, 21.35, 28.72, 28.9, 0, 0.1, LIGHT); f.box(14.7, 21.2, 24.5, 26.3, 0, 0.035, TERRA, MAT.TILE); for (const [a, b] of [[0.3, 1.86], [3.28, 4.56]]) f.box(U(a), U(b), 24.5, 26.04, 0, 0.035, TERRA, MAT.TILE);
  f.awning(14.55, 21.35, 28.32, 28.72, 1.15, ORANGE, { val: 0.32, edge: VAL }); if (!lod) for (const x of [14.9, 15.15, 16.4, 17.6, 18.8, 20.0, 20.9, 21.1]) f.box(x - 0.03, x + 0.03, 28.72, 28.9, 0.1, 0.16, BLACK, MAT.METAL); f.awning(U(1.0), U(5.6), 27.9, 28.62, 1.4, ORANGE, { val: 0.3, edge: VAL }); f.awning(U(5.8), U(10.2), 27.9, 28.62, 1.4, ORANGE, { val: 0.3, edge: VAL });
  if (near) for (const [t, x, y, d, face] of [['RISTORANTE', 16.3, 28.08, 1.22, 'sans'], ['ACQUOLINA', 18.35, 28.08, 1.22, 'serif'], ['PIZZA', 20.35, 28.08, 1.22, 'sans'], ['PIZZA', U(1.75), 27.67, 1.47, 'sans'], ['RISTORANTE', U(3.9), 27.67, 1.47, 'sans'], ['WINE  BAR', U(8.0), 27.67, 1.47, 'sans']]) f.text(t, x, y, 0.19, { face, col: 'F0E9DC', on: VAL, d, bold: 0.45 });
  f.board(U(0.36), U(5.02), 27.32, 28.06, '7C3A33', [['ACQUOLINA', U(2.7), 27.74, 0.2, { face: 'serif', col: 'E6DFD0', track: 0.12 }], ['RISTORANTE', U(2.7), 27.42, 0.17, { face: 'serif', col: 'E6DFD0' }]], { deep: 0.07 });
  f.box(U(12.6), U(14.9), 28.12, 29.22, 0, 0.012, OCHRE, MAT.STUCCO, 'F'); if (near) f.box(U(12.55), U(14.95), 26.66, 26.78, 0, 0.12, RUST);
  if (!lod) ['PASTA', 'PIZZA', 'INSALATA', 'PESCE', 'VINO', 'DOLCI'].forEach((t, i) => f.text(t, U(4.98), 27.12 - i * 0.2, 0.1, { face: 'hand', col: '8F6F5E', on: PEACH, max: 0.62 }));
  for (const x of [15.5, 17.4, 19.3, 21.0]) spot(f, x, 31.0, { out: 0.6 }); for (const [x, o] of [[0.25, 1.2], [1.25, 1.35]]) spot(f, U(x), 31.0, { out: o });
  // the fork stands a hand's breadth before the corner and looks down both streets
  if (near) { const [c, a, b] = [h.P(1), f.segs[0].f.n, f.segs.at(-1).f.n], n = [(a[0] + b[0]) * 0.7071, (a[1] + b[1]) * 0.7071], at = (d, e) => [c[0] + n[0] * d - n[1] * e, c[1] + n[1] * d + n[0] * e], Q = h.free([at(0.4, -0.4), at(0.4, 0.4)]), I = (list, r) => irons(Q, list, { d: 0, r, c: BLACK });
    I([[0.4, 28.5, 0.4, 28.82]], 0.055); I([[0.4, 28.82, 0.4, 29.8]], 0.036); I([[0.4, 29.8, 0.4, 30.1]], 0.05); I([[0.19, 30.12, 0.61, 30.12]], 0.036); I([0.2, 0.333, 0.467, 0.6].map(x => [x, 30.1, x, 30.78]), 0.02); h.pen(MAT.METAL, BLACK, 3); for (const y of [28.9, 29.7]) { const [p, q] = [at(0, 0), at(0.4, 0)]; bar(h.g, [p[0], h.y(y), p[1]], [q[0], h.y(y), q[1]], 0.018); } }
  // a mast with its black foot stands behind the parapet over the corner
  { const [u, v] = off(f, U(0.35), -0.3); h.pen(MAT.METAL, '8B898C', 3); bar(h.g, [u, h.y(39.3), v], [u, h.y(47.6), v], 0.045, near ? 6 : 3); if (near) { h.pen(MAT.METAL, BLACK, 3); bar(h.g, [u, h.y(39.3), v], [u, h.y(40.75), v], 0.075, 6); } }

  // ---- the nail salon and the ice-cream parlour
  const SIGN = { face: 'sans', col: 'F0E6DA', on: RED }; f.board(U(15.95), U(20.75), 28.88, 29.6, RED, [['SAN  ZEN', U(17.55), 29.08, 0.34, { ...SIGN, bold: 0.7 }], ['nails', U(19.75), 29.1, 0.26, SIGN]], { deep: 0.95, edge: RED });
  if (near) { const s = faces(f, U(15.95), 0, 0.95, 0.006)[1]; s.text('NAILS', 0.47, 29.27, 0.21, { ...SIGN, bold: 0.6, max: 0.8 }); s.text('WAXING', 0.47, 28.97, 0.16, { ...SIGN, max: 0.8 }); f.text('NAILS', U(17.27), 28.33, 0.17, { face: 'sans', how: 'neon', col: 'E8583A', on: '26282B', d: -0.09 }); if (!lod) f.mould(Array.from({ length: 25 }, (_, i) => { const t = i / 24 * 6.28319; return [U(17.27) + Math.sin(t) * 0.52, 28.42 + Math.cos(t) * 0.19]; }), 0.022, -0.075, '7C9BE8', { d0: -0.1, mat: MAT.NEON }); }
  { const [a, b, o] = [U(20.95), U(25.5), 1.1], line = [off(f, b, 0), off(f, b, o), off(f, a, o), off(f, a, 0)], k = 0.4; h.pen(MAT.CLOTH, RED, 7, 0, 0xff, 0); sweep(h.g, line, lod > 1 ? [[0, 28.95], [0, 30.7], [-k, 31.08]] : [[0, 28.95], [0, 30.58], [-0.05, 30.8], [-0.18, 30.98], [-k, 31.08]], { y: h.y(0), ends: false }); h.g.poly([[b - k, 0], [b - k, o - k], [a + k, o - k], [a + k, 0]].map(([x, d]) => { const p = off(f, x, d); return [p[0], h.y(31.08), p[1]]; }), [0, 1, 0], q => [q[0], q[2], 0, 0]);
    if (near) { const T = h.free([line[1], line[2]]), s = faces(f, a, 0, o, 0.006)[1], O = { face: 'script', col: 'F2E6DA', on: RED, d: 0.008 }; T.arcText('Gelato Classico', T.L / 2, 29.05, 1.15, 62, 0.36, O); T.text('Italian Ice Cream', T.L / 2, 29.45, 0.2, O); T.text('576  UNION', T.L / 2, 29.12, 0.12, { ...O, face: 'sans' });
      s.paint([['C9A16A', [[0.4, 29.95], [0.7, 29.95], [0.55, 29.2]]], ['D9A0A0', disc(0.55, 30.15, 0.24, 14)], ['E5B9B0', disc(0.48, 30.33, 0.15, 12)], ['C98A8C', disc(0.65, 30.3, 0.13, 10)]], { d: 0.008, mat: MAT.CLOTH }); }
    if (near) { const [u, v] = off(f, U(24.7), 0.5), y = f.low(U(24.7)), n = lod ? 7 : 14; turned(h, u, v, [[0.05, y], [0.09, y + 0.05], [0.24, y + 0.85], [0.27, y + 0.88], [0.27, y + 0.97], [0.2, y + 0.99]], n, 'C79A55'); for (const [e, w, z, q, c] of [[0.09, 0, 1.08, 0.17, 'E9E2D4'], [-0.1, 0.05, 1.08, 0.17, 'D79AA0'], [0, -0.02, 1.27, 0.16, '7A5140']]) turned(h, u + e, v + w, Array.from({ length: lod ? 4 : 7 }, (_, i, l) => { const t = (i / ((lod ? 4 : 7) - 1) - 0.5) * Math.PI; return [Math.max(0.004, Math.cos(t) * q), y + z + Math.sin(t) * q]; }), n, c); }
    f.paint([['3F73A8', [[U(24.32), 27.42], [U(25.22), 27.42], [U(25.22), 29.0], [U(24.32), 29.0]]], ['D7C39A', disc(U(24.6), 28.55, 0.2, 10)], ['D79AA0', disc(U(24.95), 28.4, 0.22, 10)], ['8A5A45', disc(U(24.68), 28.05, 0.21, 10)], ['E3DCCB', disc(U(24.98), 27.86, 0.19, 10)]], { d: -0.1, big: 0 }); }
  return h.rest({ plain: true }).done();
}
