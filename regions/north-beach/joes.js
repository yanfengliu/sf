// 601 Union Street, on the corner of Stockton Street across from the square: plain plaster of 1912 with narrow bays and a round corner, over a restaurant with yellow half-barrel awnings and a black band with chrome lines.
// As photographs of 2016 show it; sizes from the laser scan of 2023. What the pictures hide (the walls between the bays on Union Street, the south end on Stockton Street) follows from its neighbours. x: metres from the left end of a front as somebody sees it from the street; heights: metres above the sea.
import { House, MAT, bar, col, shade, sweep } from './hand.js';
import { DH, cook, faces, flight, ladder, landing, off, shrub, turn } from './bits.js';
import { disc } from './mural.js';

const CORNER = [851, 132, 0.1668]; // a frame of its own: x runs east along Union Street, z south along Stockton Street

export function joes(r, lod) {
  const WALL = 'BFB2A0', RIB = '94696A', FRAME = '634642', BLACK = '3B3836', CHROME = 'BDBBA2', GOLD = 'C09A52', PIER = 'A09483', GREY = '8F897D', IRON = 'C6B9A3', foot = 24.2, mid = 28.66, sill = 29.42, TOP = 37.46, Y = [[30.2, 32.16], [33.72, 35.66]], near = lod < 2;
  const h = new House(r, lod, { wall: WALL, trim: FRAME, side: 'B3A793', sideMat: MAT.SIDING, cope: 'A6A6A3', lip: 0.04, floors: [29.6, 33.1], win: { trim: 0.1, proj: 0.045, trimCol: FRAME, sashCol: FRAME, depth: 0.09, n: DH, sill: { out: 0.09, h: 0.07, w: 0.04, col: FRAME } } });
  const F = l => h.uv(l, CORNER), s = h.street(12), u = h.street(11), L = s.L, U = u.L, bay = { d: 0.68, k: 0.6, y0: sill, y1: TOP, ys: Y, full: true, side: 0.68 }, pair = { n: [{ w: 0.42, split: 0.5 }, { w: 0.58, split: 0.5 }] };

  // ---- two storeys of plaster with their bays, and the round corner between the two streets
  s.bay({ ...bay, x: 1.7, w: 2.66, front: [1.0] }).bay({ ...bay, x: 8.55, w: 2.35, front: [0.84] }).bay({ ...bay, x: 12.5, w: 2.4, front: [0.84] }); s.rows([4.15, 6.2], 0.84, Y).rows([15.8], 1.36, Y, pair); s.wall(sill, TOP, { to: 19.05 });
  u.bay({ ...bay, x: 8.95, w: 2.5, front: [0.94] }).bay({ ...bay, x: 13.05, w: 2.5, front: [0.94] }).bay({ ...bay, x: 19.55, w: 2.6, front: [0.98] }).bay({ ...bay, x: 24.5, w: 3.1, front: [1.36] }).bay({ ...bay, x: 33.5, w: 3.1, front: [1.3] });
  u.rows([3.55], 1.16, Y).rows([6.35, 27.55, 30.85], 0.84, Y).rows([16.3], 1.36, Y, pair).rows([21.95], 0.62, Y); u.wall(sill, TOP, { from: 2.1 });
  const T = F(turn(52.45, 0.85, 1.6, lod ? [-140.2, -122, -74, -45, -16, 32, 53.6] : [-140.2, -131, -122, -74, -59.5, -45, -30.5, -16, 32, 43, 53.6])), q = h.free(T), R = q.spans(), W = lod ? [1, 4] : [2, 7]; for (const i of W) q.rows([(R[i][0] + R[i][1]) / 2], 1.18, Y); q.wall(sill, TOP); h.flat(T, 37.0, 1, '8E8A82');
  // five ribs of rose plaster under the coping, a thin moulding below them, sills that run round bays and corner
  const lines = [s.line(0, 18.95), u.line(2.2, U), T];
  for (const l of lines) {
    h.pen(MAT.STUCCO, near ? RIB : '8C6666', 3); sweep(h.g, l, lod > 1 ? [[0.02, -0.27], [0.02, 0.27]] : lod ? [[0.008, -0.27], ...[0, 1, 2, 3, 4].flatMap(i => [[0.052, -0.216 + i * 0.108], [0.012, -0.162 + i * 0.108]])] : [[0, -0.27], ...[0, 1, 2, 3, 4].flatMap(i => [[0.038, -0.254 + i * 0.108], [0.055, -0.216 + i * 0.108], [0.038, -0.178 + i * 0.108], [0.008, -0.162 + i * 0.108]])], { y: h.y(36.66), ends: false });
    if (near) h.belt(l, 35.84, lod ? [[0, -0.03], [0.035, 0], [0, 0.03]] : [[0, -0.035], [0.035, -0.02], [0.04, 0.015], [0, 0.035]], 'A3968A');
  }
  if (!lod) for (const l of [...s.bays.map(b => b.P), ...u.bays.map(b => b.P), T]) for (const y of [Y[0][0], Y[1][0]]) h.belt(l, y - 0.06, [[0, -0.02], [0.03, -0.016], [0.034, 0.014], [0, 0.026]], '8B7468');

  // ---- the ground floor: tall dark windows between plaster piers, on Stockton Street a louvre and a service door at its upper end
  const eat = { trade: 'restaurant', name: "Original Joe's", frame: '2B2827' }, tall = (f, list, y0, o = {}) => { for (const [a, b] of list) { f.pane(a, b, y0, 28.5, { n: b - a > 1.5 ? 2 : 1, ...o }); f.box(a - 0.04, b + 0.04, foot, y0 - 0.02, 0, 0.03, '3E3B39', MAT.TRIM, lod ? 'F' : 'FLRT'); } };
  s.store(4.3, L - 0.15, 25.3, mid, eat); tall(s, [[4.4, 6.5], [6.92, 8.76], [9.17, 10.97], [11.33, 13.12], [14.9, 17.18]], 26.05); tall(s, [[18.4, L - 0.2]], 25.75); if (near) s.dark(0.75, 1.95, 27.05, 28.3); else s.box(0.75, 1.95, 27.05, 28.3, 0, 0.02, '6F695F', MAT.TRIM, 'F'); s.entry(2.5, 3.5, 27.95, { r: 0.12, col: 'A09483', step: 0.02 }); s.wall(foot, mid, { col: PIER });
  u.store(0.15, 22.6, 24.95, mid, eat); tall(u, [[0.2, 2.6], [3.0, 4.9], [5.3, 7.2], [7.6, 9.3], [9.7, 11.6], [12.0, 13.9], [14.3, 15.9], [16.2, 18.1], [18.5, 20.4], [20.7, 22.3]], 25.75); u.store(24.5, 27.3, 24.95, mid, eat); tall(u, [[24.7, 27.1]], 25.75);
  u.store(28.8, 31.2, 24.95, mid, eat); u.porch(28.9, 31.1, 28.2, { b0: 29.1, b1: 30.9, r: 0.55, doors: 2, sill: 0.4, col: '6A3E30' }); u.store(31.5, U - 0.2, 24.95, mid, eat); tall(u, [[31.7, U - 0.35]], 25.75, { n: 3 }); u.wall(foot, mid, { col: PIER }); u.wall(mid, sill, { from: 22.6, col: WALL });
  if (near) { const { F: G, s0, s1 } = s.at(0.75, 1.95); h.pen(MAT.METAL, '8E8679', 3); for (let i = 0; i < (lod ? 4 : 9); i++) { const y = 27.1 + (i + 0.5) * (lod ? 0.3 : 0.135); h.g.quad(G.p(s0, h.y(y - 0.05), 0.01), G.p(s1, h.y(y - 0.05), 0.01), G.p(s1, h.y(y + 0.05), -0.05), G.p(s0, h.y(y + 0.05), -0.05), [G.n[0] * 0.6, 0.8, G.n[1] * 0.6]); } }
  // the black band with its chrome lines from the south end round the corner to the middle of Union Street
  const D = lod ? [[0, mid], [0.12, mid + 0.02], [0.12, sill - 0.03], [0, sill]] : [[0, mid], [0.11, mid], [0.13, mid + 0.03], [0.13, sill - 0.05], [0.1, sill - 0.01], [0, sill]];
  for (const l of [[off(s, 18.95), off(s, 0)], T, [off(u, 22.6), off(u, 2.2)]]) { h.pen(MAT.METAL, near ? BLACK : '464340', 3); sweep(h.g, l, lod > 1 ? [[0.1, mid], [0.1, sill]] : D, { y: h.y(0), ends: l !== T }); if (near) for (const y of [28.98, 29.2]) { h.pen(MAT.METAL, CHROME, 3); sweep(h.g, l, lod ? [[0.124, y - 0.022], [0.124, y + 0.022]] : [[0.13, y - 0.018], [0.148, y], [0.13, y + 0.018]], { y: h.y(0), ends: false }); } }
  h.ceiling([...T].reverse(), mid, shade(col(BLACK), 0.8), MAT.METAL);

  // ---- awnings: yellow half barrels with a black hanging edge, black ones over the entrance on Union Street
  const gold = (f, a, b, words = []) => { f.awning(a, b, 27.96, 28.64, 0.92, GOLD, { kind: 'dome', val: 0.24, edge: '2D2926' }); if (near) for (const [t, x, w] of words) f.text(t, x, 27.77, 0.135, { face: 'cond', col: 'CDA44F', on: '2D2926', d: 0.958, max: w }); };
  gold(s, 8.0, 14.9, [['COCKTAIL LOUNGE', 9.4, 1.9], ['FINE ITALIAN FOOD', 11.6, 1.9], ['CHARCOAL BROILER', 13.75, 1.9]]); gold(s, 16.3, 18.95, [['SINCE 1937', 17.9, 1.2]]); gold(u, 2.9, 9.4, [['SINCE 1937', 3.75, 1.2], ['CHARCOAL BROILER', 8.2, 1.9]]); gold(u, 9.6, 16.0, [['FINE ITALIAN FOOD', 12.8, 1.9]]); gold(u, 16.1, 22.4, [['COCKTAIL LOUNGE', 19.25, 1.9]]);
  for (const [a, b, t] of [[24.5, 27.3], [28.75, 31.2, "Original Joe's"], [31.45, U - 0.15]]) { u.awning(a, b, 27.62, 28.98, 1.0, '302E30', { kind: 'dome', val: 0.2 }); if (t && near) u.text(t, (a + b) / 2, 27.47, 0.17, { face: 'script', col: 'D8C48C', on: '302E30', d: 1.038, max: b - a - 0.3 }); }

  // ---- fire escapes: two landings each, a stair between them, a ladder with its bow over the roof
  const stair = (f, a, b, left, right, c, top) => { const out = 1.2; for (const y of [29.74, 33.24]) landing(f, [[a, left], [a, out], [b, out], [b, right]], [[a, left], ...(left > 0.3 ? [[a + 0.5, 0.02]] : []), ...(right > 0.3 ? [[b - 0.5, 0.02]] : []), [b, right]], y, 0.92, c); const m = (a + b) / 2; flight(f, m + 0.9, 29.78, m - 0.9, 33.24, 0.66, 1.1, c); ladder(f, top, 33.3, 38.5, { c, d: 0.3, edge: TOP }); if (near) { const at = (x, y, d) => { const { F: G, s0 } = f.at(x); return G.p(s0, h.y(y), d); }; h.pen(MAT.METAL, c, 3); for (const y of [29.74, 33.24]) for (const x of [a + 0.9, m, b - 0.9]) bar(h.g, at(x, y - 0.03, 1.1), at(x, y - 0.68, 0.02), 0.016, lod ? 3 : 5); } };
  stair(s, 2.56, 7.5, 0.66, 0.16, IRON, 5.2); stair(u, 25.62, 31.94, 0.66, 0.02, GREY, 29.2); stair(u, 2.75, 7.68, 0.02, 0.02, GREY, 4.95);
  // ---- two round signs, each with a cook of our own: a big one on a frame at the west end, a small one at the corner
  roundel(u, 34.3, 28.72, 1.55, 0.7, { c: '4B474A', ring: 'B0934F', face: '6B6A78', frame: 0.36 }); roundel(h.free(F([[50, -0.17], [56, -0.17]])), 2.35, 29.05, 1.32, 0.42, { c: '33302F', ring: 'C9C3AE', face: '4A464B', t: 0.12 });
  { for (const [i, [x, w]] of [[5.4, 1.5], [8.96, 0.5], [11.15, 0.5], [13.4, 0.5], [14.5, 0.5], [17.75, 0.5]].entries()) tub(s, x, w, i); for (const [i, [x, w]] of [[1.5, 1.7], [5.1, 0.5], [9.5, 0.5], [14.1, 0.5], [18.3, 0.5], [23.6, 0.9], [28.0, 0.5]].entries()) tub(u, x, w, i + 1); }
  return h.rest().done();
}

// A round sign that stands out from the wall at x, its middle y high and d metres before it: a drum with a ring and a cook on both faces, or art(x, y, r): other shapes for Front.paint round that middle. frame: half the height of the crossed iron frame that holds it
export function roundel(f, x, y, d, r, { t = 0.07, c, ring, face, frame = 0, art = null }) {
  const h = f.h, { F, s0 } = f.at(x), Y = h.y(y), n = h.lod ? (h.lod > 1 ? 8 : 16) : 32, P = (k, a, q = r) => F.p(s0 + k, Y + Math.sin(a) * q, d + Math.cos(a) * q); h.pen(MAT.METAL, c, 3);
  for (let i = 0; i < n; i++) { const a = i / n * 6.28319, b = (i + 1) / n * 6.28319, m = (a + b) / 2; h.g.quad(P(-t, a), P(-t, b), P(t, b), P(t, a), [F.n[0] * Math.cos(m), Math.sin(m), F.n[1] * Math.cos(m)]); }
  for (const k of faces(f, x, d - r, d + r, t)) k.paint([[ring, disc(r, y, r, n)], [face, disc(r, y, r * 0.88, n)], ...(art ? art(r, y, r) : cook(r * 1.0, y - r * 0.6, r * 1.05))], { d: 0.004, big: 3, mat: MAT.TRIM });
  if (h.lod > 1) return; const at = (z, e) => F.p(s0, Y + e, z), e = d - r; if (frame) { const q = frame, a = 0.02, b = e + 0.12; for (const [p, w] of [[[a, q], [b, q]], [[a, -q], [b, -q]], [[a, q], [b, -q]], [[a, -q], [b, q]], [[b, -q], [b, q]]]) bar(h.g, at(...p), at(...w), 0.018, h.lod ? 3 : 5); } else bar(h.g, at(e - 0.6, 0), at(e + 0.05, 0), 0.03, h.lod ? 3 : 6);
}

// A black wooden box with a shrub close to the wall, w metres long; shrubs in turn green, yellow-green and purple
function tub(f, x, w, i) {
  const h = f.h, y = f.low(x) - 0.05, H = 0.92; f.box(x - w / 2, x + w / 2, y, y + H, 0.2, 0.68, '2C2D2C', MAT.TRIM, 'FLR'); if (h.lod < 2) f.box(x - w / 2 + 0.03, x + w / 2 - 0.03, y + H - 0.06, y + H - 0.04, 0.23, 0.65, '2C2620', MAT.DARK, 'T');
  shrub(f, x, 0.44, y + H - 0.05, w * 1.12, 0.56, 0.4, ['4C6638', '6F8240', '465F3A', '53424F'][i % 4], { n: Math.round(42 + 55 * w), spots: ['8FA04C', null, 'A79CC0', '6E5878'][i % 4], seed: i + 1 });
}
