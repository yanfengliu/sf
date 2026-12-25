// Geometry helpers for the detailed area: polylines, class rasters, surface fits and triangulated patches.
// Local frame: metres, x east, y up, z south.
import Delaunator from 'delaunator';
import { area2, inPoly, bbox, segDist } from '../build/geo.mjs';

export const HERO = [-230, -360, 360, 200];
export const EXT = [-420, -900, 620, 420];
export const SEA = 0.95;

// The street grid on Russian Hill is turned 9.4 degrees. `u` runs along Lombard to the east, `v` along Hyde to the south.
export const TURN = 9.403 * Math.PI / 180;
const C = Math.cos(TURN), S = Math.sin(TURN);
export const toGrid = (x, z) => [x * C - z * S, x * S + z * C];
export const fromGrid = (u, v) => [u * C + v * S, -u * S + v * C];

export const dist = (a, b) => Math.hypot(a[0] - b[0], a[1] - b[1]);
export const lerp = (a, b, t) => a + (b - a) * t;
export const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
export const smoothstep = (a, b, v) => { const t = clamp((v - a) / (b - a), 0, 1); return t * t * (3 - 2 * t); };
// m: metres the point must lie inside; negative lets it lie that far outside.
export const inBox = (b, x, z, m = 0) => x > b[0] + m && z > b[1] + m && x < b[2] - m && z < b[3] - m;

export function length(p) { let l = 0; for (let i = 1; i < p.length; i++) l += dist(p[i - 1], p[i]); return l; }
// Even spacing along a polyline. Extra components (heights, tags) are interpolated too.
export function resample(p, step, closed = false) {
  const q = closed ? [...p, p[0]] : p, L = length(q), n = Math.max(1, Math.round(L / step)), out = []; let i = 0, acc = 0;
  for (let k = 0; k <= n; k++) {
    if (closed && k === n) break; const s = L * k / n;
    while (i < q.length - 2 && acc + dist(q[i], q[i + 1]) < s) { acc += dist(q[i], q[i + 1]); i++; }
    const l = dist(q[i], q[i + 1]) || 1, t = clamp((s - acc) / l, 0, 1); out.push(q[i].map((v, j) => v + (q[i + 1][j] - v) * t));
  }
  return out;
}
// Chaikin corner cutting keeps the end points and rounds hand-traced corners.
export function round(p, times = 2, closed = false) {
  for (let t = 0; t < times; t++) {
    const o = closed ? [] : [p[0]], n = closed ? p.length : p.length - 1;
    for (let i = 0; i < n; i++) { const a = p[i], b = p[(i + 1) % p.length]; if (closed || i > 0) o.push(a.map((v, j) => v * 0.75 + b[j] * 0.25)); if (closed || i < n - 1) o.push(a.map((v, j) => v * 0.25 + b[j] * 0.75)); }
    if (!closed) o.push(p.at(-1)); p = o;
  }
  return p;
}
// Unit normals pointing right of travel (x east, z south: right of eastward travel is south).
export function normals(p, closed = false, reach = 1) {
  const n = p.length;
  return p.map((_, i) => { const a = p[closed ? (i + n - reach) % n : Math.max(0, i - reach)], b = p[closed ? (i + reach) % n : Math.min(n - 1, i + reach)], dx = b[0] - a[0], dz = b[1] - a[1], l = Math.hypot(dx, dz) || 1; return [-dz / l, dx / l]; });
}
export function offset(p, d, closed = false) { const N = normals(p, closed); return p.map((q, i) => [q[0] + N[i][0] * d, q[1] + N[i][1] * d, ...q.slice(2)]); }
// Nearest point on a polyline: distance, distance along, side (+ is right of travel), segment index.
export function project(p, x, z) {
  let best = { d: 1e9 }, acc = 0;
  for (let i = 0; i < p.length - 1; i++) {
    const a = p[i], b = p[i + 1], dx = b[0] - a[0], dz = b[1] - a[1], l2 = dx * dx + dz * dz, l = Math.sqrt(l2), t = l2 ? clamp(((x - a[0]) * dx + (z - a[1]) * dz) / l2, 0, 1) : 0, d = Math.hypot(x - a[0] - dx * t, z - a[1] - dz * t);
    if (d < best.d) best = { d, s: acc + l * t, side: dx * (z - a[1]) - dz * (x - a[0]) >= 0 ? 1 : -1, i, t }; acc += l;
  }
  return best;
}
export function smoothValues(v, sigma, closed = false) {
  const n = v.length, r = Math.ceil(sigma * 3), out = new Array(n);
  for (let i = 0; i < n; i++) { let s = 0, w = 0; for (let k = -r; k <= r; k++) { const j = closed ? (i + k + n * 8) % n : i + k; if (j < 0 || j >= n) continue; const g = Math.exp(-k * k / (2 * sigma * sigma)); s += v[j] * g; w += g; } out[i] = s / w; }
  return out;
}

// Segment buckets for fast nearest-edge queries over many polylines.
export class Segments {
  constructor(cell = 4) { this.cell = cell; this.map = new Map(); this.list = []; }
  add(a, b, tag) {
    const id = this.list.push([a, b, tag]) - 1, c = this.cell, x0 = Math.floor(Math.min(a[0], b[0]) / c), x1 = Math.floor(Math.max(a[0], b[0]) / c), z0 = Math.floor(Math.min(a[1], b[1]) / c), z1 = Math.floor(Math.max(a[1], b[1]) / c);
    for (let i = x0; i <= x1; i++) for (let k = z0; k <= z1; k++) { const key = i * 100003 + k; let l = this.map.get(key); if (!l) this.map.set(key, l = []); l.push(id); }
  }
  line(p, closed, tag) { for (let i = 0; i < p.length - (closed ? 0 : 1); i++) this.add(p[i], p[(i + 1) % p.length], tag); return this; }
  near(x, z, max = 8) {
    const c = this.cell, R = Math.ceil(max / c), ci = Math.floor(x / c), ck = Math.floor(z / c); let bd = max, best = null;
    for (let r = 0; r <= R; r++) {
      if (best && (r - 1) * c > bd) break;
      for (let i = -r; i <= r; i++) for (let k = -r; k <= r; k++) { if (Math.max(Math.abs(i), Math.abs(k)) !== r) continue; const l = this.map.get((ci + i) * 100003 + ck + k); if (l) for (const id of l) { const s = this.list[id], d = segDist(x, z, s[0], s[1]); if (d < bd) { bd = d; best = s; } } }
    }
    return best ? { d: bd, a: best[0], b: best[1], tag: best[2] } : { d: max, tag: null };
  }
  // All segments in the cells that a circle touches.
  around(x, z, r) { const c = this.cell, ids = new Set(); for (let i = Math.floor((x - r) / c); i <= Math.floor((x + r) / c); i++) for (let k = Math.floor((z - r) / c); k <= Math.floor((z + r) / c); k++) for (const id of this.map.get(i * 100003 + k) ?? []) ids.add(id); return [...ids].map(id => ({ a: this.list[id][0], b: this.list[id][1], tag: this.list[id][2] })); }
}

// Byte raster with polygon fill. Used to say which surface each lidar cell belongs to.
export class ClassGrid {
  constructor(box, res) { [this.x0, this.z0] = box; this.res = res; this.W = Math.round((box[2] - box[0]) / res); this.H = Math.round((box[3] - box[1]) / res); this.v = new Uint8Array(this.W * this.H); }
  fill(rings, value, when = null) {
    const { x0, z0, res, W, H, v } = this; let a = 1e9, b = -1e9; for (const r of rings) for (const p of r) { a = Math.min(a, p[1]); b = Math.max(b, p[1]); }
    for (let k = Math.max(0, Math.floor((a - z0) / res)); k < Math.min(H, Math.ceil((b - z0) / res)); k++) {
      const z = z0 + (k + 0.5) * res, xs = [];
      for (const r of rings) for (let i = 0, j = r.length - 1; i < r.length; j = i++) { const p = r[i], q = r[j]; if ((p[1] > z) !== (q[1] > z)) xs.push(p[0] + (z - p[1]) / (q[1] - p[1]) * (q[0] - p[0])); }
      xs.sort((p, q) => p - q);
      for (let n = 0; n + 1 < xs.length; n += 2) for (let i = Math.max(0, Math.ceil((xs[n] - x0) / res - 0.5)); i < Math.min(W, (xs[n + 1] - x0) / res - 0.5); i++) { const o = k * W + i; if (!when || when(v[o])) v[o] = value; }
    }
    return this;
  }
  // f(number, x, z) for every cell whose middle lies in a box
  each(box, f) { const { x0, z0, res, W, H } = this; for (let k = Math.max(0, Math.floor((box[1] - z0) / res)); k < Math.min(H, Math.ceil((box[3] - z0) / res)); k++) for (let i = Math.max(0, Math.floor((box[0] - x0) / res)); i < Math.min(W, Math.ceil((box[2] - x0) / res)); i++) f(k * W + i, x0 + (i + 0.5) * res, z0 + (k + 0.5) * res); }
  at(x, z) { const i = Math.floor((x - this.x0) / this.res), k = Math.floor((z - this.z0) / this.res); return i < 0 || k < 0 || i >= this.W || k >= this.H ? 255 : this.v[k * this.W + i]; }
  // Distance in cells to the nearest cell of another class, capped.
  edges(cap = 6) {
    const { W, H, v } = this, d = new Uint8Array(W * H).fill(cap);
    for (let k = 0; k < H; k++) for (let i = 0; i < W; i++) { const o = k * W + i, c = v[o]; if ((i && v[o - 1] !== c) || (i < W - 1 && v[o + 1] !== c) || (k && v[o - W] !== c) || (k < H - 1 && v[o + W] !== c)) d[o] = 0; }
    for (let k = 0; k < H; k++) for (let i = 0; i < W; i++) { const o = k * W + i; if (i) d[o] = Math.min(d[o], d[o - 1] + 1); if (k) d[o] = Math.min(d[o], d[o - W] + 1); }
    for (let k = H - 1; k >= 0; k--) for (let i = W - 1; i >= 0; i--) { const o = k * W + i; if (i < W - 1) d[o] = Math.min(d[o], d[o + 1] + 1); if (k < H - 1) d[o] = Math.min(d[o], d[o + W] + 1); }
    this.d = d; return this;
  }
}

// Height of one surface class at a point: a plane fitted to nearby samples of that class only, so a curb never bleeds into the road.
// walls: Segments that separate two levels; what lies behind one does not count.
const apart = (px, pz, qx, qz, a, b) => { const dx = b[0] - a[0], dz = b[1] - a[1], u = dx * (pz - a[1]) - dz * (px - a[0]), v = dx * (qz - a[1]) - dz * (qx - a[0]); if (u * v >= 0) return false; const ex = qx - px, ez = qz - pz; return (ex * (a[1] - pz) - ez * (a[0] - px)) * (ex * (b[1] - pz) - ez * (b[0] - px)) <= 0; };
// seen: how well each cell was seen (0 ... 255, seen.mjs); guessed cells count for almost nothing, and the search widens until enough ground was seen (`far` classes) before it settles for a guess.
export function fitter(grid, cls, walls = null, seen = null) {
  const { res, W, H, v } = grid, ox = (grid.x0 - cls.x0) / cls.res, oz = (grid.z0 - cls.z0) / cls.res, rq = res / cls.res;
  return function fit(c, x, z, sigma, erode = 1, minW = 12, maxG = 0.6, wide = 1) {
    let spare = null; for (let grow = 1; grow <= 16; grow *= 2) {
      const sg = sigma * grow, R = Math.ceil(sg * 2.4 / res), ci = Math.floor((x - grid.x0) / res), ck = Math.floor((z - grid.z0) / res), st = Math.max(1, Math.floor(R / 14)), inv = 1 / (2 * sg * sg);
      const near = walls ? walls.around(x, z, sg * 2.4).filter(s => segDist(x, z, s.a, s.b) < sg * 2.4 + 0.3) : []; let w = 0, sx = 0, sz = 0, sy = 0, xx = 0, xz = 0, zz = 0, xy = 0, zy = 0, n = 0, sure = 0;
      for (let k = Math.max(0, ck - R); k <= Math.min(H - 1, ck + R); k += st) for (let i = Math.max(0, ci - R); i <= Math.min(W - 1, ci + R); i += st) {
        const o = k * W + i, cc = Math.floor((k + 0.5) * rq + oz) * cls.W + Math.floor((i + 0.5) * rq + ox); if (cls.v[cc] !== c || cls.d[cc] < (grow > 4 ? 0 : erode)) continue; const h = v[o]; if (!(h > -200)) continue;
        const dx = grid.x0 + (i + 0.5) * res - x, dz = grid.z0 + (k + 0.5) * res - z; if (near.length && near.some(s => apart(x, z, x + dx, z + dz, s.a, s.b))) continue; const r2 = dx * dx + dz * dz, g = Math.exp(-r2 * inv) * (seen ? 0.03 + seen[o] * 0.0038 : 1); w += g; n++; if (!seen || seen[o] > 40) sure++; sx += g * dx; sz += g * dz; sy += g * h; xx += g * dx * dx; xz += g * dx * dz; zz += g * dz * dz; xy += g * dx * h; zy += g * dz * h;
      }
      if (n < minW || w < 3e-5) continue; if (spare && sure < 10) { if (grow >= wide) return spare; continue; }
      // Solve the weighted plane, lightly regularised so thin strips stay stable.
      const mx = sx / w, mz = sz / w, my = sy / w, lam = 0.02 * sg * sg, a = xx / w - mx * mx + lam, b = xz / w - mx * mz, d = zz / w - mz * mz + lam, p = xy / w - mx * my, q = zy / w - mz * my, det = a * d - b * b, gx0 = (p * d - q * b) / det, gz0 = (q * a - p * b) / det;
      // Never extrapolate far or steeply: thin data at an edge would otherwise throw spikes.
      const gl = Math.hypot(gx0, gz0), gk = gl > maxG ? maxG / gl : 1, gx = gx0 * gk, gz = gz0 * gk, ml = Math.hypot(mx, mz), mk = ml > sg ? sg / ml : 1;
      const plane = [my - (gx * mx + gz * mz) * mk, gx, gz, n]; if (sure >= 10 || grow >= wide) return sure >= 10 ? plane : spare ?? plane; spare ??= plane;
    }
    return spare;
  };
}

// Growable mesh in the shared ground vertex layout.
export class Mesh {
  constructor(name) { this.name = name; this.p = []; this.n = []; this.g = []; this.t = []; this.i = []; }
  get count() { return this.p.length / 3; }
  v(x, y, z, nx, ny, nz, g, t) { this.p.push(x, y, z); const l = Math.hypot(nx, ny, nz) || 1; this.n.push(nx / l, ny / l, nz / l); this.g.push(g[0], g[1], g[2] ?? 0, g[3] ?? 0); this.t.push(t[0], t[1] ?? 0, t[2] ?? 0, t[3] ?? 0); return this.p.length / 3 - 1; }
  // Wind each triangle so it faces the way its vertex normals point.
  tri(a, b, c) {
    if (a === b || b === c || a === c) return; const P = this.p, N = this.n, A = a * 3, B = b * 3, D = c * 3, ux = P[B] - P[A], uy = P[B + 1] - P[A + 1], uz = P[B + 2] - P[A + 2], vx = P[D] - P[A], vy = P[D + 1] - P[A + 1], vz = P[D + 2] - P[A + 2], nx = uy * vz - uz * vy, ny = uz * vx - ux * vz, nz = ux * vy - uy * vx;
    if (nx * nx + ny * ny + nz * nz < 1e-14) return;
    if (nx * (N[A] + N[B] + N[D]) + ny * (N[A + 1] + N[B + 1] + N[D + 1]) + nz * (N[A + 2] + N[B + 2] + N[D + 2]) >= 0) this.i.push(a, b, c); else this.i.push(a, c, b);
  }
  quad(a, b, c, d) { this.tri(a, b, c); this.tri(a, c, d); }
  // Flat-shaded quad from four corners [x, y, z] with one normal.
  face(c, n, g, t) { const k = c.map((q, j) => this.v(q[0], q[1], q[2], n[0], n[1], n[2], g[j] ?? g[0], t)); this.quad(k[0], k[1], k[2], k[3]); }
  item(extra = {}) {
    const n = this.count, q = new Int8Array(n * 4); for (let i = 0; i < n; i++) { q[i * 4] = Math.round(this.n[i * 3] * 127); q[i * 4 + 1] = Math.round(this.n[i * 3 + 1] * 127); q[i * 4 + 2] = Math.round(this.n[i * 3 + 2] * 127); }
    return { kind: 'ground', name: this.name, ...extra, data: { position: { array: new Float32Array(this.p), size: 3 }, normal: { array: q, size: 4, norm: true }, aG: { array: new Float32Array(this.g), size: 4 }, aT: { array: new Uint8Array(this.t), size: 4 }, index: { array: n > 65535 ? new Uint32Array(this.i) : new Uint16Array(this.i) } } };
  }
}

// Triangulate scattered points and keep the triangles `keep(centroid)` accepts.
export function triangulate(pts, keep, maxEdge = 1e9) {
  const f = new Float64Array(pts.length * 2); pts.forEach((p, i) => { f[i * 2] = p[0]; f[i * 2 + 1] = p[1]; }); const t = new Delaunator(f).triangles, out = [];
  for (let i = 0; i < t.length; i += 3) { const a = pts[t[i]], b = pts[t[i + 1]], c = pts[t[i + 2]]; if (dist(a, b) > maxEdge || dist(b, c) > maxEdge || dist(c, a) > maxEdge) continue; if (keep((a[0] + b[0] + c[0]) / 3, (a[1] + b[1] + c[1]) / 3, a, b, c)) out.push(t[i], t[i + 1], t[i + 2]); }
  return out;
}
// Interior points for a polygon patch: dense along the outline, a turned grid inside, none crowding the edge.
export function patchPoints(ring, step, edgeStep = step * 0.5, holes = []) {
  const pts = [], segs = new Segments(Math.max(1, step * 2)), loops = [ring, ...holes].map(r => resample(r, edgeStep, true)); for (const l of loops) { segs.line(l, true); for (const p of l) pts.push([p[0], p[1], 1]); }
  const g = ring.map(p => toGrid(p[0], p[1])), b = bbox(g);
  for (let u = Math.ceil(b[0] / step) * step; u < b[2]; u += step) for (let w = Math.ceil(b[1] / step) * step; w < b[3]; w += step) { const [x, z] = fromGrid(u, w); if (!inPoly(ring, x, z) || holes.some(h => inPoly(h, x, z))) continue; if (segs.near(x, z, step).d < step * 0.45) continue; pts.push([x, z, 0]); }
  return pts;
}
// Fewest points that keep a closed outline within tol of the original (Douglas-Peucker), so corners survive. With `corner` it starts at the sharpest corner, which saves the point that would otherwise stay in the middle of a wall.
export function simplifyRing(r, tol, corner = false) {
  const n = r.length; if (n <= 4) return r.slice(); let far = 0, best = -1;
  if (corner) { let k = 0, most = -1; for (let i = 0; i < n; i++) { const a = r[(i + n - 1) % n], b = r[i], c = r[(i + 1) % n], ux = b[0] - a[0], uz = b[1] - a[1], vx = c[0] - b[0], vz = c[1] - b[1], u = Math.hypot(ux, uz) || 1, v = Math.hypot(vx, vz) || 1, t = Math.abs(ux * vz - uz * vx) / (u * v) * Math.min(u, v); if (t > most) { most = t; k = i; } } r = [...r.slice(k), ...r.slice(0, k)]; }
  for (let i = 1; i < n; i++) { const d = dist(r[i], r[0]); if (d > best) { best = d; far = i; } }
  const run = (a, b) => { let m = tol, k = -1; for (let i = a + 1; i < b; i++) { const d = segDist(r[i][0], r[i][1], r[a], r[b % n]); if (d > m) { m = d; k = i; } } return k < 0 ? [r[a]] : [...run(a, k), ...run(k, b)]; };
  const o = [...run(0, far), ...run(far, n)]; return o.length < 3 ? r.slice() : o;
}
export { area2, inPoly, bbox, segDist };

// Lidar reflectivity (raw 16 bit value of a single return) to the share of light the surface reflects, fitted on surfaces also seen in colour-corrected overhead photographs.
const CURVE = [[8000, 0.046], [12000, 0.056], [15000, 0.068], [21800, 0.118], [24000, 0.172], [25500, 0.212], [27000, 0.272], [28500, 0.325], [30000, 0.368], [32300, 0.455], [35000, 0.52], [40000, 0.62]];
export const reflectance = v => { if (v <= CURVE[0][0]) return CURVE[0][1]; for (let k = 1; k < CURVE.length; k++) if (v <= CURVE[k][0]) { const [a, b] = CURVE[k - 1], [c, d] = CURVE[k]; return b + (d - b) * (v - a) / (c - a); } return CURVE.at(-1)[1]; };
export const toLinear = v => { v /= 255; return v <= 0.04045 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4; }, toByte = l => Math.round(255 * (l <= 0.0031308 ? Math.max(0, l) * 12.92 : 1.055 * Math.min(1, l) ** (1 / 2.4) - 0.055));

// Position along a curve that visits a square piece by piece (10 bits a side): neighbours on the curve are neighbours on the map, so differences stay small.
export const weave = (x, y) => { let r = 0; for (let k = 0; k < 10; k++) r |= (x >> k & 1) << 2 * k | (y >> k & 1) << 2 * k + 1; return r; };
