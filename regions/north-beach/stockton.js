// Stockton Street between Green and Union: the rear fronts of two houses that stand on Columbus Avenue as well. The white palazzo shows four of its arches here, the coffee house a low olive house with a bent bay.
// As photographs of 2016 show them; sizes from the laser scan of 2023. What stands behind the plane trees (the third and fourth window from the left, the shop front) follows from what is in sight. x: metres from the left end of a front as somebody sees it from the street; heights: metres above the sea.
import { MAT, bar, col, shade, sweep } from './hand.js';
import { fringe, ladder, landing, off } from './bits.js';
import { pilaster, scroll } from './orders.js';

// 532 Columbus Avenue, rear: arches with deep sides over two rows of wide windows, brackets and tiles above, a landing with an iron rail
export function arcade(h) {
  const { lod } = h, W = 'CFCABF', LIGHT = 'DEDAD0', IRON = '8E9492', CLOTH = '77828F', s = h.street(0), L = s.L, foot = 25.4, mid = 30.3, open = [[1.14, 3.72], [4.2, 6.81], [7.29, 9.9], [10.38, 12.96]], posts = [3.96, 7.05, 10.14], ends = [0.98, 13.12];
  for (const [a, b] of open) { s.win(a, b, 36.76, 39.5, lod === 2 ? { seg: 1.1, depth: 0.3 } : { arch: true, spring: 38.25, depth: 0.34, rays: 3, trim: 0.12, proj: 0.07, trimCol: LIGHT }); s.win(a, b, 33.3, 35.72, { depth: 0.32 }); s.win(a, b, 30.56, 32.12, { depth: 0.32 }); }
  s.wall(mid, 41.2, { col: W, capped: true });
  s.store(1.4, 13.3, 26.15, 29.45, { trade: 'pizza', name: 'Flour + Water Pizzeria', frame: '3A3E40' }); s.pane(1.65, 4.45, 26.6, 29.2, { n: 2 }); s.pane(4.95, 6.7, 26.6, 29.2); s.porch(7.0, 8.75, 29.2, { b0: 7.15, b1: 8.6, r: 0.8, doors: 2, sill: 0.4 }); s.pane(9.2, 12.95, 26.6, 29.2, { n: 3 }); s.wall(foot, mid, { col: shade(col(W), 0.9), capped: true });

  // mouldings: over the shops, under and over the windows, along the arches, under the cornice
  const PR = [[0, -0.12], [0.6, -0.1], [0.8, -0.03], [1, 0.01], [1, 0.06], [0, 0.1]], A = 0.9, B = 13.2;
  for (const [y, o] of [[29.66, 0.14], [30.38, 0.24], [33.12, 0.2], [35.92, 0.16], [36.62, 0.2], [39.76, 0.16], [40.34, 0.12]]) if (lod < 2) h.belt(s.line(y < 30 || y > 39 ? 0.5 : A, y > 39 ? L : B), y, PR.map(p => [p[0] * o, p[1]]), LIGHT); else s.box(A, B, y - 0.1, y + 0.08, 0, o, LIGHT, MAT.TRIM, 'F');
  for (const x of posts) { pilaster(s, x, 0.38, 36.76, 38.36, { d: 0.12, c: LIGHT, order: 'plain', cap: 0.18, base: 0.1 }); if (lod < 2) for (const [y0, y1] of [[33.24, 35.8], [30.48, 33.0]]) pilaster(s, x, 0.34, y0, y1, { d: 0.1, c: LIGHT, order: 'plain', cap: 0.12, base: 0.1 }); }
  if (lod < 2) { for (const x of ends) s.box(x - 0.07, x + 0.07, 30.48, 39.6, 0, 0.07, LIGHT, MAT.TRIM, lod ? 'F' : 'FLRT'); for (const [a, b] of open) s.box((a + b) / 2 - 0.1, (a + b) / 2 + 0.1, 39.4, 39.78, 0.04, 0.17, LIGHT, MAT.TRIM, lod ? 'F' : 'FLRB'); }
  { const n = 25; for (let i = 0; i < n; i++) scroll(s, L * (i + 0.5) / n, 40.88, 0.26, 0.46, 0.62, LIGHT); }
  const line = s.line(), Q = [off(s, L, 0), off(s, 0, 0)]; h.pen(MAT.TRIM, LIGHT, 3); sweep(h.g, line, lod > 1 ? [[0, 40.86], [0.82, 40.88], [0.82, 41.08]] : [[0, 40.84], [0.7, 40.86], [0.72, 40.94], [0.79, 40.96], [0.82, 41.08]], { y: h.y(0) }); h.pen(MAT.ROOF_TILE, '55504C', 3, 2); sweep(h.g, line, [[0.84, 41.08], [0.85, 41.13], [0, 41.5]], { y: h.y(0) });
  h.free(Q).wall(41.15, [[0, 41.92], [4.6, 41.92], [4.6, 42.5], [9.3, 42.5], [9.3, 41.92], [L, 41.92]], { mat: MAT.STUCCO, col: W, cope: LIGHT }); if (lod < 2) for (const [a, b, y] of [[4.55, 5.0, 42.62], [8.9, 9.35, 42.62], [0, 0.95, 42.05]]) s.box(a, b, 41.4, y, -0.34, 0.08, LIGHT, MAT.TRIM, 'FLRT');
  { const p = off(s, 5.55, -0.4), n = [10, 6, 4][lod]; h.pen(MAT.METAL, 'E4E2DC', 3); bar(h.g, [p[0], h.y(41.6), p[1]], [p[0], h.y(47.2), p[1]], 0.055, n); }

  landing(s, [[0.2, 0.02], [0.2, 1.15], [4.85, 1.15], [4.85, 0.02]], [[0.2, 0.02], [4.85, 0.02]], 32.48, 1.08, IRON); if (lod < 2) { const { F, s0 } = s.at(2.5), P = (x, y, d) => F.p(s0 + 2.5 - x, h.y(y), d); h.pen(MAT.METAL, IRON, 3); for (const x of [0.6, 2.5, 4.5]) bar(h.g, P(x, 32.44, 1.1), P(x, 31.6, 0.03), 0.03, lod ? 3 : 5); }
  s.awning(7.0, L - 0.25, 29.1, 29.62, 1.05, CLOTH, { val: 0 }); fringe(s, 7.0, L - 0.25, 28.8, 29.11, 1.07, CLOTH);
}

// 526 Columbus Avenue, rear: olive plaster with a bay that bends out half a metre, yellow frieze and stepped yellow foot, a caged ladder to the roof
export function caffe(h) {
  const { lod } = h, OLIVE = '666E68', DARK = '505856', BROWN = '625B53', OCHRE = 'B5964F', RED = '7D4236', MAROON = '4E2832', s = h.street(1), L = s.L, foot = 26.0, mid = 30.4, TOP = 35.5;
  s.wall(mid, TOP, { col: OLIVE, capped: true });
  s.store(0.45, 4.55, 26.72, 29.7, { trade: 'cafe', name: 'Caffè Roma', frame: '2E302F' }); s.porch(0.6, 2.1, 29.3, { b0: 0.75, b1: 1.95, r: 0.7, doors: 1, sill: 0.5, col: '7A3A30' }); s.pane(2.4, 4.35, 27.3, 29.4, { n: 2 }); s.wall(foot, mid, { col: DARK, capped: true });
  // the bay: from its left end out to the corner, then slowly back to the pillar at the right
  const line = [off(s, 6.28, 0.02), off(s, 6.28, 0.14), off(s, 2.85, 0.5), off(s, 1.25, 0.02)], q = h.free(line), R = q.spans(), m = (R[0][0] + R[0][1]) / 2;
  q.win(m - 0.36, m + 0.36, 32.34, 33.72, { n: 1, sill: false, trimCol: BROWN, sashCol: BROWN, trim: 0.06 }); q.win(R[1][0] + 0.75, R[1][0] + 1.6, 32.34, 34.05, { n: [{ w: 1, split: 0.3 }], sill: false, trimCol: BROWN, sashCol: 'B9B8AE', trim: 0.07 }); if (lod < 2) q.win(R[1][0] + 2.05, R[1][0] + 2.9, 32.34, 34.05, { n: [{ w: 1, split: 0.3 }], sill: false, trimCol: BROWN, sashCol: 'B9B8AE', trim: 0.07 });
  q.wall(31.25, 34.62, { col: OLIVE, capped: true }); h.ceiling([...line].reverse(), 31.25, shade(col(BROWN), 0.8), MAT.STUCCO); h.flat(line, 34.62, 1, BROWN);
  if (lod < 2) { h.belt(line, 31.28, [[0, -0.06], [0.05, -0.05], [0.05, 0.07], [0, 0.08]], BROWN); h.belt(line, 32.2, [[0, -0.03], [0.045, -0.02], [0.05, 0.07], [0, 0.09]], BROWN); }
  if (!lod) for (const [a, b] of R) if (b - a > 1) { const n = Math.round((b - a) / 0.17), e = (b - a) / n; q.paint([[RED, [[a, 32.02], [b, 32.02], [b, 32.17], [a, 32.17]]], ...Array.from({ length: n }, (_, i) => ['D2C6A0', [[a + i * e + 0.03, 32.17], [a + (i + 0.5) * e, 32.04], [a + (i + 1) * e - 0.03, 32.17]]])], { d: 0.006, mat: MAT.TRIM }); }
  for (const [i, y] of [30.94, 30.74, 30.54].entries()) for (const [a, b] of [[1.5, 3.3 - i * 0.45], [4.4 + i * 0.45, 6.2]]) if (lod < 2 || !i) s.box(a, b, y, y + 0.24, 0, 0.36 - i * 0.11, OCHRE, MAT.TRIM, lod ? 'FLR' : 'FLRB');
  s.box(0, 6.3, 34.76, 35.36, 0, 0.12, OCHRE, MAT.TRIM, lod ? 'FB' : 'FBT').box(0, L, 35.36, 35.72, 0, 0.3, BROWN, MAT.TRIM, 'FLRTB').box(6.3, L, foot, 35.36, 0, 0.18, BROWN, MAT.TRIM, 'FL'); if (lod < 2) s.box(0, 6.3, 34.62, 34.76, 0, 0.16, RED, MAT.TRIM, lod ? 'F' : 'FBT');
  // the awning, a ladder with three hoops, a dish on the roof
  s.awning(0.15, 6.15, 30.14, 30.3, 0.62, MAROON, { val: 0.4 }); if (lod < 2) { s.text('PANINI · CAPPUCCINO', 1.75, 29.86, 0.15, { face: 'serif', col: 'E4DED2', on: MAROON, d: 0.658, max: 2.5 }); s.text('Roma', 3.55, 29.84, 0.24, { face: 'script', col: 'E4DED2', on: MAROON, d: 0.658, max: 0.8 }); s.text('PIZZETTE · CANNOLI', 5.1, 29.86, 0.15, { face: 'serif', col: 'E4DED2', on: MAROON, d: 0.658, max: 1.9 }); }
  ladder(s, 2.0, 32.25, 37.3, { c: 'B7BBBB', d: 0.62, back: 0.3, edge: 35.75 }); if (!lod) { const { F, s0 } = s.at(2.0), H = [0, 1, 2, 3, 4, 5, 6].map(i => { const t = Math.PI * i / 6; return [Math.cos(t) * 0.36, 0.62 + Math.sin(t) * 0.68]; }), P = ([k, d], y) => F.p(s0 + k, h.y(y), d); h.pen(MAT.METAL, 'C9CCCB', 3); for (const y of [34.6, 35.5, 36.4]) for (let i = 0; i < 6; i++) bar(h.g, P(H[i], y), P(H[i + 1], y), 0.018, 4); for (const i of [1, 2, 3, 4, 5]) bar(h.g, P(H[i], 34.6), P(H[i], 36.9), 0.012, 4); }
  { const p = off(s, 3.4, -1.3); h.dish(p[0], p[1], 35.5, Math.atan2(s.segs[0].f.n[0], -s.segs[0].f.n[1]), 0.62, 'D3D6D8'); }
}
