// 552 to 566 Columbus Avenue, on the corner of Union Street across from the square: a cream house with three rose bays and a rose round tower over the corner café, and the big painted board that hangs before its Union Street side.
// As photographs of 2016 show it; sizes from the laser scan of 2023. x: metres from the left end of a front as somebody sees it from the street; heights: metres above the sea.
import { House, MAT, bar, col, shade, sweep } from './hand.js';
import { F0, NONE, bulbs, flight, ladder, landing, off, teeth, turn } from './bits.js';
import { irons } from './orders.js';
import { disc, stroke } from './mural.js';

// The relief between two windows, drawn for this house after the look of the old ones: on a dark field two pillars of red clay with a notch, pale drops in columns beside them, a flower like a spear over a gable between them
function totem(f, m, y0, w, high) {
  const h = f.h, P = l => l.map(([a, b]) => [m + a * w, y0 + b * high]), box = (a, b, c, e) => P([[a, c], [b, c], [b, e], [a, e]]), drop = (x, y, k = 1) => P([[x, y - 0.06 * k], [x + 0.024 * k, y + 0.02 * k], [x, y + 0.055 * k], [x - 0.024 * k, y + 0.02 * k]]);
  f.box(m - w / 2, m + w / 2, y0, y0 + high, 0, 0.045, h.lod > 1 ? '5E4E47' : '32362F', MAT.TRIM, h.lod ? 'F' : null); if (h.lod > 1) return;
  const near = !h.lod, list = [['3B464B', box(-0.14, 0.14, 0.04, 0.96)]];
  for (const s of [-1, 1]) {
    const q = (a, b) => [s * a, s * b].sort((x, y) => x - y);
    list.push(['C2AE80', box(...q(0.14, 0.33), 0.14, 0.94)], ['A4665A', box(...q(0.165, 0.305), near ? 0.12 : 0.16, 0.92)]);
    if (near) list.push(['32362F', disc(m + s * 0.19 * w, y0 + 0.5 * high, 0.075 * w, 8)], ['B9B3A0', drop(s * 0.235, 0.075)]); else list.push(['7C7F6C', box(...q(0.36, 0.45), 0.08, 0.92)]);
  }
  if (near) for (const x of [-0.445, -0.372, 0.372, 0.445]) for (let i = 0; i < 5; i++) list.push(['C6C9AE', drop(x, 0.14 + i * 0.18)]);
  list.push(['C5CE9E', P([[0, 0.3], [0.035, 0.5], [0.085, 0.6], [0.02, 0.58], [0, 0.66], [-0.02, 0.58], [-0.085, 0.6], [-0.035, 0.5]])], ['C2A253', P([[-0.13, 0.07], [-0.07, 0.07], [0, 0.19], [0, 0.27]])], ['C2A253', P([[0.07, 0.07], [0.13, 0.07], [0, 0.27], [0, 0.19]])]);
  if (near) list.push(['C5CE9E', drop(0, 0.79, 1.1)], ['C5CE9E', drop(0, 0.93, 0.7)]);
  f.paint(list, { d: 0.05, big: 7, mat: MAT.TRIM });
}

export function pink(r, lod) {
  const PINK = 'A58277', CREAM = 'D0BBA2', RIB = '7A8074', DARK = '50564F', FOOT = '5A5F58', TRIM = 'D8D3C8', IRON = 'CDB792', BROWN = '6F5A57', GREEN = '4A5A52', DOME = '2F5F55', GROUND = 'C4B196', RUST = '7A5F4C', foot = 24.2, mid = 28.56, TOP = 36.4, Y = [[29.72, 31.6], [33.04, 34.9]];
  const h = new House(r, lod, { wall: PINK, trim: TRIM, side: 'C0AC94', cope: '44474A', lip: 0.05, floors: [29.0, 32.3], win: { trim: 0.11, proj: 0.05, trimCol: TRIM, depth: 0.12, n: [{ w: 1, split: 0.66, nx: 1, lx: 2 }], sashCol: '747A7C', sill: { out: 0.13, h: 0.1, w: 0.05, col: TRIM }, cover: 3 } });
  const F = l => h.uv(l, F0), f = h.street(0), u = h.street(1), L = f.L, U = u.L, bay = { d: 1.05, y0: 28.66, y1: TOP, ys: Y, full: true };

  // ---- cream walls with three rose bays, and a rose round tower over the corner
  f.bay({ ...bay, x: 14.69, w: 3.35, k: 0.8, front: [1.42], side: 0.72 }); f.bay({ ...bay, x: 7.92, w: 3.1, k: 0.68, front: [1.16], side: 0.68 }); f.rows([17.76], 0.86, Y).rows([10.91], 0.78, Y).rows([4.61], 0.78, Y); f.wall(mid, TOP, { col: CREAM, from: 2.55 });
  u.bay({ ...bay, x: 4.1, w: 3.5, k: 0.8, front: [1.42], side: 0.72 }); u.rows([1.35], 0.66, Y).rows([6.95], 0.62, [[30.42, 31.24], [34.0, 34.84]], { n: 1, trim: 0.09 }); u.wall(mid, TOP, { col: CREAM, to: 10.75 }); if (lod < 2) u.box(9.48, 9.72, 29.4, 29.66, 0, 0.015, 'A3957F', MAT.TRIM, 'F');
  const T = F(turn(502.23, 22.0, 1.82, lod ? [204, 234.4, 277.6, 311.4, 354.6, 378.4, 421.6, 447, 472.9] : [204, 219, 234.4, 277.6, 294.4, 311.4, 354.6, 366.5, 378.4, 421.6, 438.7, 455.8, 472.9])), q = h.free(T), R = q.spans(), W_ = lod ? [2, 4, 6] : [3, 6, 9];
  for (const i of W_) q.rows([(R[i][0] + R[i][1]) / 2], 1.1, Y); q.wall(28.66, TOP); h.ceiling([...T].reverse(), 28.66, shade(col(FOOT), 0.8), MAT.STUCCO); h.flat(T, 36.06, 1, '8E8A82');
  // dark ribs under the coping, a dark foot under everything rose, reliefs between the floors on the tower and on the fronts of the bays
  for (const l of [f.line(2.6, L), T, u.line(0, 10.7)]) { h.pen(MAT.TRIM, DARK, 3); sweep(h.g, l, [[0.014, -0.27], [0.014, 0.27]], { y: h.y(35.68), ends: false }); if (lod < 2) for (const k of [-0.17, 0, 0.17]) h.belt(l, 35.68 + k, lod ? [[0.014, -0.055], [0.06, 0], [0.014, 0.055]] : [[0.014, -0.06], [0.05, -0.045], [0.066, 0], [0.05, 0.045], [0.014, 0.06]], RIB); else { h.pen(MAT.TRIM, '6B7168', 3); sweep(h.g, l, [[0.03, -0.24], [0.03, 0.24]], { y: h.y(35.68), ends: false }); } }
  for (const l of [f.bays[0].P, f.bays[1].P, u.bays[0].P, T]) { h.pen(MAT.STUCCO, FOOT, 3); sweep(h.g, l, [[0.02, 28.66], [0.02, 28.92], [0, 28.93]], { y: h.y(0), ends: false }); }
  for (const b of [...f.bays, ...u.bays]) { const k = h.free(b.fronts[1]); totem(k, k.L / 2, 31.86, 1.0, 1.0); } for (const i of W_) totem(q, (R[i][0] + R[i][1]) / 2, 31.86, 1.2, 1.02);

  // ---- the ground floor on the avenue: the corner café with yellow doors, the barber behind a folding gate, a café, white posts between them
  const YELLOW = 'B9975C', bar0 = { trade: 'cafe', name: "Mario's Bohemian Cigar Store", frame: YELLOW }, glass = (g, a, b, y = 27.75, o = {}) => g.pane(a, b, 25.95, y, o);
  f.store(0.5, 5.81, 25.35, 28.4, bar0); glass(f, 0.6, 1.95); f.porch(2.42, 4.36, 27.75, { b0: 2.46, b1: 4.32, r: 0.16, doors: 2, head: 27.6, lamp: false }); glass(f, 4.52, 5.76); f.store(6.51, 13.31, 25.45, 28.4, { trade: 'barber', name: 'Precision Cuts', frame: 'D2C6AA' }); f.pane(6.56, 8.21, 25.5, 27.75, { n: 1 }); glass(f, 8.91, 11.96, 27.75, { n: 2 }); f.porch(12.36, 13.31, 27.75, { b0: 12.41, b1: 13.26, r: 0.4, doors: 1, sill: 0.6 }); f.store(13.91, L - 0.1, 25.65, 28.4, { trade: 'cafe', frame: TRIM }); f.porch(14.06, 15.26, 27.8, { b0: 14.11, b1: 15.21, r: 0.35, doors: 1, sill: 0.6 }); glass(f, 15.66, L - 0.3, 27.8, { n: 2 }); f.wall(foot, mid, { col: GROUND, capped: true });
  if (lod < 2) for (const [a, b] of [[5.83, 6.43], [8.27, 8.76], [12.01, 12.31], [13.39, 13.91]]) f.box(a, b, foot, 28.1, 0, 0.07, TRIM, MAT.TRIM, lod ? 'F' : 'FLR'); if (lod < 2) irons(f, Array.from({ length: 8 }, (_, i) => { const a = 6.61 + i * 0.2; return [[a, 25.5, a + 0.2, 27.7], [a + 0.2, 25.5, a, 27.7], [a, 25.5, a, 27.7]]; }).flat(), { d: 0.03, r: 0.012, c: '5E4A40' });
  // on Union Street: narrow windows and a side door between white posts that carry a stripe of blue tiles, the café's window under two rows of small panes, black glass at the corner
  const PALE = 'D2C6AA', small = { n: 1, trim: 0.07, trimCol: PALE, sashCol: PALE, sill: false, cover: 1 }; for (const a of [2.62, 5.38]) u.win(a, a + 0.9, 27.16, 27.56, small).win(a, a + 0.9, 25.85, 27.0, small);
  u.entry(4.02, 4.86, 27.62, { r: 0.22, col: '55553F', step: 0.1 }); u.store(9.0, 10.6, 25.0, 28.35, { ...bar0, frame: PALE }); u.pane(9.14, 10.56, 27.8, 28.26, { n: 3 }); u.pane(9.14, 10.56, 27.22, 27.68, { n: 3 }); u.pane(9.14, 10.56, 25.62, 27.08, { n: 1 });
  u.store(11.12, U - 0.5, 25.0, 28.35, { ...bar0, frame: PALE }); u.pane(11.3, U - 0.56, 27.86, 28.3, { n: 2 }); u.pane(11.42, U - 0.56, 25.5, 27.56, { n: 1 }); u.wall(foot, mid, { col: GROUND, capped: true }); u.strip(28.4, 'CDBF9F', 0.9, 0, 11.0);
  const post = (g, x) => { g.box(x - 0.18, x + 0.18, foot, 28.02, 0, 0.07, TRIM, MAT.TRIM, lod ? 'F' : 'FLR').box(x - 0.055, x + 0.055, 25.3, 27.92, 0.07, 0.073, '3F4C5E', MAT.TILE, 'F'); if (lod) g.box(x - 0.22, x + 0.22, 28.02, 28.34, 0, 0.1, TRIM, MAT.TRIM, 'F'); else g.box(x - 0.2, x + 0.2, 28.02, 28.1, 0, 0.09, TRIM).box(x - 0.19, x + 0.19, 28.1, 28.24, 0, 0.08, TRIM).box(x - 0.24, x + 0.24, 28.24, 28.36, 0, 0.13, TRIM); };
  if (lod < 2) { for (const x of [2.3, 3.79, 5.1, 6.52, 8.64, 10.84]) post(u, x); post(f, 2.18); }
  // the white square post at the tip carries the tower
  h.pen(MAT.TRIM, TRIM, 3); sweep(h.g, F(turn(503.1, 21.4, 0.35, [378.9, 468.9, 558.9, 648.9])), [[[0, 24.3], [0, 28.0], [0.03, 28.05], [0.035, 28.14], [0.07, 28.28], [0.08, 28.4], [0.08, 28.62]], [[0, 24.3], [0, 28.0], [0.08, 28.34], [0.08, 28.62]], [[0, 24.3], [0, 28.62]]][lod], { y: h.y(0), closed: true });
  if (lod < 2) for (const [a, b] of [[0.55, 2.0], [4.47, 5.8]]) f.box(a, b, 25.3, 25.86, 0, 0.03, '8A6455', MAT.TRIM, lod ? 'F' : 'FLRT');
  if (lod < 2) for (const [g, x, w] of [[f, 5.14, 1.1], [u, 12.26, 1.4]]) { for (const [t, y] of [['BOHEMIAN', 26.98], ['CIGAR STORE', 26.7]]) g.text(t, x, y, 0.15, { face: 'roman', col: 'E4DCC4', on: '2A2C2E', d: -0.12, how: 'gold', max: w }); g.text('Caffè', x, 26.28, 0.24, { face: 'script', col: 'E4DCC4', on: '2A2C2E', d: -0.12, how: 'gold' }); }

  // ---- awnings: a green half barrel that ends at the corner, its bulbs below it, brown and green cloth with scallops
  { const all = [off(f, 8.66), off(f, 0.3)], y = h.y(28.42), P = [[1.3, -1.16], [1.3, -0.92], [1.22, -0.6], [1.0, -0.31], [0.6, -0.09], [0.03, 0]]; h.pen(MAT.CLOTH, DOME, 7, 0, 0xff, 0); sweep(h.g, all, lod > 1 ? [P[0], P[1], P[3], P[5]] : P, { y, ends: false });
    for (const [x, left] of [[0.3, 1], [8.66, 0]]) { const k = h.free(left ? [off(f, x, 1.3), off(f, x, 0.02)] : [off(f, x, 0.02), off(f, x, 1.3)]), X = o => (left ? o : 1.3 - o) * k.L / 1.3; k.paint([[DOME, [[0.03, -1.16], ...P].map(([o, v]) => [X(o), 28.42 + v])]], { d: 0.0, big: 7, mat: MAT.CLOTH }); if (left && lod < 2) { cup(k, DOME); } }
    if (lod < 2) { h.pen(MAT.CLOTH, shade(col(DOME), 0.55), 7, 0, 0xff, 0); sweep(h.g, all, [...P].reverse().map(([o, v]) => [o - 0.015, v - 0.015]), { y, ends: false }); f.text('FOCACCIA SANDWICHES', 6.1, 27.29, 0.15, { face: 'sans', col: 'DDE2D8', on: DOME, d: 1.306, max: 3.6 }); f.text('ESPRESSO', 1.35, 27.29, 0.15, { face: 'sans', col: 'DDE2D8', on: DOME, d: 1.306, max: 1.6 }); f.text('BEER · WINE', 3.2, 27.29, 0.15, { face: 'sans', col: 'DDE2D8', on: DOME, d: 1.306, max: 1.5 }); } if (!lod) bulbs(f, [[0.35, 27.18], [8.56, 27.18]], { every: 0.44, r: 0.034, c: 'F2CE84', out: 1.24 }); }
  f.awning(9.47, 14.31, 27.74, 28.69, 1.5, BROWN, { val: 0.26, words: 'Precision Haircuts', face: 'serif', ink: 'E8E2D6' }); teeth(f, 9.47, 14.31, 27.48, 1.53, BROWN); f.awning(14.39, L - 0.15, 27.72, 28.5, 1.5, GREEN, { val: 0.26 }); teeth(f, 14.39, L - 0.15, 27.46, 1.53, GREEN);

  // ---- the cream-yellow fire escape: two landings round the second bay, ladders, the bow over the roof
  for (const y of [29.26, 32.65]) landing(f, [[7.66, 1.05], [7.66, 1.95], [9.01, 1.95], [10.41, 1.0], [12.91, 1.0], [12.91, 0.02]], [[7.66, 1.05], [8.58, 1.05], [9.47, 0], [12.91, 0]], y, 0.88, IRON);
  flight(f, 9.06, 29.3, 8.06, 32.65, 1.18, 1.62, IRON); if (lod < 2) { const pt = (a, y, d) => { const { F: G, s0 } = f.at(a); return G.p(s0, h.y(y), d); }; h.pen(MAT.METAL, IRON, 3); for (const y of [29.26, 32.65]) for (const [a, d, b] of [[7.81, 1.9, 1.05], [8.91, 1.9, 1.05], [10.61, 0.95, 0], [12.71, 0.95, 0]]) bar(h.g, pt(a, y - 0.04, d), pt(a, y - 0.75, b), 0.016, lod ? 3 : 5); }
  ladder(f, 12.06, 32.7, 37.5, { c: IRON, d: 0.32, edge: TOP });
  poster(h, u, F([[502.55, 24.0], [498.65, 30.5]]), 34.75, 38.45, RUST);
  return h.rest({ plain: true }).done();
}

// A steaming cup on its saucer, painted on the end of the awning
function cup(k, ground) {
  const c = 'C4D2C6', line = (l, w) => [c, stroke(l, w)], oval = Array.from({ length: 10 }, (_, i) => [0.6 + 0.2 * Math.cos(i / 5 * Math.PI), 27.93 + 0.035 * Math.sin(i / 5 * Math.PI)]);
  k.paint([[c, [[0.36, 27.94], [0.39, 27.78], [0.5, 27.64], [0.7, 27.64], [0.81, 27.78], [0.84, 27.94]]], [ground, oval], line([[0.83, 27.88], [0.93, 27.88], [0.94, 27.78], [0.8, 27.72]], 0.035), line([[0.24, 27.62], [0.34, 27.56], [0.6, 27.53], [0.86, 27.56], [0.96, 27.62]], 0.045), ...[0.48, 0.6, 0.72].map(x => line([[x, 28.0], [x - 0.025, 28.06], [x + 0.02, 28.12]], 0.022))], { d: 0.006, mat: MAT.CLOTH });
}

// The painted board on its steel frame that hangs before the upper floor of Union Street, turned towards whoever comes down the avenue; the picture on it was drawn for this place. ends: its right and left end as seen from there
function poster(h, u, ends, y0, y1, rust) {
  const lod = h.lod, k = h.free(ends), L = k.L, SKY = 'C9D6DC', BAND = '34497A', H = y1 - y0, S = lod > 1 ? 'FLRTB' : null, x0 = 0.2, x1 = L - 0.2, X = v => x0 + v * (x1 - x0), Y = v => y0 + 0.2 + v * (H - 0.4), box = (a, b, c, e) => [[X(a), Y(c)], [X(b), Y(c)], [X(b), Y(e)], [X(a), Y(e)]];
  k.box(0, L, y0, y1, -0.12, 0, 'A6A9A6', MAT.METAL, S);
  if (lod > 1) k.box(x0, x1, Y(0.2), Y(1), 0, 0.02, 'C4CDCB', MAT.TRIM, 'F').box(x0, x1, Y(0), Y(0.2), 0, 0.02, BAND, MAT.TRIM, 'F');
  else {
    const hill = [[0, 0.21], [0.46, 0.21], [0.4, 0.33], [0.31, 0.44], [0.2, 0.5], [0.1, 0.45], [0, 0.36]], trees = [[0, 0.2], [0.5, 0.2], [0.42, 0.27], [0.28, 0.31], [0.13, 0.27], [0, 0.3]], P = l => l.map(([a, b]) => [X(a), Y(b)]), sag = v => 0.985 - 0.09 * Math.sin(Math.PI * (v * 2 % 1));
    k.board(x0, x1, Y(0), Y(1), SKY, [], { deep: 0.02, glow: 0.22 });
    k.paint([['E9C46A', disc(X(0.31), Y(0.66), 0.55, 24)], ['9DB4A0', P(hill)], ['F1EEE4', box(0.166, 0.214, 0.46, 0.86)], ['D8D3C4', box(0.2, 0.214, 0.46, 0.86)], ...[0.173, 0.184, 0.195, 0.205].map(x => ['6E7F88', box(x, x + 0.005, 0.76, 0.83)]), ['5E7F6A', P(trees)], [BAND, box(0, 1, 0, 0.2)], ...Array.from({ length: 13 }, (_, i) => { const x = i / 13; return [['4B7F58', 'F1EEE4', 'AE3C3C'][i % 3], P([[x + 0.012, sag(x + 0.012)], [x + 0.062, sag(x + 0.062)], [x + 0.037, sag(x + 0.037) - 0.085]])]; })], { d: 0.026, big: 7, mat: MAT.TRIM });
    k.text('NORTH BEACH', X(0.73), Y(0.58), 0.62, { face: 'deco', col: 'A83A36', on: SKY, d: 0.034, max: (x1 - x0) * 0.5 }); k.text('Festival', X(0.73), Y(0.31), 0.72, { face: 'script', col: BAND, on: SKY, d: 0.034, max: (x1 - x0) * 0.42 }); k.text('GRANT AVENUE  ·  EVERY JUNE', X(0.5), Y(0.055), 0.32, { face: 'sans', bold: 1, col: 'E6EAE8', on: BAND, d: 0.034, max: (x1 - x0) * 0.9 });
  }
  // the steel behind it: a second board, a deck between them, beams that hold both from the roof; a walk with a rope before it
  k.box(0, L, 36.95, y1, -0.95, -0.83, '8B8F8C', MAT.METAL, S); if (lod > 1) return; k.box(0.02, L - 0.02, y1 - 0.16, y1 - 0.08, -0.83, -0.12, '55595A', MAT.METAL, 'TB'); k.box(0.05, L - 0.05, y0 - 0.14, y0 - 0.06, 0, 0.88, '4E5253', MAT.METAL, 'FLRTB');
  const at = (g, x, y, d) => { const { F, s0 } = g.at(x); return F.p(s0, h.y(y), d); }, n = lod ? 3 : 5; for (const x of [0.9, 2.85, 4.75, 6.7]) { k.box(x - 0.07, x + 0.07, 36.52, 36.7, -3.4, -0.12, '6A6E6E', MAT.METAL, 'FLRTB'); h.pen(MAT.METAL, '6A6E6E', 3); bar(h.g, at(k, x, 36.7, -3.3), at(k, x, y1 - 0.2, -0.95), 0.04, n); bar(h.g, at(k, x, y0 - 0.1, 0.8), at(k, x, y0 + 0.9, 0.02), 0.02, n); }
  if (!lod) { h.pen(MAT.METAL, '7C8080', 3); for (const y of [0.45, 0.9]) bar(h.g, at(k, 0.05, y0 - 0.06 + y, 0.86), at(k, L - 0.05, y0 - 0.06 + y, 0.86), 0.01, 4); for (const x of [0.05, 1.9, 3.79, 5.7, L - 0.05]) bar(h.g, at(k, x, y0 - 0.06, 0.86), at(k, x, y0 + 0.86, 0.86), 0.016, 4); }
  // rusty struts and a stove pipe on the wall below
  const T = lod ? 'F' : 'FLRB'; u.box(6.02, 6.1, 33.1, 34.6, 0, 0.14, rust, MAT.METAL, T).box(9.92, 10.0, 33.6, 34.6, 0, 0.14, rust, MAT.METAL, T); h.pen(MAT.METAL, rust, 3); bar(h.g, at(u, 8.7, 34.7, 0.12), at(u, 8.7, 32.9, 0.12), 0.085, lod ? 4 : 8); bar(h.g, at(u, 8.7, 32.95, 0.12), at(u, 9.85, 31.2, 0.12), 0.085, lod ? 4 : 8);
}
