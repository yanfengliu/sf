import { arc } from '../../src/world/assets/landmarks/kit.js';

// Walls with arched holes, what fills them and mouldings round an arch, for all fronts of the piers.
// Wall in the plane z from x0 to x1 and y0 up to top(x) with one hole: straight jambs from `sill`, closed by the line H [[x, y], …] from the left springing to the right one.
export function cut(G, x0, x1, y0, top, z, H, sill, depth) {
  const q = (a, b, c, d, e, f, g, h) => { if (c - a > 1e-4) G.quad8(a, b, z, c, d, z, e, f, z, g, h, z, a, b, c, d, e, f, g, h); }, l = H[0][0], r = H.at(-1)[0]; q(x0, y0, l, y0, l, top(l), x0, top(x0)); q(r, y0, x1, y0, x1, top(x1), r, top(r)); if (sill > y0) q(l, y0, r, y0, r, sill, l, sill);
  for (let i = 0; i + 1 < H.length; i++) { const [a, b] = H[i], [c, d] = H[i + 1]; q(a, b, c, d, c, top(c), a, top(a)); if (depth) G.quad(a, b, z - depth, c, d, z - depth, c, d, z, a, b, z); }
  if (depth) { G.quad(l, sill, z, l, sill, z - depth, l, H[0][1], z - depth, l, H[0][1], z, 0, sill, depth, H[0][1]); G.quad(r, sill, z - depth, r, sill, z, r, H.at(-1)[1], z, r, H.at(-1)[1], z - depth, 0, sill, depth, H.at(-1)[1]); G.quad(l, sill, z, r, sill, z, r, sill, z - depth, l, sill, z - depth); }
}
// Flat arch over an opening w wide that rises by h.
export const flat = (x, spring, w, h, n) => { const R = (w * w / 4 + h * h) / (2 * h), a = Math.asin(w / 2 / R); return Array.from({ length: n + 1 }, (_, i) => { const t = -a + 2 * a * i / n; return [x + R * Math.sin(t), spring + h - R + R * Math.cos(t)]; }); };
// What fills a hole, as a fan of upright strips.
export const fill = (G, H, sill, z, nx, ny, y1 = null) => { const l = H[0][0], w = H.at(-1)[0] - l, h = (y1 ?? Math.max(...H.map(p => p[1]))) - sill, U = x => (x - l) / w * nx, V = y => (y - sill) / h * ny; for (let i = 0; i + 1 < H.length; i++) { const [a, b] = H[i], [c, d] = H[i + 1], p = y1 ? Math.min(b, y1) : b, q = y1 ? Math.min(d, y1) : d; if (p <= sill + 1e-3 && q <= sill + 1e-3) continue; G.quad8(a, sill, z, c, sill, z, c, q, z, a, p, z, U(a), 0, U(c), 0, U(c), V(q), U(a), V(p)); } };
// A section [[outward from the edge of the opening, z], …] from the outside in, drawn along jambs and round head of a great arch.
export function along(G, x, r, spring, y0, S, seg) {
  const at = o => { const R = r + o; return [[x - R, y0], ...arc(x, spring, R, R, 180, 0, seg), [x + R, y0]]; }; for (let k = 0; k + 1 < S.length; k++) { const A = at(S[k][0]), B = at(S[k + 1][0]), za = S[k][1], zb = S[k + 1][1], d = Math.hypot(S[k + 1][0] - S[k][0], zb - za); let s = 0; for (let i = 0; i + 1 < A.length; i++) { const l = Math.hypot(A[i + 1][0] - A[i][0], A[i + 1][1] - A[i][1]); G.quad(A[i][0], A[i][1], za, B[i][0], B[i][1], zb, B[i + 1][0], B[i + 1][1], zb, A[i + 1][0], A[i + 1][1], za, 0, s, d, s + l); s += l; } }
}
