import * as THREE from 'three';

// Geometry writer for large static structures. Everything goes straight into typed arrays, so a landmark costs a few milliseconds.
// Vertex: position f32x3 (world metres), normal i8x4n (w = cavity), uv f32x2 (metres, or cells for window styles), colour u8x4n (sRGB, roughness), tag u8x4 (style, sun tile, seed, extra).
// Outlines are lists of [x, z]. Walls run left to right as seen from outside; `ccw` puts any outline into that order.
export const hex = (c, rough = 0.85) => { const v = typeof c === 'string' ? parseInt(c.slice(1), 16) : c; return ((Math.round(rough * 255) << 24) | ((v & 255) << 16) | (v & 0xff00) | (v >> 16)) >>> 0; };
export const shade = (c, k) => { const v = typeof c === 'string' ? parseInt(c.slice(1), 16) : c, f = x => Math.max(0, Math.min(255, Math.round(x * k))); return (f(v >> 16) << 16) | (f((v >> 8) & 255) << 8) | f(v & 255); };
export const area = P => { let a = 0; for (let i = 0, j = P.length - 1; i < P.length; j = i++) a += P[j][0] * P[i][1] - P[i][0] * P[j][1]; return a / 2; };
export const ccw = P => area(P) > 0 ? P.slice().reverse() : P;
export const centroid = P => { let a = 0, x = 0, z = 0; for (let i = 0, j = P.length - 1; i < P.length; j = i++) { const k = P[j][0] * P[i][1] - P[i][0] * P[j][1]; a += k; x += (P[j][0] + P[i][0]) * k; z += (P[j][1] + P[i][1]) * k; } return [x / (3 * a), z / (3 * a)]; };
export const bounds = P => { let a = 1e9, b = 1e9, c = -1e9, d = -1e9; for (const [x, z] of P) { a = Math.min(a, x); b = Math.min(b, z); c = Math.max(c, x); d = Math.max(d, z); } return [a, b, c, d]; };
export const inside = (P, x, z) => { let c = false; for (let i = 0, j = P.length - 1; i < P.length; j = i++) { const [a, b] = P[i], [d, e] = P[j]; if ((b > z) !== (e > z) && x < (d - a) * (z - b) / (e - b) + a) c = !c; } return c; };
// Move every edge out by d with mitred corners.
export function offset(P, d) { const n = P.length, out = []; for (let i = 0; i < n; i++) { const a = P[(i + n - 1) % n], b = P[i], c = P[(i + 1) % n]; let x0 = b[0] - a[0], z0 = b[1] - a[1], x1 = c[0] - b[0], z1 = c[1] - b[1]; const l0 = Math.hypot(x0, z0) || 1, l1 = Math.hypot(x1, z1) || 1; const nx = -z0 / l0, nz = x0 / l0, mx = -z1 / l1, mz = x1 / l1, k = Math.max(0.35, 1 + nx * mx + nz * mz); out.push([b[0] + (nx + mx) / k * d, b[1] + (nz + mz) / k * d]); } return out; }
export const rect = (cx, cz, w, d, rot = 0) => { const c = Math.cos(rot), s = Math.sin(rot); return [[-w / 2, d / 2], [w / 2, d / 2], [w / 2, -d / 2], [-w / 2, -d / 2]].map(([x, z]) => [cx + x * c + z * s, cz - x * s + z * c]); };
export const ngon = (cx, cz, r, n, a0 = 0) => Array.from({ length: n }, (_, i) => { const a = a0 - i / n * Math.PI * 2; return [cx + r * Math.cos(a), cz + r * Math.sin(a)]; });
// Shrink a rounded or many-sided outline towards a centre.
export const scale = (P, k, c = centroid(P)) => P.map(([x, z]) => [c[0] + (x - c[0]) * k, c[1] + (z - c[1]) * k]);
// Cut the corners of an outline (chamfer) by distance d; `seg` > 1 rounds them.
export function bevel(P, d, seg = 1) { const n = P.length, out = []; for (let i = 0; i < n; i++) { const a = P[(i + n - 1) % n], b = P[i], c = P[(i + 1) % n], l0 = Math.hypot(a[0] - b[0], a[1] - b[1]), l1 = Math.hypot(c[0] - b[0], c[1] - b[1]), e = Math.min(d, l0 * 0.49, l1 * 0.49); const p = [b[0] + (a[0] - b[0]) / l0 * e, b[1] + (a[1] - b[1]) / l0 * e], q = [b[0] + (c[0] - b[0]) / l1 * e, b[1] + (c[1] - b[1]) / l1 * e]; for (let k = 0; k <= seg; k++) { const t = k / seg, u = 1 - t; out.push([u * u * p[0] + 2 * u * t * b[0] + t * t * q[0], u * u * p[1] + 2 * u * t * b[1] + t * t * q[1]]); } } return out; }

export class Geo {
  constructor(cap = 1 << 14) { this.n = 0; this.m = 0; this.cap = 0; this.icap = 0; this.grow(cap); this.growI(cap * 2); this.ox = 0; this.oy = 0; this.oz = 0; this.c = 1; this.s = 0; this.C = hex(0xc8c2b4); this.sty = 1; this.tile = 0; this.seed = 0; this.ex = 0; this.ao = 127; this.Y = 1; }
  grow(cap) { const P = new Float32Array(cap * 3), N = new Uint32Array(cap), U = new Float32Array(cap * 2), C = new Uint32Array(cap), Y = new Uint32Array(cap); if (this.n) { P.set(this.P); N.set(this.N); U.set(this.U); C.set(this.K); Y.set(this.S); } this.P = P; this.N = N; this.U = U; this.K = C; this.S = Y; this.cap = cap; }
  growI(cap) { const I = new Uint32Array(cap); if (this.m) I.set(this.I); this.I = I; this.icap = cap; }
  // Surface state. `sty` is a style number from styles.js; seed varies window and weather patterns between parts.
  use(col, { rough = 0.85, sty = this.sty, seed = this.seed, ex = 0, ao = 1 } = {}) { this.C = typeof col === 'number' && col > 0xffffff ? col : hex(col, rough); this.sty = sty; this.seed = seed & 255; this.ex = ex & 255; this.ao = Math.round(ao * 127); this.tag(); return this; }
  // Second byte: the sun tile, and above it what does not fit into the first byte of the style's number.
  tag() { this.Y = ((this.sty & 255) | ((this.tile | (this.sty >> 8) << 5) << 8) | (this.seed << 16) | (this.ex << 24)) >>> 0; }
  setTile(t) { this.tile = t; this.tag(); return this; }
  // Local frame: origin and rotation about y (radians, counter-clockwise seen from above).
  place(x, y, z) { return [this.ox + x * this.c + z * this.s, this.oy + y, this.oz - x * this.s + z * this.c]; } // where a point of the present frame lies in the world
  at(x = 0, y = 0, z = 0, rot = 0) { this.ox = x; this.oy = y; this.oz = z; this.c = Math.cos(rot); this.s = Math.sin(rot); return this; }
  v(x, y, z, nx, ny, nz, u, v) {
    if (this.n >= this.cap) this.grow(this.cap * 2); const i = this.n++, c = this.c, s = this.s, P = this.P, j = i * 3; P[j] = this.ox + x * c + z * s; P[j + 1] = this.oy + y; P[j + 2] = this.oz - x * s + z * c;
    const X = nx * c + nz * s, Z = -nx * s + nz * c; this.N[i] = ((Math.round(X * 127) & 255) | ((Math.round(ny * 127) & 255) << 8) | ((Math.round(Z * 127) & 255) << 16) | (this.ao << 24)) >>> 0; this.U[i * 2] = u; this.U[i * 2 + 1] = v; this.K[i] = this.C; this.S[i] = this.Y; return i;
  }
  t(a, b, c) { if (this.m + 3 > this.icap) this.growI(this.icap * 2); const I = this.I; I[this.m++] = a; I[this.m++] = b; I[this.m++] = c; }
  // Quad a (bottom left), b (bottom right), c (top right), d (top left) seen from outside.
  quad(ax, ay, az, bx, by, bz, cx, cy, cz, dx, dy, dz, u0 = 0, v0 = 0, u1 = 1, v1 = 1) {
    const ex = cx - ax, ey = cy - ay, ez = cz - az, fx = dx - bx, fy = dy - by, fz = dz - bz; let nx = ey * fz - ez * fy, ny = ez * fx - ex * fz, nz = ex * fy - ey * fx; const l = Math.sqrt(nx * nx + ny * ny + nz * nz); if (l < 1e-9) return; nx /= l; ny /= l; nz /= l;
    const i = this.v(ax, ay, az, nx, ny, nz, u0, v0); this.v(bx, by, bz, nx, ny, nz, u1, v0); this.v(cx, cy, cz, nx, ny, nz, u1, v1); this.v(dx, dy, dz, nx, ny, nz, u0, v1); this.t(i, i + 1, i + 2); this.t(i, i + 2, i + 3);
  }
  // Same with a uv per corner (sloped or tapering faces).
  quad8(ax, ay, az, bx, by, bz, cx, cy, cz, dx, dy, dz, ua, va, ub, vb, uc, vc, ud, vd) {
    const ex = cx - ax, ey = cy - ay, ez = cz - az, fx = dx - bx, fy = dy - by, fz = dz - bz; let nx = ey * fz - ez * fy, ny = ez * fx - ex * fz, nz = ex * fy - ey * fx; const l = Math.sqrt(nx * nx + ny * ny + nz * nz); if (l < 1e-9) return; nx /= l; ny /= l; nz /= l;
    const i = this.v(ax, ay, az, nx, ny, nz, ua, va); this.v(bx, by, bz, nx, ny, nz, ub, vb); this.v(cx, cy, cz, nx, ny, nz, uc, vc); this.v(dx, dy, dz, nx, ny, nz, ud, vd); this.t(i, i + 1, i + 2); this.t(i, i + 2, i + 3);
  }
  tri(ax, ay, az, bx, by, bz, cx, cy, cz) {
    const ex = bx - ax, ey = by - ay, ez = bz - az, fx = cx - ax, fy = cy - ay, fz = cz - az; let nx = ey * fz - ez * fy, ny = ez * fx - ex * fz, nz = ex * fy - ey * fx; const l = Math.sqrt(nx * nx + ny * ny + nz * nz); if (l < 1e-9) return; nx /= l; ny /= l; nz /= l;
    const h = Math.abs(ny) > 0.8, U = (x, y, z) => h ? x : x * nz - z * nx, V = (x, y, z) => h ? -z : y; const i = this.v(ax, ay, az, nx, ny, nz, U(ax, ay, az), V(ax, ay, az)); this.v(bx, by, bz, nx, ny, nz, U(bx, by, bz), V(bx, by, bz)); this.v(cx, cy, cz, nx, ny, nz, U(cx, cy, cz), V(cx, cy, cz)); this.t(i, i + 1, i + 2);
  }
  // Vertical wall from a to b (left to right from outside).
  wall(ax, az, bx, bz, y0, y1, u0, v0, u1, v1) { if (u0 === undefined) { u0 = 0; v0 = y0; u1 = Math.hypot(bx - ax, bz - az); v1 = y1; } this.quad(ax, y0, az, bx, y0, bz, bx, y1, bz, ax, y1, az, u0, v0, u1, v1); }
  // Axis-aligned box in the local frame. skip: string of faces to leave out from 'lrbtfk' (left right bottom top front(+z) back(-z)).
  box(x0, y0, z0, x1, y1, z1, skip = 'b') {
    const w = x1 - x0, h = y1 - y0, d = z1 - z0; if (!skip.includes('f')) this.quad(x0, y0, z1, x1, y0, z1, x1, y1, z1, x0, y1, z1, 0, y0, w, y1); if (!skip.includes('k')) this.quad(x1, y0, z0, x0, y0, z0, x0, y1, z0, x1, y1, z0, 0, y0, w, y1);
    if (!skip.includes('r')) this.quad(x1, y0, z1, x1, y0, z0, x1, y1, z0, x1, y1, z1, 0, y0, d, y1); if (!skip.includes('l')) this.quad(x0, y0, z0, x0, y0, z1, x0, y1, z1, x0, y1, z0, 0, y0, d, y1); if (!skip.includes('t')) this.quad(x0, y1, z1, x1, y1, z1, x1, y1, z0, x0, y1, z0, x0, z0, x1, z1); if (!skip.includes('b')) this.quad(x0, y0, z0, x1, y0, z0, x1, y0, z1, x0, y0, z1, x0, z0, x1, z1); return this;
  }
  cbox(cx, cy, cz, w, h, d, skip = '') { return this.box(cx - w / 2, cy - h / 2, cz - d / 2, cx + w / 2, cy + h / 2, cz + d / 2, skip); }
  // Extruded outline. `cell` = [bay, floor] in metres fits whole cells to each wall for window styles; walls shorter than `min` go plain in style `blank`.
  prism(P, y0, y1, { cell = null, floors = 0, min = 0.62, blank = 1, cap = true, roof = null, roofSty = 2, u0 = 0, skip = null, pad = 0 } = {}) {
    const n = P.length, C = this.C, S = this.sty; let u = u0; const nf = cell ? (floors || Math.max(1, Math.round((y1 - y0) / cell[1]))) : 0;
    for (let i = 0; i < n; i++) { if (skip && skip(i)) continue; const a = P[i], b = P[(i + 1) % n], L = Math.hypot(b[0] - a[0], b[1] - a[1]); if (L < 1e-3) continue;
      if (cell && L > cell[0] * min) { const k = Math.max(1, Math.round((L - pad * 2) / cell[0])), p = pad / ((L - pad * 2) / k); if (pad && this.pad !== false) { const ex = (b[0] - a[0]) / L * pad, ez = (b[1] - a[1]) / L * pad; this.sty = blank; this.tag(); this.wall(a[0], a[1], a[0] + ex, a[1] + ez, y0, y1); this.wall(b[0] - ex, b[1] - ez, b[0], b[1], y0, y1); this.sty = S; this.tag(); this.wall(a[0] + ex, a[1] + ez, b[0] - ex, b[1] - ez, y0, y1, 0, 0, k, nf); } else this.wall(a[0], a[1], b[0], b[1], y0, y1, 0, 0, k, nf); }
      else { if (cell) { this.sty = blank; this.tag(); } this.wall(a[0], a[1], b[0], b[1], y0, y1, u, y0, u + L, y1); u += L; if (cell) { this.sty = S; this.tag(); } } }
    if (cap) { if (roof != null) { this.C = typeof roof === 'number' && roof > 0xffffff ? roof : hex(roof, 0.92); this.sty = roofSty; this.tag(); } this.cap2(P, y1); this.C = C; this.sty = S; this.tag(); } return this;
  }
  // Flat polygon facing up (or down).
  cap2(P, y, up = true) { const n = P.length; if (n < 3) return this; const base = this.n; for (const [x, z] of P) this.v(x, y, z, 0, up ? 1 : -1, 0, x, z); if (n === 4) { up ? (this.t(base, base + 1, base + 2), this.t(base, base + 2, base + 3)) : (this.t(base, base + 2, base + 1), this.t(base, base + 3, base + 2)); return this; }
    const T = THREE.ShapeUtils.triangulateShape(P.map(([x, z]) => new THREE.Vector2(x, z)), []); for (const [a, b, c] of T) { const A = P[a], B = P[b], D = P[c], s = (B[0] - A[0]) * (D[1] - A[1]) - (B[1] - A[1]) * (D[0] - A[0]); (s < 0) === up ? this.t(base + a, base + b, base + c) : this.t(base + a, base + c, base + b); } return this; }
  // Horizontal ring between an outer and inner outline with the same number of points.
  ring(P, Q, y, up = true) { const n = P.length; for (let i = 0; i < n; i++) { const a = P[i], b = P[(i + 1) % n], c = Q[(i + 1) % n], d = Q[i]; up ? this.quad(a[0], y, a[1], b[0], y, b[1], c[0], y, c[1], d[0], y, d[1], a[0], a[1], c[0], c[1]) : this.quad(d[0], y, d[1], c[0], y, c[1], b[0], y, b[1], a[0], y, a[1], a[0], a[1], c[0], c[1]); } return this; }
  // Walls between two outlines with matching points. `cells` = [across, up, vStart] for window styles.
  loft(P, y0, Q, y1, { cells = null, skip = null } = {}) { const n = P.length; let u = 0; for (let i = 0; i < n; i++) { if (skip && skip(i)) continue; const j = (i + 1) % n, a = P[i], b = P[j], c = Q[j], d = Q[i], L = Math.hypot(b[0] - a[0], b[1] - a[1]); if (cells) this.quad(a[0], y0, a[1], b[0], y0, b[1], c[0], y1, c[1], d[0], y1, d[1], 0, cells[2] || 0, cells[0], (cells[2] || 0) + cells[1]); else { this.quad(a[0], y0, a[1], b[0], y0, b[1], c[0], y1, c[1], d[0], y1, d[1], u, y0, u + L, y1); u += L; } } return this; }
  // Smooth skin through a stack of closed rings [{ P, y, v }], all with the same number of points. uv in cells: around `nu`, up v.
  skin(rings, { nu = 1, closed = true } = {}) {
    const m = rings.length, n = rings[0].P.length, W = n + (closed ? 1 : 0), base = this.n;
    for (let j = 0; j < m; j++) for (let i = 0; i < W; i++) { const r = rings[j], k = i % n, p = r.P[k], a = r.P[closed ? (k + n - 1) % n : Math.max(0, k - 1)], b = r.P[closed ? (k + 1) % n : Math.min(n - 1, k + 1)], lo = rings[Math.max(0, j - 1)], hi = rings[Math.min(m - 1, j + 1)]; const tx = b[0] - a[0], tz = b[1] - a[1], ux = hi.P[k][0] - lo.P[k][0], uy = hi.y - lo.y, uz = hi.P[k][1] - lo.P[k][1]; let nx = -tz * uy, ny = tz * ux - tx * uz, nz = tx * uy; const l = Math.hypot(nx, ny, nz) || 1; this.v(p[0], r.y, p[1], nx / l, ny / l, nz / l, i / (closed ? n : n - 1) * nu, r.v ?? r.y); }
    for (let j = 0; j + 1 < m; j++) for (let i = 0; i + 1 < W; i++) { const a = base + j * W + i, b = a + 1, c = a + W, d = c + 1; this.t(a, b, d); this.t(a, d, c); } return this;
  }
  // Surface of revolution. prof: [[r, y], ...] from the bottom up for an outside surface. `smooth` averages normals along the profile. uv: [cells around, cells up] or metres.
  lathe(cx, cz, prof, seg = 24, { smooth = false, a0 = 0, a1 = Math.PI * 2, cells = null } = {}) {
    const m = prof.length, cs = [], sn = []; for (let i = 0; i <= seg; i++) { const a = a0 - (a1 - a0) * i / seg; cs.push(Math.cos(a)); sn.push(Math.sin(a)); } const full = Math.abs(a1 - a0 - Math.PI * 2) < 1e-6; if (full) { cs[seg] = cs[0]; sn[seg] = sn[0]; }
    const N = []; for (let j = 0; j + 1 < m; j++) { const dr = prof[j + 1][0] - prof[j][0], dy = prof[j + 1][1] - prof[j][1], l = Math.hypot(dr, dy) || 1; N.push([dy / l, -dr / l]); }
    let arc = 0; for (let j = 0; j + 1 < m; j++) { const [r0, y0] = prof[j], [r1, y1] = prof[j + 1], h = Math.hypot(r1 - r0, y1 - y0); if (h < 1e-6) continue; let n0 = N[j], n1 = N[j]; if (smooth) { if (j > 0) n0 = avg(N[j - 1], N[j]); if (j + 2 < m) n1 = avg(N[j], N[j + 1]); } const R = Math.max(r0, r1), b = this.n, du = cells ? cells[0] / seg : R * (a1 - a0) / seg, v0 = cells ? cells[1] * j / (m - 1) : y0 === y1 ? r0 : y0, v1 = cells ? cells[1] * (j + 1) / (m - 1) : y0 === y1 ? r1 : y1;
      for (let i = 0; i <= seg; i++) { this.v(cx + r0 * cs[i], y0, cz + r0 * sn[i], n0[0] * cs[i], n0[1], n0[0] * sn[i], i * du, v0); this.v(cx + r1 * cs[i], y1, cz + r1 * sn[i], n1[0] * cs[i], n1[1], n1[0] * sn[i], i * du, v1); }
      for (let i = 0; i < seg; i++) { const a = b + i * 2; if (r0 > 1e-4) this.t(a, a + 2, a + 3); if (r1 > 1e-4) this.t(a, a + 3, a + 1); } arc += h; } return this;
  }
  cyl(cx, cz, r, y0, y1, seg = 12, cap = true) { this.lathe(cx, cz, [[r, y0], [r, y1]], seg); if (cap) this.lathe(cx, cz, [[r, y1], [0, y1]], seg); return this; }
  // Round bar between two points.
  tube(ax, ay, az, bx, by, bz, r0, r1 = r0, seg = 8, caps = false) {
    let tx = bx - ax, ty = by - ay, tz = bz - az; const L = Math.hypot(tx, ty, tz); if (L < 1e-6) return this; tx /= L; ty /= L; tz /= L; let ux, uy, uz; if (Math.abs(ty) > 0.95) { ux = 1; uy = 0; uz = 0; } else { ux = 0; uy = 1; uz = 0; } let px = ty * uz - tz * uy, py = tz * ux - tx * uz, pz = tx * uy - ty * ux; let l = Math.hypot(px, py, pz); px /= l; py /= l; pz /= l; const qx = ty * pz - tz * py, qy = tz * px - tx * pz, qz = tx * py - ty * px, b = this.n;
    for (let i = 0; i <= seg; i++) { const a = i / seg * Math.PI * 2, c = Math.cos(a), s = Math.sin(a), nx = px * c + qx * s, ny = py * c + qy * s, nz = pz * c + qz * s; this.v(ax + nx * r0, ay + ny * r0, az + nz * r0, nx, ny, nz, a * r0, 0); this.v(bx + nx * r1, by + ny * r1, bz + nz * r1, nx, ny, nz, a * r0, L); }
    for (let i = 0; i < seg; i++) { const a = b + i * 2; this.t(a, a + 2, a + 3); this.t(a, a + 3, a + 1); } if (caps) { const k = this.n; for (let i = 0; i < seg; i++) { const a = i / seg * Math.PI * 2, c = Math.cos(a), s = Math.sin(a); this.v(bx + (px * c + qx * s) * r1, by + (py * c + qy * s) * r1, bz + (pz * c + qz * s) * r1, tx, ty, tz, 0, 0); } for (let i = 1; i + 1 < seg; i++) this.t(k, k + i, k + i + 1); } return this;
  }
  // Box beam w across, h along `up`.
  beam(ax, ay, az, bx, by, bz, w, h = w, ux = 0, uy = 1, uz = 0, caps = false) {
    let tx = bx - ax, ty = by - ay, tz = bz - az; const L = Math.hypot(tx, ty, tz); if (L < 1e-6) return this; tx /= L; ty /= L; tz /= L; if (Math.abs(tx * ux + ty * uy + tz * uz) > 0.98) { ux = tz; uy = tx; uz = ty; if (Math.abs(tx * ux + ty * uy + tz * uz) > 0.98) { ux = 1; uy = 0; uz = 0; } } let sx = ty * uz - tz * uy, sy = tz * ux - tx * uz, sz = tx * uy - ty * ux; let l = Math.hypot(sx, sy, sz); sx /= l; sy /= l; sz /= l; ux = sy * tz - sz * ty; uy = sz * tx - sx * tz; uz = sx * ty - sy * tx; w /= 2; h /= 2;
    const X = (e, i, j) => (e ? bx : ax) + sx * w * i + ux * h * j, Y = (e, i, j) => (e ? by : ay) + sy * w * i + uy * h * j, Z = (e, i, j) => (e ? bz : az) + sz * w * i + uz * h * j, F = [[1, -1, 1, 1], [1, 1, -1, 1], [-1, 1, -1, -1], [-1, -1, 1, -1]];
    for (const [i, j, k, m] of F) this.quad(X(0, i, j), Y(0, i, j), Z(0, i, j), X(1, i, j), Y(1, i, j), Z(1, i, j), X(1, k, m), Y(1, k, m), Z(1, k, m), X(0, k, m), Y(0, k, m), Z(0, k, m), 0, 0, L, 2 * h);
    if (caps) { this.quad(X(1, -1, -1), Y(1, -1, -1), Z(1, -1, -1), X(1, -1, 1), Y(1, -1, 1), Z(1, -1, 1), X(1, 1, 1), Y(1, 1, 1), Z(1, 1, 1), X(1, 1, -1), Y(1, 1, -1), Z(1, 1, -1)); this.quad(X(0, -1, -1), Y(0, -1, -1), Z(0, -1, -1), X(0, 1, -1), Y(0, 1, -1), Z(0, 1, -1), X(0, 1, 1), Y(0, 1, 1), Z(0, 1, 1), X(0, -1, 1), Y(0, -1, 1), Z(0, -1, 1)); } return this;
  }
  // Moulding swept around an outline: prof = [[out, up], ...] from the bottom, mitred at the corners.
  sweep(P, y, prof, { open = false } = {}) {
    const n = P.length, R = prof.map(([o]) => o ? offset(P, o) : P); for (let k = 0; k + 1 < prof.length; k++) { const A = R[k], B = R[k + 1], y0 = y + prof[k][1], y1 = y + prof[k + 1][1]; for (let i = 0; i < n - (open ? 1 : 0); i++) { const j = (i + 1) % n, a = A[i], b = A[j], c = B[j], d = B[i]; this.quad(a[0], y0, a[1], b[0], y0, b[1], c[0], y1, c[1], d[0], y1, d[1], 0, y0, Math.hypot(b[0] - a[0], b[1] - a[1]), Math.max(y1, y0 + Math.abs(prof[k + 1][0] - prof[k][0]))); } } return this;
  }
  // Wall a..b pierced by n arched (or square-headed) openings. rise = head height (w / 2 for a half circle, 0 for square), point > 0 makes a gothic head.
  arcade(ax, az, bx, bz, y0, y1, { n = 1, w, sill = y0, spring, rise = w / 2, depth = 0.6, seg = 8, back = 0, backSty = 1, point = 0, pad = 0, sides = true } = {}) {
    const L = Math.hypot(bx - ax, bz - az), tx = (bx - ax) / L, tz = (bz - az) / L, nx = -tz, nz = tx, bay = (L - pad * 2) / n; const X = (u, d) => ax + tx * u - nx * d, Z = (u, d) => az + tz * u - nz * d;
    const face = (u0, v0, u1, v1, d = 0) => { if (u1 - u0 > 1e-4 && v1 - v0 > 1e-4) this.quad(X(u0, d), v0, Z(u0, d), X(u1, d), v0, Z(u1, d), X(u1, d), v1, Z(u1, d), X(u0, d), v1, Z(u0, d), u0, v0, u1, v1); }; if (pad) { face(0, y0, pad, y1); face(L - pad, y0, L, y1); }
    const H = []; if (rise > 0) for (let i = 0; i <= seg; i++) { const t = i / seg; if (point > 0) { const k = 1 - Math.abs(2 * t - 1), a = k * Math.acos(point / (1 + point)); H.push([(t < 0.5 ? -1 : 1) * ((1 + point) * Math.cos(a) - point) * w / 2, (1 + point) * Math.sin(a) * w / 2 * rise / (w / 2 * Math.sqrt(1 + 2 * point))]); } else { const a = Math.PI * (1 - t); H.push([Math.cos(a) * w / 2, Math.sin(a) * rise]); } } else H.push([-w / 2, 0], [w / 2, 0]);
    for (let k = 0; k < n; k++) { const c = pad + bay * (k + 0.5), l = c - bay / 2, r = c + bay / 2, a = c - w / 2, b = c + w / 2; face(l, y0, a, y1); face(b, y0, r, y1); face(a, y0, b, sill);
      for (let i = 0; i + 1 < H.length; i++) { const [p, q] = H[i], [s, t] = H[i + 1]; this.quad8(X(c + p, 0), spring + q, Z(c + p, 0), X(c + s, 0), spring + t, Z(c + s, 0), X(c + s, 0), y1, Z(c + s, 0), X(c + p, 0), y1, Z(c + p, 0), c + p, spring + q, c + s, spring + t, c + s, y1, c + p, y1); this.quad(X(c + p, depth), spring + q, Z(c + p, depth), X(c + s, depth), spring + t, Z(c + s, depth), X(c + s, 0), spring + t, Z(c + s, 0), X(c + p, 0), spring + q, Z(c + p, 0)); }
      if (sides) { this.quad(X(a, 0), sill, Z(a, 0), X(a, depth), sill, Z(a, depth), X(a, depth), spring, Z(a, depth), X(a, 0), spring, Z(a, 0), 0, sill, depth, spring); this.quad(X(b, depth), sill, Z(b, depth), X(b, 0), sill, Z(b, 0), X(b, 0), spring, Z(b, 0), X(b, depth), spring, Z(b, depth), 0, sill, depth, spring); this.quad(X(a, 0), sill, Z(a, 0), X(b, 0), sill, Z(b, 0), X(b, depth), sill, Z(b, depth), X(a, depth), sill, Z(a, depth), a, 0, b, depth); }
      if (back) { const C = this.C, S = this.sty; this.C = back > 0xffffff ? back : hex(back, 0.4); this.sty = backSty; this.tag(); face(a, sill, b, spring + rise, depth); this.C = C; this.sty = S; this.tag(); } } return this;
  }
  // Gabled roof on a rectangle given as outline order p0,p1,p2,p3 with the eaves on p0-p1 and p2-p3. over: eave overhang, thick: fascia height.
  gable(P, y, h, { over = 0.4, thick = 0.25, wall = null, wallSty = 1 } = {}) {
    const [p0, p1, p2, p3] = P, mx = (a, b) => [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2], L = Math.hypot(p1[0] - p0[0], p1[1] - p0[1]), W = Math.hypot(p2[0] - p1[0], p2[1] - p1[1]), ux = (p1[0] - p0[0]) / L, uz = (p1[1] - p0[1]) / L, C = this.C, S = this.sty; const r0 = mx(p0, p3), r1 = mx(p1, p2), sl = h / (W / 2), dy = over * sl, ex = -uz * over, ez = ux * over;
    if (wall != null) { this.C = wall > 0xffffff ? wall : hex(wall); this.sty = wallSty; this.tag(); this.tri(p1[0], y, p1[1], p2[0], y, p2[1], r1[0], y + h, r1[1]); this.tri(p3[0], y, p3[1], p0[0], y, p0[1], r0[0], y + h, r0[1]); this.C = C; this.sty = S; this.tag(); }
    const o = Math.min(over, 0.5), A = [p0[0] - ux * o + ex, p0[1] - uz * o + ez], B = [p1[0] + ux * o + ex, p1[1] + uz * o + ez], D = [p3[0] - ux * o - ex, p3[1] - uz * o - ez], E = [p2[0] + ux * o - ex, p2[1] + uz * o - ez], R0 = [r0[0] - ux * o, r0[1] - uz * o], R1 = [r1[0] + ux * o, r1[1] + uz * o], ye = y - dy, sl2 = Math.hypot(W / 2 + over, h + dy);
    this.quad(A[0], ye, A[1], B[0], ye, B[1], R1[0], y + h, R1[1], R0[0], y + h, R0[1], 0, 0, L, sl2); this.quad(E[0], ye, E[1], D[0], ye, D[1], R0[0], y + h, R0[1], R1[0], y + h, R1[1], 0, 0, L, sl2);
    if (thick) { this.quad(A[0], ye - thick, A[1], B[0], ye - thick, B[1], B[0], ye, B[1], A[0], ye, A[1]); this.quad(E[0], ye - thick, E[1], D[0], ye - thick, D[1], D[0], ye, D[1], E[0], ye, E[1]); for (const [a, r, b] of [[B, R1, E], [D, R0, A]]) { this.quad(a[0], ye - thick, a[1], r[0], y + h - thick, r[1], r[0], y + h, r[1], a[0], ye, a[1]); this.quad(r[0], y + h - thick, r[1], b[0], ye - thick, b[1], b[0], ye, b[1], r[0], y + h, r[1]); } } return this;
  }
  // Hipped roof on a rectangle in outline order; the ridge runs along the longer side.
  hip(P, y, h, over = 0.4, inset = 1) { let Q = offset(P, over); const w = Math.hypot(Q[1][0] - Q[0][0], Q[1][1] - Q[0][1]), d = Math.hypot(Q[2][0] - Q[1][0], Q[2][1] - Q[1][1]); if (w < d) Q = [Q[1], Q[2], Q[3], Q[0]]; const L = Math.max(w, d), s = Math.min(w, d) / 2 * inset / L, m = (a, b, t) => [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t], e0 = m(Q[0], Q[3], 0.5), e1 = m(Q[1], Q[2], 0.5), r0 = m(e0, e1, Math.min(0.5, s)), r1 = m(e1, e0, Math.min(0.5, s)), y1 = y + h;
    this.quad(Q[0][0], y, Q[0][1], Q[1][0], y, Q[1][1], r1[0], y1, r1[1], r0[0], y1, r0[1], 0, 0, L, Math.hypot(d / 2, h)); this.quad(Q[2][0], y, Q[2][1], Q[3][0], y, Q[3][1], r0[0], y1, r0[1], r1[0], y1, r1[1], 0, 0, L, Math.hypot(d / 2, h)); this.tri(Q[1][0], y, Q[1][1], Q[2][0], y, Q[2][1], r1[0], y1, r1[1]); this.tri(Q[3][0], y, Q[3][1], Q[0][0], y, Q[0][1], r0[0], y1, r0[1]); return this; }
  pyramid(P, y, ax, ay, az) { const n = P.length; for (let i = 0; i < n; i++) { const a = P[i], b = P[(i + 1) % n]; this.tri(a[0], y, a[1], b[0], y, b[1], ax, ay, az); } return this; }
  // Row of battlements or balusters along an outline: blocks w wide, h high, d deep, gap between.
  teeth(P, y, w, h, d, gap, { open = false, inset = 0 } = {}) { const n = P.length, X = [this.ox, this.oy, this.oz, this.c, this.s]; for (let i = 0; i < n - (open ? 1 : 0); i++) { const a = P[i], b = P[(i + 1) % n], L = Math.hypot(b[0] - a[0], b[1] - a[1]), tx = (b[0] - a[0]) / L, tz = (b[1] - a[1]) / L, nx = -tz, nz = tx, k = Math.max(1, Math.round((L - gap) / (w + gap))), st = L / k; for (let j = 0; j < k; j++) { const u = (j + 0.5) * st, cx = a[0] + tx * u - nx * (inset + d / 2), cz = a[1] + tz * u - nz * (inset + d / 2), h0 = w / 2, d0 = d / 2; const q = (s, t) => [cx + tx * h0 * s + nx * d0 * t, cz + tz * h0 * s + nz * d0 * t], A = q(-1, 1), B = q(1, 1), D = q(1, -1), E = q(-1, -1); this.wall(A[0], A[1], B[0], B[1], y, y + h, 0, y, w, y + h); this.wall(B[0], B[1], D[0], D[1], y, y + h, 0, y, d, y + h); this.wall(D[0], D[1], E[0], E[1], y, y + h, 0, y, w, y + h); this.wall(E[0], E[1], A[0], A[1], y, y + h, 0, y, d, y + h); this.quad(A[0], y + h, A[1], B[0], y + h, B[1], D[0], y + h, D[1], E[0], y + h, E[1]); } } return this; }
  get tris() { return this.m / 3; }
  build() {
    const g = new THREE.BufferGeometry(), n = this.n, A = (a, s, z) => new THREE.BufferAttribute(a, s, z); g.setAttribute('position', A(this.P.slice(0, n * 3), 3, false)); g.setAttribute('normal', A(new Int8Array(this.N.slice(0, n).buffer), 4, true)); g.setAttribute('uv', A(this.U.slice(0, n * 2), 2, false)); g.setAttribute('aCol', A(new Uint8Array(this.K.slice(0, n).buffer), 4, true)); g.setAttribute('aTag', A(new Uint8Array(this.S.slice(0, n).buffer), 4, false));
    g.setIndex(A(n < 65536 ? Uint16Array.from(this.I.subarray(0, this.m)) : this.I.slice(0, this.m), 1, false)); g.computeBoundingSphere(); return g;
  }
}
const avg = (a, b) => { const x = a[0] + b[0], y = a[1] + b[1], l = Math.hypot(x, y) || 1; return [x / l, y / l]; };
