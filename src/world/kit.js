import * as THREE from 'three';

// Modelling kit for props and vehicles. Everything is metres, y up. A Mesher collects triangles tagged with a surface
// (colour, roughness, metalness, kind), and `build()` returns one compact BufferGeometry drawn by the asset material.
//
// Attribute layout: position f32x3, normal i8x4n, aCol u8x4n (sRGB colour, paint-tint weight), aMat u8x4 (rough, metal, kind, aux), aUv f32x3 (u, v, decal layer or -1)
export const KIND = { PLAIN: 0, PAINT: 1, GLASS: 2, RUBBER: 3, WOOD: 4, METAL: 5, FABRIC: 6, SKIN: 7, LIGHT: 8, LEAF: 9, CONCRETE: 10, INTERIOR: 11, LAMP: 12, SCREEN: 13 };
const V = (x, y, z) => new THREE.Vector3(x, y, z), v3 = a => Array.isArray(a) ? V(a[0], a[1], a[2]) : a;
const hex = c => { if (Array.isArray(c)) return c; const n = parseInt(c.slice(1), 16); return [(n >> 16) / 255, ((n >> 8) & 255) / 255, (n & 255) / 255]; };

export class Mesher {
  constructor() { this.pos = []; this.nor = []; this.col = []; this.mat = []; this.uv = []; this.idx = []; this.m = new THREE.Matrix4(); this.nm = new THREE.Matrix3(); this.flip = false; this.stack = []; this.use({}); }
  get count() { return this.pos.length / 3; }
  get tris() { return this.idx.length / 3; }

  // Surface state for everything added next. `tint` 1 means the per-instance colour replaces `color`.
  use({ color = '#888888', rough = 0.6, metal = 0, kind = 'PLAIN', aux = 0, tint = 0, decal = null } = {}) {
    const c = hex(color); this.s = { c: [c[0] * 255, c[1] * 255, c[2] * 255, tint * 255].map(Math.round), m: [Math.round(rough * 255), Math.round(metal * 255), typeof kind === 'string' ? KIND[kind] : kind, Math.round(Math.min(1, aux) * 255)], decal }; return this;
  }
  // Transform stack. `at` runs fn inside a translated / rotated (radians, YXZ order) / scaled frame.
  push(mat) { this.stack.push(this.m.clone()); this.m.multiply(mat); this.sync(); return this; }
  pop() { this.m.copy(this.stack.pop()); this.sync(); return this; }
  sync() { this.nm.getNormalMatrix(this.m); this.flip = this.m.determinant() < 0; }
  at({ p = [0, 0, 0], r = [0, 0, 0], s = 1 }, fn) {
    const q = new THREE.Quaternion().setFromEuler(new THREE.Euler(r[0], r[1], r[2], 'YXZ')), sc = typeof s === 'number' ? V(s, s, s) : v3(s);
    this.push(new THREE.Matrix4().compose(v3(p), q, sc)); fn(this); return this.pop();
  }
  mirrorX(fn) { fn(this, 1); this.push(new THREE.Matrix4().makeScale(-1, 1, 1)); fn(this, -1); return this.pop(); }
  mirrorZ(fn) { fn(this, 1); this.push(new THREE.Matrix4().makeScale(1, 1, -1)); fn(this, -1); return this.pop(); }

  vert(p, n, u = 0, v = 0) {
    const a = v3(p).clone().applyMatrix4(this.m), b = v3(n).clone().applyMatrix3(this.nm).normalize(), s = this.s, d = s.decal;
    this.pos.push(a.x, a.y, a.z); this.nor.push(b.x, b.y, b.z); this.col.push(...s.c); this.mat.push(...s.m);
    if (d) this.uv.push(d.u0 + (d.u1 - d.u0) * u, d.v0 + (d.v1 - d.v0) * v, d.layer ?? 0); else this.uv.push(u, v, -1);
    return this.pos.length / 3 - 1;
  }
  face(a, b, c) { if (this.flip) this.idx.push(a, c, b); else this.idx.push(a, b, c); }

  // Counter-clockwise seen from outside. uv runs (0,0) at a to (1,1) at c.
  tri(a, b, c, n) { a = v3(a); b = v3(b); c = v3(c); n ??= V().subVectors(b, a).cross(V().subVectors(c, a)); this.face(this.vert(a, n, 0, 0), this.vert(b, n, 1, 0), this.vert(c, n, 1, 1)); return this; }
  quad(a, b, c, d, n) {
    a = v3(a); b = v3(b); c = v3(c); d = v3(d); n ??= V().subVectors(c, a).cross(V().subVectors(d, b));
    const i = this.vert(a, n, 0, 0), j = this.vert(b, n, 1, 0), k = this.vert(c, n, 1, 1), l = this.vert(d, n, 0, 1); this.face(i, j, k); this.face(i, k, l); return this;
  }
  polygon(pts, n) { const o = pts.map(v3); n ??= V().subVectors(o[1], o[0]).cross(V().subVectors(o[2], o[0])); const id = o.map(p => this.vert(p, n)); for (let i = 1; i < id.length - 1; i++) this.face(id[0], id[i], id[i + 1]); return this; }

  // Box with optional chamfered edges, centred on `at`. Real edges catch light, so prefer a small bevel.
  box(w, h, d, { at = [0, 0, 0], bevel = 0, segs = 1 } = {}) {
    const x = w / 2, y = h / 2, z = d / 2, b = Math.min(bevel, x * 0.98, y * 0.98, z * 0.98), [ox, oy, oz] = v3(at).toArray();
    if (b <= 0) {
      const P = (i, j, k) => [ox + i * x, oy + j * y, oz + k * z];
      this.quad(P(-1, -1, 1), P(1, -1, 1), P(1, 1, 1), P(-1, 1, 1)); this.quad(P(1, -1, -1), P(-1, -1, -1), P(-1, 1, -1), P(1, 1, -1)); this.quad(P(1, -1, 1), P(1, -1, -1), P(1, 1, -1), P(1, 1, 1));
      this.quad(P(-1, -1, -1), P(-1, -1, 1), P(-1, 1, 1), P(-1, 1, -1)); this.quad(P(-1, 1, 1), P(1, 1, 1), P(1, 1, -1), P(-1, 1, -1)); this.quad(P(-1, -1, -1), P(1, -1, -1), P(1, -1, 1), P(-1, -1, 1)); return this;
    }
    return this.roundBox(w, h, d, b, segs, at);
  }
  // Rounded box from a subdivided cube: smooth normals over edges and corners.
  roundBox(w, h, d, r, segs = 2, at = [0, 0, 0]) {
    const H = [w / 2, h / 2, d / 2], c = v3(at), ax = [[0, 1, 2], [0, 2, 1], [1, 2, 0]], n = segs * 2 + 2;
    const line = (e) => { const o = []; for (let i = 0; i <= segs; i++) { const a = (i / segs - 1) * Math.PI / 4; o.push([-(e - r), Math.tan(a)]); } for (let i = 0; i <= segs; i++) { const a = (i / segs) * Math.PI / 4; o.push([e - r, Math.tan(a)]); } return o; };
    for (const [a, b, k] of ax) for (const s of [1, -1]) {
      const A = line(H[a]), B = line(H[b]), id = [];
      for (let j = 0; j < n; j++) for (let i = 0; i < n; i++) { const d3 = [0, 0, 0]; d3[a] = A[i][1]; d3[b] = B[j][1]; d3[k] = s; const l = Math.hypot(...d3), q = [0, 0, 0]; q[a] = A[i][0] + d3[a] / l * r; q[b] = B[j][0] + d3[b] / l * r; q[k] = s * (H[k] - r) + d3[k] / l * r; id.push(this.vert([q[0] + c.x, q[1] + c.y, q[2] + c.z], d3, i / (n - 1), j / (n - 1))); }
      const even = (a + 1) % 3 === b, w0 = even === (s > 0);
      for (let j = 0; j < n - 1; j++) for (let i = 0; i < n - 1; i++) { const p = id[j * n + i], q = id[j * n + i + 1], u = id[(j + 1) * n + i], v = id[(j + 1) * n + i + 1]; if (w0) { this.face(p, q, v); this.face(p, v, u); } else { this.face(p, v, q); this.face(p, u, v); } }
    }
    return this;
  }
  // Surface of revolution about y. profile: [[radius, y], ...] bottom to top for an outward surface. Points repeated at the same place make a hard edge.
  revolve(profile, seg = 24, { arc = Math.PI * 2, start = 0, uv = [1, 1] } = {}) {
    const n = profile.length, N = []; for (let i = 0; i < n; i++) { const e = (a, b) => { const dr = profile[b][0] - profile[a][0], dy = profile[b][1] - profile[a][1], l = Math.hypot(dr, dy); return l < 1e-7 ? null : [dy / l, -dr / l, l]; }; const p = i > 0 ? e(i - 1, i) : null, q = i < n - 1 ? e(i, i + 1) : null; let x = 0, y = 0; if (p) { x += p[0]; y += p[1]; } if (q) { x += q[0]; y += q[1]; } N.push([x, y]); }
    const id = []; for (let i = 0; i < n; i++) for (let j = 0; j <= seg; j++) { const a = start + arc * j / seg, c = Math.cos(a), s = Math.sin(a); id.push(this.vert([profile[i][0] * c, profile[i][1], profile[i][0] * s], [N[i][0] * c, N[i][1], N[i][0] * s], j / seg * uv[0], i / (n - 1) * uv[1])); }
    for (let i = 0; i < n - 1; i++) { if (Math.hypot(profile[i][0] - profile[i + 1][0], profile[i][1] - profile[i + 1][1]) < 1e-7) continue; for (let j = 0; j < seg; j++) { const a = id[i * (seg + 1) + j], b = id[i * (seg + 1) + j + 1], c = id[(i + 1) * (seg + 1) + j], d = id[(i + 1) * (seg + 1) + j + 1]; if (profile[i][0] > 1e-7) this.face(a, c, b); if (profile[i + 1][0] > 1e-7) this.face(b, c, d); } }
    return this;
  }
  // Upright cylinder or cone with flat caps and an optional bevel.
  cyl(r0, r1, h, seg = 20, { at = [0, 0, 0], caps = true, bevel = 0 } = {}) {
    const b = Math.min(bevel, h * 0.45, r0 * 0.9 || 1, r1 * 0.9 || 1), p = [];
    if (caps && r0 > 0) p.push([0, 0], [r0 - b, 0]); if (b > 0 && r0 > 0) p.push([r0 - b, 0], [r0, b]); p.push([r0, b], [r1, h - b]); if (b > 0 && r1 > 0) p.push([r1, h - b], [r1 - b, h]); if (caps && r1 > 0) p.push([r1 - b, h], [0, h]);
    return this.at({ p: at }, () => this.revolve(p, seg));
  }
  rod(a, b, r, seg = 8, { caps = true, r2 = r } = {}) { a = v3(a); b = v3(b); const d = V().subVectors(b, a), l = d.length(); const q = new THREE.Quaternion().setFromUnitVectors(V(0, 1, 0), d.normalize()); this.push(new THREE.Matrix4().compose(a, q, V(1, 1, 1))); this.revolve(caps ? [[0, 0], [r, 0], [r, 0], [r2, l], [r2, l], [0, l]] : [[r, 0], [r2, l]], seg); return this.pop(); }
  sphere(r, seg = 16, { at = [0, 0, 0], squash = [1, 1, 1] } = {}) { const p = []; const n = Math.max(4, seg >> 1); for (let i = 0; i <= n; i++) { const a = -Math.PI / 2 + Math.PI * i / n; p.push([Math.max(0, Math.cos(a) * r), Math.sin(a) * r]); } return this.at({ p: at, s: squash }, () => this.revolve(p, seg)); }

  // Prism: 2D outline [[x,y]...] counter-clockwise, extruded along +z from 0 to depth, chamfered by `bevel` at both ends.
  extrude(outline, depth, { bevel = 0, holes = [], caps = true, smooth = 0.6 } = {}) {
    const ccw = r => { let a = 0; for (let i = 0; i < r.length; i++) { const p = r[i], q = r[(i + 1) % r.length]; a += p[0] * q[1] - q[0] * p[1]; } return a; }; const O = ccw(outline) < 0 ? outline.slice().reverse() : outline, Hs = holes.map(h => ccw(h) > 0 ? h.slice().reverse() : h);
    const inset = (r, d) => r.map((p, i) => { const a = r[(i + r.length - 1) % r.length], b = r[(i + 1) % r.length], n1 = nrm(a, p), n2 = nrm(p, b), k = 1 + n1[0] * n2[0] + n1[1] * n2[1], m = Math.min(3, 1 / Math.max(0.2, k)); return [p[0] - (n1[0] + n2[0]) * m * d, p[1] - (n1[1] + n2[1]) * m * d]; });
    const nrm = (a, b) => { const x = b[0] - a[0], y = b[1] - a[1], l = Math.hypot(x, y) || 1; return [y / l, -x / l]; }; const cs = Math.cos(smooth);
    const side = r => { const n = r.length, rows = bevel > 0 ? [[inset(r, bevel), 0, -1], [r, bevel, 0], [r, depth - bevel, 0], [inset(r, bevel), depth, 1]] : [[r, 0, 0], [r, depth, 0]]; let per = 0;
      for (let i = 0; i < n; i++) { const p = r[i], q = r[(i + 1) % n], e = nrm(p, q), ep = nrm(r[(i + n - 1) % n], p), en = nrm(q, r[(i + 2) % n]), na = e[0] * ep[0] + e[1] * ep[1] > cs ? [e[0] + ep[0], e[1] + ep[1]] : e, nb = e[0] * en[0] + e[1] * en[1] > cs ? [e[0] + en[0], e[1] + en[1]] : e, L = Math.hypot(q[0] - p[0], q[1] - p[1]); const un = a => { const l = Math.hypot(...a) || 1; return [a[0] / l, a[1] / l]; }, A = un(na), B = un(nb);
        for (let k = 0; k < rows.length - 1; k++) { const [r0, z0, s0] = rows[k], [r1, z1, s1] = rows[k + 1], s = s0 + s1, a = r0[i], b = r0[(i + 1) % n], c = r1[(i + 1) % n], d = r1[i]; const i0 = this.vert([a[0], a[1], z0], [A[0], A[1], s], per, z0), i1 = this.vert([b[0], b[1], z0], [B[0], B[1], s], per + L, z0), i2 = this.vert([c[0], c[1], z1], [B[0], B[1], s], per + L, z1), i3 = this.vert([d[0], d[1], z1], [A[0], A[1], s], per, z1); this.face(i0, i1, i2); this.face(i0, i2, i3); } per += L; } };
    side(O); Hs.forEach(side); if (!caps) return this;
    const co = bevel > 0 ? inset(O, bevel) : O, ch = bevel > 0 ? Hs.map(h => inset(h, bevel)) : Hs, t = THREE.ShapeUtils.triangulateShape(co.map(p => new THREE.Vector2(p[0], p[1])), ch.map(h => h.map(p => new THREE.Vector2(p[0], p[1])))), all = [...co, ...ch.flat()];
    const f = all.map(p => this.vert([p[0], p[1], depth], [0, 0, 1], p[0], p[1])), k = all.map(p => this.vert([p[0], p[1], 0], [0, 0, -1], p[0], p[1])); for (const [a, b, c] of t) { this.face(f[a], f[b], f[c]); this.face(k[a], k[c], k[b]); } return this;
  }
  // Loft through rings of equal point count (each ring counter-clockwise seen from the loft direction). `hard(i)` marks ring indices around the loop with a crease.
  loft(rings, { closed = true, capStart = false, capEnd = false, crease = null } = {}) {
    const R = rings.map(r => r.map(v3)), m = R.length, n = R[0].length, nseg = closed ? n : n - 1, at = (i, j) => R[Math.max(0, Math.min(m - 1, i))][closed ? (j + n) % n : Math.max(0, Math.min(n - 1, j))];
    const N = (i, j, sj) => { const du = sj < 0 ? V().subVectors(at(i, j), at(i, j - 1)) : sj > 0 ? V().subVectors(at(i, j + 1), at(i, j)) : V().subVectors(at(i, j + 1), at(i, j - 1)), dv = V().subVectors(at(i + 1, j), at(i - 1, j)); const o = du.cross(dv); return o.lengthSq() < 1e-14 ? V(0, 1, 0) : o.normalize(); };
    const id = []; for (let i = 0; i < m; i++) { const row = []; for (let j = 0; j <= nseg; j++) { const jj = closed ? j % n : j, hardJ = crease && crease(jj, i); const u = j / nseg, v = i / (m - 1); if (hardJ) row.push([this.vert(at(i, jj), N(i, jj, -1), u, v), this.vert(at(i, jj), N(i, jj, 1), u, v)]); else { const k = this.vert(at(i, jj), N(i, jj, 0), u, v); row.push([k, k]); } } id.push(row); }
    for (let i = 0; i < m - 1; i++) for (let j = 0; j < nseg; j++) { const a = id[i][j][1], b = id[i][j + 1][0], c = id[i + 1][j + 1][0], d = id[i + 1][j][1]; this.face(a, b, c); this.face(a, c, d); }
    const cap = (r, flip) => { const c = r.reduce((s, p) => s.add(p), V()).multiplyScalar(1 / n); const nn = V(); for (let j = 0; j < n; j++) nn.add(V().subVectors(r[j], c).cross(V().subVectors(r[(j + 1) % n], c))); if (flip) nn.negate(); const k = this.vert(c, nn), ids = r.map(p => this.vert(p, nn)); for (let j = 0; j < n; j++) { const a = ids[j], b = ids[(j + 1) % n]; if (flip) this.face(k, b, a); else this.face(k, a, b); } };
    if (capStart) cap(R[0], true); if (capEnd) cap(R[m - 1], false); return this;
  }
  // Parametric patch: fn(u, v) -> [x, y, z], normals from finite differences. Outward is d/du x d/dv.
  patch(fn, nu, nv, { flip = false } = {}) {
    const e = 1e-3, id = []; for (let j = 0; j <= nv; j++) for (let i = 0; i <= nu; i++) { const u = i / nu, v = j / nv, p = v3(fn(u, v)), a = v3(fn(Math.min(1, u + e), v)), b = v3(fn(Math.max(0, u - e), v)), c = v3(fn(u, Math.min(1, v + e))), d = v3(fn(u, Math.max(0, v - e))); const n = a.clone().sub(b).cross(c.clone().sub(d)); if (flip) n.negate(); id.push(this.vert(p, n.lengthSq() < 1e-18 ? [0, 1, 0] : n, u, v)); }
    for (let j = 0; j < nv; j++) for (let i = 0; i < nu; i++) { const a = id[j * (nu + 1) + i], b = a + 1, c = a + nu + 1, d = c + 1; if (flip) { this.face(a, d, b); this.face(a, c, d); } else { this.face(a, b, d); this.face(a, d, c); } } return this;
  }
  // Sweep a closed 2D section [[x,y]...] along a 3D path without twist. Section x is to the right of travel, y is up.
  sweep(section, path, { caps = true, up = [0, 1, 0], crease = 0.6, loop = false } = {}) {
    let ar = 0; section.forEach((p, i) => { const q = section[(i + 1) % section.length]; ar += p[0] * q[1] - q[0] * p[1]; }); if (ar > 0) section = section.slice().reverse(); // loft wants it clockwise when looking along the path
    const P = path.map(v3), n = P.length, U0 = v3(up), frames = P.map((p, i) => { const a = loop ? P[(i + n - 1) % n] : P[Math.max(0, i - 1)], b = loop ? P[(i + 1) % n] : P[Math.min(n - 1, i + 1)], t = V().subVectors(b, a).normalize(); let s = V().crossVectors(t, U0); if (s.lengthSq() < 1e-8) s = V(1, 0, 0); s.normalize(); return { p, s, u: V().crossVectors(s, t).normalize() }; });
    const rings = frames.map(f => section.map(([x, y]) => f.p.clone().addScaledVector(f.s, x).addScaledVector(f.u, y))); if (loop) rings.push(rings[0]);
    const m = section.length, cs = Math.cos(crease), hard = section.map((p, j) => { const a = section[(j + m - 1) % m], b = section[(j + 1) % m], d1 = [p[0] - a[0], p[1] - a[1]], d2 = [b[0] - p[0], b[1] - p[1]], l = Math.hypot(...d1) * Math.hypot(...d2) || 1; return (d1[0] * d2[0] + d1[1] * d2[1]) / l < cs; });
    return this.loft(rings, { closed: true, capStart: caps && !loop, capEnd: caps && !loop, crease: j => hard[j] });
  }
  tube(path, r, seg = 8, opt = {}) { const c = []; for (let i = 0; i < seg; i++) { const a = i / seg * Math.PI * 2; c.push([Math.cos(a) * r, Math.sin(a) * r]); } return this.sweep(c, path, { crease: 2, ...opt }); }

  add(other, matrix) { const o = this.pos.length / 3, m = matrix || new THREE.Matrix4(), M = this.m.clone().multiply(m), nm = new THREE.Matrix3().getNormalMatrix(M), fl = M.determinant() < 0, p = V(); for (let i = 0; i < other.pos.length; i += 3) { p.set(other.pos[i], other.pos[i + 1], other.pos[i + 2]).applyMatrix4(M); this.pos.push(p.x, p.y, p.z); p.set(other.nor[i], other.nor[i + 1], other.nor[i + 2]).applyMatrix3(nm).normalize(); this.nor.push(p.x, p.y, p.z); } for (const k of ['col', 'mat', 'uv']) for (const x of other[k]) this[k].push(x); for (let i = 0; i < other.idx.length; i += 3) { const [a, b, c] = [other.idx[i] + o, other.idx[i + 1] + o, other.idx[i + 2] + o]; if (fl) this.idx.push(a, c, b); else this.idx.push(a, b, c); } return this; }
  // Split transparent glass from the rest, for models drawn close up.
  parts() { const a = new Mesher(), b = new Mesher(); for (const [o, want] of [[a, false], [b, true]]) { const map = new Map(); const take = i => { let k = map.get(i); if (k === undefined) { k = o.pos.length / 3; map.set(i, k); for (let j = 0; j < 3; j++) { o.pos.push(this.pos[i * 3 + j]); o.nor.push(this.nor[i * 3 + j]); o.uv.push(this.uv[i * 3 + j]); } for (let j = 0; j < 4; j++) { o.col.push(this.col[i * 4 + j]); o.mat.push(this.mat[i * 4 + j]); } } return k; }; for (let i = 0; i < this.idx.length; i += 3) if ((this.mat[this.idx[i] * 4 + 2] === KIND.GLASS) === want) o.idx.push(take(this.idx[i]), take(this.idx[i + 1]), take(this.idx[i + 2])); } return { solid: a.build(), glass: b.idx.length ? b.build() : null }; }
  build() {
    const n = this.count, g = new THREE.BufferGeometry(), nn = new Int8Array(n * 4); for (let i = 0; i < n; i++) { nn[i * 4] = Math.round(this.nor[i * 3] * 127); nn[i * 4 + 1] = Math.round(this.nor[i * 3 + 1] * 127); nn[i * 4 + 2] = Math.round(this.nor[i * 3 + 2] * 127); }
    g.setAttribute('position', new THREE.BufferAttribute(new Float32Array(this.pos), 3)); g.setAttribute('normal', new THREE.BufferAttribute(nn, 4, true)); g.setAttribute('aCol', new THREE.BufferAttribute(new Uint8Array(this.col), 4, true)); g.setAttribute('aMat', new THREE.BufferAttribute(new Uint8Array(this.mat), 4, false)); g.setAttribute('aUv', new THREE.BufferAttribute(new Float32Array(this.uv), 3));
    g.setIndex(new THREE.BufferAttribute(n > 65535 ? new Uint32Array(this.idx) : new Uint16Array(this.idx), 1)); g.computeBoundingSphere(); g.computeBoundingBox(); return g;
  }
}
