// Fast mesh writer for the waterfront: growing typed arrays, numeric transforms, no per-vertex objects. Same attribute names as the kit,
// but uv is in metres (or atlas coordinates for K.DECAL) and the surface kinds are the ones in material.js.
// Rings are flat [x, z, x, z, ...] arrays with positive x-z area, as written by extract.mjs.
import * as THREE from 'three';
export const SEA = 0.95;
export const K = { PLAIN: 0, HULL: 1, DECK: 2, CONC: 3, PILE: 4, CORR: 5, ROOF: 6, SHINGLE: 7, BRICK: 8, SIDING: 9, WIN: 10, DOOR: 11, GLASS: 12, SAIL: 13, SAND: 14, PAVE: 15, LIGHT: 16, METAL: 17, TILE: 18, BOX: 19, CLOTH: 20, POTS: 21, GRASS: 22, DECAL: 23, STACK: 24 };
const hx = new Map(); export const rgb = c => { let v = hx.get(c); if (!v) { const n = parseInt(c.slice(1), 16); hx.set(c, v = [n >> 16, (n >> 8) & 255, n & 255]); } return v; };
// Window layouts shared with the shader: cell width and height, window width and height, sill, frame, panes across, panes up, wall finish (0 render, 1 siding, 2 brick, 3 ribbed metal), glass tone (1 shop, 2 open slot).
export const WINS = {
  shed: [3.05, 3.2, 1.9, 1.0, 1.1, 0.07, 3, 2, 0, 0], sash: [2.3, 3.2, 1.0, 1.6, 0.9, 0.09, 1, 2, 1, 0], plaster: [2.6, 3.3, 1.2, 1.5, 0.95, 0.08, 2, 1, 0, 0], brick: [3.7, 4.2, 1.7, 2.3, 1.0, 0.1, 3, 4, 2, 0], ribbon: [1.5, 3.4, 1.38, 1.7, 0.95, 0.05, 1, 1, 0, 0], shop: [3.6, 3.6, 3.2, 2.8, 0.15, 0.07, 3, 1, 0, 1], ferry: [1.5, 2.6, 0.95, 1.0, 1.05, 0.06, 1, 2, 0, 0], cabin: [1.25, 2.5, 0.98, 0.95, 1.0, 0.04, 1, 1, 0, 0], port: [2.6, 2.6, 0.45, 0.45, 1.3, 0.05, 1, 1, 0, 0], loft: [4.6, 4.4, 3.2, 2.4, 1.0, 0.09, 5, 4, 3, 0], small: [4.2, 3.4, 1.0, 1.05, 1.2, 0.12, 2, 2, 1, 0], park: [6.0, 3.05, 5.5, 1.5, 1.25, 0.0, 1, 1, 0, 2], hotel: [3.3, 3.1, 1.7, 1.5, 0.8, 0.08, 2, 1, 0, 0], lounge: [2.85, 5.2, 2.45, 4.1, 0.7, 0.07, 2, 4, 0, 0], bridge: [1.6, 2.8, 1.46, 1.5, 0.75, 0.05, 1, 1, 0, 0],
};
export const WIN_ID = Object.fromEntries(Object.keys(WINS).map((k, i) => [k, i]));
const F = { X: 1, x: 2, Y: 4, y: 8, Z: 16, z: 32 }; export const SIDES = 51, ALL = 63, NOBOT = 55;

export class Lines {
  constructor() { this.n = 0; this.cap = 512; this.d = new Float32Array(this.cap * 8); this.c = new Uint8Array(this.cap * 4); this.o = new Float32Array(this.cap * 4); }
  add(x0, y0, z0, r0, x1, y1, z1, r1, c, gloss = 0.4) {
    if (this.n === this.cap) { this.cap *= 2; for (const [k, s] of [['d', 8], ['c', 4], ['o', 4]]) { const a = new this[k].constructor(this.cap * s); a.set(this[k]); this[k] = a; } }
    const i = this.n++, d = this.d, k = i * 8; d[k] = x0; d[k + 1] = y0; d[k + 2] = z0; d[k + 3] = r0; d[k + 4] = x1; d[k + 5] = y1; d[k + 6] = z1; d[k + 7] = r1; this.c[i * 4] = c[0]; this.c[i * 4 + 1] = c[1]; this.c[i * 4 + 2] = c[2]; this.c[i * 4 + 3] = gloss * 255;
  }
  // Copies another set moved to (x, y, z) and turned by yaw; `sway` lets it rock with a moored hull standing there.
  stamp(src, x, y, z, yaw, [sx, sy, sz] = [1, 1, 1], sway = 0) {
    const c = Math.cos(yaw), s = Math.sin(yaw), d = src.d, w = Math.min(sx, sz); for (let i = 0; i < src.n; i++) { const k = i * 8, X = d[k] * sx, Z = d[k + 2] * sz, U = d[k + 4] * sx, W = d[k + 6] * sz; this.add(x + c * X + s * Z, y + d[k + 1] * sy, z - s * X + c * Z, d[k + 3] * w, x + c * U + s * W, y + d[k + 5] * sy, z - s * U + c * W, d[k + 7] * w, src.c.subarray(i * 4, i * 4 + 3), src.c[i * 4 + 3] / 255); const o = (this.n - 1) * 4; this.o[o] = x; this.o[o + 1] = z; this.o[o + 2] = yaw; this.o[o + 3] = sway; }
  }
}

export class Geo {
  constructor(cap = 2048) { this.cap = cap; this.icap = cap * 2; this.n = this.ni = 0; this.P = new Float32Array(cap * 3); this.N = new Int8Array(cap * 4); this.C = new Uint8Array(cap * 4); this.M = new Uint8Array(cap * 4); this.U = new Float32Array(cap * 2); this.I = new Uint32Array(this.icap); this.T = [1, 0, 0, 0, 1, 0, 0, 0, 1, 0, 0, 0]; this.neg = false; this.st = []; this.L = new Lines(); this.use('#808080'); }
  get tris() { return this.ni / 3; }
  // thin: size in metres of a sliver that is dropped once it is narrower than about two pixels; `edge` draws the line that takes its place.
  use(color, kind = 0, rough = 0.7, { metal = 0, aux = 0, tint = 0, thin = 0 } = {}) { const c = rgb(color); this.c0 = c[0]; this.c1 = c[1]; this.c2 = c[2]; this.c3 = tint * 255; this.m0 = rough * 255; this.m1 = metal * 255; this.m2 = kind + (thin ? 32 * Math.max(1, Math.min(7, Math.round(thin / 0.12))) : 0); this.m3 = Math.min(255, aux * 255); return this; }
  // Nested frames: translate, then yaw, pitch, roll (radians), then scale. sx < 0 mirrors.
  push(x, y, z, yaw = 0, pitch = 0, roll = 0, sx = 1, sy = sx < 0 ? -sx : sx, sz = sy) {
    this.st.push(this.T, this.neg); const T = this.T, cy = Math.cos(yaw), s1 = Math.sin(yaw), cp = Math.cos(pitch), sp = Math.sin(pitch), cr = Math.cos(roll), sr = Math.sin(roll);
    const a = [(cy * cr + s1 * sp * sr) * sx, (-cy * sr + s1 * sp * cr) * sy, s1 * cp * sz, cp * sr * sx, cp * cr * sy, -sp * sz, (-s1 * cr + cy * sp * sr) * sx, (s1 * sr + cy * sp * cr) * sy, cy * cp * sz], R = new Array(12);
    for (let i = 0; i < 3; i++) { const p = T[i * 3], q = T[i * 3 + 1], r = T[i * 3 + 2]; for (let j = 0; j < 3; j++) R[i * 3 + j] = p * a[j] + q * a[3 + j] + r * a[6 + j]; R[9 + i] = p * x + q * y + r * z + T[9 + i]; } this.T = R; if (sx * sy * sz < 0) this.neg = !this.neg; return this;
  }
  pop() { this.neg = this.st.pop(); this.T = this.st.pop(); return this; }
  in(x, y, z, yaw, fn) { this.push(x, y, z, yaw); fn(this); return this.pop(); }
  both(fn) { fn(1); this.push(0, 0, 0, 0, 0, 0, -1, 1, 1); fn(-1); return this.pop(); }
  grow() { this.cap *= 2; for (const [k, s] of [['P', 3], ['N', 4], ['C', 4], ['M', 4], ['U', 2]]) { const a = new this[k].constructor(this.cap * s); a.set(this[k]); this[k] = a; } }
  v(x, y, z, nx, ny, nz, u = 0, w = 0) {
    if (this.n === this.cap) this.grow(); const T = this.T, i = this.n++, p = i * 3, q = i * 4; this.P[p] = T[0] * x + T[1] * y + T[2] * z + T[9]; this.P[p + 1] = T[3] * x + T[4] * y + T[5] * z + T[10]; this.P[p + 2] = T[6] * x + T[7] * y + T[8] * z + T[11];
    const a = T[0] * nx + T[1] * ny + T[2] * nz, b = T[3] * nx + T[4] * ny + T[5] * nz, c = T[6] * nx + T[7] * ny + T[8] * nz, l = 127 / (Math.sqrt(a * a + b * b + c * c) || 1); this.N[q] = a * l; this.N[q + 1] = b * l; this.N[q + 2] = c * l;
    this.C[q] = this.c0; this.C[q + 1] = this.c1; this.C[q + 2] = this.c2; this.C[q + 3] = this.c3; this.M[q] = this.m0; this.M[q + 1] = this.m1; this.M[q + 2] = this.m2; this.M[q + 3] = this.m3; this.U[i * 2] = u; this.U[i * 2 + 1] = w; return i;
  }
  f(a, b, c) { if (this.ni + 3 > this.icap) { this.icap *= 2; const x = new Uint32Array(this.icap); x.set(this.I); this.I = x; } if (this.neg) { this.I[this.ni++] = a; this.I[this.ni++] = c; this.I[this.ni++] = b; } else { this.I[this.ni++] = a; this.I[this.ni++] = b; this.I[this.ni++] = c; } }
  // Counter-clockwise seen from outside; u runs a to b and v runs a to d, in metres.
  q(ax, ay, az, bx, by, bz, cx, cy, cz, dx, dy, dz, u0 = 0, v0 = 0) {
    const ex = cx - ax, ey = cy - ay, ez = cz - az, fx = dx - bx, fy = dy - by, fz = dz - bz, nx = ey * fz - ez * fy, ny = ez * fx - ex * fz, nz = ex * fy - ey * fx, w = Math.hypot(bx - ax, by - ay, bz - az), h = Math.hypot(dx - ax, dy - ay, dz - az), w2 = Math.hypot(cx - dx, cy - dy, cz - dz), h2 = Math.hypot(cx - bx, cy - by, cz - bz), k = (w - w2) / 2;
    const a = this.v(ax, ay, az, nx, ny, nz, u0, v0), b = this.v(bx, by, bz, nx, ny, nz, u0 + w, v0), c = this.v(cx, cy, cz, nx, ny, nz, u0 + w - k, v0 + h2), d = this.v(dx, dy, dz, nx, ny, nz, u0 + k, v0 + h); this.f(a, b, c); this.f(a, c, d); return this;
  }
  t(ax, ay, az, bx, by, bz, cx, cy, cz, u0 = 0, v0 = 0) { const ex = bx - ax, ey = by - ay, ez = bz - az, fx = cx - ax, fy = cy - ay, fz = cz - az, nx = ey * fz - ez * fy, ny = ez * fx - ex * fz, nz = ex * fy - ey * fx, w = Math.hypot(ex, ey, ez) || 1, t = (ex * fx + ey * fy + ez * fz) / w, h = Math.sqrt(Math.max(0, fx * fx + fy * fy + fz * fz - t * t)); this.f(this.v(ax, ay, az, nx, ny, nz, u0, v0), this.v(bx, by, bz, nx, ny, nz, u0 + w, v0), this.v(cx, cy, cz, nx, ny, nz, u0 + t, v0 + h)); return this; }
  // Box by corners. m is a mask of faces to draw; b chamfers the top edges.
  box(x0, y0, z0, x1, y1, z1, m = NOBOT, b = 0) {
    const t = y1 - b; if (m & F.Z) this.q(x0, y0, z1, x1, y0, z1, x1, t, z1, x0, t, z1); if (m & F.z) this.q(x1, y0, z0, x0, y0, z0, x0, t, z0, x1, t, z0); if (m & F.X) this.q(x1, y0, z1, x1, y0, z0, x1, t, z0, x1, t, z1); if (m & F.x) this.q(x0, y0, z0, x0, y0, z1, x0, t, z1, x0, t, z0);
    if (b > 0) { const X0 = x0 + b, X1 = x1 - b, Z0 = z0 + b, Z1 = z1 - b; this.q(x0, t, z1, x1, t, z1, X1, y1, Z1, X0, y1, Z1); this.q(x1, t, z0, x0, t, z0, X0, y1, Z0, X1, y1, Z0); this.q(x1, t, z1, x1, t, z0, X1, y1, Z0, X1, y1, Z1); this.q(x0, t, z0, x0, t, z1, X0, y1, Z1, X0, y1, Z0); this.q(X0, y1, Z1, X1, y1, Z1, X1, y1, Z0, X0, y1, Z0); }
    else if (m & F.Y) this.q(x0, y1, z1, x1, y1, z1, x1, y1, z0, x0, y1, z0); if (m & F.y) this.q(x0, y0, z0, x1, y0, z0, x1, y0, z1, x0, y0, z1); return this;
  }
  cbox(cx, y0, cz, w, h, d, m, b) { return this.box(cx - w / 2, y0, cz - d / 2, cx + w / 2, y0 + h, cz + d / 2, m, b); }
  // Box between two points: a beam of width w and height h.
  beam(x0, y0, z0, x1, y1, z1, w, h) { const dx = x1 - x0, dy = y1 - y0, dz = z1 - z0, l = Math.hypot(dx, dy, dz); this.push(x0, y0, z0, Math.atan2(dx, dz), -Math.asin(dy / l)); this.box(-w / 2, -h / 2, 0, w / 2, h / 2, l, ALL); return this.pop(); }
  // Round bar between two points, seg sides, open or capped (caps: 1 start, 2 end).
  cyl(x0, y0, z0, x1, y1, z1, r0, r1 = r0, seg = 8, caps = 2, v0 = 0) {
    let dx = x1 - x0, dy = y1 - y0, dz = z1 - z0; const l = Math.hypot(dx, dy, dz) || 1; dx /= l; dy /= l; dz /= l; let ax, ay, az; if (Math.abs(dy) > 0.95) { ax = 1; ay = 0; az = 0; } else { ax = 0; ay = 1; az = 0; } let ux = ay * dz - az * dy, uy = az * dx - ax * dz, uz = ax * dy - ay * dx; const m = Math.hypot(ux, uy, uz); ux /= m; uy /= m; uz /= m; const wx = dy * uz - dz * uy, wy = dz * ux - dx * uz, wz = dx * uy - dy * ux, sl = (r0 - r1) / l;
    const base = this.n; for (let j = 0; j <= seg; j++) { const t = j / seg * 6.283185307, c = Math.cos(t), s = Math.sin(t), nx = ux * c + wx * s, ny = uy * c + wy * s, nz = uz * c + wz * s, u = t * r0; this.v(x0 + nx * r0, y0 + ny * r0, z0 + nz * r0, nx + dx * sl, ny + dy * sl, nz + dz * sl, u, v0); this.v(x1 + nx * r1, y1 + ny * r1, z1 + nz * r1, nx + dx * sl, ny + dy * sl, nz + dz * sl, u, v0 + l); }
    for (let j = 0; j < seg; j++) { const a = base + j * 2; this.f(a, a + 2, a + 3); this.f(a, a + 3, a + 1); }
    for (const e of [1, 2]) if (caps & e) { const s = e === 1 ? -1 : 1, r = e === 1 ? r0 : r1, X = e === 1 ? x0 : x1, Y = e === 1 ? y0 : y1, Z = e === 1 ? z0 : z1; if (r < 1e-4) continue; const c0 = this.n; for (let j = 0; j < seg; j++) { const t = j / seg * 6.283185307, c = Math.cos(t), q = Math.sin(t); this.v(X + (ux * c + wx * q) * r, Y + (uy * c + wy * q) * r, Z + (uz * c + wz * q) * r, dx * s, dy * s, dz * s, c * r, q * r); } for (let j = 1; j < seg - 1; j++) s > 0 ? this.f(c0, c0 + j, c0 + j + 1) : this.f(c0, c0 + j + 1, c0 + j); }
    return this;
  }
  // Surface of revolution about a vertical axis; profile [r, y, r, y, ...] from bottom to top. Each band is smooth around and flat along unless smooth.
  rev(cx, cy, cz, prof, seg = 16, a0 = 0, a1 = 6.283185307) {
    for (let i = 0; i + 3 < prof.length; i += 2) { const r0 = prof[i], y0 = prof[i + 1], r1 = prof[i + 2], y1 = prof[i + 3], dr = r1 - r0, dy = y1 - y0, base = this.n; if (Math.abs(dr) + Math.abs(dy) < 1e-6) continue; const l = Math.hypot(dr, dy), nr = dy / l, ny = -dr / l; for (let j = 0; j <= seg; j++) { const t = a0 + (a1 - a0) * j / seg, c = Math.cos(t), s = Math.sin(t), u = -t * Math.max(r0, r1); this.v(cx + c * r0, cy + y0, cz + s * r0, c * nr, ny, s * nr, u, y0); this.v(cx + c * r1, cy + y1, cz + s * r1, c * nr, ny, s * nr, u, y0 + l); } for (let j = 0; j < seg; j++) { const a = base + j * 2; if (r1 > 1e-5) this.f(a, a + 1, a + 3); if (r0 > 1e-5) this.f(a, a + 3, a + 2); } } return this;
  }
  ball(cx, cy, cz, r, seg = 10, ry = r) { const n = Math.max(3, seg >> 1), base = this.n; for (let i = 0; i <= n; i++) { const a = -Math.PI / 2 + Math.PI * i / n, c = Math.cos(a), s = Math.sin(a); for (let j = 0; j <= seg; j++) { const t = j / seg * 6.283185307, X = c * Math.cos(t), Z = c * Math.sin(t); this.v(cx + X * r, cy + s * ry, cz + Z * r, X / r, s / ry, Z / r, t * r, a * r); } } for (let i = 0; i < n; i++) for (let j = 0; j < seg; j++) { const a = base + i * (seg + 1) + j, b = a + seg + 1; if (i < n - 1) this.f(a, b, b + 1); if (i > 0) this.f(a, b + 1, a + 1); } return this; }
  // Smooth surface through a grid of points: rows of flat [x, y, z, ...] with equal counts. Outward is (next in row) x (next row). uv: along the row and the row number, or the height (vy), or z and x (uz).
  grid(rows, { flip = false, vy = false, uz = false } = {}) {
    const m = rows.length, n = rows[0].length / 3, base = this.n; for (let i = 0; i < m; i++) { const R = rows[i], A = rows[Math.max(0, i - 1)], B = rows[Math.min(m - 1, i + 1)]; let u = 0; for (let j = 0; j < n; j++) { const k = j * 3, a = Math.max(0, j - 1) * 3, b = Math.min(n - 1, j + 1) * 3; if (j) u += Math.hypot(R[k] - R[k - 3], R[k + 1] - R[k - 2], R[k + 2] - R[k - 1]); const ex = R[b] - R[a], ey = R[b + 1] - R[a + 1], ez = R[b + 2] - R[a + 2], fx = B[k] - A[k], fy = B[k + 1] - A[k + 1], fz = B[k + 2] - A[k + 2]; let nx = ey * fz - ez * fy, ny = ez * fx - ex * fz, nz = ex * fy - ey * fx; if (flip) { nx = -nx; ny = -ny; nz = -nz; } if (nx * nx + ny * ny + nz * nz < 1e-12) { nx = 0; ny = 1; nz = 0; } this.v(R[k], R[k + 1], R[k + 2], nx, ny, nz, uz ? R[k + 2] : u, uz ? R[k] : vy ? R[k + 1] : i); } }
    for (let i = 0; i < m - 1; i++) for (let j = 0; j < n - 1; j++) { const a = base + i * n + j, b = a + 1, c = a + n, d = c + 1; if (flip) { this.f(a, d, b); this.f(a, c, d); } else { this.f(a, b, d); this.f(a, d, c); } } return this;
  }
  tube(path, r, seg = 6) { for (let i = 0; i + 5 < path.length; i += 3) this.cyl(path[i], path[i + 1], path[i + 2], path[i + 3], path[i + 4], path[i + 5], r, r, seg, i + 6 >= path.length ? 3 : 1); return this; }
  flat(ring, y, up = true, holes = null) {
    const c = [], h = []; for (let i = 0; i < ring.length; i += 2) c.push(new THREE.Vector2(ring[i], ring[i + 1])); if (holes) for (const r of holes) { const o = []; for (let i = 0; i < r.length; i += 2) o.push(new THREE.Vector2(r[i], r[i + 1])); h.push(o); }
    const T = THREE.ShapeUtils.triangulateShape(c, h), base = this.n, fy = typeof y === 'function' ? y : () => y; for (const o of [c, ...h]) for (const p of o) this.v(p.x, fy(p.x, p.y), p.y, 0, up ? 1 : -1, 0, p.x, p.y);
    for (const [a, b, d] of T) { const A = base + a, B = base + b, D = base + d, q = (i, j) => this.U[i * 2 + j], s = (q(B, 0) - q(A, 0)) * (q(D, 1) - q(A, 1)) - (q(B, 1) - q(A, 1)) * (q(D, 0) - q(A, 0)); if ((s < 0) === up) this.f(A, B, D); else this.f(A, D, B); } return this;
  }
  // Vertical wall on the edge a to b of a positive ring, seen from outside. u starts at b.
  wall(ax, az, bx, bz, y0, y1, u0 = 0, v0 = 0) { return this.q(bx, y0, bz, ax, y0, az, ax, y1, az, bx, y1, bz, u0, v0); }
  walls(ring, y0, y1) { let u = 0; const n = ring.length; for (let i = 0; i < n; i += 2) { const j = (i + 2) % n; this.wall(ring[i], ring[i + 1], ring[j], ring[j + 1], y0, y1, u, y0); u += Math.hypot(ring[j] - ring[i], ring[j + 1] - ring[i + 1]); } return this; }
  prism(ring, y0, y1) { this.walls(ring, y0, y1); return this.flat(ring, y1); }
  edge(x0, y0, z0, x1, y1, z1, r, color, gloss = 0.2) { return this.line(x0, y0, z0, x1, y1, z1, -r, -r, color, gloss); }
  line(x0, y0, z0, x1, y1, z1, r0, r1, color, gloss) { const T = this.T, s = Math.hypot(T[0], T[3], T[6]); this.L.add(T[0] * x0 + T[1] * y0 + T[2] * z0 + T[9], T[3] * x0 + T[4] * y0 + T[5] * z0 + T[10], T[6] * x0 + T[7] * y0 + T[8] * z0 + T[11], r0 * s, T[0] * x1 + T[1] * y1 + T[2] * z1 + T[9], T[3] * x1 + T[4] * y1 + T[5] * z1 + T[10], T[6] * x1 + T[7] * y1 + T[8] * z1 + T[11], r1 * s, rgb(color), gloss); return this; }
  build() {
    const n = this.n, g = new THREE.BufferGeometry(), P = this.P.slice(0, n * 3); g.setAttribute('position', new THREE.BufferAttribute(P, 3)); g.setAttribute('normal', new THREE.BufferAttribute(this.N.slice(0, n * 4), 4, true)); g.setAttribute('aCol', new THREE.BufferAttribute(this.C.slice(0, n * 4), 4, true)); g.setAttribute('aMat', new THREE.BufferAttribute(this.M.slice(0, n * 4), 4, false)); g.setAttribute('aUv', new THREE.BufferAttribute(this.U.slice(0, n * 2), 2));
    g.setIndex(new THREE.BufferAttribute(n > 65535 ? this.I.slice(0, this.ni) : Uint16Array.from(this.I.subarray(0, this.ni)), 1)); let a = 1e9, b = 1e9, c = 1e9, d = -1e9, e = -1e9, f = -1e9; for (let i = 0; i < P.length; i += 3) { const x = P[i], y = P[i + 1], z = P[i + 2]; if (x < a) a = x; if (x > d) d = x; if (y < b) b = y; if (y > e) e = y; if (z < c) c = z; if (z > f) f = z; }
    g.boundingBox = new THREE.Box3(new THREE.Vector3(a, b, c), new THREE.Vector3(d, e, f)); g.boundingSphere = g.boundingBox.getBoundingSphere(new THREE.Sphere()); return g;
  }
}
// Plan helpers on flat rings.
export const ringArea = r => { let a = 0; for (let i = 0, j = r.length - 2; i < r.length; j = i, i += 2) a += r[j] * r[i + 1] - r[i] * r[j + 1]; return a / 2; };
export function inset(r, d) { const n = r.length / 2, o = new Array(r.length); for (let i = 0; i < n; i++) { const a = (i + n - 1) % n, b = (i + 1) % n, x = r[i * 2], z = r[i * 2 + 1]; let ax = x - r[a * 2], az = z - r[a * 2 + 1], bx = r[b * 2] - x, bz = r[b * 2 + 1] - z; const la = Math.hypot(ax, az) || 1, lb = Math.hypot(bx, bz) || 1; ax /= la; az /= la; bx /= lb; bz /= lb; const n1x = -az, n1z = ax, n2x = -bz, n2z = bx, k = Math.max(0.35, 1 + n1x * n2x + n1z * n2z); o[i * 2] = x + (n1x + n2x) / k * d; o[i * 2 + 1] = z + (n1z + n2z) / k * d; } return o; }
export const rect = (cx, cz, w, l, yaw) => { const c = Math.cos(yaw), s = Math.sin(yaw), p = (x, z) => [cx + c * x + s * z, cz - s * x + c * z]; return [...p(-w / 2, -l / 2), ...p(w / 2, -l / 2), ...p(w / 2, l / 2), ...p(-w / 2, l / 2)]; };
// Tightest box along the longest edge: centre, width, length, yaw (length runs along local z).
export function fitRect(r) { let best = null; for (let i = 0; i < r.length; i += 2) { const j = (i + 2) % r.length, dx = r[j] - r[i], dz = r[j + 1] - r[i + 1], l = Math.hypot(dx, dz); if (l < 2) continue; const ux = dx / l, uz = dz / l; let a = 1e9, b = -1e9, c = 1e9, d = -1e9; for (let k = 0; k < r.length; k += 2) { const p = r[k] * ux + r[k + 1] * uz, q = -r[k] * uz + r[k + 1] * ux; a = Math.min(a, p); b = Math.max(b, p); c = Math.min(c, q); d = Math.max(d, q); } const A = (b - a) * (d - c); if (!best || A < best.A - 0.5) { const m = (a + b) / 2, n = (c + d) / 2; best = { A, x: m * ux - n * uz, z: m * uz + n * ux, w: d - c, l: b - a, yaw: Math.atan2(ux, uz) }; } } if (best.w > best.l) { const t = best.w; best.w = best.l; best.l = t; best.yaw += Math.PI / 2; } return best; }
export const rand = seed => { let s = seed >>> 0; return () => { s = (s + 0x6D2B79F5) | 0; let t = Math.imul(s ^ (s >>> 15), 1 | s); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; }; };
