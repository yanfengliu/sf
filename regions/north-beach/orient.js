// What makes a front Chinatown's: roofs of glazed half-round tiles on painted rafters, curved gables, pierced parapets, lattice. f is the front they sit on (hand.js): x from its left end, heights in metres above the sea.
import { MAT, col, shade } from './hand.js';

const cross = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]], unit = v => { const l = Math.hypot(...v) || 1; return v.map(q => q / l); }, sub = (a, b) => a.map((v, i) => v - b[i]), mean = l => l[0].map((_, i) => l.reduce((a, p) => a + p[i], 0) / l.length);
const flat = (g, a, b, c, d, toward) => { let n = unit(cross(sub(b, a), sub(d, a))); if (n[0] * toward[0] + n[1] * toward[1] + n[2] * toward[2] < 0) n = n.map(v => -v); g.quad(a, b, c, d, n); };

// A roof of glazed tiles standing out from the wall over x0..x1. edge, ridge: heights of its lower and upper line, out: how far it reaches; each a number or a function of t (0 at the left end, 1 at the right).
// c: tiles, under: rafters and eaves board, every: distance of the rows of tiles, sag: how hollow the slope is, rafter: distance of the rafters, lip: height of the eaves board, n: pieces a curved edge is cut into, top: colour of a ridge roll along the wall
export function eave(f, x0, x1, { edge, ridge, out = 1.2, c = '3E7D68', under = '7C3028', every = 0.24, sag = 0.6, rafter = 0.4, lip = 0.13, n = 24, top = null, ends = true } = {}) {
  const h = f.h, g = h.g, { F, s1 } = f.at(x0, x1), fn = v => typeof v === 'function' ? v : () => v, E = fn(edge), R = fn(ridge), O = fn(out), W = x1 - x0, far = h.lod > 1, C = col(c), U = col(under), curved = [edge, ridge, out].some(v => typeof v === 'function');
  const P = (t, q, up = 0) => { const a = R(t), b = E(t); return F.p(s1 - W * t, h.y(a - (a - b) * (1 - Math.max(0, 1 - q) ** (1 + sag)) + up), O(t) * q + 0.01); }, N = (t, q) => { const e = 0.01, v = unit(cross(sub(P(Math.min(1, t + e), q), P(Math.max(0, t - e), q)), sub(P(t, Math.min(1, q + e)), P(t, Math.max(0, q - e))))); return v[1] < 0 ? v.map(w => -w) : v; };
  const rows = Math.max(2, Math.round(W / every)), nt = curved ? (far ? Math.min(8, n) : h.lod ? Math.min(12, n) : n) : 1, nq = far ? 1 : h.lod ? 2 : 4, sq = (a, na, b, nb, d, nd, e, ne) => { const i = [[a, na], [b, nb], [d, nd], [e, ne]].map(([p, m]) => g.v(p[0], p[1], p[2], m[0], m[1], m[2], p[0], p[2])), k = cross(sub(b, a), sub(e, a)); if (k[0] * na[0] + k[1] * na[1] + k[2] * na[2] >= 0) { g.tri(i[0], i[1], i[2]); g.tri(i[0], i[2], i[3]); } else { g.tri(i[0], i[2], i[1]); g.tri(i[0], i[3], i[2]); } };
  // the bed between the rows; from far away it carries the mean colour of both
  h.pen(MAT.STUCCO, far ? shade(C, 0.9) : shade(C, 0.72), 3); for (let i = 0; i < nt; i++) for (let j = 0; j < nq; j++) { const t0 = i / nt, t1 = (i + 1) / nt, q0 = j / nq, q1 = (j + 1) / nq; sq(P(t0, q0), N(t0, q0), P(t1, q0), N(t1, q0), P(t1, q1), N(t1, q1), P(t0, q1), N(t0, q1)); }
  // rows of half-round tiles with a round end at the edge
  if (!far) { const r = every * 0.27, A = F.t, m = h.lod ? 2 : 3, pen = i => h.pen(MAT.TRIM, shade(C, 0.95 + 0.1 * ((i * 7) % 5) / 4), 3); for (let i = 0; i < rows; i++) {
    const t = (i + 0.5) / rows; pen(i); const L = []; for (let j = 0; j <= nq; j++) { const p = P(t, j / nq * 1.02), v = N(t, Math.min(1, j / nq)); L.push(Array.from({ length: m + 1 }, (_, k) => { const a = Math.PI * k / m, x = Math.cos(a), y = Math.sin(a), d = [A[0] * x + v[0] * y, v[1] * y, A[1] * x + v[2] * y]; return [p.map((w, z) => w + d[z] * r), d]; })); }
    for (let j = 0; j < nq; j++) for (let k = 0; k < m; k++) sq(...L[j][k], ...L[j][k + 1], ...L[j + 1][k + 1], ...L[j + 1][k]);
    if (!h.lod) { const p = P(t, 1.02); h.pen(MAT.TRIM, shade(C, 0.82), 3); g.poly(Array.from({ length: 7 }, (_, k) => { const a = k / 7 * 6.28319; return [p[0] + A[0] * Math.cos(a) * r * 1.12, p[1] + Math.sin(a) * r * 1.12 + r * 0.1, p[2] + A[1] * Math.cos(a) * r * 1.12]; }), F.out); }
  } }
  // eaves board, underside, both ends
  const B = t => P(t, 1, -lip), I = t => { const y = E(t) - lip + 0.28 * (R(t) - E(t)); return F.p(s1 - W * t, h.y(y), 0); }, K = curved ? nt : 1; for (let i = 0; i < K; i++) { const t0 = i / K, t1 = (i + 1) / K; h.pen(MAT.TRIM, U, 3); flat(g, P(t0, 1), P(t1, 1), B(t1), B(t0), F.out); h.pen(MAT.TRIM, shade(U, 0.8), 3); g.ao = 0.7; flat(g, B(t0), B(t1), I(t1), I(t0), [0, -1, 0]); g.ao = 1; }
  if (ends) for (const [t, k] of [[0, 1], [1, -1]]) { const p = [I(t), B(t), ...Array.from({ length: nq + 1 }, (_, j) => P(t, 1 - j / nq))]; h.pen(MAT.TRIM, U, 3); const m = mean(p); for (let i = 0; i < p.length; i++) g.poly([m, p[i], p[(i + 1) % p.length]], [F.t[0] * k, 0, F.t[1] * k]); }
  // rafters
  if (!h.lod) { const m = Math.max(2, Math.round(W / rafter)), w = 0.045 / W; h.pen(MAT.TRIM, U, 3); for (let i = 0; i < m; i++) { const t = (i + 0.5) / m, a = [t - w, t + w], q = (u, z, d) => { const p = I(u), e = B(u); return [p[0] + (e[0] - p[0]) * z, p[1] + (e[1] - p[1]) * z - d, p[2] + (e[2] - p[2]) * z]; }, D = 0.1; flat(g, q(a[0], 0, D), q(a[1], 0, D), q(a[1], 0.93, D), q(a[0], 0.93, D), [0, -1, 0]); flat(g, q(a[0], 0.93, 0), q(a[1], 0.93, 0), q(a[1], 0.93, D), q(a[0], 0.93, D), F.out); for (const [u, k] of [[a[0], 1], [a[1], -1]]) flat(g, q(u, 0, 0), q(u, 0.93, 0), q(u, 0.93, D), q(u, 0, D), [F.t[0] * k, 0, F.t[1] * k]); } }
  if (top) f.box(x0, x1, R(0.5) - 0.06, R(0.5) + 0.1, 0, 0.16, top); return f;
}
// The upper line of a gable shaped like a bell, for Front.wall: from x0 to x1, y0 at both sides, y1 in the middle, seen from the left.
export const bell = (x0, x1, y0, y1, n = 16, k = 1.15) => Array.from({ length: n + 1 }, (_, i) => { const u = Math.abs(i / n * 2 - 1); return [x0 + (x1 - x0) * i / n, y0 + (y1 - y0) * 0.5 * (1 + Math.cos(Math.PI * Math.min(1, u ** k)))]; });
// Small square openings in rows that let the light through a parapet: xs their middles, ys their lower edges.
export function pierced(f, x0, x1, ys, { w = 0.42, t = 0.54, every = 0.68, c = '6E6A60', deep = 0.22 } = {}) {
  const n = Math.max(1, Math.round((x1 - x0) / every)), e = (x1 - x0) / n; if (f.h.lod > 1) { for (const y of ys) f.box(x0, x1, y, y + t, 0, 0.004, f.h.mix(c, w / e), MAT.STUCCO, 'F'); return f; }
  for (const y of ys) for (let i = 0; i < n; i++) { const x = x0 + e * (i + 0.5); if (f.h.lod) f.box(x - w / 2, x + w / 2, y, y + t, 0, 0.004, c, MAT.STUCCO, 'F'); else f.dark(x - w / 2, x + w / 2, y, y + t, { depth: deep, col: c, mat: MAT.STUCCO }); } return f;
}
// Upright bars and a frame in a half-round opening, over a dark ground.
export function fan(f, x, y, w, high, { c = '2F6E58', ink = '1C3A32', bars = 7 } = {}) {
  const N = f.h.lod > 1 ? 6 : 14, arc = k => Array.from({ length: N + 1 }, (_, i) => { const a = Math.PI * i / N; return [x - Math.cos(a) * w / 2 * k, y + Math.sin(a) * high * k]; }); f.paint([[c, arc(1)], [ink, arc(0.9)]], { d: 0.008, big: 2, mat: MAT.TRIM }); if (f.h.lod > 1) return f;
  for (let i = 1; i < bars; i++) { const u = i / bars * 2 - 1, t = high * 0.9 * Math.sqrt(1 - u * u); f.box(x + u * w * 0.45 - 0.035, x + u * w * 0.45 + 0.035, y, y + t, 0.01, 0.035, c, MAT.TRIM, f.h.lod ? 'F' : 'FLR'); } return f;
}
