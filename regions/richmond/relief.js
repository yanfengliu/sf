import { shade } from '../../src/world/assets/landmarks/mesh.js';
import { noise } from '../../src/world/assets/landmarks/kit.js';

// Pieces of ground and rock from the laser scan: a string of heights (two signs of base 36, decimetres above -5 m) becomes a skin that is finer than the scan, with a relief of its own.
const { hypot, min, max, floor, round } = Math, clamp = (v, a = 0, b = 1) => min(b, max(a, v));
export const scan = (text, n) => { const H = []; for (let i = 0; i < text.length; i += 2 * n) H.push(Array.from({ length: n }, (_, j) => parseInt(text.slice(i + 2 * j, i + 2 * j + 2), 36) / 10 - 5)); return H; };
// A line [[u, v], …] at m places in even steps.
export const even = (P, m) => { const D = [0]; for (let i = 1; i < P.length; i++) D.push(D[i - 1] + hypot(P[i][0] - P[i - 1][0], P[i][1] - P[i - 1][1])); return Array.from({ length: m }, (_, k) => { const s = D.at(-1) * k / (m - 1); let i = 1; while (i < P.length - 1 && D[i] < s) i++; const t = (s - D[i - 1]) / (D[i] - D[i - 1] || 1); return [P[i - 1][0] + (P[i][0] - P[i - 1][0]) * t, P[i - 1][1] + (P[i][1] - P[i - 1][1]) * t]; }); };
// Two lines whose places belong together, one by one, at m places each; the steps are even along the middle between them.
export const pair = (A, B, m) => { const D = [0]; for (let i = 1; i < A.length; i++) D.push(D[i - 1] + (hypot(A[i][0] - A[i - 1][0], A[i][1] - A[i - 1][1]) + hypot(B[i][0] - B[i - 1][0], B[i][1] - B[i - 1][1])) / 2); const R = [[], []]; for (let k = 0; k < m; k++) { const s = D.at(-1) * k / (m - 1); let i = 1; while (i < D.length - 1 && D[i] < s) i++; const t = (s - D[i - 1]) / (D[i] - D[i - 1] || 1); [A, B].forEach((P, q) => R[q].push([P[i - 1][0] + (P[i][0] - P[i - 1][0]) * t, P[i - 1][1] + (P[i][1] - P[i - 1][1]) * t])); } return R; };
const cubic = (a, b, c, d, t) => b + 0.5 * t * (c - a + t * (2 * a - 5 * b + 4 * c - d + t * (3 * (b - c) + d - a)));
// A height between the measured ones: i along the stations, j across (both with fractions).
const sample = (H, i, j) => { const m = H.length - 1, n = H[0].length - 1, a = min(floor(i), m - 1), b = min(floor(j), n - 1), t = i - a, u = j - b, row = k => { const R = H[clamp(k, 0, m)]; return cubic(R[max(b - 1, 0)], R[b], R[b + 1], R[min(b + 2, n)], u); }; return cubic(row(a - 1), row(a), row(a + 1), row(a + 2), t); };

// The skin between two lines A and B ([[u, v], …], evenly stepped as the scan was read): fine: parts of a step; bump(u, y, v, slope): metres that a place stands out; paint(u, y, v, slope, n): its colour; sink(a, b): metres it is drawn down, a and b from 0 to 1 along and across (rims dive under the ground beside them), u and v follow. paired: the places of A and B belong together one by one. crisp: 0 to 1, edges as of broken rock. across: how far from A to B each place of the profile lies, 0 to 1, where the steps are not even.
export function skin(G, H, A, B, { fine = 1, fineAcross = fine, bump = () => 0, paint, sink = () => 0, sty, rough = 0.95, ao = 1, paired = false, crisp = 0, across = null }) {
  const m = H.length - 1, n = H[0].length - 1, M = m * fine, N = max(1, round(n * fineAcross)), [a, b] = paired ? pair(A, B, m + 1) : [even(A, m + 1), even(B, m + 1)], P = [], at = (i, j) => P[clamp(i, 0, M) * (N + 1) + clamp(j, 0, N)];
  for (let i = 0; i <= M; i++) for (let j = 0; j <= N; j++) { const s = i / fine, k = min(floor(s), m - 1), t = s - k, q = across ? clamp(sample(across, s, j / N * n)) : j / N, L = [0, 1].map(d => (a[k][d] + (a[k + 1][d] - a[k][d]) * t) * (1 - q) + (b[k][d] + (b[k + 1][d] - b[k][d]) * t) * q); P.push([L[0], sample(H, s, j / N * n) - sink(i / M, q, L[0], L[1]), L[1]]); }
  let side = 1; // which way is out: one answer for the whole skin, so that faces that lean over keep theirs
  const normal = (i, j) => { const e = at(i + 1, j), w = at(i - 1, j), f = at(i, j + 1), g = at(i, j - 1), p = [e[0] - w[0], e[1] - w[1], e[2] - w[2]], q = [f[0] - g[0], f[1] - g[1], f[2] - g[2]], r = [p[1] * q[2] - p[2] * q[1], p[2] * q[0] - p[0] * q[2], p[0] * q[1] - p[1] * q[0]], l = side * (hypot(...r) || 1); return r.map(x => x / l); };
  { let y = 0; for (let i = 0; i <= M; i += fine) for (let j = 0; j <= N; j += 2) y += normal(i, j)[1]; if (y < 0) side = -1; }
  const N0 = P.map((_, i) => normal(floor(i / (N + 1)), i % (N + 1))); P.forEach((p, i) => { const r = N0[i], d = bump(p[0], p[1], p[2], 1 - r[1]); for (let k = 0; k < 3; k++) p[k] += r[k] * d; });
  const o = G.n, up = (P[N + 1][2] - P[0][2]) * (P[1][0] - P[0][0]) - (P[N + 1][0] - P[0][0]) * (P[1][2] - P[0][2]) > 0;
  const facet = (i, j, r) => { if (!crisp || i >= M || j >= N) return r; const o = at(i, j), e = at(i + 1, j), f = at(i, j + 1), p = [e[0] - o[0], e[1] - o[1], e[2] - o[2]], q = [f[0] - o[0], f[1] - o[1], f[2] - o[2]], n = [p[1] * q[2] - p[2] * q[1], p[2] * q[0] - p[0] * q[2], p[0] * q[1] - p[1] * q[0]], l = (hypot(...n) || 1) * side, s = n.map((x, k) => r[k] * (1 - crisp) + x / l * crisp), h = hypot(...s) || 1; return s.map(x => x / h); };
  P.forEach((p, i) => { const r0 = normal(floor(i / (N + 1)), i % (N + 1)), r = facet(floor(i / (N + 1)), i % (N + 1), r0), [col, l = 1, own = sty] = paint(p[0], p[1], p[2], 1 - r0[1]); G.use(l === 1 ? col : shade(col, l), { sty: own, rough, ao }); G.v(...p, ...r, p[0], p[2]); });
  for (let i = 0; i < M; i++) for (let j = 0; j < N; j++) { const p = o + i * (N + 1) + j, q = p + 1, r = p + N + 1, s = r + 1, flip = (i + j) % 2; for (const [x, y, z] of flip ? [[p, r, q], [q, r, s]] : [[p, r, s], [p, s, q]]) up ? G.t(x, y, z) : G.t(x, z, y); }
  return P;
}
export { clamp, noise };
