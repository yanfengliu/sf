// Columbus Avenue between Broadway and Vallejo Street, the smaller houses: Big Al's on Broadway; on the south-west side the blue house with the bellied balcony, the orange trattoria, the long low restaurant with its clock, the white hotel, Mona Lisa, Molinari's delicatessen and the hardware store on the corner.
// As photographs of 2016 to 2023 show them, sizes from the laser scan of 2023. x: metres from the left end of a front as somebody sees it from the street; heights: metres above the sea.
import { House, MAT, blocks, col, shade } from './hand.js';
import { DH, FLAG, NONE, attic, balc, bulbs, clock, cook, faces, flag, hung, ladder } from './bits.js';
import { disc, stroke } from './mural.js';
import { field, irons, pilaster, scroll, spot } from './orders.js';

// ---- Big Al's, 556 Broadway: a narrow mauve house with two bays under a marquee of letters and a black sign seven metres high with bulbs all round it
export function bigAl(r, lod) {
  const WALL = 'A7A1A6', TRIM = '8A7678', RED = '64403E', STEEL = 'A9AEB6', foot = 21.4, mid = 26.4, top = 32.95, UP = [[27.1, 28.75], [30.25, 31.9]];
  const h = new House(r, lod, { wall: WALL, trim: TRIM, side: 'B4AEA6', floors: [27.1, 30.2], win: { trim: 0.1, depth: 0.1, sashCol: '5A5352', n: DH, sill: { out: 0.06, h: 0.08, w: 0.03 } } }), f = h.street(13, 15, [h.P(13), h.P(16)]);
  for (const [x, w, k, a] of [[0.88, 1.74, 0.4, 0.68], [4.3, 2.6, 0.55, 0.95]]) f.bay({ x, w, d: 0.85, k, y0: mid, y1: top, ys: UP, front: [a], side: 0.46, full: true, belts: [29.2, 29.85, 32.15] });
  f.rows([2.28], 0.55, UP, { trim: 0.07 }); f.wall(mid, top); f.crown(33.38, 'mould', { c: 'B9B3B4', size: 1.1, out: 2 }); if (lod < 2) blocks(h.g, f.line(), { every: 0.62, w: 0.2, h: 0.24, d: 0.26, y: h.y(32.98), off: 0.02, col: col(RED), mat: MAT.TRIM });
  f.pipe(2.78, 27, 34.5, 'DCD8D0', 0.11, 0.15); balc(f, 1.78, 2.98, 29.72, 0.82, 0.95, 'CFCBC4', { stays: 1 });
  // a gate under a round black hood, the shop behind steel and glass
  f.entry(0.38, 1.5, 24.35, { gate: 1, r: 0.7, col: '2A2422' }); f.shop(1.85, 6.05, 24.75, { name: "Big Al's", trade: 'smoke', no: '556', look: { fam: 'alu', frame: 'B4B6B6', ...NONE, base: { k: 'panel', col: '8C8E90', h: 0.45 }, goods: 0, neon: 1, door: 0.3 } }); f.wall(foot, mid); f.shell(0.3, 1.58, 24.36, 24.98, 0.55, '1F1D1D', { n: 5, val: 0.06 });
  // the marquee
  const Q = hung(f, [[0.1, 0], [1.3, 2.55], [4.75, 2.55], [6.0, 0]], 25.02, 26.45, STEEL, { mat: MAT.METAL, lamps: 3 }), words = [["BIG AL'S", 'SMOKE', '& CIGARS', 'GIFTS', 'OPEN LATE'], ["BIG AL'S", 'SMOKE', 'AND', 'GIFTS', 'OPEN LATE'], ["BIG AL'S", 'CIGARS', 'GIFTS', 'NOVELTIES', 'OPEN LATE']];
  Q.spans().forEach(([a, b], i) => { Q.board(a + 0.09, b - 0.09, 25.13, 26.34, 'E3E1D8', lod < 2 ? words[i].map((t, j) => [t, (a + b) / 2, 26.34 - 0.236 * (j + 1) + 0.035, 0.165, { face: 'cond', col: 'A8322E', max: b - a - 0.3 }]) : [['', 0, 0, 0.1, { col: 'A8322E' }]], { deep: 0.015, glow: 0.35 }); if (!lod) for (let j = 0; j < 6; j++) Q.box(a + 0.09, b - 0.09, 25.13 + j * 0.236, 25.145 + j * 0.236, 0, 0.026, '9B9C98', MAT.METAL, 'FTB'); });
  for (const y of [25.07, 26.4]) bulbs(Q, [[0, y], [Q.L, y]]);
  // the sign: a gentleman without a face above, the name on orange below, a white box under it
  const X = 1.9, z0 = 1.2, z1 = 3.35, W = z1 - z0; f.blade(X, 28.1, 35.1, z0, z1, '262322', '', { t: 0.22, edge: '45413E' });
  for (const s of lod < 2 ? faces(f, X, z0, z1, 0.225) : []) {
    const m = W / 2; s.box(0.14, W - 0.14, 28.24, 30.45, 0, 0.012, 'C4522E', MAT.SIGN, 'F'); [...'BIG'].forEach((c, i) => s.text(c, m, 29.8 - i * 0.7, 0.52, { face: 'fat', col: '1E1B1A', on: 'C4522E', d: 0.02 }));
    s.paint([['8C8A86', [[m - 0.8, 33.72], [m - 0.45, 33.84], [m + 0.45, 33.84], [m + 0.8, 33.72], [m + 0.45, 33.6], [m - 0.45, 33.6]]], ['A6A49E', [[m - 0.46, 33.8], [m - 0.38, 34.42], [m - 0.12, 34.34], [m + 0.05, 34.44], [m + 0.38, 34.38], [m + 0.46, 33.8]]], ['A8322E', [[m - 0.46, 33.8], [m - 0.44, 33.96], [m + 0.44, 33.96], [m + 0.46, 33.8]]], ['5C6272', [[m - 0.85, 30.75], [m - 0.85, 32.3], [m - 0.3, 32.78], [m, 31.7], [m + 0.3, 32.78], [m + 0.85, 32.3], [m + 0.85, 30.75]]], ['E9E4D6', [[m - 0.3, 32.8], [m, 31.7], [m + 0.3, 32.8], [m + 0.18, 32.95], [m - 0.18, 32.95]]], ['A8322E', [[m - 0.07, 32.75], [m + 0.07, 32.75], [m + 0.1, 32.1], [m, 31.82], [m - 0.1, 32.1]]], ['D9A43C', disc(m - 0.45, 31.75, 0.09)]], { d: 0.012 });
    bulbs(s, [[0.06, 28.16], [0.06, 35.04], [W - 0.06, 35.04], [W - 0.06, 28.16], [0.06, 28.16]], { every: 0.19 });
  }
  f.blade(X, 26.72, 27.98, z0 + 0.05, z1 - 0.1, 'D5D6D4', [['BIG', 0.68, 0.36, { face: 'deco' }], ["AL'S", 0.17, 0.36, { face: 'deco' }]], { t: 0.2, col: '4A4C54', glow: 0.25 });
  return h.rest().done();
}

// ---- 303 Columbus: plain blue plaster, a balcony whose bars swing out, a deep awning
export function baked(r, lod) {
  const WALL = '93A1C0', NAVY = '34437E', foot = 23.2, top = 32.55, h = new House(r, lod, { wall: WALL, trim: '8492B4', side: 'BDBFC2', cope: '7C88A6', floors: [28.6], win: { trim: 0, depth: 0.15, sashCol: '24272D', n: 1, sill: false, cover: 1, stile: 0.06 } }), f = h.street(1, 3, [h.P(1), h.P(4)]);
  f.win(0.9, 1.5, 28.95, 31).win(2.3, 4.9, 28.8, 31.1, { n: 3 }).win(5.95, 6.65, 28.95, 31);
  f.entry(0.4, 1.4, 26.3, { col: '3C4460', r: 0.4, trim: '7C88A6', frame: 1 }); f.shop(1.95, 6.95, 27, { name: 'The Baked Bear', trade: 'icecream', no: '303', look: { fam: 'alu', frame: '2A3048', ...NONE, base: { k: 'panel', col: '2C3658', h: 0.4 }, door: 0.62 } });
  f.wall(foot, top); balc(f, 1.85, 7.05, 28.66, 1.08, 1.02, '1E2024', { belly: 0.15 }); f.awning(1.85, 7.05, 27.52, 28.52, 1.35, NAVY, { val: 0.45, words: 'The Baked Bear', face: 'script', ink: 'EDEBE4' });
  return h.rest().done();
}

// ---- 307 to 311 Columbus: orange plaster with a faded word, four mint-green windows over a balcony full of flower pots, a red shop front under a striped awning
export function trattoria(r, lod) {
  const WALL = 'D29B75', RED = 'A63C32', MINT = '8FB3A1', foot = 23.4, mid = 27.85, top = 33.72, h = new House(r, lod, { wall: WALL, trim: MINT, side: 'C6A48C', floors: [28.6], win: { trim: 0, depth: 0.16, sashCol: 'BFD0C2', sill: false, cover: 1 } }), f = h.street(1), L = f.L;
  f.bank(2.2, 6.8, 28.95, 30.72, 4, { t: 0.34, frame: 0.16, d: 0.1, c: MINT, n: [{ w: 1, split: 0.3 }] }); f.store(0.3, L - 0.3, 24.45, 27.6, { trade: 'restaurant', name: 'Trattoria', frame: RED, fam: 'wood' });
  for (const [a, b] of [[0.45, 2.75], [3.0, 5.35], [5.6, 8.1]]) f.pane(a, b, 27.0, 27.6, { n: 5, t: 0.035, rim: 0.05 }); f.pane(0.45, 3.1, 25.1, 26.8, { n: 2 }); f.porch(3.4, 4.85, 26.85, { b0: 3.6, b1: 4.65, r: 0.55, doors: 1, sill: 0.6 }); f.pane(5.15, 8.1, 25.15, 26.8, { n: 2 });
  f.wall(foot, mid, { col: RED }).wall(mid, top); f.crown(28.12, 'mould', { c: RED, size: 0.9, out: 1.2 }); f.crown(31.32, 'mould', { from: 1.9, to: 7.1, c: MINT, size: 1.15, out: 1.5 }); if (lod < 2) for (const x of [2.03, 3.52, 4.78, 5.75, 6.97]) scroll(f, x, 30.92, 0.13, 0.3, 0.14, MINT);
  if (lod < 2) { f.text('RESTAURANT', 4.5, 31.72, 0.44, { face: 'roman', col: 'BC8262', on: WALL }); f.paint([['C9A14C', disc(4.5, 32.72, 0.13)], ['C9A14C', stroke([[4.4, 32.66], [4.05, 32.86], [3.85, 32.72]], [0.09, 0.03])], ['C9A14C', stroke([[4.6, 32.66], [4.95, 32.86], [5.15, 32.72]], [0.09, 0.03])], ['7FA3A0', stroke([[3.85, 32.6], [4.5, 32.5], [5.15, 32.6]], 0.05)]]); }
  balc(f, 0.95, 6.6, 28.55, 1.15, 1.02, '53625A', { stays: 4, pots: 0.6 }); f.awning(0.35, L - 0.3, 26.28, 26.95, 0.95, '2B2B2D', { stripe: 1, val: 0.16 }); for (const x of [1.1, 2.7, 4.3, 5.9, 7.5]) spot(f, x, 28.02, { out: 0.55, c: '2A2826' });
  ladder(f, 7.35, 31.4, 34.85, { c: 'CF9A78', edge: 33.8 }); return h.rest().done();
}

// ---- 325 to 329 Columbus, 612 to 626 Broadway: one storey round a corner lot. A red painted board in a gold frame, a canopy with bulbs across the sidewalk, a clock on two faces, sage boards beside it
export function lowRow(r, lod) {
  const BLACK = '343536', SAGE = '8A9A80', RED = 'A4402F', GOLD = 'C49A4A', TEAL = '5C8C8A', foot = 23.9, top = 30.28, h = new House(r, lod, { wall: BLACK, trim: BLACK, side: 'AFA594', win: { trim: 0, depth: 0.12, sashCol: '1E1F21', sill: false } }), f = h.street(1), b = h.street(8), L = f.L, G = 13.95;
  f.store(0.3, 9.6, 24.85, 27.7, { trade: 'restaurant', name: 'Trattoria', frame: '1E1F21', fam: 'wood', cover: 0 }); f.pane(0.45, 2.45, 25.5, 27.05, { n: 1 }); f.porch(2.75, 4.75, 27.05, { b0: 3.05, b1: 4.45, r: 0.9, doors: 2, sill: 0.55 }); f.pane(5.05, 6.95, 25.55, 27.05, { n: 1 }); f.pane(7.25, 9.4, 25.6, 27.0, { n: 1 }); f.pane(5.05, 9.4, 27.2, 27.62, { n: 6, t: 0.05 });
  f.entry(10.75, 12.0, 27.6, { gate: 1, r: 0.5, col: '23211F' }); f.entry(12.4, 13.6, 27.6, { r: 0.7, col: '4A2A24' }); f.store(G + 0.2, L - 0.15, 25.1, 27.5, { trade: 'cafe', name: 'Coffee Bar', frame: SAGE, fam: 'wood' }); f.pane(G + 0.3, G + 1.55, 25.85, 27.3, { n: 1 }); f.porch(G + 1.8, G + 2.9, 27.3, { b0: G + 1.9, b1: G + 2.8, r: 0.35, doors: 1, col: '55705A' });
  f.wall(foot, top, { to: G }).wall(foot, top, { from: G, col: SAGE, mat: MAT.SIDING, board: 1 }); f.crown(28.2, 'mould', { to: G, c: '2A2B2C', size: 0.8, out: 0.9 }); f.crown(28.72, 'mould', { from: G, c: SAGE, size: 1, out: 1.9 }); f.box(G, G + 0.16, foot, 28.4, 0, 0.05, '9AA88F'); f.box(L - 0.16, L, foot, 28.4, 0, 0.05, '9AA88F');
  // the painted board: scrolls, a ribbon with the word, an oval with a coach
  f.box(0.25, 9.65, 28.3, 30.55, 0, 0.1, GOLD, MAT.TRIM); f.box(0.42, 9.48, 28.45, 30.4, 0.1, 0.112, RED, MAT.SIGN, 'F'); { const cx = 4.95, up = (x, a) => a * Math.sin(x * 1.9), rib = Array.from({ length: 13 }, (_, i) => { const t = i / 12; return [1.15 + 7.6 * t, 29.72 + 0.24 * Math.sin(t * Math.PI * 2 + 0.2)]; }); f.paint([[TEAL, stroke(rib, 0.72)], ['E8E2D0', disc(cx, 28.97, 0.95, 20, 0.4)], ...(lod < 2 ? [[GOLD, stroke([[0.55, 28.6], [1.3, 28.75], [1.8, 28.6], [2.6, 28.7], [3.5, 28.58]], [0.03, 0.09])], [GOLD, stroke([[9.35, 28.6], [8.6, 28.75], [8.1, 28.6], [7.3, 28.7], [6.4, 28.58]], [0.03, 0.09])], [GOLD, stroke([[0.55, 30.28], [2.2, 30.2 + up(1, 0.05)], [3.6, 30.3], [5, 30.24], [6.4, 30.3], [7.8, 30.22], [9.35, 30.28]], 0.05)], ['6E5A4A', [[cx - 0.35, 28.86], [cx + 0.05, 28.86], [cx + 0.1, 29.1], [cx - 0.05, 29.2], [cx - 0.3, 29.18]]], ['6E5A4A', disc(cx - 0.26, 28.84, 0.08)], ['6E5A4A', disc(cx, 28.84, 0.08)], ['6E5A4A', stroke([[cx + 0.2, 28.98], [cx + 0.42, 29.06], [cx + 0.62, 28.98]], [0.1, 0.06])], ['6E5A4A', stroke([[cx + 0.3, 28.98], [cx + 0.26, 28.8]], 0.03)], ['6E5A4A', stroke([[cx + 0.52, 29], [cx + 0.56, 28.8]], 0.03)]] : [])], { d: 0.12 });
    if (lod < 2) [...'TRATTORIA'].forEach((c, i) => { const t = (i + 0.5) / 9 * 0.84 + 0.08; f.text(c, 1.15 + 7.6 * t, 29.72 + 0.24 * Math.sin(t * Math.PI * 2 + 0.2) - 0.24, 0.5, { face: 'west', col: 'E3C67E', on: TEAL, d: 0.165 }); }); }
  { const Q = hung(f, [[2.6, 0], [2.6, 2.85], [4.9, 2.85], [4.9, 0]], 27.12, 27.55, '8E9E86', { lamps: 3 }); for (const y of [27.16, 27.51]) bulbs(Q, [[0, y], [Q.L, y]], { every: 0.2 }); if (lod < 2) for (const x of [2.65, 4.85]) { const { F, s0 } = f.at(x); h.pen(MAT.METAL, '2A2826', 3); h.bar(F.p(s0, h.y(29.4), 0.1), F.p(s0, h.y(27.55), 2.5), 0.012); } }
  clock(f, 14.35, 29.35, 0.72, 0.42, { time: [10, 8] }); f.awning(G + 0.25, L - 0.1, 27.72, 28.42, 1.1, 'D9CE9E', { val: 0.18 }); if (lod < 2) { f.box(9.75, G - 0.1, 27.75, 28.02, 0, 0.03, 'B9B4A4'); spot(f, 11.3, 28.5, { out: 0.4 }); spot(f, 12.2, 28.5, { out: 0.4 }); f.text('COFFEE', G + 2, 28.95, 0.36, { face: 'geo', col: 'E9E6D8', on: SAGE, how: 'cut', d: 0.02 }); }
  // Broadway: small kitchens side by side
  { const B = b.L, W = 'CFC7B4', list = [{ w: 5, name: 'Kiss of Matcha', trade: 'tea', no: '612', look: { fam: 'wood', frame: '4E6B52', sign: 'board', board: 'E8E6DA', ink: '3F6A4A', face: 'geo', awning: 'slope', cloth: '6E8F6C', blade: '' } }, { w: 4.2, name: "Sam's", trade: 'restaurant', no: '618', look: { fam: 'alu', frame: '8E2F2A', sign: 'box', board: 'C9372E', ink: 'F4EFE2', face: 'fat', blade: '', neon: 1 } }, { w: 5, name: 'Tacorea', trade: 'taqueria', no: '620', look: { fam: 'alu', frame: '2A2A2C', sign: 'board', board: '2B2B2D', ink: 'E8B63A', face: 'heavy', blade: '' } }, { w: 6, name: 'My Canh', trade: 'asian', no: '626', look: { fam: 'alu', frame: '6E6A62', sign: 'board', board: 'C8372F', ink: 'F2E6C8', face: 'serif', blade: '' } }], n = Math.max(1, Math.min(4, Math.round(B / 5))); if (B > 4) { b.shops(0.3, B - 0.3, b.low(B / 2) + 3.5, list.slice(0, n)); } b.wall(21.6, 28.6, { col: W }); b.crown(28.65, 'mould', { c: 'BFB6A2', size: 0.9 }); }
  return h.rest().done();
}

// ---- 331 to 349 Columbus (1906): a long white hotel over shops, big scrolls under its cornice, a red flank, a board with four characters across the sidewalk, a yellow sign with a cook
export function whiteHotel(r, lod) {
  const WALL = 'DCD7C9', TRIM = 'D2CCBC', NAVY = '2F3662', foot = 24.7, mid = 31.05, top = 39.0, UP = [[31.6, 33.5], [34.9, 36.8]], h = new House(r, lod, { wall: WALL, trim: TRIM, mat: MAT.BRICK, painted: 1, side: 'CFC9BA', floors: [31.2, 34.6], win: { trim: 0, depth: 0.28, sashCol: '8A8378', n: DH, cover: 2, sill: { out: 0.09, h: 0.12, w: 0.06, col: 'E6E2D6' } } }), f = h.street(3), L = f.L;
  f.rows([5.9, 8.35, 12.7, 15.2, 19.65, 22.15], 1.08, UP).rows([1.4, 25.6], 0.58, UP);
  f.entry(0.65, 2.55, 28.6, { gate: 1, r: 1.1, doors: 2, col: '4E4840', frame: 1, trim: 'C4BDAC' }); f.shop(3.65, 7.5, 29.15, { name: 'Dry Cleaning', trade: 'cleaner', no: '333', look: { fam: 'alu', frame: 'C6C6C0', ...NONE, base: { k: 'stone', col: '2A2E31', h: 0.45 }, door: 0.8 } }); f.shop(7.6, 13.55, 29.2, { name: 'Ko Company', trade: 'gifts', no: '337', look: { fam: 'alu', frame: 'C6C6C0', ...NONE, base: { k: 'stone', col: '2A2E31', h: 0.45 }, goods: 3, door: 0.5 } });
  f.shop(14.0, 22.9, 29.3, { name: "Elena's", trade: 'cafe', no: '347', look: { fam: 'wood', frame: '2C2521', ...NONE, base: { k: 'panel', col: '332A25', h: 0.5 }, door: 0.55, lamps: 1 } }); f.shop(23.5, 28.5, 29.35, { name: 'Pasta', trade: 'restaurant', no: '349', look: { fam: 'wood', frame: '5A3A2C', ...NONE, base: { k: 'panel', col: '4E3328', h: 0.5 }, door: 0.3 } });
  f.wall(foot, mid).wall(mid, top); f.crown(31.35, 'mould', { size: 1.4, out: 2 }); f.strip(30.72, TRIM, 1.1); f.crown(38.32, 'classic', { size: 0.85, out: 0.85 }); f.strip(37.35, TRIM, 0.8);
  for (const x of [0.62, 3.35, 23.8, 26.55]) scroll(f, x, 37.72, 0.5, 1.35, 0.5, TRIM); if (!lod) blocks(h.g, f.line(), { every: 0.19, w: 0.1, h: 0.11, d: 0.06, y: h.y(37.9), off: 0.05, col: col(TRIM), mat: MAT.TRIM });
  h.street(0).wall(23.6, top, { col: 'A3564B' });
  // boards and awnings over the shops, the white sign across the sidewalk
  f.board(3.65, 7.55, 29.35, 30.5, NAVY, [['DRY CLEANING', 5.6, 29.75, 0.33, { face: 'heavy', col: 'D3B845' }]], { deep: 0.12 }); f.board(7.6, 13.6, 29.35, 30.5, NAVY, [['KO', 8.95, 29.95, 0.38, { face: 'slab', col: 'C44A3A' }], ['Company', 8.95, 29.5, 0.3, { face: 'slab', col: 'C44A3A' }], ['TOYS  SOUVENIRS', 11.7, 30.1, 0.19, { face: 'cond', col: 'D3B845' }], ['T-SHIRTS', 11.7, 29.8, 0.19, { face: 'cond', col: 'D3B845' }], ["KIDS' WEAR", 11.7, 29.5, 0.19, { face: 'cond', col: 'D3B845' }]], { deep: 0.12 });
  f.blade(2.35, 28.72, 29.62, 0.3, 2.75, 'E6E3DA', [['寓公樓興', 0.24, 0.42, { face: 'kai', col: 'B04A3C' }]], { t: 0.13, glow: 0.2, edge: '8E8A82' }); f.awning(13.9, 23.15, 29.52, 30.25, 1.25, '2E2926', { val: 0.32, words: "Elena's", face: 'roman', ink: 'D98F45' }); f.awning(23.4, 28.6, 29.5, 30.1, 1.1, 'B24A32', { val: 0.22 });
  f.blade(28.25, 36.9, 41.9, 0.4, 1.8, 'D9A73C', [], { t: 0.12, edge: 'B98A2E' }); for (const s of lod < 2 ? faces(f, 28.25, 0.4, 1.8, 0.13) : []) { s.paint([['C7922E', [[0.05, 39.55], [1.35, 39.55], [1.35, 39.62], [0.05, 39.62]]], ...cook(0.64, 39.72, 1.24, 1.95)], { d: 0.004 }); [...'PASTA'].forEach((c, i) => s.text(c, 0.7, 39.0 - i * 0.5, 0.38, { face: 'fat', col: 'A8322E', on: 'D9A73C', d: 0.01 })); }
  ladder(f, 24.75, 37.0, 40.1, { c: 'DCD8CC', edge: 39.05 }); f.pipe(0.12, 25.2, 38.4, 'C9D0D4', 0.05, 0.08); return h.rest().done();
}

// ---- Mona Lisa, 353 Columbus (1910): cream boards with two bays, a cream fire escape between them, pine posts and red awnings below, flags
export function monaLisa(r, lod) {
  const WALL = 'DDD5C1', TRIM = 'E8E3D6', PINE = 'A67A48', AWN = 'A22C30', foot = 26.5, mid = 31.9, top = 41.55, UP = [[33.45, 35.1], [36.55, 38.6]], h = new House(r, lod, { wall: WALL, trim: TRIM, side: 'CEC6B3', floors: [32.5, 35.7], win: { trim: 0.1, depth: 0.1, sashCol: '70838F', n: DH, sill: { out: 0.07, h: 0.08, w: 0.04 } } }), f = h.street(6, 14, [h.P(6), h.P(15)]), L = f.L;
  for (const x of [1.42, 8.1]) f.bay({ x, w: 2.6, d: 0.85, k: 0.5, y0: mid, y1: top, ys: UP, front: [0.95], side: 0.56, full: true, belts: [33.3, 35.5, 36.42, 38.95] }); f.rows([3.6, 5.9], 0.85, UP).rows([10.2], 0.62, UP);
  f.store(0.15, 8.45, 27.45, 31.4, { trade: 'restaurant', name: 'Mona Lisa', frame: PINE, fam: 'wood' }); for (const [a, b, n] of [[0.25, 2.75, 2], [2.95, 5.65, 2], [5.85, 8.35, 2]]) f.pane(a, b, 30.55, 31.45, { n, t: 0.1, rim: 0.09 }); f.pane(0.25, 2.75, 28.15, 29.95, { n: 2, t: 0.1, rim: 0.09 }); f.porch(3.3, 5.3, 29.95, { b0: 3.6, b1: 5.0, r: 0.8, doors: 2, sill: 0.6 }); f.pane(5.85, 8.35, 28.25, 29.95, { n: 2, t: 0.1, rim: 0.09 }); f.entry(8.75, 9.65, 30.0, { gate: 1, r: 0.6, col: '4E3A2C' });
  f.wall(foot, mid).wall(mid, top); f.box(8.5, L, foot, 31.15, 0, 0.03, 'AD7350', MAT.TILE, 'FLRT'); f.box(10.1, 10.35, 30.3, 30.55, 0.03, 0.045, '3A4048'); for (const x of [0.12, 2.85, 5.75, 8.42]) f.box(x - 0.1, x + 0.1, foot, 31.6, 0, 0.09, PINE, MAT.WOOD);
  f.crown(32.2, 'mould', { size: 1.15, out: 1.3 }); f.crown(41.05, 'classic', { size: 0.8, out: 0.85, every: 0.34, block: [0.12, 0.15, 0.28] }); f.escape(2.85, 6.7, [32.5, 35.7], 'D3CBB8');
  for (const [a, b, w] of [[0.05, 2.8, ''], [2.95, 5.7, 'Mona Lisa'], [5.85, 8.55, 'Mona Lisa']]) f.awning(a, b, 29.5, 30.45, 1.7, AWN, { val: 0.36, words: w, face: 'script', ink: 'EFE4CE' });
  flag(f, 0.5, 31.15, ...FLAG.europe, { hang: 1.2 }); flag(f, 4.35, 31.2, ...FLAG.usa); flag(f, 5.8, 31.1, ...FLAG.italy); return h.rest().done();
}

// ---- Molinari Delicatessen, 371 to 373 Columbus (1910): two bowed bays under a cornice with brackets, a navy board with cream script, a blue and white awning over windows full of goods
export function molinari(r, lod) {
  const WALL = 'DDD1AF', TRIM = 'B9AE98', BLUE = '5A7B8C', NAVY = '2F3170', foot = 27.1, mid = 33.12, top = 41.45, UP = [[34.2, 36.15], [37.7, 39.45]], h = new House(r, lod, { wall: WALL, trim: TRIM, side: 'D3C8AA', floors: [33.4, 36.9], win: { trim: 0.07, depth: 0.1, sashCol: BLUE, n: DH, cover: 1, sill: { out: 0.07, h: 0.09, w: 0.04 } } }), f = h.street(17, 20, [h.P(17), h.P(21)]), L = f.L;
  for (const x of [3.75, 8.15]) f.bay({ x, w: 2.95, d: 0.98, round: [[17, 54], [67.5, 112.5], [126, 163]], front: [0.62, 0.98, 0.62], y0: mid, y1: top, ys: UP, full: true, belts: [34.06, 36.5, 37.56, 39.75] }); f.rows([1.33], 0.82, UP);
  // the door to the flats under a round arch, the shop
  f.entry(0.6, 1.62, 30.25, { arch: true, frame: 1, r: 0.55, step: 0.35, col: 'C6BC9F', trim: TRIM }); f.shop(2.3, 9.78, 30.5, { name: 'Molinari Delicatessen', trade: 'market', no: '373', look: { fam: 'wood', frame: '1F2024', ...NONE, base: { k: 'tile', col: '1F1F22', h: 0.55 }, goods: 3, door: 0.42 } });
  f.wall(foot, mid).wall(mid, top); for (const [a, b] of [[0, 0.46], [1.74, 2.24], [9.8, 10.32], [11.6, L]]) { pilaster(f, (a + b) / 2, b - a, foot + 0.6, 32.3, { d: 0.09, c: TRIM, order: 'plain', cap: 0.32, base: 0.5 }); if (!lod) for (const k of [-0.13, -0.045, 0.045, 0.13]) f.box((a + b) / 2 + k - 0.012, (a + b) / 2 + k + 0.012, 29.1, 31.9, 0.09, 0.094, shade(col(TRIM), 0.78), MAT.TRIM, 'F'); }
  const P = [h.P(17), h.P(21)]; h.crown(P, 32.78, 'mould', { size: 1.45, out: 1.1 }); f.box(0, L, 32.28, 32.46, 0, 0.05, TRIM); f.crown(33.66, 'mould', { size: 1.45, out: 1.6 }); for (const x of [3.75, 8.15]) scroll(f, x, 33.12, 0.2, 0.36, 0.55, TRIM);
  // a hood over the lower front window of each bay, drops between the upper ones, fields on the flat wall
  if (lod < 2) for (const b of f.bays) { const q = h.free(b.fronts[1]), w = q.L; q.mould(q.arc(0.02, w - 0.02, 36.52, 0.34), 0.11, 0.1); if (!lod) for (const [p, e] of [[b.fronts[0], 0], [b.fronts[2], 1]]) { const s = h.free(p), x = e ? 0.02 : s.L - 0.02; s.box(x - 0.05, x + 0.05, 38.95, 39.55, 0, 0.09, TRIM); s.box(x - 0.08, x + 0.08, 39.5, 39.68, 0, 0.13, TRIM); } }
  field(f, 10.3, 11.4, 34.35, 36.1, { c: shade(col(WALL), 0.93), w: 0.035, d: 0.02 }); field(f, 10.3, 11.4, 37.75, 39.4, { c: shade(col(WALL), 0.93), w: 0.035, d: 0.02 });
  f.crown(41.52, 'classic', { size: 1.12, out: 1.8, every: 0.42, block: [0.17, 0.19, 0.52] }); if (!lod) blocks(h.g, f.line(), { every: 0.17, w: 0.085, h: 0.11, d: 0.07, y: h.y(40.72), off: 0.06, col: col(TRIM), mat: MAT.TRIM }); attic(f, 0, L, 41.5, 42.4, 0.35, 0.22, 'D5CBB0');
  f.board(2.22, 9.84, 30.98, 32.22, NAVY, [['Molinari', 6.15, 31.3, 0.62, { face: 'script', col: 'E4D0A4', bold: 1 }], ['SINCE 1896', 3.35, 31.3, 0.13, { face: 'sans', col: 'E4D0A4' }]], { deep: 0.14 }); if (lod < 2) f.box(2.65, 4.4, 31.22, 31.255, 0.14, 0.148, 'E4D0A4', MAT.SIGN, 'F'); f.board(2.18, 9.88, 30.5, 30.96, 'EAE7DD', [['DELICATESSEN', 6.0, 30.62, 0.24, { face: 'geo', col: '2A2D5C', bold: 1 }], ['373', 2.85, 30.62, 0.25, { face: 'fat', col: 'B0352E' }], ['373', 9.2, 30.62, 0.25, { face: 'fat', col: 'B0352E' }]], { deep: 0.14 });
  f.awning(1.66, 10.35, 29.6, 30.46, 1.5, '5569A8', { stripe: 1, val: 0.17 }); return h.rest().done();
}

// ---- 627 Vallejo Street (1932): the low tan store on the corner, a ribbon of small panes over big ones, everything running round the bend
export function corner627(r, lod) {
  const WALL = 'A98F6C', PALE = 'B9B29E', foot = 27.6, top = 35.8, h = new House(r, lod, { wall: WALL, trim: 'B79E7A', side: 'AFA592', cope: '9A8262', win: { trim: 0, depth: 0.12, sashCol: PALE, sill: false, cover: 0 } }), p = h.P(5), X = h.meet(h.P(5), h.P(0), h.P(2), h.P(1)), q = h.P(2), n = lod ? lod > 1 ? 2 : 4 : 7, f = h.street(5, 1, [p, ...h.round(p, X, q, n, 2.6 / n), q]), S = f.spans(), c0 = S[0][1], c1 = S.at(-1)[0], L = f.L, RIB = [31.65, 33.2], LOW = [29.15, 31.15];
  // spans from left to right: the flank towards the yard, the bend, Vallejo Street
  const turn = S.slice(1, -1); f.win(c0 - 3.9, c0 - 0.12, ...RIB, { n: 2, nx: 1, ny: 3 }); f.store(c0 - 4.5, c0 - 0.1, 28.35, 31.2, { trade: 'hardware', name: 'Cole Hardware', frame: '2B2A28', fam: 'alu' }); f.pane(c0 - 4.4, c0 - 0.12, ...LOW, { n: 2 });
  f.store(c1 + 0.1, L - 0.6, 28.35, 31.2, { trade: 'hardware', name: 'Cole Hardware', frame: '2B2A28', fam: 'alu' }); for (const [a, b] of turn) if (b - a > 0.2) { f.pane(a + 0.02, b - 0.02, ...LOW, { n: 1, rim: 0.025, t: 0.03 }); f.win(a + 0.02, b - 0.02, ...RIB, { nx: 1, ny: 3, n: 1, stile: 0.03 }); }
  const m = 9, w = (L - 1.2 - c1) / m; for (let i = 0; i < m; i++) f.win(c1 + 0.12 + i * w, c1 + 0.06 + (i + 1) * w, ...RIB, { n: 2, nx: 1, ny: 3 }); f.pane(c1 + 0.12, c1 + 4.6, ...LOW, { n: 3 }); f.porch(c1 + 4.9, c1 + 7.3, 31.15, { b0: c1 + 5.2, b1: c1 + 7.0, r: 1.0, doors: 2, sill: 0.7 }); f.pane(c1 + 7.6, c1 + 12.6, ...LOW, { n: 4 }); f.pane(c1 + 12.9, L - 0.7, ...LOW, { n: 4 });
  f.wall(foot, top); f.crown(34.65, 'mould', { size: 0.9, out: 1.5, from: c0 - 6, c: 'B79E7A' }); const line = f.line(c0 - 4.6, L - 0.3); h.belt(line, 31.36, [[0, -0.1], [1.3, -0.07], [1.32, 0.03], [0, 0.1]], '4A4640'); if (lod < 2) h.belt(line, 33.32, [[0, -0.06], [0.07, -0.04], [0.07, 0.04], [0, 0.06]], 'B79E7A');
  for (const [a, b] of S) { const x0 = Math.max(a, c0 - 4.6), x1 = Math.min(b, L - 0.3); if (x1 - x0 < 0.05) continue; for (const [u, v] of a === S.at(-1)[0] ? [[x0, c1 + 4.85], [c1 + 7.35, x1]] : [[x0, x1]]) f.box(u, v, foot, 29.12, 0, 0.04, 'B89B70', MAT.TILE, 'FT'); }
  f.text('COLE HARDWARE', c1 + 7.2, 33.7, 0.56, { face: 'geo', bold: 1, col: 'A23A2A', on: WALL, how: 'cut', d: 0.03 }); return h.rest().done();
}
