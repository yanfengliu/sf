// Geometry builder for buildings. No three.js here: this also runs in a worker and in Node.
// Building space is (u, y, v): u and v lie in plan along the building's own axes, y is up. A facade frame adds (s, y, d): along the wall, up, and out of it.
export const MAT = { STUCCO: 0, SIDING: 1, SHINGLE: 2, BRICK: 3, CONCRETE: 4, TRIM: 5, METAL: 6, GLASS: 7, DOOR: 8, GARAGE: 9, GRAVEL: 10, MEMBRANE: 11, ROOF_SHINGLE: 12, ROOF_TILE: 13, STONE: 14, WOOD: 15, DARK: 16, PANE: 17, LAMP: 18, NUMBER: 19, SCREEN: 20, LEAF: 21, WINDOW: 22, BARS: 23, LETTER: 24, TILE: 25, CLOTH: 26, GOODS: 27, SHOP: 28, SIGN: 29, NEON: 30, SILK: 31 };

const grow = (a, n) => { const b = new a.constructor(Math.max(n, a.length * 2)); b.set(a); return b; };
// While somebody asks for the openings of a house (openings.js), every new Geo carries the list they go into.
export const opens = { list: null };
export function note(F, kind, s0, s1, y0, y1, d, more) { const a = F.p(s0, 0, d), b = F.p(s1, 0, d); F.g.open.push({ kind, a: [a[0], a[2]], b: [b[0], b[2]], n: [F.n[0], F.n[1]], y0, y1, w: s1 - s0, cover: 0, ...more, seed: more.seed & 255 }); }
export class Geo {
  constructor(far = false) { this.far = far; this.pos = new Float32Array(6144); this.nor = new Int8Array(8192); this.col = new Uint8Array(8192); this.uv = new Int16Array(8192); this.sd = new Uint8Array(8192); this.idx = new Uint32Array(12288); this.begin(); }
  begin() { this.open = opens.list; this.n = this.m = 0; this.c = [200, 200, 200]; this.mat = 0; this.s = [0, 0, 0, 0]; this.ao = 1; this.dim = null; return this; }
  // Set colour, material and the four free bytes for everything that follows. ao: how much of the sky it sees; dim(y), if set, says so for every height, as in a light well.
  pen(mat, col, s0 = 0, s1 = 0, s2 = 0, s3 = 0) { this.mat = mat; if (col) this.c = col; this.s[0] = s0; this.s[1] = s1; this.s[2] = s2; this.s[3] = s3; return this; }
  v(x, y, z, nx, ny, nz, a = 0, b = 0, c = 0, d = 0) {
    const i = this.n++, p = i * 3, q = i * 4; if (p + 3 > this.pos.length) { this.pos = grow(this.pos, p + 3); this.nor = grow(this.nor, q + 4); this.col = grow(this.col, q + 4); this.uv = grow(this.uv, q + 4); this.sd = grow(this.sd, q + 4); }
    this.pos[p] = x; this.pos[p + 1] = y; this.pos[p + 2] = z; this.nor[q] = Math.round(nx * 127); this.nor[q + 1] = Math.round(ny * 127); this.nor[q + 2] = Math.round(nz * 127); this.nor[q + 3] = Math.round((this.dim ? this.dim(y) : this.ao) * 127);
    const k = this.c, s = this.s; this.col[q] = k[0]; this.col[q + 1] = k[1]; this.col[q + 2] = k[2]; this.col[q + 3] = this.mat; const f = t => t > 127.9 ? 32742 : t < -127.9 ? -32742 : Math.round(t * 256); this.uv[q] = f(a); this.uv[q + 1] = f(b); this.uv[q + 2] = f(c); this.uv[q + 3] = f(d); this.sd[q] = s[0]; this.sd[q + 1] = s[1]; this.sd[q + 2] = s[2]; this.sd[q + 3] = s[3]; return i;
  }
  tri(a, b, c) { if (this.m + 3 > this.idx.length) this.idx = grow(this.idx, this.m + 3); this.idx[this.m++] = a; this.idx[this.m++] = b; this.idx[this.m++] = c; }
  // Whatever make() draws moves with a street door: its leaf, the glass in it, the handle, an iron gate. Such corners are marked by a negative shade byte, its lowest bit says which of two leaves, and the shader turns them when the door opens (swing.js).
  moves(make, leaf = 0) { const n = this.n; make(); for (let i = n; i < this.n; i++) this.nor[i * 4 + 3] = -(Math.max(1, this.nor[i * 4 + 3] >> 1) << 1 | leaf & 1); }
  // Surface coordinates reach 128 m. A piece that lies beyond begins anew at a whole number of LAPs, all its corners together: without that every corner would get the same number, and the wall of a tower would sparkle.
  near(t) { for (let k = 0; k < 2; k++) { let lo = t[0][k], hi = lo; for (let i = 1; i < t.length; i++) { const v = t[i][k]; if (v < lo) lo = v; else if (v > hi) hi = v; } if (hi > 127.9 || lo < -127.9) { const b = hi - lo > 127 ? LAP * Math.round((lo + hi) / 2 / LAP) : LAP * Math.floor(lo / LAP); t = t.map(q => { const c = [...q]; c[k] -= b; return c; }); } } return t; }
  // Four corners in order; the winding is fixed to match the normal.
  quad(a, b, c, d, n, t = null) {
    const e1x = b[0] - a[0], e1y = b[1] - a[1], e1z = b[2] - a[2], e2x = d[0] - a[0], e2y = d[1] - a[1], e2z = d[2] - a[2], f = (e1y * e2z - e1z * e2y) * n[0] + (e1z * e2x - e1x * e2z) * n[1] + (e1x * e2y - e1y * e2x) * n[2];
    t = this.near(t ?? [a, b, c, d].map(p => [p[0], p[1], p[2], 0])); const i = [a, b, c, d].map((p, k) => this.v(p[0], p[1], p[2], n[0], n[1], n[2], ...t[k]));
    if (f >= 0) { this.tri(i[0], i[1], i[2]); this.tri(i[0], i[2], i[3]); } else { this.tri(i[0], i[2], i[1]); this.tri(i[0], i[3], i[2]); }
  }
  // The four corners of the last quad look apart: a side of something round.
  bend(...N) { N.forEach((n, k) => { const j = (this.n - 4 + k) * 4; for (let i = 0; i < 3; i++) this.nor[j + i] = Math.round(n[i] * 127); }); }
  // Flat convex polygon.
  poly(p, n, uv) { const e = [p[1][0] - p[0][0], p[1][1] - p[0][1], p[1][2] - p[0][2]]; let f = 0; for (let k = 2; k < p.length && Math.abs(f) < 1e-7; k++) { const g = [p[k][0] - p[0][0], p[k][1] - p[0][1], p[k][2] - p[0][2]]; f = (e[1] * g[2] - e[2] * g[1]) * n[0] + (e[2] * g[0] - e[0] * g[2]) * n[1] + (e[0] * g[1] - e[1] * g[0]) * n[2]; } const t = this.near(p.map((q, k) => uv ? uv(q, k) : [q[0], q[2], 0, 0])), i = p.map((q, k) => this.v(q[0], q[1], q[2], n[0], n[1], n[2], ...t[k])); for (let k = 1; k + 1 < p.length; k++) if (f >= 0) this.tri(i[0], i[k], i[k + 1]); else this.tri(i[0], i[k + 1], i[k]); }
  // Turn building space into world space and return tight arrays.
  finish(o, angle, y0) {
    const c = Math.cos(angle), s = Math.sin(angle), n = this.n; for (let i = 0; i < n; i++) { const p = i * 3, q = i * 4, u = this.pos[p], v = this.pos[p + 2], a = this.nor[q], b = this.nor[q + 2]; this.pos[p] = o[0] + u * c + v * s; this.pos[p + 1] += y0; this.pos[p + 2] = o[1] - u * s + v * c; this.nor[q] = Math.round(a * c + b * s); this.nor[q + 2] = Math.round(-a * s + b * c); }
    // (u, y, v) is mirrored against world axes by neither step, so winding is kept.
    return { pos: this.pos.slice(0, n * 3), nor: this.nor.slice(0, n * 4), col: this.col.slice(0, n * 4), uv: this.uv.slice(0, n * 4), sd: this.sd.slice(0, n * 4), idx: this.idx.slice(0, this.m) };
  }
}

const LAP = 65.28; // 24 level joints of 2.72 m, so they run through where coordinates begin anew
// A vertical wall plane from plan point a to b. Outward is to the right of travel (outlines run with the inside on the left).
export class Face {
  constructor(g, a, b, d = 0) { this.g = g; const l = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1e-6; this.a = a; this.L = l; this.t = [(b[0] - a[0]) / l, (b[1] - a[1]) / l]; this.n = [this.t[1], -this.t[0]]; this.d0 = d; this.s0 = 0; }
  p(s, y, d = 0) { d += this.d0; return [this.a[0] + this.t[0] * s + this.n[0] * d, y, this.a[1] + this.t[1] * s + this.n[1] * d]; }
  get out() { return [this.n[0], 0, this.n[1]]; }
  // How high a place of this wall lies above the ground: above that right below it where the wall knows it (soil: metres along it -> height), so that damp and dirt follow a sidewalk down a hill, else above gnd.
  over(s, y, gnd) { return y - (this.soil ? this.soil(s) : gnd); }
  // Rectangle facing out at depth d. uv: function (s, y) -> 4 numbers.
  front(s0, s1, y0, y1, d, uv) { const f = uv || ((s, y) => [s + this.s0, y, 0, 0]); this.g.quad(this.p(s0, y0, d), this.p(s1, y0, d), this.p(s1, y1, d), this.p(s0, y1, d), this.out, [f(s0, y0), f(s1, y0), f(s1, y1), f(s0, y1)]); }
  // Box standing on the wall from depth d0 to d1. Sides: F front, L left, R right, T top, B bottom.
  box(s0, s1, y0, y1, d0, d1, sides = 'FLRTB') {
    const { g, t, n } = this, P = (s, y, d) => this.p(s, y, d); const o = this.s0;
    if (sides.includes('F')) g.quad(P(s0, y0, d1), P(s1, y0, d1), P(s1, y1, d1), P(s0, y1, d1), [n[0], 0, n[1]], [[s0 + o, y0, 0, 0], [s1 + o, y0, 0, 0], [s1 + o, y1, 0, 0], [s0 + o, y1, 0, 0]]);
    if (sides.includes('L')) g.quad(P(s0, y0, d0), P(s0, y0, d1), P(s0, y1, d1), P(s0, y1, d0), [-t[0], 0, -t[1]], [[d0, y0, 0, 0], [d1, y0, 0, 0], [d1, y1, 0, 0], [d0, y1, 0, 0]]);
    if (sides.includes('R')) g.quad(P(s1, y0, d0), P(s1, y0, d1), P(s1, y1, d1), P(s1, y1, d0), [t[0], 0, t[1]], [[d0, y0, 0, 0], [d1, y0, 0, 0], [d1, y1, 0, 0], [d0, y1, 0, 0]]);
    if (sides.includes('T')) g.quad(P(s0, y1, d0), P(s1, y1, d0), P(s1, y1, d1), P(s0, y1, d1), [0, 1, 0], [[s0 + o, d0, 0, 0], [s1 + o, d0, 0, 0], [s1 + o, d1, 0, 0], [s0 + o, d1, 0, 0]]);
    if (sides.includes('B')) g.quad(P(s0, y0, d0), P(s1, y0, d0), P(s1, y0, d1), P(s0, y0, d1), [0, -1, 0], [[s0 + o, d0, 0, 0], [s1 + o, d0, 0, 0], [s1 + o, d1, 0, 0], [s0 + o, d1, 0, 0]]);
  }
  // The four inner sides of an opening, from the wall face back to depth d (negative).
  reveal(s0, s1, y0, y1, d, d1 = 0) { const { g, t } = this, P = (s, y, e) => this.p(s, y, e); g.quad(P(s0, y0, d1), P(s0, y0, d), P(s0, y1, d), P(s0, y1, d1), [t[0], 0, t[1]], [[0, y0, 0, 0], [-d, y0, 0, 0], [-d, y1, 0, 0], [0, y1, 0, 0]]); g.quad(P(s1, y0, d), P(s1, y0, d1), P(s1, y1, d1), P(s1, y1, d), [-t[0], 0, -t[1]], [[-d, y0, 0, 0], [0, y0, 0, 0], [0, y1, 0, 0], [-d, y1, 0, 0]]); g.quad(P(s0, y1, d1), P(s0, y1, d), P(s1, y1, d), P(s1, y1, d1), [0, -1, 0], [[s0, 0, 0, 0], [s0, -d, 0, 0], [s1, -d, 0, 0], [s1, 0, 0, 0]]); g.quad(P(s0, y0, d1), P(s1, y0, d1), P(s1, y0, d), P(s0, y0, d), [0, 1, 0], [[s0, 0, 0, 0], [s1, 0, 0, 0], [s1, -d, 0, 0], [s0, -d, 0, 0]]); }
  // Wall with rectangular openings. top: height, or a list of [s, y] points for sloped or stepped tops. Cut into columns that share their cuts, so no cracks open between them.
  // Walls that reach beyond 128 m, up or along, are cut at every LAP, where their coordinates begin anew. beat: what the shader repeats with the height above gnd, which begins anew at a whole number of beats.
  wall(s0, s1, yb, top, holes = [], { d = 0, gnd = yb, cap = null, beat = 0 } = {}) {
    const pts = Array.isArray(top) ? top : [[s0, top], [s1, top]], g = this.g, n = this.out, hi = cap ?? Math.min(...pts.map(p => p[1])), eps = 1e-4; // the top just left and right of s, so a sudden step keeps both heights
    const at = (s, side) => { let i = 0; while (i < pts.length - 2 && (side > 0 ? s >= pts[i + 1][0] - 0.006 : s > pts[i + 1][0] + 0.006)) i++; const [a, p] = pts[i], [b, q] = pts[i + 1]; return b - a < 0.006 ? (side > 0 ? q : p) : p + (q - p) * clamp((s - a) / (b - a), 0, 1); };
    // A straight, unbroken wall on a distant house has exactly four unique
    // corners. Use the same height interpolation, coordinates and triangle
    // order as the general cut below, without sorting or a corner map.
    if (g.far && !holes.length && pts.length === 2 && pts[0][0] === s0 && pts[1][0] === s1 && s1 - s0 > 0.006 && s1 + this.s0 <= 127.9 && Math.max(pts[0][1], pts[1][1]) <= 127.9) {
      const a = at(s0, 1), b = at(s1, -1);
      if (Math.min(a, b) - yb >= 0.004) {
        const corner = (s, y) => { const p = this.p(s, y, d); return g.v(p[0], y, p[2], n[0], n[1], n[2], s + this.s0, y, beat ? y - gnd : this.over(s, y, gnd), hi - y); };
        const u = corner(s0, yb), v = corner(s1, yb), w = corner(s1, b), x = corner(s0, a);
        g.tri(u, w, v); g.tri(u, x, w); return;
      }
    }
    const uniq = a => a.sort((p, q) => p - q).filter((v, i, l) => !i || v - l[i - 1] > 0.006), S = [s0, s1], long = s1 + this.s0 > 127.9, high = Math.max(...pts.map(p => p[1])) > 127.9, laps = (a, b) => { const o = []; for (let v = LAP * Math.ceil(a / LAP); v < b; v += LAP) o.push(v); return o; }; for (const h of holes) S.push(h.s0, h.s1); for (const p of pts) S.push(p[0]); if (long) S.push(...laps(s0 + this.s0, s1 + this.s0).map(v => v - this.s0)); const A = uniq(S.filter(v => v >= s0 - eps && v <= s1 + eps)), Y = [yb, ...uniq([...holes.flatMap(h => [h.y0, h.y1]), ...high ? laps(yb, Math.max(...pts.map(p => p[1]))) : []]).filter(y => y > yb + 0.006)];
    const id = new Map(); let bs = 0, by = 0, bh = 0; const from = (i, y) => { bs = long ? LAP * Math.floor((A[i] + this.s0 + 0.01) / LAP) : 0; by = high ? LAP * Math.floor((y + 0.01) / LAP) : 0; bh = beat && high && y - gnd > 60 ? beat * Math.floor((y - gnd) / beat) : 0; };
    const vert = (i, y) => { const k = i + ':' + y.toFixed(3) + (long || high ? ':' + bs + ':' + by + ':' + bh : ''); let q = id.get(k); if (q === undefined) { const p = this.p(A[i], y, d); q = g.v(p[0], p[1], p[2], n[0], n[1], n[2], A[i] + this.s0 - bs, y - by, beat ? y - gnd - bh : this.over(A[i], y, gnd), hi - y); id.set(k, q); } return q; };
    const L = A.map((s, i) => i ? at(s, -1) : at(s, 1)), R = A.map((s, i) => i < A.length - 1 ? at(s, 1) : at(s, -1)); // R[i]: top at the left edge of column i, L[i + 1]: at its right edge
    for (let i = 0; i + 1 < A.length; i++) {
      const ta = R[i], tb = L[i + 1], sm = (A[i] + A[i + 1]) / 2, low = Math.min(ta, tb), mine = holes.filter(h => sm > h.s0 && sm < h.s1); let j = 0;
      for (; j + 1 < Y.length && Y[j + 1] < low - 0.004; j++) { const ym = (Y[j] + Y[j + 1]) / 2; if (mine.some(h => ym > h.y0 && ym < h.y1)) continue; from(i, Y[j]); const a = vert(i, Y[j]), b = vert(i + 1, Y[j]), c = vert(i + 1, Y[j + 1]), e = vert(i, Y[j + 1]); g.tri(a, e, c); g.tri(a, c, b); }
      const y = Y[j], ym = (y + low) / 2; if (low - y < 0.004 && Math.max(ta, tb) - y < 0.004) continue; if (mine.some(h => ym > h.y0 && ym < h.y1)) continue; from(i, y);
      // The last piece reaches the roof line. Any cut a neighbour makes on a shared edge is repeated here.
      const other = (k, top0, nb) => Y.filter(v => v > y + 0.004 && v < top0 - 0.004 && v < nb - 0.004), rt = other(i + 1, tb, i + 2 < A.length ? Math.min(R[i + 1], L[i + 2]) : -1e9), lt = other(i, ta, i > 0 ? Math.min(R[i - 1], L[i]) : -1e9); const loop = [vert(i, y), vert(i + 1, y), ...rt.map(v => vert(i + 1, v)), vert(i + 1, tb), vert(i, ta), ...lt.reverse().map(v => vert(i, v))].filter((v, k, l) => v !== l[(k + 1) % l.length]);
      if (loop.length < 3) continue; if (loop.length <= 4 && !rt.length && !lt.length) { for (let k = 1; k + 1 < loop.length; k++) g.tri(loop[0], loop[k + 1], loop[k]); continue; }
      const c = this.p(sm, ym, d), m = g.v(c[0], c[1], c[2], n[0], n[1], n[2], sm + this.s0 - bs, ym - by, beat ? ym - gnd - bh : this.over(sm, ym, gnd), hi - ym); for (let k = 0; k < loop.length; k++) g.tri(m, loop[(k + 1) % loop.length], loop[k]);
    }
  }
}

// Profile swept along a plan line with mitred corners. prof: [distance out, height] from bottom to top; pts run with the inside on the left.
export function sweep(g, pts, prof, { closed = false, ends = true, y = 0 } = {}) {
  const n = pts.length, N = []; const nor = (a, b) => { const l = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1; return [(b[1] - a[1]) / l, -(b[0] - a[0]) / l]; };
  for (let i = 0; i < n; i++) { const a = i || closed ? nor(pts[(i + n - 1) % n], pts[i]) : null, b = i < n - 1 || closed ? nor(pts[i], pts[(i + 1) % n]) : null; if (!a) N.push(b); else if (!b) N.push(a); else { const x = a[0] + b[0], z = a[1] + b[1], l = Math.hypot(x, z) || 1, k = Math.min(2.5, 1 / Math.max(0.35, (x * a[0] + z * a[1]) / l)); N.push([x / l * k, z / l * k]); } }
  const P = (i, k) => [pts[i][0] + N[i][0] * prof[k][0], y + prof[k][1], pts[i][1] + N[i][1] * prof[k][0]]; let run = 0;
  for (let i = 0; i < (closed ? n : n - 1); i++) { const j = (i + 1) % n, m = nor(pts[i], pts[j]), L = Math.hypot(pts[j][0] - pts[i][0], pts[j][1] - pts[i][1]); let w = 0; for (let k = 0; k + 1 < prof.length; k++) { const dd = prof[k + 1][0] - prof[k][0], dy = prof[k + 1][1] - prof[k][1], l = Math.hypot(dd, dy); if (l < 1e-5) continue; const nn = [m[0] * dy / l, -dd / l, m[1] * dy / l]; g.quad(P(i, k), P(j, k), P(j, k + 1), P(i, k + 1), nn, [[run, w, 0, 0], [run + L, w, 0, 0], [run + L, w + l, 0, 0], [run, w + l, 0, 0]]); w += l; } run += L; }
  if (ends && !closed) for (const [i, s] of [[0, -1], [n - 1, 1]]) { const a = i ? pts[n - 2] : pts[0], b = i ? pts[n - 1] : pts[1], l = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1, t = [(b[0] - a[0]) / l * s, 0, (b[1] - a[1]) / l * s], c = []; for (let k = 0; k < prof.length; k++) c.push(P(i, k)); const base = [pts[i][0], y + prof.at(-1)[1], pts[i][1]], bot = [pts[i][0], y + prof[0][1], pts[i][1]]; const all = [...c, base, bot]; const cx = all.reduce((q, p) => [q[0] + p[0] / all.length, q[1] + p[1] / all.length, q[2] + p[2] / all.length], [0, 0, 0]); for (let k = 0; k < all.length; k++) g.poly([cx, all[k], all[(k + 1) % all.length]], t); }
}
// Straight bar with a square or round-ish section between two points in building space. One with five sides or more is lit as if it were round.
export function bar(g, a, b, r, sides = 4, up = [0, 1, 0]) {
  const d = [b[0] - a[0], b[1] - a[1], b[2] - a[2]], l = Math.hypot(...d) || 1e-6, t = d.map(v => v / l); if (Math.abs(t[1]) > 0.9) up = [1, 0, 0]; let x = [t[1] * up[2] - t[2] * up[1], t[2] * up[0] - t[0] * up[2], t[0] * up[1] - t[1] * up[0]]; const xl = Math.hypot(...x); x = x.map(v => v / xl); const z = [t[1] * x[2] - t[2] * x[1], t[2] * x[0] - t[0] * x[2], t[0] * x[1] - t[1] * x[0]];
  const off = sides === 4 ? Math.PI / 4 : 0, R = sides === 4 ? r * Math.SQRT2 : r; for (let k = 0; k < sides; k++) { const a0 = off + k / sides * 2 * Math.PI, a1 = off + (k + 1) / sides * 2 * Math.PI, am = (a0 + a1) / 2, q = (p, an) => [p[0] + (x[0] * Math.cos(an) + z[0] * Math.sin(an)) * R, p[1] + (x[1] * Math.cos(an) + z[1] * Math.sin(an)) * R, p[2] + (x[2] * Math.cos(an) + z[2] * Math.sin(an)) * R], n = [0, 1, 2].map(i => x[i] * Math.cos(am) + z[i] * Math.sin(am)); g.quad(q(a, a0), q(a, a1), q(b, a1), q(b, a0), n, [[0, 0, 0, 0], [r, 0, 0, 0], [r, l, 0, 0], [0, l, 0, 0]]); if (sides > 4) { const [m, o] = [a0, a1].map(an => [0, 1, 2].map(i => x[i] * Math.cos(an) + z[i] * Math.sin(an))); g.bend(m, o, o, m); } }
}
// Several finished pieces as one.
export function glue(list) {
  let v = 0, n = 0; for (const p of list) { v += p.pos.length / 3; n += p.idx.length; } const o = { pos: new Float32Array(v * 3), nor: new Int8Array(v * 4), col: new Uint8Array(v * 4), uv: new Int16Array(v * 4), sd: new Uint8Array(v * 4), idx: new Uint32Array(n) }; v = n = 0;
  for (const p of list) { o.pos.set(p.pos, v * 3); for (const k of ['nor', 'col', 'uv', 'sd']) o[k].set(p[k], v * 4); for (let i = 0; i < p.idx.length; i++) o.idx[n + i] = p.idx[i] + v; v += p.pos.length / 3; n += p.idx.length; } return o;
}
export const rng = seed => { let s = seed >>> 0; return () => { s = (s + 0x6D2B79F5) | 0; let t = Math.imul(s ^ (s >>> 15), 1 | s); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; }; };
export const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
export const inPoly = (r, x, z) => { let c = false; for (let i = 0, j = r.length - 1; i < r.length; j = i++) if ((r[i][1] > z) !== (r[j][1] > z) && x < (r[j][0] - r[i][0]) * (z - r[i][1]) / (r[j][1] - r[i][1]) + r[i][0]) c = !c; return c; };
