// What the trees of the hill let fall: pale curled leaves of the gums, leathery red ones of the strawberry trees, strips of bark, needles in heaps. Small folded pieces, laid by chance numbers that are the same on every machine.
import { noise } from './plan.js';
const { cos, sin, PI, floor, max } = Math;
// A row of chance numbers of its own.
export const dice = seed => { let h = Math.imul(seed + 17, 374761393) | 0; return () => { h = Math.imul(h ^ h >>> 15, 2246822519) + 0x9e3779b9 | 0; const t = Math.imul(h ^ h >>> 13, 3266489917); return ((t ^ t >>> 16) >>> 0) / 4294967296; }; };
export const GUM = [0xa39a7c, 0x8c8360, 0xb3a68a, 0x7d6b4c, 0x94764f, 0x6f7552, 0xa88d63], RED = [0x8a4a2c, 0x6d3322, 0xa9713a, 0x74552f], BARK = [0x8f7a66, 0x6d5745, 0xa08d78];
// A leaf: folded along its rib, both ends bent up or down. turn: direction in the plan, up: how far the ends rise as a share of its length.
export function leaf(G, x, y, z, long, wide, turn, up, col, sty, tip = 0) {
  G.use(col, { sty, rough: 0.72 }); const c = cos(turn), s = sin(turn), rise = long * up, w = wide / 2, fold = w * 0.55, p = (u, v, h) => [x + u * c + v * s, y + h, z - u * s + v * c], a = p(-long / 2, 0, max(0, rise) + 0.002), b = p(long / 2, 0, max(0, rise * 0.6) + tip + 0.002), m = p(0, 0, max(0, -rise) + 0.003), l = p(0.02 * long, -w, max(0, -rise) + fold + 0.003), r = p(0.02 * long, w, max(0, -rise) + fold + 0.003);
  for (const [i, j, k] of [[a, m, l], [m, b, l], [m, a, r], [b, m, r]]) { const ux = j[0] - i[0], uy = j[1] - i[1], uz = j[2] - i[2], vx = k[0] - i[0], vy = k[1] - i[1], vz = k[2] - i[2]; let nx = uy * vz - uz * vy, ny = uz * vx - ux * vz, nz = ux * vy - uy * vx; const L = Math.hypot(nx, ny, nz) || 1; nx /= L; ny /= L; nz /= L; if (ny < 0) { G.tri(...i, ...k, ...j); } else G.tri(...i, ...j, ...k); }
}
// n leaves over a place. where(u, v) -> [x, y, z] or null, u and v from 0 to 1; how many lie there follows a noise, so they gather in drifts. far: metres of the pattern.
export function strew(G, n, where, { seed = 1, cols = GUM, sty, long = [0.07, 0.15], wide = 0.16, drift = 0.55, far = 1.3 }) {
  const r = dice(seed); let put = 0; for (let i = 0; i < n * 4 && put < n; i++) { const q = where(r(), r()), k = r(), a = r(), b = r(), c = r(), d = r(); if (!q || noise(q[0] / far + seed * 7.7, q[2] / far + seed) < drift - 0.45 * k) continue; const L = long[0] + (long[1] - long[0]) * a; leaf(G, ...q, L, L * wide * (0.8 + 0.5 * b), c * 2 * PI, (d - 0.35) * 0.35, cols[floor(b * 0.999 * cols.length)], sty, d > 0.8 ? 0.02 : 0); put++; } return put;
}
