// Bodies of moulded plastic: a skin drawn round volumes that flow into each other. A volume is a function of x, y, z that gives about the distance to its surface, negative inside.
import { face, sheet } from './tools.js';
const { PI, abs, ceil, cos, hypot, max, min, sign, sin } = Math;

// Closed rings of points joined to a skin. The side that looks outwards is found by itself.
export function loft(b, R, { caps = [false, false] } = {}) {
  const n = R[0].length, P = R[0][0], q = R[0].reduce((s, p) => s.map((v, i) => v + p[i] / n), [0, 0, 0]), a = R[0][1].map((v, i) => v - R[0][n - 1][i]), e = R[1][0].map((v, i) => v - P[i]), N = [a[1] * e[2] - a[2] * e[1], a[2] * e[0] - a[0] * e[2], a[0] * e[1] - a[1] * e[0]], out = N.reduce((s, v, i) => s + v * (P[i] - q[i]), 0);
  sheet(b, n, R.length, (i, j) => R[j][i], { wrapU: true, flip: out < 0 }); for (const [k, r, s] of [[0, R[0], R[1]], [1, R.at(-1), R.at(-2)]]) if (caps[k]) { let u = [0, 0, 0]; for (let i = 0; i < n; i++) { const p = r[i], w = r[(i + 1) % n]; u[0] += (p[1] - w[1]) * (p[2] + w[2]); u[1] += (p[2] - w[2]) * (p[0] + w[0]); u[2] += (p[0] - w[0]) * (p[1] + w[1]); } const l = hypot(...u), m = v => r.reduce((t, p) => t + p[v], 0) / n - s.reduce((t, p) => t + p[v], 0) / n, g = (u[0] * m(0) + u[1] * m(1) + u[2] * m(2) < 0 ? -1 : 1) / l, id = r.map(p => b.v(...p, u[0] * g, u[1] * g, u[2] * g)); for (let i = 1; i < n - 1; i++) face(b, id[0], id[i], id[i + 1]); }
}
export const pw = (v, e) => sign(v) * abs(v) ** (2 / e);
// Something that runs from side to side: [x, y, z, half height, half depth], n points round it, e: 2 round, more: squarer
export const beam = (b, L, n, e = 2.2, caps = [true, true]) => loft(b, L.map(([x, y, z, h, w]) => Array.from({ length: n }, (_, i) => { const a = i / n * 2 * PI; return [x, y + pw(sin(a), e) * h, z + pw(cos(a), e) * w]; })), { caps });
export const both = f => { for (const g of [-1, 1]) f(g); };

// Two volumes joined with a fillet of the width k; the part both share, its edge rounded by k.
export const melt = (a, b, k) => { const h = max(k - abs(a - b), 0) / k; return min(a, b) - h * h * k / 4; };
export const trim = (a, b, k) => { const h = max(k - abs(a - b), 0) / k; return max(a, b) + h * h * k / 4; };
// Distance to a superellipse with the half axes w and h round the origin (e: 2 round, more: squarer).
export const oval = (x, y, w, h, e = 2) => { const p = abs(x) / w, q = abs(y) / h, g = (p ** e + q ** e) ** (1 / e); if (g < 0.05) return -min(w, h); const k = g ** (1 - e); return (g - 1) / hypot(k * p ** (e - 1) / w, k * q ** (e - 1) / h); };
// Corner between two or three limits (each a distance, positive outside), rounded with the radius r.
export const corner = (r, a, b, c = -1) => { const p = a + r, q = b + r, s = c + r; return min(max(p, q, s), 0) + hypot(max(p, 0), max(q, 0), max(s, 0)) - r; };

const slope = (f, x, y, z, e = 4e-4) => { const a = f(x + e, y, z) - f(x - e, y, z), b = f(x, y + e, z) - f(x, y - e, z), c = f(x, y, z + e) - f(x, y, z - e), l = hypot(a, b, c) || 1; return [a / l, b / l, c / l, l / 2 / e]; };
// The point of the surface next to p, with the direction it looks to.
export function seat(f, [x, y, z], n = 3) { let g; for (let i = 0; i < n; i++) { g = slope(f, x, y, z); const d = max(-0.006, min(0.006, f(x, y, z) / g[3])); x -= g[0] * d; y -= g[1] * d; z -= g[2] * d; } g = slope(f, x, y, z); return [x, y, z, g[0], g[1], g[2]]; }
// Where a ray from o along the unit vector d first meets the surface.
export function strike(f, o, d, far = 0.25) { let t = 0; for (let i = 0; i < 90 && t < far; i++) { const v = f(o[0] + d[0] * t, o[1] + d[1] * t, o[2] + d[2] * t); if (v < 2e-5) break; t += max(v * 0.7, 1e-5); } return seat(f, o.map((v, i) => v + d[i] * t), 1); }

// The skin inside |x| < X, y0…y1, z0…z1 on a grid of the cell size h. f must be the same on the left and on the right. Where the box cuts the body the skin stays open.
export function moulded(b, f, X, [y0, y1], [z0, z1], h) {
  const n = ceil(X / h), nx = 2 * n + 1, ny = ceil((y1 - y0) / h) + 1, nz = ceil((z1 - z0) / h) + 1, D = [1, nx, nx * ny], V = new Float32Array(nx * ny * nz), id = new Int32Array(nx * ny * nz).fill(-1), at = (i, j, k) => (k * ny + j) * nx + i;
  for (let k = 0; k < nz; k++) for (let j = 0; j < ny; j++) for (let i = 0; i <= n; i++) V[at(n + i, j, k)] = V[at(n - i, j, k)] = f(i * h, y0 + j * h, z0 + k * h);
  for (let k = 0; k < nz - 1; k++) for (let j = 0; j < ny - 1; j++) for (let i = 0; i < nx - 1; i++) {
    const o = at(i, j, k); let s = 0, x = 0, y = 0, z = 0, c = 0; for (let q = 0; q < 8; q++) if (V[o + (q & 1) + (q >> 1 & 1) * nx + (q >> 2) * D[2]] < 0) s++; if (!s || s === 8) continue;
    for (let q = 0; q < 8; q++) for (let a = 0; a < 3; a++) { if (q >> a & 1) continue; const p = o + (q & 1) + (q >> 1 & 1) * nx + (q >> 2) * D[2], v = V[p], w = V[p + D[a]]; if (v < 0 === w < 0) continue; const t = v / (v - w); x += (q & 1) + (a === 0 ? t : 0); y += (q >> 1 & 1) + (a === 1 ? t : 0); z += (q >> 2) + (a === 2 ? t : 0); c++; }
    id[o] = b.v(...seat(f, [(i - n + x / c) * h, y0 + (j + y / c) * h, z0 + (k + z / c) * h]));
  }
  const far = (p, q) => hypot(b.P[p * 3] - b.P[q * 3], b.P[p * 3 + 1] - b.P[q * 3 + 1], b.P[p * 3 + 2] - b.P[q * 3 + 2]);
  for (let k = 0; k < nz; k++) for (let j = 0; j < ny; j++) for (let i = 0; i < nx; i++) { const o = at(i, j, k), I = [i, j, k], M = [nx, ny, nz]; for (let a = 0; a < 3; a++) { const u = (a + 1) % 3, w = (a + 2) % 3; if (I[a] === M[a] - 1 || !I[u] || !I[w] || I[u] === M[u] - 1 || I[w] === M[w] - 1 || V[o] < 0 === V[o + D[a]] < 0) continue; const p = id[o - D[u] - D[w]], q = id[o - D[w]], r = id[o], t = id[o - D[u]]; if (far(p, r) < far(q, t)) { face(b, p, q, r); face(b, p, r, t); } else { face(b, p, q, t); face(b, q, r, t); } } }
}
// Cuts an opening with the convex outline L [x, y] into everything built since the index i0 that reaches further to the front than `back`.
export function pierce(b, i0, L, back) {
  const T = b.I.slice(i0, b.ni), n = L.length, sg = Math.sign(L.reduce((s, p, i) => { const q = L[(i + 1) % n]; return s + p[0] * q[1] - q[0] * p[1]; }, 0)), get = k => [b.P[k * 3], b.P[k * 3 + 1], b.P[k * 3 + 2], b.N[k * 3], b.N[k * 3 + 1], b.N[k * 3 + 2]]; b.ni = i0;
  for (let i = 0; i < T.length; i += 3) {
    const t = [T[i], T[i + 1], T[i + 2]], out = []; let rest = t.map(get); if (min(...rest.map(v => v[2])) > back) rest = [];
    for (let k = 0; k < n && rest.length; k++) { const p = L[k], q = L[(k + 1) % n], far = v => sg * ((q[0] - p[0]) * (v[1] - p[1]) - (q[1] - p[1]) * (v[0] - p[0])), I = [], O = []; rest.forEach((v, j) => { const w = rest[(j + 1) % rest.length], a = far(v), e = far(w); (a >= 0 ? I : O).push(v); if (a * e < 0) { const m = v.map((g, r) => g + (w[r] - g) * a / (a - e)); I.push(m); O.push(m); } }); if (O.length > 2) out.push(O); rest = I.length > 2 ? I : []; }
    if (!rest.length) { b.t(...t); continue; } b.use(b.M[t[0]], b.S[t[0]]); for (const O of out) { const id = O.map(v => b.v(...v)); for (let j = 1; j < id.length - 1; j++) face(b, id[0], id[j], id[j + 1]); }
  }
}
