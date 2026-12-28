// The parts of playgrounds and courts as plain numbers: P positions, N normals, C colour (linear) and roughness, K how a point hangs. No three.js.
import { BAR, BAY, BEAM, HIGH, LOW, MOUND, chute } from './kits.js';
const hex = c => [16, 8, 0].map(s => { const v = (c >> s & 255) / 255; return v <= 0.04045 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4; });
export class Part {
  constructor() { this.P = []; this.N = []; this.C = []; this.K = []; this.I = []; this.c = [0.5, 0.5, 0.5, 0.6]; this.k = [0, 0]; }
  use(c, rough = 0.6, tint = 0) { this.c = [...hex(c), rough]; this.k = [this.k[0], tint]; return this; } // tint: 1, 2 take the colour of the copy instead
  hang(k) { this.k = [k, this.k[1]]; return this; }
  v(p, n, k = this.k[0]) { this.P.push(...p); this.N.push(...n); this.C.push(...this.c); this.K.push(k, this.k[1]); return this.P.length / 3 - 1; }
  quad(a, b, c, d) { const u = [0, 1, 2].map(i => b[i] - a[i]), w = [0, 1, 2].map(i => d[i] - a[i]), n = [u[1] * w[2] - u[2] * w[1], u[2] * w[0] - u[0] * w[2], u[0] * w[1] - u[1] * w[0]], l = Math.hypot(...n) || 1, m = n.map(x => x / l), i = [a, b, c, d].map(p => this.v(p, m)); this.I.push(i[0], i[1], i[2], i[0], i[2], i[3]); return this; }
  box(x0, y0, z0, x1, y1, z1) { const p = (i, j, k) => [i ? x1 : x0, j ? y1 : y0, k ? z1 : z0]; this.quad(p(0, 0, 1), p(1, 0, 1), p(1, 1, 1), p(0, 1, 1)); this.quad(p(1, 0, 0), p(0, 0, 0), p(0, 1, 0), p(1, 1, 0)); this.quad(p(1, 0, 1), p(1, 0, 0), p(1, 1, 0), p(1, 1, 1)); this.quad(p(0, 0, 0), p(0, 0, 1), p(0, 1, 1), p(0, 1, 0)); this.quad(p(0, 1, 1), p(1, 1, 1), p(1, 1, 0), p(0, 1, 0)); return this.quad(p(0, 0, 0), p(1, 0, 0), p(1, 0, 1), p(0, 0, 1)); }
  // A round bar from a to b; ka, kb: how its ends hang. caps: closed ends.
  bar(a, b, r, n = 6, ka = this.k[0], kb = ka, r1 = r, caps = false) {
    const d = [0, 1, 2].map(i => b[i] - a[i]), hang = [d[0], d[1] - (kb - ka) * 2, d[2]], l = Math.hypot(...hang) || 1, t = hang.map(x => x / l), u = Math.abs(t[1]) < 0.9 ? [t[2], 0, -t[0]] : [1, 0, 0], q = u[0] * t[0] + u[1] * t[1] + u[2] * t[2], e = u.map((x, i) => x - q * t[i]), m = Math.hypot(...e), U = e.map(x => x / m), W = [t[1] * U[2] - t[2] * U[1], t[2] * U[0] - t[0] * U[2], t[0] * U[1] - t[1] * U[0]], A = [], B = [];
    for (let i = 0; i < n; i++) { const c = Math.cos(i / n * 6.283185), s = Math.sin(i / n * 6.283185), o = [0, 1, 2].map(j => U[j] * c + W[j] * s); A.push(this.v(a.map((x, j) => x + o[j] * r), o, ka)); B.push(this.v(b.map((x, j) => x + o[j] * r1), o, kb)); } for (let i = 0; i < n; i++) { const j = (i + 1) % n; this.I.push(A[i], A[j], B[j], A[i], B[j], B[i]); }
    if (caps) for (const [p, s, rr, k] of [[a, -1, r, ka], [b, 1, r1, kb]]) { const m0 = this.v(p, t.map(x => x * s), k), R = []; for (let i = 0; i < n; i++) { const c = Math.cos(i / n * 6.283185), q2 = Math.sin(i / n * 6.283185); R.push(this.v(p.map((x, j) => x + (U[j] * c + W[j] * q2) * rr), t.map(x => x * s), k)); } for (let i = 0; i < n; i++) { const j = (i + 1) % n; if (s > 0) this.I.push(m0, R[i], R[j]); else this.I.push(m0, R[j], R[i]); } } return this;
  }
  bow(P, r, n = 6) { for (let i = 0; i + 1 < P.length; i++) this.bar(P[i], P[i + 1], r, n); return this; }
}
// The seat of a swing and its two chains, from the bar down: everything with hang(1) is one rope's length lower.
export function seat() { const s = new Part(); for (const x of [-0.22, 0.22]) { s.use(0x8b8f90, 0.45); s.bar([x, 0, 0], [x, 0.10, 0], 0.0075, 5, 0, 1); s.hang(1); s.bar([x, 0.10, 0], [x * 1.04, 0, 0], 0.012, 5); s.hang(0); } s.hang(1).use(0x1d2226, 0.75); for (const [a, b, y0, y1] of [[-0.24, -0.13, 0.012, -0.018], [-0.13, 0.13, -0.018, -0.018], [0.13, 0.24, -0.018, 0.012]]) { const p = (x, y, z) => [x, y, z], h = 0.028; s.quad(p(a, y0, 0.085), p(b, y1, 0.085), p(b, y1, -0.085), p(a, y0, -0.085)); s.quad(p(a, y0 - h, -0.085), p(b, y1 - h, -0.085), p(b, y1 - h, 0.085), p(a, y0 - h, 0.085)); s.quad(p(a, y0 - h, 0.085), p(b, y1 - h, 0.085), p(b, y1, 0.085), p(a, y0, 0.085)); s.quad(p(b, y1 - h, -0.085), p(a, y0 - h, -0.085), p(a, y0, -0.085), p(b, y1, -0.085)); } return s; }
// A ball of radius 1. sort: what is painted on it (index.js): 3 a basketball, 4 a soccer ball.
const ball = (c, rough, sort, m, n) => () => { const s = new Part(); s.use(c, rough, sort); const V = []; for (let j = 0; j <= n; j++) { const b = j / n * Math.PI, r = []; for (let i = 0; i <= m; i++) { const a = i / m * Math.PI * 2, p = [Math.sin(b) * Math.cos(a), Math.cos(b), Math.sin(b) * Math.sin(a)]; r.push(s.v(p, p)); } V.push(r); } for (let j = 0; j < n; j++) for (let i = 0; i < m; i++) { const a = V[j][i], b = V[j][i + 1], c2 = V[j + 1][i + 1], d = V[j + 1][i]; s.I.push(a, b, c2, a, c2, d); } return s; };
// A basket on its post, seen from the middle of the ring on the ground; z: towards the court. The board stands 0.38 m behind the middle of the ring, the post 1.6 m behind the board.
const hoop = near => () => {
  const s = new Part(), g = 0x55595c, n = near ? 12 : 6; s.use(g, 0.5); s.bar([0, -0.3, -1.9], [0, 3.15, -1.9], 0.07, n); s.bow([[0, 3.15, -1.9], [0, 3.32, -1.78], [0, 3.38, -1.5], [0, 3.38, -0.46]], 0.055, near ? 8 : 5); s.bar([0, 2.55, -1.9], [0, 3.10, -0.46], 0.032, near ? 6 : 4); s.use(0xe9e9e4, 0.45); s.box(-0.915, 2.90, -0.43, 0.915, 3.97, -0.385); s.use(0xc4481f, 0.5); const z = -0.382, bar = (x0, y0, x1, y1) => s.box(x0, y0, z - 0.002, x1, y1, z + 0.003);
  bar(-0.295, 3.05, 0.295, 3.10); bar(-0.295, 3.46, 0.295, 3.51); bar(-0.295, 3.10, -0.245, 3.46); bar(0.245, 3.10, 0.295, 3.46); if (near) { bar(-0.915, 2.90, 0.915, 2.94); bar(-0.915, 3.93, 0.915, 3.97); bar(-0.915, 2.94, -0.875, 3.93); bar(0.875, 2.94, 0.915, 3.93); } s.use(0xc8481c, 0.4); const m = near ? 24 : 10, R = 0.2286 + 0.008, ring = Array.from({ length: m + 1 }, (_, i) => [Math.sin(i / m * 6.2832) * R, 3.05, Math.cos(i / m * 6.2832) * R]); s.bow(ring, 0.0085, near ? 6 : 4); s.box(-0.07, 2.99, -0.385, 0.07, 3.055, -0.23);
  s.use(0xe8e8e4, 0.8, 6); const N = near ? 24 : 10, L = [[0.228, 3.045], [0.185, 2.93], [0.150, 2.80], [0.142, 2.70], [0.150, 2.62]], V = L.map(([r, y]) => Array.from({ length: N + 1 }, (_, i) => { const a = i / N * 6.2832; return s.v([Math.sin(a) * r, y, Math.cos(a) * r], [Math.sin(a), 0, Math.cos(a)]); })); for (let j = 0; j + 1 < V.length; j++) for (let i = 0; i < N; i++) s.I.push(V[j][i], V[j + 1][i], V[j + 1][i + 1], V[j][i], V[j + 1][i + 1], V[j][i + 1]); return s;
};
// A goal, W wide and H high; z: towards the pitch, its line at 0.
const goal = (W, H, near) => () => { const s = new Part(), w = W / 2 + 0.06, n = near ? 12 : 6, D = H * 0.8, t = 0.55; s.use(0xf2f2ee, 0.4); s.bar([-w, -0.2, 0], [-w, H + 0.06, 0], 0.06, n); s.bar([w, -0.2, 0], [w, H + 0.06, 0], 0.06, n); s.bar([-w - 0.06, H + 0.06, 0], [w + 0.06, H + 0.06, 0], 0.06, n); s.use(0x8d9194, 0.5); for (const x of [-w, w]) { s.bow([[x, H + 0.06, 0], [x, H + 0.02, -t], [x, 0.04, -D], [x, 0.04, 0]], 0.022, near ? 6 : 4); } s.bar([-w, 0.04, -D], [w, 0.04, -D], 0.022, near ? 6 : 4); s.use(0xf0f0ee, 0.85, 5); s.quad([-w, H, 0], [w, H, 0], [w, H, -t], [-w, H, -t]); s.quad([-w, H, -t], [w, H, -t], [w, 0.03, -D], [-w, 0.03, -D]); for (const x of [-w, w]) { const a = s.quad([x, 0.03, 0], [x, H, 0], [x, H, -t], [x, 0.03, -D]); void a; } return s; };
// ---- the equipment of playgrounds (kits.js). Tint 1: posts and rails, tint 2: roofs, slides, rubber.
const frame = (n, near) => () => { const s = new Part(), k = near ? 10 : 5, L = n * BAY / 2, y = BEAM + 0.05; s.use(0x808080, 0.42, 1); s.bar([-L - 0.1, y, 0], [L + 0.1, y, 0], 0.052, k, 0, 0, 0.052, true); for (let i = 0; i <= n; i++) { const x = -L + i * BAY; for (const e of [-1, 1]) s.bar([x, -0.3, e * 1.22], [x, y, 0], 0.042, k); if (near) s.bar([x, 0.95, -0.67], [x, 0.95, 0.67], 0.028, 7); } return s; };
// A deck of height h at x with its four posts and its roof, closed on the sides named in shut (-1 left, 1 right).
function deck(s, x, h, near, shut) {
  const n = near ? 10 : 4, w = 0.62, e = h + 1.72, a = 0.84; s.use(0x808080, 0.45, 1); for (const i of [-1, 1]) for (const j of [-1, 1]) s.bar([x + i * w, -0.3, j * w], [x + i * w, e, j * w], 0.055, n); s.use(0x3f3833, 0.85); s.box(x - 0.67, h - 0.07, -0.67, x + 0.67, h, 0.67); s.use(0x808080, 0.5, 2); const top = [x, h + 2.42, 0], c = [[-a, a], [a, a], [a, -a], [-a, -a]].map(([i, j]) => [x + i, e - 0.05, j]);
  for (let i = 0; i < 4; i++) { const p = c[i], q = c[(i + 1) % 4], u = [q[0] - p[0], 0, q[2] - p[2]], v = [top[0] - p[0], top[1] - p[1], top[2] - p[2]], m = [u[1] * v[2] - u[2] * v[1], u[2] * v[0] - u[0] * v[2], u[0] * v[1] - u[1] * v[0]], l = Math.hypot(...m), N = m.map(t => t / l), I = [p, q, top].map(t => s.v(t, N)); s.I.push(...I); } if (near) for (let i = 0; i < 4; i++) s.bar(c[i], c[(i + 1) % 4], 0.03, 6);
  for (const i of shut) { const X = x + i * w; s.use(0x808080, 0.5, 2); s.box(X - 0.016, h + 0.12, -0.55, X + 0.016, h + 0.74, 0.55); } s.use(0x808080, 0.45, 1); for (const i of [-1, 1]) if (!shut.includes(i)) for (const j of [-1, 1]) s.bar([x + i * w, h + 0.78, j * w], [x + i * w, h + 0.78, j * 0.44], 0.02, near ? 6 : 3);
}
function steps(s, x, h, near) { const n = Math.round(h / 0.21), z0 = -0.66, z1 = z0 - h * 0.76; s.use(0x808080, 0.45, 1); for (const e of [-0.45, 0.45]) { s.bar([x + e, -0.2, z1 - 0.12], [x + e, h - 0.03, z0], 0.034, near ? 7 : 4); if (near) s.bow([[x + e, -0.2, z1 - 0.1], [x + e, 0.62, z1 - 0.06], [x + e, h + 0.72, z0 + 0.02]], 0.02, 6); } s.use(0x3f3833, 0.85); for (let i = 1; i < n; i++) { const u = i / n, z = z1 + (z0 - z1) * u; s.box(x - 0.43, h * u - 0.035, z - 0.12, x + 0.43, h * u, z + 0.12); } }
function slide(s, x, h, near) {
  const P = chute(x, h), w = 0.235, r = 0.17; s.use(0x808080, 0.28, 2); for (let i = 0; i + 1 < P.length; i++) { const [, y0, a] = P[i], [, y1, b] = P[i + 1], q = (e, y, z) => [x + e, y, z]; s.quad(q(-w, y0, a), q(-w, y1, b), q(w, y1, b), q(w, y0, a)); for (const e of [-1, 1]) { s.quad(q(e * w, y0, a), q(e * w, y1, b), q(e * (w + 0.05), y1 + r, b), q(e * (w + 0.05), y0 + r, a)); if (near) s.bar(q(e * (w + 0.05), y0 + r, a), q(e * (w + 0.05), y1 + r, b), 0.022, 6); } } if (near) s.bow([[x - 0.29, h, 0.7], [x - 0.29, h + 0.78, 0.7], [x + 0.29, h + 0.78, 0.7], [x + 0.29, h, 0.7]], 0.02, 6); s.use(0x808080, 0.45, 1); for (const i of [3, 5]) { const [, y, z] = P[i]; s.bar([x, -0.3, z - 0.08], [x, y - 0.01, z - 0.08], 0.035, near ? 7 : 4); }
}
const tower = near => () => { const s = new Part(); deck(s, 0, LOW, near, [-1, 1]); steps(s, 0, LOW, near); slide(s, 0, LOW, near); return s; };
const castle = near => () => {
  const s = new Part(), A = -1.9, B = 1.9; deck(s, A, HIGH, near, [-1]); deck(s, B, LOW, near, [1]); steps(s, A, HIGH, near); steps(s, B, LOW, near); slide(s, A, HIGH, near); slide(s, B, LOW, near); const x0 = A + 0.66, x1 = B - 0.66, y = x => HIGH + (LOW - HIGH) * (x - x0) / (x1 - x0) - 0.10 * Math.sin((x - x0) / (x1 - x0) * Math.PI), n = near ? 11 : 1; s.use(0x3f3833, 0.85); for (let i = 0; i < n; i++) { const a = x0 + (x1 - x0) * (i + 0.06) / n, b = x0 + (x1 - x0) * (i + 0.94) / n; s.quad([a, y(a), 0.42], [b, y(b), 0.42], [b, y(b), -0.42], [a, y(a), -0.42]); if (near) s.quad([a, y(a) - 0.04, 0.42], [b, y(b) - 0.04, 0.42], [b, y(b), 0.42], [a, y(a), 0.42]); }
  s.use(0x808080, 0.45, 1); for (const e of [-0.45, 0.45]) { const m = near ? 6 : 2, l = h => Array.from({ length: m + 1 }, (_, i) => { const x = x0 + (x1 - x0) * i / m; return [x, y(x) + h, e]; }); s.bow(l(0.74), 0.022, near ? 6 : 3); if (near) { s.bow(l(0.02), 0.018, 5); for (let i = 1; i < 12; i++) { const x = x0 + (x1 - x0) * i / 12; s.bar([x, y(x), e], [x, y(x) + 0.74, e], 0.008, 4); } } } return s;
};
const mound = near => () => { const s = new Part(), m = near ? 24 : 10, n = near ? 7 : 3; s.use(0x808080, 0.92, 2); const R = Array.from({ length: n + 2 }, (_, j) => Array.from({ length: m + 1 }, (_, i) => { const q = Math.min(1, j / n), a = i / m * 6.283185, l = Math.hypot(1, 2 * MOUND * q); return s.v([Math.sin(a) * q, j > n ? -0.25 : MOUND * (1 - q * q), Math.cos(a) * q], [Math.sin(a) * 2 * MOUND * q / l, 1 / l, Math.cos(a) * 2 * MOUND * q / l]); })); for (let j = 0; j + 1 < R.length; j++) for (let i = 0; i < m; i++) s.I.push(R[j][i], R[j + 1][i], R[j + 1][i + 1], R[j][i], R[j + 1][i + 1], R[j][i + 1]); return s; };
const sandbox = () => { const s = new Part(), a = 1.6, b = 1.44; s.use(0x8a6a48, 0.85); s.box(-a, -0.25, -a, a, 0.2, -b); s.box(-a, -0.25, b, a, 0.2, a); s.box(-a, -0.25, -b, -b, 0.2, b); s.box(b, -0.25, -b, a, 0.2, b); s.use(0xc9b184, 0.96); s.quad([-b, 0.06, b], [b, 0.06, b], [b, 0.06, -b], [-b, 0.06, -b]); return s; };
// ---- places made for one thing (kits.js, fittings)
const bars = near => () => { const s = new Part(), n = near ? 10 : 5; s.use(0x2f5d7c, 0.45, 0); for (const x of [-1.6, 0, 1.6]) s.bar([x, -0.3, 0], [x, 2.5, 0], 0.045, n); s.use(0x9a9fa3, 0.35); for (const x of [-0.8, 0.8]) s.bar([x - 0.8, BAR.high, 0], [x + 0.8, BAR.high, 0], 0.016, near ? 7 : 4); return s; };
const lowbar = near => () => { const s = new Part(), n = near ? 9 : 4; s.use(0x2f5d7c, 0.45, 0); for (const x of [-1.15, 1.15]) s.bar([x, -0.3, 0], [x, BAR.low + 0.05, 0], 0.04, n); s.use(0x9a9fa3, 0.35); s.bar([-1.15, BAR.low, 0], [1.15, BAR.low, 0], 0.016, near ? 7 : 4); return s; };
const volleynet = near => () => { const s = new Part(), n = near ? 9 : 5, X = 5.1; s.use(0x33383c, 0.5); for (const x of [-X, X]) s.bar([x, -0.3, 0], [x, 2.5, 0], 0.045, n); s.use(0xf0f0ec, 0.8); for (const [y0, y1] of [[2.36, 2.43], [1.43, 1.48]]) s.box(-4.75, y0, -0.004, 4.75, y1, 0.004); s.bar([-X, 2.42, 0], [X, 2.42, 0], 0.006, 4); s.use(0x23262a, 0.85, 5); s.quad([-4.75, 1.46, 0], [4.75, 1.46, 0], [4.75, 2.38, 0], [-4.75, 2.38, 0]); return s; };
const ledge = () => { const s = new Part(); s.use(0xb9b4aa, 0.82); s.box(-1.9, -0.2, -0.32, 1.9, 0.38, 0.32); s.use(0x6f7478, 0.35); for (const z of [-0.33, 0.30]) s.box(-1.9, 0.35, z, 1.9, 0.392, z + 0.03); return s; };
const rail = near => () => { const s = new Part(), n = near ? 8 : 4; s.use(0x8d9296, 0.35); s.bar([-1.7, 0.42, 0], [1.7, 0.42, 0], 0.03, n, 0, 0, 0.03, true); for (const x of [-1.2, 1.2]) { s.bar([x, 0, 0], [x, 0.42, 0], 0.025, n); s.box(x - 0.13, 0, -0.13, x + 0.13, 0.012, 0.13); } return s; };
const slab = (c, a, b, h) => () => { const s = new Part(); s.use(c, 0.7); s.box(-a, -0.02, -b, a, h, b); return s; };
const backstop = near => () => { const s = new Part(), n = near ? 8 : 4, P = [[-6.2, 3.4], [-3.4, 0.4], [3.4, 0.4], [6.2, 3.4]]; s.use(0x5b6064, 0.5); P.forEach(([x, z], i) => { s.bar([x, -0.3, z], [x, 4.2, z], 0.045, n); if (i) { const [a, b] = P[i - 1]; for (const y of near ? [0.08, 2.1, 4.2] : [4.2]) s.bar([a, y, b], [x, y, z], 0.025, near ? 6 : 3); } }); s.bar([0, -0.3, 0.4], [0, 4.2, 0.4], 0.04, n); s.use(0x8b9094, 0.55, 5); for (let i = 1; i < P.length; i++) { const [a, b] = P[i - 1], [x, z] = P[i]; s.quad([a, 0.05, b], [x, 0.05, z], [x, 4.2, z], [a, 4.2, b]); } return s; }; // z: towards the field
// Names as in index.js; the balls in the order of BALL (courts.js). '-far': what is drawn from farther away.
// The open side faces +z. Bend a continuous tube so the sky cannot
// show through the outside of the elbow, even in the distant mesh.
const upright = (reach, near) => () => {
  const s = new Part(), n = near ? 14 : 6, m = near ? 10 : 4;
  const top = 3.048, y = top - 0.064, R = Math.min(1.14, reach - 0.13);
  const mast = -reach, yellow = 0xf5c425;
  const tube = (a, b, r, end = r) => s.bar(a, b, r, n, 0, 0, end, true);
  s.use(0x213b5b, 0.85);
  tube([0, -0.12, mast], [0, 1.73, mast], 0.19);
  if (near) {
    s.use(0x162744, 0.67);
    for (const h of [0.17, 0.85, 1.52]) tube([0, h, mast], [0, h + 0.047, mast], 0.196);
  }
  s.use(yellow, 0.38);
  let last;
  const ring = (h, z, a, r = 0.087) => {
    const next = [];
    for (let i = 0; i < n; i++) {
      const t = 2 * Math.PI * i / n, f = Math.sin(t);
      const normal = [Math.cos(t), f * Math.sin(a), -f * Math.cos(a)];
      next.push(s.v([r * normal[0], h + r * normal[1], z + r * normal[2]], normal));
    }
    if (last) for (let i = 0; i < n; i++) {
      const j = (i + 1) % n;
      s.I.push(last[i], last[j], next[j], last[i], next[j], next[i]);
    }
    last = next;
  };
  ring(1.68, mast, 0);
  for (let j = 0; j <= m; j++) {
    const a = Math.PI * j / (2 * m);
    ring(y - R + R * Math.sin(a), mast + R * (1 - Math.cos(a)), a);
  }
  ring(y, 0, Math.PI / 2, 0.048);
  tube([-3.66, y, 0], [3.66, y, 0], 0.064);
  for (const x of [-3.606, 3.606]) tube([x, y, 0], [x, top + 6.096, 0], 0.05, 0.037);
  return s;
};
export const PARTS = [['seat', seat], ['tennis', ball(0xd8ee3a, 0.9, 0, 10, 6)], ['basket', ball(0xb9561f, 0.7, 3, 20, 12)], ['soccer', ball(0xf0f0ec, 0.45, 4, 20, 12)], ['paddle', ball(0xe6e23c, 0.5, 0, 10, 6)], ['softball', ball(0xdfe23a, 0.7, 0, 12, 8)], ['volley', ball(0xf1eedd, 0.6, 7, 20, 12)], ['bowl', ball(0x1d1c1c, 0.35, 0, 16, 10)], ['bocce', ball(0x9a2f2a, 0.4, 0, 14, 9)], ['hoop', hoop(true)], ['hoop-far', hoop(false)], ['goal', goal(7.32, 2.44, true)], ['goal-far', goal(7.32, 2.44, false)], ['smallgoal', goal(4.88, 1.98, true)], ['smallgoal-far', goal(4.88, 1.98, false)], ...[1, 2, 3].flatMap(n => [['swings' + n, frame(n, true)], [`swings${n}-far`, frame(n, false)]]), ['tower', tower(true)], ['tower-far', tower(false)], ['castle', castle(true)], ['castle-far', castle(false)], ['mound', mound(true)], ['mound-far', mound(false)], ['sandbox', sandbox], ['bars', bars(true)], ['bars-far', bars(false)], ['lowbar', lowbar(true)], ['lowbar-far', lowbar(false)], ['volleynet', volleynet(true)], ['volleynet-far', volleynet(false)], ['ledge', ledge], ['rail', rail(true)], ['rail-far', rail(false)], ['base', slab(0xf0eee6, 0.19, 0.19, 0.07)], ['plate', slab(0xf0eee6, 0.215, 0.215, 0.012)], ['rubber', slab(0xf0eee6, 0.076, 0.305, 0.02)], ['backstop', backstop(true)], ['backstop-far', backstop(false)],
  ['upright', upright(1.85, true)], ['upright-far', upright(1.85, false)],
  ['compact', upright(0.7, true)], ['compact-far', upright(0.7, false)],
];
