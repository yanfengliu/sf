// The two drawbridges over Mission Creek, member by member: Strauss's bascules of 1933 at 3rd Street and of 1916 at 4th Street. Their joints are read from the laser points of 2023, the make of the members from photographs (docs/work/freeways.md).
// Places are [u, v, y]: metres along the bridge, across it, and up. Plates and boxes are solids, lacing and railings thin rods that keep their share of a pixel at any distance: there is no second version for afar. Pure, for the helper.
import { MADE, ears, face, side, spot } from './shape.js';
import { STUFF, brick } from './plates.js';

const IRON = 0x393b3f, sub = (a, b) => [a[0] - b[0], a[1] - b[1], a[2] - b[2]], dot = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2], cross = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]], size = a => Math.hypot(a[0], a[1], a[2]), unit = a => { const m = size(a) || 1; return [a[0] / m, a[1] / m, a[2] / m]; };
const mix = (a, b, t) => a.map((v, k) => v + (b[k] - v) * t), go = (p, ...q) => { const o = [p[0], p[1], p[2]]; for (let i = 0; i < q.length; i += 2) for (let k = 0; k < 3; k++) o[k] += q[i][k] * q[i + 1]; return o; };
const round = (u, y, r, n = 14) => Array.from({ length: n }, (_, i) => [u + Math.cos(i / n * 2 * Math.PI) * r, y + Math.sin(i / n * 2 * Math.PI) * r]);

class Steel {
  constructor({ B, S, W, Q }, M, deck) { Object.assign(this, { B, S, W, Q, M, deck }); W.use(IRON); Q.use(IRON); }
  at([u, v, y]) { const [x, z] = spot(this.M, u, v); return [x, y, z]; }
  flat(P, N, UV, open = 180, seed = 0, kind = MADE.iron, style = 0) { const n = side(this.M, N[0], N[1]); face(this.B, P.map(p => this.at(p)), [n[0], N[2], n[2]], UV, kind, open, seed, style); }
  // s: sideways, n: the other way across a member from a to b. r: the direction s keeps closest to; by itself across the bridge
  axes(a, b, r) { const t = unit(sub(b, a)), q = r ?? (Math.abs(t[1]) > 0.9 ? [1, 0, 0] : [0, 1, 0]), s = unit(go(q, t, -dot(q, t))); return [s, cross(t, s)]; }
  // Four faces from a to b, w wide along s, d deep along n. The seed of a face is its depth in units of 2 cm: rivets follow its edges.
  bar(a, b, s, n, w, d, open, ends) {
    const L = size(sub(b, a)), t = unit(sub(b, a)); for (const [e, f, W, D] of [[s, n, w, d], [n, s, d, w]]) for (const k of [-0.5, 0.5]) this.flat([go(a, e, W * k, f, -D / 2), go(b, e, W * k, f, -D / 2), go(b, e, W * k, f, D / 2), go(a, e, W * k, f, D / 2)], e.map(c => c * k * 2), [[0, 0], [L, 0], [L, D], [0, D]], open, Math.min(254, Math.round(D / 0.02)));
    if (ends) for (const [p, k] of [[a, -1], [b, 1]]) this.flat([go(p, s, -w / 2, n, -d / 2), go(p, s, w / 2, n, -d / 2), go(p, s, w / 2, n, d / 2), go(p, s, -w / 2, n, d / 2)], t.map(c => c * k), [[0, 0], [w, 0], [w, d], [0, d]], open);
  }
  beam(a, b, w, d, { r, open = 180, ends = false } = {}) { this.bar(a, b, ...this.axes(a, b, r), w, d, open, ends); }
  line(a, b, r) { const p = this.at(a), q = this.at(b); this.Q.seg(p[0], p[1], p[2], q[0], q[1], q[2], r); }
  rod(a, b, r) { const p = this.at(a), q = this.at(b); this.W.seg(p[0], p[1], p[2], q[0], q[1], q[2], r); }
  // Two flanges f thick, w apart over all along s, with lacing between them. twice: bars both ways
  laced(a, b, w, d, { r, f = 0.08, bar = 0.055, every = 1, twice = false, layers = 2, open = 180 } = {}) {
    const [s, n] = this.axes(a, b, r), L = size(sub(b, a)), m = Math.max(2, Math.round(L / (w * every))), h = w / 2 - f / 2; for (const k of [-1, 1]) this.bar(go(a, s, k * h), go(b, s, k * h), s, n, f, d, open);
    for (const z of layers === 2 ? [-1, 1] : [0]) for (const c of twice ? [1, -1] : [1]) for (let i = 0; i < m; i++) { const k = i % 2 ? -c : c, o = z * (d / 2 - 0.02); this.line(go(mix(a, b, i / m), s, k * h, n, o), go(mix(a, b, (i + 1) / m), s, -k * h, n, o), bar / 2); }
  }
  // Plates on both sides of a member w wide around a joint; P: their corners seen from it, convex
  gusset(v, w, [u, y], P) { for (const k of [-1, 1]) this.flat(P.map(([a, b]) => [u + a, v + k * (w / 2 + 0.025), y + b]), [0, k, 0], P, 190, 255); }
  // A plate in the plane of two directions, seen from both sides
  tie(c, s, t, r) { const P = round(0, 0, r, 8), n = cross(s, t); for (const k of [-1, 1]) this.flat(P.map(([a, b]) => go(c, s, a, t, b, n, k * 0.17)), n.map(q => q * k), P, 190, 255); }
  // A body with the outline P ([u, y] …, any shape) from v0 to v1
  prism(P, v0, v1, { kind = MADE.iron, seed = 0, open = 190, style = 0 } = {}) {
    const tag = kind === MADE.iron ? open : p => (p[1] - this.deck) * 10, way = Math.sign(P.reduce((s, p, i) => { const q = P[(i + 1) % P.length]; return s + p[0] * q[1] - p[1] * q[0]; }, 0)) || 1, T = ears(P); let w = 0;
    for (const [v, k] of [[v0, -1], [v1, 1]]) for (const t of T) this.flat(t.map(([u, y]) => [u, v, y]), [0, k, 0], t.map(([u, y]) => [u, y - this.deck]), tag, seed, kind, style);
    P.forEach((a, i) => { const b = P[(i + 1) % P.length], m = Math.hypot(b[0] - a[0], b[1] - a[1]); if (m < 1e-3) return; const N = [(b[1] - a[1]) / m * way, 0, -(b[0] - a[0]) / m * way], up = Math.abs(N[2]) < 0.8; this.flat([[a[0], v0, a[1]], [b[0], v0, b[1]], [b[0], v1, b[1]], [a[0], v1, a[1]]], N, up ? [[v0, a[1] - this.deck], [v0, b[1] - this.deck], [v1, b[1] - this.deck], [v1, a[1] - this.deck]] : [[w, v0], [w + m, v0], [w + m, v1], [w, v1]], tag, seed, kind, style); w += m; });
  }
  slab(u0, u1, v0, v1, y0, y1, how) { this.prism([[u0, y0], [u1, y0], [u1, y1], [u0, y1]], v0, v1, how); }
  // A railing along a line of places
  rail(P, { h = 1.05, bars = 3, every = 1.7, r = 0.021 } = {}) { for (let i = 0; i + 1 < P.length; i++) { const a = P[i], b = P[i + 1], n = Math.max(1, Math.round(size(sub(b, a)) / every)); for (let k = 1; k <= bars; k++) this.rod(go(a, [0, 0, 1], h * k / bars), go(b, [0, 0, 1], h * k / bars), r); for (let k = i ? 1 : 0; k <= n; k++) { const p = mix(a, b, k / n); this.rod(p, go(p, [0, 0, 1], h), r * 1.15); } } }
  // A platform with a railing around it; open: sides without one
  deckAt(u0, u1, v0, v1, y, { without = '', h = 1.05 } = {}) { this.slab(u0, u1, v0, v1, y - 0.09, y, { open: 200 }); const c = { b: [[u0, v0, y], [u0, v1, y]], f: [[u1, v0, y], [u1, v1, y]], l: [[u0, v0, y], [u1, v0, y]], r: [[u0, v1, y], [u1, v1, y]] }; for (const k in c) if (!without.includes(k)) this.rail(c[k], { h }); }
  // A small lamp on a crook, burning at night
  crook([u, v, y], h = 2.3) { this.rod([u, v, y], [u, v, y + h], 0.03); let a = [u, v, y + h]; for (let i = 1; i <= 5; i++) { const t = i / 5 * Math.PI, b = [u + 0.26 * (1 - Math.cos(t)), v, y + h + 0.26 * Math.sin(t)]; this.rod(a, b, 0.024); a = b; } brick(this.S, this.M, u + 0.40, u + 0.64, v - 0.12, v + 0.12, y + h - 0.16, y + h, STUFF.dark, 1); brick(this.S, this.M, u + 0.43, u + 0.61, v - 0.09, v + 0.09, y + h - 0.21, y + h - 0.16, STUFF.lens, 1, 0, 'fblru'); }
  // A gate for the road: its cabinet and the arm, upright as long as the bridge lies down
  gate(u, v, y, h, lean = 0.05) { const { S, M, Q } = this; brick(S, M, u - 0.32, u + 0.32, v - 0.28, v + 0.28, y, y + 1.25, STUFF.dark, 2, 0, 'fblrt'); const n = Math.round((h - 0.9) / 0.42); for (let i = 0; i < n; i++) { const p = k => [u, v + (0.9 + k * 0.42) * lean, y + 0.9 + k * 0.42]; Q.use(i % 2 ? 0xd9d7d0 : 0xb0241f); this.line(p(i), p(i + 1), 0.055); } Q.use(IRON); for (const k of [0.45, 0.72, 0.97]) { const q = 0.9 + (h - 0.9) * k; brick(S, M, u + 0.06, u + 0.14, v + q * lean - 0.07, v + q * lean + 0.07, y + q - 0.07, y + q + 0.07, STUFF.red, 1); } }
  // A small house: plain walls, a hipped roof. panes: [wall, from, to, sill, head, light] along the wall; doors: [wall, from, to]
  hut(u0, u1, v0, v1, y0, eave, ridge, { coat = 0, panes = [], doors = [], over = 0.34, roof = true } = {}) {
    const { S, M } = this, F = (P, N, UV, stuff, seed) => { const n = side(M, N[0], N[1]); face(S, P.map(p => this.at(p)), [n[0], N[2], n[2]], UV, stuff, 0, seed, 0); }; brick(S, M, u0, u1, v0, v1, y0, eave, STUFF.boards, 0, coat, roof ? 'fblr' : 'fblrt');
    const wall = { f: [u1, 0, 1], b: [u0, 0, -1], r: [v1, 1, 1], l: [v0, 1, -1] }, on = (k, a, b, h0, h1, out, stuff, seed, UV) => { const [c, across, d] = wall[k], V = (q, h) => across ? [q, c + d * out, h] : [c + d * out, q, h]; F([V(a, h0), V(b, h0), V(b, h1), V(a, h1)], across ? [0, d, 0] : [d, 0, 0], UV ?? [[0, 0], [b - a, 0], [b - a, h1 - h0], [0, h1 - h0]], stuff, seed); };
    for (const [k, a, b, h0, h1, light = 0] of panes) { on(k, a - 0.09, b + 0.09, y0 + h0 - 0.12, y0 + h1 + 0.09, 0.02, STUFF.boards, 1); on(k, a, b, y0 + h0, y0 + h1, 0.035, STUFF.pane, light); } for (const [k, a, b, h = 2.05] of doors) { on(k, a - 0.08, b + 0.08, y0, y0 + h + 0.09, 0.02, STUFF.boards, 1); on(k, a, b, y0 + 0.02, y0 + h, 0.035, STUFF.boards, 4); }
    if (!roof) return; const [a, b, c, d] = [u0 - over, u1 + over, v0 - over, v1 + over], long = b - a > d - c, m = Math.min(b - a, d - c) / 2, R = long ? [[a + m, (c + d) / 2, ridge], [b - m, (c + d) / 2, ridge]] : [[(a + b) / 2, c + m, ridge], [(a + b) / 2, d - m, ridge]], rise = ridge - eave, k = Math.hypot(m, rise), up = m / k, out = rise / k;
    brick(S, M, a, b, c, d, eave - 0.14, eave, STUFF.boards, 0, 1, 'fblru'); const E = [[a, c, eave], [b, c, eave], [b, d, eave], [a, d, eave]], T = (P, N, w) => F(P, N, P.length === 3 ? [[0, 0], [w, 0], [w / 2, k]] : [[0, 0], [w, 0], [w - m, k], [m, k]], STUFF.shingle, 0);
    if (long) { T([E[0], E[1], R[1], R[0]], [0, -out, up], b - a); T([E[2], E[3], R[0], R[1]], [0, out, up], b - a); T([E[1], E[2], R[1]], [out, 0, up], d - c); T([E[3], E[0], R[0]], [-out, 0, up], d - c); } else { T([E[1], E[2], R[1], R[0]], [out, 0, up], d - c); T([E[3], E[0], R[0], R[1]], [-out, 0, up], d - c); T([E[0], E[1], R[0]], [0, -out, up], b - a); T([E[2], E[3], R[1]], [0, out, up], b - a); }
  }
  close() { this.B.piece(); this.S.piece(); }
}

// ---- 3rd Street: two trusses that turn about their heels, a tower over the road, and on top of it a second pair of trusses that carries two blocks of concrete at its far end
function third(o) {
  const T = new Steel(o, { x: 2603, z: 2730, ux: -0.54, uz: -0.84167 }, 3.95), E = 6.1, W = -10.3, MID = -2.1, UP = [0, 0, 1], hip = [11.4, 12.65], H = [22.9, 4.4], C = [37.9, 20.3], A = [28.1, 28.58], P = [42.5, 28.6], Q = [52.9, 24.45], M = mix(C, Q, 0.5), K = [-20.3, -12.5, -4.67, 3.16], n = q => [q[0], q[1]];
  const both = (a, b, f) => f([a[0], E, a[1]], [b[0], W, b[1]]), X = (a, b, w, d, tie = 0.55) => { both(a, b, (p, q) => T.laced(p, q, w, d)); both(b, a, (p, q) => T.laced(p, q, w, d)); const c = mix([a[0], MID, a[1]], [b[0], MID, b[1]], 0.5), t = unit([b[0] - a[0], 0, b[1] - a[1]]); T.tie(c, [0, 1, 0], t, tie); }, girt = ([u, y], h, d, how = {}) => T.laced([u, E, y], [u, W, y], h, d, { r: UP, f: 0.14, twice: true, ...how });
  for (const v of [E, W]) { const out = v === E ? 1 : -1, J = (p, dv = 0) => [p[0], v + dv * out, p[1]];
    // the leaf
    T.beam(J([-12.8, 12.65]), J(hip), 0.62, 0.62); T.beam(J([K[0], 3.7]), J([K[1], 12.65]), 0.62, 0.62); T.beam(J([K[0] - 0.4, 3.55]), J([23, 3.55]), 0.5, 0.85); T.beam(J(hip), J(H), 0.62, 0.78);
    for (const [a, b] of [[[K[1], 12.5], [K[2], 3.8]], [[K[2], 3.8], [K[3], 12.5]], [[K[3], 3.8], [11.2, 12.4]]]) T.laced(J(a), J(b), 0.56, 0.44); for (const u of [K[1], K[2], K[3], 11.4]) T.laced(J([u, 3.8]), J([u, 12.5]), 0.42, 0.42, { r: [1, 0, 0] });
    for (const u of [K[1], K[2], K[3]]) T.gusset(v, 0.62, [u, 12.45], [[-1.15, 0.42], [-0.9, -0.25], [-0.45, -0.95], [0.5, -0.95], [1.0, -0.25], [1.15, 0.42]]); T.gusset(v, 0.62, hip, [[-1.5, 0.35], [-0.9, -1.0], [0.5, -1.2], [1.6, -0.75], [1.5, 0.75], [0.7, 1.15]]); T.prism(round(...hip, 0.62), v - 0.55, v + 0.55); T.close();
    // the link up to the frame overhead, and the strut that lifts the leaf
    T.beam(J(hip), J(A), 0.8, 1.0); T.beam(J([10.7, 12.95], 1.25), J([34.8, 14.7], 1.25), 0.72, 0.78, { ends: true }); T.prism(round(11.2, 12.98, 0.55), v + out * 1.25 - 0.42, v + out * 1.25 + 0.42); T.close();
    // the frame overhead
    T.beam(J(A), J(P), 1.2, 1.05); T.beam(J(P), J(Q), 1.2, 1.1); T.beam(J(C), J(Q), 1.2, 1.35); T.beam(J([28.3, 28.1]), J(C), 0.95, 0.95); T.beam(J(P), J(C), 0.85, 0.95); T.beam(J(P), J(M), 0.85, 0.85); T.prism(round(...A, 1.02, 16), v - 0.82, v + 0.82);
    T.gusset(v, 1.2, P, [[-2.0, -0.56], [-2.0, 0.56], [-0.9, 0.86], [0.6, 0.86], [1.9, 0.22], [1.7, -1.0], [0.95, -1.75], [-1.15, -1.75]]); T.gusset(v, 1.2, Q, [[-3.3, 1.75], [0, 0.95], [0.1, -0.95], [-3.2, -1.6]]); T.prism(round(Q[0] + 0.1, Q[1], 1.0, 16), v - 0.72, v + 0.72); T.gusset(v, 1.2, M, [[-1.5, 0.35], [-0.9, 1.05], [0.3, 1.1], [1.5, 0.95], [1.5, -0.3], [-1.5, -1.0]]);
    T.gusset(v, 1.2, C, [[-2.0, 1.75], [-0.3, 2.3], [1.7, 2.4], [2.9, 1.35], [2.9, 0.1], [0.9, -1.9], [-0.9, -1.9], [-2.2, -0.9]]); T.beam(J([52.8, 23.7]), J([52.4, 19.5]), 0.9, 0.9, { ends: true }); T.beam(J([51.9, 23.6]), J([47.7, 20.3]), 0.9, 0.85, { ends: true }); T.close();
    // the tower
    T.beam(J(H), J(C), 1.0, 1.15); T.prism(round(...H, 0.95, 16), v - 0.7, v + 0.7); T.laced(J([38, 3.7]), J([38, 19.2]), 0.98, 0.8, { f: 0.14, every: 0.8 }); T.prism([[30.2, 12.1], [39.5, 12.1], [39.5, 10.2], [31.3, 10.2], [30.3, 8.9], [27.0, 8.9]], v - 0.3, v + 0.3, { seed: 255 });
    T.beam(J([29.7, 3.7]), J([29.7, 9.4]), 0.66, 0.66); T.beam(J([30.2, 9.5]), J([37.5, 4.3]), 0.56, 0.56); T.beam(J([26.4, 8.0]), J([29.5, 4.3]), 0.5, 0.5); T.slab(28.9, 30.5, v - 0.7, v + 0.7, 3.4, 4.05); T.slab(37.2, 38.8, v - 0.8, v + 0.8, 3.4, 4.1); T.close();
    // where the men go: platforms, stairs, lamps
    const w0 = v + out * 0.62, w1 = v + out * 1.62, side_ = (a, b, ...q) => T.deckAt(a, b, Math.min(w0, w1), Math.max(w0, w1), ...q); side_(36.4, 38.3, 22.3); side_(36.3, 39.1, 18.95); T.deckAt(27.2, 28.9, v - 0.8, v + 0.8, 29.85); T.deckAt(8.2, 11.6, Math.min(v, v + out * 0.85), Math.max(v, v + out * 0.85), 13.35); T.crook([28.8, v + 0.7, 29.85]); T.crook([10.2, v, 13.35]); T.crook([33.0, v + out * 1.7, 12.1]);
    const s = unit(sub(J(C), J(H))), nn = [-s[2], 0, s[0]]; for (const d of [-0.42, 0.42]) T.rail([go(J(H, 0), s, 1.6, nn, 0.6, [0, 1, 0], d), go(J(C, 0), s, -2.2, nn, 0.6, [0, 1, 0], d)], { bars: 2, h: 1.0 }); T.slab(28.9, 29.9, Math.min(w0, w1), Math.max(w0, w1), 27.65, 27.75); for (const d of [0.7, 1.55]) T.rail([[29.8, v + out * d, 27.7], [36.6, v + out * d, 22.3]], { bars: 2, h: 1.0 }); T.beam([29.8, v + out * 1.1, 27.6], [36.6, v + out * 1.1, 22.2], 0.8, 0.12);
    T.rail([[30.4, out > 0 ? 7.85 : -12.05, 12.1], [39.3, out > 0 ? 7.85 : -12.05, 12.1]]); T.slab(33.4, 36.4, v + out * 0.55, v + out * 1.75, 12.1, 13.5); T.slab(36.4, 38.9, v + out * 0.6, v + out * 1.6, 12.1, 12.95); T.prism(round(34.6, 13.9, 0.62), v + out * 0.72, v + out * 0.86); T.close();
  }
  // between the trusses of the leaf
  for (let i = 0; i < 3; i++) X([K[i + 1], 12.7], i < 2 ? [K[i + 2], 12.7] : hip, 0.34, 0.26, 0.42); for (const u of [K[1], K[2], K[3], 11.4]) { girt([u, 11.95], 1.3, 0.3, { every: 0.8 }); for (const [v, d] of [[E - 0.3, -1], [W + 0.3, 1]]) T.beam([u, v, 9.7], [u, v + d * 1.7, 11.35], 0.2, 0.24); } T.close();
  // between the links: a cross, a line down its middle, two struts
  const at = (v, t) => { const [u, y] = mix(hip, A, t); return [u, v, y]; }, up = unit([A[0] - hip[0], 0, A[1] - hip[1]]); for (const [a, b] of [[0.06, 0.8], [0.8, 0.06]]) T.laced(at(E, a), at(W, b), 0.5, 0.34); for (const t of [0.05, 0.43, 0.8]) T.laced(at(E, t), at(W, t), 0.5, 0.34, { r: up }); T.laced(at(MID, 0.05), at(MID, 0.8), 0.5, 0.34); T.tie(at(MID, 0.43), [0, 1, 0], up, 1.05); T.tie(at(MID, 0.8), [0, 1, 0], up, 0.7); T.close();
  // between the trusses overhead
  X(n(A), n(P), 0.5, 0.36, 0.8); X(n(P), n(Q), 0.5, 0.36, 0.8); X(n(C), n(M), 0.46, 0.36, 0.7); X(n(M), n(Q), 0.46, 0.36, 0.7); X([30.4, 26.6], [36.4, 21.8], 0.42, 0.32, 0.6); girt([28.6, 28.6], 0.9, 0.6); girt([42.9, 28.45], 1.5, 0.75); girt([52.9, 24.6], 1.35, 0.8); girt([38.0, 20.8], 1.3, 0.7); girt(M, 0.8, 0.5); T.close();
  // the counterweights, and what holds them apart
  const W8 = [[46.9, 12.35], [51.0, 12.35], [53.9, 17.0], [53.9, 23.25], [50.8, 23.2], [45.9, 21.75], [46.9, 19.6]]; for (const [a, b, seed] of [[2.4, 5.6, 7], [-9.8, -5.5, 29]]) T.prism(W8, a, b, { kind: MADE.block, seed, style: 2 });
  T.beam([50.2, E, 23.3], [50.2, W, 23.3], 0.5, 0.6); T.beam([50.2, E, 20.2], [50.2, W, 20.2], 0.5, 0.6); T.beam([47.4, E, 22.2], [47.4, W, 22.2], 0.45, 0.5); for (let i = 0; i < 4; i++) { const v = 2.3 - i * 1.95, d = i % 2; T.beam([50.2, v, d ? 20.5 : 23.0], [50.2, v - 1.95, d ? 23.0 : 20.5], 0.24, 0.32); } T.laced([50.2, 2.4, 19.7], [50.2, -5.5, 15.3], 0.55, 0.3); T.laced([50.2, 2.4, 15.3], [50.2, -5.5, 19.7], 0.55, 0.3); T.tie([50.2, -1.55, 17.5], [0, 1, 0], UP, 0.8); for (const y of [15.0, 13.7]) T.laced([50.2, 2.4, y], [50.2, -5.5, y], 0.55, 0.36, { r: UP, twice: true }); T.close();
  // the floor over the road, its girders, the frame above it, and the house of the machines
  for (const u of [39.3, 30.7]) T.beam([u, 7.9, 11.15], [u, -12.1, 11.15], 0.42, 1.9, { ends: true, open: 130 }); T.slab(30.6, 39.4, -12.05, 7.85, 11.86, 12.1, { open: 90 }); for (const u of [32.2, 33.9, 35.6, 37.3]) T.beam([u, 7.4, 11.5], [u, -11.6, 11.5], 0.24, 0.7, { open: 40 }); T.laced([38, E, 9.5], [38, W, 9.5], 0.8, 0.4, { r: UP, twice: true, f: 0.12 });
  for (const [a, b] of [[E - 1.2, 2.1], [MID, 2.1], [MID, -6.3], [W + 1.2, -6.3]]) T.beam([38.4, a, 15.9], [38.4, b, 12.2], 0.32, 0.4); girt([38.4, 16.4], 0.85, 0.4); girt([38.4, 17.8], 0.7, 0.4); T.rail([[39.3, 7.85, 12.1], [39.3, -12.05, 12.1]]); T.rail([[30.6, 7.85, 12.1], [30.6, -12.05, 12.1]]); T.close();
  T.prism([[32.9, 12.1], [37.7, 12.1], [37.7, 15.65], [35.3, 16.12], [32.9, 15.65]], -8.4, 4.4, { open: 150 }); for (const v of [2.0, -1.1, -3.6, -6.6]) for (const [u, k] of [[37.73, 1], [32.87, -1]]) { const n1 = side(T.M, k, 0); face(T.S, [[u, v - 0.58, 12.95], [u, v + 0.58, 12.95], [u, v + 0.58, 14.35], [u, v - 0.58, 14.35]].map(p => T.at(p)), n1, [[0, 0], [1.16, 0], [1.16, 1.4], [0, 1.4]], STUFF.pane, 0, 3); } T.close();
  // the bridge tender's houses, the red booth beside the northern one, the gates
  T.hut(34, 41, 8.4, 12.6, 3.9, 6.75, 8.2, { panes: [['b', 9.0, 10.1, 1.0, 2.2, 2], ['r', 34.9, 36.2, 1.0, 2.2, 1], ['r', 37.4, 38.7, 1.0, 2.2, 1], ['l', 36.2, 37.5, 1.0, 2.2, 1]], doors: [['b', 11.1, 12.0], ['l', 39.2, 40.1]] }); T.hut(-24.6, -18.4, 8.4, 12.6, 3.9, 7.15, 8.4, { coat: 1, panes: [['f', 9.6, 11.2, 1.0, 2.3, 1], ['r', -23.4, -22.0, 1.0, 2.3, 0], ['r', -21.0, -19.6, 1.0, 2.3, 0], ['l', -21.0, -19.6, 1.0, 2.3, 0]], doors: [['l', -23.6, -22.7]] }); T.hut(41.7, 43.6, 11.2, 13.1, 3.9, 6.4, 6.95, { coat: 3, over: 0.1, panes: [['r', 42.0, 43.3, 0.9, 2.3, 0], ['b', 11.5, 12.8, 0.9, 2.3, 0]] });
  for (const [u, v] of [[41.4, 5.0], [41.4, -9.2], [-22.6, 5.0], [-22.6, -9.2]]) T.gate(u, v, 3.95, 7.4, v > MID ? 0.05 : -0.05); T.close();
}

// Both bridges. o: { B: solids in the material of the freeways, S: small things in that of the signs, W, Q: round and square rods }
export function draw(o, F) { if (F.roads[205] && F.roads[212]) third(o); }
