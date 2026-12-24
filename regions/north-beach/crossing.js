// Where Columbus Avenue, Stockton and Green Street cross: the shop of 1963 under three shells of concrete (580 Green Street) and the bank of 1929 under a skirt of red tiles (1455 Stockton Street).
// Shapes and heights from the laser scan of 2023, fronts from street photographs of 2016; the bank stands half hidden behind a large fig tree, its Green Street side is concluded from the Stockton side.
import { House, MAT, col, shade, sweep } from './hand.js';
import { TRADES } from '../../src/world/buildings/trades.js';
import { field, rosette } from './orders.js';

export function vaults(r, lod) {
  const CREAM = 'D6C4AD', GLAZED = '95683C', BRONZE = '3B312A', BLUE = '31508A', flat = 35.25, foot = 27.3, spring = 35, over = 0.45, side = 0.3, deep = 8.35, pier = 0.3, back = -0.35, floor = 28.6;
  const h = new House(r, lod, { wall: CREAM, mat: MAT.STUCCO, trim: CREAM, side: 'C6B8A5', cope: 'B5AA9A', lip: 0 }), g = h.g, f = h.street(1), s = h.street(2), L = f.L, S = s.L, W = L / 3, N = lod ? lod > 1 ? 4 : 6 : 10, F = f.segs[0].f, name = "Luke's Local";
  // The roof as one skin: height at x along Green Street and d metres out from its wall. Three crowns along the street, one arch from front to back.
  const H = (x, d) => { const q = ((d + 3.9) / 4.2) ** 2, m = ((x % W) + W) % W, u = Math.min(m, W - m) / (W / 2); return 37.5 - 1.75 * q + (1 + 0.55 * q) * (1 - (1 - u) ** 2); };
  const at = q => (x, y, d) => q.segs[0].f.p(q.L - x, h.y(y), d), P = at(f), X = Array.from({ length: 3 * N + 1 }, (_, i) => i ? i === 3 * N ? L + 0.1 : i * W / N : -side), D = Array.from({ length: N + 1 }, (_, j) => over - (over + deep) * j / N);
  h.pen(MAT.STUCCO, 'D0C0AB', 3); const V = X.map(x => D.map(d => { const e = 0.05, a = (H(x + e, d) - H(x - e, d)) / 2 / e, b = (H(x, d + e) - H(x, d - e)) / 2 / e, l = Math.hypot(a, 1, b), p = P(x, H(x, d), d); return g.v(...p, (a * F.t[0] - b * F.n[0]) / l, 1 / l, (a * F.t[1] - b * F.n[1]) / l, x, d, 0, 0); }));
  for (let i = 0; i < 3 * N; i++) for (let j = 0; j < N; j++) { g.tri(V[i][j], V[i + 1][j], V[i + 1][j + 1]); g.tri(V[i][j], V[i + 1][j + 1], V[i][j + 1]); }
  // One bay of a front between two piers: the edge of the shell, thin at the crown, running down into the pier; behind it glass with its bars.
  const bay = (q, x0, x1, up, front, rise, bars, tie, ends) => {
    const put = at(q), G = q.segs[0].f, m = (x0 + x1) / 2, a = (x1 - x0) / 2, n = lod ? lod > 1 ? 8 : 14 : 28, low = x => Math.abs(x - m) >= a ? spring : spring + rise * Math.sqrt(1 - ((x - m) / a) ** 2), A = Array.from({ length: n + 1 }, (_, i) => m - a * Math.cos(Math.PI * i / n)), E = [ends[0], ...A, ends[1]];
    for (let i = 0; i + 1 < E.length; i++) { const [p, w] = [E[i], E[i + 1]], y0 = low(p), y1 = low(w), l = Math.hypot(w - p, y1 - y0) || 1, k = (y1 - y0) / l; h.pen(MAT.STUCCO, CREAM, 3); g.quad(put(p, y0, front), put(w, y1, front), put(w, up(w), front), put(p, up(p), front), G.out); g.ao = 0.72; g.quad(put(p, y0, front), put(w, y1, front), put(w, y1, back), put(p, y0, back), [-G.t[0] * k, -(w - p) / l, -G.t[1] * k]); g.ao = 1; }
    const u = q.unit, T = q.L - m, cy = h.y((u.floor + u.top) / 2), hh = (u.top - u.floor) / 2; g.pen(MAT.GLASS, [30, 34, 38], u.seed, 0, 16 + TRADES.market.room, 0); g.poly([[x0, 32.5], [x1, 32.5], ...[...A].reverse().map(x => [x, low(x)])].map(([x, y]) => put(x, y, back)), G.out, p => [(p[0] - G.a[0]) * G.t[0] + (p[2] - G.a[1]) * G.t[1] - T, p[1] - cy, a, hh]);
    for (let i = 1; i < bars; i++) { const x = x0 + (x1 - x0) * i / bars; q.box(x - 0.05, x + 0.05, 32.5, low(x), back, back + 0.09, BRONZE, MAT.TRIM, 'FLR'); } const half = a * Math.sqrt(1 - ((tie - spring) / rise) ** 2); q.box(m - half, m + half, tie - 0.05, tie + 0.05, back, back + 0.09, BRONZE, MAT.TRIM, 'FTB');
  };
  // A pier of glazed brown tiles, a little wider at its foot.
  const post = (q, x0, x1, d, sides) => { const put = at(q), G = q.segs[0].f, b = [x0 - 0.1, foot, x1 + 0.1, d + 0.08], t = [x0, spring, x1, d]; h.pen(MAT.BRICK, GLAZED, 3); g.quad(put(b[0], b[1], b[3]), put(b[2], b[1], b[3]), put(t[2], t[1], t[3]), put(t[0], t[1], t[3]), G.out); if (sides.includes('R')) g.quad(put(b[2], b[1], b[3]), put(b[2], b[1], back), put(t[2], t[1], back), put(t[2], t[1], t[3]), [-G.t[0], 0, -G.t[1]]); if (sides.includes('L')) g.quad(put(b[0], b[1], back), put(b[0], b[1], b[3]), put(t[0], t[1], t[3]), put(t[0], t[1], back), [G.t[0], 0, G.t[1]]); };

  const shop = { trade: 'market', name, frame: BRONZE }, glass = { z: 0.35, rim: 0.07, t: 0.07, reveal: BRONZE }, sign = { face: 'geo', bold: 1, col: 'EFEDE6', on: BLUE, d: 0.126, light: 0.35 };
  for (let k = 0; k < 3; k++) {
    const a = k * W + pier, b = (k + 1) * W - pier, m = (a + b) / 2, y0 = 28.8 + 0.15 * k; f.store(a, b, floor, 36.6, shop); bay(f, a, b, x => H(x, over), over, 1.8, 4, spring, [k ? k * W : -side, k < 2 ? (k + 1) * W : L + 0.1]); f.box(a, b, 32.1, 32.6, back, 0.12, BLUE);
    if (k !== 1) { f.pane(a, b, y0, 32.1, { ...glass, n: 4 }); continue; } f.pane(a, m - 1.06, y0, 32.1, { ...glass, n: 2 }); f.pane(m + 1.06, b, y0, 32.1, { ...glass, n: 2 }); f.porch(m - 0.98, m + 0.98, 31.05, { b0: m - 0.96, b1: m + 0.96, r: 0.5, doors: 2, left: BRONZE, right: BRONZE, col: BRONZE, tile: '8A857C', mosaic: 0 }); f.pane(m - 0.98, m + 0.98, 31.15, 32.1, { ...glass, n: 1, over: true });
  }
  { const a = S - deep + 2 * pier, b = S - pier; s.store(a, b, floor, 36.6, shop); bay(s, a, b, x => H(-side, x - S), side, 2.2, 5, 35.28, [S - deep, S + over]); s.pane(a, b, 28.8, 32.1, { ...glass, n: 5 }); s.box(a, b, 32.1, 32.6, back, 0.12, BLUE); if (lod < 2) s.text(name.toUpperCase(), (a + b) / 2, 32.2, 0.3, sign); }
  if (lod < 2) f.text(name.toUpperCase(), W * 1.5, 32.2, 0.3, sign);
  f.wall(foot, 32.15); s.entry(0.9, 2.0, 30.95, { r: 0.35, col: '4A3F37' }); s.wall(foot, 32.15, { from: S - deep }).wall(foot, flat + 0.2, { to: S - deep });
  post(f, -side, pier, side, 'R'); post(f, W - pier, W + pier, side, 'LR'); post(f, 2 * W - pier, 2 * W + pier, side, 'LR'); post(f, L - pier, L, side, 'L'); post(s, S - pier, S + side, side, 'L'); post(s, S - deep, S - deep + 2 * pier, side, 'LR');
  // What the neighbours see: two plain walls, the flat strip at the back with its machines, and the edges of the shells above it.
  for (const i of [0, 3]) h.wall(h.P(i), h.P((i + 1) % 4), foot, flat + 0.2, [], { mat: MAT.STUCCO, col: 'C6B8A5', low: foot }); h.flat([0, 1, 2, 3].map(i => h.P(i)), flat, 1, '9C978D'); h.pen(MAT.STUCCO, 'C6B8A5', 3);
  for (let i = 0; i < 3 * N; i++) g.quad(P(X[i + 1], flat, -deep), P(X[i], flat, -deep), P(X[i], H(X[i], -deep), -deep), P(X[i + 1], H(X[i + 1], -deep), -deep), [-F.n[0], 0, -F.n[1]]);
  for (let j = 0; j < N; j++) g.quad(P(L + 0.1, flat, D[j]), P(L + 0.1, flat, D[j + 1]), P(L + 0.1, H(L + 0.1, D[j + 1]), D[j + 1]), P(L + 0.1, H(L + 0.1, D[j]), D[j]), [-F.t[0], 0, -F.t[1]]);
  f.box(2.4, 8.6, flat, 36.6, -10.7, -8.8, 'A7A49B', MAT.METAL, 'FLRTB'); f.box(10.6, 12.4, flat, 36.1, -11.0, -9.2, '9D9A92', MAT.METAL, 'FLRTB'); f.box(19.3, 21.9, flat, 36.7, -10.9, -9.1, 'A7A49B', MAT.METAL, 'FLRTB');
  return h.done();
}

export function tiledBank(r, lod) {
  const STONE = 'CDB893', FRAME = 'D6CBAC', INK = '9A8356', BRONZE = '2F2A25', foot = 27.6, eave = 36.42, ridge = 38, name = 'Bank of America';
  const h = new House(r, lod, { wall: STONE, mat: MAT.STONE, trim: FRAME, side: 'BFAF8B', sideMat: MAT.STUCCO, cope: 'A2977E', lip: 0 }), line = h.street(7, 0).line(), at = { y: h.y(0), ends: false };
  for (const [q, list, way] of [[h.street(0), [2.45, 7.4, 12.35, 17.3], 2], [h.street(7), [1.9, 6.9, 11.9, 16.9], 3]]) { // four tall openings on each street, one of them with doors
    const L = q.L, big = { n: 3, z: 0.38, rim: 0.08, t: 0.08 }; q.store(0.4, L - 0.4, 28.7, eave - 0.6, { trade: 'bank', name, frame: BRONZE });
    list.forEach((a, i) => {
      const b = a + 3.25, m = (a + b) / 2, y0 = i === way ? 28.7 : 29.12; q.mould([[b, y0], [b, 35.2], [a, 35.2], [a, y0]], 0.3, 0.09, FRAME); if (i !== way) { q.pane(a, b, 29.25, 35.2, { ...big, cross: [31.45, 33.4] }); return; }
      q.pane(a, b, 31.5, 35.2, { ...big, cross: [33.4], over: true }); q.pane(a, m - 1.13, 28.9, 31.4, { ...big, n: 1 }); q.pane(m + 1.13, b, 28.9, 31.4, { ...big, n: 1 }); q.porch(m - 1.05, m + 1.05, 31.4, { b0: m - 1, b1: m + 1, r: 0.6, doors: 2, col: BRONZE, left: FRAME, right: FRAME, tile: '8F8876', mosaic: 0 });
    });
    q.wall(foot, eave); q.box(0, L, 27.9, 29.1, 0, 0.07, shade(col(STONE), 0.86), MAT.STONE, 'FT'); q.strip(35.62, FRAME, 0.9); if (lod < 2) q.text(name.toUpperCase(), L / 2, 35.76, 0.4, { face: 'roman', col: INK, on: STONE, how: 'cut', d: 0.012 });
    if (!lod) for (const x of [0.35, L - 1.45]) { field(q, x, x + 1.1, 29.5, 35.2, { c: FRAME }); for (const y of [30.6, 32.35, 34.1]) rosette(q, x + 0.55, y, 0.3, { c: FRAME, ink: INK }); }
  }
  // a skirt of red tiles along both streets, its back a low wall round the flat roof
  h.crown(line, eave + 0.02, 'mould', { c: FRAME }); h.pen(MAT.ROOF_TILE, '845348', 3); sweep(h.g, line, [[0.48, eave], [-3.2, ridge]], at); h.pen(MAT.TRIM, shade(col(FRAME), 0.7), 3); sweep(h.g, line, [[0, eave + 0.05], [0.5, eave - 0.02]], at); h.pen(MAT.STUCCO, 'BFAF8B', 3); sweep(h.g, line, [[-3.2, ridge], [-3.2, 37]], at);
  return h.rest({ plain: true }).done();
}
