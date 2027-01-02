import { mould, shift, line, pierce, draw, pane, skyline, arc, ribbon, dentils } from '../../src/world/assets/landmarks/kit.js';
import { hoop, disc } from '../../src/world/assets/landmarks/parts.js';
import { ashlar, holed, net, squares, garland, baluster, tint } from './kit.js';
import { STY, C, Y, WALL, ORDER, FRONT, ARCHITRAVE, FRIEZE, STRING, STRINGTOP, PAVILION, CORNICE, CORNICETOP, PARAPET, SIDE, BASE, FARWALL, FARFRONT, FARCORNICE, FARTOP, FARSIDE, FARSTRING } from './legion-stone.js';

// Outer walls, cornices, parapets, windows and roofs. All functions draw the right half (x > 0) at rest; the left one is its mirror image.
const len = (a, b) => Math.hypot(b[0] - a[0], b[1] - a[1]);
export const stone = (G, near, a, b, y0, y1, foot = 116.815, holes = [], seed = 1, col = C.stone) => { G.use(col, { sty: STY.lhStone, seed }); near ? ashlar(G, a, b, y0, y1, holes, { foot }) : G.wall(a[0], a[1], b[0], b[1], y0, y1, 0, y0 - foot, len(a, b), y1 - foot); };

// ---- walls and cornices ----
export function walls(G, D, near) {
  const W = near ? WALL : FARWALL, top = 126.58; if (!near) return farWalls(G, W, top);
  stone(G, near, W[0], W[1], 122.9, top, 123, [], 3); stone(G, near, W[1], W[2], 122.9, top, 123, [], 4); // over the loggias
  for (const i of [2, 3, 4, 5, 7, 8, 9, 10]) stone(G, near, W[i], W[i + 1], 116.39, top, 116.815, [], 5 + i);
  stone(G, near, W[6], W[7], 123, top, 123, [[1.14, 8.12, 124.09, 125.94]], 6); stone(G, near, W[11], W[12], 116.39, top, 116.815, [], 7);
  stone(G, near, W[12], W[13], 116.39, top, 116.815, [], 8); stone(G, near, W[13], W[14], 116.39, top, 116.815, [], 9);
  // base: a plain course, a moulding and the smooth stones of the basement that comes out of the falling lawn
  const B = W.slice(2); G.use(C.plinth, { sty: STY.lhStone, seed: 21 }); mould(G, B, [[0.02, 116.395], [0.02, 116.815], [0, 116.82]]); G.use(C.plinth, { sty: STY.lhStain, seed: 22 }); mould(G, B, BASE);
  const F = shift(B, 0.277); G.use(0xa5a093, { sty: STY.lhStone, seed: 23 }); line(G, F.slice(0, 9), Y.foot, 116.12); basement(G, near);
  G.use(0xa5a093, { sty: STY.lhStone, seed: 24 }); line(G, F.slice(10), Y.foot, 116.12);
  // main cornice, blocking course above it, plain frieze and architrave of the long sides
  G.use(C.carved, { sty: STY.lhCarved, seed: 31 }); mould(G, W, CORNICE); G.use(C.stain, { sty: STY.lhStain, seed: 32 }); mould(G, W, CORNICETOP); G.use(0x98948a, { sty: STY.lhStain, seed: 33 }); mould(G, W, PARAPET);
  G.use(C.top, { sty: STY.lhStain, seed: 34 }); mould(G, W, [[0.07, 128.02], [-0.29, 128.02]]); G.use(C.shade, { sty: STY.lhStain, seed: 35 }); mould(G, W, [[-0.29, 128.02], [-0.29, 127.1]]);
  G.use(C.carved, { sty: STY.lhCarved, seed: 36 }); mould(G, W.slice(9), SIDE);
}
// The same from afar: one plane a wall, cornices of three steps, the basement's bays as flat fields.
function farWalls(G, W, top) {
  for (let i = 0; i < 8; i++) stone(G, false, W[i], W[i + 1], i < 2 ? 122.9 : 116.39, top, 116.815, [], 3 + i); const B = W.slice(2); G.use(C.plinth, { sty: STY.lhStone, seed: 23 }); mould(G, B, [[0.277, Y.foot], [0.277, 116.12], [0.3, 116.25], [0, 116.4]]);
  G.use(0xa9a493, { sty: STY.lhCarved }); for (let i = 0; i < 10; i++) { const a = PIERS[i] - 1.45, b = PIERS[i + 1] + 1.45; G.quad(29.63, 112.45, a, 29.63, 112.45, b, 29.63, 115.05, b, 29.63, 115.05, a); }
  G.use(C.carved, { sty: STY.lhCarved, seed: 31 }); mould(G, W, FARCORNICE); mould(G, W.slice(7), FARSIDE); G.use(C.stain, { sty: STY.lhStain, seed: 32 }); mould(G, W, FARTOP); G.use(0x98948a, { sty: STY.lhStain, seed: 33 }); mould(G, W, PARAPET); G.use(C.top, { sty: STY.lhStain, seed: 34 }); mould(G, W, [[0.07, 128.02], [-0.29, 128.02], [-0.29, 127.1]]);
}
// Ten bays of the basement along each long side: piers of channelled blocks, between them set back a row of upright panels under a transom.
const PIERS = [49.7, 41.3, 33, 24.7, 16.5, 8.3, 0, -7.6, -15.9, -24.2, -32.9];
function basement(G, near) {
  const x = 29.61, z = v => 50.997 - v, H = PIERS.slice(0, -1).map((p, i) => [p - 1.45, PIERS[i + 1] + 1.45]).map(([a, b]) => [z(a), z(b), 112.45, 115.05]); G.use(0xa39e90, { sty: STY.lhBlock, seed: 25 }); holed(G, [x, 50.997], [x, -34.537], Y.foot, 116.12, H);
  for (const [a, b, y0, y1] of H) { const za = 50.997 - a, zb = 50.997 - b, i = 29.17; G.use(0x98937f, { sty: STY.lhCarved }); G.quad(x, y0, za, i, y0, za, i, y1, za, x, y1, za); G.quad(i, y0, zb, x, y0, zb, x, y1, zb, i, y1, zb); G.quad(x, y0, za, x, y0, zb, i, y0, zb, i, y0, za); G.quad(i, y1, za, i, y1, zb, x, y1, zb, x, y1, za);
    const door = a > 50 && a < 57; if (door && near) { G.use(0x4b4a44, { sty: STY.paint }); G.wall(i, za, i, zb, y0, y1); G.use(C.cream, { sty: STY.paint }); for (const t of [0, 0.31, 0.655, 0.965]) { const c = za + (zb - za) * t; G.box(i, y0, c - 0.19, i + 0.1, y1, c, 'bl'); } G.box(i, y1 - 0.62, zb, i + 0.09, y1 - 0.5, za, 'l'); } else { G.use(C.cream, { sty: STY.lhWin, seed: 9 }); G.wall(i, za, i, zb, y0, y1 - 0.62, 0, 0, 4, 1); G.wall(i, za, i, zb, y1 - 0.62, y1, 0, 0, 4, 1); } }
}
// The cubes, what lies behind them and the underside of the cornice: in truth they have the light of the sunny wall below it, which nothing in this city works out so finely, so they are made of a lighter stone.
export const INNER = 0xd2c9b6;
// ---- entablature of the colonnades, once round the court, the gateway's pier and the pavilion ----
export function entablature(G, near) {
  if (!near) { G.use(C.carved, { sty: STY.lhCarved, seed: 41 }); mould(G, ORDER, [[0, Y.soffit], [0.05, 122.2]]); mould(G, FARFRONT.slice(2), [[0, 121.9], [0.05, 122.2]]); mould(G, [...ORDER, ...FARFRONT.slice(1)], FARSTRING); return; }
  const P = [...ORDER, ...FRONT.slice(1)]; G.use(C.carved, { sty: STY.lhCarved, seed: 41 }); mould(G, ORDER, ARCHITRAVE); mould(G, FRONT.slice(2), PAVILION);
  G.use(C.stone, { sty: STY.lhStone, seed: 42 }); mould(G, P, FRIEZE.map(([a, b]) => [a, b])); G.use(C.carved, { sty: STY.lhCarved, seed: 43 }); mould(G, P, STRING.slice(0, 4)); mould(G, P, STRING.slice(5)); G.use(INNER, { sty: STY.lhCarved, seed: 43 }); mould(G, P, STRING.slice(3, 6)); G.use(0x9a9587, { sty: STY.lhStain, seed: 44 }); mould(G, P, STRINGTOP);
  { const [x, z] = P.at(-1), [q, w] = P.at(-2); G.use(C.carved, { sty: STY.lhCarved, seed: 45 }); G.quad(x + 0.47, 122.72, w - 0.32, x + 0.47, 122.72, z - 0.02, x + 0.47, 122.845, z - 0.02, x + 0.47, 122.845, w - 0.32); } // the string cornice dies against the corner strip
  G.use(INNER, { sty: STY.lhCarved, seed: 46 }); dentils(G, shift(P, 0.11), 122.603, 0.115, 0.115, 0.115, 0.225);
}

// ---- the four windows of the rear on either side of the rotunda ----
export const REARWIN = [8.5, 11.6, 14.75, 17.8]; export const SHELLS = 125.68 - 3.5 * 0.2773; // height of the middle of every shell on the rear front
export function rear(G, D, near) {
  const z = 34.34; G.at(0, 0, 0, Math.PI); const holes = REARWIN.map(x => ({ x: -x, w: 1.31, sill: 119.35, spring: 122.43, depth: 0.26, back: pane(STY.lhWin, C.cream) }));
  G.use(C.stone, { sty: near ? STY.lhChannel : STY.lhStone, seed: 10 }); if (near) { const n0 = G.n, p = 0.2773, a = 125.68 - 7 * p, b = 125.68, e = 0.85; pierce(G, -19.6, -6.92, 116.39, a, z, holes); G.use(C.stone, { sty: STY.lhChannel, seed: 10 }); [-19.6, ...REARWIN.slice().reverse().flatMap(x => [-x - e, -x + e]), -6.92].forEach((x, i, X) => { if (i % 2 === 0) G.quad(x, a, z, X[i + 1], a, z, X[i + 1], b, z, x, b, z, x, a, X[i + 1], b); }); G.quad(-19.6, b, z, -6.92, b, z, -6.92, 126.58, z, -19.6, 126.58, z, -19.6, b, -6.92, 126.58); for (let i = n0; i < G.n; i++) if (G.S[i] === G.S[n0]) G.U[i * 2 + 1] = (G.U[i * 2 + 1] - b) * 0.305 / p; D.at(0, 0, 0, Math.PI); REARWIN.forEach((x, i) => roundel(G, D, -x, SHELLS, z, { deep: 0.27, seed: 67 + i * 3 })); D.at(); } else { G.quad(-19.6, 116.39, z, -6.92, 116.39, z, -6.92, 126.58, z, -19.6, 126.58, z, 0, -0.42, 12.68, 9.77); G.use(C.cream, { sty: STY.lhWin }); for (const x of REARWIN) G.quad(-x - 0.655, 119.35, z + 0.01, -x + 0.655, 119.35, z + 0.01, -x + 0.655, 122.43, z + 0.01, -x - 0.655, 122.43, z + 0.01); }
  for (const x of REARWIN) { const c = -x; if (near) rearWindow(D, c, z); else { G.use(C.carved, { sty: STY.lhCarved }); G.box(c - 1.3, 122.92, z, c + 1.3, 123.12, z + 0.34, 'k'); G.tri(c - 1.3, 123.12, z + 0.3, c + 1.3, 123.12, z + 0.3, c, 123.73, z + 0.3); G.quad(c, 123.73, z + 0.3, c + 1.3, 123.12, z + 0.3, c + 1.3, 123.12, z, c, 123.73, z); G.quad(c - 1.3, 123.12, z + 0.3, c, 123.73, z + 0.3, c, 123.73, z, c - 1.3, 123.12, z); G.use(C.shade, { sty: STY.lhCarved }); disc(G, c, SHELLS, z + 0.01, 0.55, 8); G.use(C.carved, { sty: STY.lhCarved }); G.box(c - 0.95, 118.6, z, c + 0.95, 119.33, z + 0.12, 'k'); } }
  G.at();
}
// One of them: moulded frame, consoles, cornice and pediment with block dentils, sill on seven balusters. Heights from the photograph, scaled with pediment and sill in the scan.
const BLOCK = 0.09;
function rearWindow(D, c, z) {
  D.at(0, 0, 0, Math.PI); D.use(C.carved, { sty: STY.lhCarved, seed: 60 }); const h = 122.43, w = 0.655, y0 = 119.35, t = [[0.245, 0], [0.245, 0.085], [0.19, 0.1], [0.17, 0.06], [0.02, 0.05], [0, 0.02]]; // frame: [away from the opening, out]
  for (let i = 0; i + 1 < t.length; i++) { const [a, p] = t[i], [b, q] = t[i + 1], X0 = w + a, X1 = w + b, A = h + a, B = h + b; D.quad(c - X0, y0, z + p, c - X1, y0, z + q, c - X1, B, z + q, c - X0, A, z + p); D.quad(c + X1, y0, z + q, c + X0, y0, z + p, c + X0, A, z + p, c + X1, B, z + q); D.quad(c - X1, B, z + q, c + X1, B, z + q, c + X0, A, z + p, c - X0, A, z + p); }
  // casement: two leaves, two lights over a transom, before the pane drawn in the wall
  { D.use(C.cream, { sty: STY.paint, rough: 0.6, seed: 62 }); const d = z - 0.255, f = z - 0.2; for (const [a, b] of [[-w, -w + 0.085], [-0.055, 0.055], [w - 0.085, w]]) D.box(c + a, y0, d, c + b, h, f, 'kbt'); for (const [a, b] of [[y0, y0 + 0.09], [121.56, 121.7], [h - 0.09, h]]) D.box(c - w, a, d, c + w, b, f + 0.006, 'klr'); }
  // consoles beside the frame: scroll, tapering body, drop of leaves
  D.use(C.carved, { sty: STY.lhCarved, seed: 63 }); for (const s of [-1, 1]) { const x = c + s * 1.03, S = [[0.15, 122.93], [0.17, 122.88], [0.165, 122.8], [0.11, 122.74], [0.085, 122.6], [0.07, 122.4], [0.06, 122.36]]; for (let i = 0; i + 1 < S.length; i++) { const [a, p] = S[i], [b, q] = S[i + 1], u = 0.085 - i * 0.003, v = 0.085 - (i + 1) * 0.003; D.quad(x - v, q, z + b, x + v, q, z + b, x + u, p, z + a, x - u, p, z + a); D.quad(x + v, q, z + b, x + v, q, z, x + u, p, z, x + u, p, z + a); D.quad(x - v, q, z, x - v, q, z + b, x - u, p, z + a, x - u, p, z); } D.lathe(x, z + 0.03, [[0, 122.16], [0.045, 122.2], [0.062, 122.28], [0.05, 122.34], [0.066, 122.36], [0.03, 122.38]], 7, { smooth: true }); }
  // cornice and gable
  const L = [[c - 1.13, z], [c - 1.13, z + 0.09], [c + 1.13, z + 0.09], [c + 1.13, z]]; mould(D, L, [[0, 122.86], [0.025, 122.87], [0.04, 122.91], [0.17, 123.0], [0.17, 123.06], [0.2, 123.09], [0.2, 123.12], [-0.05, 123.13]]); dentils(D, [[c - 1.17, z + 0.12], [c + 1.17, z + 0.12]], 122.905, BLOCK, 0.09, 0.09, 0.1);
  const g0 = 123.12, g1 = 123.66, H = 1.33; D.use(0xaeaa9d, { sty: STY.lhCarved, seed: 64 }); D.tri(c - 1.1, g0, z + 0.05, c + 1.1, g0, z + 0.05, c, g1 - 0.05, z + 0.05); D.use(C.carved, { sty: STY.lhCarved, seed: 65 });
  for (const s of [-1, 1]) { const face = (h0, d0, h1, d1) => { const A = [c + s * H, g0 + h0, z + d0], B = [c, g1 + h0, z + d0], E = [c, g1 + h1, z + d1], F = [c + s * H, g0 + h1, z + d1]; s < 0 ? D.quad(...A, ...B, ...E, ...F) : D.quad(...B, ...A, ...F, ...E); }; face(-0.02, 0.05, -0.02, 0.27); face(-0.02, 0.27, 0.05, 0.27); face(0.05, 0.27, 0.07, 0.31); face(0.07, 0.31, 0.1, 0.32); D.use(C.stain, { sty: STY.lhStain }); face(0.1, 0.32, 0.11, 0); D.use(C.carved, { sty: STY.lhCarved, seed: 65 });
    for (let k = 0; k < 5; k++) { const x = c + s * (0.2 + k * 0.205), y = g1 - 0.02 - (g1 - g0) * (0.2 + k * 0.205) / H - 0.095; D.box(x - BLOCK / 2, y, z + 0.05, x + BLOCK / 2, y + 0.11, z + 0.19, 'kt'); } }
  // sill on balusters between dies
  D.use(C.carved, { sty: STY.lhCarved, seed: 66 }); mould(D, [[c - 1.05, z], [c - 1.05, z + 0.13], [c + 1.05, z + 0.13], [c + 1.05, z]], [[0, 119.17], [0.03, 119.19], [0.03, 119.23], [0.07, 119.26], [0.07, 119.3], [-0.13, 119.34]]); D.box(c - 1.1, 118.45, z, c + 1.1, 118.62, z + 0.15, 'k'); for (const s of [-1, 1]) D.box(c + s * 0.85 - 0.19, 118.62, z, c + s * 0.85 + 0.19, 119.18, z + 0.12, 'kbt'); D.use(C.shade, { sty: STY.lhCarved }); D.quad(c - 0.67, 118.62, z + 0.012, c + 0.67, 118.62, z + 0.012, c + 0.67, 119.18, z + 0.012, c - 0.67, 119.18, z + 0.012); D.use(C.carved, { sty: STY.lhCarved }); for (let i = -3; i <= 3; i++) { const p = D.place(c + i * 0.181, 118.62, z + 0.075); D.at(p[0], p[1], p[2], Math.PI); baluster(D, 0.56, 0.058, 6); D.at(0, 0, 0, Math.PI); }
  D.at();
}

// A shell of 0.573 m radius in a channelled wall, the same everywhere on the house: the joints of the sixteen stones round it point to its middle; they bend into the channels of the courses or run up against the architrave.
// Fills the field |x - cx| <= l and r, |y - cy| <= 3.5 p of the plane z, p: height of a course. G: what is seen from afar, D: the rest. Its hollow is dressed with sixteen joints too.
const RIM = 0.573, BEND = [[0.206, 3.5], [0.425, 2.5], [0.556, 1.5]], RAYS = [11.9, 32, 53.7, 76].map(a => a * Math.PI / 180), SIXTEEN = [...RAYS, ...RAYS.slice().reverse().map(a => Math.PI - a), ...RAYS.map(a => Math.PI + a), ...RAYS.slice().reverse().map(a => 2 * Math.PI - a)];
export function roundel(G, D, cx, cy, z, { p = 0.2773, l = 0.85, r = 0.85, deep = 0.3, seed = 1 } = {}) {
  const rim = a => [RIM * Math.sin(a), RIM * Math.cos(a)], V = k => k * 0.305 + 0.1525; // k: courses above the middle; channels lie at whole multiples of 0.305
  G.use(0x8f8979, { sty: STY.lhCarved, seed }); { const L = [[1.07, 0.003], [1.03, 0.45 * deep], [0.84, 0.82 * deep], [0.01, deep + 0.05]]; for (let j = 0; j < 3; j++) for (let i = 0; i < 12; i++) { const f = (e, [q, d]) => [cx + RIM * q * Math.cos(e * Math.PI / 6), cy + RIM * q * Math.sin(e * Math.PI / 6), z - d]; G.quad(...f(i, L[j]), ...f(i + 1, L[j]), ...f(i + 1, L[j + 1]), ...f(i, L[j + 1])); } } // lies behind the hollow that is drawn from nearby
  G.use(C.stone, { sty: STY.lhChannel, seed }); const S = G.C; let n = 0; // a stone: inner point, corners in turn, each [x, y, v]
  const stoneOf = (c, O, turn) => { G.C = tint(S, 1 + ((n = (n * 7 + 3) % 11) / 11 - 0.5) * 0.03); const o = G.v(cx + c[0], cy + c[1], z, 0, 0, 1, 0, c[2]); for (const q of O) G.v(cx + q[0], cy + q[1], z, 0, 0, 1, 0, q[2]); for (let i = 0; i < O.length; i++) { const a = o + 1 + i, b = o + 1 + (i + 1) % O.length; turn ? G.t(o, b, a) : G.t(o, a, b); } };
  for (const t of [1, -1]) {
    const X = t > 0 ? r : l; { const e = 0.5 * p, x = RIM * Math.sin(RAYS[3]); stoneOf([(RIM + X) / 2 * t, 0, V(0)], [[x * t, -e, 0], [X * t, -e, 0], [X * t, e, 0.305], [x * t, e, 0.305], [RIM * t, 0, V(0)]], t < 0); }
    { const m = V(3 * t), a = RAYS[0]; stoneOf([0, 0.77 * t, m], [[-rim(a)[0], rim(a)[1] * t, m], [0, RIM * t, m], [rim(a)[0], rim(a)[1] * t, m], [BEND[0][0], 3.5 * p * t, V(3.5 * t)], [-BEND[0][0], 3.5 * p * t, V(3.5 * t)]], t < 0); }
    for (const u of [1, -1]) for (let k = 1; k < 4; k++) { const a1 = RAYS[4 - k], a0 = RAYS[3 - k], [x1, y1] = rim(a1), [x0, y0] = rim(a0), [xm, ym] = rim((a0 + a1) / 2), m = V(k * u), lo = V((k - 0.5) * u), hi = V((k + 0.5) * u), E = X, low = k > 1 ? BEND[4 - k] : null, up = BEND[3 - k], f = (x, y, v) => [x * t, y * u, v]; const c = [[0.62, 1], [0.54, 2], [0.4, 3]][k - 1]; stoneOf([c[0] * t, c[1] * p * u, m], [f(x1, y1, low ? m : lo), ...(low ? [f(low[0], low[1] * p, lo)] : []), f(E, (k - 0.5) * p, lo), f(E, (k + 0.5) * p, hi), f(up[0], up[1] * p, hi), f(x0, y0, m), f(xm, ym, m)], t * u < 0); }
  }
  G.C = S; D.use(0x89836f, { sty: STY.lhCarved, ao: 0.8 }); for (const t of [1, -1]) for (const u of [1, -1]) BEND.forEach(([x, y], k) => { const [a, b] = rim(RAYS[k]); ribbon(D, [[cx + a * t, cy + b * u], [cx + x * t, cy + y * p * u]], 0.011, z + 0.004); });
  // the hollow: a net with a column at every joint and one between them, on it the joints as narrow dark strips
  const at = (a, k, h = 0) => { const q = Math.cos(k), d = Math.sin(k) * deep - h; return [cx + RIM * q * Math.sin(a), cy + RIM * q * Math.cos(a), z - 0.004 - d]; }, half = Math.PI / 2, A = [...SIXTEEN, SIXTEEN[0] + 2 * Math.PI].flatMap((a, i, L) => i < 16 ? [a, (a + L[i + 1]) / 2] : [a]), K = [0, 0.42, 0.84, 1.24, half]; D.use(0xb7b1a1, { sty: STY.lhCarved, seed: seed + 1 }); net(D, 32, 4, (i, j) => at(A[32 - i], K[j]), { tone: (i, j) => 1 - 0.045 * j });
  const W = D.C; D.C = tint(W, 0.62); for (const a of SIXTEEN) for (let j = 0; j < 3; j++) { const k = K[j], q = K[j + 1], e = v => 0.0045 / (RIM * Math.max(0.2, Math.cos(v))); D.quad(...at(a + e(k), k, 0.005), ...at(a - e(k), k, 0.005), ...at(a - e(q), q, 0.005), ...at(a + e(q), q, 0.005)); } D.C = W;
}

// ---- roofs: slopes of painted glass round flat tops of felt, as the scan and the picture from the air show them ----
const hipped = (G, [x0, x1, z0, z1], y0, [X0, X1, Z0, Z1], y1, cell = 0.86) => {
  const q = (ax, az, bx, bz, cx, cz, dx, dz) => { const L = Math.hypot(bx - ax, bz - az), l = Math.hypot(cx - dx, cz - dz), n = Math.round(L / cell), o = (L - l) / 2 / L * n; G.quad8(ax, y0, az, bx, y0, bz, cx, y1, cz, dx, y1, dz, 0, 0, n, 0, n - o, 1, o, 1); };
  G.use(0xb0b0a8, { sty: STY.lhSky, seed: 71, rough: 0.5 }); q(x0, z1, x1, z1, X1, Z1, X0, Z1); q(x1, z1, x1, z0, X1, Z0, X1, Z1); q(x1, z0, x0, z0, X0, Z0, X1, Z0); q(x0, z0, x0, z1, X0, Z1, X0, Z0); G.use(0x6a6860, { sty: STY.roof, seed: 72 }); G.quad(X0, y1, Z1, X1, y1, Z1, X1, y1, Z0, X0, y1, Z0, X0, Z0, X1, Z1);
};
export function roofs(G, near) {
  G.use(C.felt, { sty: STY.roof, seed: 70 }); const deck = (x0, x1, z0, z1, y) => G.quad(x0, y, z1, x1, y, z1, x1, y, z0, x0, y, z0, x0, z0, x1, z1); deck(18.05, 29.1, -34.1, 51.5, 127.22); deck(5.9, 18.05, -12.4, 3.2, 127.22); deck(18.3, 28.3, 51.4, 51.6, 127.22);
  hipped(G, [18.5, 28.7, -1.4, 51.3], 127.55, [21.35, 25.85, 1.75, 48.45], 128.76); hipped(G, [5.97, 28.9, -11.75, -1.7], 127.48, [9.2, 25.9, -8.75, -4.75], 128.76); hipped(G, [18.15, 28.7, -33.5, -12.2], 127.5, [21.1, 26, -30.7, -15.2], 128.75);
  for (const [z0, z1] of [[9.15, 13.55], [18.05, 22.45], [27.05, 31.55], [35.95, 40.3]]) { const x0 = 21.55, x1 = 25.68, m = 23.6; G.use(C.sheet, { sty: STY.smooth, seed: 73, rough: 0.6 }); G.box(x0, 128.7, z0, x1, 129.06, z1, 'tb'); G.tri(x0, 129.06, z1, x1, 129.06, z1, m, 129.4, z1); G.tri(x1, 129.06, z0, x0, 129.06, z0, m, 129.4, z0); G.use(0xb9b8ae, { sty: STY.lhSky, seed: 74, rough: 0.4 }); G.quad(x1, 129.06, z1, x1, 129.06, z0, m, 129.4, z0, m, 129.4, z1, 0, 0, 5, 1); G.quad(x0, 129.06, z0, x0, 129.06, z1, m, 129.4, z1, m, 129.4, z0, 0, 0, 5, 1); }
  // behind the court
  G.use(0x5d5b55, { sty: STY.roof, seed: 75 }); draw(G, 5.95, 17.95, [[3.15, 127.55], [1, 128.22], [-0.4, 127.89], [-1.15, 127.9]]); G.quad(17.95, 127.2, 3.15, 17.95, 127.2, -1.15, 17.95, 128.05, -0.4, 17.95, 128.22, 1);
  G.use(C.stain, { sty: STY.lhStain, seed: 76 }); for (const [a, b] of [[-1.7, -1.15], [-12.6, -12.1]]) skyline(G, [[5.95, 128.96], [10.3, 128.96], [12.5, 128.1], [18.1, 128.05]], 125.4, a, b);
  // middle hall: ridge 131.70, front hip, a raised light on the ridge, three round-headed windows a side over the light courts
  G.use(0xb4b4ab, { sty: STY.lhSky, seed: 77, rough: 0.5 }); { const n = 42, e = 5.95, zf = 6.3, zb = -31, zr = 0.85; G.quad8(e, 128.7, zf, e, 128.7, zb, 0, 131.7, zb, 0, 131.7, zr, 0, 0, n, 0, n, 2, 6.3, 2); G.quad8(0, 128.75, zf, e, 128.75, zf, 0, 131.7, zr, 0, 131.7, zr, 0, 0, 7, 0, 0, 2, 0, 2); G.quad(2.4, 130.55, -4.2, 2.4, 130.55, -9.2, 0, 131.97, -9.2, 0, 131.97, -4.2, 0, 0, 6, 1); G.use(C.sheet, { sty: STY.smooth }); G.quad(0, 130.4, -4.2, 2.4, 130.4, -4.2, 2.4, 130.55, -4.2, 0, 131.97, -4.2); G.quad(2.4, 130.4, -9.2, 0, 130.4, -9.2, 0, 131.97, -9.2, 2.4, 130.55, -9.2); G.quad(2.4, 130.4, -4.2, 2.4, 130.4, -9.2, 2.4, 130.55, -9.2, 2.4, 130.55, -4.2); }
  { const H = [[-17.7], [-22.85], [-27.9]].map(([v]) => ({ x: v, w: 3.7, sill: 125.2, spring: 126.3, rise: 1.85, point: 0, seg: 10, depth: 0.2, back: pane(STY.lhWin, C.cream, { nx: 3, ny: 1 }) })); G.at(0, 0, 0, Math.PI / 2); const W = H.map(h => ({ ...h, x: -h.x })); G.use(0xada89b, { sty: STY.lhStain, seed: 78 }); if (near) pierce(G, -6.3, 31, 124.2, 128.72, 5.95, W); else G.quad(-6.3, 124.2, 5.95, 31, 124.2, 5.95, 31, 128.72, 5.95, -6.3, 128.72, 5.95); G.at(); }
  // light courts with a glass pyramid, the lean-to behind them
  G.use(0xa39f93, { sty: STY.lhStain, seed: 79 }); G.wall(17.7, -34, 17.7, -12.5, 124, 127.6); G.wall(18.1, -12.55, 5.9, -12.55, 124, 128); G.use(C.felt, { sty: STY.roof, seed: 80 }); deck(5.95, 17.7, -24.8, -12.55, 124.45); draw(G, 6.55, 17.7, [[-24.6, 124.86], [-33.9, 127.27]]); G.use(0xa39f93, { sty: STY.lhStain }); G.quad(6.55, 124.2, -33.9, 6.55, 124.2, -24.6, 6.55, 124.86, -24.6, 6.55, 127.27, -33.9); G.wall(6.55, -24.6, 17.7, -24.6, 124.2, 124.86); G.use(C.felt, { sty: STY.roof }); deck(5.95, 6.55, -31, -24.8, 124.6);
  { const c = 11.6, z = -18.35, h = 5.35; G.use(0xaeb1ab, { sty: STY.lhSky, seed: 81, rough: 0.4 }); const K = [[c - h, z + h], [c + h, z + h], [c + h, z - h], [c - h, z - h]]; for (let i = 0; i < 4; i++) { const a = K[i], b = K[(i + 1) % 4]; G.quad8(a[0], 125.72, a[1], b[0], 125.72, b[1], c, 128.38, z, c, 128.38, z, 0, 0, 12, 0, 6, 2, 6, 2); } G.use(C.sheet, { sty: STY.smooth }); G.box(c - h, 124.4, z - h, c + h, 125.72, z + h, 'bt'); }
}
// What stands on one side only: x, z, size and top of ducts, hatches and lights.
export function roofThings(G, near) {
  if (!near) { G.use(0x9b9a92, { sty: STY.smooth, rough: 0.7, seed: 82 }); for (const [x0, x1, z0, z1, y0, y1] of [[12.6, 17.9, -1.1, -0.35, 127.6, 128.42], [-17.65, -12.6, -1.1, -0.35, 127.6, 128.4], [23.1, 23.7, -9.5, -8.2, 128, 130.15], [-23.7, -22.6, -9.5, -8.5, 128, 129.5], [-17, -14.3, -27.6, -26.2, 125, 126.7]]) G.box(x0, y0, z0, x1, y1, z1); return; }
  G.use(0x9b9a92, { sty: STY.smooth, rough: 0.7, seed: 82 }); const box = (x0, x1, z0, z1, y0, y1) => G.box(x0, y0, z0, x1, y1, z1); box(12.6, 13.6, -1.1, -0.35, 127.6, 128.45); box(14.35, 15.2, -1.1, -0.35, 127.6, 128.37); box(15.85, 17, -1.1, -0.35, 127.6, 128.42); box(17.05, 17.93, -1.1, 0.4, 127.6, 128.56); box(-17.65, -15.8, -1.1, -0.35, 127.6, 128.38); box(-15.4, -14.2, -1.1, -0.35, 127.6, 128.4); box(-13.2, -12.6, -1.1, -0.35, 127.6, 128.45);
  box(-23.7, -23.1, -9.5, -8.5, 128, 129.57); box(23.1, 23.7, -9.5, -8.2, 128, 130.15); box(-23.5, -22.3, -5, -1.75, 127.7, 129.05); box(-17, -14.3, -27.6, -26.2, 125, 126.7); box(-0.9, 0.9, 47.6, 48.6, 127.2, 127.45);
  // pit of the portico's roof
  G.use(0xa5a397, { sty: STY.smooth, rough: 0.6, seed: 83 }); box(1, 5, 8.6, 10.4, 126.2, 128.3); box(-0.3, 0.95, 8, 9.9, 126.2, 128); box(-1.5, -1, 8.9, 10.4, 126.2, 127.9); if (near) { box(-4.2, -3.2, 7, 7.9, 126.2, 126.9); G.lathe(-2.4, 7.6, [[0.12, 126.2], [0.12, 127.2], [0.2, 127.22], [0.2, 127.4], [0, 127.42]], 8); }
}
