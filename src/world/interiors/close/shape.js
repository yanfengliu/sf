// Builds what a camera looks at from a hand's breadth: finer than pen.js, with normals in 16 bits and places in metres of a frame of its own, so that nothing steps or trembles at a twentieth of a millimetre per pixel. No three.js: runs in a worker and in Node.
// A corner is a place, a normal with the share of the room it sees (ao), two numbers for patterns (metres along the surface) and four bytes: what it is made of and three free ones.
export const SHAPE = { position: [Float32Array, 3, false], aN: [Int16Array, 4, true], aUv: [Float32Array, 2, false], aK: [Uint8Array, 4, false] };
const { sin, cos, hypot, PI, max, min, round, floor } = Math, TAU = 2 * PI, grow = (a, n) => { const b = new a.constructor(max(n, a.length * 2)); b.set(a); return b; };
export const cross = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]], unit = v => { const l = hypot(...v) || 1; return v.map(x => x / l); }, sub = (a, b) => a.map((x, i) => x - b[i]), add = (a, b, k = 1) => a.map((x, i) => x + b[i] * k);
// A smooth line through points (any number of coordinates), m steps between two of them. -> f(t), t from 0 to 1
export const through = P => t => { const u = min(P.length - 1.000001, max(0, t * (P.length - 1))), i = floor(u), f = u - i, g = k => P[max(0, min(P.length - 1, i + k))], a = g(-1), b = g(0), c = g(1), d = g(2); return b.map((v, k) => v + 0.5 * f * (c[k] - a[k] + f * (2 * a[k] - 5 * v + 4 * c[k] - d[k] + f * (3 * (v - c[k]) + d[k] - a[k])))); };
export const curve = (P, m = 6) => { const f = through(P), n = (P.length - 1) * m; return Array.from({ length: n + 1 }, (_, i) => f(i / n)); };

export class Shape {
  // fine: 1 for the closest look, less for a coarser version of the same thing
  constructor(fine = 1) { this.fine = fine; this.n = this.m = 0; this.P = new Float32Array(3 << 12); this.N = new Int16Array(4 << 12); this.U = new Float32Array(2 << 12); this.K = new Uint8Array(4 << 12); this.I = new Uint32Array(6 << 12); this.k = [0, 0, 0, 0]; this.to = null; }
  as(kind, a = 0, b = 0, c = 0) { this.k = [kind, a, b, c]; return this; }
  // Everything built inside f stands in a frame: origin, and the three axes (unit vectors, or longer to stretch).
  at(o, f, x = [1, 0, 0], y = [0, 1, 0], z = [0, 0, 1]) { const was = this.to, put = p => [0, 1, 2].map(i => o[i] + x[i] * p[0] + y[i] * p[1] + z[i] * p[2]), way = n => [0, 1, 2].map(i => x[i] * n[0] + y[i] * n[1] + z[i] * n[2]); this.to = was ? { put: p => was.put(put(p)), way: n => was.way(way(n)) } : { put, way }; f(this); this.to = was; return this; }
  seg(n, least = 6) { return max(least, round(n * this.fine)); }
  v(p, n, u = 0, w = 0, ao = 1) {
    const i = this.n++, a = i * 3, b = i * 4; if (a + 3 > this.P.length) { this.P = grow(this.P, a + 3); this.N = grow(this.N, b + 4); this.U = grow(this.U, i * 2 + 2); this.K = grow(this.K, b + 4); } if (this.to) { p = this.to.put(p); n = this.to.way(n); }
    const l = 32767 / (hypot(n[0], n[1], n[2]) || 1); this.P[a] = p[0]; this.P[a + 1] = p[1]; this.P[a + 2] = p[2]; this.N[b] = round(n[0] * l); this.N[b + 1] = round(n[1] * l); this.N[b + 2] = round(n[2] * l); this.N[b + 3] = round(max(0, min(1, ao)) * 32767); this.U[i * 2] = u; this.U[i * 2 + 1] = w; this.K.set(this.k, b); return i;
  }
  // A triangle turns itself to fit its normals.
  tri(a, b, c) { const P = this.P, N = this.N, i = a * 3, j = b * 3, k = c * 3, e = [P[j] - P[i], P[j + 1] - P[i + 1], P[j + 2] - P[i + 2]], f = [P[k] - P[i], P[k + 1] - P[i + 1], P[k + 2] - P[i + 2]], x = cross(e, f); if (x[0] * x[0] + x[1] * x[1] + x[2] * x[2] < 1e-22) return; if (this.m + 3 > this.I.length) this.I = grow(this.I, this.m + 3); let s = 0; for (const v of [a, b, c]) s += x[0] * N[v * 4] + x[1] * N[v * 4 + 1] + x[2] * N[v * 4 + 2]; this.I[this.m++] = a; this.I[this.m++] = s >= 0 ? b : c; this.I[this.m++] = s >= 0 ? c : b; }
  // A surface: f(s, t) -> [x, y, z, u, w, ao], s and t from 0 to 1. The normal comes from the surface itself; out: 1 or -1, which side one sees. nu, nv: numbers of steps, or lists of places 0..1
  grid(nu, nv, f, { out = 1, e = 1e-4, normal = null } = {}) {
    const S = Array.isArray(nu) ? nu : Array.from({ length: nu + 1 }, (_, i) => i / nu), T = Array.isArray(nv) ? nv : Array.from({ length: nv + 1 }, (_, i) => i / nv), B = this.n, w = S.length;
    for (const t of T) for (const s of S) { const p = f(s, t); let n; if (normal) n = normal(s, t); else { const a = f(s - e, t), b = f(s + e, t), c = f(s, t - e), d = f(s, t + e); n = cross(sub(b.slice(0, 3), a.slice(0, 3)), sub(d.slice(0, 3), c.slice(0, 3))); const l = hypot(...n); n = l > 1e-18 ? n.map(v => v / l * out) : [0, out, 0]; } this.v(p, n, p[3] ?? 0, p[4] ?? 0, p[5] ?? 1); }
    for (let j = 0; j + 1 < T.length; j++) for (let i = 0; i + 1 < w; i++) { const q = B + j * w + i; this.tri(q, q + 1, q + w + 1); this.tri(q, q + w + 1, q + w); } return this;
  }
  // Something turned: profile [[radius, y, ao], ...] from one end to the other, smooth all along. The side one sees lies to the right of its way. bend(a, y): what is added to the radius at angle a
  lathe(prof, { n = 96, m = 5, bend = null, from = 0, to = TAU, x = 0, z = 0 } = {}) {
    const g = through(prof.map(p => [p[0], p[1], p[2] ?? 1])), steps = this.seg((prof.length - 1) * m, prof.length - 1), len = [0]; for (let i = 1; i <= steps; i++) { const a = g((i - 1) / steps), b = g(i / steps); len.push(len[i - 1] + hypot(a[0] - b[0], a[1] - b[1])); } const R = max(...prof.map(p => p[0]));
    return this.grid(this.seg(n, 10), steps, (s, t) => { const a = from + (to - from) * s, q = g(t), r = max(0, q[0]) + (bend ? bend(a, q[1]) : 0), j = min(steps, max(0, t * steps)), i = floor(j); return [x + r * cos(a), q[1], z + r * sin(a), a * R, len[i] + ((len[i + 1] ?? len[i]) - len[i]) * (j - i), q[2]]; }, { out: -1 });
  }
  // A round bar along path(t); r(t, a): its radius. aoOf(t). flat: how much narrower it is across `up` than along
  tube(path, r, { n = 24, m = 48, from = 0, to = 1, aoOf = null, up = [0, 1, 0], caps = '' } = {}) {
    const steps = this.seg(m, 6), P = [], F = []; for (let i = 0; i <= steps; i++) P.push(path(from + (to - from) * i / steps)); let x = null, len = 0; for (let i = 0; i <= steps; i++) { const t = unit(sub(P[min(steps, i + 1)], P[max(0, i - 1)])); x = unit(x ? sub(x, t.map(v => v * (x[0] * t[0] + x[1] * t[1] + x[2] * t[2]))) : cross(t, Math.abs(t[0] * up[0] + t[1] * up[1] + t[2] * up[2]) > 0.95 ? [1, 0, 0] : up)); if (i) len += hypot(...sub(P[i], P[i - 1])); F.push({ x, y: cross(t, x), t, len }); }
    const pick = t => { const u = min(steps - 1e-6, max(0, t * steps)), i = floor(u), f = u - i, a = F[i], b = F[i + 1]; return { p: add(P[i].map(v => v * (1 - f)), P[i + 1], f), x: unit(add(a.x.map(v => v * (1 - f)), b.x, f)), y: unit(add(a.y.map(v => v * (1 - f)), b.y, f)), len: a.len + (b.len - a.len) * f }; };
    this.grid(this.seg(n, 6), steps, (s, t) => { const q = pick(t), a = s * TAU, R = r(from + (to - from) * t, a), c = cos(a) * R, d = sin(a) * R; return [q.p[0] + q.x[0] * c + q.y[0] * d, q.p[1] + q.x[1] * c + q.y[1] * d, q.p[2] + q.x[2] * c + q.y[2] * d, a * 0.004, q.len, aoOf ? aoOf(from + (to - from) * t) : 1]; }, { out: 1, e: 1e-3 });
    for (const [c, i, sgn] of [['a', 0, -1], ['b', steps, 1]]) if (caps.includes(c)) { const f = F[i], t = f.t.map(v => v * sgn), k = this.seg(n, 6), o = this.v(P[i], t), B = this.n; for (let j = 0; j <= k; j++) { const a = j / k * TAU, R = r(i ? to : from, a); this.v(add(add(P[i], f.x, cos(a) * R), f.y, sin(a) * R), t, cos(a) * R, sin(a) * R); } for (let j = 0; j < k; j++) this.tri(o, B + j, B + j + 1); } return this;
  }
  // A flat round face. r0: hole in the middle
  disc(y, r, { r0 = 0, up = 1, n = 96, rings = 1, ao = 1, x = 0, z = 0, bend = null } = {}) { return this.grid(this.seg(n, 10), max(1, this.seg(rings, 1)), (s, t) => { const a = s * TAU, q = r0 + (r - r0) * t, k = q + (bend && t > 0 ? bend(a, y) * t : 0); return [x + k * cos(a), y, z + k * sin(a), k * cos(a), k * sin(a), typeof ao === 'function' ? ao(q) : ao]; }, { normal: () => [0, up, 0] }); }
  // A box with rounded edges between two corners.
  box(a, b, r = 0.002, { n = 3, ao = null } = {}) {
    const c = a.map((v, i) => (v + b[i]) / 2), h = a.map((v, i) => Math.abs(b[i] - v) / 2); r = min(r, ...h.map(v => v * 0.99)); const k = this.fine < 0.5 ? 1 : n, cut = H => { const L = [], q = 1 - r / H; for (let i = 0; i <= k; i++) L.push(-1 + (1 - q) * (1 - Math.cos(i / k * PI / 2)) * 1); for (let i = k; i >= 0; i--) L.push(-L[i]); return L.map(v => (v + 1) / 2); };
    for (let d = 0; d < 3; d++) for (const s of [-1, 1]) { const u = (d + 1) % 3, w = (d + 2) % 3, put = (p, q) => { const o = [0, 0, 0]; o[d] = s * h[d]; o[u] = (p * 2 - 1) * h[u]; o[w] = (q * 2 - 1) * h[w]; const e = o.map((v, i) => max(-(h[i] - r), min(h[i] - r, v))), g = unit(sub(o, e)); return { p: add(e, g, r).map((v, i) => v + c[i]), g, u: o[u] + c[u], w: o[w] + c[w] }; }; this.grid(cut(h[u]), cut(h[w]), (p, q) => { const o = put(p, q); return [...o.p, o.u, o.w, ao ? ao(o.p) : 1]; }, { normal: (p, q) => put(p, q).g }); } return this;
  }
  done() { const n = this.n; return { n, m: this.m, position: this.P.slice(0, n * 3), aN: this.N.slice(0, n * 4), aUv: this.U.slice(0, n * 2), aK: this.K.slice(0, n * 4), index: this.I.slice(0, this.m) }; }
}
export const buffers = g => [g.position.buffer, g.aN.buffer, g.aUv.buffer, g.aK.buffer, g.index.buffer];
