// Stockton Street, east side between Green and Union, the two big houses at the south end of the row: 1520, a clinic of seven storeys from 1926 with a white fire escape, a bowed metal sign and its name painted large on the wall that looks down the street;
// 1512, the hall of the North Beach Restaurant from 1925: three arches with fans of glass between terracotta columns, medallions with grapes, a heavy cornice on scrolls with lamps between them, two flags on the roof and a round sign like a drum.
// Pictures of June 2016, sizes from the laser scan of 2023. x: metres from the left end of a front as somebody sees it from the street; heights: metres above the sea.
import { House, MAT } from './hand.js';
import { arched, faces, hung, ladder, limp, off } from './bits.js';
import { bands } from './joinery.js';
import { roundel } from './joes.js';
import { disc, stroke } from './mural.js';
import { column, scroll, turned } from './orders.js';
import { has, width } from '../../src/world/buildings/type/text.js';

// Letters one after the other along a bent front, each of them flat on its own piece of it
const along = (Q, text, x, y, cap, o) => { const w = [...text].map(c => c === ' ' ? cap * 0.45 : width(o.face, c, cap) + cap * 0.14); let s = x - w.reduce((a, b) => a + b, 0) / 2; [...text].forEach((c, i) => { if (c !== ' ') Q.text(c, s + w[i] / 2, y, cap, o); s += w[i]; }); };

export function medic(r, lod) {
  const WALL = 'C5BCAD', PIER = 'CCC4B6', WHITE = 'DEDBD2', RED = '96403F', STEEL = '7D888E', IRON = 'CFCBC1', DARK = '2B2A29', mid = 30.2, TOP = 51.5, near = lod < 2, Y = [32.4, 35.9, 39.37, 42.85, 46.3], A = [1.3, 3.18, 5.07, 6.95], B = [9.45, 11.38, 13.32, 15.25];
  const h = new House(r, lod, { wall: WALL, trim: WHITE, mat: MAT.STUCCO, side: 'BDB4A5', cope: 'A9A398', lip: 0.02, floors: [30.9, 34.4, 37.9, 41.4, 44.8], win: { trim: 0, sill: false, depth: 0.3, sashCol: 'E8E6DF', stile: 0.07, n: [{ w: 1, nx: 2, ny: 3 }] } }), f = h.street(1), L = f.L;
  for (const x of [...A, ...B]) for (const y of Y) f.win(x, x + 1.4, y, y + 2.1); f.wall(mid, TOP);
  for (const [a, b] of [[0, 1.26], [8.42, 9.4], [16.7, L]]) f.box(a, b, mid, 49.1, 0, 0.2, PIER, MAT.STUCCO, 'FLRT'); for (const y of Y) for (const [a, b] of [[1.26, 8.42], [9.4, 16.7]]) f.box(a, b, y - 0.13, y, 0, 0.12, WHITE, MAT.TRIM, lod ? 'FT' : 'FTB'); f.box(0, L, 49.1, 49.24, 0, 0.26, PIER, MAT.STUCCO, 'FLRTB');
  if (near) { f.escape(11, 16.8, [32.12, 35.6, 39.08, 42.56, 46.04], IRON); ladder(f, 11.3, 46.1, TOP + 1.05, { c: IRON, d: 0.24, edge: TOP }); }

  // the wall towards the south, level behind the front and then swept down to a railing, with a board and the name of the clinic in English and Chinese
  const s = h.street(0), line = [[0, TOP], [1.9, TOP], [2.35, 51.12], [2.8, 50.72], [3.4, 50.38], [4.2, 50.18], [s.L, 50.1]]; s.wall(27, line);
  if (near) { const S = (t, x, y, cap, o = {}) => s.text(t, x, y, cap, { col: RED, on: WALL, d: 0.012, ...o }); s.box(1.45, 3.98, 45.72, 48.27, 0, 0.05, RED, MAT.TRIM); s.paint([0, 1, 2, 3].map(i => { const y = 47.13 - i * 0.435; return ['E9E5DC', [[1.6, y], [3.85, y], [3.85, y + 0.31], [1.6, y + 0.31]]]; }), { d: 0.056, mat: MAT.TRIM });
    S('NEMS', 2.72, 47.62, 0.5, { face: 'sans', bold: 0.5, col: 'EEEAE1', on: RED, d: 0.062, max: 2.2 }); ['NORTH', 'EAST', 'MEDICAL', 'SERVICES'].forEach((t, i) => S(t, 3.78, 47.19 - i * 0.435, 0.19, { face: 'sans', bold: 0.4, on: 'E9E5DC', d: 0.066, align: 'r' })); S('NORTH  EAST  MEDICAL  SERVICES', 10.05, 47.8, 0.43, { face: 'sans', bold: 0.45, max: 9.65 });
    if (['北', '醫', '療'].every(c => has('kai', c))) [...'東北醫療中心'].forEach((c, i) => S(c, 5.75 + i * 1.72, 46.55, 0.9, { face: 'kai' })); }
  if (!lod) h.rail([off(s, 3.2, -0.12), off(s, 11.2, -0.12)].reverse(), 50.14, 0.55, 'tube', IRON);

  // the ground floor lies a metre back behind a wide opening, its entrance deeper still
  const E = 16.2, X = 12.3, P = [[E, 0], [E, -2.6], [X, -2.6], [X, -1], [1, -1], [1, 0]].map(([x, d]) => off(f, x, d)), q = h.free(P); for (const [a, b] of [[0, 1], [E, L]]) f.wall(25.6, mid, { from: a, to: b, capped: true });
  q.dark(1.9, 2.85, 26.4, 29.28); q.win(7.0, 8.9, 27.2, 29.95, { n: [{ w: 1, nx: 1, ny: 1 }, { w: 1, nx: 1, ny: 1 }], depth: 0.06, sashCol: 'B3A998', cover: 3 }); q.win(14.0, 17.7, 27.44, 29.9, { n: 4, depth: 0.08, cover: 0, sashCol: '3A3936', stile: 0.05 }); q.wall(25.6, mid, { col: 'B7AD9C', capped: true }); h.ceiling(P, mid, 'CFC8BB', MAT.STUCCO);
  for (const [a, b, y, z] of [[1, 6, 26.98, -1], [6, 11, 27.2, -1], [11, X, 27.42, -1], [X, E, 27.42, -2.6]]) f.box(a, b, 26, y, z, 0, '9C978D', MAT.CONCRETE, 'FLRT'); if (near) { q.box(3.2, 3.42, 29.86, 30.06, 0, 0.13, 'A8322C'); for (let i = 0; i < 4; i++) q.box(9.55, 10.15, 28.5 + i * 0.2, 28.66 + i * 0.2, 0, 0.02, i % 2 ? 'D8D4CA' : '5A6670', MAT.TRIM, 'F'); }

  // the bowed sign: sheets of grey metal between tubes, red letters, a ring with a lattice at its left end
  const N = hung(f, [[5.9, 0], [6.0, 0.55], [6.35, 0.92], [7.2, 1.14], [8.3, 1.3], [9.55, 1.36], [10.8, 1.3], [11.9, 1.14], [12.75, 0.92], [13.1, 0.55], [13.2, 0]], 30.76, 31.98, STEEL, { mat: MAT.METAL, top: '6C7478', under: '8E979B' }), M = N.L / 2;
  if (near) { for (const y of [30.76, 31.16, 31.57, 31.98]) h.belt(N.line(), y, [[0, -0.03], [0.05, -0.02], [0.05, 0.02], [0, 0.03]], '98A2A7'); along(N, 'NORTH  EAST', M + 0.75, 31.64, 0.26, { face: 'sans', bold: 0.4, col: 'A8393A', on: STEEL, d: 0.03 }); along(N, 'MEDICAL  SERVICES', M + 0.75, 30.84, 0.26, { face: 'sans', bold: 0.4, col: 'A8393A', on: STEEL, d: 0.03 });
    const x = M - 1.95, y = 31.37, R = 0.56, ring = Array.from({ length: lod ? 13 : 25 }, (_, i) => { const t = i / (lod ? 12 : 24) * 6.28319; return [x + Math.sin(t) * R, y + Math.cos(t) * R]; }); N.mould(ring, 0.09, 0.14, 'A9B3B8', { mat: MAT.METAL }); if (!lod) for (const k of [-0.24, 0, 0.24]) { const e = Math.sqrt(R * R - k * k) - 0.05; N.box(x + k - 0.018, x + k + 0.018, y - e, y + e, 0.04, 0.09, 'A9B3B8', MAT.METAL, 'FLR'); N.box(x - e, x + e, y + k - 0.018, y + k + 0.018, 0.04, 0.09, 'A9B3B8', MAT.METAL, 'FTB'); } }
  return h.rest({ windows: false }).done();
}

export function gusto(r, lod) {
  const CREAM = 'C9B087', PALE = 'D3BC95', RED = '7A4A3C', TERRA = '8D4F3B', ORANGE = 'BF5C33', GILT = '8C6C2C', OCHRE = 'A5814F', WOOD = '9A6132', DARK = '2C2320', mid = 31.05, TOP = 35.4, near = lod < 2, C = [2.4, 6.19, 10], K = [0.5, 4.25, 8.13, 11.9];
  const h = new House(r, lod, { wall: CREAM, trim: PALE, mat: MAT.STUCCO, side: 'BCA981', cope: RED, lip: 0.02, floors: [28.4], win: { trim: 0, sill: false, sashCol: '8A5545', depth: 0.22 } }), f = h.street(5), L = f.L, all = f.line(0, L);

  // three arches, each in two rings of plaster, the glass behind them cut by bars
  for (const c of C) f.win(c - 1.36, c + 1.36, 31.16, 32.3, arched(lod, 2.72, 32.3, near && !lod ? { spring: 31.16, n: 1, cover: 0 } : { n: 1, cover: 0, seg: 1.05, trans: 0.7 })); f.wall(mid, TOP);
  for (const c of C) { for (const [R, w, d] of near ? [[1.66, 0.13, 0.11], [1.53, 0.14, 0.06]] : [[1.66, 0.27, 0.09]]) f.mould(f.arc(c - R, c + R, 30.94, R), w, d, PALE, { mat: MAT.STUCCO }); if (!lod) { for (const k of [-0.62, 0.62]) f.box(c + k - 0.025, c + k + 0.025, 31.16, 32.1, -0.2, -0.13, '8A5545'); f.box(c - 1.22, c + 1.22, 31.62, 31.67, -0.2, -0.13, '8A5545'); f.box(c - 0.1, c + 0.1, 32.36, 32.66, 0, 0.17, PALE, MAT.STUCCO); } }
  // medallions with grapes, the outer two cut in half by the ends of the wall
  if (near) for (const [i, x] of [0.53, 4.2, 8.13, 11.95].entries()) { const y = 32.28, R = 0.42, half = i === 0 ? 1 : i === 3 ? -1 : 0, n = lod ? 12 : 24, P = half ? [...Array.from({ length: n / 2 + 1 }, (_, k) => { const t = k / (n / 2) * Math.PI; return [x + half * Math.sin(t) * R, y + half * Math.cos(t) * R]; }), [x, y + half * R]] : Array.from({ length: n + 1 }, (_, k) => { const t = k / n * 6.28319; return [x + Math.sin(t) * R, y + Math.cos(t) * R]; });
    f.mould(P, 0.075, 0.07, TERRA); f.paint([['6E352D', P.slice(0, -1).map(([a, b]) => [x + (a - x) * 0.9, y + (b - y) * 0.9])], ...(half || lod ? [] : [[0, 0.1], [-0.1, 0.08], [0.1, 0.09], [-0.05, -0.02], [0.06, -0.01], [0.01, -0.12], [-0.13, -0.01], [0.13, 0]].map(([a, b], k) => [k % 2 ? '8B8C90' : 'A3A29E', disc(x + a, y + b, 0.062, 8)]))], { d: 0.012, mat: MAT.TRIM }); }

  // lines, gilt letters, the cornice on pairs of scrolls with lamps between them, the parapet with its posts
  if (near) { f.box(0.3, 12.1, 32.76, 32.81, 0, 0.045, PALE); f.box(0.3, 12.1, 32.92, 32.98, 0, 0.065, PALE); f.text('NORTH  BEACH  RESTAURANT', 6.27, 33.08, 0.335, { face: 'serif', bold: 0.35, how: 'gold', col: GILT, on: CREAM, d: 0.045, max: 6.8 }); }
  const E = f.line(0.15, 12.3); bands(h, E, [[RED, [[0, 33.54], [0.05, 33.55], [0.08, 33.62], [0.08, 33.74], [0, 33.76]]], [CREAM, [[0, 34.0], [0.48, 34.0], [0.48, 34.08]]], [RED, [[0.48, 34.08], [0.55, 34.12], [0.6, 34.2], [0.6, 34.27]]], [PALE, [[0.6, 34.27], [0, 34.52]]]]);
  if (near) { const n = 14, e = (12.05 - 0.45) / (n - 1); for (let i = 0; i < n; i++) { const x = 0.45 + e * i; for (const k of lod ? [0] : [-0.12, 0.12]) scroll(f, x + k, 34.0, lod ? 0.3 : 0.12, 0.25, 0.4, OCHRE); if (i % 2 === 0 && i < n - 1) f.box(x + e / 2 - 0.11, x + e / 2 + 0.11, 33.78, 33.93, 0.06, 0.34, 'E4E1D8', MAT.TRIM, lod ? 'FB' : 'FLRTB'); } }
  if (!lod) { const n = 88; for (let i = 0; i < n; i++) { const x = 0.2 + 12.05 * (i + 0.5) / n; f.box(x - 0.035, x + 0.035, 33.64, 33.72, 0.08, 0.115, RED, MAT.TRIM, 'FLB'); } }
  bands(h, all, [[RED, [[0, 35.34], [0.11, 35.42], [0.12, 35.58], [-0.24, 35.62]]]]); for (const x of [0.6, 4.35, 8.3, 11.95]) { f.box(x - 0.325, x + 0.325, 34.5, 35.86, -0.3, 0.07, CREAM, MAT.STUCCO, 'FLRT'); f.box(x - 0.36, x + 0.36, 35.86, 35.93, -0.33, 0.12, RED, MAT.TRIM, 'FLRTB'); if (!lod) f.mould(f.arc(x - 0.2, x + 0.2, 35.72, -0.14).reverse(), 0.05, 0.12, PALE, { d0: 0.07 }); }

  // columns of terracotta on cream plinths, each with a plate and a ball on top; awnings between them, wooden doors in the shade
  f.store(0.78, 11.62, 27.9, 30.95, { trade: 'restaurant', name: 'North Beach Restaurant', frame: WOOD }); f.win(1.45, 2.2, 28.1, 30.7, { n: 1, cover: 2, sashCol: DARK, depth: 0.3 }); f.win(3.1, 3.5, 28.1, 30.7, { n: 1, cover: 2, sashCol: WOOD, depth: 0.3 }); f.pane(4.68, 7.72, 27.8, 30.8, { n: 4, door: 2, rim: 0.13, t: 0.2, z: 0.36, cross: [28.6] }); f.pane(9.62, 11.36, 28.0, 30.8, { n: 2, door: 2, rim: 0.13, t: 0.2, z: 0.36, cross: [28.75] }); f.wall(26.4, mid, { capped: true });
  for (const x of K) { f.box(x - 0.31, x + 0.31, 27, 28.22, 0, 0.42, PALE, MAT.STUCCO, 'FLRT'); column(f, x, 0.17, 28.22, 31.04, 0.2, { c: TERRA, order: 'plain', cap: 0.3 }); f.box(x - 0.3, x + 0.3, 31.04, 31.22, 0, 0.44, TERRA, MAT.TRIM, 'FLRTB'); const [u, v] = off(f, x, 0.2); if (near) turned(h, u, v, [[0.05, 31.22], [0.08, 31.27], [0.15, 31.33], [0.17, 31.4], [0.12, 31.49], [0.01, 31.53]], lod ? 6 : 12, TERRA); } if (near) for (const x of [0.95, 4.02, 4.6, 7.9, 8.52, 11.48]) f.box(x - 0.06, x + 0.06, 27.4, 31.0, 0, 0.1, PALE, MAT.TRIM, 'FLR');
  for (const [a, b, t] of [[0.42, 4.16, 'NORTH BEACH RESTAURANT'], [4.4, 7.98, 'NORTH BEACH RESTAURANT'], [8.48, 11.98, 'CUCINA TOSCANA']]) f.awning(a, b, 30.62, 31.04, 1.62, ORANGE, { val: 0.28, words: t, face: 'serif', ink: '5A2A20' });

  // the drum: white faces with the name round a map of Italy, on an arm with a plate
  const D = 1.13, R = 0.62, Yd = 35.35; roundel(f, 6.28, Yd, D, R, { t: 0.17, c: RED, ring: RED, face: 'E9E5DA', art: (x, y, k) => { const p = L => L.map(([a, b]) => [x + a * k, y + b * k]); return [['4E3527', stroke(p([[-0.2, 0.3], [-0.02, 0.31], [0.08, 0.22]]), 0.13)], ['4E3527', stroke(p([[-0.08, 0.27], [0.02, 0.06], [0.14, -0.08], [0.25, -0.17], [0.18, -0.3]]), 0.075)], ['4E3527', stroke(p([[0.17, -0.1], [0.32, -0.14]]), 0.05)], ['4E3527', p([[0.0, -0.32], [0.15, -0.3], [0.13, -0.38]])], ['4E3527', p([[-0.22, -0.02], [-0.14, -0.02], [-0.15, -0.2], [-0.22, -0.18]])]]; } });
  if (near) { for (const k of faces(f, 6.28, D - R, D + R, 0.17)) { const O = { face: 'serif', bold: 0.4, col: '3E2A22', on: 'E9E5DA', d: 0.03 }; k.arcText('NORTH BEACH', R, Yd - 0.05, 0.45, 62, 0.115, O); k.arcText('RESTAURANT', R, Yd - 0.06, -0.44, -58, 0.115, O); } const { F, s0 } = f.at(6.28); h.pen(MAT.METAL, RED, 3); for (const e of [1, -1]) h.g.poly([F.p(s0, h.y(35.62), 0), F.p(s0, h.y(34.9), 0), F.p(s0, h.y(35.26), 0.62)], F.t[0] || F.t[1] ? [F.t[0] * e, 0, F.t[1] * e] : [0, 0, 1]); }

  // two poles on the roof with the flags of both countries hanging down in still air
  for (const [x, c, o] of [[2.4, 'usa', 1], [10.2, 'italy', 2]]) { const [u, v] = off(f, x, -1.1); limp(h, u, v, 34.4, 40.5, c, o); }
  return h.rest({ plain: true }).done();
}
