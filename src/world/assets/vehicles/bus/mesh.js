// Vertex buffers for the buses: a material, a brightness and a place on the lettering sheet for every vertex, 16-bit normals because 8-bit ones make reflections on paint wobble.
// Trimming, sweeping and turning come from the cars (../../cars/mesh.js); those tools only use v, t, q, room, m and the arrays P, N, M, I.
import * as THREE from 'three';
import { KIND } from '../../../kit.js';
import { fill, plain, range, dress as strips, box as solid } from '../../cars/mesh.js';
export { E, area, reverse, ccw, inside, bool, sub, and, inset, simplify, shrink, bounds, plain, range, fill, sheet, spin, sweep, circle } from '../../cars/mesh.js';

const MATS = [], byKey = new Map();
// Number of a surface. `cd`: for LAMP, brightness by night in candela per square metre. `lux`: for INTERIOR, the light falling on it by night (see inside.js).
export function mat({ color = '#888888', rough = 0.6, metal = 0, kind = 'PLAIN', aux = 0, tint = 0, cd = 0 }) {
  if (cd) aux = Math.sqrt(cd / 50000); if (kind === 'LAMP') metal = Math.max(metal, 5 / 255);
  const key = [color, rough, metal, kind, aux, tint].join(); let id = byKey.get(key); if (id !== undefined) return id; const n = parseInt(color.slice(1), 16);
  id = MATS.length; MATS.push({ c: [(n >> 16) & 255, (n >> 8) & 255, n & 255, Math.round(tint * 255)], m: [Math.round(rough * 255), Math.round(metal * 255), KIND[kind], Math.min(255, Math.round(aux * 255))] }); byKey.set(key, id); return id;
}
const BRIGHT = Float32Array.from({ length: 256 }, (_, s) => (s / 128) ** (1 / 2.2)); // brightness is counted in linear light, colours are stored as sRGB

const WARM = [0.13, 0.03, -0.16]; // takes the blue of the open sky out of surfaces that face up inside a vehicle, and the yellow of the ground out of ceilings: W 0 … 89 cooler (0 not at all), 90 … 255 warmer
export const hue = w => w < 0 ? Math.round(-w * 88) + 1 : Math.round(90 + Math.min(1, w) * 165);

export class Buf {
  constructor(nv = 4096, ni = 16384) { this.nv = 0; this.ni = 0; this.P = new Float32Array(nv * 3); this.N = new Float32Array(nv * 3); this.M = new Uint16Array(nv); this.S = new Uint8Array(nv); this.W = new Uint8Array(nv); this.I = new Uint32Array(ni); this.D = []; this.m = 0; this.s = 128; this.slim = false; } // slim: for the jointed buses, which are half as long again: tubes with one side less, rings with one point less in their corners, small boxes with sharp edges
  room(v, i) {
    if (this.nv + v > this.M.length) { const n = Math.max(this.M.length * 2, this.nv + v); for (const [k, c, A] of [['P', 3, Float32Array], ['N', 3, Float32Array], ['M', 1, Uint16Array], ['S', 1, Uint8Array], ['W', 1, Uint8Array]]) { const a = new A(n * c); a.set(this[k]); this[k] = a; } }
    if (this.ni + i > this.I.length) { const a = new Uint32Array(Math.max(this.I.length * 2, this.ni + i)); a.set(this.I); this.I = a; }
  }
  v(x, y, z, nx, ny, nz) { if (this.nv >= this.M.length) this.room(1, 0); const k = this.nv++, j = k * 3, P = this.P, N = this.N; P[j] = x; P[j + 1] = y; P[j + 2] = z; N[j] = nx; N[j + 1] = ny; N[j + 2] = nz; this.M[k] = this.m; this.S[k] = this.s; return k; }
  t(a, b, c) { if (this.ni + 3 > this.I.length) this.room(0, 3); const I = this.I; let n = this.ni; I[n++] = a; I[n++] = b; I[n++] = c; this.ni = n; }
  q(a, b, c, d) { this.t(a, b, c); this.t(a, c, d); }
  uv(k, u, v, w = 0) { this.D.push([k, u, v, w]); return k; } // w 0: on the lettering sheet, -1: only coordinates (signs)
  use(m, s = 128) { this.m = m; this.s = s; return this; }
  // Copy another buffer in through the rows of a 3 x 4 matrix [xx xy xz tx, yx …]; mirrored ones are turned the right way round.
  add(o, M) {
    this.room(o.nv, o.ni); const b = this.nv, P = this.P, N = this.N, n3 = o.nv * 3;
    if (!M) { P.set(o.P.subarray(0, n3), b * 3); N.set(o.N.subarray(0, n3), b * 3); } else { const [a0, a1, a2, a3, b0, b1, b2, b3, c0, c1, c2, c3] = M; for (let i = 0, j = b * 3; i < n3; i += 3, j += 3) { const x = o.P[i], y = o.P[i + 1], z = o.P[i + 2], u = o.N[i], v = o.N[i + 1], w = o.N[i + 2]; P[j] = a0 * x + a1 * y + a2 * z + a3; P[j + 1] = b0 * x + b1 * y + b2 * z + b3; P[j + 2] = c0 * x + c1 * y + c2 * z + c3; N[j] = a0 * u + a1 * v + a2 * w; N[j + 1] = b0 * u + b1 * v + b2 * w; N[j + 2] = c0 * u + c1 * v + c2 * w; } }
    this.M.set(o.M.subarray(0, o.nv), b); this.S.set(o.S.subarray(0, o.nv), b); this.W.set(o.W.subarray(0, o.nv), b); const det = M ? M[0] * (M[5] * M[10] - M[6] * M[9]) - M[1] * (M[4] * M[10] - M[6] * M[8]) + M[2] * (M[4] * M[9] - M[5] * M[8]) : 1, I = this.I, J = o.I; let n = this.ni;
    if (det > 0) for (let i = 0; i < o.ni; i++) I[n++] = J[i] + b; else for (let i = 0; i < o.ni; i += 3) { I[n++] = J[i] + b; I[n++] = J[i + 2] + b; I[n++] = J[i + 1] + b; }
    this.ni = n; this.nv += o.nv; for (const d of o.D) this.D.push([d[0] + b, d[1], d[2], d[3]]); return this;
  }
  mirror(o) { return this.add(o, [-1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1, 0]); }
  get tris() { return this.ni / 3; }
  // Glass is drawn on its own, over the finished picture.
  parts() {
    const G = MATS.map(m => m.m[2] === KIND.GLASS), { I, M, ni } = this, A = new Uint32Array(ni), B = new Uint32Array(ni); let a = 0, b = 0; for (let i = 0; i < ni; i += 3) if (G[M[I[i]]]) { B[b++] = I[i]; B[b++] = I[i + 1]; B[b++] = I[i + 2]; } else { A[a++] = I[i]; A[a++] = I[i + 1]; A[a++] = I[i + 2]; }
    return { solid: this.geometry(A.subarray(0, a)), glass: b ? this.geometry(B.subarray(0, b)) : null };
  }
  geometry(I) {
    const map = new Int32Array(this.nv).fill(-1), take = new Uint32Array(this.nv); let n = 0; for (let i = 0; i < I.length; i++) { const k = I[i]; if (map[k] < 0) { map[k] = n; take[n++] = k; } }
    const g = new THREE.BufferGeometry(), P = new Float32Array(n * 3), N = new Int16Array(n * 4), C = new Uint8Array(n * 4), A = new Uint8Array(n * 4), U = new Int16Array(n * 4), X = n > 65535 ? new Uint32Array(I.length) : new Uint16Array(I.length); for (let i = 0; i < I.length; i++) X[i] = map[I[i]];
    for (let i = 0; i < n; i++) { const j = take[i] * 3, k = i * 4, x = this.N[j], y = this.N[j + 1], z = this.N[j + 2], l = 32767 / (Math.sqrt(x * x + y * y + z * z) || 1), m = MATS[this.M[take[i]]], s = BRIGHT[this.S[take[i]]]; P[i * 3] = this.P[j]; P[i * 3 + 1] = this.P[j + 1]; P[i * 3 + 2] = this.P[j + 2]; N[k] = x * l; N[k + 1] = y * l; N[k + 2] = z * l; const W = this.W[take[i]], w = W < 90 ? -W / 89 : (W - 90) / 165; for (let c = 0; c < 3; c++) C[k + c] = Math.min(255, m.c[c] * s * (1 + w * WARM[c])); C[k + 3] = m.c[3]; for (let c = 0; c < 4; c++) A[k + c] = m.m[c]; U[k + 2] = -32767; }
    for (const [v, a, b, w] of this.D) { const k = map[v] * 4; if (k < 0) continue; U[k] = a * 32767; U[k + 1] = b * 32767; U[k + 2] = w * 32767; }
    for (const [k, a, c, norm] of [['position', P, 3, false], ['normal', N, 4, true], ['aCol', C, 4, true], ['aMat', A, 4, false], ['aUv', U, 4, true]]) g.setAttribute(k, new THREE.BufferAttribute(a, c, norm)); g.setIndex(new THREE.BufferAttribute(X, 1)); g.computeBoundingSphere(); g.computeBoundingBox(); return g;
  }
}

// ---------------------------------------------------------------- edges and tubes
// Strips along the edge of a filled loop. Where the material changes the strip gets vertices of its own, otherwise the new colour would fade in from the edge.
const CRISP = new WeakMap(), crisp = S => { let c = CRISP.get(S); if (c) return c; c = {}; for (const k in S) { const o = []; let m = -1, p = [0, 0]; for (const w of S[k]) { if (w[4] !== m) o.push([p[0], p[1], w[2], w[3], w[4], true]); o.push(w); m = w[4]; p = w; } c[k] = o; } CRISP.set(S, c); return c; };
export const dress = (buf, loops, styles) => strips(buf, loops, crisp(styles));
export const box = (b, x, y, z, w, h, d, r = 0, seg = 1) => solid(b, x, y, z, w, h, d, b.slim && r < 0.013 ? 0 : r, seg);
// Round bar along a path, shaded round however few sides it has. `scale`: thickness at each point.
export function tube(buf, path, r, seg = 6, up = null, { caps = true, scale = null, loop = false } = {}) {
  if (buf.slim && seg > 4) seg--; const n = path.length, unit = (a, b) => { const x = b[0] - a[0], y = b[1] - a[1], z = b[2] - a[2], l = Math.hypot(x, y, z) || 1; return [x / l, y / l, z / l]; }, T = path.map((p, i) => { const a = i > 0 ? path[i - 1] : loop ? path[n - 1] : null, c = i < n - 1 ? path[i + 1] : loop ? path[0] : null, u = a && unit(a, p), v = c && unit(p, c); if (!u) return v; if (!v) return u; const x = u[0] + v[0], y = u[1] + v[1], z = u[2] + v[2], l = Math.hypot(x, y, z) || 1; return [x / l, y / l, z / l]; });
  const t0 = T[0], ok = up && Math.abs(up[0] * t0[0] + up[1] * t0[1] + up[2] * t0[2]) < 0.95 * Math.hypot(...up); let R = ok ? up.slice() : Math.abs(t0[1]) < 0.9 ? [0, 1, 0] : [1, 0, 0], first; const turnTo = t => { const d = R[0] * t[0] + R[1] * t[1] + R[2] * t[2], x = R[0] - t[0] * d, y = R[1] - t[1] * d, z = R[2] - t[2] * d, l = Math.hypot(x, y, z) || 1; R = [x / l, y / l, z / l]; }, base = buf.nv; buf.room(n * seg + 2 * seg, n * seg * 6 + seg * 6);
  for (let i = 0; i < n; i++) { const t = T[i], p = path[i], q = r * (scale ? scale[i] : 1); turnTo(t); first ??= R; const ux = t[1] * R[2] - t[2] * R[1], uy = t[2] * R[0] - t[0] * R[2], uz = t[0] * R[1] - t[1] * R[0]; for (let j = 0; j < seg; j++) { const w = j / seg * Math.PI * 2, c = Math.cos(w), s = Math.sin(w), x = R[0] * c + ux * s, y = R[1] * c + uy * s, z = R[2] * c + uz * s; buf.v(p[0] + x * q, p[1] + y * q, p[2] + z * q, x, y, z); } }
  const join = (a, c, k) => { for (let j = 0; j < seg; j++) { const j1 = (j + 1) % seg; buf.q(a + j, a + j1, c + (j1 + k) % seg, c + (j + k) % seg); } }; for (let i = 0; i < n - 1; i++) join(base + i * seg, base + (i + 1) * seg, 0);
  if (loop) { turnTo(t0); const ux = t0[1] * first[2] - t0[2] * first[1], uy = t0[2] * first[0] - t0[0] * first[2], uz = t0[0] * first[1] - t0[1] * first[0], w = Math.atan2(R[0] * ux + R[1] * uy + R[2] * uz, R[0] * first[0] + R[1] * first[1] + R[2] * first[2]); join(base + (n - 1) * seg, base, ((Math.round(w / Math.PI / 2 * seg) % seg) + seg) % seg); return; }
  if (caps) for (const [i, s] of [[0, -1], [n - 1, 1]]) { const t = T[i], id = []; for (let j = 0; j < seg; j++) { const k = (base + i * seg + j) * 3; id.push(buf.v(buf.P[k], buf.P[k + 1], buf.P[k + 2], t[0] * s, t[1] * s, t[2] * s)); } for (let j = 1; j < seg - 1; j++) if (s > 0) buf.t(id[0], id[j], id[j + 1]); else buf.t(id[0], id[j + 1], id[j]); }
}

// A line with its corners rounded: every point may carry its own distance from the corner at which the bend begins.
export const bend = (P, r0 = 0.03, n = 2) => { const o = [P[0].slice(0, 3)]; for (let i = 1; i < P.length - 1; i++) { const p = P[i], u = [0, 1, 2].map(k => P[i - 1][k] - p[k]), w = [0, 1, 2].map(k => P[i + 1][k] - p[k]), lu = Math.hypot(...u), lw = Math.hypot(...w), r = p[3] ?? r0, d = Math.min(r, lu * 0.49, lw * 0.49); for (let k = 0; k <= n; k++) { const t = k / n; o.push([0, 1, 2].map(j => p[j] + u[j] / lu * d * (1 - t) ** 2 + w[j] / lw * d * t * t)); } } o.push(P.at(-1).slice(0, 3)); return o; };

// ---------------------------------------------------------------- outlines in a chart, and rings along them
// Rounded polygon from corners [a, b, radius, shrinking of the radius, pieces when near], counter-clockwise, moved inwards by d. All outlines of the same corners have the same number of points, so that rings of them can be joined. Returns points [a, b, inward a, inward b].
export function outline(C, d = 0, seg = 4) {
  const n = C.length, out = []; for (let i = 0; i < n; i++) {
    const p = C[i], a = C[(i + n - 1) % n], b = C[(i + 1) % n]; let ux = p[0] - a[0], uy = p[1] - a[1], vx = b[0] - p[0], vy = b[1] - p[1]; const lu = Math.hypot(ux, uy), lv = Math.hypot(vx, vy); ux /= lu; uy /= lu; vx /= lv; vy /= lv; const n0x = -uy, n0y = ux, n1x = -vy, n1y = vx, k = 1 / (1 + n0x * n1x + n0y * n1y), th = Math.atan2(ux * vy - uy * vx, ux * vx + uy * vy), r = th < 0 ? -Math.max((p[2] ?? 0) + d * (p[3] ?? 1), 0.0015) : Math.max((p[2] ?? 0) - d * (p[3] ?? 1), 0.0015) /* a corner that turns inwards has its circle on the other side */, px = p[0] + (n0x + n1x) * k * d, py = p[1] + (n0y + n1y) * k * d, cx = px + (n0x + n1x) * k * r, cy = py + (n0y + n1y) * k * r, m = seg >= 4 ? p[4] ?? seg : seg;
    for (let j = 0; j <= m; j++) { const w = th * j / m, c = Math.cos(w), s = Math.sin(w), x = n0x * c - n0y * s, y = n0x * s + n0y * c; out.push([cx - x * r, cy - y * r, x, y]); }
  } return out;
}
// Closed smooth curve through points [a, b], as a loop of about n points per stretch.
export function spline(P, n = 4) { const m = P.length, o = []; for (let i = 0; i < m; i++) { const a = P[(i + m - 1) % m], b = P[i], c = P[(i + 1) % m], d = P[(i + 2) % m], t0 = 0, t1 = t0 + Math.sqrt(Math.hypot(b[0] - a[0], b[1] - a[1])) + 1e-6, t2 = t1 + Math.sqrt(Math.hypot(c[0] - b[0], c[1] - b[1])) + 1e-6, t3 = t2 + Math.sqrt(Math.hypot(d[0] - c[0], d[1] - c[1])) + 1e-6; for (let k = 0; k < n; k++) { const t = t1 + (t2 - t1) * k / n, q = [0, 1].map(j => { const A1 = (a[j] * (t1 - t) + b[j] * (t - t0)) / (t1 - t0), A2 = (b[j] * (t2 - t) + c[j] * (t - t1)) / (t2 - t1), A3 = (c[j] * (t3 - t) + d[j] * (t - t2)) / (t3 - t2), B1 = (A1 * (t2 - t) + A2 * (t - t0)) / (t2 - t0), B2 = (A2 * (t3 - t) + A3 * (t - t1)) / (t3 - t1); return (B1 * (t2 - t) + B2 * (t - t1)) / (t2 - t1); }); o.push([q[0], q[1], 0]); } } return o; }
// Outline for ring() from any smooth counter-clockwise loop: every point moves along its own normal.
export const along = L => { const n = L.length, N = L.map((p, i) => { const a = L[(i + n - 1) % n], b = L[(i + 1) % n], x = b[0] - a[0], y = b[1] - a[1], l = Math.hypot(x, y) || 1; return [-y / l, x / l]; }); return d => L.map((p, i) => [p[0] + N[i][0] * d, p[1] + N[i][1] * d, N[i][0], N[i][1]]); };
// The corners themselves moved inwards by d, radii shrinking with them.
export const moved = (C, d) => C.map((p, i) => { const n = C.length, a = C[(i + n - 1) % n], b = C[(i + 1) % n]; let ux = p[0] - a[0], uy = p[1] - a[1], vx = b[0] - p[0], vy = b[1] - p[1]; const lu = Math.hypot(ux, uy), lv = Math.hypot(vx, vy); ux /= lu; uy /= lu; vx /= lv; vy /= lv; const k = d / (1 + ux * vx + uy * vy); return [p[0] - (uy + vy) * k, p[1] + (ux + vx) * k, Math.max(0.004, (p[2] ?? 0) - d)]; });
export const rect = (a0, a1, b0, b1, r = 0) => [[a0, b0, r], [a1, b0, r], [a1, b1, r], [a0, b1, r]];
export const poly = (L, f = 0) => L.map(p => [p[0], p[1], f]);
const _e = 1e-3; // Directions of the chart lines in space, [ax ay az, bx by bz], unit length.
export function frame(S, a, b) { if (S.frame) return S.frame(a, b); const d = (da, db) => { const p = S.at(a + da, b + db), x = p[0], y = p[1], z = p[2], q = S.at(a - da, b - db), u = [x - q[0], y - q[1], z - q[2]], l = Math.hypot(...u) || 1; return u.map(v => v / l); }; return [...d(_e, 0), ...d(0, _e)]; }
// Band of rings along an outline: rows [inwards, height above the surface, inward part of the normal, its upward part, material, brightness]. Two rows at one place make an edge.
export function ring(buf, S, C, rows, seg = 4) {
  if (buf.slim && seg > 2 && !(C[0]?.length > 4)) seg--; const at = typeof C === 'function' ? C : d => outline(C, d, seg), L = rows.map(w => at(w[0])), n = L[0].length, F = [], id = []; let sg = 0;
  for (let j = 0; j < n; j++) F.push(frame(S, L[0][j][0], L[0][j][1]));
  rows.forEach((w, k) => { buf.m = w[4]; buf.s = w[5] ?? 128; id.push(L[k].map((p, j) => { const H = S.at(p[0], p[1]), f = F[j], ix = f[0] * p[2] + f[3] * p[3], iy = f[1] * p[2] + f[4] * p[3], iz = f[2] * p[2] + f[5] * p[3], [x, y, z, nx, ny, nz] = H; if (!sg) { const c0 = f[1] * f[5] - f[2] * f[4], c1 = f[2] * f[3] - f[0] * f[5], c2 = f[0] * f[4] - f[1] * f[3]; sg = c0 * nx + c1 * ny + c2 * nz > 0 ? 1 : -1; } return buf.v(x + nx * w[1], y + ny * w[1], z + nz * w[1], ix * w[2] + nx * w[3], iy * w[2] + ny * w[3], iz * w[2] + nz * w[3]); })); });
  for (let k = 0; k < rows.length - 1; k++) { if (Math.abs(rows[k][0] - rows[k + 1][0]) + Math.abs(rows[k][1] - rows[k + 1][1]) < 1e-6) continue; const B = id[k + 1]; let A = id[k]; if (rows[k][4] !== rows[k + 1][4]) { buf.m = rows[k + 1][4]; buf.s = rows[k][5] ?? 128; A = A.map(q => { const j = q * 3; return buf.v(buf.P[j], buf.P[j + 1], buf.P[j + 2], buf.N[j], buf.N[j + 1], buf.N[j + 2]); }); } for (let j = 0; j < n; j++) { const i = (j + 1) % n; if (sg > 0) buf.q(A[j], A[i], B[i], B[j]); else buf.q(A[j], B[j], B[i], A[i]); } }
  buf.s = 128; return id;
}
// The same surface, raised by h.
export const lift = (S, h) => ({ ...S, frame: S.frame, at(a, b) { const H = S.at(a, b); H[0] += H[3] * h; H[1] += H[4] * h; H[2] += H[5] * h; return H; } });
const steps = (a, b, d) => range(a, b, d);
// Fill loops [[a, b, flag], …] on a chart with a grid of about da x db.
export function flatFill(buf, S, loops, da = 0.3, db = 0.3) { if (!loops.length) return []; let a0 = 1e9, a1 = -1e9, b0 = 1e9, b1 = -1e9; for (const L of loops) for (const p of L) { a0 = Math.min(a0, p[0]); a1 = Math.max(a1, p[0]); b0 = Math.min(b0, p[1]); b1 = Math.max(b1, p[1]); } const e = 1e-3, A = steps(a0 - e, a1 + e, da); let B = steps(b0 - e, b1 + e, db); if (A.length === 2 && B.length === 2) { if (a1 - a0 > b1 - b0) A.splice(1, 0, mixd(a0, a1, 0.4987)); else B = [B[0], mixd(b0, b1, 0.4987), B[1]]; } return fill(buf, S, loops, cross(A, B, loops)); }
// A grid with a line through every loop: fill() loses loops that lie inside one single cell.
export function cross(A, B, loops) { A = [...A]; B = [...B]; for (const L of loops) { let a0 = 1e9, a1 = -1e9, b0 = 1e9, b1 = -1e9; for (const p of L) { a0 = Math.min(a0, p[0]); a1 = Math.max(a1, p[0]); b0 = Math.min(b0, p[1]); b1 = Math.max(b1, p[1]); } if (A.some(a => a > a0 + 1e-6 && a < a1 - 1e-6) || B.some(b => b > b0 + 1e-6 && b < b1 - 1e-6)) continue; if (a1 - a0 > b1 - b0) { A.push(mixd(a0, a1, 0.4987)); A.sort((x, y) => x - y); } else { B.push(mixd(b0, b1, 0.4987)); B.sort((x, y) => x - y); } } return plain(A, B); }
// Lettering or a sign on a chart: a rectangle whose left end is at a0 (as read), bottom at b0. R: rectangle on the sheet, or null for plain 0…1 coordinates.
export function label(buf, S, a0, a1, b0, b1, R, { nu = 1, nv = 1, w = R ? 0 : -1 } = {}) {
  if (R?.figs) { const n = R.figs.length, s = (a1 - a0) / n; R.figs.forEach((d, i) => label(buf, S, a0 + s * i, a0 + s * (i + 1), b0, b1, { u0: R.u0 + d * R.du, u1: R.u0 + (d + 1) * R.du, v0: R.v0, v1: R.v1 }, { w: -((n - 1 - i) * 10 + d + 1) / 100 })); return; } // a fleet number (letters.js)
  const id = []; for (let j = 0; j <= nv; j++) for (let i = 0; i <= nu; i++) { const u = i / nu, v = j / nv, H = S.at(a0 + (a1 - a0) * u, b0 + (b1 - b0) * v), k = buf.v(H[0], H[1], H[2], H[3], H[4], H[5]); buf.uv(k, R ? R.u0 + (R.u1 - R.u0) * u : u, R ? R.v0 + (R.v1 - R.v0) * v : v, w); id.push(k); }
  for (let j = 0; j < nv; j++) for (let i = 0; i < nu; i++) { const a = id[j * (nu + 1) + i], b = a + 1, c = a + nu + 1, d = c + 1; face(buf, a, b, d); face(buf, a, d, c); }
}
// A triangle turned so that it faces the way its normals point.
// Punched sheet behind an opening: the picture of its holes laid side by side, 30 cm wide and 7.5 cm high (da and db in the chart's own measure).
export function wire(b, S, a0, a1, y0, y1, R, da = 0.30, db = 0.075) { for (let y = y0; y < y1 - 1e-6; y += db) for (let a = a0; a < a1 - 1e-6; a += da) { const c = Math.min(a1, a + da), d = Math.min(y1, y + db); label(b, S, a, c, y, d, { u0: R.u0, u1: mixd(R.u0, R.u1, (c - a) / da), v0: R.v0, v1: mixd(R.v0, R.v1, (d - y) / db), layer: R.layer }); } }
export function face(buf, a, b, c) { const { P, N } = buf, i = a * 3, j = b * 3, k = c * 3, x0 = P[j] - P[i], y0 = P[j + 1] - P[i + 1], z0 = P[j + 2] - P[i + 2], x1 = P[k] - P[i], y1 = P[k + 1] - P[i + 1], z1 = P[k + 2] - P[i + 2]; if ((y0 * z1 - z0 * y1) * (N[i] + N[j] + N[k]) + (z0 * x1 - x0 * z1) * (N[i + 1] + N[j + 1] + N[k + 1]) + (x0 * y1 - y0 * x1) * (N[i + 2] + N[j + 2] + N[k + 2]) >= 0) buf.t(a, b, c); else buf.t(a, c, b); }

// ---------------------------------------------------------------- simple solids
// A section [[x, y, material?], …] drawn along z through the places in Z; its outside lies on the right when walking along it. Corners sharper than `crease` stay sharp. sg -1 mirrors it to the other side.
export function drawn(buf, sec, Z, { sg = 1, crease = 0.7, m = buf.m, loop = false, caps = false } = {}) {
  const n = sec.length, N = [], last = loop ? n : n - 1, dir = i => { const p = sec[i % n], q = sec[(i + 1) % n], x = q[1] - p[1], y = p[0] - q[0], l = Math.hypot(x, y) || 1; return [x / l, y / l]; };
  for (let i = 0; i < last; i++) { const e = dir(i), p = i > 0 || loop ? dir((i + n - 1) % n) : null, q = i < last - 1 || loop ? dir((i + 1) % n) : null, mix = o => { if (!o || o[0] * e[0] + o[1] * e[1] < crease) return e; const x = o[0] + e[0], y = o[1] + e[1], l = Math.hypot(x, y); return [x / l, y / l]; }; N.push([mix(p), mix(q)]); }
  for (let i = 0; i < last; i++) { const p = sec[i], q = sec[(i + 1) % n]; buf.m = p[2] ?? m; let a = -1, b = -1; for (const z of Z) { const c = buf.v(p[0] * sg, p[1], z, N[i][0][0] * sg, N[i][0][1], 0), d = buf.v(q[0] * sg, q[1], z, N[i][1][0] * sg, N[i][1][1], 0); if (a >= 0) { if (sg > 0) buf.q(a, b, d, c); else buf.q(a, c, d, b); } a = c; b = d; } }
  if (caps) for (const [z, s] of [[Z[0], -1], [Z.at(-1), 1]]) { buf.m = m; const id = sec.map(p => buf.v(p[0] * sg, p[1], z, 0, 0, s)); for (let j = 1; j < n - 1; j++) face(buf, id[0], id[j], id[j + 1]); }
}
export const deg = Math.PI / 180, mixd = (a, b, t) => a + (b - a) * t, clamp = (x, a = 0, b = 1) => x < a ? a : x > b ? b : x, smooth = (a, b, x) => { const t = clamp((x - a) / (b - a)); return t * t * (3 - 2 * t); };
// Piecewise curve through points [x, y], monotone and smooth.
export function curve(K) {
  const n = K.length, D = [], M = new Float64Array(n); for (let i = 0; i < n - 1; i++) D.push((K[i + 1][1] - K[i][1]) / (K[i + 1][0] - K[i][0])); M[0] = D[0]; M[n - 1] = D[n - 2]; for (let i = 1; i < n - 1; i++) M[i] = D[i - 1] * D[i] <= 0 ? 0 : 2 / (1 / D[i - 1] + 1 / D[i]);
  return x => { if (x <= K[0][0]) return K[0][1] + M[0] * (x - K[0][0]); if (x >= K[n - 1][0]) return K[n - 1][1] + M[n - 1] * (x - K[n - 1][0]); let i = 0; while (x > K[i + 1][0]) i++; const h = K[i + 1][0] - K[i][0], t = (x - K[i][0]) / h, u = 1 - t; return u * u * (1 + 2 * t) * K[i][1] + t * t * (3 - 2 * t) * K[i + 1][1] + h * (t * u * u * M[i] - t * t * u * M[i + 1]); };
}
