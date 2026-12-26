// Buffers that grow, and the simple solids the freeways are put together from. Pure: no three.js, no page; the helper that grows the shapes and the tools in node both use it.
export const clamp = (v, a, b) => v < a ? a : v > b ? b : v;
const ROOM = { f: Float32Array, b: Int8Array, u: Uint8Array };
// layout: { name: [type, size] }. Pieces are ranges of the index, each with a ball around it.
export class Shape {
  constructor(layout) { this.layout = layout; this.names = Object.keys(layout); this.a = {}; this.cap = 4096; for (const k of this.names) this.a[k] = new ROOM[layout[k][0]](this.cap * layout[k][1]); this.idx = new Uint32Array(16384); this.nv = this.ni = 0; this.start = []; this.count = []; this.ball = []; this.from = 0; this.v0 = 0; }
  need(n) { if (this.nv + n <= this.cap) return; while (this.nv + n > this.cap) this.cap *= 2; for (const k of this.names) { const o = this.a[k]; this.a[k] = new o.constructor(this.cap * this.layout[k][1]); this.a[k].set(o); } }
  tri(a, b, c) { if (this.ni + 3 > this.idx.length) { const o = this.idx; this.idx = new Uint32Array(o.length * 2); this.idx.set(o); } this.idx[this.ni++] = a; this.idx[this.ni++] = b; this.idx[this.ni++] = c; }
  // Two triangles a-b (nearer row) and c-d (next row): a, b, d, c run around the face.
  quad(a, b, c, d) { this.tri(a, b, c); this.tri(b, d, c); }
  // Closes a piece: everything since the last call.
  piece() { if (this.ni === this.from) return; const p = this.a.position; let x0 = 1e9, x1 = -1e9, y0 = 1e9, y1 = -1e9, z0 = 1e9, z1 = -1e9; for (let i = this.v0; i < this.nv; i++) { const x = p[i * 3], y = p[i * 3 + 1], z = p[i * 3 + 2]; if (x < x0) x0 = x; if (x > x1) x1 = x; if (y < y0) y0 = y; if (y > y1) y1 = y; if (z < z0) z0 = z; if (z > z1) z1 = z; } this.start.push(this.from); this.count.push(this.ni - this.from); this.ball.push((x0 + x1) / 2, (y0 + y1) / 2, (z0 + z1) / 2, Math.hypot(x1 - x0, y1 - y0, z1 - z0) / 2); this.from = this.ni; this.v0 = this.nv; }
  done() { this.piece(); const o = { index: this.idx.slice(0, this.ni), start: Uint32Array.from(this.start), count: Uint32Array.from(this.count), ball: Float32Array.from(this.ball) }; for (const k of this.names) o[k] = this.a[k].slice(0, this.nv * this.layout[k][1]); return o; }
}
export const DECK = { position: ['f', 3], aRoad: ['f', 3], normal: ['b', 4] }, PART = { position: ['f', 3], normal: ['b', 4], aUv: ['f', 2], aTag: ['u', 4] };
// What a surface of the structure is, for its material. aTag: kind, height above the ground in decimetres (steel: how open it lies, 0 to 250; tube, lamp and inner: metres behind the tunnel's mouth, plus 17), a number of its own, style.
export const MADE = { barrier: 0, beam: 1, soffit: 2, column: 3, wall: 4, block: 5, steel: 6, rail: 7, cap: 8, fascia: 9, sign: 10, back: 11, hold: 12, bank: 13, tube: 14, red: 15, paint: 16, lamp: 17, inner: 18, walk: 19, kerb: 20, wire: 21, picket: 22, road: 23, track: 24 };
// style: tone of the concrete | coat of the steel << 2 | parapet << 4 (0 plain, 1 with recesses, 2 cast in short pieces)
export const styleOf = (W, wall = 0) => (W.tone ?? 0) | (W.coat ?? 0) << 2 | wall << 4, PLASTER = 116 /* ochre red, on walls, caps and blocks */; // blue steel has the number 4 and reaches into the parapet's bits: never ask for both

// ---- flat faces. P: corners around a convex face; N: where it looks; UV: a place in metres for every corner. The order of the corners does not matter.
export function face(S, P, N, UV, kind, tag, seed = 0, style = 0) {
  const n = P.length; S.need(n); const v = S.nv, { position: A, normal: B, aUv: U, aTag: T } = S.a, a = P[0], b = P[1], c = P[2], ax = b[0] - a[0], ay = b[1] - a[1], az = b[2] - a[2], bx = c[0] - a[0], by = c[1] - a[1], bz = c[2] - a[2], turn = (ay * bz - az * by) * N[0] + (az * bx - ax * bz) * N[1] + (ax * by - ay * bx) * N[2] < 0;
  for (let i = 0; i < n; i++) { const w = v + i, p = P[i]; A[w * 3] = p[0]; A[w * 3 + 1] = p[1]; A[w * 3 + 2] = p[2]; B[w * 4] = N[0] * 127; B[w * 4 + 1] = N[1] * 127; B[w * 4 + 2] = N[2] * 127; B[w * 4 + 3] = 0; U[w * 2] = UV[i][0]; U[w * 2 + 1] = UV[i][1]; T[w * 4] = kind; T[w * 4 + 1] = clamp(Math.round(typeof tag === 'function' ? tag(p) : tag), 0, 255); T[w * 4 + 2] = seed; T[w * 4 + 3] = style; }
  S.nv += n; for (let i = 1; i < n - 1; i++) if (turn) S.tri(v, v + i + 1, v + i); else S.tri(v, v + i, v + i + 1);
}
// A place on the ground plan of a road: p = { x, z, ux, uz } a point of its line, u metres along, l metres to the right. p.t: everything across lies aslant, t metres further along for every metre to the right, while its ends stay in line with the road.
export const turned = (p, t) => { const m = Math.hypot(1, t); return { ...p, t: 0, ux: (p.ux + p.uz * t) / m, uz: (p.uz - p.ux * t) / m }; }; // the same point, looking square to such a line
export const spot = (p, u, l) => { const q = p.t ? u + l * p.t : u; return [p.x + p.ux * q - p.uz * l, p.z + p.uz * q + p.ux * l]; }, side = (p, u, l) => { const q = p.t && u ? turned(p, p.t) : p; return [q.ux * u - q.uz * l, 0, q.uz * u + q.ux * l]; };
// An upright column: ring = [[along, across], …] seen from its axis at l beside the line; smooth: round ones. grow: how much wider it is at the top.
export function post(S, p, l, ring, y0, y1, { smooth = false, kind = MADE.column, foot = y0, seed = 0, style = 0, grow = 1, u0 = 0, top = false, deep = null } = {}) {
  const n = ring.length, up = q => deep ?? (q[1] - foot) * 10, at = ([a, b], y, g) => { const [x, z] = spot(p, u0 + a * g, l + b * g); return [x, y, z]; }; let w = 0;
  if (smooth) { S.need(n * 2 + 2); const v = S.nv, { position: A, normal: B, aUv: U, aTag: T } = S.a; for (let i = 0; i <= n; i++) { const r = ring[i % n], m = Math.hypot(r[0], r[1]) || 1, N = side(p, r[0] / m, r[1] / m); for (const [k, y, g] of [[0, y0, 1], [1, y1, grow]]) { const e = v + i * 2 + k, q = at(r, y, g); A.set(q, e * 3); B[e * 4] = N[0] * 127; B[e * 4 + 1] = 0; B[e * 4 + 2] = N[2] * 127; B[e * 4 + 3] = 0; U[e * 2] = w; U[e * 2 + 1] = y - foot; T[e * 4] = kind; T[e * 4 + 1] = clamp(Math.round(up(q)), 0, 255); T[e * 4 + 2] = seed; T[e * 4 + 3] = style; } const s = ring[(i + 1) % n]; w += Math.hypot(s[0] - r[0], s[1] - r[1]); } S.nv += n * 2 + 2; for (let i = 0; i < n; i++) { const a = v + i * 2; S.tri(a, a + 1, a + 2); S.tri(a + 2, a + 1, a + 3); } }
  else for (let i = 0; i < n; i++) { const a = ring[i], b = ring[(i + 1) % n], len = Math.hypot(b[0] - a[0], b[1] - a[1]), N = side(p, (b[1] - a[1]) / len, -(b[0] - a[0]) / len); if ((b[1] - a[1]) * (a[0] + b[0]) - (b[0] - a[0]) * (a[1] + b[1]) < 0) for (let q = 0; q < 3; q++) N[q] = -N[q]; face(S, [at(a, y0, 1), at(b, y0, 1), at(b, y1, grow), at(a, y1, grow)], N, [[w, y0 - foot], [w + len, y0 - foot], [w + len, y1 - foot], [w, y1 - foot]], kind, up, seed, style); w += len; }
  if (top) face(S, ring.map(q => at(q, y1, grow)), [0, 1, 0], ring.map(q => [q[0], q[1]]), kind, up, seed, style);
}
export const RING = {
  round: (a, b = a, n = 18) => Array.from({ length: n }, (_, i) => { const t = i / n * Math.PI * 2; return [Math.cos(t) * a, Math.sin(t) * b]; }),
  rect: (a, b) => [[-a, -b], [a, -b], [a, b], [-a, b]],
  oct: (a, b, c = Math.min(a, b) * 0.28) => [[-a, -b + c], [-a + c, -b], [a - c, -b], [a, -b + c], [a, b - c], [a - c, b], [-a + c, b], [-a, b - c]]
};
// A beam across the road. K: [[l, top, bottom], …] from left to right, w wide. flange: a plate girder with a web in the middle, two flanges and stiffeners at the places `ribs`; otherwise solid concrete.
export function crossbeam(S, p, K, w, { kind = MADE.cap, seed = 0, style = 0, flange = 0, ribs = [], foot = -1e9, open = 120, u0 = 0 } = {}) {
  const a = w / 2, V = (u, l, y) => { const [x, z] = spot(p, u0 + u, l); return [x, y, z]; }, up = flange ? open : q => (q[1] - foot) * 10, y0 = Math.min(...K.map(k => k[2])), F = (P, N, UV) => face(S, P, N, UV, kind, up, seed, style), back = side(p, -1, 0), fore = side(p, 1, 0);
  for (let i = 0; i + 1 < K.length; i++) { const [l0, t0, b0] = K[i], [l1, t1, b1] = K[i + 1]; if (l1 - l0 < 0.01) continue; const m = Math.hypot(l1 - l0, b1 - b0), n = side(p, 0, (b1 - b0) / m), under = [n[0], -(l1 - l0) / m, n[2]];
    if (flange) { const web = [[l0, t0 - y0], [l1, t1 - y0], [l1, b1 - y0], [l0, b0 - y0]]; F([V(0, l0, t0), V(0, l1, t1), V(0, l1, b1), V(0, l0, b0)], fore, web); F([V(-a, l0, b0), V(a, l0, b0), V(a, l1, b1), V(-a, l1, b1)], under, [[l0, -a], [l0, a], [l1, a], [l1, -a]]); F([V(-a, l0, t0), V(a, l0, t0), V(a, l1, t1), V(-a, l1, t1)], [0, 1, 0], [[l0, -a], [l0, a], [l1, a], [l1, -a]]); for (const [u, N] of [[-a, back], [a, fore]]) for (const [y, z, h] of [[t0, t1, -flange], [b0, b1, flange]]) F([V(u, l0, y), V(u, l1, z), V(u, l1, z + h), V(u, l0, y + h)], N, [[l0, 0], [l1, 0], [l1, flange], [l0, flange]]); }
    else { for (const [u, N] of [[-a, back], [a, fore]]) F([V(u, l0, t0), V(u, l1, t1), V(u, l1, b1), V(u, l0, b0)], N, [[l0, t0 - y0], [l1, t1 - y0], [l1, b1 - y0], [l0, b0 - y0]]); F([V(-a, l0, b0), V(a, l0, b0), V(a, l1, b1), V(-a, l1, b1)], under, [[l0, -a], [l0, a], [l1, a], [l1, -a]]); F([V(-a, l0, t0), V(a, l0, t0), V(a, l1, t1), V(-a, l1, t1)], [0, 1, 0], [[l0, -a], [l0, a], [l1, a], [l1, -a]]); } }
  const at = l => { let i = 0; while (i < K.length - 2 && l > K[i + 1][0]) i++; const [p, q] = [K[i], K[i + 1]], t = clamp((l - p[0]) / (q[0] - p[0] || 1), 0, 1); return [p[1] + (q[1] - p[1]) * t, p[2] + (q[2] - p[2]) * t]; };
  if (flange) for (const l of ribs) { if (l <= K[0][0] || l >= K.at(-1)[0]) continue; const [t, b] = at(l); F([V(-a * 0.82, l, t), V(a * 0.82, l, t), V(a * 0.82, l, b), V(-a * 0.82, l, b)], side(p, 0, 1), [[-a, t - y0], [a, t - y0], [a, b - y0], [-a, b - y0]]); }
  for (const [k, d] of [[K[0], -1], [K.at(-1), 1]]) F([V(-a, k[0], k[1]), V(a, k[0], k[1]), V(a, k[0], k[2]), V(-a, k[0], k[2])], side(p, 0, d), [[-a, k[1] - y0], [a, k[1] - y0], [a, k[2] - y0], [-a, k[2] - y0]]);
}
// A box standing on the road's plan: from u0 to u1 along, l0 to l1 across, y0 to y1.
export function box(S, p, u0, u1, l0, l1, y0, y1, { kind = MADE.block, seed = 0, style = 0, foot = y0, faces = 'fblrtu', deep = null } = {}) {
  const V = (u, l, y) => { const [x, z] = spot(p, u, l); return [x, y, z]; }, up = q => deep ?? (q[1] - foot) * 10, F = (P, N, UV) => face(S, P, N, UV, kind, up, seed, style), h0 = y0 - foot, h1 = y1 - foot;
  if (faces.includes('f')) F([V(u1, l0, y0), V(u1, l1, y0), V(u1, l1, y1), V(u1, l0, y1)], side(p, 1, 0), [[l0, h0], [l1, h0], [l1, h1], [l0, h1]]); if (faces.includes('b')) F([V(u0, l0, y0), V(u0, l1, y0), V(u0, l1, y1), V(u0, l0, y1)], side(p, -1, 0), [[l0, h0], [l1, h0], [l1, h1], [l0, h1]]);
  if (faces.includes('l')) F([V(u0, l0, y0), V(u1, l0, y0), V(u1, l0, y1), V(u0, l0, y1)], side(p, 0, -1), [[u0, h0], [u1, h0], [u1, h1], [u0, h1]]); if (faces.includes('r')) F([V(u0, l1, y0), V(u1, l1, y0), V(u1, l1, y1), V(u0, l1, y1)], side(p, 0, 1), [[u0, h0], [u1, h0], [u1, h1], [u0, h1]]);
  if (faces.includes('t')) F([V(u0, l0, y1), V(u1, l0, y1), V(u1, l1, y1), V(u0, l1, y1)], [0, 1, 0], [[u0, l0], [u1, l0], [u1, l1], [u0, l1]]); if (faces.includes('u')) F([V(u0, l0, y0), V(u1, l0, y0), V(u1, l1, y0), V(u0, l1, y0)], [0, -1, 0], [[u0, l0], [u1, l0], [u1, l1], [u0, l1]]);
}
// ---- thin round members: pipes, posts, truss tubes. Drawn by src/world/assets/landmarks/lines.js: as ribbons with their exact share of a pixel while they are thin, as real tubes from near.
export class Rods {
  constructor() { this.n = 0; this.cap = 0; this.#grow(8192); this.K0 = 0xffffffff; }
  #grow(cap) { const A = new Float32Array(cap * 4), B = new Float32Array(cap * 4), K = new Uint32Array(cap); if (this.n) { A.set(this.A); B.set(this.B); K.set(this.K); } Object.assign(this, { A, B, K, cap }); }
  // rgb as 0xrrggbb, lit: the share of direct sun that gets there
  use(rgb, lit = 1) { this.K0 = (rgb >> 16 & 255 | rgb & 0xff00 | (rgb & 255) << 16 | Math.round(lit * 255) << 24) >>> 0; return this; }
  seg(ax, ay, az, bx, by, bz, r) { if (this.n >= this.cap) this.#grow(this.cap * 2); const i = this.n++, j = i * 4, { A, B, K } = this; A[j] = ax; A[j + 1] = ay; A[j + 2] = az; A[j + 3] = r; B[j] = bx; B[j + 1] = by; B[j + 2] = bz; B[j + 3] = 1; K[i] = this.K0; }
  done() { return { A: this.A.slice(0, this.n * 4), B: this.B.slice(0, this.n * 4), K: this.K.slice(0, this.n), n: this.n }; }
}
const LONG = 96; // so many metres of a skin make one piece
// A skin over rows of points [x, y, z, nx, ny, nz, u, v, tag], all of one length. Between two points that lie at the same place, and where skip(i, k: the row it ends at) says so, there is no face. close: they are a piece of their own.
export function skin(S, rows, kind, seed, style, skip = () => false, close = true) {
  let prev = -1, from = 0, run = 0; const put = R => { S.need(R.length); const v = S.nv, { position: P, normal: N, aUv: U, aTag: T } = S.a; R.forEach((p, i) => { const w = v + i; P[w * 3] = p[0]; P[w * 3 + 1] = p[1]; P[w * 3 + 2] = p[2]; const m = 127 / (Math.hypot(p[3], p[4], p[5]) || 1); N[w * 4] = p[3] * m; N[w * 4 + 1] = p[4] * m; N[w * 4 + 2] = p[5] * m; N[w * 4 + 3] = 0; U[w * 2] = p[6]; U[w * 2 + 1] = p[7]; T[w * 4] = kind; T[w * 4 + 1] = p[8]; T[w * 4 + 2] = seed; T[w * 4 + 3] = style; }); S.nv += R.length; return v; };
  rows.forEach((R, k) => { let v = put(R); if (k) { const Q = rows[k - 1]; for (let i = 0; i + 1 < R.length; i++) { if (skip(i, k)) continue; const a = Q[i], b = Q[i + 1], c = R[i], d = R[i + 1]; if (Math.hypot(a[0] - b[0], a[1] - b[1], a[2] - b[2]) + Math.hypot(c[0] - d[0], c[1] - d[1], c[2] - d[2]) < 1e-3) continue; const e = [d[0] - a[0], d[1] - a[1], d[2] - a[2]], f = [c[0] - b[0], c[1] - b[1], c[2] - b[2]], turn = (e[1] * f[2] - e[2] * f[1]) * (a[3] + d[3]) + (e[2] * f[0] - e[0] * f[2]) * (a[4] + d[4]) + (e[0] * f[1] - e[1] * f[0]) * (a[5] + d[5]); if (turn > 0) S.quad(prev + i, prev + i + 1, v + i, v + i + 1); else S.quad(prev + i + 1, prev + i, v + i + 1, v + i); }
      run += Math.hypot(R[0][0] - Q[0][0], R[0][2] - Q[0][2]); if (run - from > LONG && k < rows.length - 1) { S.piece(); v = put(R); from = run; } } prev = v; }); if (close) S.piece();
}
// Triangles of a flat shape. P: [a, b] around it.
export function ears(P) { const L = P.filter((p, i) => { const q = P[(i + 1) % P.length]; return Math.hypot(p[0] - q[0], p[1] - q[1]) > 1e-4; }), T = [], turn = (a, b, c) => (b[0] - a[0]) * (c[1] - a[1]) - (b[1] - a[1]) * (c[0] - a[0]); const way = Math.sign(L.reduce((s, p, i) => { const q = L[(i + 1) % L.length]; return s + p[0] * q[1] - p[1] * q[0]; }, 0)) || 1; for (let guard = 0; L.length > 3 && guard < 60; guard++) { let cut = -1; for (let i = 0; i < L.length && cut < 0; i++) { const a = L[(i + L.length - 1) % L.length], b = L[i], c = L[(i + 1) % L.length]; if (turn(a, b, c) * way <= 1e-9) continue; if (!L.some(p => p !== a && p !== b && p !== c && turn(a, b, p) * way > 0 && turn(b, c, p) * way > 0 && turn(c, a, p) * way > 0)) cut = i; } if (cut < 0) { L.splice(L.findIndex((b, i) => Math.abs(turn(L[(i + L.length - 1) % L.length], b, L[(i + 1) % L.length])) <= 1e-9), 1); continue; } T.push([L[(cut + L.length - 1) % L.length], L[cut], L[(cut + 1) % L.length]]); L.splice(cut, 1); } if (L.length === 3) T.push(L.slice()); return T; }
