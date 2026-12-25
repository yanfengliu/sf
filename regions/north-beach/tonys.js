// 1570 Stockton Street, on the corner of Union Street across from the square: two storeys of sage-green boards from 1907 over a pizzeria, a five-sided bay hanging over the corner, a second bay at the south end,
// window frames of cream and brown with ears and iron lilies, dark bands between cream mouldings, a cornice on small brackets. Below it black walls, a ribbed bronze canopy on one post before an entrance that cuts the corner, silk flowers, red awnings, a neon sign.
// Pictures of June 2016, sizes from the laser scan of 2023. x: metres from the left end of a front as somebody sees it from the street; heights: metres above the sea.
import { House, MAT, bar, col, shade, sweep } from './hand.js';
import { DH, cook, faces, off, teeth, tubes, turn } from './bits.js';
import { bands, bead, bloom, ears, hood, lily, line, skin, slant } from './joinery.js';
import { roundel } from './joes.js';
import { disc, stroke } from './mural.js';

export const UNION = [851, 132, 0.1668]; // the frame of this crossing: x runs east along Union Street, z south along Stockton Street

export function tonys(r, lod) {
  const WALL = '828F82', DARK = '46514F', CREAM = 'CBBD9E', BROWN = '98775B', RED = 'BC2C31', GREY = '3D4543', BLACK = '26292A', BRONZE = 'A08B70', IRON = '776B52', foot = 24.3, mid = 29.2, TOP = 37.5, Y = [[30.16, 31.9], [33.46, 35.2]], near = lod < 2;
  const h = new House(r, lod, { wall: WALL, trim: CREAM, mat: MAT.SIDING, side: WALL, sideMat: MAT.SIDING, cope: '8D97A0', lip: 0.03, floors: [29.5, 32.8], win: { trim: 0.11, proj: 0.04, trimCol: CREAM, sashCol: CREAM, depth: 0.08, n: DH, sill: false } });
  const F = l => h.uv(l, UNION), u = h.street(0), s = h.street(3), L = s.L, BOARD = { board: 2, lap: 21 }, pair = { n: [{ w: 1, split: 0.5 }, { w: 1, split: 0.5 }] };

  // ---- two storeys of boards, the bay over the corner and the one at the south end
  const own = [0.72, 1.0, 0.72]; s.bay({ x: 10.1, w: 3.2, d: 0.86, k: 0.77, y0: mid, y1: TOP, ys: Y, full: true, front: [own[1]], side: own[0] }); s.rows([4.4, 7.05], 0.92, Y); s.wall(mid, TOP, { from: 2.35, ...BOARD });
  u.rows([3.1], 1.5, Y, pair).rows([7.55, 11.2], 0.86, Y); u.wall(mid, TOP, { to: 15.8, ...BOARD });
  const T = F([[73.72, 2.45], [72.86, 1.58], [72.86, 0.2], [73.6, -0.83], [74.7, -0.83], [75.45, -0.08]]), q = h.free(T), R = q.spans(), W = [0.55, 0.66, 0.76, 0.76, 0.66]; R.forEach(([a, b], i) => q.rows([(a + b) / 2], W[i], Y)); q.wall(mid, TOP); h.ceiling([...T].reverse(), mid, shade(col(DARK), 0.8), MAT.TRIM); h.flat(T, 37.1, 1, '8E8A82');
  ears(s, [4.4, 7.05], 0.92, Y, BROWN); ears(u, [7.55, 11.2], 0.86, Y, BROWN); ears(u, [3.1], 1.5, Y, BROWN, { ear: 0 }); R.forEach(([a, b], i) => ears(q, [(a + b) / 2], W[i], Y, BROWN, { e: 0.04 })); const S = s.bays[0].fronts.map(P => h.free(P)); S.forEach((k, i) => ears(k, [k.L / 2], own[i], Y, BROWN, { e: 0.045 }));
  for (const [, y] of Y) { if (near) { u.box(2.12, 4.08, y + 0.17, y + 0.32, 0, 0.03, DARK, MAT.TRIM, 'F'); hood(u, 1.95, 4.25, y + 0.32, 0.22, CREAM); } for (const x of [4.4, 7.05]) lily(s, x, y + 0.14, 0.36, IRON); R.forEach(([a, b], i) => { if (i > 0) lily(q, (a + b) / 2, y + 0.14, 0.33, IRON); }); S.forEach(k => lily(k, k.L / 2, y + 0.14, 0.33, IRON)); }
  // what runs round the whole house, and what only the bays have: a dark band and a moulding with a slanted board over each row of windows
  const all = [...s.line(2.53, L), ...T.slice(1), ...u.line(0, 15.67).slice(1)];
  bands(h, all, [[CREAM, bead(29.48)], [BROWN, slant(29.48)], [DARK, skin(29.64, 29.95)], [CREAM, line(30.03)], [BROWN, skin(33.16, 33.25, 0.03), 2], [CREAM, line(33.34)], [BROWN, skin(36.26, 36.36, 0.03), 2], [CREAM, line(36.46, 0.07)], [DARK, skin(36.49, 37.2, 0.02)]]);
  for (const P of [T, s.bays[0].P]) bands(h, P, [[DARK, skin(32.09, 32.48)], [CREAM, bead(32.77)], [BROWN, slant(32.77)], [DARK, skin(32.94, 33.17)], [DARK, skin(35.39, 35.75)], [CREAM, bead(36.04, 0.95)], [BROWN, slant(36.04, 0.95)]]);
  h.crown(all, 37.76, 'classic', { c: CREAM, size: 0.78, out: 1.13, every: 0.4, block: [0.1, 0.17, 0.42] }); if (near) bands(h, all, [['8D97A0', [[0.63, 37.76], [0.65, 37.8], [0, 37.84]]]], MAT.METAL);

  // ---- the entrance behind the corner: glass in its slanted sides, two leaves at its back, one black post under the canopy
  const O = [73.72, -0.08], A = [76.12, -0.08], B = [75.85, 0.79], C = [74.5, 2.14], D = [73.72, 3.62], head = 27.78, floor = 25.1, eat = { trade: 'pizza', name: "Tony's Pizza Napoletana", frame: '1D1F20' }, inn = h.free(F([D, C, B, A])), [l, b, m] = inn.spans();
  for (const [p, e] of [l, m]) { inn.store(p, e, floor, head, eat).pane(p + 0.07, e - 0.07, floor + 0.52, head - 0.1, { z: 0.03 }); } inn.store(b[0], b[1], floor, head, eat).pane(b[0] + 0.05, b[1] - 0.05, floor + 0.02, 27.4, { n: 2, door: 2, rim: 0.11, z: 0.03 }); inn.wall(foot, head, { col: BLACK, mat: MAT.TRIM, capped: true });
  if (near) for (const [p, e] of [l, m]) bloom(inn, p + 0.03, e - 0.03, floor + 0.03, floor + 0.46);
  { const P = F([O, D, C, B, A]), y = h.y(floor); h.pen(MAT.TILE, '6E4A40', 5, 9); for (const i of [1, 2, 3]) h.g.poly([P[0], P[i], P[i + 1]].map(p => [p[0], y, p[1]]), [0, 1, 0], p => [p[0], p[2], 0, 0]); s.box(0, 3.7, foot, floor, -0.15, 0, '7C766C', MAT.STONE, 'FT'); u.box(15.0, u.L, foot, floor, -0.15, 0, '7C766C', MAT.STONE, 'FT'); }
  const N = lod > 1 ? 7 : lod ? 12 : 26, K = F([[73.72, 4.3], [73.47, 4.3], ...turn(73.72, 0.65, 1.35, Array.from({ length: N + 1 }, (_, i) => 100.7 + 212.8 * i / N)), [76.12, -0.33], [76.12, -0.08]]), ribs = [0, 1, 2, 3, 4].flatMap(i => { const y = head + i * 0.064; return lod ? [[0, y], [0.022, y + 0.032]] : [[0, y + 0.004], [0.022, y + 0.012], [0.026, y + 0.032], [0.022, y + 0.052], [0, y + 0.06]]; });
  h.pen(MAT.METAL, near ? BRONZE : shade(col(BRONZE), 0.86), 3); sweep(h.g, K, lod > 1 ? [[0.02, head], [0.02, 28.1]] : [...ribs, [0, 28.1]], { y: h.y(0), ends: false }); h.flat(K, 28.1, 1, '8B8478'); h.ceiling([...K, ...F([B, C, D])], head, 'A79C8A', MAT.STUCCO);
  { const [p, e] = F([[73.92, 0.42], [74.34, 0.84]]), post = (t, y0, y1, c) => h.box(Math.min(p[0], e[0]) - t, Math.min(p[1], e[1]) - t, Math.max(p[0], e[0]) + t, Math.max(p[1], e[1]) + t, y0, y1, MAT.TRIM, c); post(0, floor, head, BLACK); if (near) post(0.035, floor, floor + 0.55, '1F2223'); }

  // ---- the street walls of the ground floor: silk flowers beside the entrance, on Union Street a carved green scroll in the dark, on Stockton Street windows that open behind a wooden rail
  u.entry(0.7, 1.75, 27.75, { r: 0.35, col: '2B3333' }); const PLASTER = { mat: MAT.STUCCO, capped: true }; u.wall(foot, mid, { to: 15.0, col: '343C38', ...PLASTER }); u.wall(head, mid, { from: 15.0, col: GREY, ...PLASTER }); s.wall(head, mid, { to: 3.7, col: GREY, ...PLASTER });
  s.store(4.85, 11.6, 25.3, 28.5, eat).pane(4.95, 6.9, 25.3, 27.95, { bars: [5.95], z: 0.08 }).pane(7.42, 11.5, 25.4, 28.35, { n: 3, z: 0.3, rim: 0.07 }); s.wall(foot, mid, { from: 3.7, col: BLACK, ...PLASTER });
  bloom(s, 3.75, 4.7, 25.22, 27.72); bloom(u, 12.95, 14.9, 25.18, 27.72, { hole: [13.93, 27.0, 0.5] }); if (near) u.paint([['3A2A28', disc(13.93, 27.0, 0.5, lod ? 14 : 28)], ['121416', disc(13.93, 27.0, 0.44, lod ? 14 : 28)]], { d: 0.1, big: 1, mat: MAT.TRIM });
  if (near) for (const y of [25.66, 26.08]) s.box(7.4, 11.6, y - 0.05, y + 0.05, 0.03, 0.1, 'B4864A', MAT.WOOD, lod ? 'FT' : 'FLRTB'); if (!lod) for (const x of [7.46, 9.5, 11.54]) s.box(x - 0.05, x + 0.05, 25.42, 26.13, 0.02, 0.09, 'A87C42', MAT.WOOD);
  scroll(u, 7.5, 27.2, 3.0, '56643F', '46532F');

  // ---- awnings, lamps, signs
  u.awning(0.25, 14.62, 28.48, 29.14, 1.2, RED, { val: 0.25 }); s.awning(7.5, 11.8, 27.95, 29.1, 1.85, RED, { val: 0.17, words: near ? "TONY'S PIZZA" : '', face: 'slab' }); teeth(s, 7.5, 11.8, 27.78, 1.88, RED);
  if (near) { u.text("TONY'S  PIZZA  NAPOLETANA", 7.6, 28.285, 0.155, { face: 'fat', col: 'EFE8DA', on: RED, d: 1.238, max: 4.6 }); const [e] = faces(u, 14.62, 0.08, 1.2, 0.036); if (!lod) { e.text('EAT AT', 0.7, 28.76, 0.1, { face: 'fat', col: 'EFE8DA', on: RED, d: 0.004 }); e.text("TONY'S", 0.7, 28.6, 0.1, { face: 'fat', col: 'EFE8DA', on: RED, d: 0.004 }); } }
  if (near) for (const x of [4.7, 7.3, 10, 12.4, 13.9]) { const { F: G, s0 } = u.at(x), a = h.y(28.12); h.pen(MAT.LAMP, 'FFD9A4', 3); G.box(s0 - 0.045, s0 + 0.045, a - 0.05, a + 0.05, 0.6, 0.69, 'FLRTB'); if (!lod) { h.pen(MAT.METAL, '2A2A28', 3); G.box(s0 - 0.06, s0 + 0.06, a + 0.05, a + 0.08, 0.585, 0.705, 'FLRTB'); bar(h.g, G.p(s0, a + 0.08, 0.645), G.p(s0, h.y(28.8), 0.645), 0.006, 3); } }
  s.lamp(7.17, 28.02, '26282A').lamp(11.72, 28.0, '26282A'); neon(s);
  roundel(s, 4.65, 28.47, 0.82, 0.47, { t: 0.06, c: '26282A', ring: '26282A', face: 'D9DBD8', art: (x, y, k) => [['2E2F31', bow(x, y, k * 0.8, k * 0.58, 40, 140)], ['2E2F31', bow(x, y, k * 0.8, k * 0.58, 220, 320)], ['B5472F', [[x - k * 0.5, y - k * 0.28], [x - k * 0.16, y - k * 0.28], [x - k * 0.12, y + k * 0.3], [x - k * 0.54, y + k * 0.3]]], ['E2B552', [[x - k * 0.48, y - k * 0.02], [x - k * 0.18, y - k * 0.02], [x - k * 0.15, y + k * 0.22], [x - k * 0.51, y + k * 0.22]]], ['2C3228', disc(x + k * 0.3, y, k * 0.3, 14)], ['CBA244', disc(x + k * 0.3, y, k * 0.22, 14)], ['A63A32', disc(x + k * 0.3, y, k * 0.12, 10)]] });
  return h.rest({ plain: true }).done();
}

// A piece of a ring between two angles in degrees, for ribbons on a round sign
const bow = (x, y, R, r, a, b, n = 9) => { const P = (q, i) => { const t = (a + (b - a) * i / n) * Math.PI / 180; return [x + Math.cos(t) * q, y + Math.sin(t) * q]; }; return [...Array.from({ length: n + 1 }, (_, i) => P(R, i)), ...Array.from({ length: n + 1 }, (_, i) => P(r, n - i))]; };

// A carved scroll of leaves, mirrored about its middle x, y; w: half its width
function scroll(f, x, y, w, c, dark) {
  if (f.h.lod > 1) return f; const curl = (cx, cy, r, a0, turns, n, k) => Array.from({ length: n + 1 }, (_, i) => { const t = a0 + k * turns * 6.28319 * i / n, q = r * (1 - 0.82 * i / n); return [cx + Math.cos(t) * q, cy + Math.sin(t) * q]; }), leaf = (a, b, l, t, g) => { const u = [Math.cos(t), Math.sin(t)], v = [-u[1], u[0]]; return [[0, 0], [0.3, 0.5], [0.55, 0.42], [0.8, 0.62], [1, 0.1], [0.75, -0.18], [0.4, -0.22]].map(([p, q]) => [a + (u[0] * p + v[0] * q * g) * l, b + (u[1] * p + v[1] * q * g) * l]); };
  const half = [[dark, stroke([[0, -0.1], [0.5, -0.28], [1.1, -0.24], [1.7, 0.02], [2.15, 0.3]], [0.1, 0.16])], [c, stroke(curl(2.42, 0.06, 0.46, 2.2, 1.35, 16, -1), [0.17, 0.05])], [c, stroke(curl(0.95, 0.02, 0.36, 3.6, 1.2, 14, 1), [0.13, 0.04])], [c, leaf(1.45, -0.02, 0.62, 0.95, 1)], [dark, leaf(1.7, 0.02, 0.6, 0.3, 1)], [c, leaf(1.25, -0.18, 0.5, -0.35, -1)], [dark, leaf(0.55, -0.22, 0.45, 0.9, 1)], [c, leaf(0.22, -0.1, 0.62, 1.2, 1)], [dark, leaf(0.1, 0.02, 0.5, 0.75, 1)], [c, leaf(0.32, -0.26, 0.42, -0.2, -1)]], k = w / 3;
  return f.paint([[1, half], [-1, half]].flatMap(([m, L]) => L.map(([t, P]) => [t, P.map(([a, b]) => [x + a * k * m, y + b * k])])), { d: 0.02, big: 0, mat: MAT.TRIM });
}

// The neon sign that stands out under the corner bay: three fields one over the other in a red frame that comes to a point below; a cook leans over its outer end, his plate raised
function neon(s) {
  const h = s.h, x = 0.22, z0 = 0.98, z1 = 2.35, w = z1 - z0, t = 0.08, top = 28.94, low = 28.4, tip = 28.24, RED = 'B32C2E', edge = e => [[e, low + e * 0.6], [w / 2, tip + e * 1.1], [w - e, low + e * 0.6], [w - e, top - e], [e, top - e]], { F, s0 } = s.at(x), P = edge(0);
  h.pen(MAT.METAL, RED, 3); P.forEach((a, i) => { const b = P[(i + 1) % 5], n = [b[1] - a[1], a[0] - b[0]], at = (p, k) => F.p(s0 + k, h.y(p[1]), z0 + p[0]); h.g.quad(at(a, -t), at(b, -t), at(b, t), at(a, t), [F.n[0] * n[0], n[1], F.n[1] * n[0]]); });
  const lo = (e, d) => [[e, low + d], [w / 2, tip + d], [w - e, low + d]];
  for (const k of faces(s, x, z0, z1, t)) {
    k.paint([[RED, P], ['1C1C1E', edge(0.045)], ['DEDCD2', [...lo(0.07, 0.17), [w - 0.07, 28.72], [0.07, 28.72]]]], { d: 0.004, big: 3 }); if (h.lod > 1) continue;
    k.text("TONY'S", w / 2, 28.755, 0.125, { face: 'slab', col: 'F1EEE4', on: '1C1C1E', d: 0.012, max: w - 0.24 }); k.text('PIZZA', w / 2, 28.545, 0.15, { face: 'slab', col: 'BE2D2E', on: 'DEDCD2', d: 0.012, max: w - 0.3 }); if (!h.lod) k.text('NAPOLETANA', w / 2, 28.345, 0.07, { face: 'sans', col: 'F1EEE4', on: '1C1C1E', d: 0.012, max: 0.86 });
  }
  const T = edge(0.022).map(([z, y]) => [z0 + z, y]); tubes(s, x, t, [['FF4A3E', 0.013, [...T, T[0]]]]); if (h.lod > 1) return;
  faces(s, x, z0, z1, 0.02).forEach((k, i) => { const e = i ? w + 0.02 : -0.02, m = i ? 1 : -1, shape = cook(0, 0, 0.62, 0.6).map(([c, L]) => [c, L.map(([a, b]) => [e - a * m, 28.86 + b])]), plate = disc(e - 0.42 * m, 29.12, 0.15, 14, 0.62); k.paint([...shape, ['D9D8D2', plate], ['C98F54', disc(e - 0.42 * m, 29.12, 0.11, 12, 0.6)]], { d: 0.004, big: 0 }); });
  if (!h.lod) { h.pen(MAT.METAL, '2A2A2C', 3); for (const y of [28.55, 28.8]) bar(h.g, F.p(s0, h.y(y), 0), F.p(s0, h.y(y), z0 + 0.02), 0.02, 5); }
}
