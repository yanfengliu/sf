import { mould, shift, shade, ribbon } from '../../src/world/assets/landmarks/kit.js';
import { ccw } from '../../src/world/assets/landmarks/mesh.js';
import { C, S, TAU, RAD, PAL, blank, stamp, put, row, keys, along, eggs, bead, palmette, block, fluted, flutedFace, baseline, capital, plainCapital, flatCapital, mirror } from './palace.js';
import { set, geniusLean } from './palace-figures.js';
import { tallCapital } from './palace-capital.js';
import { drum, drumFar } from './palace-drum.js';
import { floodlit, arm as night } from './palace-night.js';

// One arm of the colonnade of the Palace of Fine Arts: twelve single columns under a curved beam, three boxes on four taller columns each, and at the end four corner blocks round an open square. At the corners of the boxes women who weep over the edge. Drawn for the north arm; the south one is its mirror image. Plan and heights from the scan (notes.md).
const cos = Math.cos, sin = Math.sin, H = Math.hypot, K = { sty: S.pfaCast, rough: 0.9 }, W = { sty: S.pfaWall, rough: 0.9 }, V = { sty: S.pfaCarved, rough: 0.9 }, SH = { sty: S.pfaShaft, rough: 0.88 }, SHAFT = 0xb39a7c;
const ONE = [[34.38, -28.05], [39.05, -25.84], [43.58, -23.69], [47.99, -21.25], [53.68, -17.86], [57.77, -14.81], [61.69, -11.69], [65.45, -8.38], [70.15, -3.87], [73.16, 0.4], [75.74, 4.7], [77.8, 9.66]];
const BOX = [[31.19, -28.92, 17.1], [50.87, -19.62, 31.5], [67.93, -6.07, 45]].map(([x, z, a]) => ({ x, z, c: cos(a * RAD), s: sin(a * RAD) })), at = (b, u, v) => [b.x + u * b.c - v * b.s, b.z + u * b.s + v * b.c];
const ROW = [[83.67, 29.9], [87.85, 30.02], [92.03, 30.14], [96.24, 30.27], [100.41, 30.4]], STUB = [[83.66, 14.45, 82.1, 84.45], [100.43, 13.95, 102.2, 99.65]], LINK = [[77.95, 19.5], [77.95, 24.7]]; // LINK: two more columns under the beam between the two blocks nearest the rotunda
// The corner blocks: edge of their cornice, solid middle, columns; seen: faces of the middle that no column hides.
const END = [
  { top: [[75.5, 11.3], [82.1, 9.6], [82.2, 16.3], [80, 16.3], [80, 18], [73.4, 18], [73.4, 13.8], [75.5, 13.8]], core: [[75.95, 12.9], [82.3, 12.72], [82.3, 16.25], [79.8, 16.25], [79.8, 18], [75.95, 18]], col: [[80.7, 10.6], [76.5, 11.95], [74.45, 14.5], [74.4, 17]], seen: [[1, 0], [0, 1]] },
  { top: [[73.4, 26.2], [80, 26.2], [80, 28.2], [82.3, 28.2], [82.3, 34], [76.3, 34], [76.3, 31], [73.4, 31]], core: [[75.95, 26.4], [79.8, 26.4], [79.8, 28.1], [82.25, 28.1], [82.25, 31.55], [75.95, 31.55]], col: [[74.45, 27.15], [74.45, 29.85], [77.5, 33], [81.1, 33.1]], seen: [[1, 0], [0, -1]] },
  { top: [[101.8, 9.4], [107.4, 9.4], [107.4, 13.3], [110.8, 13.3], [110.8, 18.2], [105, 18.2], [105, 15.6], [101.8, 15.6]], core: [[102, 12], [107.4, 12], [107.4, 13], [108.2, 13], [108.2, 15.25], [105.3, 15.25], [105.3, 15.55], [102, 15.55]], col: [[102.7, 10.5], [106.3, 10.4], [109.7, 14.5], [109.7, 17.1], [106.1, 17.1]], seen: [[-1, 0], [0, 1]] },
  { top: [[105, 26.3], [110.8, 26.3], [110.8, 31], [107.3, 31], [107.3, 35], [101.6, 35], [101.6, 28.7], [105, 28.7]], core: [[102, 28.75], [108.2, 28.9], [108.2, 31.1], [107.3, 31.1], [107.3, 32.3], [102, 32.3]], col: [[106, 27.4], [109.7, 27.25], [109.7, 29.9], [102.6, 34], [106.3, 34]], seen: [[-1, 0], [0, -1]] },
].map(e => ({ ...e, top: ccw(e.top), core: ccw(e.core) }));
// The line of the beam: a smooth curve through the columns and the boxes, four pieces a bay (one bracket on each).
const smooth = (P, m) => { const L = []; for (let i = 0; i + 1 < P.length; i++) { const [a, b, c, d] = [P[Math.max(0, i - 1)], P[i], P[i + 1], P[Math.min(P.length - 1, i + 2)]], n = Math.max(1, Math.round(H(c[0] - b[0], c[1] - b[1]) / m)); for (let k = 0; k < n; k++) { const t = k / n, q = [0, 1].map(j => 0.5 * (2 * b[j] + (c[j] - a[j]) * t + (2 * a[j] - 5 * b[j] + 4 * c[j] - d[j]) * t * t + (3 * b[j] - a[j] - 3 * c[j] + d[j]) * t ** 3)); L.push(q); } } L.push(P.at(-1)); return L; };
const NODES = [at(BOX[0], -1.7, 0), at(BOX[0], 0, 0), ...ONE.slice(0, 4), at(BOX[1], 0, 0), ...ONE.slice(4, 8), at(BOX[2], 0, 0), ...ONE.slice(8), [78.75, 12.9]], LINE = m => shift(smooth(NODES, m), -0.07);
const RISE = [[ROW[0][0] - 1.6, 29.83], ...ROW, [ROW[4][0] + 1.7, 30.45]], JOIN = [[77.95, 26.6], ...LINK.slice().reverse(), [77.95, 17.8]], BODY = 0.76, TOP = 20.38;
const convex = P => P.map((p, i) => { const a = P[(i + P.length - 1) % P.length], b = P[(i + 1) % P.length]; return (p[0] - a[0]) * (b[1] - p[1]) - (p[1] - a[1]) * (b[0] - p[0]) < 0; });
const lift = (T, y) => { for (let i = 0; i < T.n; i++) T.P[i * 3 + 1] += y; return T; };
const chest = b => ccw([at(b, -2.4, -3.24), at(b, 2.4, -3.24), at(b, 2.4, 3.24), at(b, -2.4, 3.24)]);

export default side => (ctx, near) => {
  const out = [], piece = (name, o) => { const T = blank(); out.push([name, T, o]); return T; }, G = piece('colonnade'); if (near) fine(G, piece('women, brackets, frames', { feature: 0.15 }), piece('women from afar', { until: 5.35 }), piece('small ornament', { feature: 0.055 }), piece('columns', { feature: 0.09 }), piece('columns from afar', { until: 8.9 }), piece); else far(G);
  for (const [name, T, o] of out) { const g = ctx.geo(); PAL(g); stamp(g, side < 0 ? flip(T) : T); floodlit(g, side < 0 ? (x, y, z, a, b, c) => night(-x, y, z, -a, b, c) : night); ctx.put(name, g, o); } lights(ctx, side);
};
// Mirror image in x = 0.
function flip(T) { for (let i = 0; i < T.n; i++) { T.P[i * 3] *= -1; const N = T.N[i], x = -(N << 24 >> 24); T.N[i] = N & ~255 | x & 255; } for (let i = 0; i < T.m; i += 3) { const v = T.I[i + 1]; T.I[i + 1] = T.I[i + 2]; T.I[i + 2] = v; } return T; }

// ---- the beam ----
const PROFILE = [[0, 17.38], [0, 18.18], [0.06, 18.2], [0.06, 18.27], [0.19, 18.5], [0.2, 18.6], [0.03, 18.63], [0.03, 19.4], [0.1, 19.44], [0.1, 19.88], [0.78, 19.88], [0.78, 19.95], [0.81, 20.29], [0.87, 20.33], [0.87, TOP]];
function beam(G, D, O, path, bits) {
  G.use(shade(C.light, 0.97), K); mould(G, path, PROFILE, { soft: 24 }); row(D, bits.block, path, 19.46, 1.3, { out: 0.09 }); row(O, bits.palm, shift(path, 0.8), 19.94, 0.46); row(O, bits.egg, shift(path, 0.05), 18.24, 0.24); keys(O, path, 17.5, 0.6, 0.62, 0.04, C.light, { t: 0.07, ends: 0.1, side: false });
}
const rev = L => L.slice().reverse(), both2 = (L, w) => [shift(L, w), shift(rev(L), w)];
function beams(G, D, O) {
  const bits = { block: block(0.5, 0.41, 0.6, shade(C.light, 0.98), 0.05), palm: palmette(0.42, 0.34, 0.07, shade(C.light, 0.86)), egg: eggs(0.24, 0.3, 0.07, C.light) };
  for (const L of [LINE(1.28), RISE, JOIN]) { const S2 = both2(L, BODY); for (const s of S2) beam(G, D, O, s, bits); covers(G, L); }
  for (const [x, z, x0, x1] of STUB) { const P = ccw([[x0, z - BODY], [x1, z - BODY], [x1, z + BODY], [x0, z + BODY]]), i = P.findIndex((p, j) => p[0] === x0 && P[(j + 1) % 4][0] === x1), U = [0, 1, 2, 3].map(j => P[(i + j) % 4]); beam(G, D, O, U, bits); const Q = shift(U, 0.87); G.use(shade(C.flash, 0.86), K); G.cap2(Q, TOP); G.use(shade(C.light, 0.9), K); G.cap2(U, 17.38, false); }
  // small crests in the middle of every stretch
  const T = blank(); T.use(C.light, K); T.box(-0.6, TOP, -0.35, 0.6, TOP + 0.2, 0.35); T.lathe(0, 0, [[0.34, TOP + 0.2], [0.3, TOP + 0.34], [0, TOP + 0.38]], 8, { smooth: true }); for (const i of [1, 5, 9]) { const [a, b] = [ONE[i], ONE[i + 1]], l = H(b[0] - a[0], b[1] - a[1]); put(G, T, (a[0] + b[0]) / 2, 0, (a[1] + b[1]) / 2, (b[0] - a[0]) / l, (b[1] - a[1]) / l); }
}
function covers(G, L) { const [a, b] = both2(L, BODY + 0.87), [c, d] = both2(L, BODY), n = L.length; for (let i = 0; i + 1 < n; i++) { const j = n - 1 - i; G.use(shade(C.flash, 0.86), K); strip(G, a[i], a[i + 1], b[j - 1], b[j], TOP, true); G.use(shade(C.light, 0.9), K); strip(G, c[i], c[i + 1], d[j - 1], d[j], 17.38, false); } }
function strip(G, a, b, c, d, y, up) { const o = G.n, ny = up ? 1 : -1; for (const p of [a, b, c, d]) G.v(p[0], y, p[1], 0, ny, 0, p[0], p[1]); up ? (G.t(o, o + 1, o + 2), G.t(o, o + 2, o + 3)) : (G.t(o, o + 2, o + 1), G.t(o, o + 3, o + 2)); }

// ---- the boxes ----
const DEEP = 0.45, blunt = (P, X, c = 0.55) => P.flatMap((p, i) => { if (!X[i]) return [p]; const n = P.length; return [P[(i + n - 1) % n], P[(i + 1) % n]].map(q => { const l = H(q[0] - p[0], q[1] - p[1]); return [p[0] + (q[0] - p[0]) / l * c, p[1] + (q[1] - p[1]) / l * c]; }); }); // corners cut off where a woman stands
// Q: edge of the cornice. Base with a Greek key, field with two frames, cornice between the women.
function box(G, D, A, O, Q) {
  const base = shift(Q, -0.25, true), field = shift(Q, -0.46, true), n = Q.length, X = convex(Q), body = blunt(field, X); G.use(C.box, K); mould(G, base, [[0, 19.65], [0, 20.36], [-0.04, 20.4]], { closed: true }); mould(G, body, [[0.11, 20.39], [0.11, 20.68], [0, 20.78], [0, 24.33]], { closed: true }); G.use(shade(C.box, 0.92), K); G.cap2(shift(base, -0.04, true), 20.4); G.use(shade(C.box, 0.8), K); G.cap2(base, 19.65, false); G.use(shade(C.flash, 0.86), K); G.cap2(body, 24.33);
  const cut = (i, d) => { const a = field[i], b = field[(i + 1) % n], l = H(b[0] - a[0], b[1] - a[1]); return d >= 0 ? [a[0] + (b[0] - a[0]) * d / l, a[1] + (b[1] - a[1]) * d / l] : [b[0] + (b[0] - a[0]) * d / l, b[1] + (b[1] - a[1]) * d / l]; }, first = X.indexOf(true);
  for (let k = 0, path = null; k < n; k++) { const i = (first + k) % n, j = (i + 1) % n; path ??= [cut(i, 0.72)]; if (!X[j]) { path.push(field[j]); continue; } path.push(cut(i, -0.72)); G.use(shade(C.box, 0.96), K); mould(G, path, [[-0.05, 23.66], [0.08, 23.74], [0.12, 23.88], [0.3, 24.06], [0.42, 24.1], [0.42, 24.31], [0.38, 24.35], [-0.1, 24.36]], { caps: true }); row(O, LEAF(), shift(path, 0.22), 23.85, 0.27); path = null; }
  for (let i = 0; i < n; i++) { const j = (i + 1) % n; along(O, base[i], base[j], l => { O.use(shade(C.box, 0.52), { ...K, ao: 0.7 }); O.quad(0.1, 19.71, 0.012, l - 0.1, 19.71, 0.012, l - 0.1, 20.31, 0.012, 0.1, 20.31, 0.012); }); /* the ground lies in the shade of the keys; of one colour with them the band could not be seen */ keys(O, [base[i], base[j]], 19.73, 0.56, 0.6, 0.04, shade(C.box, 1.04), { t: 0.08, ends: 0.16, side: false }); along(D, field[i], field[j], l => frame(D, X[i] ? 0.6 : 0.3, l - (X[j] ? 0.6 : 0.3), O, field[i], field[j]));
    if (X[i]) { const a = field[(i + n - 1) % n], p = field[i], b = field[j], u = [p[0] - a[0], p[1] - a[1]], v = [p[0] - b[0], p[1] - b[1]], lu = H(...u), lv = H(...v), dx = u[0] / lu + v[0] / lv, dz = u[1] / lu + v[1] / lv, l = H(dx, dz), nx = dx / l, nz = dz / l, turn = Math.atan2(nx, nz), y = 20.4, o = { x: p[0] - nx * DEEP, y, z: p[1] - nz * DEEP, turn, col: C.box }; set(D, 'maiden', { ...o, flip: i & 1 }); A.at(o.x, y, o.z, turn); shade4(A); A.at(); } }
}
const memo = f => { let v; return () => v ??= f(); }, LEAF = memo(() => bead(0.2, 0.2, 0.05, shade(C.box, 0.92)));
function frame(T, x0, x1, O, a, b) {
  const y0 = 21, y1 = 23.5; if (x1 - x0 < 0.9) return; T.use(shade(C.box, 0.97), K); const R = (d, t, h) => ribbon(T, [[x0 + d, y0 + d], [x1 - d, y0 + d], [x1 - d, y1 - d], [x0 + d, y1 - d]], t, h, h, { closed: true }); R(0.02, 0.05, 0.07); R(0.24, 0.05, 0.07); T.use(shade(C.box, 0.88), K); R(0.57, 0.035, 0.04);
  along(O, a, b, () => { const L = LEAF(), P = [[x0 + 0.13, y0 + 0.13], [x1 - 0.13, y0 + 0.13], [x1 - 0.13, y1 - 0.13], [x0 + 0.13, y1 - 0.13]]; for (let i = 0; i < 4; i++) { const [p, q] = [P[i], P[(i + 1) % 4]], l = H(q[0] - p[0], q[1] - p[1]), n = Math.round(l / 0.23), tx = (q[0] - p[0]) / l, ty = (q[1] - p[1]) / l, k = blank(); k.use(shade(C.box, 0.94), V); for (let j = 0; j < n; j++) { const u = (j + 0.5) * l / n; pill(O, p[0] + tx * u, p[1] + ty * u, 0.075, 0.09); }
    // thin meander inside the leaves
    const e = 0.4, s = [[x0 + e, y0 + e], [x1 - e, y0 + e], [x1 - e, y1 - e], [x0 + e, y1 - e]], [c, d] = [s[i], s[(i + 1) % 4]], m = H(d[0] - c[0], d[1] - c[1]), z = Math.max(1, Math.round(m / 0.32)), st = m / z; O.use(shade(C.box, 0.72), K); for (let j = 0; j < z; j++) { const B = (u0, v0, u1, v1) => { const f = (u, v) => [c[0] + tx * (j * st + u * st) - ty * v, c[1] + ty * (j * st + u * st) + tx * v]; O.quad(...f(u0, v0), 0.012, ...f(u1, v0), 0.012, ...f(u1, v1), 0.012, ...f(u0, v1), 0.012); }; B(0.02, -0.09, 0.98, -0.06); B(0.02, -0.06, 0.12, 0.09); B(0.12, 0.06, 0.72, 0.09); B(0.62, -0.02, 0.72, 0.06); } } });
}
function pill(G, x, y, r, h) { G.use(shade(C.box, 0.95), V); const o = G.v(x, y, h, 0, 0, 1, x, y); for (let i = 0; i <= 4; i++) { const a = i / 4 * TAU + 0.785; G.v(x + cos(a) * r * 1.35, y + sin(a) * r * 1.35, 0.01, cos(a) * 0.8, sin(a) * 0.8, 0.55, x, y); if (i) G.t(o, o + i, o + i + 1); } }
// The weeping woman in thirty triangles.
function shade4(G) { const body = [[0.62, 0.02], [0.52, 1], [0.5, 2.3], [0.44, 3.1], [0.52, 3.55], [0.3, 3.95]]; G.use(shade(C.box, 0.86), V); for (let i = 0; i + 1 < body.length; i++) { const [a, y0] = body[i], [b, y1] = body[i + 1], z = i > 3 ? 0.36 : 0.68, q = i > 2 ? 0.36 : 0.68; G.quad(-a, y0, 0.02, 0, y0, q, 0, y1, z, -b, y1, 0.02); G.quad(0, y0, q, a, y0, 0.02, b, y1, 0.02, 0, y1, z); } G.quad(-0.5, 3.6, 0.1, 0.5, 3.6, 0.1, 0.92, 3.98, -0.2, -0.92, 3.98, -0.2); G.cbox(0, 4.32, -0.22, 0.48, 0.62, 0.56, ''); }

// ---- columns, walls behind them ----
const ONEC = { r0: 0.75, r1: 0.66, y1: 15.4, h: 1.98, reach: 1.52 }, FOUR = { r0: 0.92, r1: 0.84, y1: 17, h: 2.65, reach: 1.76 };
const headOf = o => lift(capital({ r: o.r1, h: o.h, reach: o.reach, col: C.light, lean: true, genius: o === FOUR ? geniusLean(o.r1, o.h) : null }), o.y1);
const shaft = (o, head) => { const T = blank(), p = o.r0 * 1.76; T.use(shade(C.base, 0.95), K); T.box(-p, 1.6, -p, p, 3.12, p); T.use(shade(C.light, 0.9), K); T.lathe(0, 0, baseline(o.r0, 3.12, 0.94).filter((_, i) => i % 12 !== 1 && i !== 6), 14, { smooth: true }); T.use(SHAFT, SH); fluted(T, 4.06, o.y1, o.r0, o.r1, { n: 20, mid: 0, end: 0.3 }); if (head) stamp(T, head); return T; };
const shaftFar = (o, n) => { const T = blank(), p = o.r0 * 1.7, F = { sty: S.pfaCast, rough: 0.9 }; T.use(shade(C.light, 0.86), F); T.box(-p, 1.6, -p, p, 3.3, p); const w = n > 7 ? 1.02 : 1.08; T.lathe(0, 0, [[o.r0 * 1.55, 3.3], [o.r0 * w, 4.1]], n > 7 ? n : 4); T.use(shade(SHAFT, 0.94), SH); T.lathe(0, 0, [[o.r0 * w, 4.1], [o.r1 * w, o.y1]], n, { smooth: true }); return T; };
const places = () => { const S1 = [], S4 = []; ONE.forEach((p, i) => { const q = ONE[i + 1] && i % 4 !== 3 ? ONE[i + 1] : ONE[i - 1], a = i % 4 !== 3 ? 1 : -1, l = H(q[0] - p[0], q[1] - p[1]); S1.push([p[0], p[1], a * (q[0] - p[0]) / l, a * (q[1] - p[1]) / l]); }); for (const p of ROW) S1.push([...p, 1, 0.02]); for (const p of LINK) S1.push([...p, 0, 1]); for (const p of STUB) S1.push([p[0], p[1], 1, 0]); for (const b of BOX) for (const u of [-1.37, 1.37]) for (const v of [-2.13, 2.13]) S4.push([...at(b, u, v), b.c, b.s]); for (const e of END) for (const p of e.col) S4.push([...p, 1, 0]); return [S1, S4]; };
// Low walls between the columns under every box.
const PLANTER = { first: 292 }, LOWS = () => [...BOX.map((b, i) => ccw([at(b, i ? -2.62 : -1.2, -1.32), at(b, 2.62, -1.32), at(b, 2.62, 1.32), at(b, i ? -2.62 : -1.2, 1.32)])), ccw([[76.95, 10.2], [79.1, 9.65], [79.9, 12.9], [77.6, 12.9]])];

// So many pixels to a metre, and a block of tall columns gets the capital with all its leaves, or the one of a quarter of the triangles: at 1440 lines within 25 and 56 m. The fifth block stands largest in the film's picture, at 53 to 56 pixels, and keeps its leaves up to 33 m. The next ones measure 42 to 43, 31 to 32 and 25 to 26 there; the limits lie more than a tenth away from all of them, so that no block changes in view
const CLOSE = i => i === 4 ? 47 : 62, NEARBY = 27.5;
function fine(G, D, A, O, N, F, piece) {
  beams(G, D, O); for (const b of BOX) box(G, D, A, O, chest(b)); for (const e of END) { box(G, D, A, O, e.top); core(G, D, e); }
  const [S1, S4] = places(), a = shaft(ONEC, headOf(ONEC)), b = shaft(FOUR), [rich, some] = [false, true].map(low => lift(tallCapital({ r: FOUR.r1, h: FOUR.h, reach: FOUR.reach, low }), FOUR.y1)), lean = headOf(FOUR), blocks = [...BOX.map(() => 4), ...END.map(e => e.col.length)], c = shaftFar(ONEC, 9), d = shaftFar(FOUR, 9); stamp(c, lift(plainCapital({ r: ONEC.r1, h: ONEC.h, reach: ONEC.reach, col: C.light }), ONEC.y1)); stamp(d, lift(plainCapital({ r: FOUR.r1, h: FOUR.h, reach: FOUR.reach, col: C.light }), FOUR.y1));
  for (const [x, z, tx, tz] of S1) { put(N, a, x, 0, z, tx, tz); put(F, c, x, 0, z, tx, tz); } for (const [x, z, tx, tz] of S4) { put(N, b, x, 0, z, tx, tz); put(F, d, x, 0, z, tx, tz); }
  let at4 = 0; blocks.forEach((n, i) => { const L = [[rich, '', { feature: 0.8 / CLOSE(i) }], [some, ', a quarter', { feature: 0.8 / NEARBY, until: CLOSE(i) }], [lean, ', plain', { feature: 0.09, until: NEARBY }]].map(([T, name, o]) => [piece(`capitals ${i + 1}${name}`, o), T]); for (const [x, z, tx, tz] of S4.slice(at4, at4 += n)) for (const [G, T] of L) put(G, T, x, 0, z, tx, tz); });
  for (const L of LOWS()) { G.use(C.base, { sty: S.pfaBase, rough: 0.92 }); mould(G, L, [[-0.12, 1.6], [-0.12, 3.2], [-0.2, 3.3], [-0.2, 5.98], [-0.08, 6.1], [0, 6.2], [0, 6.56], [-0.04, 6.6]], { closed: true }); G.use(shade(C.base, 0.8), K); G.cap2(shift(L, -0.04, true), 6.6); }
  drum(G, D, O, A, 27.9, -30.2, 2.8, PLANTER);
}
function core(G, D, e) {
  G.use(shade(C.wall, 0.98), W); mould(G, e.core, [[-0.02, 1.6], [-0.02, 3.3], [-0.1, 3.4], [-0.1, 18.6], [-0.02, 18.7], [0.05, 19.1], [0.05, 19.62]], { closed: true }); const n = e.core.length;
  for (let i = 0; i < n; i++) { const a = e.core[i], b = e.core[(i + 1) % n], l = H(b[0] - a[0], b[1] - a[1]), nx = -(b[1] - a[1]) / l, nz = (b[0] - a[0]) / l; if (l < 1.2 || !e.seen.some(([x, z]) => x * nx + z * nz > 0.9)) continue; const w = l < 2.9 ? l - 0.1 : 1.36, X = l < 2.9 ? [l / 2] : [w / 2 + 0.05, l - w / 2 - 0.05]; along(G, a, b, () => { for (const x of X) { const t = Math.max(3, Math.round((w - 0.2) / 0.22)); G.use(C.cast, { ...W, sty: S.pfaCast }); G.box(x - w / 2 - 0.08, 1.6, -0.1, x + w / 2 + 0.08, 3.3, 0.14); G.use(shade(C.light, 0.92), K); G.box(x - w / 2 - 0.05, 3.3, -0.1, x + w / 2 + 0.05, 3.72, 0.1); G.use(SHAFT, SH); flutedFace(G, x - w / 2, x + w / 2, 3.72, 17, 0.02, t, { deep: 0.05, edge: 0.1 }); for (const s of [-1, 1]) { const q = x + s * w / 2; s > 0 ? G.quad(q, 3.72, 0.02, q, 3.72, -0.1, q, 17, -0.1, q, 17, 0.02) : G.quad(q, 3.72, -0.1, q, 3.72, 0.02, q, 17, 0.02, q, 17, -0.1); } } });
    along(D, a, b, () => { const T = lift(flatCapital(w, 2.64, 0.42, { col: C.light }), 17); for (const x of X) put(D, T, x, 0, 0.02); }); }
}

// ---- from half a kilometre and more ----
function far(G) {
  const P = [[0, 17.38], [0, 18.3], [0.17, 18.55], [0.03, 18.65], [0.08, 19.6], [0.8, 19.9], [0.87, TOP]]; const line = L => { for (const s of both2(L, BODY)) { G.use(shade(C.light, 0.9), K); mould(G, s, P, { soft: 24 }); } covers(G, L); }; line(LINE(2.6)); line([RISE[0], RISE.at(-1)]); line([JOIN[0], JOIN.at(-1)]);
  for (const [, z, x0, x1] of STUB) { const Q = ccw([[x0, z - BODY], [x1, z - BODY], [x1, z + BODY], [x0, z + BODY]]); G.use(shade(C.light, 0.9), K); mould(G, Q, P, { closed: true }); G.cap2(Q, 17.38, false); G.use(shade(C.flash, 0.86), K); G.cap2(shift(Q, 0.87, true), TOP); }
  const boxes = [...BOX.map(chest), ...END.map(e => e.top)]; for (const Q of boxes) { const base = shift(Q, -0.25, true), X = convex(Q), n = Q.length, field = shift(Q, -0.46, true); G.use(shade(C.light, 0.93), K); mould(G, base, [[0, 19.65], [0, 20.4], [-0.21, 20.75], [-0.21, 23.75], [0.12, 24.33]], { closed: true }); G.use(shade(C.light, 0.75), K); G.cap2(base, 19.65, false); G.use(shade(C.flash, 0.86), K); G.cap2(shift(base, 0.12, true), 24.33); for (let i = 0; i < n; i++) if (X[i]) { const a = field[(i + n - 1) % n], p = field[i], b = field[(i + 1) % n], u = [p[0] - a[0], p[1] - a[1]], v = [p[0] - b[0], p[1] - b[1]], dx = u[0] / H(...u) + v[0] / H(...v), dz = u[1] / H(...u) + v[1] / H(...v), l = H(dx, dz); G.at(p[0] - dx / l * DEEP, 20.4, p[1] - dz / l * DEEP, Math.atan2(dx, dz)); ghost(G); G.at(); } }
  for (const e of END) { G.use(shade(C.wall, 0.94), W); mould(G, e.core, [[0, 1.6], [0, 19.65]], { closed: true }); }
  const cap = o => { const T = blank(), e = o.reach * 0.74; T.use(shade(C.light, 0.78), V); T.lathe(0, 0, [[o.r1, o.y1], [o.r1 * 1.55, o.y1 + o.h * 0.85]], 5, { smooth: true }); T.use(shade(C.light, 0.86), V); T.box(-e, o.y1 + o.h * 0.72, -e, e, o.y1 + o.h, e, 't'); return T; }, [S1, S4] = places(), a = shaftFar(ONEC, 6), b = shaftFar(FOUR, 6); stamp(a, cap(ONEC)); stamp(b, cap(FOUR)); for (const [x, z, tx, tz] of S1) put(G, a, x, 0, z, tx, tz); for (const [x, z, tx, tz] of S4) put(G, b, x, 0, z, tx, tz);
  for (const L of LOWS()) { G.use(shade(C.base, 0.95), { sty: S.pfaBase, rough: 0.92 }); mould(G, L, [[-0.15, 1.6], [-0.15, 6], [0, 6.2], [0, 6.6]], { closed: true }); G.use(shade(C.base, 0.8), K); G.cap2(L, 6.6); } drumFar(G, 27.9, -30.2, 2.8, PLANTER);
}
function ghost(G) { G.use(shade(C.light, 0.84), V); const body = [[0.6, 0.02], [0.5, 2.3], [0.52, 3.55]]; for (let i = 0; i < 2; i++) { const [a, y0] = body[i], [b, y1] = body[i + 1], q = i ? 0.68 : 0.68, z = i ? 0.42 : 0.68; G.quad(-a, y0, 0.02, 0, y0, q, 0, y1, z, -b, y1, 0.02); G.quad(0, y0, q, a, y0, 0.02, b, y1, 0.02, 0, y1, z); } G.quad(-0.52, 3.55, 0.02, 0.52, 3.55, 0.02, 0.85, 4.02, -0.2, -0.85, 4.02, -0.2); G.tri(-0.3, 3.95, 0.05, 0.3, 3.95, 0.05, 0, 4.66, -0.2); G.tri(0.3, 3.95, 0.05, 0.1, 3.95, -0.5, 0, 4.66, -0.2); G.tri(-0.1, 3.95, -0.5, -0.3, 3.95, 0.05, 0, 4.66, -0.2); }

// After dark the stone glows as under its floodlights (palace-night.js); these lamps give the ground, the plants and whoever walks there their share.
function lights(ctx, side) { for (const [x, z] of [[40, -21], [56, -11.5], [68.5, 2.5], [77, 22.5], [92, 25], [106, 22.5]]) ctx.glow(PAL.w(side * x, 4.2, z), { cd: 110, tone: 1, reach: 15 }); }
