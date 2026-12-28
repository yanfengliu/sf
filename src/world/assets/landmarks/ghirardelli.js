import { shade, ccw, offset, ngon, rect } from './mesh.js';
import { STY, CELL, plain, win } from './styles.js';
import { O } from './data.js';
import { frame, clock, hoop, disc, trim, quoins, pinnacle } from './parts.js';
import { facade, walls, len, parapet, plant } from './towers.js';

// Ghirardelli Square, 1893 to 1968: the brick chocolate works round a terraced court, its clock tower and the lit letters over the roofs.
// Local frame: x along Beach and North Point Streets (east), z south. Outlines are surveyed, eaves come from lidar, the letters were measured from an almost frontal aerial view.

const brick = { kind: 'brick', joint: [0.215, 0.076, 0.011, 0.3], weather: [0.16, 0.14, 0.2, 0] }, sash = { glass: '#20272b', shine: 0.12, frame: '#4b4a44', blinds: 0.3, depth: 0.22 };
win('ghClk', { lit: -0.34, cell: [3.7, 4.5], open: [0.23, 0.2, 0.77, 0.8], panes: [2, 2], bar: [0.16, 0.1], ...sash, frame: '#d8cfb8', ...brick });
win('ghMus', { lit: -0.34, cell: [2.75, 4.3], open: [0.27, 0.2, 0.73, 0.74], panes: [1, 2], bar: [0.08, 0.09], ...sash, ...brick });
win('ghCoc', { lit: -0.34, cell: [3.3, 4.25], open: [0.31, 0.2, 0.69, 0.76], panes: [1, 2], bar: [0.08, 0.09], ...sash, ...brick });
win('ghWoo', { lit: -0.34, cell: [2.9, 3.5], open: [0.3, 0.24, 0.7, 0.8], arch: 0.05, panes: [1, 2], bar: [0.07, 0.08], ...sash, ...brick });
win('ghPow', { lit: -0.55, cell: [4.7, 7.6], open: [0.2, 0.02, 0.8, 0.8], arch: 0.186, panes: [4, 4], bar: [0.08, 0.08], ...sash, depth: 0.45, ...brick });
win('ghArch', { lit: -0.55, cell: [5.4, 5.6], open: [0.1, 0, 0.9, 0.84], arch: 0.385, panes: [4, 2], bar: [0.07, 0.07], ...sash, depth: 0.8, ...brick });
win('ghGlz', { lit: -0.34, cell: [2.7, 4.6], open: [0.06, 0.02, 0.94, 0.95], panes: [2, 2], bar: [0.08, 0.08], glass: '#39505a', shine: 0.35, frame: '#2b2a27', blinds: 0.12, depth: 0.25, kind: 'concrete' });
win('ghBay', { lit: -0.34, cell: [3.2, 12.6], open: [0.1, 0.02, 0.9, 0.97], panes: [3, 6], bar: [0.09, 0.09], glass: '#262d31', shine: 0.25, frame: '#1f1d1b', blinds: 0.1, depth: 0.3, ...brick });
win('ghCorb', { cell: [0.62, 0.9], open: [0.13, 0, 0.87, 0.88], arch: 0.255, depth: 0.2, row: [0, 0], infill: 0.6, blinds: 0, lit: 0, weather: [0.05, 0.08, 0.04, 0] });
win('ghBal', { cell: [0.92, 0.95], open: [0.13, 0.12, 0.87, 0.86], arch: 0.37, depth: 0.16, row: [0, 0], infill: 0.5, blinds: 0, lit: 0, weather: [0.05, 0.08, 0.04, 0] });

// Letters in photo pixels (0.2146 m each) from the baseline, u from the left end of the word. A stroke is a run of [u, v, half width]; its ends are square.
const bar = (u, a, b, w = 2.5) => [[u, a, w], [u, b, w]], arc = (cx, cy, rx, ry, a0, a1, w0, w1, n = 9) => Array.from({ length: n + 1 }, (_, i) => { const t = i / n, a = (a0 + (a1 - a0) * t) * Math.PI / 180, k = Math.sin(t * Math.PI); return [cx + rx * Math.cos(a), cy + ry * Math.sin(a), w0 + (w1 - w0) * k]; }), foot = (u, w = 5) => [[u - w, 0.75, 0.75], [u + w, 0.75, 0.75]], tick = (u, v) => [[u - 5, v - 1.6, 0.6], [u - 2, v - 0.9, 1.1]], dot = (u, v, r) => [[u - r, v, r * 0.45], [u - r * 0.6, v, r * 0.84], [u, v, r], [u + r * 0.6, v, r * 0.84], [u + r, v, r * 0.45]];
const stem = (u, h) => [bar(u, 0, h), foot(u), tick(u, h)], ear = u => [arc(u + 6.5, 12.6, 5.4, 6.4, 172, 62, 0.8, 1.2, 6), dot(u + 10.6, 17.4, 2.2)];
const WORD = [arc(15.5, 15, 13, 14, 38, 322, 0.9, 2.6, 18), bar(26.5, 23, 30, 0.8), bar(26.8, 1.5, 13.2, 2.5), [[20.5, 13.6, 0.75], [32.5, 13.6, 0.75]],
  ...stem(39, 29.8), arc(45, 12.2, 6.2, 7, 165, 20, 0.8, 1.5, 7), bar(51.6, 0, 13.6), foot(51.6, 4.6), ...stem(67.6, 20.2), dot(66.6, 28, 1.7), ...stem(81.8, 20.2), ...ear(82.6),
  dot(104.4, 16.6, 2.3), arc(109.4, 13.8, 6.2, 5.9, 152, 8, 0.9, 1.5, 8), bar(115.6, 2.6, 14.4), arc(119, 3.4, 3.4, 2.7, 190, 330, 0.9, 1.1, 4), arc(108.6, 5.6, 6.6, 4.9, 75, 325, 0.8, 2.4, 11), [[109.5, 10.4, 0.8], [115.4, 12.2, 0.8]],
  ...stem(135.6, 20.2), ...ear(136.4), arc(166, 10.1, 7.2, 9.4, 40, 322, 0.8, 2.5, 13), bar(173.2, 0.4, 31), tick(173.2, 31), foot(175.4, 3), arc(195.6, 10.2, 8.4, 9.4, 4, 318, 0.8, 2.4, 15), [[188.6, 11, 0.8], [204.2, 11, 0.8]],
  ...stem(216, 30.4), ...stem(228.6, 30.4), ...stem(241, 20.2), dot(242.6, 29.4, 1.7)];

export function ghirardelli(ctx) {
  const f = frame(-303, -483.1, 0.171), tile = ctx.tile(...f.w(0, 27, 0), 81), G = ctx.geo(tile, 1 << 14), F = ctx.geo(tile), W = ctx.thin(), BR = 0x96604b, PK = 0xa87a66, CR = 0xd9d0b9, RED = 0x6e3e36, TIL = 0xa0624a, ROOF = 0xb3b2ad, both = g => { g(G); g(F); }; both(g => f(g));
  const crenel = (P, y, col = BR) => { G.use(CR, { sty: STY.concrete }); G.sweep(P, y - 0.55, [[0, 0], [0.3, 0.12], [0.34, 0.5], [0, 0.55]]); G.use(col, { sty: STY.brick }); parapet(G, P, y, 0.75, 0.4); F.use(col, { sty: STY.brick }); F.teeth(P, y + 0.75, 0.66, 0.55, 0.4, 0.36); F.use(CR, { sty: STY.concrete }); F.teeth(P, y + 1.3, 0.72, 0.12, 0.46, 0.3); };
  const block = (P, y0, yb, n, fh, name, roof, { col = BR, w = 0.26, quoin = 0.16, top = roof, key = 0, only = null, jamb = true } = {}) => { P = ccw(P); G.use(col, { sty: STY.brick, seed: 7 }); walls(G, P, y0, yb, () => null, { blank: STY.brick }); const pick = (i, L) => L > 3 ? name : null, opt = { yb, fh, pad: 0.7, blank: STY.brick }; walls(G, P, yb, yb + n * fh, pick, opt); walls(G, P, yb + n * fh, top, () => null, { blank: STY.brick }); F.use(CR, { sty: STY.concrete, seed: 8 }); for (let i = 0; i < P.length; i++) { const a = P[i], b = P[(i + 1) % P.length]; if (len(a, b) > 3 && (!only || only(a, b))) trim(F, a, b, yb, yb + n * fh, name, { yb, fh, pad: 0.7, w, quoin, key, jamb }); } G.use(ROOF, { sty: STY.roof, seed: 9 }); G.cap2(P, roof); return P; };
  // Mustard building: three floors, white string courses, battlements.
  { const P = block(O.ghMustard.map(loc), 10, 17.3, 3, 4.3, 'ghMus', 30.2, { jamb: false, quoin: 0 }); crenel(P, 30.2); G.use(CR, { sty: STY.concrete }); for (const y of [21.5, 25.8]) G.sweep(P, y - 0.2, [[0, 0], [0.12, 0.04], [0.12, 0.3], [0, 0.34]]); quoins(F, P, 17, 29.6, { w: 0.55 }); plant(F, [[8, 30.2, 36, 3, 1.4, 2], [24, 30.2, 38, 2.4, 1.2, 2.4], [31, 30.2, 30, 4, 1.7, 2.6], [15, 30.2, 28, 2, 1, 2]], 0x9fa09c); G.use(0x9c9a93, { sty: STY.metal }); }
  // Cocoa and Chocolate buildings: five floors under one roof level; the Chocolate building turns a gable to the court with three tall bays.
  { const P = block(O.ghCocoa.map(loc), 10, 18.1, 5, 4.25, 'ghCoc', 39.6, { jamb: false, quoin: 0 }); crenel(P, 39.6); quoins(F, P, 18, 39, { w: 0.55 }); G.use(CR, { sty: STY.concrete }); for (const y of [22.3, 35.0]) G.sweep(P, y - 0.2, [[0, 0], [0.12, 0.04], [0.12, 0.3], [0, 0.34]]);
    const C = block(O.ghChoc.map(loc), 10, 18.1, 5, 4.25, 'ghCoc', 39.6, { jamb: false, quoin: 0, only: (a, b) => Math.abs(a[1] - b[1]) > 9 || a[1] > 30 }), a = [-46.98, 8.19], b = [-62.64, 8.13], z = 8.1; crenel(C, 39.6); quoins(F, C, 18, 39, { w: 0.55 });
    f(G, -54.8, z, Math.PI); f(F, -54.8, z, Math.PI); const q = 0.3; G.use(BR, { sty: STY.brick, seed: 12 }); G.quad(-7.9, 11, q, 7.9, 11, q, 7.9, 40.3, q, -7.9, 40.3, q, 0, 11, 15.8, 40.3); G.tri(-7.9, 40.3, q, 7.9, 40.3, q, 0, 42.9, q); G.tri(7.9, 40.3, -0.3, -7.9, 40.3, -0.3, 0, 42.9, -0.3); for (const s of [-1, 1]) { G.wall(s * 7.9, s > 0 ? q : -0.3, s * 7.9, s > 0 ? -0.3 : q, 11, 40.3); G.use(CR, { sty: STY.concrete }); G.beam(s * 8.1, 40.3, 0.05, 0, 43, 0.05, 0.85, 0.35, 0, 1, 0, true); G.use(BR, { sty: STY.brick }); }
    for (const x of [-4.9, 0, 4.9]) { G.use(0x33302c, { sty: STY.ghBay, seed: 4 + x }); G.quad(x - 1.6, 23, q + 0.35, x + 1.6, 23, q + 0.35, x + 1.6, 36.4, q + 0.35, x - 1.6, 36.4, q + 0.35, 0, 0, 1, 1); G.use(0x2f2c28, { sty: STY.metal }); G.box(x - 1.6, 22.6, q, x + 1.6, 23, q + 0.45, 'k'); G.box(x - 1.6, 36.4, q, x + 1.6, 36.8, q + 0.45, 'k'); G.wall(x - 1.6, q, x - 1.6, q + 0.35, 23, 36.4); G.wall(x + 1.6, q + 0.35, x + 1.6, q, 23, 36.4); G.use(0xd9d0b9, { sty: STY.ghCoc }); G.quad(x - 1.65, 18.1, q + 0.02, x + 1.65, 18.1, q + 0.02, x + 1.65, 22.3, q + 0.02, x - 1.65, 22.3, q + 0.02, 0, 0, 2, 1); } both(g => f(g));
    G.use(BR, { sty: STY.brick, seed: 13 }); for (const [x0, z0, x1, z1, y] of [[-21.4, 17.2, -16.9, 21.5, 42.6], [-9.1, 17.7, -3.9, 24, 42.2], [-49, 27.5, -44.6, 34, 43.2]]) { G.box(x0, 39, z0, x1, y, z1); F.use(CR, { sty: STY.concrete }); F.sweep(rect((x0 + x1) / 2, (z0 + z1) / 2, x1 - x0, z1 - z0), y - 0.5, [[0, 0], [0.18, 0.1], [0.18, 0.4], [0, 0.5]]); } G.use(BR, { sty: STY.brick }); G.box(-21.37, 17, 17.3, -16.9, 41.2, 20.6, 'bk'); quoins(F, [[-21.4, 17.25], [-16.87, 17.25]].reverse(), 17, 41, { w: 0.5, pick: i => i === 0 });
    plant(F, [[-30, 39.6, 30, 4, 1.8, 3], [-36, 39.6, 36, 2.4, 1.4, 2.4], [-13, 39.6, 36, 3, 1.5, 2.2], [-55, 39.6, 20, 5, 1.6, 3], [-53, 39.6, 36, 3, 2.2, 3], [-25, 39.6, 24, 2, 1.1, 2]], 0xa3a4a1); F.use(0xa8aaa8, { sty: STY.metal }); for (const [x, z] of [[-39, 26], [-33, 24], [-27, 34], [-11, 28], [-58, 28], [-50, 16]]) F.cyl(x, z, 0.4, 39.6, 41.1, 8);
    // Steel balconies on the court side.
    for (const y of [22.3, 26.6, 30.8]) { F.use(0x4b4943, { sty: STY.metal }); F.box(-43.3, y - 0.25, 18.3, -21.4, y, 20.3); for (let i = 0; i <= 5; i++) W.use(0x4b4943).seg(...f.w(-43.3 + i * 4.38, y, 18.35), ...f.w(-43.3 + i * 4.38, y + 1.05, 18.35), 0.03); W.seg(...f.w(-43.3, y + 1.05, 18.35), ...f.w(-21.4, y + 1.05, 18.35), 0.03); } }
  // Clock building: cream dressings, arcaded cornice.
  { const P = block(O.ghClockB.map(loc), 10, 17.2, 3, 4.5, 'ghClk', 31.1, { w: 0.42, quoin: 0.22, top: 30.2 }); quoins(F, P, 17, 29.6, { w: 0.8, step: 0.7 }); G.use(CR, { sty: STY.concrete }); G.sweep(P, 29.3, [[0, 0], [0.18, 0.1], [0.18, 0.4]]); G.sty = STY.ghCorb; G.tag(); const Q = offset(P, 0.32); for (let i = 0; i < Q.length; i++) { const a = Q[i], b = Q[(i + 1) % Q.length], L = len(a, b); if (L > 0.5) G.wall(a[0], a[1], b[0], b[1], 29.7, 30.55, 0, 0, Math.max(1, Math.round(L / 0.62)), 1); } G.use(CR, { sty: STY.concrete }); G.sweep(P, 30.5, [[0.32, 0], [0.7, 0.18], [0.72, 0.5], [0, 0.62]]); G.use(BR, { sty: STY.brick }); parapet(G, P, 31.1, 0.95, 0.4); F.use(0x8d5c4c, { sty: STY.tile }); F.sweep(P, 32.05, [[0.12, 0], [0.12, 0.12], [-0.5, 0.2]]); G.use(CR, { sty: STY.concrete }); G.sweep(P, 21.6, [[0, 0], [0.16, 0.05], [0.16, 0.35], [0, 0.4]]); plant(F, [[47, 31.1, 24, 3, 1.5, 2], [54, 31.1, 27, 4, 1.8, 2.4]], 0x9fa09c); }
  // Clock tower.
  { const c = [55.9, 39.4], H = 3.25, SL = 0x8d9291; for (let k = 0; k < 4; k++) { both(g => f(g, c[0], c[1], k * Math.PI / 2)); const w = (y0, y1, z = H) => G.quad(-H, y0, z, H, y0, z, H, y1, z, -H, y1, z, -H, y0, H, y1); G.use(BR, { sty: STY.brick, seed: 21 + k }); w(17, 36.4);
      G.use(CR, { sty: STY.concrete, seed: 22 }); for (const s of [-1, 1]) { const x = s * (H - 0.42); G.box(x - 0.42 - (s < 0 ? 0.12 : 0), 17, H, x + 0.42 + (s > 0 ? 0.12 : 0), 31.2, H + 0.12, 'bk'); G.box(x - 0.36 - (s < 0 ? 0.12 : 0), 32.2, H, x + 0.36 + (s > 0 ? 0.12 : 0), 36.3, H + 0.12, 'bk'); F.box(x - 0.5, 35.6, H, x + 0.5, 36.2, H + 0.26, 'k'); F.box(x - 0.5, 32.2, H, x + 0.5, 32.7, H + 0.22, 'k'); F.use(CR); for (let i = 0; i < 16; i += 2) F.quad(s > 0 ? H - 1.2 : -H + 0.8, 21.3 + i * 0.62, H + 0.07, s > 0 ? H - 0.8 : -H + 1.2, 21.3 + i * 0.62, H + 0.07, s > 0 ? H - 0.8 : -H + 1.2, 21.9 + i * 0.62, H + 0.07, s > 0 ? H - 1.2 : -H + 0.8, 21.9 + i * 0.62, H + 0.07); }
      G.box(-H - 0.3, 31.2, H, H + 0.3, 31.55, H + 0.3, 'k'); G.box(-H - 0.16, 31.55, H, H + 0.16, 32.0, H + 0.16, 'k'); G.box(-H - 0.24, 32.0, H, H + 0.24, 32.2, H + 0.24, 'k'); // belt
      F.use(CR, { sty: STY.concrete }); F.box(-1.0, 25.2, H, 1.0, 29.4, H + 0.1, 'k'); F.box(-1.15, 25.0, H, 1.15, 25.3, H + 0.22, 'k'); F.box(-1.2, 29.3, H, 1.2, 29.6, H + 0.26, 'k'); F.use(0x20272b, { sty: STY.glass, rough: 0.12 }); F.quad(-0.68, 25.5, H + 0.12, 0.68, 25.5, H + 0.12, 0.68, 29, H + 0.12, -0.68, 29, H + 0.12); F.use(CR); F.box(-0.06, 25.5, H + 0.1, 0.06, 29, H + 0.18, 'k'); F.box(-0.68, 27.5, H + 0.1, 0.68, 27.65, H + 0.18, 'k');
      clock(F, 0, 34.2, H + 0.02, 1.75, { mark: CR, hand: 0x1f1e1b, long: 0.24, wide: 0.075 }); ctx.flood(F.place(0, 31.4, H + 3.2), F.place(0, 35, H), { cd: 900, tone: 3, wide: 0.75, reach: 9 }); F.use(CR, { sty: STY.concrete }); hoop(F, 0, 34.2, [[0.24, H], [0.22, H + 0.14], [0, H + 0.14]], 10);
      const e = H + 0.18; G.use(CR, { sty: STY.concrete }); G.box(-e, 36.3, H, e, 36.7, e, 'k'); const e2 = H + 0.42; G.sty = STY.ghCorb; G.tag(); G.quad8(-e, 36.7, e, e, 36.7, e, e2, 37.7, e2, -e2, 37.7, e2, 0, 0, 11, 0, 11, 1, 0, 1); G.use(CR, { sty: STY.concrete }); G.quad(-e2, 37.7, e2, e2, 37.7, e2, H + 0.85, 38.05, H + 0.85, -H - 0.85, 38.05, H + 0.85); G.quad(-H - 0.85, 38.05, H + 0.85, H + 0.85, 38.05, H + 0.85, H + 0.85, 38.35, H + 0.85, -H - 0.85, 38.35, H + 0.85); G.quad(-H - 0.85, 38.35, H + 0.85, H + 0.85, 38.35, H + 0.85, 2.6, 38.4, 2.6, -2.6, 38.4, 2.6);
      const p = H + 0.62; G.sty = STY.ghBal; G.tag(); G.quad(-p, 38.4, p, p, 38.4, p, p, 39.35, p, -p, 39.35, p, 0, 0, 8, 1); G.quad(p - 0.25, 38.4, p - 0.25, -p + 0.25, 38.4, p - 0.25, -p + 0.25, 39.35, p - 0.25, p - 0.25, 39.35, p - 0.25, 0, 0, 8, 1); G.use(CR, { sty: STY.concrete }); G.box(-p - 0.05, 39.35, p - 0.32, p + 0.05, 39.55, p + 0.07, ''); G.box(p - 0.35, 38.35, p - 0.35, p + 0.12, 39.9, p + 0.12); // balustrade with corner posts
      G.use(SL, { sty: STY.seamed, rough: 0.55, seed: 26 }); G.quad8(-2.95, 38.4, 2.95, 2.95, 38.4, 2.95, 0.78, 46.3, 0.78, -0.78, 46.3, 0.78, 0, 0, 5.9, 0, 3.6, 8.2, 2.3, 8.2);
      G.use(CR, { sty: STY.concrete }); G.box(-0.95, 38.4, 1.2, 0.95, 41.6, 3.05, 'bk'); G.tri(-1.15, 41.6, 3.1, 1.15, 41.6, 3.1, 0, 43.1, 3.1); G.quad(1.15, 41.6, 3.1, 1.15, 41.6, 1.2, 0, 43.1, 1.2, 0, 43.1, 3.1); G.quad(-1.15, 41.6, 1.2, -1.15, 41.6, 3.1, 0, 43.1, 3.1, 0, 43.1, 1.2); G.quad(-1.15, 41.6, 1.2, 1.15, 41.6, 1.2, 1.15, 41.6, 3.1, -1.15, 41.6, 3.1); F.use(0x20272b, { sty: STY.glass, rough: 0.12 }); F.quad(-0.5, 39.6, 3.09, 0.5, 39.6, 3.09, 0.5, 41.2, 3.09, -0.5, 41.2, 3.09); F.use(CR, { sty: STY.concrete }); for (const s of [-1, 1]) { F.box(s * 0.75 - 0.12, 38.6, 3.05, s * 0.75 + 0.12, 41.5, 3.25, 'k'); } F.box(-1.2, 41.45, 3.05, 1.2, 41.7, 3.3, 'k'); F.lathe(0, 3.0, [[0.16, 43], [0.2, 43.3], [0, 43.9]], 6); }
    both(g => f(g, c[0], c[1])); G.use(CR, { sty: STY.concrete }); G.sweep(rect(0, 0, 1.56, 1.56), 46.2, [[0, 0], [0.26, 0.12], [0.26, 0.4], [0, 0.46]]); G.use(SL, { sty: STY.metal }); G.pyramid(rect(0, 0, 1.7, 1.7), 46.6, 0, 47.4, 0); F.use(0x3c3d3a, { sty: STY.metal }); F.lathe(0, 0, [[0.14, 47.2], [0.2, 47.7], [0.07, 47.9], [0.05, 48.6], [0.12, 48.75], [0, 49.1]], 6); both(g => f(g)); const p = f.w(c[0], 0, c[1]); W.use(0x3c3d3a); W.seg(p[0], 47.4, p[2], p[0], 49.4, p[2], 0.05); }
  // Woolen Mill: rough pink brick, clay tile gable, set askew. Power House: arched windows and a red metal roof.
  { const P = [[-63.08, -8.98], [-21.17, 1.56], [-17.09, -14.63], [-59.1, -24.78]], T = block(P, 6, 9.6, 4, 3.5, 'ghWoo', 23.6, { col: PK, quoin: 0, w: 0.16, jamb: false }); G.use(TIL, { sty: STY.tile, seed: 15 }); G.hip(P, 23.6, 3.1, 0.45, 0.45); G.use(shade(PK, 0.9), { sty: STY.brick }); G.sweep(T, 23.0, [[0, 0], [0.25, 0.3], [0.25, 0.6], [0, 0.6]]); G.use(BR, { sty: STY.brick }); f(G, -23, -8, 0.24); G.box(-0.8, 24, -0.6, 0.8, 28.2, 0.6); both(g => f(g)); }
  { const A = [[-62.1, -25], [-35, -19.4], [-34.5, -41.3], [-62.1, -41.69]], P = block(A, 5, 8.0, 1, 7.6, 'ghPow', 16.2, { quoin: 0, w: 0.3, key: 1 }); G.use(BR, { sty: STY.brick }); parapet(G, P, 16.2, 0.9, 0.4); G.use(CR, { sty: STY.concrete }); G.sweep(P, 15.9, [[0, 0], [0.22, 0.1], [0.22, 0.4], [0, 0.5]]); G.use(0x8f3f3c, { sty: STY.seamed, rough: 0.5, seed: 17 }); G.gable([[-61.4, -25.8], [-35.4, -24], [-35.4, -40.9], [-61.4, -40.9]], 16.7, 2.7, { over: 0, thick: 0, wall: BR, wallSty: STY.brick }); const B = block([[-34.5, -23.2], [-25.8, -23.2], [-25.76, -41.12], [-34.4, -41.2]], 5, 8.0, 1, 5.6, 'ghArch', 14.6, { quoin: 0, w: 0.25 }); G.use(BR, { sty: STY.brick }); parapet(G, B, 14.6, 0.9, 0.35); G.use(0x7d3b37, { sty: STY.roof }); G.quad(-34.4, 14.7, -23.4, -26, 14.7, -23.4, -26, 14.7, -41, -34.4, 14.7, -41); plant(F, [[-31, 14.7, -34, 3, 1.2, 2]], 0x9b9c99); }
  // The long 1960s building on Beach Street: brick arches, a glazed gallery with raking struts and a tiled skirt round a flat roof.
  // The stair passes under the eastern eaves, outside the glazing. The
  // 2023 sections give a roof edge at 47.76 and brickwork at about 46.4.
  { const x0 = -18.4, x1 = 46.32, z0 = -42.95, z1 = -18.6, P = [[x0, z1], [x1, z1], [x1, z0], [x0, z0]]; G.use(BR, { sty: STY.brick, seed: 18 }); walls(G, P, 5, 8.5, () => null, { blank: STY.brick }); walls(G, P, 8.5, 14.1, i => i === 0 ? null : 'ghArch', { yb: 8.5, fh: 5.6, blank: STY.brick, pad: 0.4 }); const east = (poly, x) => poly.map(([u, v]) => [Math.min(u, x), v]);
    const I = east(offset(P, 0.9), 46.19); G.use(0x3a332d, { sty: STY.timber }); G.prism(I, 14.1, 14.75, { cap: false }); G.ring(I, offset(P, -0.2), 14.1, false);
    G.use(BR, { sty: STY.brick });
    G.quad(46.19, 14.1, z1, x1, 14.1, z1, x1, 14.1, z0, 46.19, 14.1, z0);
    G.use(0x3a332d, { sty: STY.concrete, seed: 19 });
    walls(G, I, 14.75, 19.3, () => 'ghGlz', { fh: 4.55, blank: STY.timber });
    // Terminate the cornice and the raking struts at the last glazed bay.
    F.use(0x2f2a26, { sty: STY.timber });
    for (let i = 0; i <= 24; i++) {
      const x = x0 - 0.81 + i * (46.09 - x0 + 0.81) / 24;
      F.beam(x, 16.8, z0 - 0.84, x, 19.3, z0 - 2.3, 0.16, 0.2);
      F.beam(x, 14.4, z0 - 1.4, x, 15.8, z0 - 1.4, 0.1, 0.1);
      F.beam(x, 14.43, z0 - 0.86, x, 14.43, z0 - 1.41, 0.1, 0.1);
    }
    F.box(x0 - 1, 15.7, z0 - 1.5, 46.19, 15.85, z0 - 1.35, '');
    const E = east(offset(P, 2.6), 47.76), D = offset(P, -4.6); G.use(0x3a332d, { sty: STY.timber }); G.ring(E, east(offset(P, 0.8), 46.13), 19.15, false); G.prism(E, 19.15, 19.45, { cap: false }); G.use(TIL, { sty: STY.tile, seed: 20 }); G.loft(E, 19.45, D, 22.6); G.loft(D, 22.6, offset(D, -0.4), 22.7); G.use(RED, { sty: STY.roof }); G.cap2(offset(D, -0.4), 22.0); G.use(shade(RED, 0.8), { sty: STY.concrete }); G.prism(offset(D, -0.4).reverse(), 22.0, 22.7, { cap: false }); plant(F, [[-8, 22, -31, 3, 2, 2.4], [0, 22, -28, 4, 1.6, 3], [8, 22, -33, 2.4, 2.2, 2.4], [15, 22, -29, 3, 1.5, 3], [24, 22, -32, 4, 2, 2.6], [33, 22, -29, 2.6, 1.7, 2.6], [38, 22, -33, 3, 1.6, 2]], 0xa9aaa7); F.use(0xaeb0ad, { sty: STY.metal }); for (let i = 0; i < 9; i++) F.cyl(-10 + i * 6, -26 - (i * 7 % 5) * 2, 0.35, 22, 23.6, 8); }
  // Shared shop threshold above the first flight. The landing is 16.86 m,
  // the soffit at 19.15. The simple glazed pair is an interpretation.
  {
    both(g => f(g, 46.19, -21.55, Math.PI / 2, 16.86));
    G.use(0x373534, { sty: STY.metal, rough: 0.38 });
    G.box(-1.045, 0, -0.017, 1.045, 2.227, 0.017, 'k');
    G.box(-1.05, 2.133, 0.014, 1.05, 2.223, 0.067, 'k');
    G.box(-1.01, 0, 0.015, 1.01, 0.134, 0.061, 'k');
    for (const s of [-1, 1]) {
      G.use(0x393735, { sty: STY.metal, rough: 0.42 });
      G.cbox(s * 0.992, 1.069, 0.045, 0.09, 2.134, 0.063, 'k');
      G.cbox(s * 0.034, 1.129, 0.047, 0.059, 2.004, 0.052, 'k');
      G.use(0x27404a, { sty: STY.glass, rough: 0.073 });
      const a = s * 0.504 - 0.46, b = a + 0.92;
      G.quad(a, 0.132, 0.029, b, 0.132, 0.029, b, 2.138, 0.029, a, 2.138, 0.029);
      F.use(0xa99062, { sty: STY.metal, rough: 0.31 });
      F.tube(s * 0.094, 0.747, 0.138, s * 0.094, 1.314, 0.138, 0.019, 0.019, 9, true);
      for (const y of [0.79, 1.271]) F.tube(s * 0.094, y, 0.023, s * 0.094, y, 0.14, 0.016, 0.016, 8);
      F.use(0xb7ad97, { sty: STY.metal });
      F.cbox(s * 0.505, 0.096, 0.065, 0.895, 0.068, 0.008, 'k');
    }
    both(g => f(g));
  }
  // Low buildings of the court, the terrace corner with its green pavilion, the bandstand.
  const low = (k, y0, y1, name, roof, col = BR) => { const P = ccw(O[k].map(loc)); G.use(col, { sty: STY.brick, seed: 23 }); walls(G, P, 5, y0, () => null, { blank: STY.brick }); walls(G, P, y0, y1, (i, L) => L > 3 ? name : null, { fh: y1 - y0, blank: STY.brick }); const Q = offset(P, 0.6); G.use(shade(roof, 0.75), { sty: STY.timber }); G.prism(Q, y1, y1 + 0.4, { cap: false }); G.ring(Q, offset(P, -0.2), y1, false); G.use(roof, { sty: STY.roof }); G.cap2(Q, y1 + 0.4); };
  low('ghPlaza', 17.6, 21.6, 'ghGlz', RED); low('ghInfill', 18.6, 22.6, 'ghGlz', RED); { const P = block(O.ghApt.map(loc), 8, 14.8, 3, 3.3, 'ghMus', 25.2, { quoin: 0, jamb: false }); G.use(BR, { sty: STY.brick }); parapet(G, P, 25.2, 0.7, 0.35); G.use(RED, { sty: STY.roof }); G.cap2(offset(P, -0.35), 25.35); plant(F, [[50, 25.3, -3, 2.4, 1.4, 2], [57, 25.3, 0, 3, 1.3, 2]], 0xb0b1ae); }
  { // Keep the return clear of the staircase down to Beach Street.
    const P = ccw(O.ghCarousel.map(loc).map(([x, z]) => [z < -26 ? Math.max(x, 53.74) : x, z]));
    G.use(BR, { sty: STY.brick, seed: 24 });
    G.prism(P, 5, 15.6, { cap: false });
    parapet(G, P, 15.2, 1.0, 0.3);
    G.use(0x8a5a4c, { sty: STY.brick });
    G.cap2(P, 15.2);
    G.use(BR, { sty: STY.brick });
    G.prism(ccw(O.ghExtra.map(loc)), 6, 19.6, { roof: 0x8a5a4c, roofSty: STY.brick });
  }
  const pavil = (x, z, r, y0, y1, y2, col, glaze) => { const P = ngon(x, z, r, 8, Math.PI / 8), E = ngon(x, z, r * 1.22, 8, Math.PI / 8), T = ngon(x, z, r * 0.3, 8, Math.PI / 8); if (glaze) { G.use(0x3b4a44, { sty: STY.ghGlz }); walls(G, P, y0, y1, () => 'ghGlz', { fh: y1 - y0 }); } else { G.use(0x6b5a4a, { sty: STY.timber }); for (const p of P) G.box(p[0] - 0.12, y0, p[1] - 0.12, p[0] + 0.12, y1, p[1] + 0.12, 'bt'); } G.use(shade(col, 0.8), { sty: STY.metal }); G.cap2(E, y1, false); G.prism(E, y1, y1 + 0.25, { cap: false }); G.use(col, { sty: STY.seamed }); G.loft(E, y1 + 0.25, T, y2 - 0.7); G.prism(T, y2 - 0.7, y2, { cap: false }); G.pyramid(offset(T, 0.3), y2, x, y2 + 0.8, z); };
  // The octagonal roof reaches 22.3 m, above the upper terrace. Its
  // centre is almost three metres farther east than the old approximation.
  {
    const x = 60.73, z = -25.39;
    G.use(BR, { sty: STY.brick });
    G.prism(ngon(x, z, 4.57, 8, Math.PI / 8), 10.18, 16.86, { cap: true, roof: 0x8a5a4c });
    pavil(x, z, 4.06, 16.86, 19.94, 21.52, 0x9db7a4, true);
  }
  pavil(34, 14.6, 4.0, 19.6, 23.4, 26, 0x86a091, false);
  // The letters: steel channels on a tube scaffold that stands on both roofs.
  { const K = 0.2146, zs = 31.3, y0 = 41.25, D = 0.42; f(G, 22, zs, Math.PI); const FC = 0xd9d7cf, SD = 0x9a9a95; for (const S of WORD) { const n = S.length, L = [], R = []; for (let i = 0; i < n; i++) { const a = S[Math.max(0, i - 1)], b = S[Math.min(n - 1, i + 1)], l = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1, nx = -(b[1] - a[1]) / l, ny = (b[0] - a[0]) / l, [u, v, w] = S[i]; L.push([(u + nx * w) * K, y0 + (v + ny * w) * K]); R.push([(u - nx * w) * K, y0 + (v - ny * w) * K]); }
      for (let i = 0; i + 1 < n; i++) { const a = R[i], b = R[i + 1], c = L[i + 1], d = L[i]; G.use(FC, { sty: STY.smooth, rough: 0.5 }); G.quad(a[0], a[1], D, b[0], b[1], D, c[0], c[1], D, d[0], d[1], D); G.use(SD, { sty: STY.metal, rough: 0.6 }); G.quad(b[0], b[1], 0, a[0], a[1], 0, d[0], d[1], 0, c[0], c[1], 0); G.quad(a[0], a[1], 0, b[0], b[1], 0, b[0], b[1], D, a[0], a[1], D); G.quad(c[0], c[1], 0, d[0], d[1], 0, d[0], d[1], D, c[0], c[1], D); }
      const e = (p, q) => G.quad(p[0], p[1], 0, q[0], q[1], 0, q[0], q[1], D, p[0], p[1], D); e(L[0], R[0]); e(R[n - 1], L[n - 1]);
      { let left = 0.3; for (let i = 0; i + 1 < n; i++) { const a = S[i], b = S[i + 1], l = Math.hypot(b[0] - a[0], b[1] - a[1]) * K; for (; left < l; left += 0.62) { const q = left / l; ctx.beacon(G.place((a[0] + (b[0] - a[0]) * q) * K, y0 + (a[1] + (b[1] - a[1]) * q) * K, D + 0.1), { cd: 14, tone: 3, size: 0.045, late: true }); } left -= l; } } /* a bulb every 62 cm */ } f(G);
    W.use(0x8b8c88, 0.92); const seg = (a, b, r = 0.045) => W.seg(...f.w(...a), ...f.w(...b), r), X = Array.from({ length: 20 }, (_, i) => 23 - i * 2.9), Z = [zs + 0.25, zs + 2.3, zs + 4.4]; for (let i = 0; i < 20; i++) { const x = X[i], base = x > -0.6 ? 30.3 : 39.7, lv = []; for (let y = 47.4; y > base + 0.6; y -= 2.35) lv.push(y); lv.push(base); for (let k = 0; k < 3; k++) { const top = 47.4 - (k === 2 ? 2.35 : 0); seg([x, base, Z[k]], [x, top, Z[k]], 0.055); if (i < 19) for (let j = 0; j + 1 < lv.length; j++) { if (lv[j] > top + 0.1) continue; const x2 = X[i + 1]; if (x2 < -0.6 && lv[j] < 39.7) continue; seg([x, lv[j], Z[k]], [x2, lv[j], Z[k]]); if ((i + j + k) % 2 === 0 && !(x2 < -0.6 && lv[j + 1] < 39.7)) seg([(i + j) % 4 < 2 ? x : x2, lv[j], Z[k]], [(i + j) % 4 < 2 ? x2 : x, lv[j + 1], Z[k]], 0.035); } } for (let j = 0; j + 1 < lv.length; j++) { seg([x, lv[j], Z[0]], [x, lv[j], Z[lv[j] > 45.1 ? 1 : 2]]); if (lv[j] < 45.2) seg([x, lv[j], Z[j % 2 ? 0 : 2]], [x, lv[j + 1], Z[j % 2 ? 2 : 0]], 0.035); } }
    for (const [x, z, y, h] of [[23.6, 26, 31, 14], [-45, 24, 41, 9], [34, 26, 31, 9]]) { W.use(0xd0d2ce); W.seg(...f.w(x, y, z), ...f.w(x, y + h, z), 0.05); } }
  ctx.put('ghirardelli', G, { tile }); ctx.put('ghirardelli', F, { tile, feature: 0.5 }); ctx.wires('ghirardelli', W, { round: true, order: 2 });
}
const C0 = Math.cos(0.171), S0 = Math.sin(0.171), loc = p => { const a = p[0] + 303, b = p[1] + 483.1; return [a * C0 - b * S0, a * S0 + b * C0]; };
