// Columbus Avenue between Vallejo and Green Street, north-east side: the Columbus Building of 1924 with its two hooded bays, the black and crimson garlic restaurant, the sage-green hotel over the pastry shop, the house with three round bays and the streamlined corner of 1936.
// As photographs of 2016 to 2023 show them, sizes from the laser scan of 2023. x: metres from the left end of a front as somebody sees it from the street; heights: metres above the sea.
import { House, MAT, bar, blocks, col, shade, sweep } from './hand.js';
import { DH, NONE, attic, faces, hung } from './bits.js';
import { disc, stroke } from './mural.js';
import { field, scroll, spot } from './orders.js';

// A small roof with its gable to the street, over a bay: ridge at y1, eaves at y0, out metres before the wall; the gable's wall stands at depth on.
function hood(f, x, half, y0, y1, out, on, { roof = 'B9BCBA', edge, wall, t = 0.09, board = 0.2, back = -0.3 }) {
  const h = f.h, g = h.g, { F, s0 } = f.at(x), P = (dx, y, z) => F.p(s0 - dx, h.y(y), z), up = y1 - y0, l = Math.hypot(half, up), N = (k, s) => [-F.t[0] * k * up / l * s, half / l * s, -F.t[1] * k * up / l * s];
  for (const k of [-1, 1]) {
    h.pen(MAT.METAL, roof, 2); g.poly([P(0, y1, out), P(k * half, y0, out), P(k * half, y0, back), P(0, y1, back)], N(k, 1)); h.pen(MAT.TRIM, edge, 3); g.poly([P(0, y1, out), P(k * half, y0, out), P(k * half, y0 - board, out), P(0, y1 - board, out)], F.out); g.poly([P(k * half, y0, out), P(k * half, y0, back), P(k * half, y0 - t, back), P(k * half, y0 - t, out)], [-F.t[0] * k, 0, -F.t[1] * k]);
    if (h.lod < 2) { h.pen(MAT.TRIM, wall, 3); g.poly([P(0, y1 - t, out), P(k * half, y0 - t, out), P(k * half, y0 - t, on), P(0, y1 - t, on)], N(k, -1)); } if (!h.lod) { h.pen(MAT.TRIM, edge, 3); bar(g, P(k * half * 0.72, y0 - 0.42, on), P(k * half * 0.72, y0 + up * 0.2, out - 0.12), 0.045, 4); }
  }
  h.pen(MAT.STUCCO, wall, 3); g.poly([P(-half, y0 - t, on), P(half, y0 - t, on), P(0, y1 - t, on)], F.out); return f;
}

// Cloth stretched over bows like the back of a shell: full in the middle, drawn in towards both ends. A dark band with gold letters hangs from its edge, small red tongues below that.
function bow(f, x0, x1, y0, y1, out, c, { band, ink, word }) {
  const h = f.h, g = h.g, { F, s0, s1 } = f.at(x0, x1), nu = [10, 6, 3][h.lod], nt = [6, 4, 2][h.lod], C = col(c), pull = u => Math.abs(2 * u - 1) ** 3, at = (u, t) => F.p(s0 + (s1 - s0) * u, h.y(y0 + (y1 - y0) * (1 - 0.16 * pull(u)) * Math.cos(t * Math.PI / 2)), 0.03 + out * (1 - 0.2 * pull(u)) * Math.sin(t * Math.PI / 2));
  const nor = (u, t, k) => { const e = 1e-3, a = at(Math.max(0, u - e), t), b = at(Math.min(1, u + e), t), p = at(u, Math.max(0, t - e)), q = at(u, Math.min(1, t + e)), x = b.map((v, i) => v - a[i]), y = q.map((v, i) => v - p[i]); let n = [x[1] * y[2] - x[2] * y[1], x[2] * y[0] - x[0] * y[2], x[0] * y[1] - x[1] * y[0]]; const l = Math.hypot(...n) * (n[0] * F.n[0] + n[1] + n[2] * F.n[1] < 0 ? -k : k) || 1; return n.map(v => v / l); };
  for (const k of h.lod ? [1] : [1, -1]) { h.pen(MAT.CLOTH, k > 0 ? C : shade(C, 0.55), 7, 0, 0xff, 0); for (let i = 0; i < nu; i++) for (let j = 0; j < nt; j++) { const P = [[i, j], [i + 1, j], [i + 1, j + 1], [i, j + 1]].map(([a, b]) => g.v(...at(a / nu, b / nt), ...nor(a / nu, b / nt, k))), Q = k > 0 ? P : [...P].reverse(); g.tri(Q[0], Q[1], Q[2]); g.tri(Q[0], Q[2], Q[3]); } }
  const edge = Array.from({ length: nu + 1 }, (_, i) => at(i / nu, 1)), hang = (a, b, e, C) => { h.pen(MAT.CLOTH, C, 7, 0, 0xff, 0); for (let i = 0; i < nu; i++) { const p = edge[i], q = edge[i + 1], m = [p[0] + F.n[0] * e, p[2] + F.n[1] * e, q[0] + F.n[0] * e, q[2] + F.n[1] * e]; g.quad([m[0], h.y(a), m[1]], [m[2], h.y(a), m[3]], [m[2], h.y(b), m[3]], [m[0], h.y(b), m[1]], F.out); if (h.lod < 2) g.quad([m[0], h.y(a), m[1]], [m[2], h.y(a), m[3]], [m[2], h.y(b), m[3]], [m[0], h.y(b), m[1]], F.out.map(v => -v)); } };
  hang(y0 - 0.32, y0 + 0.02, 0.012, band); if (h.lod < 2) { hang(y0 - 0.41, y0 - 0.32, 0.008, C); h.letters(F, word, (s0 + s1) / 2, y0 - 0.24, 0.16, { face: 'serif', bold: 1, col: ink, on: band, d: 0.03 + out + 0.02 }); }
}

// ---- Columbus Building, 408 to 414 Columbus (1924): tan plaster, a dark cornice with teeth, a bay with its own little roof at either end, a restaurant and a shop of Italian pottery
export function columbusBuilding(r, lod) {
  const WALL = 'B08C6C', DARK = '3E433C', BROWN = '6E5142', CORAL = 'BC5443', SASH = 'C9C6BB', BLACK = '1D1E20', foot = 27.1, mid = 33.6, eave = 37.62, UP = [[34.58, 36.4]];
  const h = new House(r, lod, { wall: WALL, trim: BROWN, side: 'B9A68A', cope: DARK, floors: [34.4], win: { trim: 0.12, depth: 0.12, sashCol: SASH, sill: false, cover: 2 } }), f = h.street(12, 16, [h.P(12), h.P(17)]), L = f.L;
  for (const x of [2.2, 15.72]) f.bay({ x, w: 4.2, d: 1.0, k: 0.8, y0: mid, y1: eave, ys: UP, front: [2.0], side: 0.72, full: true, o: { n: [{ w: 1, split: 0.62 }] } });
  f.rows([5.72, 9.0, 12.28], 2.6, UP, { n: [{ w: 0.2, split: 0.62 }, { w: 0.6 }, { w: 0.2, split: 0.62 }] });
  // the restaurant: a black arch, a wall of coral plaster, black grids over a long awning
  f.entry(1.0, 2.45, 32.75, { arch: true, frame: 1, trim: BLACK, r: 0.8, col: '2A1E1A' }); f.store(2.7, 8.6, 28.85, 32.9, { trade: 'restaurant', name: 'Original U.S. Restaurant', frame: BLACK, fam: 'wood' }); for (const [a, b] of [[31.78, 32.31], [32.35, 32.9]]) f.pane(3.8, 8.5, a, b, { n: 10, t: 0.045, rim: 0.05 });
  f.pane(2.75, 4.7, 29.15, 31.4, { n: 2, t: 0.09, rim: 0.08 }); f.porch(4.95, 6.55, 31.4, { b0: 5.15, b1: 6.35, r: 0.7, doors: 2, sill: 0.6 }); f.pane(6.8, 8.5, 29.15, 31.4, { n: 2, t: 0.09, rim: 0.08 });
  // the pottery shop and the arch to the flats
  f.store(9.3, 14.15, 28.7, 32.9, { trade: 'gifts', name: 'Biordi Art Imports', frame: '34423E', fam: 'wood' }); for (const [a, b] of [[31.88, 32.37], [32.41, 32.9]]) f.pane(9.45, 14.0, a, b, { n: 9, t: 0.04, rim: 0.05 }); f.pane(9.45, 11.0, 29.15, 31.15, { n: 1 }); f.porch(11.15, 12.3, 31.15, { b0: 11.3, b1: 12.15, r: 0.8, doors: 1, sill: 0.45 }); f.pane(12.45, 14.0, 29.15, 31.15, { n: 1 });
  f.entry(14.7, 16.05, 32.7, { arch: true, frame: 1, trim: BROWN, r: 1.0, col: '4A2E22', gate: 1 });
  f.wall(foot, mid, { to: 9.05, col: CORAL }).wall(foot, mid, { from: 9.05, col: 'A07C5E' }).wall(mid, eave);
  f.strip(mid + 0.06, DARK, 1.5); f.strip(34.42, BROWN, 1); f.strip(37.18, DARK, 0.9); f.crown(37.98, 'slab', { c: DARK, size: 0.75, out: 1.05, every: 0.21, block: [0.1, 0.13, 0.3], drop: 0.42 });
  attic(f, 0, L, 37.98, 38.5, 0.1, 0.25, WALL); attic(f, 5.35, 11.85, 37.98, 39.62, 0.02, 0.33, WALL); for (const x of [2.2, 15.72]) hood(f, x, 1.62, 38.05, 38.95, 2.0, 1.02, { edge: DARK, wall: WALL });
  if (lod < 2) { f.box(6.35, 11.05, 38.5, 39.48, -0.02, 0.03, shade(col(WALL), 0.94)); field(f, 6.35, 11.05, 38.5, 39.48, { c: BROWN, w: 0.07, d: 0.09 }); f.text('COLUMBUS BLDG', 8.7, 38.74, 0.5, { face: 'slab', bold: 1, col: DARK, on: WALL, how: 'cut', d: 0.05, max: 4.3 }); } f.box(0, L, 38.46, 38.56, -0.38, 0.0, DARK, MAT.TRIM); f.box(5.3, 11.9, 39.58, 39.68, -0.38, 0.05, DARK, MAT.TRIM);
  if (!lod) for (const b of f.bays) { const q = h.free(b.fronts[1]); q.box(q.L / 2 - 0.09, q.L / 2 + 0.09, 36.5, 36.82, 0, 0.12, BROWN); }
  // awning in three colours, words on its black edge, the board across the sidewalk
  ['3F8A62', 'E4E1D8', 'BD453B'].forEach((c, i) => f.awning(1.0 + 2.73 * i, 1.0 + 2.73 * (i + 1), 31.0, 31.62, 1.6, c, { val: 0, ends: [i === 0, i === 2] })); f.box(1.0, 9.2, 30.58, 31.02, 1.6, 1.64, BLACK, MAT.CLOTH, 'FLR'); if (lod < 2) { f.text('ORIGINAL U.S. RESTAURANT', 3.6, 30.72, 0.17, { face: 'serif', col: 'E8E6DE', on: BLACK, d: 1.65 }); f.text('CUCINA ITALIANA', 7.5, 30.72, 0.17, { face: 'serif', col: 'E8E6DE', on: BLACK, d: 1.65 }); }
  f.board(2.62, 3.72, 32.0, 32.42, BLACK, [['U.S. RESTAURANT', 3.17, 32.14, 0.14, { face: 'cond', col: 'D8D5CB' }]]); f.board(9.3, 14.15, 31.2, 31.8, 'D9D6CA', [['BIORDI ART IMPORTS', 11.72, 31.36, 0.27, { face: 'roman', col: '3A3B3A' }]], { deep: 0.07 });
  f.blade(7.6, 32.78, 34.06, 0.5, 2.62, '1E6A44', '', { t: 0.14, edge: '15402B', glow: 0.25 }); for (const s of lod < 2 ? faces(f, 7.6, 0.5, 2.62, 0.145) : []) { s.paint([['E6E3DA', disc(1.06, 33.42, 0.86, 26, 0.62)], ['1E6A44', disc(1.06, 33.42, 0.81, 26, 0.62)], ['ECEAE2', disc(1.06, 33.42, 0.77, 26, 0.62)], ['B23A34', disc(1.06, 33.13, 0.07, 5)]], { d: 0.004 }); s.text('U.S. RESTAURANT', 1.06, 33.34, 0.16, { face: 'serif', bold: 1, col: '3A3634', on: 'ECEAE2', d: 0.012, light: 0.3 }); s.text('ORIGINAL', 1.06, 33.63, 0.075, { face: 'serif', col: '3A3634', on: 'ECEAE2', d: 0.012 }); }
  return h.rest().done();
}

// ---- The Stinking Rose, 430 Columbus (1926): four black bays shoulder to shoulder with crimson windows under one toothed cornice, black boards with red lines, red domes of cloth over an open front; a lower piece beside it with one big red window
export function stinkingRose(r, lod) {
  const BLACK = '34363D', DEEP = '27282D', RED = 'B53C32', KEY = 'C8BB90', CLOTH = 'C5513F', GOLD = 'C9A85C', foot = 27.2, mid = 33.05, eave = 37.9;
  const h = new House(r, lod, { wall: BLACK, trim: BLACK, side: 'BBAA8C', sideMat: MAT.SIDING, cope: DEEP, floors: [33.7], win: { trim: 0, depth: 0.14, sashCol: RED, sill: false, cover: 1 } }), f = h.street(3, 17, [h.P(3), h.P(18)]), s = h.street(2), L = f.L, AT = [2.2, 6.9, 11.6, 16.3], look = { fam: 'wood', frame: '1A1A1C', ...NONE, base: { k: 'panel', col: '242428', h: 0.6 } };
  for (const x of AT) f.bay({ x, w: 4.4, d: 1.0, k: 0.65, y0: mid, y1: eave, ys: [[34.1, 36.45]], front: [2.46], side: 0.68, full: true, o: { arch: true, spring: 35.6, rays: 0, n: [{ w: 0.25 }, { w: 0.25 }, { w: 0.25 }, { w: 0.25 }], stile: 0.07, bar: 0.05 }, flank: { ys: [[34.15, 36.9]], o: { arch: false, spring: undefined, n: 1, trans: 0.72, stile: 0.085 } } });
  f.shop(0.35, 9.95, 31.3, { name: 'The Stinking Rose', trade: 'restaurant', no: '430', look: { ...look, door: 0.55 } }); f.shop(10.1, L - 0.25, 31.3, { name: 'The Stinking Rose', trade: 'restaurant', look: { ...look, door: 0.35 } }); f.wall(foot, mid, { mat: MAT.SIDING, col: DEEP }).wall(mid, eave);
  s.bank(0.72, 3.62, 34.25, 36.62, 3, { t: 0.1, frame: 0.13, d: 0.07, c: RED, n: [{ w: 1, split: 0.72 }] }); s.shop(0.2, s.L - 0.3, 31.3, { name: 'The Stinking Rose', trade: 'restaurant', look: { ...look, blind: 1 } }); s.wall(foot, 33.4, { mat: MAT.SIDING, col: DEEP }).wall(33.4, 37.5, { mat: MAT.SIDING }); s.crown(34.05, 'mould', { size: 0.7, out: 1.1 }); s.crown(37.55, 'mould', { size: 0.8, out: 0.9 });
  // a shelf and a frieze run round every bay; the arched windows, their keystones, rings and red tracery
  f.crown(37.98, 'classic', { size: 0.55, out: 0.95, every: 0.23, block: [0.11, 0.13, 0.3] }); for (const b of f.bays) h.crown(b.P, 33.62, 'mould', { size: 0.7, out: 1.6 }); attic(f, 0, L, 37.98, 38.6, 0.04, 0.24, BLACK); for (const x of AT) { f.box(x - 1.35, x + 1.35, 37.95, 38.62, -0.05, 0.5, BLACK, MAT.TRIM, 'FLRT'); if (!lod) f.box(x - 1.42, x + 1.42, 38.55, 38.66, -0.05, 0.57, BLACK); }
  if (lod < 2) for (const b of f.bays) {
    const q = h.free(b.fronts[1]), m = q.L / 2; q.mould(q.arc(m - 1.33, m + 1.33, 35.6, 0.95), 0.12, 0.12, BLACK); q.mould(q.arc(m - 1.23, m + 1.23, 35.6, 0.85), 0.09, 0.045, RED); q.box(m - 0.13, m + 0.13, 36.4, 36.86, 0, 0.17, KEY); q.box(m - 0.17, m + 0.17, 36.78, 36.9, 0, 0.2, KEY);
    for (const k of [-1, 1]) { q.box(m + k * 1.4 - 0.1, m + k * 1.4 + 0.1, 33.68, 36.95, 0, 0.06, BLACK); q.box(m + k * 1.4 - 0.13, m + k * 1.4 + 0.13, 36.88, 37.02, 0, 0.1, BLACK); q.box(m + k * 0.61 - 0.045, m + k * 0.61 + 0.045, 34.12, 36.2, -0.1, 0.03, RED); }
    q.mould(q.arc(m - 0.62, m + 0.62, 35.42, 0.3), 0.08, 0.02, RED, { d0: -0.1 }); if (lod) continue; q.mould(disc(m, 36.02, 0.24, 15).concat([[m + 0.24, 36.02]]), 0.055, 0.0, RED, { d0: -0.1 }); for (let i = 0; i < 4; i++) field(q, m - 1.3 + i * 0.67, m - 0.71 + i * 0.67, 37.1, 37.44, { c: shade(col(BLACK), 1.25), w: 0.04, d: 0.025 });
    for (const e of [b.fronts[0], b.fronts[2]]) { const w = h.free(e), c = w.L / 2; w.mould(disc(c, 36.5, 0.21, 13).concat([[c + 0.21, 36.5]]), 0.045, -0.04, RED, { d0: -0.12 }); }
  }
  if (lod < 2) for (const y of [32.02, 32.2, 32.52, 32.78]) f.box(0.15, L, y, y + 0.035, 0, 0.03, RED, MAT.TRIM, 'F');
  // the cloth: one full bow beside the other
  const roof = (p, x0, x1, word) => bow(p, x0, x1, 30.6, 31.62, 2.05, CLOTH, { band: DEEP, ink: GOLD, word });
  [[3.7, 7.7, 'GARLIC'], [7.7, 11.6, 'RESTAURANT'], [11.6, 15.6, 'LOUNGE'], [15.6, L, 'COCKTAILS']].forEach(q => roof(f, ...q)); roof(s, 0, s.L - 0.1, 'DINNER');
  return h.rest().done();
}

// ---- Hotel Bohème, 444 to 454 Columbus (1906): sage-green boards, four slim bays with cream trim under one straight cornice, the name of the hotel on the parapet; pastry shop with its blue neon cloud
export function hotelBoheme(r, lod) {
  const SAGE = '8F987A', DEEP = '717D61', GREEN = '37493C', CREAM = 'D9D6C6', BLACK = '222325', foot = 27.2, mid = 32.55, eave = 39.72, top = 41.62, UP = [[33.5, 35.6], [37.32, 39.12]];
  const h = new House(r, lod, { wall: SAGE, trim: CREAM, mat: MAT.SIDING, side: 'A3AC86', sideMat: MAT.SIDING, cope: CREAM, floors: [33, 36.7], win: { trim: 0.14, depth: 0.1, sashCol: '23262B', n: DH, cover: 1, sill: { out: 0.05, h: 0.07, w: 0.02 } } }), f = h.street(0), L = f.L;
  for (const x of [2.85, 6.9, 10.93, 14.97]) f.bay({ x, w: 2.8, d: 0.95, k: 0.46, y0: mid, y1: eave, ys: UP, front: [1.02], side: 0.58, belts: [33.36, 35.86, 37.18], lid: CREAM }); f.rows([0.78], 0.62, UP);
  f.shop(0.4, 4.5, 31.05, { name: 'Stationery', trade: 'gifts', no: '454', look: { fam: 'wood', frame: 'D2CDBC', ...NONE, base: { k: 'panel', col: 'CFC9B8', h: 0.5 }, door: 0.8 } }); f.shop(4.85, 8.3, 31.05, { name: 'Stationery', trade: 'gifts', look: { fam: 'wood', frame: '2A2B2C', ...NONE, base: { k: 'panel', col: '2C2D2E', h: 0.5 }, blind: 1 } });
  f.shop(8.7, 13.95, 31.12, { name: 'Stella Pastry & Cafe', trade: 'bakery', no: '446', look: { fam: 'wood', frame: '2B2A28', ...NONE, base: { k: 'panel', col: '33312E', h: 0.55 }, goods: 3, door: 0.5 } }); f.entry(15.55, 17.05, 30.7, { doors: 1, r: 0.9, col: '6A2F28', frame: 1, trim: CREAM });
  f.wall(foot, mid, { mat: MAT.STUCCO, col: CREAM }).wall(mid, eave).wall(eave, top - 0.06, { mat: MAT.STUCCO, col: 'D3CFBE' });
  // the parapet stands a foot before the wall: over the cornice its letters can be read from the other sidewalk
  const P = [h.P(0), h.P(1)]; h.crown(P, 40.16, 'slab', { size: 0.95, out: 1.42 }); f.box(0, L, 40.1, top - 0.02, 0, 0.34, 'D3CFBE', MAT.STUCCO, 'FLRT'); f.box(0, L, top - 0.1, top + 0.04, -0.26, 0.42, CREAM, MAT.TRIM, 'FLRTB'); h.crown(P, 32.42, 'mould', { size: 0.7, out: 1.1 }); f.box(0, L, 31.66, 31.72, 0, 0.04, shade(col(CREAM), 0.9));
  if (lod < 2) for (const b of f.bays) { for (const i of [0, 1, 2]) { const q = h.free(b.fronts[i]), w = q.L, e = i === 1 ? 0.16 : 0.12; field(q, e, w - e, 35.98, 37.0, { c: CREAM, w: 0.06, d: 0.035, fill: i === 1 ? '9AA384' : DEEP }); q.box(0.02, w - 0.02, 39.22, 39.6, 0, 0.012, GREEN, MAT.TRIM, 'F'); q.box(0.03, w - 0.03, 32.68, 33.18, 0, 0.012, i === 1 ? SAGE : DEEP, MAT.TRIM, 'F'); } if (!lod) blocks(h.g, b.P, { every: 0.14, w: 0.07, h: 0.09, d: 0.07, y: h.y(39.66), off: 0.03, col: col(CREAM), mat: MAT.TRIM }); }
  f.text('HOTEL', 4.3, 40.91, 0.56, { face: 'geo', bold: 1, col: '3A3F3C', on: 'D3CFBE', how: 'cut', d: 0.37 }); f.text('Bohème', 8.2, 40.89, 0.66, { face: 'script', bold: 1, col: '3A3F3C', on: 'D3CFBE', how: 'cut', d: 0.37 });
  // boards, awnings and lamps over the shops
  f.board(4.8, 8.35, 30.95, 31.62, '1F2528', [['STATIONERY', 6.57, 31.13, 0.32, { face: 'roman', col: 'C9A65A' }]], { deep: 0.08, edge: 'A67C42' }); f.awning(8.62, 14.02, 30.92, 31.32, 0.9, BLACK, { val: 0.32, words: 'Stella Pastry & Cafe', face: 'serif', ink: 'E6E1D2' }); f.shell(10.62, 12.08, 31.3, 31.92, 0.32, '2C2B2B', { n: 5, val: 0.04 });
  f.awning(14.3, 18.36, 30.32, 31.62, 1.45, '96474A', { kind: 'dome', val: 0.28, words: 'Hotel Bohème', face: 'script', ink: 'EBDDC2' }); for (const x of [1.2, 3.6, 5.6, 7.6]) spot(f, x, 32.05, { out: 0.6, c: 'D5D2C6' });
  // the cloud of blue tin with neon words
  { const X = 14.35, z0 = 0.35, z1 = 2.95, BLUE = '6C92AF'; f.blade(X, 33.02, 34.02, z0, z1, BLUE, '', { t: 0.15, edge: '55758F' }); f.blade(X, 34.0, 34.42, 1.2, 2.1, BLUE, '', { t: 0.15, edge: '55758F' });
    for (const s of lod < 2 ? faces(f, X, z0, z1, 0.155) : []) { const m = (z1 - z0) / 2; s.paint([['4B7090', stroke([[0.1, 33.12], [0.7, 33.2], [m, 33.1], [1.9, 33.2], [z1 - z0 - 0.1, 33.12]], 0.1)], ['E8EEF0', Array.from({ length: 10 }, (_, i) => { const a = Math.PI * (0.5 + i / 5), q = i % 2 ? 0.09 : 0.21; return [m + Math.cos(a) * q, 34.17 + Math.sin(a) * q]; })]], { d: 0.004 }); s.text('STELLA', m, 33.56, 0.36, { face: 'slab', bold: 1, col: 'E9F1F4', on: BLUE, how: 'neon', d: 0.02 }); s.text('PASTRY', m, 33.11, 0.33, { face: 'slab', bold: 1, col: 'E9F1F4', on: BLUE, how: 'neon', d: 0.02 }); } }
  return h.rest({ plain: true }).done();
}

// ---- 460 to 480 Columbus: a house of 1909 with three round bays over a bank's deep canopy, and the streamlined corner of 1936, whose ribbon of windows runs round into Green Street
export function greenCorner(r, lod) {
  const CREAM = 'C3B599', PINK = 'B67A6E', TERRA = 'A96A50', CLOTH = '5E504A', DARK = '26272A', TAN = 'C6AE8F', RUST = '8E5C4A', foot = 27.3, sill = 35.42, head = 37.25, top = 39.1;
  const h = new House(r, lod, { wall: CREAM, trim: PINK, side: 'C4B391', sideMat: MAT.SIDING, cope: PINK, floors: [34.6], win: { trim: 0, depth: 0.12, sashCol: PINK, sill: false, cover: 1 } }), p = h.P(18), q = h.P(26), X = h.meet(p, h.P(19), h.P(25), q), n = [10, 6, 4][lod], f = h.street(18, 25, [p, ...h.round(p, X, q, n, 5.63 / n), q]), S = f.spans(), c0 = S[0][1], c1 = S.at(-1)[0], L = f.L, A = L - 19.36, b = h.street(16, 17, [h.P(16), h.P(18)]);
  // the ribbon: wide panes with two or three narrow ones between them, whole panes in the bend
  const ribbon = (x0, x1) => { const m = Math.max(1, Math.round((x1 - x0) / 3.4)), w = (x1 - x0) / m; for (let i = 0; i < m; i++) f.win(x0 + i * w + 0.03, x0 + (i + 1) * w - 0.03, sill, head, { n: lod > 1 ? 2 : [{ w: 0.5, split: 0.28 }, { w: 1.75 }, { w: 0.5, split: 0.28 }, { w: 0.5, split: 0.28 }], stile: 0.06, bar: 0.05 }); };
  ribbon(0.6, c0 - 0.03); ribbon(c1 + 0.03, A + 17.1); f.win(A + 17.62, A + 18.55, sill, head, { n: [{ w: 1, split: 0.3 }, { w: 1, split: 0.3 }] }); for (const [u, v] of S.slice(1, -1)) if (v - u > 0.25) f.win(u + 0.02, v - 0.02, sill, head, { n: 1, stile: 0.035 });
  // the bank behind dark glass, the sweet shop, the arch to the offices
  const bank = { trade: 'bank', name: 'BMO', frame: '2A2B2D', fam: 'alu' }; f.store(c0 - 13, c0 - 0.1, 28.85, 31.9, bank); f.pane(c0 - 12.9, c0 - 8.2, 29.3, 31.8, { n: 3 }); f.pane(c0 - 7.9, c0 - 4.1, 29.3, 31.8, { n: 2 }); f.pane(c0 - 3.8, c0 - 0.12, 29.3, 31.8, { n: 2 }); f.entry(1.2, 2.6, 31.2, { r: 0.6, col: '4A3A32' }); f.shop(3.1, c0 - 13.3, 31.4, { name: 'BMO', trade: 'bank', look: { fam: 'alu', frame: '2A2B2D', ...NONE, blind: 1 } });
  f.store(c1 + 0.05, A + 12.4, 28.85, 31.9, bank); for (const [u, v] of S.slice(1, -1)) if (v - u > 0.25) f.pane(u + 0.02, v - 0.02, 29.3, 31.8, { n: 1, rim: 0.03 }); f.pane(c1 + 0.1, A + 6.4, 29.3, 31.8, { n: 2 }); f.pane(A + 6.6, A + 10.5, 29.3, 31.8, { n: 2 }); f.porch(A + 10.75, A + 12.35, 31.5, { b0: A + 10.9, b1: A + 12.2, r: 0.9, doors: 2, sill: 0.5 });
  f.shop(A + 12.75, A + 17.15, 30.95, { name: 'Z Cioccolato', trade: 'icecream', no: '474', look: { fam: 'wood', frame: '26231F', ...NONE, base: { k: 'panel', col: 'D3C9A6', h: 0.5 }, goods: 3, door: 0.72 } }); f.entry(A + 17.88, A + 19.05, 32.75, { arch: true, frame: 1, trim: 'BE8468', r: 0.6, col: '5A3226' });
  f.wall(foot, 33.75, { to: A + 12.55, col: DARK }).wall(foot, 33.75, { from: A + 12.55, to: A + 17.4, col: 'D5CAA5' }).wall(foot, 33.75, { from: A + 17.4, col: TERRA }).wall(33.75, top);
  const brow = (y, out) => h.belt(f.line(), y, [[0, -0.1], [out - 0.03, -0.06], [out, 0.03], [0, 0.09]], PINK); brow(37.36, 0.42); brow(35.33, 0.3); brow(33.72, 0.32);
  for (const [u, v] of S) { const m = Math.max(1, Math.round((v - u) / 0.42)); f.paint([[PINK, lod ? [[u, 38.68], [v, 38.68], [v, 39.11], [u, 39.11]] : [...Array.from({ length: m + 1 }, (_, i) => [u + (v - u) * i / m, 38.7 - (i % 2) * 0.1]), [v, 39.11], [u, 39.11]]]], { d: 0.02, mat: MAT.TRIM }); }
  // brown cloth round the corner, a round hood over the bank's door, boards and lamps
  { const line = f.line(c0 - 13.2, A + 10.85), y = h.y(32.95); h.pen(MAT.CLOTH, CLOTH, 7, 0, 0xff, 0); sweep(h.g, line, [[1.76, -1.72], [1.75, -1.5], [0.03, 0]], { y }); h.pen(MAT.CLOTH, shade(col(CLOTH), 0.6), 7, 0, 0xff, 0); if (lod < 2) sweep(h.g, line, [[0.03, -0.03], [1.73, -1.52], [1.74, -1.72]], { y, ends: false }); }
  f.awning(A + 12.5, A + 13.6, 31.45, 32.95, 1.75, CLOTH, { val: 0.22 }); f.shell(A + 10.7, A + 12.7, 31.24, 32.75, 1.9, CLOTH, { n: 5, val: 0.05, fringe: CLOTH });
  for (const x of [A + 7.7, c0 - 6]) f.board(x - 3.2, x + 3.2, 33.0, 33.62, '20456E', [['BMO  BANK', x, 33.13, 0.36, { face: 'geo', bold: 1, col: 'E8EBEE' }]], { deep: 0.06, glow: 0.35 });
  f.board(A + 13.2, A + 16.75, 31.12, 32.42, '241F1D', [['Z Cioccolato', A + 14.98, 31.92, 0.29, { face: 'serif', bold: 1, col: 'E3DDCE' }], ['CANDY · GIFTS', A + 14.98, 31.58, 0.19, { face: 'serif', bold: 1, col: 'C8573C' }], ['in North Beach', A + 14.98, 31.27, 0.17, { face: 'serif', col: 'E3DDCE' }]], { deep: 0.07, edge: 'A79A7C' }); for (const x of [13.6, 14.9, 16.2, 17.2]) spot(f, A + x, 33.3, { out: 0.7, c: '3A3532' });
  // ---- the house with round bays
  const wins = { n: DH, trim: 0.1, sashCol: '8E8C86', cover: 2, trimCol: 'D3CBB9', sill: { out: 0.05, h: 0.07, w: 0.03, col: 'D3CBB9' } }; for (const x of [3.0, 7.5, 11.88]) b.bay({ x, w: 3.35, d: 1.22, round: [[17, 54], [66, 114], [126, 163]], front: [0.66, 1.0, 0.66], y0: 32.95, y1: 41.35, ys: [[33.98, 35.68], [37.42, 39.2]], full: true, col: TAN, o: wins });
  const B = b.L, look = { fam: 'alu', frame: '3A332E', ...NONE, base: { k: 'stone', col: '4C413A', h: 0.6 } }; b.shop(2.4, 8.4, 31.6, { name: 'GBC International Bank', trade: 'bank', no: '468', look: { ...look, door: 0.4 } }); b.shop(8.7, 14.6, 31.6, { name: 'GBC International Bank', trade: 'bank', look: { ...look, blind: 1 } });
  b.wall(foot, 32.95, { col: 'B9A07F' }).wall(32.95, 41.35, { col: TAN }); for (const y of lod > 1 ? [33.05, 36.42, 39.36] : [33.05, 33.88, 36.42, 37.3, 39.36]) b.strip(y, y > 36 && y < 37 ? RUST : TAN, 1.3); b.crown(41.45, 'classic', { c: TAN, size: 1.05, out: 1.25, every: 0.26, block: [0.13, 0.17, 0.36] });
  if (lod < 2) for (const y of b.bays) for (const e of y.fronts) { const w = h.free(e); w.box(0.03, w.L - 0.03, 39.5, 40.42, 0, 0.05, RUST); w.box(0.16, w.L - 0.16, 39.64, 40.28, 0.05, 0.065, TAN, MAT.TRIM, 'F'); if (!lod) for (const x of [0.07, w.L - 0.07]) w.box(x - 0.05, x + 0.05, 38.6, 39.5, 0, 0.07, RUST); }
  if (lod < 2) for (const x of [0.62, 5.25, 9.7, B - 0.85]) { scroll(b, x, 39.5, 0.3, 0.9, 0.3, RUST); b.box(x - 0.18, x + 0.18, 37.5, 39.3, 0, 0.03, shade(col(TAN), 0.94)); }
  if (!lod) for (const y of [29.75, 30.35, 30.95, 31.55]) b.box(0, 2.1, y, y + 0.03, 0.002, 0.006, '8E7A60', MAT.TRIM, 'F'); b.box(0, 2.1, foot, 29.65, 0, 0.05, '4C413A');
  const Q = hung(b, [[1.3, 0], [1.3, 2.05], [B - 0.6, 2.05], [B - 0.6, 0]], 32.12, 32.68, CLOTH, { lamps: 6, under: '8E8378' }), m = Q.spans().reduce((a, v) => v[1] - v[0] > a[1] - a[0] ? v : a); Q.text('GBC International Bank', m[1] - 3.1, 32.28, 0.27, { face: 'serif', bold: 1, col: 'D9AE58', on: CLOTH, how: 'cut', d: 0.03, light: 0.5 });
  return h.rest().done();
}
