// The free ground on the roof of a house: its level parts, their edges, and what already stands there. No three.js: this runs in the worker, in Node and on the page.
// All places are in the axes of the house (u, v; metres), heights over its foot. A turn a takes the x and z of a model to u = x cos a + z sin a, v = z cos a - x sin a, like the turn of the house itself.
import { clamp, inPoly } from '../../buildings/geo.js';
import { levelsOf, roofOf, stepsOf } from '../../buildings/levels.js';
import { styleOf } from '../../buildings/style.js';
import { topsOf } from '../../buildings/rears.js';
import { under } from '../../buildings/towers.js';

export const WALL = 0.18; // how far the back of a parapet stands inside the outline
const len = (a, b) => Math.hypot(b[0] - a[0], b[1] - a[1]), LOW = h => h <= 1.7;
// Do two rectangles { u, v, hw, hd, c, s } keep a gap between them?
export function apart(A, B, gap = 0) {
  const x = B.u - A.u, y = B.v - A.v; if (Math.hypot(x, y) > Math.hypot(A.hw, A.hd) + Math.hypot(B.hw, B.hd) + gap) return true;
  const cc = Math.abs(A.c * B.c + A.s * B.s), ss = Math.abs(A.c * B.s - A.s * B.c);
  return Math.abs(x * A.c - y * A.s) > A.hw + B.hw * cc + B.hd * ss + gap || Math.abs(x * A.s + y * A.c) > A.hd + B.hw * ss + B.hd * cc + gap ||
    Math.abs(x * B.c - y * B.s) > B.hw + A.hw * cc + A.hd * ss + gap || Math.abs(x * B.s + y * B.c) > B.hd + A.hw * ss + A.hd * cc + gap;
}
export const rect = (u, v, w, d, a = 0) => ({ u, v, hw: w / 2, hd: d / 2, c: Math.cos(a), s: Math.sin(a), a });

export class Floor {
  constructor(r) {
    this.r = r; this.st = styleOf(r); this.roof = roofOf(r); this.lv = levelsOf(r, this.st, this.roof); this.tops = topsOf(r, this.lv, this.roof); this.rings = [r.ring, ...(r.holes ?? [])]; this.taken = []; this.steps = stepsOf(r, this.roof);
    this.edges = this.sides(); this.front = this.street(); this.stand(); this.points = this.dots();
  }
  inside(u, v) { if (!inPoly(this.r.ring, u, v)) return false; for (const h of this.r.holes ?? []) if (inPoly(h, u, v)) return false; return true; }
  // Height of the level roof at a point, or null where there is none: outside, on a slope, in a light well, under a tower.
  level(u, v) { return this.inside(u, v) && this.roof.flat(u, v) && !under(this.r, u, v) && !this.r.roof[Math.max(0, this.cell(u, v))].well ? this.roof.at(u, v) : null; }

  // The walls of the outline, the kerbs of light wells and the feet and heads of steps: { a, t, n (away from it, over the roof), L, y, k }. k: 'f' street, 'o' open, 'a' beside, 'p' the neighbour's, 'well', 'drop' a step down, 'wall' the foot of a higher part. tall: how high the wall stands over the roof.
  sides() {
    const out = [], { r, roof } = this, st = this.st, add = (a, b, k, over, left) => { const L = len(a, b); if (L < 0.7) return; const t = [(b[0] - a[0]) / L, (b[1] - a[1]) / L], n = left ? [-t[1], t[0]] : [t[1], -t[0]], m = [a[0] + t[0] * L / 2 + n[0] * 0.4, a[1] + t[1] * L / 2 + n[1] * 0.4]; out.push({ a, t, n, L, k, y: roof.at(...m), over }); };
    this.rings.forEach((R, z) => R.forEach((a, i) => { const b = R[(i + 1) % R.length], e = z ? { k: 'well' } : r.e[i] ?? { k: 'a' }, m = [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2], y = roof.at(...m), wall = e.k === 'p' ? (e.nb ?? 0) - y : -9, par = z ? 0.2 : e.k === 'f' ? clamp(e.r ?? st.parapet, 0.12, 2.4) : clamp(e.r ?? 0.18, 0.1, 1.2); add(a, b, z ? 'well' : e.k, Math.max(par, wall), true); }));
    for (const { p, q, parts } of this.steps) { const rise = Math.max(...parts.map(w => Math.max(w[2] - w[4], w[3] - w[5]))), foot = r.roof[parts[0][7]]; if (rise < 0.3) continue; add(p, q, foot?.well ? 'well' : 'drop', 0.2, true); if (!foot?.well) add(p, q, 'wall', rise, false); }
    return out;
  }
  // How far a point lies behind the street front, and how deep the house is.
  street() {
    const { lv, r } = this, m = lv.main, n = r.ring.length; if (!m) return { of: () => 9, depth: 18, n: [0, 1] };
    let x = 0, y = 0, L = 0, a = [0, 0]; for (let q = 0; q < m.m; q++) { const p = r.ring[(m.i + q) % n], s = r.ring[(m.i + q + 1) % n], l = len(p, s); x += (s[0] - p[0]); y += (s[1] - p[1]); a[0] += (p[0] + s[0]) / 2 * l; a[1] += (p[1] + s[1]) / 2 * l; L += l; } const l = Math.hypot(x, y) || 1, N = [-y / l, x / l]; a = [a[0] / L, a[1] / L];
    const of = (u, v) => (u - a[0]) * N[0] + (v - a[1]) * N[1]; let depth = 1; for (const p of r.ring) depth = Math.max(depth, of(...p)); return { of, depth, n: N, a, t: [x / l, y / l] };
  }
  // What the house itself has put on its roof, and the ground that must stay free: before doors, behind roofs of tiles along the front.
  stand() {
    const { r, st, tops, front } = this; this.sheds = []; this.seen = [];
    // Boxes of the laser scan. The house builds what is higher than 1.7 m, the sheds over stairs and lifts, and what sits on a slope. Whatever is lower stands here as the thing it probably is, see plan.js.
    for (const [u, v, w, d, h, base] of r.up ?? []) { const y = this.inside(u, v) ? this.roof.at(u, v) : null; if (y === null || Math.abs(y - base) > 1.2) continue; const q = { ...rect(u, v, w, d), y, h, own: 1 }; if (LOW(h) && this.level(u, v) !== null) { this.seen.push(q); continue; } this.taken.push(q); if (h > 1.7 && w * d > 1.5) { this.sheds.push(q); this.taken.push({ ...rect(u - w / 2 - 0.65, v, 1.3, 1.3), y, h: 2, keep: 1 }); } }
    for (const [u, v, w, d, y] of tops.decks) this.taken.push({ ...rect(u, v, w + 0.1, d + 0.1), y, h: 1.2, own: 1, deck: 1 }); for (const s of tops.suns) this.taken.push({ ...rect(s.u, s.v, s.w, s.d), y: s.y, h: 0.6, own: 1, sun: 1 });
    if (this.lv.main && (st.roofs || st.pergola)) { const D = st.pergola ? 3.4 : 2.5, m = [front.a[0] + front.n[0] * D / 2, front.a[1] + front.n[1] * D / 2]; this.taken.push({ ...rect(...m, 60, D, Math.atan2(-front.t[1], front.t[0])), y: 0, h: 9, keep: 1 }); }
  }
  // Points spread over the level parts, for whoever looks for a place.
  dots() {
    const [b0, b1, b2, b3] = this.roof.box, step = clamp(Math.sqrt((b2 - b0) * (b3 - b1) / 260), 0.8, 4), out = []; for (let v = b1 + step / 2; v < b3; v += step) for (let u = b0 + step / 2; u < b2; u += step) { const y = this.level(u, v); if (y === null) continue; if (this.taken.some(q => q.own && !apart(rect(u, v, 0.1, 0.1), q))) continue; out.push([u, v, y, this.front.of(u, v) / this.front.depth]); }
    this.area = out.length * step * step;
    // The same for the pitched parts: [u, v, plane], seldom at the street.
    const L = this.leaning = []; if (this.r.roof.some(m => m.p)) for (let v = b1 + step / 2; v < b3; v += step) for (let u = b0 + step / 2; u < b2; u += step) { const s = this.slope(u, v); if (s) L.push([u, v, s, this.front.of(u, v) / this.front.depth]); } this.pitched = L.length * step * step;
    return out;
  }
  cell(u, v) { const { eu, ev, nu } = this.roof; let i = 0, j = 0; while (i < nu - 1 && u > eu[i + 1]) i++; while (j < ev.length - 2 && v > ev[j + 1]) j++; return this.r.cell[j * nu + i]; }
  // May a rectangle lie here: wholly on one level part, m from every edge, gap from everything that stands there?
  fits(q, m = WALL + 0.05, gap = 0.05) {
    const y = this.level(q.u, q.v); if (y === null) return null;
    const W = q.hw + m, D = q.hd + m, nx = Math.max(2, Math.ceil(W * 2 / 0.6)), nz = Math.max(2, Math.ceil(D * 2 / 0.6)), at = (x, z) => this.level(q.u + x * q.c + z * q.s, q.v + z * q.c - x * q.s), ok = (x, z) => { const h = at(x, z); return h !== null && Math.abs(h - y) < 0.06; };
    for (let i = 0; i <= nx; i++) { const x = W * (2 * i / nx - 1); if (!ok(x, -D) || !ok(x, D)) return null; } for (let i = 1; i < nz; i++) { const z = D * (2 * i / nz - 1); if (!ok(-W, z) || !ok(W, z)) return null; }
    if (W > 0.7 || D > 0.7) for (let z = -D + 0.5; z < D; z += 0.7) for (let x = -W + 0.5; x < W; x += 0.7) if (!ok(x, z)) return null;
    for (const R of this.rings) for (const p of R) { const x = p[0] - q.u, z = p[1] - q.v; if (Math.abs(x * q.c - z * q.s) < W && Math.abs(x * q.s + z * q.c) < D) return null; }
    for (const p of this.taken) if (!apart(q, p, p.keep ? 0 : Math.max(gap, p.gap ?? 0))) return null;
    return y;
  }
  // The plane of a pitched part under a point: y its height there, p its slope along u and v and its height at the origin; or null.
  slope(u, v) {
    if (!this.inside(u, v) || under(this.r, u, v)) return null; const c = Math.max(0, this.cell(u, v)), m = this.r.roof[c]; if (!m?.p) return null;
    let k = 0, y = 1e9; m.p.forEach((q, i) => { const h = q[2] + q[0] * u + q[1] * v; if (h < y) { y = h; k = i; } }); return { c, k, y, p: m.p[k] };
  }
  // The same as fits() for a rectangle on a slope: wholly on one plane. -> that plane
  leans(q, m = 0.25, gap = 0.05) {
    const s = this.slope(q.u, q.v); if (!s) return null; const W = q.hw + m, D = q.hd + m, n = Math.max(2, Math.ceil(Math.max(W, D) / 0.4));
    for (let i = 0; i <= n; i++) for (let j = 0; j <= n; j++) { const x = W * (2 * i / n - 1), z = D * (2 * j / n - 1), t = this.slope(q.u + x * q.c + z * q.s, q.v + z * q.c - x * q.s); if (!t || t.c !== s.c || t.k !== s.k) return null; }
    for (const p of this.taken) if (!apart(q, p, p.keep ? 0 : Math.max(gap, p.gap ?? 0))) return null; return s;
  }
  take(q, y, h = 1) { q.y = y; q.h = h; this.taken.push(q); return q; }
  // Point s along an edge, d away from it.
  by(e, s, d) { return [e.a[0] + e.t[0] * s + e.n[0] * d, e.a[1] + e.t[1] * s + e.n[1] * d]; }
  // The turn with which the back of a model (its +z) looks at an edge.
  turnTo(e) { return Math.atan2(-e.n[0], -e.n[1]); }
}
