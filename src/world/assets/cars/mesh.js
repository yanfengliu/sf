// Fast mesh building for vehicles: flat vertex buffers, polygon booleans, and trimming a chart grid by polygons with rolled edges.
// Output matches the attribute layout of kit.js, with 16-bit normals because 8-bit ones make reflections on paint wobble.
import * as THREE from 'three';
import { KIND } from '../../kit.js';

// ---------------------------------------------------------------- materials (one byte per vertex)
const MATS = [], byKey = new Map();
export function mat({ color = '#888888', rough = 0.6, metal = 0, kind = 'PLAIN', aux = 0, tint = 0 }) {
  const key = [color, rough, metal, kind, aux, tint].join(); let id = byKey.get(key); if (id !== undefined) return id; const n = parseInt(color.slice(1), 16);
  id = MATS.length; MATS.push({ c: [(n >> 16) & 255, (n >> 8) & 255, n & 255, Math.round(tint * 255)], m: [Math.round(rough * 255), Math.round(metal * 255), KIND[kind], Math.round(aux * 255)], own: { rough, metal, kind, aux, tint } }); byKey.set(key, id); return id;
}
const sunk = new Map(), inGap = id => { let k = sunk.get(id); if (k === undefined) { const o = MATS[id].own; sunk.set(id, k = o.tint === 1 ? mat({ ...o, color: '#000000', tint: 0.5 }) : id); } return k; }; // the same paint where it turns into a gap: half a tint says so, as in the bowls of handles (handle.js)

export class Buf {
  constructor(nv = 8192, ni = 32768) { this.nv = 0; this.ni = 0; this.P = new Float32Array(nv * 3); this.N = new Float32Array(nv * 3); this.M = new Uint8Array(nv); this.I = new Uint32Array(ni); this.D = []; this.W = []; this.round = null; /* a wheel: its radius and half its width */ this.m = 0; }
  room(v, i) { if (this.nv + v > this.M.length) { const n = Math.max(this.M.length * 2, this.nv + v); for (const k of ['P', 'N']) { const a = new Float32Array(n * 3); a.set(this[k]); this[k] = a; } const m = new Uint8Array(n); m.set(this.M); this.M = m; } if (this.ni + i > this.I.length) { const a = new Uint32Array(Math.max(this.I.length * 2, this.ni + i)); a.set(this.I); this.I = a; } }
  v(x, y, z, nx, ny, nz) { if (this.nv >= this.M.length) this.room(1, 0); const k = this.nv++, j = k * 3, P = this.P, N = this.N; P[j] = x; P[j + 1] = y; P[j + 2] = z; N[j] = nx; N[j + 1] = ny; N[j + 2] = nz; this.M[k] = this.m; return k; }
  t(a, b, c) { if (this.ni + 3 > this.I.length) this.room(0, 3); const I = this.I; let n = this.ni; I[n++] = a; I[n++] = b; I[n++] = c; this.ni = n; }
  q(a, b, c, d) { this.t(a, b, c); this.t(a, c, d); }
  // Copy another buffer in through a 3x4 matrix [xx xy xz tx, yx ...] (rows); handles mirroring.
  add(o, M) {
    this.room(o.nv, o.ni); const b = this.nv, P = this.P, N = this.N;
    if (!M) { P.set(o.P.subarray(0, o.nv * 3), b * 3); N.set(o.N.subarray(0, o.nv * 3), b * 3); } else { const [a0, a1, a2, a3, b0, b1, b2, b3, c0, c1, c2, c3] = M; for (let i = 0, j = b * 3; i < o.nv * 3; i += 3, j += 3) { const x = o.P[i], y = o.P[i + 1], z = o.P[i + 2], u = o.N[i], v = o.N[i + 1], w = o.N[i + 2]; P[j] = a0 * x + a1 * y + a2 * z + a3; P[j + 1] = b0 * x + b1 * y + b2 * z + b3; P[j + 2] = c0 * x + c1 * y + c2 * z + c3; N[j] = a0 * u + a1 * v + a2 * w; N[j + 1] = b0 * u + b1 * v + b2 * w; N[j + 2] = c0 * u + c1 * v + c2 * w; } }
    this.M.set(o.M.subarray(0, o.nv), b); const det = M ? M[0] * (M[5] * M[10] - M[6] * M[9]) - M[1] * (M[4] * M[10] - M[6] * M[8]) + M[2] * (M[4] * M[9] - M[5] * M[8]) : 1, I = this.I, J = o.I; let n = this.ni;
    if (det > 0) for (let i = 0; i < o.ni; i++) I[n++] = J[i] + b; else for (let i = 0; i < o.ni; i += 3) { I[n++] = J[i] + b; I[n++] = J[i + 2] + b; I[n++] = J[i + 1] + b; }
    this.ni = n; this.nv += o.nv; for (const d of o.D) this.D.push([d[0] + b, d[1], d[2], d[3], d[4]]); if (o.round) this.W.push([b, o]); for (const [k, w] of o.W) this.W.push([b + k, w]); return this;
  }
  mirror(o) { return this.add(o, [-1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1, 0]); }
  get tris() { return this.ni / 3; }
  geometry() {
    const n = this.nv, g = new THREE.BufferGeometry(), N = new Int16Array(n * 4), C = new Uint8Array(n * 4), A = new Uint8Array(n * 4), U = new Int16Array(n * 4), S = this.N, M = this.M;
    for (let i = 0, j = 0, k = 0; i < n; i++, j += 3, k += 4) { const x = S[j], y = S[j + 1], z = S[j + 2], l = 32767 / (Math.sqrt(x * x + y * y + z * z) || 1), m = MATS[M[i]]; N[k] = x * l; N[k + 1] = y * l; N[k + 2] = z * l; C[k] = m.c[0]; C[k + 1] = m.c[1]; C[k + 2] = m.c[2]; C[k + 3] = m.c[3]; A[k] = m.m[0]; A[k + 1] = m.m[1]; A[k + 2] = m.m[2]; A[k + 3] = m.m[3]; U[k + 2] = -32767; }
    for (const [i, u, v, many, w] of this.D) { U[i * 4] = u * 32767; U[i * 4 + 1] = v * 32767; U[i * 4 + 2] = many ? 16384 : 0; if (w) U[i * 4 + 3] = w * 32767; } // half a layer: one of several pictures
    for (const [b, w] of this.round ? [[0, this], ...this.W] : this.W) for (let i = 0, [R, h] = w.round, q = w.P; i < w.nv; i++) { const k = (b + i) * 4; U[k] = q[i * 3 + 1] / R * 16383; U[k + 1] = q[i * 3 + 2] / R * 16383; U[k + 2] = -(0.65 + (R - 0.30) * 1.5) * 32767; /* between -0.6 and -0.9: a wheel, and its radius */ U[k + 3] = Math.max(-1, Math.min(1, q[i * 3] / h)) * 32767; } // where a corner lies on its wheel (live.js)
    g.setAttribute('position', new THREE.BufferAttribute(this.P.slice(0, n * 3), 3)); g.setAttribute('normal', new THREE.BufferAttribute(N, 4, true)); g.setAttribute('aCol', new THREE.BufferAttribute(C, 4, true)); g.setAttribute('aMat', new THREE.BufferAttribute(A, 4, false)); g.setAttribute('aUv', new THREE.BufferAttribute(U, 4, true));
    g.setIndex(new THREE.BufferAttribute(n > 65535 ? this.I.slice(0, this.ni) : Uint16Array.from(this.I.subarray(0, this.ni)), 1)); g.computeBoundingSphere(); g.computeBoundingBox(); return g;
  }
}

// ---------------------------------------------------------------- polygons: arrays of [a, b, flag], flag describing the edge that starts at the point
export const E = { FREE: 0, GAP: 1, ARCH: 2, WIN: 3, LAMP: 4, HOLE: 5, UNDER: 6, SOFT: 7, FINE: 8 };
export const area = L => { let s = 0; for (let i = 0, n = L.length; i < n; i++) { const p = L[i], q = L[(i + 1) % n]; s += p[0] * q[1] - q[0] * p[1]; } return s / 2; };
export const reverse = L => { const n = L.length; return L.map((_, i) => { const p = L[n - 1 - i], q = L[(2 * n - 2 - i) % n]; return [p[0], p[1], q[2]]; }); };
export const ccw = L => area(L) < 0 ? reverse(L) : L;
export const inside = (L, x, y) => { let c = false; for (let i = 0, n = L.length, j = n - 1; i < n; j = i++) { const p = L[i], q = L[j]; if ((p[1] > y) !== (q[1] > y) && x < (q[0] - p[0]) * (y - p[1]) / (q[1] - p[1]) + p[0]) c = !c; } return c; };
const insideAll = (Ls, x, y) => { let c = false; for (const L of Ls) if (inside(L, x, y)) c = !c; return c; };
// Corners [a, b, radius, flag] with rounded joints, closed unless `open`. Curved sides come from extra corners with large radii.
export function rounded(C, { open = false, flag = 0, seg = 0.028, turn = 0.2 } = {}) {
  const n = C.length, out = []; for (let i = 0; i < n; i++) {
    const p = C[i], f = p[3] ?? flag, r = p[2] || 0; if (open && (i === 0 || i === n - 1) || !r) { out.push([p[0], p[1], f]); continue; } const a = C[(i + n - 1) % n], b = C[(i + 1) % n], ux = a[0] - p[0], uy = a[1] - p[1], vx = b[0] - p[0], vy = b[1] - p[1], lu = Math.hypot(ux, uy), lv = Math.hypot(vx, vy), th = Math.acos(Math.max(-1, Math.min(1, (ux * vx + uy * vy) / (lu * lv))));
    if (Math.PI - th < 0.02) { out.push([p[0], p[1], f]); continue; } const t = Math.min(r / Math.tan(th / 2), lu * 0.499, lv * 0.499), R = t * Math.tan(th / 2), P = [p[0] + ux / lu * t, p[1] + uy / lu * t], Q = [p[0] + vx / lv * t, p[1] + vy / lv * t], an = Math.PI - th, m = Math.max(2, Math.min(40, Math.ceil(Math.max(an / turn, Math.min(an / 0.05, R * an / seg))))), pf = C[(i + n - 1) % n][3] ?? flag;
    const w = Math.cos(an / 2); for (let k = 0; k <= m; k++) { const s = k / m, g = 1 - s, c0 = g * g, c1 = 2 * g * s * w, c2 = s * s, d = c0 + c1 + c2; out.push([(c0 * P[0] + c1 * p[0] + c2 * Q[0]) / d, (c0 * P[1] + c1 * p[1] + c2 * Q[1]) / d, k < m / 2 ? pf : f]); }
  } return out;
}
export const flagAll = (L, f) => L.map(p => [p[0], p[1], f]);
export const dense = (L, d, open = false) => { const o = [], n = L.length; for (let i = 0; i < n; i++) { const p = L[i]; o.push(p); if (open && i === n - 1) break; const q = L[(i + 1) % n], m = Math.ceil(Math.hypot(q[0] - p[0], q[1] - p[1]) / d); for (let k = 1; k < m; k++) o.push([p[0] + (q[0] - p[0]) * k / m, p[1] + (q[1] - p[1]) * k / m, p[2]]); } return o; };
// Boolean of a set of loops P with one loop Q: 'sub' keeps P outside Q, 'and' keeps P inside Q. Edges cut by Q carry Q's flags.
export function bool(P, Q, op) {
  if (!P.length) return P; Q = ccw(Q); const sub = op === 'sub'; let X, sx = 0, sy = 0;
  let qx0 = 1e9, qx1 = -1e9, qy0 = 1e9, qy1 = -1e9; for (const q of Q) { qx0 = Math.min(qx0, q[0]); qx1 = Math.max(qx1, q[0]); qy0 = Math.min(qy0, q[1]); qy1 = Math.max(qy1, q[1]); }
  for (let tries = 0; tries < 6; tries++) { X = []; let bad = false; const nq = Q.length;
    for (let l = 0; l < P.length && !bad; l++) { const L = P[l], n = L.length; for (let i = 0; i < n && !bad; i++) { const a = L[i], b = L[(i + 1) % n]; if (Math.max(a[0], b[0]) < qx0 - 1e-3 || Math.min(a[0], b[0]) > qx1 + 1e-3 || Math.max(a[1], b[1]) < qy0 - 1e-3 || Math.min(a[1], b[1]) > qy1 + 1e-3) continue; const dx = b[0] - a[0], dy = b[1] - a[1];
      for (let j = 0; j < nq; j++) { const c = Q[j], d = Q[(j + 1) % nq], ex = d[0] - c[0], ey = d[1] - c[1], den = dx * ey - dy * ex; if (Math.abs(den) < 1e-16) continue; const cx = c[0] + sx - a[0], cy = c[1] + sy - a[1], t = (cx * ey - cy * ex) / den; if (t < -1e-9 || t > 1 + 1e-9) continue; const u = (cx * dy - cy * dx) / den; if (u < -1e-9 || u > 1 + 1e-9) continue; if (t < 1e-9 || t > 1 - 1e-9 || u < 1e-9 || u > 1 - 1e-9) { bad = true; break; } X.push({ l, i, t, j, u, x: a[0] + dx * t, y: a[1] + dy * t }); } } }
    if (!bad) break; sx += 1.37e-6 * (tries + 1); sy += 0.91e-6 * (tries + 2);
  }
  const q = sx ? Q.map(p => [p[0] + sx, p[1] + sy, p[2]]) : Q, out = [];
  if (!X.length) { const qIn = insideAll(P, q[0][0], q[0][1]); for (const L of P) if (inside(q, L[0][0], L[0][1]) !== sub) out.push(L); if (qIn) out.push(sub ? reverse(q) : q); return out; }
  const chains = new Map(); X.forEach((x, i) => { x.id = i; });
  P.forEach((L, l) => { const xs = X.filter(x => x.l === l).sort((a, b) => a.i - b.i || a.t - b.t); if (!xs.length) { if (inside(q, L[0][0], L[0][1]) !== sub) out.push(L); return; } const n = L.length;
    xs.forEach((x, k) => { const y = xs[(k + 1) % xs.length], pts = [[x.x, x.y, L[x.i][2]]]; let i = x.i; if (y.i !== x.i || y.t <= x.t) do { i = (i + 1) % n; pts.push(L[i]); } while (i !== y.i); const last = pts[pts.length - 1], mx = pts.length > 1 ? (pts[0][0] + pts[1][0]) / 2 : (x.x + y.x) / 2, my = pts.length > 1 ? (pts[0][1] + pts[1][1]) / 2 : (x.y + y.y) / 2; if (inside(q, mx, my) !== sub) chains.set(x.id, { pts, to: y.id }); }); });
  { const xs = X.slice().sort((a, b) => a.j - b.j || a.u - b.u), n = q.length; xs.forEach((x, k) => { const y = xs[(k + 1) % xs.length], pts = [[x.x, x.y, q[x.j][2]]]; let j = x.j; if (y.j !== x.j || y.u <= x.u) do { j = (j + 1) % n; pts.push(q[j]); } while (j !== y.j); const mx = pts.length > 1 ? (pts[0][0] + pts[1][0]) / 2 : (x.x + y.x) / 2, my = pts.length > 1 ? (pts[0][1] + pts[1][1]) / 2 : (x.y + y.y) / 2; if (!insideAll(P, mx, my)) return;
    if (!sub) chains.set(x.id, { pts, to: y.id }); else { const r = []; r.push([y.x, y.y, pts[pts.length - 1][2]]); for (let m = pts.length - 1; m > 0; m--) r.push([pts[m][0], pts[m][1], pts[m - 1][2]]); chains.set(y.id, { pts: r, to: x.id }); } }); }
  while (chains.size) { const start = chains.keys().next().value; let id = start; const L = []; for (let g = 0; g < 500; g++) { const c = chains.get(id); if (!c) break; chains.delete(id); for (const p of c.pts) L.push(p); id = c.to; if (id === start) break; } if (L.length > 2 && Math.abs(area(L)) > 2e-5) out.push(L); }
  return out;
}
export const sub = (P, ...Q) => { for (const q of Q) if (q) P = bool(P, q, 'sub'); return P; };
export const and = (P, Q) => bool(P, Q, 'and');
// Move edges inwards (to the left) by dist(flag).
export function inset(L, dist) {
  const n0 = L.length, S = []; for (let i = 0; i < n0; i++) { const p = L[i], q = L[(i + 1) % n0]; if (Math.hypot(q[0] - p[0], q[1] - p[1]) > 1e-5) S.push(p); } const n = S.length, out = [];
  for (let i = 0; i < n; i++) { const a = S[(i + n - 1) % n], p = S[i], b = S[(i + 1) % n]; let x0 = p[0] - a[0], y0 = p[1] - a[1], x1 = b[0] - p[0], y1 = b[1] - p[1]; const l0 = Math.hypot(x0, y0), l1 = Math.hypot(x1, y1); x0 /= l0; y0 /= l0; x1 /= l1; y1 /= l1; const d0 = dist(a[2]), d1 = dist(p[2]), cr = x0 * y1 - y0 * x1, dt = x0 * x1 + y0 * y1;
    if (Math.abs(cr) < 0.05 || dt < -0.94) { const mx = -(y0 + y1), my = x0 + x1, m = Math.hypot(mx, my) || 1, d = (d0 + d1) / 2; out.push([p[0] + mx / m * d, p[1] + my / m * d, p[2]]); } else { out.push([p[0] + (d0 * x1 - d1 * x0) / cr * 1, p[1] + (d0 * y1 - d1 * y0) / cr * 1, p[2]]); } }
  return out;
}
// Drop needle-thin spurs, where an outline runs out along a joint and straight back again.
export function despike(L, eps = 0.004) {
  L = L.slice(); for (let i = 0, still = 0; L.length > 3 && still < L.length; i++) { const n = L.length, k = i % n, a = L[(k + n - 1) % n], p = L[k], b = L[(k + 1) % n], ux = p[0] - a[0], uy = p[1] - a[1], vx = b[0] - p[0], vy = b[1] - p[1], u = Math.hypot(ux, uy), v = Math.hypot(vx, vy);
    if (u < 5e-4 || (ux * vx + uy * vy < -0.9 * u * v && Math.abs(ux * vy - uy * vx) < eps * Math.max(u, v))) { L.splice(k, 1); i = Math.max(-1, k - 2); still = 0; } else still++; }
  return L;
}
// Split a loop at its self-crossings and keep the parts that still run the right way round (sg = sign of the original area).
export function untangle(L, sg = 1) {
  const n = L.length, X = [], Bx = new Float64Array(n * 4); for (let i = 0; i < n; i++) { const p = L[i], q = L[(i + 1) % n]; Bx[i * 4] = Math.min(p[0], q[0]); Bx[i * 4 + 1] = Math.max(p[0], q[0]); Bx[i * 4 + 2] = Math.min(p[1], q[1]); Bx[i * 4 + 3] = Math.max(p[1], q[1]); }
  for (let i = 0; i < n; i++) { const a = L[i], b = L[(i + 1) % n], x0 = Bx[i * 4], x1 = Bx[i * 4 + 1], y0 = Bx[i * 4 + 2], y1 = Bx[i * 4 + 3]; for (let j = i + 2; j < n; j++) { if (Bx[j * 4] > x1 || Bx[j * 4 + 1] < x0 || Bx[j * 4 + 2] > y1 || Bx[j * 4 + 3] < y0 || (i === 0 && j === n - 1)) continue; const c = L[j], d = L[(j + 1) % n], dx = b[0] - a[0], dy = b[1] - a[1], ex = d[0] - c[0], ey = d[1] - c[1], den = dx * ey - dy * ex; if (Math.abs(den) < 1e-14) continue; const t = ((c[0] - a[0]) * ey - (c[1] - a[1]) * ex) / den, u = ((c[0] - a[0]) * dy - (c[1] - a[1]) * dx) / den; if (t <= 0 || t >= 1 || u <= 0 || u >= 1) continue; const P = [a[0] + dx * t, a[1] + dy * t]; X.push({ i, t, P, k: X.length }, { i: j, t: u, P, k: X.length }); } }
  if (!X.length) return area(L) * sg > 1e-6 ? [L] : [];
  const ring = [], ids = []; X.sort((a, b) => a.i - b.i || a.t - b.t); for (let i = 0, k = 0; i < n; i++) { ring.push(L[i]); for (; k < X.length && X[k].i === i; k++) { (ids[X[k].k] ??= []).push(ring.length); ring.push([X[k].P[0], X[k].P[1], L[i][2]]); } }
  const m = ring.length, next = Int32Array.from({ length: m }, (_, i) => (i + 1) % m); for (const [a, b] of ids.filter(Boolean)) { const t = next[a], f = ring[a][2]; next[a] = next[b]; next[b] = t; ring[a][2] = ring[b][2]; ring[b][2] = f; } // turn off at every crossing
  const seen = new Uint8Array(m), out = []; for (let i = 0; i < m; i++) { if (seen[i]) continue; const l = []; let j = i; do { seen[j] = 1; l.push(ring[j]); j = next[j]; } while (!seen[j]); if (l.length > 2 && area(l) * sg > 2e-5) out.push(l); } return out;
}
// Larger offsets: edges that would turn inside out are dropped, so small rounded corners cannot tangle.
export function shrink(L, dist, tol) {
  const df = typeof dist === 'function' ? dist : () => dist, d0 = Math.max(...L.map(p => Math.abs(df(p[2])))); let S = simplify(L, tol ?? Math.min(0.006, d0 * 0.25)), A = S.map((p, i) => { const q = S[(i + 1) % S.length], l = Math.hypot(q[0] - p[0], q[1] - p[1]), x = (q[0] - p[0]) / l, y = (q[1] - p[1]) / l, d = df(p[2]); return { x, y, l, f: p[2], px: p[0] - y * d, py: p[1] + x * d }; }).filter(e => e.l > 1e-6);
  for (let g = 0; g < 60 && A.length > 2; g++) { const n = A.length, V = A.map((e, i) => { const o = A[(i + n - 1) % n], c = o.x * e.y - o.y * e.x; if (Math.abs(c) < 0.02) return [(o.px + o.x * o.l + e.px) / 2, (o.py + o.y * o.l + e.py) / 2, e.f]; const t = ((e.px - o.px) * e.y - (e.py - o.py) * e.x) / c; return [o.px + o.x * t, o.py + o.y * t, e.f]; }); let k = -1, m = 1e9; for (let i = 0; i < n; i++) { const p = V[i], q = V[(i + 1) % n]; if ((q[0] - p[0]) * A[i].x + (q[1] - p[1]) * A[i].y < 1e-6 && A[i].l < m) { m = A[i].l; k = i; } } if (k < 0) return V; A.splice(k, 1); }
  return [];
}
export function simplify(L, tol, keep = true) { // Douglas-Peucker on a closed loop, holding points where the edge flag changes
  const n = L.length; if (n < 5) return L; const K = new Uint8Array(n); let a = 0, b = 0, m = -1; for (let i = 1; i < n; i++) { const d = Math.hypot(L[i][0] - L[0][0], L[i][1] - L[0][1]); if (d > m) { m = d; b = i; } } K[a] = K[b] = 1; if (keep) for (let i = 0; i < n; i++) if (L[i][2] !== L[(i + n - 1) % n][2]) K[i] = 1;
  const rec = (i, j) => { let w = 0, k = -1; const p = L[i % n], q = L[j % n], dx = q[0] - p[0], dy = q[1] - p[1], l = Math.hypot(dx, dy) || 1e-9; for (let t = i + 1; t < j; t++) { const r = L[t % n], d = Math.abs((r[0] - p[0]) * dy - (r[1] - p[1]) * dx) / l; if (d > w) { w = d; k = t; } } if (w > tol) { K[k % n] = 1; rec(i, k); rec(k, j); } };
  const ks = []; for (let i = 0; i < n; i++) if (K[i]) ks.push(i); for (let i = 0; i < ks.length; i++) rec(ks[i], i + 1 < ks.length ? ks[i + 1] : ks[0] + n); return L.filter((_, i) => K[i]);
}
export const bounds = Ls => { let a0 = 1e9, a1 = -1e9, b0 = 1e9, b1 = -1e9; for (const L of Ls) for (const p of L) { a0 = Math.min(a0, p[0]); a1 = Math.max(a1, p[0]); b0 = Math.min(b0, p[1]); b1 = Math.max(b1, p[1]); } return [a0, a1, b0, b1]; };

// ---------------------------------------------------------------- grids: curvilinear meshes in chart space, addressed as unit squares
export class Rows { // columns at A[i]; row heights R[i * nr + j] vary from column to column
  constructor(A, nr, fn) { this.A = A; this.nc = A.length; this.nr = nr; this.fill = fn; this.R = new Float64Array(A.length * nr); for (let i = 0; i < A.length; i++) fn(A[i], this.R, i * nr); }
  col(a) { const A = this.A; let l = 0, h = this.nc - 1; while (h - l > 1) { const m = (l + h) >> 1; if (A[m] <= a) l = m; else h = m; } return l; }
  uv(a, b, o) { const i = this.col(a), nr = this.nr, R = this.R, f = (a - this.A[i]) / (this.A[i + 1] - this.A[i]), p = i * nr, q = p + nr; let l = 0, h = nr - 1; while (h - l > 1) { const m = (l + h) >> 1; if (R[p + m] + (R[q + m] - R[p + m]) * f <= b) l = m; else h = m; } const r0 = R[p + l] + (R[q + l] - R[p + l]) * f, r1 = R[p + l + 1] + (R[q + l + 1] - R[p + l + 1]) * f; o[0] = i + f; o[1] = l + (b - r0) / (r1 - r0); }
  vAt(i, b) { const p = i * this.nr, R = this.R; let l = 0, h = this.nr - 1; while (h - l > 1) { const m = (l + h) >> 1; if (R[p + m] <= b) l = m; else h = m; } return l + (b - R[p + l]) / (R[p + l + 1] - R[p + l]); }
  ab(u, v, o) { const nr = this.nr, R = this.R; let i = Math.floor(u), j = Math.floor(v); if (i > this.nc - 2) i = this.nc - 2; if (j > nr - 2) j = nr - 2; const f = u - i, g = v - j, p = i * nr + j, q = p + nr; o[0] = this.A[i] + (this.A[i + 1] - this.A[i]) * f; const r0 = R[p] + (R[q] - R[p]) * f, r1 = R[p + 1] + (R[q + 1] - R[p + 1]) * f; o[1] = r0 + (r1 - r0) * g; }
  size(i, j, o) { const p = i * this.nr + j; o[0] = this.A[i + 1] - this.A[i]; o[1] = this.R[p + 1] - this.R[p]; }
}
export const plain = (A, B) => new Rows(A, B.length, (a, R, k) => { for (let j = 0; j < B.length; j++) R[k + j] = B[j]; });
export class Polar { // rings round (ca, cb): u runs clockwise along angle, v outwards along radius Q. G lists angles in descending order.
  constructor(ca, cb, G, Q) { G = G.map(g => -g); if (G[0] > G[G.length - 1]) G.reverse(); Object.assign(this, { ca, cb, G, Q, nc: G.length, nr: Q.length }); }
  find(A, x) { let l = 0, h = A.length - 1; while (h - l > 1) { const m = (l + h) >> 1; if (A[m] <= x) l = m; else h = m; } return l; }
  uv(a, b, o) { const G = this.G, Q = this.Q; let g = -Math.atan2(b - this.cb, a - this.ca); const mid = (G[0] + G[G.length - 1]) / 2; while (g < mid - Math.PI) g += 2 * Math.PI; while (g > mid + Math.PI) g -= 2 * Math.PI; const r = Math.hypot(a - this.ca, b - this.cb), i = this.find(G, g), j = this.find(Q, r); o[0] = i + (g - G[i]) / (G[i + 1] - G[i]); o[1] = j + (r - Q[j]) / (Q[j + 1] - Q[j]); }
  ab(u, v, o) { const G = this.G, Q = this.Q, i = Math.min(G.length - 2, Math.floor(u)), j = Math.min(Q.length - 2, Math.floor(v)), g = -(G[i] + (G[i + 1] - G[i]) * (u - i)), r = Q[j] + (Q[j + 1] - Q[j]) * (v - j); o[0] = this.ca + Math.cos(g) * r; o[1] = this.cb + Math.sin(g) * r; }
  size(i, j, o) { o[0] = (this.G[i + 1] - this.G[i]) * this.Q[j]; o[1] = this.Q[j + 1] - this.Q[j]; }
}
export const range = (a, b, d) => { const n = Math.max(1, Math.round((b - a) / d)), o = []; for (let i = 0; i <= n; i++) o.push(a + (b - a) * i / n); return o; };

// ---------------------------------------------------------------- trimming
const ex = new Float64Array(512), ey = new Float64Array(512), ei = new Int32Array(512), en = new Int32Array(512), ep = new Int32Array(512); let head = new Int32Array(0), gid = head, tog = new Uint8Array(0);
function tess(buf, n) { // small polygon (ex, ey, ei) into triangles, best ear first
  if (n < 3) return; if (n === 3) { buf.t(ei[0], ei[1], ei[2]); return; } for (let i = 0; i < n; i++) { en[i] = (i + 1) % n; ep[i] = (i + n - 1) % n; } let left = n, first = 0;
  while (left > 3) { let best = -1, bq = -1e9, i = first; for (let c = 0; c < left; c++, i = en[i]) { const a = ep[i], b = en[i], x0 = ex[i] - ex[a], y0 = ey[i] - ey[a], x1 = ex[b] - ex[i], y1 = ey[b] - ey[i], cr = x0 * y1 - y0 * x1; if (cr <= 1e-13) continue; const x2 = ex[b] - ex[a], y2 = ey[b] - ey[a], q = cr / (x0 * x0 + y0 * y0 + x1 * x1 + y1 * y1 + x2 * x2 + y2 * y2); if (q <= bq) continue; let ok = true;
      for (let j = en[b]; j !== a; j = en[j]) { const px = ex[j], py = ey[j]; if ((px - ex[a]) * y0 - (py - ey[a]) * x0 < 1e-12 && (px - ex[i]) * y1 - (py - ey[i]) * x1 < 1e-12 && (px - ex[b]) * -y2 + (py - ey[b]) * x2 < 1e-12) { ok = false; break; } } if (ok) { best = i; bq = q; } }
    if (best < 0) { let w = first, m = 1e9; for (let c = 0, j = first; c < left; c++, j = en[j]) { const a = ep[j], b = en[j], cr = Math.abs((ex[j] - ex[a]) * (ey[b] - ey[j]) - (ey[j] - ey[a]) * (ex[b] - ex[j])); if (cr < m) { m = cr; w = j; } } best = w; if (m > 1e-12) buf.t(ei[ep[w]], ei[w], ei[en[w]]); } else buf.t(ei[ep[best]], ei[best], ei[en[best]]);
    en[ep[best]] = en[best]; ep[en[best]] = ep[best]; first = en[best]; left--; }
  buf.t(ei[first], ei[en[first]], ei[en[en[first]]]);
}
// Fill polygons (outer counter-clockwise, holes clockwise) in chart `surf` using `grid` cells. Returns boundary loops [{ id, f }] for edge treatment.
export const hook = {}; // tests may set hook.fill to inspect every trimmed polygon
export function fill(buf, surf, loops, grid, L2 = 0) {
  if (hook.fill) hook.fill(loops, grid);
  const { nc, nr } = grid; if (head.length < nc * nr) { head = new Int32Array(nc * nr * 2).fill(-1); gid = new Int32Array(nc * nr * 2).fill(-1); tog = new Uint8Array(nc * nr * 2); } const v0 = buf.nv, i0 = buf.ni, o = [0, 0], RU = [], RV = [], RF = [], RC = [], LS = []; let lo = nc, hi = 0;
  for (const L of loops) { const n = L.length; if (n < 3) continue; const U = new Float64Array(n + 1), W = new Float64Array(n + 1); for (let k = 0; k < n; k++) { grid.uv(L[k][0], L[k][1], o); let u = Math.max(1e-5, Math.min(nc - 1 - 1e-5, o[0])), v = Math.max(1e-5, Math.min(nr - 1 - 1e-5, o[1])); if (Math.abs(u - Math.round(u)) < 2e-6) u += 5e-6; if (Math.abs(v - Math.round(v)) < 2e-6) v += 5e-6; U[k] = u; W[k] = v; } U[n] = U[0]; W[n] = W[0]; const st = RU.length; LS.push(st);
    for (let k = 0; k < n; k++) { // walk the edge: exact where it crosses a column, straight in between
      const q = L[(k + 1) % n], a0 = L[k][0], b0 = L[k][1], da = q[0] - a0, db = q[1] - b0, u1 = U[k + 1], v1 = W[k + 1], f = L[k][2] | 0, u00 = U[k], v00 = W[k], up = u1 > u00, i0 = up ? Math.ceil(u00) : Math.floor(u00), i1 = up ? Math.floor(u1) : Math.ceil(u1), du = u1 - u00; let pu = u00, pv = v00, pb = b0; RU.push(pu); RV.push(pv); RF.push(f);
      const go = (u, v, b) => { const j0 = Math.ceil(Math.min(v, pv)), j1 = Math.floor(Math.max(v, pv)), d = v > pv ? 1 : -1; let i = -1, g0 = 0, g1 = 0; if (grid.R) { i = Math.min(nc - 2, Math.floor((u + pu) / 2)); g0 = pu - i; g1 = u - i; } for (let c = j0; c <= j1; c++) { const j = d > 0 ? c : j1 + j0 - c; let t; if (i >= 0) { const r0 = grid.R[i * nr + j], dr = grid.R[(i + 1) * nr + j] - r0; t = (r0 + dr * g0 - pb) / (b - pb - dr * (g1 - g0)); t = t > 0 ? t < 1 ? t : 1 : 0; } else t = (j - pv) / (v - pv); let x = pu + (u - pu) * t; if (Math.abs(x - Math.round(x)) < 1e-9) x += u > pu ? 1e-8 : -1e-8; RU.push(x); RV.push(j); RF.push(f); } pu = u; pv = v; pb = b; };
      if (Math.abs(du) > 1e-9) for (let i = i0; up ? i <= i1 : i >= i1; i += up ? 1 : -1) { let v, b = 0; if (grid.R) { b = b0 + db * Math.max(0, Math.min(1, (grid.A[i] - a0) / (da || 1e-12))); v = grid.vAt(i, b); } else v = v00 + (v1 - v00) * (i - u00) / du; v = Math.max(1e-5, Math.min(nr - 1 - 1e-5, v)); if (Math.abs(v - Math.round(v)) < 1e-7) v += 3e-7; go(i, v, b); RU.push(i); RV.push(v); RF.push(f); }
      go(u1, v1, q[1]); } }
  if (!LS.length) return []; LS.push(RU.length); const CS = [], CE = [], CL = [], CN = [], used = [];
  for (let l = 0; l < LS.length - 1; l++) { const a = LS[l], b = LS[l + 1], n = b - a; for (let k = a; k < b; k++) { const m = k + 1 < b ? k + 1 : a, i = Math.floor((RU[k] + RU[m]) / 2), j = Math.floor((RV[k] + RV[m]) / 2); RC.push(i * nr + j); const h = j + 0.5; if ((RV[k] < h) !== (RV[m] < h)) tog[i * nr + j] ^= 1; if (i < lo) lo = i; if (i > hi) hi = i; }
    let s = -1; for (let k = 0; k < n; k++) if (RC[a + k] !== RC[a + (k + n - 1) % n]) { s = k; break; } if (s < 0) { tog[RC[a]] = 0; continue; }
    for (let c = 0, k = s; c < n;) { const cell = RC[a + k]; let e = k, m = 0; while (m < n && RC[a + e] === cell) { e = (e + 1) % n; m++; } CS.push(a + k); CE.push(a + e); CL.push(l); CN.push(head[cell]); if (head[cell] < 0) used.push(cell); head[cell] = CS.length - 1; c += m; k = e; } }
  const vid = new Int32Array(RU.length), put = (u, v) => { grid.ab(u, v, o); const H = surf.at(o[0], o[1]); return buf.v(H[0], H[1], H[2] - L2, H[3], H[4], H[5]); }; for (let k = 0; k < RU.length; k++) vid[k] = put(RU[k], RV[k]);
  const corner = (i, j) => { const k = i * nr + j; let g = gid[k]; if (g < 0) { g = gid[k] = put(i, j); gl.push(k); } return g; }, gl = [];
  const per = (k, i, j) => { const u = RU[k] - i, v = RV[k] - j; return v === 0 ? u : u === 1 ? 1 + v : v === 1 ? 3 - u : u === 0 ? 4 - v : v < 1e-7 ? u : u > 1 - 1e-7 ? 1 + v : v > 1 - 1e-7 ? 3 - u : 4 - v; }, sz = [0, 0], done = new Uint8Array(CS.length);
  for (const cell of used) { const j = cell % nr, i = (cell - j) / nr; grid.size(i, j, sz);
    for (let c0 = head[cell]; c0 >= 0; c0 = CN[c0]) { if (done[c0]) continue; let c = c0, n = 0; const add = (id, u, v) => { if (n < 500) { ei[n] = id; ex[n] = (u - i) * sz[0]; ey[n] = (v - j) * sz[1]; n++; } };
      do { done[c] = 1; const a = LS[CL[c]], b = LS[CL[c] + 1]; for (let k = CS[c]; ; k = k + 1 < b ? k + 1 : a) { add(vid[k], RU[k], RV[k]); if (k === CE[c]) break; } const w = per(CE[c], i, j); let bd = 9, bn = c0; for (let d = head[cell]; d >= 0; d = CN[d]) if (!done[d] || d === c0) { let g = per(CS[d], i, j) - w; if (g < 0) g += 4; if (g < bd) { bd = g; bn = d; } } for (let g = Math.floor(w) + 1; g < w + bd; g++) { const h = g % 4, ci = i + (h === 1 || h === 2 ? 1 : 0), cj = j + (h >= 2 ? 1 : 0); add(corner(ci, cj), ci, cj); } c = bn; } while (c !== c0); tess(buf, n); } }
  for (let j = 0; j < nr - 1; j++) { let p = 0; for (let i = lo; i <= hi; i++) { const k = i * nr + j; if (head[k] >= 0) { p ^= tog[k]; continue; } if (p) { const a = corner(i, j), b = corner(i + 1, j), c = corner(i + 1, j + 1), d = corner(i, j + 1), P = buf.P, q = (m, n) => { const x = P[m * 3] - P[n * 3], y = P[m * 3 + 1] - P[n * 3 + 1], z = P[m * 3 + 2] - P[n * 3 + 2]; return x * x + y * y + z * z; }; if (q(a, c) <= q(b, d) * 1.02) buf.q(a, b, c, d); else buf.q(b, c, d, a); } } } // split along the shorter diagonal
  for (const c of used) { head[c] = -1; tog[c] = 0; } for (const k of gl) gid[k] = -1;
  // Face outwards: compare a few triangles with their vertex normals.
  const { P, N, I } = buf; let vote = 0; for (let t = i0, c = 0; t < buf.ni && c < 24; t += 3, c++) { const a = I[t] * 3, b = I[t + 1] * 3, d = I[t + 2] * 3, x0 = P[b] - P[a], y0 = P[b + 1] - P[a + 1], z0 = P[b + 2] - P[a + 2], x1 = P[d] - P[a], y1 = P[d + 1] - P[a + 1], z1 = P[d + 2] - P[a + 2]; vote += Math.sign((y0 * z1 - z0 * y1) * N[a] + (z0 * x1 - x0 * z1) * N[a + 1] + (x0 * y1 - y0 * x1) * N[a + 2]); }
  const flip = vote < 0; if (flip) for (let t = i0; t < buf.ni; t += 3) { const x = I[t + 1]; I[t + 1] = I[t + 2]; I[t + 2] = x; }
  const R = []; for (let l = 0; l < LS.length - 1; l++) { const a = LS[l], n = LS[l + 1] - a, id = new Int32Array(n), f = new Uint8Array(n); for (let k = 0; k < n; k++) { id[k] = vid[a + k]; f[k] = RF[a + k]; } R.push({ id, f, flip }); } return R;
}

// Dress the edges of a filled panel. `styles[flag]` is a list of rows [outwards, along normal, normal's outward part, normal's upward part, material or -1 for that of the panel, -2 for the same in the shade of a gap].
const _b = new Float64Array(3);
function outward(buf, r, i, o = _b) { // unit vector in the surface, square to the edge, pointing away from the panel
  const n = r.id.length, P = buf.P, N = buf.N, c = r.id[i] * 3; let a = i, b = i, k = 0; do { a = (a + n - 1) % n; k++; } while (k < 3 && Math.abs(P[r.id[a] * 3] - P[c]) + Math.abs(P[r.id[a] * 3 + 1] - P[c + 1]) + Math.abs(P[r.id[a] * 3 + 2] - P[c + 2]) < 1e-4); k = 0; do { b = (b + 1) % n; k++; } while (k < 3 && Math.abs(P[r.id[b] * 3] - P[c]) + Math.abs(P[r.id[b] * 3 + 1] - P[c + 1]) + Math.abs(P[r.id[b] * 3 + 2] - P[c + 2]) < 1e-4);
  a = r.id[a] * 3; b = r.id[b] * 3; let x0 = P[c] - P[a], y0 = P[c + 1] - P[a + 1], z0 = P[c + 2] - P[a + 2], x1 = P[b] - P[c], y1 = P[b + 1] - P[c + 1], z1 = P[b + 2] - P[c + 2]; const l0 = Math.hypot(x0, y0, z0) || 1, l1 = Math.hypot(x1, y1, z1) || 1, tx = x0 / l0 + x1 / l1, ty = y0 / l0 + y1 / l1, tz = z0 / l0 + z1 / l1, nx = N[c], ny = N[c + 1], nz = N[c + 2]; let bx = ty * nz - tz * ny, by = tz * nx - tx * nz, bz = tx * ny - ty * nx; const s = (r.flip ? -1 : 1) / (Math.hypot(bx, by, bz) || 1), co = Math.max(0.35, Math.hypot(tx, ty, tz) / 2); o[0] = bx * s; o[1] = by * s; o[2] = bz * s; return Math.min(1.6, 1 / co);
}
export function dress(buf, loops, styles) {
  for (const r of loops) { const n = r.id.length, prev = { f: -1, ring: null }; let first = null, ff = -1; const make = (i, st) => { const k = outward(buf, r, i), bx = _b[0], by = _b[1], bz = _b[2], c = r.id[i] * 3, P = buf.P, N = buf.N, px = P[c], py = P[c + 1], pz = P[c + 2], nx = N[c], ny = N[c + 1], nz = N[c + 2], m0 = buf.M[r.id[i]], out = []; for (const w of st) { const a = w[0] * k, h = w[1], u = w[2], v = w[3]; buf.m = w[4] === -2 ? inGap(m0) : w[4] < 0 ? m0 : w[4]; const id = buf.v(px + bx * a + nx * h, py + by * a + ny * h, pz + bz * a + nz * h, bx * u + nx * v, by * u + ny * v, bz * u + nz * v); out.push(id); } return out; };
    for (let i = 0; i < n; i++) { const st = styles[r.f[i]]; if (!st) { prev.f = -1; continue; } const i1 = (i + 1) % n, A = prev.f === r.f[i] ? prev.ring : make(i, st); if (i === 0) { first = A; ff = r.f[0]; } const B = i1 === 0 && ff === r.f[i] && first ? first : make(i1, st); let a = r.id[i], b = r.id[i1]; for (let k = 0; k < st.length; k++) { if (!st[k][5]) { if (r.flip) buf.q(b, B[k], A[k], a); else buf.q(a, A[k], B[k], b); } a = A[k]; b = B[k]; } prev.f = r.f[i]; prev.ring = B; } }
}
// A ribbon that follows a boundary loop: rows are [inwards from the edge, along normal, normal's inward part, normal's upward part, material].
export function ribbon(buf, loops, rows, pick = null) {
  for (const r of loops) { const n = r.id.length; let A = null, first = null; const make = i => { const k = outward(buf, r, i), bx = -_b[0], by = -_b[1], bz = -_b[2], c = r.id[i] * 3, px = buf.P[c], py = buf.P[c + 1], pz = buf.P[c + 2], nx = buf.N[c], ny = buf.N[c + 1], nz = buf.N[c + 2]; return rows.map(w => { buf.m = w[4]; const a = w[0] * k, h = w[1]; return buf.v(px + bx * a + nx * h, py + by * a + ny * h, pz + bz * a + nz * h, bx * w[2] + nx * w[3], by * w[2] + ny * w[3], bz * w[2] + nz * w[3]); }); };
    for (let i = 0; i < n; i++) { if (pick && !pick(r.f[i])) { A = null; continue; } const i1 = (i + 1) % n; A ??= make(i); if (i === 0) first = A; const B = i1 === 0 && first ? first : make(i1); for (let k = 0; k < rows.length - 1; k++) { if (rows[k + 1][5]) continue; if (r.flip) buf.q(A[k], A[k + 1], B[k + 1], B[k]); else buf.q(B[k], B[k + 1], A[k + 1], A[k]); } A = B; } }
}

// ---------------------------------------------------------------- small parts
// Regular grid of points with normals from neighbours. `wrapU` closes the first direction. Outward is d/du x d/dv unless flipped.
export function sheet(buf, nu, nv, fn, { wrapU = false, flip = false } = {}) {
  const n0 = buf.nv, X = new Float64Array(nu * nv * 3); for (let i = 0; i < nu; i++) for (let j = 0; j < nv; j++) { const p = fn(i, j), k = (i * nv + j) * 3; X[k] = p[0]; X[k + 1] = p[1]; X[k + 2] = p[2]; }
  const sg = flip ? -1 : 1; for (let i = 0; i < nu; i++) for (let j = 0; j < nv; j++) { const a = (wrapU ? (i + nu - 1) % nu : Math.max(0, i - 1)) * nv + j, b = (wrapU ? (i + 1) % nu : Math.min(nu - 1, i + 1)) * nv + j, c = i * nv + Math.max(0, j - 1), d = i * nv + Math.min(nv - 1, j + 1), k = (i * nv + j) * 3; const ux = X[b * 3] - X[a * 3], uy = X[b * 3 + 1] - X[a * 3 + 1], uz = X[b * 3 + 2] - X[a * 3 + 2], vx = X[d * 3] - X[c * 3], vy = X[d * 3 + 1] - X[c * 3 + 1], vz = X[d * 3 + 2] - X[c * 3 + 2]; let x = (uy * vz - uz * vy) * sg, y = (uz * vx - ux * vz) * sg, z = (ux * vy - uy * vx) * sg; const l = Math.hypot(x, y, z); if (l < 1e-14) { x = 0; y = 1; z = 0; } else { x /= l; y /= l; z /= l; } buf.v(X[k], X[k + 1], X[k + 2], x, y, z); }
  const m = wrapU ? nu : nu - 1; for (let i = 0; i < m; i++) for (let j = 0; j < nv - 1; j++) { const a = n0 + i * nv + j, b = n0 + ((i + 1) % nu) * nv + j; if (flip) buf.q(a, a + 1, b + 1, b); else buf.q(a, b, b + 1, a + 1); }
}
// Revolve [[along, radius, smooth?], ...] about the x axis. A point repeated twice makes a hard edge. `mats` optionally names the material of each point.
export function spin(buf, prof, seg, { x = 0, y = 0, z = 0, mats = null, a0 = 0, arc = Math.PI * 2 } = {}) {
  const n = prof.length, N = []; for (let i = 0; i < n; i++) { let nx = 0, nr = 0; const e = (a, b) => { const dx = prof[b][0] - prof[a][0], dr = prof[b][1] - prof[a][1], l = Math.hypot(dx, dr); if (l > 1e-7) { nx += -dr / l; nr += dx / l; } }; if (i) e(i - 1, i); if (i < n - 1) e(i, i + 1); const l = Math.hypot(nx, nr) || 1; N.push([nx / l, nr / l]); }
  const base = buf.nv, full = arc > 6.28; for (let j = 0; j <= seg; j++) { const a = a0 + arc * j / seg, c = Math.cos(a), s = Math.sin(a); for (let i = 0; i < n; i++) { if (mats) buf.m = mats[i]; buf.v(x + prof[i][0], y + prof[i][1] * s, z + prof[i][1] * c, N[i][0], N[i][1] * s, N[i][1] * c); } }
  for (let j = 0; j < seg; j++) for (let i = 0; i < n - 1; i++) { if (Math.abs(prof[i][0] - prof[i + 1][0]) + Math.abs(prof[i][1] - prof[i + 1][1]) < 1e-7) continue; const a = base + j * n + i, b = a + n; if (prof[i][1] > 1e-6) buf.t(a, a + 1, b); if (prof[i + 1][1] > 1e-6) buf.t(a + 1, b + 1, b); }
}
export function box(buf, cx, cy, cz, w, h, d, r = 0, seg = 1) { // rounded box
  const H = [w / 2, h / 2, d / 2], C = [cx, cy, cz]; r = Math.min(r, H[0] * 0.98, H[1] * 0.98, H[2] * 0.98); const n = r > 0 ? seg * 2 + 2 : 2, ax = [[0, 1, 2], [0, 2, 1], [1, 2, 0]];
  const line = e => { if (r <= 0) return [[-e, -0], [e, 0]]; const o = []; for (let i = 0; i <= seg; i++) o.push([-(e - r), Math.tan((i / seg - 1) * Math.PI / 4)]); for (let i = 0; i <= seg; i++) o.push([e - r, Math.tan(i / seg * Math.PI / 4)]); return o; };
  for (const [a, b, k] of ax) for (const s of [1, -1]) { const A = line(H[a]), B = line(H[b]), id = []; for (let j = 0; j < n; j++) for (let i = 0; i < n; i++) { const q = [0, 0, 0], g = [0, 0, 0]; if (r > 0) { g[a] = A[i][1]; g[b] = B[j][1]; g[k] = s; const l = Math.hypot(...g); q[a] = A[i][0] + g[a] / l * r; q[b] = B[j][0] + g[b] / l * r; q[k] = s * (H[k] - r) + g[k] / l * r; g[0] /= l; g[1] /= l; g[2] /= l; } else { q[a] = A[i][0]; q[b] = B[j][0]; q[k] = s * H[k]; g[k] = s; } id.push(buf.v(q[0] + C[0], q[1] + C[1], q[2] + C[2], g[0], g[1], g[2])); } const w0 = ((a + 1) % 3 === b) === (s > 0); for (let j = 0; j < n - 1; j++) for (let i = 0; i < n - 1; i++) { const p = id[j * n + i], t = id[j * n + i + 1], u = id[(j + 1) * n + i], v = id[(j + 1) * n + i + 1]; if (w0) buf.q(p, t, v, u); else buf.q(p, u, v, t); } }
}
// Sweep a closed section [[right, up], ...] along points; `up` is a vector or one per point. Ends are capped.
export function sweep(buf, sec, path, up = [0, 1, 0], { caps = true, scale = null, hard = false, loop = false } = {}) {
  const n = path.length, m = sec.length, F = []; let ar = 0; for (let i = 0; i < m; i++) { const p = sec[i], q = sec[(i + 1) % m]; ar += p[0] * q[1] - q[0] * p[1]; } if (ar < 0) sec = sec.slice().reverse();
  for (let i = 0; i < n; i++) { const a = path[loop ? (i + n - 1) % n : Math.max(0, i - 1)], b = path[loop ? (i + 1) % n : Math.min(n - 1, i + 1)], u = Array.isArray(up[0]) ? up[i] : up; let tx = b[0] - a[0], ty = b[1] - a[1], tz = b[2] - a[2]; const l = Math.hypot(tx, ty, tz) || 1; tx /= l; ty /= l; tz /= l; let rx = ty * u[2] - tz * u[1], ry = tz * u[0] - tx * u[2], rz = tx * u[1] - ty * u[0]; const k = Math.hypot(rx, ry, rz) || 1; rx /= k; ry /= k; rz /= k; F.push([rx, ry, rz, ry * tz - rz * ty, rz * tx - rx * tz, rx * ty - ry * tx, tx, ty, tz]); }
  const nn = []; for (let j = 0; j < m; j++) { const a = sec[(j + m - 1) % m], p = sec[j], b = sec[(j + 1) % m], n0 = [p[1] - a[1], a[0] - p[0]], n1 = [b[1] - p[1], p[0] - b[0]], l0 = Math.hypot(...n0) || 1, l1 = Math.hypot(...n1) || 1; n0[0] /= l0; n0[1] /= l0; n1[0] /= l1; n1[1] /= l1; const sm = !hard && n0[0] * n1[0] + n0[1] * n1[1] > 0.55; if (sm) { const x = n0[0] + n1[0], y = n0[1] + n1[1], l = Math.hypot(x, y); nn.push([[x / l, y / l], [x / l, y / l]]); } else nn.push([n0, n1]); }
  const base = buf.nv; for (let i = 0; i < n; i++) { const f = F[i], p = path[i], sc = scale ? scale[i] : 1; for (let j = 0; j < m; j++) for (let h = 0; h < 2; h++) { const x = sec[j][0] * sc, y = sec[j][1] * sc, q = nn[j][h]; buf.v(p[0] + f[0] * x + f[3] * y, p[1] + f[1] * x + f[4] * y, p[2] + f[2] * x + f[5] * y, f[0] * q[0] + f[3] * q[1], f[1] * q[0] + f[4] * q[1], f[2] * q[0] + f[5] * q[1]); } }
  for (let i = 0; i < (loop ? n : n - 1); i++) for (let j = 0; j < m; j++) { const a = base + i * m * 2 + j * 2 + 1, b = base + i * m * 2 + ((j + 1) % m) * 2, c = base + ((i + 1) % n) * m * 2 + ((j + 1) % m) * 2, d = base + ((i + 1) % n) * m * 2 + j * 2 + 1; buf.q(a, d, c, b); }
  if (caps && !loop) for (const [i, s] of [[0, -1], [n - 1, 1]]) { const f = F[i], p = path[i], sc = scale ? scale[i] : 1, id = sec.map(q => buf.v(p[0] + f[0] * q[0] * sc + f[3] * q[1] * sc, p[1] + f[1] * q[0] * sc + f[4] * q[1] * sc, p[2] + f[2] * q[0] * sc + f[5] * q[1] * sc, f[6] * s, f[7] * s, f[8] * s)); for (let j = 1; j < m - 1; j++) if (s > 0) buf.t(id[0], id[j + 1], id[j]); else buf.t(id[0], id[j], id[j + 1]); }
}
export const circle = (r, n, sx = 1, sy = 1) => Array.from({ length: n }, (_, i) => [Math.cos(i / n * Math.PI * 2) * r * sx, Math.sin(i / n * Math.PI * 2) * r * sy]);
export const tube = (buf, path, r, seg = 6, up = [0, 1, 0], opt = {}) => sweep(buf, circle(r, seg), path, up, opt);
