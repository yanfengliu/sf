// Shared parts for street furniture: a faster Mesher with pipes, lathes, sheets and raised lettering, one packed art sheet, and the level-of-detail baker.
import * as THREE from 'three';
import { Mesher, KIND } from '../../kit.js'; import { decal } from '../../decals.js'; import { layout } from './type.js';

export const PI = Math.PI, TAU = PI * 2, clamp = (x, a = 0, b = 1) => x < a ? a : x > b ? b : x, lerp = (a, b, t) => a + (b - a) * t, smooth = (a, b, x) => { const t = clamp((x - a) / (b - a)); return t * t * (3 - 2 * t); };
export const rng = s => () => (s = (s * 16807) % 2147483647) / 2147483647;
const h3 = (x, y, z) => { let n = Math.imul(x, 374761393) ^ Math.imul(y, 668265263) ^ Math.imul(z, 2147483647 ^ 1274126177); n = Math.imul(n ^ (n >>> 13), 1274126177); return ((n ^ (n >>> 16)) >>> 0) / 4294967295; };
export function noise(x, y, z) { const i = Math.floor(x), j = Math.floor(y), k = Math.floor(z); let u = x - i, v = y - j, w = z - k; u = u * u * (3 - 2 * u); v = v * v * (3 - 2 * v); w = w * w * (3 - 2 * w); return lerp(lerp(lerp(h3(i, j, k), h3(i + 1, j, k), u), lerp(h3(i, j + 1, k), h3(i + 1, j + 1, k), u), v), lerp(lerp(h3(i, j, k + 1), h3(i + 1, j, k + 1), u), lerp(h3(i, j + 1, k + 1), h3(i + 1, j + 1, k + 1), u), v), w); }

// ---- outlines and paths
export const ngon = (n, r, rot = 0) => Array.from({ length: n }, (_, i) => [Math.cos(rot + i / n * TAU) * r, Math.sin(rot + i / n * TAU) * r]);
export const octagon = s => { const a = s / 2, b = a * Math.tan(PI / 8); return [[a, -b], [a, b], [b, a], [-b, a], [-a, b], [-a, -b], [-b, -a], [b, -a]]; };
export function rrect(w, h, r, n = 4) { if (!n) return [[w / 2, -h / 2], [w / 2, h / 2], [-w / 2, h / 2], [-w / 2, -h / 2]]; const o = [], x = w / 2 - r, y = h / 2 - r; for (const [cx, cy, a] of [[x, -y, -PI / 2], [x, y, 0], [-x, y, PI / 2], [-x, -y, PI]]) for (let i = 0; i <= n; i++) { const t = a + i / n * PI / 2; o.push([cx + Math.cos(t) * r, cy + Math.sin(t) * r]); } return o; }
export function diamond(s, r = 0.04, n = 3) { const o = [], R = s / Math.SQRT2 - r * Math.SQRT2; for (let k = 0; k < 4; k++) { const a = k * PI / 2; for (let i = 0; i <= n; i++) { const t = a - PI / 4 + i / n * PI / 2; o.push([Math.cos(a) * R + Math.cos(t) * r, Math.sin(a) * R + Math.sin(t) * r]); } } return o; }
const sub = (a, b) => [a[0] - b[0], a[1] - b[1], a[2] - b[2]], len = a => Math.hypot(a[0], a[1], a[2]), mad = (a, b, t) => [a[0] + b[0] * t, a[1] + b[1] * t, a[2] + b[2] * t], nrm = a => { const l = len(a) || 1; return [a[0] / l, a[1] / l, a[2] / l]; }, dot = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2];
export const vec = { sub, len, mad, nrm, dot, cross: (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]] };
// Round the corners of a 3D polyline with radius R.
export function bend(pts, R, n = 6) {
  const out = [pts[0]]; for (let i = 1; i < pts.length - 1; i++) {
    const b = pts[i], ua = sub(pts[i - 1], b), va = sub(pts[i + 1], b), la = len(ua), lb = len(va), u = nrm(ua), v = nrm(va), c = clamp(dot(u, v), -1, 1), th = Math.acos(c); if (th > PI - 0.02 || th < 0.02) { out.push(b); continue; }
    const tn = Math.tan(th / 2), d = Math.min((Array.isArray(R) ? R[i - 1] : R) / tn, la * 0.49, lb * 0.49), r = d * tn, m = nrm([u[0] + v[0], u[1] + v[1], u[2] + v[2]]), o = mad(b, m, r / Math.sin(th / 2)), e = sub(mad(b, u, d), o), f = sub(mad(b, v, d), o), ph = PI - th;
    for (let k = 0; k <= n; k++) { const t = k / n, p = Math.sin((1 - t) * ph) / Math.sin(ph), q = Math.sin(t * ph) / Math.sin(ph); out.push([o[0] + e[0] * p + f[0] * q, o[1] + e[1] * p + f[1] * q, o[2] + e[2] * p + f[2] * q]); }
  } out.push(pts[pts.length - 1]); return out;
}
export const curve = (fn, n) => Array.from({ length: n + 1 }, (_, i) => fn(i / n));
// One chain link round the point c: long axis d, half length l, half width w across u.
export const link = (c, d, u, l, w, n = 7) => curve(t => { const g = t * TAU, s = Math.sin(g); return mad(mad(c, d, Math.cos(g) * l), u, Math.sign(s) * Math.abs(s) ** 0.55 * w); }, n);
// The n points of an outline that keep its shape best, for far levels.
export const thin = (p, n) => { const keep = [0, p.length - 1]; while (keep.length < Math.min(n, p.length)) { let best = -1, far = -1; for (let s = 0; s < keep.length - 1; s++) { const a = p[keep[s]], b = p[keep[s + 1]], dx = b[0] - a[0], dy = b[1] - a[1], l = Math.hypot(dx, dy) || 1; for (let i = keep[s] + 1; i < keep[s + 1]; i++) { const d = Math.abs((p[i][0] - a[0]) * dy - (p[i][1] - a[1]) * dx) / l; if (d > far) { far = d; best = i; } } } if (best < 0) break; keep.push(best); keep.sort((a, b) => a - b); } return keep.map(i => p[i]); };
export const hang = (a, b, sag, n = 8) => curve(t => [lerp(a[0], b[0], t), lerp(a[1], b[1], t) - 4 * sag * t * (1 - t), lerp(a[2], b[2], t)], n);

// ---- mesher
// Points and triangles go straight into typed arrays. Builds run one after another, so they pass one set along that has already grown to size.
const fresh = () => ({ P: new Float32Array(24576), N: new Int8Array(32768), C: new Uint8Array(32768), M: new Uint8Array(32768), U: new Float32Array(24576), I: new Uint32Array(49152) }), more = a => { const b = new a.constructor(a.length * 2); b.set(a); return b; };
let spare = null; const COL = new Map(), rgb = c => { let o = COL.get(c); if (!o) { const n = parseInt(c.slice(1), 16); COL.set(c, o = [n >> 16, (n >> 8) & 255, n & 255]); } return o; };
function geometry(P, N, C, M, U, I) {
  const g = new THREE.BufferGeometry(), set = (k, a, n, norm) => g.setAttribute(k, new THREE.BufferAttribute(a, n, norm)); set('position', P, 3); set('normal', N, 4, true); set('aCol', C, 4, true); set('aMat', M, 4, false); set('aUv', U, 3); g.setIndex(new THREE.BufferAttribute(I, 1));
  let a = 1e9, b = 1e9, c = 1e9, d = -1e9, e = -1e9, f = -1e9, r = 0; const n = P.length; for (let i = 0; i < n; i += 3) { const x = P[i], y = P[i + 1], z = P[i + 2]; if (x < a) a = x; if (x > d) d = x; if (y < b) b = y; if (y > e) e = y; if (z < c) c = z; if (z > f) f = z; }
  const X = (a + d) / 2, Y = (b + e) / 2, Z = (c + f) / 2; for (let i = 0; i < n; i += 3) { const x = P[i] - X, y = P[i + 1] - Y, z = P[i + 2] - Z, q = x * x + y * y + z * z; if (q > r) r = q; }
  g.boundingBox = new THREE.Box3(new THREE.Vector3(a, b, c), new THREE.Vector3(d, e, f)); g.boundingSphere = new THREE.Sphere(new THREE.Vector3(X, Y, Z), Math.sqrt(r)); return g;
}
const WHEEL = new Map(), wheel = n => { let o = WHEEL.get(n); if (!o) { o = new Float64Array(n * 2 + 2); for (let j = 0; j <= n; j++) { o[j * 2] = Math.cos(j / n * TAU); o[j * 2 + 1] = Math.sin(j / n * TAU); } WHEEL.set(n, o); } return o; }; // cosine and sine round a circle
export class Kit extends Mesher {
  constructor(q = 0) { super(); this.q = q; this.fx = null; this.o3 = [0, 0, 0]; this.n = 0; this.ni = 0; this.id = new Int32Array(24); this.b = spare || fresh(); spare = null; }
  get count() { return this.n; }
  get tris() { return this.ni / 3; }
  use({ color = '#888888', rough = 0.6, metal = 0, kind = 'PLAIN', aux = 0, tint = 0, decal = null, thru = false, tone = null } = {}) {
    if (kind === 'GLASS') this.hasGlass = true; const c = rgb(color); this.s = { c: [c[0], c[1], c[2], Math.round(tint * 255)], m: [Math.round(rough * 255), tone ?? Math.round(metal * 255), KIND[kind], Math.round(Math.min(1, aux) * 255)], decal, thru }; return this;
  }
  v(x, y, z, nx, ny, nz, u = 0, v = 0) {
    const i = this.n++, p = i * 3, q = i * 4, e = this.m.elements, f = this.nm.elements, s = this.s, c = s.c, m = s.m, d = s.decal, B = this.b; if (q + 4 > B.C.length) for (const k of ['P', 'N', 'C', 'M', 'U']) B[k] = more(B[k]); const { P, N, C, M, U } = B;
    let a = f[0] * nx + f[3] * ny + f[6] * nz, b = f[1] * nx + f[4] * ny + f[7] * nz, g = f[2] * nx + f[5] * ny + f[8] * nz; const l = 1 / (Math.sqrt(a * a + b * b + g * g) || 1); a *= l; b *= l; g *= l;
    const X = P[p] = e[0] * x + e[4] * y + e[8] * z + e[12], Y = P[p + 1] = e[1] * x + e[5] * y + e[9] * z + e[13], Z = P[p + 2] = e[2] * x + e[6] * y + e[10] * z + e[14]; N[q] = Math.round(a * 127); N[q + 1] = Math.round(b * 127); N[q + 2] = Math.round(g * 127); N[q + 3] = 0;
    if (this.fx && (!d || s.thru)) { const o = this.o3; o[0] = c[0]; o[1] = c[1]; o[2] = c[2]; this.fx(o, X, Y, Z, a, b, g); C[q] = clamp(o[0], 0, 255); C[q + 1] = clamp(o[1], 0, 255); C[q + 2] = clamp(o[2], 0, 255); } else { C[q] = c[0]; C[q + 1] = c[1]; C[q + 2] = c[2]; } C[q + 3] = c[3];
    M[q] = m[0]; M[q + 1] = m[1]; M[q + 2] = m[2]; M[q + 3] = m[3]; if (d) { U[p] = d.u0 + (d.u1 - d.u0) * u; U[p + 1] = d.v0 + (d.v1 - d.v0) * v; U[p + 2] = d.layer ?? 0; } else { U[p] = u; U[p + 1] = v; U[p + 2] = -1; } return i;
  }
  vert(p, n, u = 0, v = 0) { const a = Array.isArray(p), b = Array.isArray(n); return this.v(a ? p[0] : p.x, a ? p[1] : p.y, a ? p[2] : p.z, b ? n[0] : n.x, b ? n[1] : n.y, b ? n[2] : n.z, u, v); }
  face(a, b, c) { const B = this.b, i = this.ni; if (i + 3 > B.I.length) B.I = more(B.I); const I = B.I; I[i] = a; if (this.flip) { I[i + 1] = c; I[i + 2] = b; } else { I[i + 1] = b; I[i + 2] = c; } this.ni = i + 3; }
  q4(a, b, c, d) { this.face(a, b, c); this.face(a, c, d); }
  // Runs fn in a moved, turned (radians, YXZ order) and scaled frame, like the base class but without making objects.
  at({ p, r, s = 1 }, fn) {
    const e = this.m.elements, f = this.nm.elements, a0 = e[0], a1 = e[1], a2 = e[2], b0 = e[4], b1 = e[5], b2 = e[6], c0 = e[8], c1 = e[9], c2 = e[10], d0 = e[12], d1 = e[13], d2 = e[14], fl = this.flip; if (p) { const [x, y, z] = p; e[12] = a0 * x + b0 * y + c0 * z + d0; e[13] = a1 * x + b1 * y + c1 * z + d1; e[14] = a2 * x + b2 * y + c2 * z + d2; }
    if (!r && s === 1) { fn(this); e[12] = d0; e[13] = d1; e[14] = d2; return this; }
    const [rx, ry, rz] = r || [0, 0, 0], one = typeof s === 'number', sx = one ? s : s[0], sy = one ? s : s[1], sz = one ? s : s[2], A = Math.cos(rx), B = Math.sin(rx), C = Math.cos(ry), D = Math.sin(ry), E = Math.cos(rz), F = Math.sin(rz), t0 = (C * E + D * F * B) * sx, t1 = A * F * sx, t2 = (C * F * B - D * E) * sx, u0 = (D * E * B - C * F) * sy, u1 = A * E * sy, u2 = (D * F + C * E * B) * sy, v0 = A * D * sz, v1 = -B * sz, v2 = A * C * sz;
    const x0 = a0 * t0 + b0 * t1 + c0 * t2, x1 = a1 * t0 + b1 * t1 + c1 * t2, x2 = a2 * t0 + b2 * t1 + c2 * t2, y0 = a0 * u0 + b0 * u1 + c0 * u2, y1 = a1 * u0 + b1 * u1 + c1 * u2, y2 = a2 * u0 + b2 * u1 + c2 * u2, z0 = a0 * v0 + b0 * v1 + c0 * v2, z1 = a1 * v0 + b1 * v1 + c1 * v2, z2 = a2 * v0 + b2 * v1 + c2 * v2; e[0] = x0; e[1] = x1; e[2] = x2; e[4] = y0; e[5] = y1; e[6] = y2; e[8] = z0; e[9] = z1; e[10] = z2;
    const n0 = y1 * z2 - y2 * z1, n1 = y2 * z0 - y0 * z2, n2 = y0 * z1 - y1 * z0, neg = x0 * n0 + x1 * n1 + x2 * n2 < 0, g = neg ? -1 : 1, g0 = f[0], g1 = f[1], g2 = f[2], g3 = f[3], g4 = f[4], g5 = f[5], g6 = f[6], g7 = f[7], g8 = f[8]; this.flip = neg;
    f[0] = n0 * g; f[1] = n1 * g; f[2] = n2 * g; f[3] = (z1 * x2 - z2 * x1) * g; f[4] = (z2 * x0 - z0 * x2) * g; f[5] = (z0 * x1 - z1 * x0) * g; f[6] = (x1 * y2 - x2 * y1) * g; f[7] = (x2 * y0 - x0 * y2) * g; f[8] = (x0 * y1 - x1 * y0) * g; fn(this);
    e[0] = a0; e[1] = a1; e[2] = a2; e[4] = b0; e[5] = b1; e[6] = b2; e[8] = c0; e[9] = c1; e[10] = c2; e[12] = d0; e[13] = d1; e[14] = d2; f[0] = g0; f[1] = g1; f[2] = g2; f[3] = g3; f[4] = g4; f[5] = g5; f[6] = g6; f[7] = g7; f[8] = g8; this.flip = fl; return this;
  }
  build() { const n = this.n, B = this.b, I = B.I.subarray(0, this.ni), g = geometry(B.P.slice(0, n * 3), B.N.slice(0, n * 4), B.C.slice(0, n * 4), B.M.slice(0, n * 4), B.U.slice(0, n * 3), n > 65535 ? new Uint32Array(I) : new Uint16Array(I)); spare = B; this.b = null; return g; }
  // Clear glass apart from the rest, since it is drawn in a pass of its own.
  parts() {
    const B = this.b, out = [false, true].map(want => {
      const map = new Int32Array(this.n).fill(-1), from = [], I = []; for (let i = 0; i < this.ni; i += 3) { if ((B.M[B.I[i] * 4 + 2] === KIND.GLASS) !== want) continue; for (let j = 0; j < 3; j++) { const v = B.I[i + j]; if (map[v] < 0) map[v] = from.push(v) - 1; I.push(map[v]); } }
      const n = from.length; if (!n) return null; const take = (a, w) => { const o = new a.constructor(n * w); for (let k = 0; k < n; k++) for (let j = 0; j < w; j++) o[k * w + j] = a[from[k] * w + j]; return o; }; return geometry(take(B.P, 3), take(B.N, 4), take(B.C, 4), take(B.M, 4), take(B.U, 3), n > 65535 ? new Uint32Array(I) : new Uint16Array(I));
    }); spare = B; this.b = null; return { solid: out[0], glass: out[1] };
  }

  // Box centred on x, y, z. With a bevel b the faces stay flat and only the thin edge strips turn, which reads as a rounded edge for 44 triangles. `edge` recolours those strips (worn paint).
  bx(w, h, d, x = 0, y = 0, z = 0, b = 0, { edge = null, skip = '' } = {}) {
    const X = w / 2, Y = h / 2, Z = d / 2; b = Math.min(b, X * 0.96, Y * 0.96, Z * 0.96); const xi = X - b, yi = Y - b, zi = Z - b, id = this.id, s0 = this.s, g = (a, i, j, k) => id[a * 8 + (i > 0 ? 4 : 0) + (j > 0 ? 2 : 0) + (k > 0 ? 1 : 0)];
    const mk = () => { let n = 0; for (let i = -1; i < 2; i += 2) for (let j = -1; j < 2; j += 2) for (let k = -1; k < 2; k += 2, n++) { id[n] = this.v(x + i * X, y + j * yi, z + k * zi, i, 0, 0, i > 0 ? (1 - k) / 2 : (1 + k) / 2, (1 + j) / 2); id[n + 8] = this.v(x + i * xi, y + j * Y, z + k * zi, 0, j, 0, (1 + i) / 2, (1 - k * j) / 2); id[n + 16] = this.v(x + i * xi, y + j * yi, z + k * Z, 0, 0, k, k > 0 ? (1 + i) / 2 : (1 - i) / 2, (1 + j) / 2); } }; mk();
    for (let s = -1; s < 2; s += 2) { const t = s < 0 ? '-' : '+'; if (!skip || !skip.includes(t + 'x')) this.q4(g(0, s, -1, s), g(0, s, -1, -s), g(0, s, 1, -s), g(0, s, 1, s)); if (!skip || !skip.includes(t + 'y')) this.q4(g(1, -1, s, s), g(1, 1, s, s), g(1, 1, s, -s), g(1, -1, s, -s)); if (!skip || !skip.includes(t + 'z')) this.q4(g(2, -s, -1, s), g(2, s, -1, s), g(2, s, 1, s), g(2, -s, 1, s)); }
    if (b > 0) {
      if (edge) { this.use(edge); mk(); }
      for (let i = -1; i < 2; i += 2) for (let j = -1; j < 2; j += 2) { // strips along z, x and y
        const w1 = i * j > 0, a1 = g(0, i, j, -1), b1 = g(0, i, j, 1), c1 = g(1, i, j, 1), d1 = g(1, i, j, -1); if (w1) this.q4(a1, d1, c1, b1); else this.q4(a1, b1, c1, d1);
        const a2 = g(1, -1, i, j), b2 = g(1, 1, i, j), c2 = g(2, 1, i, j), d2 = g(2, -1, i, j); if (w1) this.q4(a2, d2, c2, b2); else this.q4(a2, b2, c2, d2);
        const a3 = g(0, i, -1, j), b3 = g(0, i, 1, j), c3 = g(2, i, 1, j), d3 = g(2, i, -1, j); if (w1) this.q4(a3, b3, c3, d3); else this.q4(a3, d3, c3, b3);
        for (let k = -1; k < 2; k += 2) { const p = g(0, i, j, k), q = g(1, i, j, k), r = g(2, i, j, k); if (i * j * k > 0) this.face(p, q, r); else this.face(p, r, q); }
      }
      if (edge) this.s = s0;
    } return this;
  }
  // Sawn timber lying along x, size L by h by d, with the grain picture running along it. Every call takes a different piece of the picture, which is `wide` metres across and 1.45 m long.
  plank(L, h, d, b = 0.004, grain = null, { ends = null } = {}) {
    this.cut = ((this.cut || 0) * 7 + 3) % 97; this.bx(L, h, d, 0, 0, 0, b); if (!grain) return this; const s0 = this.s, X = L / 2 - b, U = this.cut / 97, e = 0.0004, n = Math.max(1, Math.round(L / 1.45)), run = Math.min(1, L / n / 1.45), V0 = ((U * 7.3) % 1) * (1 - run), wide = grain.wide || 1; let i = 0;
    for (const [w, off, N] of [[h, d / 2, [0, 0, 1]], [h, d / 2, [0, 0, -1]], [d, h / 2, [0, 1, 0]], [d, h / 2, [0, -1, 0]]]) { const span = clamp(w / wide, 0.05, 1), u0 = ((U + i++ * 0.23) % 1) * (1 - span), y = w / 2 - b, o = off + e, vert = N[1] !== 0, sg = vert ? N[1] : N[2]; this.s = { ...s0, thru: true, decal: { ...part(grain, u0, u0 + span, V0, V0 + run) } };
      for (let j = 0; j < n; j++) { const x0 = -X + 2 * X * j / n, x1 = -X + 2 * X * (j + 1) / n, f = j % 2, P = (x, t, u, v) => vert ? this.v(x, o * sg, -t * sg, 0, sg, 0, u, v) : this.v(x, t * sg, o * sg, 0, 0, sg, u, v); this.q4(P(x0, -y, 0, f ? 1 : 0), P(x1, -y, 0, f ? 0 : 1), P(x1, y, 1, f ? 0 : 1), P(x0, y, 1, f ? 1 : 0)); } }
    this.s = s0; return this;
  }
  // Round pipe along a path. r may be a number, a [start, end] pair or a function of 0..1. The frame is carried along so bends never twist.
  pipe(path, r, seg = 8, { caps = true, dome = false, squash = 1, loop = false } = {}) { // loop: the path ends where it began
    const n = path.length, R = typeof r === 'function' ? r : Array.isArray(r) ? t => lerp(r[0], r[1], t) : () => r, cs = wheel(seg); let N = null, first = -1; const frames = [];
    for (let i = 0; i < n; i++) {
      const T = nrm(loop && (i === 0 || i === n - 1) ? sub(path[1], path[n - 2]) : sub(path[Math.min(n - 1, i + 1)], path[Math.max(0, i - 1)])); if (!N) { const up = Math.abs(T[1]) < 0.9 ? [0, 1, 0] : [1, 0, 0]; N = up; } N = nrm(mad(N, T, -dot(N, T))); const B = vec.cross(T, N), p = path[i], k = R(n > 1 ? i / (n - 1) : 0); frames.push([p, T, N, B, k]);
      for (let j = 0; j <= seg; j++) { const c = cs[j * 2] * squash, s = cs[j * 2 + 1], x = N[0] * c + B[0] * s, y = N[1] * c + B[1] * s, z = N[2] * c + B[2] * s; const id = this.v(p[0] + x * k, p[1] + y * k, p[2] + z * k, x, y, z, j / seg, i / (n - 1)); if (first < 0) first = id; }
    }
    for (let i = 0; i < n - 1; i++) for (let j = 0; j < seg; j++) { const a = first + i * (seg + 1) + j, c = a + seg + 1; this.face(a, a + 1, c + 1); this.face(a, c + 1, c); }
    if (caps && !loop) for (const [f, s] of [[frames[0], -1], [frames[n - 1], 1]]) { const [p, T, N, B, k] = f; if (k < 1e-5) continue; if (dome) { let prev = null; for (let i = 0; i <= 2; i++) { const e = i / 2 * PI / 2, row = []; for (let j = 0; j <= seg; j++) { const a = j / seg * TAU, c = Math.cos(a) * Math.cos(e), q = Math.sin(a) * Math.cos(e), h = s * Math.sin(e), x = N[0] * c + B[0] * q + T[0] * h, y = N[1] * c + B[1] * q + T[1] * h, z = N[2] * c + B[2] * q + T[2] * h; row.push(this.v(p[0] + x * k, p[1] + y * k, p[2] + z * k, x, y, z)); } if (prev) for (let j = 0; j < seg; j++) { if (s > 0) this.q4(prev[j], prev[j + 1], row[j + 1], row[j]); else this.q4(prev[j + 1], prev[j], row[j], row[j + 1]); } prev = row; } }
      else { const o = this.v(p[0], p[1], p[2], T[0] * s, T[1] * s, T[2] * s), ids = []; for (let j = 0; j <= seg; j++) { const a = j / seg * TAU, c = Math.cos(a) * squash, q = Math.sin(a); ids.push(this.v(p[0] + (N[0] * c + B[0] * q) * k, p[1] + (N[1] * c + B[1] * q) * k, p[2] + (N[2] * c + B[2] * q) * k, T[0] * s, T[1] * s, T[2] * s)); } for (let j = 0; j < seg; j++) if (s > 0) this.face(o, ids[j], ids[j + 1]); else this.face(o, ids[j + 1], ids[j]); } }
    return this;
  }
  // Surface of revolution about y, bottom to top for an outward surface. Corners sharper than `crease` radians stay hard without repeating points.
  lathe(pr, seg = 16, { crease = 0.7, arc = TAU, start = 0 } = {}) {
    if (this.fx && this.q < 2 && this.fine) { const o = [pr[0]], f = this.fine * (this.q ? 2.5 : 1); for (let i = 1; i < pr.length; i++) { const a = pr[i - 1], b = pr[i], m = Math.min(12, Math.floor(Math.hypot(b[0] - a[0], b[1] - a[1]) / f)); for (let j = 1; j <= m; j++) o.push([lerp(a[0], b[0], j / (m + 1)), lerp(a[1], b[1], j / (m + 1))]); o.push(b); } pr = o; } // more rows, so stains have somewhere to sit
    const n = pr.length, sg = [], cs = Math.cos(crease); for (let i = 0; i < n - 1; i++) { const a = pr[i + 1][0] - pr[i][0], b = pr[i + 1][1] - pr[i][1], l = Math.hypot(a, b) || 1; sg.push([b / l, -a / l]); }
    let wh = wheel(seg); if (arc !== TAU || start) { wh = new Float64Array(seg * 2 + 2); for (let j = 0; j <= seg; j++) { wh[j * 2] = Math.cos(start + arc * j / seg); wh[j * 2 + 1] = Math.sin(start + arc * j / seg); } }
    const row = (i, m) => { const o = this.n; for (let j = 0; j <= seg; j++) { const c = wh[j * 2], s = wh[j * 2 + 1]; this.v(pr[i][0] * c, pr[i][1], pr[i][0] * s, m[0] * c, m[1], m[0] * s, j / seg, i / (n - 1)); } return o; };
    let lo = row(0, sg[0]); for (let i = 1; i < n; i++) { const p = sg[i - 1], q = sg[i], soft = q && p[0] * q[0] + p[1] * q[1] > cs, hi = row(i, soft ? [p[0] + q[0], p[1] + q[1]] : p); for (let j = 0; j < seg; j++) { const a = lo + j, b = a + 1, c = hi + j, d = c + 1; if (pr[i - 1][0] > 1e-6) this.face(a, c, b); if (pr[i][0] > 1e-6) this.face(b, c, d); } lo = soft || !q ? hi : row(i, q); } return this;
  }
  rodY(r, y0, y1, seg = 10, x = 0, z = 0, r1 = r) { return this.at({ p: [x, 0, z] }, () => this.lathe([[0, y0], [r, y0], [r1, y1], [0, y1]], seg)); }
  // Six-sided bolt head or nut standing on a surface at p, pointing along d.
  nut(p, d, r, h, sides = 6) { return this.pipe([p, mad(p, nrm(d), h)], r, sides, { caps: true }); }
  // Flat sheet with thickness t, front facing +z. The outline is convex and counter-clockwise from the front; the front uv spans its bounding box.
  sheet(o, t, { front = null, back = null, edge = null, z = 0 } = {}) {
    let x0 = 1e9, x1 = -1e9, y0 = 1e9, y1 = -1e9; for (const [x, y] of o) { x0 = Math.min(x0, x); x1 = Math.max(x1, x); y0 = Math.min(y0, y); y1 = Math.max(y1, y); } const w = x1 - x0, h = y1 - y0, n = o.length, s = this.s;
    if (front) this.use(front); let f = o.map(([x, y]) => this.v(x, y, z + t / 2, 0, 0, 1, (x - x0) / w, (y - y0) / h)); for (let i = 1; i < n - 1; i++) this.face(f[0], f[i], f[i + 1]);
    this.s = s; if (back) this.use(back); if (back !== false) { f = o.map(([x, y]) => this.v(x, y, z - t / 2, 0, 0, -1, (x1 - x) / w, (y - y0) / h)); for (let i = 1; i < n - 1; i++) this.face(f[0], f[i + 1], f[i]); }
    this.s = s; if (edge) this.use(edge); if (t > 0) for (let i = 0; i < n; i++) { const a = o[i], b = o[(i + 1) % n], nx = b[1] - a[1], ny = a[0] - b[0]; this.q4(this.v(a[0], a[1], z - t / 2, nx, ny, 0), this.v(b[0], b[1], z - t / 2, nx, ny, 0), this.v(b[0], b[1], z + t / 2, nx, ny, 0), this.v(a[0], a[1], z + t / 2, nx, ny, 0)); } this.s = s; return this;
  }
  // Lid or slab lying flat: outline in x, z (seen from above, any direction), top at y1 with a small chamfer, sides down to y0.
  slab(o, y0, y1, { b = 0.003, top = null, under = false } = {}) {
    let a = 0; for (let i = 0; i < o.length; i++) { const p = o[i], q = o[(i + 1) % o.length]; a += p[0] * q[1] - q[0] * p[1]; } if (a > 0) o = o.slice().reverse(); const n = o.length; let x0 = 1e9, x1 = -1e9, z0 = 1e9, z1 = -1e9; for (const [x, z] of o) { x0 = Math.min(x0, x); x1 = Math.max(x1, x); z0 = Math.min(z0, z); z1 = Math.max(z1, z); }
    const N = o.map((p, i) => { const q = o[(i + 1) % n], l = Math.hypot(q[0] - p[0], q[1] - p[1]) || 1; return [-(q[1] - p[1]) / l, (q[0] - p[0]) / l]; }), M = o.map((p, i) => { const u = N[(i + n - 1) % n], v = N[i], k = Math.max(0.35, 1 + u[0] * v[0] + u[1] * v[1]); return [(u[0] + v[0]) / k, (u[1] + v[1]) / k]; }), I = o.map((p, i) => [p[0] - M[i][0] * b, p[1] - M[i][1] * b]); const s = this.s;
    if (top) this.use(top); const f = I.map(([x, z]) => this.v(x, y1, z, 0, 1, 0, (x - x0) / (x1 - x0), (z1 - z) / (z1 - z0))); for (let i = 1; i < n - 1; i++) this.face(f[0], f[i], f[i + 1]); this.s = s;
    for (let i = 0; i < n; i++) { const j = (i + 1) % n, [nx, nz] = N[i]; if (b > 0) this.q4(this.v(o[i][0], y1 - b, o[i][1], nx, 1, nz), this.v(o[j][0], y1 - b, o[j][1], nx, 1, nz), this.v(I[j][0], y1, I[j][1], 0, 1, 0), this.v(I[i][0], y1, I[i][1], 0, 1, 0)); this.q4(this.v(o[i][0], y0, o[i][1], nx, 0, nz), this.v(o[j][0], y0, o[j][1], nx, 0, nz), this.v(o[j][0], y1 - b, o[j][1], nx, 0, nz), this.v(o[i][0], y1 - b, o[i][1], nx, 0, nz)); }
    if (under) { const g = o.map(([x, z]) => this.v(x, y0, z, 0, -1, 0)); for (let i = 1; i < n - 1; i++) this.face(g[0], g[i + 1], g[i]); } return this;
  }
  // Picture on a flat patch facing +z, centred at x, y.
  pic(w, h, x, y, z) { return this.q4(this.v(x - w / 2, y - h / 2, z, 0, 0, 1, 0, 0), this.v(x + w / 2, y - h / 2, z, 0, 0, 1, 1, 0), this.v(x + w / 2, y + h / 2, z, 0, 0, 1, 1, 1), this.v(x - w / 2, y + h / 2, z, 0, 0, 1, 0, 1)), this; }
  // The same lying flat, top of the picture towards -z.
  picUp(w, d, x, y, z) { return this.q4(this.v(x - w / 2, y, z + d / 2, 0, 1, 0, 0, 0), this.v(x + w / 2, y, z + d / 2, 0, 1, 0, 1, 0), this.v(x + w / 2, y, z - d / 2, 0, 1, 0, 1, 1), this.v(x - w / 2, y, z - d / 2, 0, 1, 0, 0, 1)), this; }
  // Raised letters standing `t` proud of the plane z = 0, centred on the origin, cap height h.
  raised(str, h, t, { series = 'D', track = 1, flat = false, skip = 1 } = {}) { // skip: use every nth point only, for far levels
    const l = layout(str, series, track), ox = -l.width / 2, oy = -0.5, F2 = new Map(), tri2 = (a, b, c) => { const A = F2.get(a), B = F2.get(b), C = F2.get(c); if ((B[0] - A[0]) * (C[1] - A[1]) - (B[1] - A[1]) * (C[0] - A[0]) > 1e-12) this.face(a, b, c); };
    for (const [g, gx] of l.glyphs) for (const q0 of g.lines) {
      const q = q0.filter((_, i) => i % skip === 0 || (i === q0.length - 1 && !q0.closed)).map(p => p.slice()), cl = q0.closed, n = q.length, cut = []; if (!cl) for (const [a, b] of [[0, 1], [n - 1, n - 2]]) { const p = q[a], r = q[b]; for (const lim of [[0, -1], [1, 1]]) if ((p[1] - lim[0]) * lim[1] > 1e-6 && Math.abs(r[1] - p[1]) > 1e-6) { const k = (lim[0] - p[1]) / (r[1] - p[1]); p[0] += (r[0] - p[0]) * k; p[1] = lim[0]; cut[a] = (r[0] - p[0]) / (r[1] - p[1]); } }
      const w = g.s / 2, N = q.map((p, i) => { const a = q[cl ? (i + n - 1) % n : Math.max(0, i - 1)], b = q[cl ? (i + 1) % n : Math.min(n - 1, i + 1)], u = [p[0] - a[0], p[1] - a[1]], v = [b[0] - p[0], b[1] - p[1]], lu = Math.hypot(...u), lv = Math.hypot(...v), nu = lu ? [-u[1] / lu, u[0] / lu] : null, nv = lv ? [-v[1] / lv, v[0] / lv] : null, A = nu || nv, B = nv || nu, k = Math.max(0.5, 1 + A[0] * B[0] + A[1] * B[1]); return [(A[0] + B[0]) / k, (A[1] + B[1]) / k]; });
      const P = (i, s) => { const d = N[i][1] * w * s, c = cut[i] === undefined; return [(ox + gx + q[i][0] + N[i][0] * w * s - (c ? 0 : d * cut[i])) * h, (oy + q[i][1] + (c ? d : 0)) * h]; }, f = q.map((_, i) => [1, -1].map(s => { const [X, Y] = P(i, s), id = this.v(X, Y, t, 0, 0, 1); F2.set(id, [X, Y]); return id; })), sd = flat ? null : [1, -1].map(s => q.map((_, i) => { const [X, Y] = P(i, s); return [this.v(X, Y, 0, N[i][0] * s, N[i][1] * s, 0), this.v(X, Y, t, N[i][0] * s, N[i][1] * s, 0)]; }));
      for (let i = 0; i < (cl ? n : n - 1); i++) { const j = (i + 1) % n; tri2(f[i][1], f[j][1], f[j][0]); tri2(f[i][1], f[j][0], f[i][0]); if (flat) continue; const dx = q[j][0] - q[i][0], dy = q[j][1] - q[i][1], ok = s => { const a = P(i, s), b = P(j, s); return (b[0] - a[0]) * dx + (b[1] - a[1]) * dy > 1e-9; }; if (ok(1)) this.q4(sd[0][j][0], sd[0][i][0], sd[0][i][1], sd[0][j][1]); if (ok(-1)) this.q4(sd[1][i][0], sd[1][j][0], sd[1][j][1], sd[1][i][1]); }
      if (!cl && !flat) for (const [i, s] of [[0, 1], [n - 1, -1]]) { const a = P(i, 1), b = P(i, -1), lv = cut[i] !== undefined, nx = lv ? 0 : N[i][1] * -s, ny = lv ? (q[i][1] > 0.5 ? 1 : -1) : N[i][0] * s; const v = [this.v(a[0], a[1], 0, nx, ny, 0), this.v(b[0], b[1], 0, nx, ny, 0), this.v(b[0], b[1], t, nx, ny, 0), this.v(a[0], a[1], t, nx, ny, 0)]; if (s > 0) this.q4(...v); else this.q4(v[1], v[0], v[3], v[2]); }
    } return this;
  }
  // Loft through equal rings of points given as rows; smooth across, normals from neighbours. closed around, optional end caps. Rings of four points are boxes, so their faces stay flat.
  skin(rows, { closed = true, cap0 = false, cap1 = false, flip = false, hard = closed && rows[0].length === 4 } = {}) {
    const m = rows.length, n = rows[0].length, W = closed ? n + 1 : n, sg = flip ? -1 : 1, o0 = this.n;
    if (hard) for (let i = 0; i < m - 1; i++) for (let j = 0; j < n; j++) { const J = (j + 1) % n, a = rows[i][j], b = rows[i][J], c = rows[i + 1][J], d = rows[i + 1][j], N = vec.cross(sub(c, a), sub(d, b)), P = (p, u, w) => this.v(p[0], p[1], p[2], N[0] * sg, N[1] * sg, N[2] * sg, (j + u) / n, (i + w) / (m - 1)), e = [P(a, 0, 0), P(b, 1, 0), P(c, 1, 1), P(d, 0, 1)]; if (flip) this.q4(e[1], e[0], e[3], e[2]); else this.q4(e[0], e[1], e[2], e[3]); }
    else { for (let i = 0; i < m; i++) { const r = rows[i], up = rows[i < m - 1 ? i + 1 : i], dn = rows[i ? i - 1 : 0]; for (let j = 0; j < W; j++) { const J = j === n ? 0 : j, p = r[J], a = r[closed ? (J + 1) % n : Math.min(n - 1, J + 1)], b = r[closed ? (J + n - 1) % n : Math.max(0, J - 1)], c = up[J], d = dn[J], ux = a[0] - b[0], uy = a[1] - b[1], uz = a[2] - b[2], vx = c[0] - d[0], vy = c[1] - d[1], vz = c[2] - d[2]; this.v(p[0], p[1], p[2], (uy * vz - uz * vy) * sg, (uz * vx - ux * vz) * sg, (ux * vy - uy * vx) * sg, j / (W - 1), i / (m - 1)); } }
    for (let i = 0; i < m - 1; i++) for (let j = 0; j < W - 1; j++) { const a = o0 + i * W + j, b = a + 1, c = b + W, d = a + W; if (flip) this.q4(b, a, d, c); else this.q4(a, b, c, d); } }
    for (const [c, r, s] of [[cap0, rows[0], -1], [cap1, rows[m - 1], 1]]) if (c) { let N = [0, 0, 0]; const o = r.reduce((a, p) => mad(a, p, 1 / n), [0, 0, 0]); for (let j = 0; j < n; j++) N = mad(N, vec.cross(sub(r[j], o), sub(r[(j + 1) % n], o)), 1); N = nrm(N).map(x => x * s * sg); const k = this.v(...o, ...N), g = r.map(p => this.v(...p, ...N)); for (let j = 0; j < n; j++) { const a = g[j], b = g[(j + 1) % n]; if (s * sg > 0) this.face(k, a, b); else this.face(k, b, a); } }
    return this;
  }
  // Model with the front towards +z and x to the viewer's right, placed so the front faces -z like everything else in the project.
  front(fn) { return this.at({ r: [0, PI, 0] }, () => fn(this)); }
  tag(o) { Object.assign(this.meta ??= {}, o); return this; }
}

// ---- colour by position: grime at the foot, rust, sun-bleached tops
const hx = c => { const n = parseInt(c.slice(1), 16); return [n >> 16, (n >> 8) & 255, n & 255]; };
export const foot = (y1 = 0.3, a = 0.5, col = '#4d463b', y0 = 0, f = 7) => { const c = hx(col); return (o, x, y, z) => { const t = a * (1 - smooth(y0, y1, y)) * (0.55 + 0.9 * noise(x * f, y * f, z * f)); for (let i = 0; i < 3; i++) o[i] += (c[i] - o[i]) * t; }; };
export const blotch = (a = 0.4, col = '#6b4a30', f = 9, lo = 0.62, hi = 0.8) => { const c = hx(col); return (o, x, y, z) => { const t = a * smooth(lo, hi, noise(x * f + 3.7, y * f, z * f + 9.1)); for (let i = 0; i < 3; i++) o[i] += (c[i] - o[i]) * t; }; };
export const shade = (a = 0.25, f = 3) => (o, x, y, z) => { const t = 1 - a * noise(x * f, y * f, z * f + 5.5); o[0] *= t; o[1] *= t; o[2] *= t; };
export const under = (a = 0.45) => (o, x, y, z, nx, ny) => { if (ny < -0.3) { const t = 1 - a * -ny; o[0] *= t; o[1] *= t; o[2] *= t; } };
export const mixfx = (...f) => (o, x, y, z, a, b, c) => { for (const g of f) g(o, x, y, z, a, b, c); };

// ---- art sheet: every picture used here is drawn into one strip of the shared atlas, so none of it is wasted on gaps
const ARTS = new Map(), RECT = new Map(), PAD = 10, SW = 4080; let packed = false; export const sheetInfo = {};
export const art = (key, w, h, draw) => { ARTS.set(key, { key, w, h, draw }); };
// Ground for see-through pictures: nearly clear, yet with a colour of its own, so edges do not pick up a dark or yellow rim when the picture is shrunk.
export const clear = (c, w, h, r, g, b) => { c.clearRect(-PAD, -PAD, w + 2 * PAD, h + 2 * PAD); if (r === undefined) return; c.fillStyle = `rgba(${r},${g},${b},0.0314)`; c.fillRect(-PAD, -PAD, w + 2 * PAD, h + 2 * PAD); };
export const fill = (c, w, h, col) => { c.fillStyle = col; c.fillRect(-PAD, -PAD, w + 2 * PAD, h + 2 * PAD); };
function pack() {
  packed = true; const A = [...ARTS.values()].sort((a, b) => b.h - a.h || b.w - a.w), rows = []; let H = 0; const P2 = PAD * 2;
  for (const a of A) { let r = rows.find(r => r.x + a.w + P2 <= SW && a.h + P2 <= r.h); if (!r) { r = { x: 0, y: H, h: a.h + P2 }; H += r.h; rows.push(r); } a.x = r.x + PAD; a.y = r.y + PAD; r.x += a.w + P2; }
  let sum = 7; for (const a of A) for (const c of `${a.key} ${a.w} ${a.h};`) sum = (sum * 31 + c.charCodeAt(0)) % 2147483647; // the finished sheet only fits the same pictures in the same places
  const d = decal('furniture-' + sum, SW, H, c => { for (const a of A) { c.save(); c.translate(a.x, a.y); c.beginPath(); c.rect(-PAD, -PAD, a.w + P2, a.h + P2); c.clip(); a.draw(c, a.w, a.h); c.restore(); } });
  const du = d.u1 - d.u0, dv = d.v1 - d.v0; for (const a of A) RECT.set(a.key, { u0: d.u0 + du * a.x / SW, u1: d.u0 + du * (a.x + a.w) / SW, v0: d.v1 - dv * (a.y + a.h) / H, v1: d.v1 - dv * a.y / H, layer: d.layer }); Object.assign(sheetInfo, { width: SW, height: H, pictures: A.length });
}
// The page draws the sheet; the helpers that build the models only need to know where on it each picture is.
export const drawSheet = () => { if (!packed) pack(); return [...RECT]; }, useSheet = list => { packed = true; for (const [k, r] of list) RECT.set(k, r); };
export function pic(key) { if (!packed) pack(); const r = RECT.get(key); if (r) return r; const a = ARTS.get(key); if (!a) throw new Error('furniture: no picture ' + key); const d = decal('f-' + key, a.w, a.h, a.draw); RECT.set(key, d); return d; }
export const hasArt = key => ARTS.has(key);
export const part = (r, a, b, c = 0, d = 1) => ({ ...r, u0: lerp(r.u0, r.u1, a), u1: lerp(r.u0, r.u1, b), v0: lerp(r.v0, r.v1, c), v1: lerp(r.v0, r.v1, d) });

// ---- levels of detail
const M4 = new THREE.Matrix4();
export function bake(build, far, { shadow = true } = {}) {
  const lods = []; let height = 0, radius = 0, wide = 0, meta = null;
  far.forEach((f, q) => {
    const k = new Kit(q); build(k, q); meta ??= k.meta; if (!q) for (let i = 0, P = k.b.P, n = k.n * 3; i < n; i += 3) { const x = P[i], y = P[i + 1], z = P[i + 2], h = x * x + z * z, r = h + y * y; if (y > height) height = y; if (h > wide) wide = h; if (r > radius) radius = r; }
    const { solid, glass } = k.hasGlass ? k.parts() : { solid: k.build(), glass: null }; lods.push({ geo: solid, glass, far: f, shadow: Array.isArray(shadow) ? shadow[q] : shadow });
  });
  return { lods, height, radius: Math.sqrt(radius), wide: Math.sqrt(wide), ...meta };
}
export const tris = it => it.lods.map(l => l.geo.index.count / 3 + (l.glass ? l.glass.index.count / 3 : 0));
const DEFS = new Map(), DONE = new Map();
// def(name, far distances, build(k, q), options). Built the first time it is asked for.
export const def = (name, far, build, opt = {}) => DEFS.set(name, { far, build, opt });
export const names = () => [...DEFS.keys()];
// Facts for whoever places the items, such as the usual mounting height on a wall. The first rule that matches a name wins.
export const about = rules => { const seen = new Set(); for (const [re, o] of rules) for (const [n, d] of DEFS) if (re.test(n) && !seen.has(n)) { seen.add(n); d.opt = { ...d.opt, info: { ...d.opt.info, ...o } }; } };
// LodSet writes its meshes on to the level objects, so every caller gets its own copies of them; the geometry is shared.
export function get(name) { let it = DONE.get(name); if (!it) { const d = DEFS.get(name); if (!d) throw new Error('furniture: no item ' + name); it = { ...bake(d.build, d.far, d.opt), ...d.opt.info }; DONE.set(name, it); } return { ...it, name, lods: it.lods.map(l => ({ ...l })) }; }
// A helper hands its geometry over and keeps nothing, so the next one who asks needs it built again.
export const forget = name => DONE.delete(name);
// Radius of a pole at a height, without building all of it.
export const radiusOf = (name, h) => { const k = new Kit(2); DEFS.get(name).build(k, 2); return k.meta?.radiusAt?.(h) ?? 0.1; };
export { M4, THREE };
