// Stockton Street, east side between Green and Union, the four small houses south of the green corner: 1556 grey boards with an angled bay over a lit sign as deep as a canopy, 1554 cream plaster of 1966 over a florist's awning,
// 1548 slate-blue plaster under a brown mansard, with iron balconies over a taqueria and a yoga room, 1534 yellow plaster with a bay, an arched porch and a neon sign from the forties that reaches far over the sidewalk.
// Pictures of June 2016, sizes from the laser scan of 2023. x: metres from the left end of a front as somebody sees it from the street; heights: metres above the sea.
import { House, MAT, bar, blocks, col, shade } from './hand.js';
import { DH, balc, bulbs, cook, faces, flowers, hung, off, tubes } from './bits.js';
import { bands, bead, hood, line, skin } from './joinery.js';
import { roundel } from './joes.js';
import { disc } from './mural.js';
import { pilaster } from './orders.js';

const rect = (x0, x1, y0, y1) => [[x0, y0], [x1, y0], [x1, y1], [x0, y1]], star = (x, y, r) => Array.from({ length: 8 }, (_, i) => { const t = i / 8 * 6.28319, q = i % 2 ? r * 0.26 : r; return [x + Math.sin(t) * q, y + Math.cos(t) * q]; });

export function slice(r, lod) {
  const BOARD = 'ACA8A2', TRIM = 'C6C3BB', GREEN = '2C3930', BLACK = '1D1D1F', IRON = '3A3A3A', mid = 29.4, TOP = 35.9, near = lod < 2, Y = [[30.28, 31.92], [33.25, 34.85]], light = { n: [{ w: 1, split: 0.74, nx: 1, lx: 2 }] };
  const h = new House(r, lod, { wall: BOARD, trim: TRIM, mat: MAT.SIDING, side: 'A29F99', sideMat: MAT.SIDING, cope: '8C8B88', lip: 0.03, floors: [29.6, 32.6], win: { trim: 0.1, proj: 0.04, trimCol: TRIM, sashCol: '4A4947', depth: 0.1, sill: false, ...light } }), f = h.street(6), L = f.L;
  f.bay({ x: L - 1.65, w: 3.3, d: 0.83, k: 0.72, y0: mid, y1: TOP, ys: Y, full: true, front: [1.14], side: 0.56, flank: { o: { n: DH } } }); f.rows([1.15], 0.95, [[30.36, 32], [33.35, 34.95]], { sill: true }); f.wall(mid, TOP);
  const P = f.bays[0].P, all = [...P, ...f.line(0, L - 3.3).slice(1)], Q = f.bays[0].fronts.map(p => h.free(p)), M = Q[1], W = M.L;
  bands(h, all, [[TRIM, skin(35.12, 35.74, 0.025)], [TRIM, line(35.12)]]); bands(h, P, [[TRIM, bead(29.64, 0.42, 0.22)], [TRIM, line(30.2)], [TRIM, line(33.17)]]);
  if (near) { hood(M, 0, W, 32.05, 0.26, TRIM, 0.28); for (const k of [Q[0], Q[2]]) hood(k, 0, k.L, 32.05, 0.2, TRIM, 0.26); hood(f, 0.42, 1.88, 32.14, 0.24, TRIM, 0.3); for (const x of [0.13, W - 0.13]) pilaster(M, x, 0.2, 30.22, 35.06, { d: 0.07, c: TRIM, cap: 0.17, base: 0.18, order: 'plain' }); }
  if (!lod) for (const [k, a, b] of [[M, 0.34, W - 0.34], [Q[0], 0.2, Q[0].L - 0.2], [Q[2], 0.2, Q[2].L - 0.2]]) k.mould([[b, 29.74], [b, 30.0], [a, 30.0], [a, 29.74], [b, 29.74]], 0.04, 0.02, TRIM);
  h.crown(all, 36.6, 'classic', { c: TRIM, size: 0.94, out: 0.84, every: 0.55, block: [0.1, 0.2, 0.3] }); if (!lod) blocks(h.g, all, { every: 0.17, w: 0.09, h: 0.1, d: 0.045, y: h.y(35.84), off: 0.02, col: col(TRIM), mat: MAT.TRIM });

  // the ground floor: a grey porch under a round arch, and a shop front of dark green boards with ochre fields
  f.entry(0.42, 1.74, 28.5, { arch: true, frame: 1, trim: '9B9995', porch: '77797B', col: '5C5F62', r: 0.95, step: 0.42, gate: 1 }); f.wall(24.6, mid, { to: 2.08, col: '8E8D8A', capped: true });
  f.store(2.16, 5.9, 25.72, 28.4, { trade: 'pizza', name: 'Slice House', frame: GREEN }).pane(2.36, 4.42, 26.46, 27.72, { n: 2, z: 0.08, rim: 0.06 }).pane(2.36, 4.42, 27.8, 28.3, { n: 2, z: 0.08 }).pane(4.68, 5.74, 25.76, 28.3, { door: 1, rim: 0.1, z: 0.55 }); f.wall(24.6, mid, { from: 2.08, col: GREEN, mat: MAT.TRIM, capped: true });
  if (near) f.paint([['A97C48', rect(2.44, 3.32, 26.0, 26.3)], ['A97C48', rect(3.44, 4.34, 26.0, 26.3)]], { d: 0.02, mat: MAT.TRIM });

  // the sign: a black box as deep as a canopy with bulbs along both edges, on two rods
  const B = hung(f, [[1.85, 0], [1.85, 1.7], [5.88, 1.7], [5.88, 0]], 28.58, 29.24, BLACK, { top: '3A3A3B', under: '2A2A2B' }), S = 1.7, T = (t, x, y, cap, o) => B.text(t, S + x, y, cap, { on: BLACK, d: 0.008, ...o });
  if (near) { T('SLICE HOUSE', 1.66, 28.86, 0.25, { face: 'west', col: 'DB3B33', how: 'neon', light: 0.5, max: 2.1 }); T('BY  TONY', 1.66, 28.69, 0.09, { face: 'slab', col: 'E9E4D8', light: 0.3 }); }
  if (!lod) { T('NEW YORK  SICILIAN', 3.36, 29.06, 0.07, { face: 'cond', col: '3C9A58', light: 0.3, max: 1.1 }); T('COAL FIRED  GRANDMA', 3.36, 28.69, 0.07, { face: 'cond', col: '3C9A58', light: 0.3, max: 1.1 }); B.paint([...[2.98, 3.74].map(x => ['F0ECE2', star(S + x, 28.89, 0.1)]), ...cook(S + 0.32, 28.66, 0.48, 0.5)], { d: 0.01, big: 0 }); }
  bulbs(B, [[0.04, 29.19], [B.L - 0.04, 29.19]], { every: 0.155, r: 0.026 }); bulbs(B, [[0.04, 28.62], [B.L - 0.04, 28.62]], { every: 0.155, r: 0.026 });
  if (near) for (const x of [2.5, 5.2]) { const { F, s0 } = f.at(x); h.pen(MAT.METAL, IRON, 3); bar(h.g, F.p(s0, h.y(30.05), x > 3 ? 0.84 : 0), F.p(s0, h.y(29.22), 1.6), 0.013, 3); }
  return h.rest({ plain: true }).done();
}

export function flora(r, lod) {
  const WALL = 'DACCB1', TEAL = '6E908A', GREEN = '2C3930', GREY = 'A3A19A', CAP = '8E8D88', mid = 28.9, TOP = 35, near = lod < 2, Y = [[29.7, 31.1], [32.3, 33.7]];
  const h = new House(r, lod, { wall: WALL, trim: 'CDC0A6', mat: MAT.STUCCO, side: WALL, cope: CAP, lip: 0.03, floors: [29.0, 31.6], win: { trim: 0, sill: false, sashCol: '47413C', depth: 0.08, n: [{ w: 0.26, nx: 1, ny: 1 }, { w: 0.48, nx: 1, ny: 1 }, { w: 0.26, nx: 1, ny: 1 }] } }), f = h.street(1), L = f.L;
  f.bay({ x: 2.03, w: 4.06, d: 1.05, k: 0.52, y0: mid, y1: TOP, ys: Y, full: true, front: [2.4], side: 0.72, flank: { o: { n: [{ w: 1, nx: 1, ny: 1 }] } } }); f.rows([4.98], 1.3, Y, { n: [{ w: 0.5, nx: 1, ny: 1 }, { w: 0.5, nx: 1, ny: 1 }] }); f.wall(mid, TOP, { capped: true });
  f.box(0, L, 34.76, 35.02, 0, 1.16, 'CFC2A8', MAT.STUCCO, 'FLRB'); f.box(0, L, 35.02, 35.1, 0, 1.2, CAP, MAT.METAL, 'FLRT'); // the flat roof runs straight on over bay and recess

  f.store(0.2, 4.24, 25.95, 28.6, { trade: 'florist', name: "Angel's Flowers", frame: GREEN }).pane(0.4, 2.2, 26.5, 28.4, { n: 2, z: 0.1 }).pane(2.4, 3.3, 26.0, 28.4, { door: 1, rim: 0.09, z: 0.4 }).pane(3.45, 4.1, 26.5, 28.4, { z: 0.1 }); f.wall(25, mid, { to: 4.34, col: GREEN, mat: MAT.TRIM, capped: true });
  f.entry(4.66, 5.62, 28.25, { r: 0.45, trim: GREY, col: '6F6B62', frame: 1 }); f.wall(25, mid, { from: 4.34, col: GREY, capped: true });
  f.awning(0.1, 4.45, 28.5, 29.02, 2.02, TEAL, { kind: 'dome', val: 0.24 }); if (near) { f.text("Angel's Flowers", 1.62, 28.32, 0.13, { face: 'script', col: 'DCE4DE', on: TEAL, d: 2.058 }); f.text('CARDS · GIFTS', 3.5, 28.33, 0.09, { face: 'serif', col: 'DCE4DE', on: TEAL, d: 2.058 }); }
  if (near) [0.5, 0.86, 1.24, 1.6, 1.98].forEach((x, i) => { const y = f.low(x); f.box(x - 0.13, x + 0.13, y, y + 0.34, 0.36, 0.62, ['59665F', '6B4A3C', '3E4A55'][i % 3], MAT.TRIM, 'FLR'); flowers(f, x, y + 0.22, 0.49, { r: 0.12, tone: i, tall: 0.34 }); });
  return h.rest({ plain: true }).done();
}

export function taco(r, lod) {
  const WALL = '5C626B', GREY = 'A4A9AD', ROOF = '5E3B38', DARK = '463B39', RUST = '7A4B3F', IRON = '202326', BLACK = '25272A', ORANGE = 'D9622F', GLOW = 'CE8D46', mid = 29.2, TOP = 33.85, near = lod < 2;
  const h = new House(r, lod, { wall: WALL, trim: GREY, mat: MAT.STUCCO, side: 'B5B0A4', cope: '8C8B88', lip: 0.03, floors: [28.7, 31.2], win: { trim: 0.05, proj: 0.02, trimCol: 'D5D6D3', sashCol: 'E0E1DD', depth: 0.12, sill: false, n: [{ w: 0.5, nx: 1, ny: 1 }, { w: 0.5, nx: 1, ny: 1 }] } }), f = h.street(0), L = f.L, UP = [1.9, 4.8, 8.1, 11.2];
  f.rows(UP, 1.25, [[31.88, 33.2]]); for (const [a, b] of [[1.25, 3.4], [3.75, 5.95], [6.45, 8.35], [9.05, 10.95]]) f.win(a, b, 29.5, 30.3, { trim: 0.14, proj: 0.05, trimCol: GREY, sashCol: GREY, n: [{ w: 1, nx: 1, ny: 1 }] }); f.wall(mid, TOP, { capped: true }); for (const x of UP) balc(f, x - 0.8, x + 0.8, 31.32, 0.45, 0.95, IRON);
  // the mansard and its eave of dark boards on beams
  const all = f.line(0, L); bands(h, all, [[DARK, [[0, 33.78], [1.02, 34.12]]], [RUST, [[1.02, 34.12], [1.08, 34.16], [1.1, 34.54]]]]); bands(h, all, [[ROOF, [[1.1, 34.52], [0.1, 36.14]]]], MAT.ROOF_SHINGLE); bands(h, all, [['9D968A', [[0.1, 36.12], [0.17, 36.15], [0.17, 36.28], [-0.1, 36.3]]]]);
  if (near) for (const x of [0.14, 3.35, 6.45, 9.65, L - 0.14]) { f.box(x - 0.12, x + 0.12, 33.68, 34.1, 0, 0.98, DARK, MAT.TRIM, lod ? 'FLRB' : 'FLRB'); f.box(x - 0.1, x + 0.1, 33.8, 34.08, 0.98, 1.0, RUST, MAT.TRIM, 'F'); }

  // taqueria, two iron gates between grey posts, a yoga room upstairs
  f.store(0.5, 6.18, 25.98, 28.95, { trade: 'taqueria', name: 'Tacolicious', frame: '1D1F21' }).pane(0.6, 2.34, 26.4, 28.85, { n: 2, z: 0.12 }).pane(2.5, 4.24, 26.4, 28.85, { n: 2, z: 0.12 }).pane(4.42, 5.44, 26.02, 28.85, { door: 1, rim: 0.09, z: 0.5 }).pane(5.58, 6.1, 26.4, 28.85, { z: 0.12 });
  f.entry(6.86, 8.14, 28.9, { r: 0.75, gate: 1, col: '26282B', porch: '4A4F56' }); f.entry(8.92, 10.44, 28.9, { r: 0.95, gate: 1, step: 0.22, stone: 'BC683C', doors: 2, col: '2B2D30', porch: '8D8674' }); f.wall(25.2, mid, { capped: true });
  if (near) { for (const [a, b] of [[0.1, 0.42], [6.26, 6.7], [8.3, 8.76], [10.6, 11.0]]) f.box(a, b, 25.4, 28.98, 0, 0.07, GREY); f.box(0.1, 11, 28.98, 29.16, 0, 0.11, GREY); f.box(8.4, 8.62, 27.3, 27.86, 0.07, 0.22, 'C8562E'); f.box(10.72, 10.9, 27.4, 27.8, 0.07, 0.2, 'CC7434'); }
  f.awning(0.7, 6.1, 28.5, 29.3, 1.8, BLACK, { val: 0.2 }); f.awning(7.75, 11.6, 28.93, 29.35, 0.95, GLOW, { val: 0.3, words: near ? 'GLOW  YOGA & WELLNESS' : '', face: 'sans', ink: 'F5E9D2' });
  f.blade(7.2, 30.12, 30.7, 0.47, 1.27, ORANGE, [['tacolicious', 0.2, 0.17, { face: 'round' }]], { t: 0.035, col: 'F6EBDD', edge: 'E3D9CA', glow: 0.25 });
  roundel(f, 7.2, 29.88, 0.68, 0.32, { t: 0.04, c: 'C95A2C', ring: ORANGE, face: ORANGE, art: (x, y, k) => [['F3EDE2', [...Array.from({ length: 13 }, (_, i) => { const t = i / 12 * Math.PI, q = k * (i % 2 ? 0.6 : 0.66); return [x + Math.cos(t) * q, y - k * 0.1 + Math.sin(t) * q]; })]]] });
  if (near) { f.text('GLOW', 10.02, 30.06, 0.1, { face: 'round', col: '55D07A', on: '35393C', how: 'neon', light: 0.6, d: -0.085 }); f.text('YOGA', 10.0, 29.74, 0.2, { face: 'round', col: 'FF5C3A', on: '35393C', how: 'neon', light: 0.6, d: -0.085 }); }
  return h.rest({ plain: true }).done();
}

export function niks(r, lod) {
  const WALL = 'BBA87E', TRIM = 'DAD6CA', BLACK = '202123', mid = 30.2, TOP = 37.2, near = lod < 2, Y = [[31.55, 33.2], [34.4, 36.05]];
  const h = new House(r, lod, { wall: WALL, trim: TRIM, mat: MAT.STUCCO, side: 'B3A47F', cope: 'BDB9AE', lip: 0.03, floors: [30.8, 33.7], win: { trim: 0.12, proj: 0.045, trimCol: TRIM, sashCol: 'E7E5DE', depth: 0.12, n: DH, sill: true } }), f = h.street(1), L = f.L;
  f.bay({ x: 4.55, w: 2.9, d: 0.9, k: 0.5, y0: 30.2, y1: TOP, ys: Y, full: true, front: [0.72, 0.72], side: 0.55 }); f.rows([1.62], 0.95, Y); f.wall(mid, TOP);
  const P = f.bays[0].P, all = [...f.line(6.0, L), ...P.slice(1), ...f.line(0, 3.1).slice(1)]; bands(h, P, [[TRIM, [[0, 30.18], [0.09, 30.2], [0.09, 30.3], [0, 30.33]]], ['A08C5A', skin(30.33, 31.26, 0.02)], [TRIM, bead(31.42, 0.45, 0.2)], [TRIM, line(34.25)]]); h.crown(all, 37.65, 'classic', { c: TRIM, size: 0.62, out: 0.8, every: 0.5, block: [0.1, 0.15, 0.3] });

  // an arched porch with steps, and the bar: glass bricks in a black wall under a black awning
  f.entry(1.12, 2.88, 29.68, { arch: true, r: 1.35, step: 0.3, col: '4A3A2C', porch: 'A08F6A', gate: 1 }); f.wall(25.5, mid, { to: 3.08, capped: true });
  f.store(3.2, 6.0, 26.62, 29.3, { trade: 'bar', name: "Tony Nik's Cafe", frame: '17181A' }).pane(3.3, 4.2, 26.66, 29.2, { door: 1, rim: 0.12, z: 0.3 }).pane(4.45, 5.92, 27.3, 29.15, { n: 8, z: 0.06, frame: 'A9B0AC', rim: 0.02 }); f.wall(25.5, mid, { from: 3.08, col: BLACK, mat: MAT.TRIM, capped: true });
  if (!lod) for (let i = 1; i < 10; i++) f.box(4.45, 5.92, 27.3 + i * 0.185 - 0.012, 27.3 + i * 0.185 + 0.012, -0.06, -0.035, 'A9B0AC', MAT.TRIM, 'FTB');
  f.awning(3.12, 6.04, 29.36, 29.92, 0.95, BLACK, { val: 0.16 }); if (near) f.box(3.0, 3.12, 26.2, 30.0, 0, 0.07, '8E805F');

  // the sign: rusty black sheet with a raised middle, a name in script over square letters, on both sides; its tubes light it at night
  const x = 3.86, z0 = 0.98, z1 = 3.26, w = z1 - z0, t = 0.16, low = 30.45, top = 31.26, EDGE = [[0, low], [w, low], [w, top], [w - 0.42, top], [w - 0.52, top + 0.12], [0.5, top + 0.12], [0.4, top], [0, top]], { F, s0 } = f.at(x), V = (p, k) => F.p(s0 + k, h.y(p[1]), z0 + p[0]);
  h.pen(MAT.METAL, '4A322A', 5); EDGE.forEach((a, i) => { const b = EDGE[(i + 1) % EDGE.length], n = [b[1] - a[1], a[0] - b[0]]; h.g.quad(V(a, -t), V(b, -t), V(b, t), V(a, t), [F.n[0] * n[0], n[1], F.n[1] * n[0]]); });
  for (const [i, k] of faces(f, x, z0, z1, t).entries()) { const turn = p => i ? [w - p[0], p[1]] : [p[0], p[1]], own = i ? EDGE : EDGE.map(([a, b]) => [w - a, b]); k.paint([[BLACK, own], ['8E3A2C', rect(0.36, 0.98, low + 0.14, low + 0.17).map(turn)]], { d: 0.004, big: 2 }); if (!near) continue; const O = { on: BLACK, d: 0.012, light: 0.7 }; k.text("Tony Nik's", w * 0.5, low + 0.48, 0.25, { ...O, face: 'script', col: 'D9C79A', how: 'glow', max: w - 0.4 }); k.text('CAFE', i ? w * 0.62 : w * 0.62, low + 0.1, 0.27, { ...O, face: 'round', col: 'CDB68C', how: 'glow', max: 1.2 }); }
  tubes(f, x, t, [['E8503A', 0.011, [[z0 + 0.36, low + 0.24], [z0 + 0.95, low + 0.24]]], ['59C27A', 0.011, [[z0 + 0.36, low + 0.32], [z0 + 0.95, low + 0.32]]]]);
  if (near) { h.pen(MAT.METAL, '2A2623', 3); for (const y of [low + 0.12, top - 0.06]) bar(h.g, F.p(s0, h.y(y), 0.6), F.p(s0, h.y(y), z0 + 0.02), 0.022, 4); }
  return h.rest({ plain: true }).done();
}
