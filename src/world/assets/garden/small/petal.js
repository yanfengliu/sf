// The petals of a mophead as surfaces one can stand on: where a spot of a petal lies, which way it faces, and what a ray hits first. Pure numbers, no three.js.
// The head for the camera that goes right in (flower.js) is built from these surfaces, and the feet of the bees and the drops of dew rest on the very same ones.
// A petal has its own metres: x across, y from the middle of the flower to its tip, z out of the flower, all in lengths of the petal's size s. u -1..1 from edge to edge, v 0..1 from foot to tip.
import { HEADS, florets, headFrame } from '../hydrangea.js';
import { outline } from '../sheet.js';
import { add, apply, cross, dot, len, mul, norm } from '../math.js';

const { sin, abs, max, min, PI } = Math, sat = x => max(0, min(1, x));
export const FOOT = -0.017, LONG = 1.185, HALF = 0.563; // where the petal begins, how long it is, half its width where it is widest: as in the photograph it wears from further away (garden/sheet.js, pt0 to pt3)
export { outline }; // half the width along the petal, as a share of HALF
// How far the petal stands out of its plane at x, y. The two flat triangles it is made of from further away are the guide; here it is round. p: the petal, with its bends z and the numbers of its waves
export function height(p, x, y) {
  const t = max(0, (y + 0.06) / 1.30), side = x > 0 ? p.z[0] : p.z[2], a = abs(x) / 0.70, v = sat((y - FOOT) / LONG), e = min(1, a * 0.70 / HALF);
  return p.z[1] * t ** 1.35 + (side - p.z[1] * 0.5) * a ** 1.8 * (0.35 + 0.65 * sat(t * 2.2)) + p.w[0] * sin(v * p.w[1] + p.w[2] + (x > 0 ? 0 : p.w[3])) * e * e * e * sat(v * 3) - p.sink * (1 - sat(v * 2.6)) ** 2;
}
const slope = (p, x, y, h = 1e-3) => [(height(p, x + h, y) - height(p, x - h, y)) / 2 / h, (height(p, x, y + h) - height(p, x, y - h)) / 2 / h];

// The stalk of a flower runs back into the head; t 0 at the flower, 1 inside. It gives way at PIVOT.
export const PIVOT = 0.6, stalk = (f, t) => { const w = t * t * (3 - 2 * t), z = 0.004 - 0.20 * t; return f.p.map((x, i) => { const a = x + f.F[6 + i] * z, b = x + (x * 0.38 - (i === 1 ? 0.05 : 0) - x) * t; return a + (b - a) * w; }); };
const made = new Map();
// The flowers of head number c (0 to 2), with their petals ready for the functions below.
export function flowers(c) {
  if (made.has(c)) return made.get(c); const F = florets(HEADS[c]); let n = 0;
  F.forEach((f, i) => { f.i = i; f.pivot = stalk(f, PIVOT); f.petals.forEach((p, k) => { const q = (i * 0.618034 + k * 0.273) % 1, r = (i * 0.754878 + k * 0.569841) % 1; p.i = n++; p.k = k; p.f = f; p.w = [0.020 + 0.030 * q, 9 + 7 * r, 6.28 * q, 1.5 + 2.5 * r]; p.sink = 0; // both layers of petals grow from one spot in the middle, though their planes lie one behind the other
    const Z = [p.m[6], p.m[7], p.m[8]].map(x => x / f.s), base = [p.m[9] - f.p[0], p.m[10] - f.p[1], p.m[11] - f.p[2]]; p.sink = dot(base, Z) / f.s + (k & 1 ? 0.012 : 0.03); p.mid = apply(p.m, [0, 0.58, height(p, 0, 0.58)]); p.R = f.s * 0.78; }); });
  const o = { flowers: F, petals: F.flatMap(f => f.petals) }; made.set(c, o); return o;
}
// A spot of petal p in the metres of the head (its radius is 1): { p, n }, n points out of the flower.
export function spot(p, u, v) { const y = FOOT + LONG * v, x = u * HALF * outline(v, p.c); return at(p, x, y); }
function at(p, x, y) { const [a, b] = slope(p, x, y), m = p.m, n = norm([m[6] - a * m[0] - b * m[3], m[7] - a * m[1] - b * m[4], m[8] - a * m[2] - b * m[5]]); return { p: apply(m, [x, y, height(p, x, y)]), n }; }
// The first petal of head c that a ray meets: from o along d (metres of the head), at most far away -> { t, p, n, petal, u, v } or null. n faces the ray. skip: leaves out petals nearer than this. among: only these petals are asked.
export function ray(c, o, d, far = 1e9, skip = 0, among = null) {
  const l = len(d), D = d.map(x => x / l); let best = null; for (const p of among ?? flowers(c).petals) {
    const e = [p.mid[0] - o[0], p.mid[1] - o[1], p.mid[2] - o[2]], k = dot(e, D); if (k < -p.R || k - p.R > far * l || (best && k - p.R > best.t * l) || dot(e, e) - k * k > p.R * p.R) continue;
    const m = p.m, s2 = p.f.s * p.f.s, q = [o[0] - m[9], o[1] - m[10], o[2] - m[11]], O = [0, 3, 6].map(i => (q[0] * m[i] + q[1] * m[i + 1] + q[2] * m[i + 2]) / s2), V = [0, 3, 6].map(i => (D[0] * m[i] + D[1] * m[i + 1] + D[2] * m[i + 2]) / s2);
    // walk along the ray in steps and look on which side of the petal it is
    const a = max(0, k - p.R), b = k + p.R, n = 14; let was = null, w0 = 0; for (let i = 0; i <= n; i++) { const t = a + (b - a) * i / n, f = O[2] + V[2] * t - height(p, O[0] + V[0] * t, O[1] + V[1] * t); if (was !== null && was * f <= 0) { let lo = w0, hi = t, fl = was; for (let j = 0; j < 14; j++) { const c2 = (lo + hi) / 2, g = O[2] + V[2] * c2 - height(p, O[0] + V[0] * c2, O[1] + V[1] * c2); if (g * fl <= 0) hi = c2; else { lo = c2; fl = g; } } const t1 = (lo + hi) / 2, x = O[0] + V[0] * t1, y = O[1] + V[1] * t1, v = (y - FOOT) / LONG; if (v > 0 && v < 1 && abs(x) < HALF * outline(v, p.c) && t1 >= skip * l && t1 <= far * l && (!best || t1 < best.t * l)) { const { p: P, n: N } = at(p, x, y); best = { t: t1 / l, p: P, n: dot(N, D) > 0 ? N.map(z => -z) : N, front: dot(N, D) < 0, petal: p, u: x / (HALF * outline(v, p.c)), v }; } } was = f; w0 = t; }
  } return best;
}
// The nearest spot of petal p to a point of the head
export function nearest(p, o) { const m = p.m, s2 = p.f.s * p.f.s, q = [o[0] - m[9], o[1] - m[10], o[2] - m[11]]; let y = (q[0] * m[3] + q[1] * m[4] + q[2] * m[5]) / s2, x = (q[0] * m[0] + q[1] * m[1] + q[2] * m[2]) / s2; const v = min(0.96, max(0.04, (y - FOOT) / LONG)), w = HALF * outline(v, p.c) * 0.96; x = min(w, max(-w, x)); return { ...at(p, x, FOOT + LONG * v), petal: p, u: x / (HALF * outline(v, p.c)), v }; }

// ---- One head of one bush in the city
// f: a copy from the store (garden/store.js, flowers), s: the shoot that carries the head. M turns metres of the head into places of the city, in full precision.
export class Head {
  constructor(f, s, id) {
    const m = f.m, P = [m[0], m[1], m[2], m[4], m[5], m[6], m[8], m[9], m[10], m[12], m[13], m[14]], h = headFrame(s); this.f = f; this.s = s; this.id = id; this.c = s.head.cell; this.M = mul(P, h); this.root = [m[12], m[13], m[14]]; this.phase = Math.round(s.phase * 255) / 255; this.weight = Math.round(0.35 * 255) / 255; this.at = [this.M[9], this.M[10], this.M[11]];
    const y = [this.M[3], this.M[4], this.M[5]]; this.r = len(y); this.up = norm(y); this.mid = add(this.at, y, 0.2); this.age = s.head.age; this.tint = f.tint; this.ao = 0.55 + 0.45 * s.ao;
    // normals want the inverse turned over
    const [a, b, c] = [[0, 1, 2], [3, 4, 5], [6, 7, 8]].map(i => i.map(j => this.M[j])), x = cross(b, c), y2 = cross(c, a), z = cross(a, b), q = 1 / dot(a, x); this.N = [...x, ...y2, ...z].map(v => v * q);
  }
  place(p) { return apply(this.M, p); }
  way(d) { const m = this.M; return [m[0] * d[0] + m[3] * d[1] + m[6] * d[2], m[1] * d[0] + m[4] * d[1] + m[7] * d[2], m[2] * d[0] + m[5] * d[1] + m[8] * d[2]]; }
  normal(n) { const m = this.N; return norm([m[0] * n[0] + m[3] * n[1] + m[6] * n[2], m[1] * n[0] + m[4] * n[1] + m[7] * n[2], m[2] * n[0] + m[5] * n[1] + m[8] * n[2]]); }
  into(p) { const q = [p[0] - this.at[0], p[1] - this.at[1], p[2] - this.at[2]], m = this.N; return [q[0] * m[0] + q[1] * m[1] + q[2] * m[2], q[0] * m[3] + q[1] * m[4] + q[2] * m[5], q[0] * m[6] + q[1] * m[7] + q[2] * m[8]]; }
  turn(d) { const m = this.N; return [d[0] * m[0] + d[1] * m[1] + d[2] * m[2], d[0] * m[3] + d[1] * m[4] + d[2] * m[5], d[0] * m[6] + d[1] * m[7] + d[2] * m[8]]; }
  // The petals within R metres of one of these places: whoever sends many rays there asks only them
  around(P, R) { const q = P.map(p => this.into(p)), r = 1.15 * R / this.r; return flowers(this.c).petals.filter(p => q.some(o => Math.hypot(p.mid[0] - o[0], p.mid[1] - o[1], p.mid[2] - o[2]) < r + p.R)); }
  // The same questions in the city's metres, for the head at rest
  spot(p, u, v) { const q = spot(p, u, v); return { p: this.place(q.p), n: this.normal(q.n) }; }
  ray(o, d, far = 1e9, among = null) { const q = ray(this.c, this.into(o), this.turn(d), far, 0, among); return q && { ...q, p: this.place(q.p), n: this.normal(q.n) }; }
}
