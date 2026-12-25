import { mould, shift, shade } from '../../src/world/assets/landmarks/kit.js';
import { C, S, TAU, PAL, blank, stamp, mirror, eight, keys, urn } from './palace.js';
import { drum, drumFar } from './palace-drum.js';

// The terraces round the rotunda of the Palace of Fine Arts: eight blocks of concrete between the passages with a band of Greek key, lower ones in front of the back entrance, two ribbed urns on each side of every passage. Plan from the scan (notes.md), mirrored to all four quarters.
const cos = Math.cos, sin = Math.sin;
const side = (k, x, z) => { const t = k * TAU / 8, c = cos(t), s = sin(t); return [x * c + z * s, z * c - x * s]; }, flip = L => L.map(([x, z]) => [-x, z]).reverse(), back = L => L.map(([x, z]) => [x, -z]).reverse();
// A: beside the front entrance, B: beside the side entrances, D1 and D2: strips beside the back entrances, E: the low planter between them.
const A = [side(0, 3.9, 19.55), [3.9, 26.6], [4.2, 26.8], [6.3, 26.75], [7.5, 27], [8.9, 27.8], [10, 29], [10.85, 30.6], [15.6, 28.9], [16.3, 28.75], [17.4, 29.6], [18.35, 28.15], [17.2, 27.5], [16.1, 26.2], [15.4, 24.8], [15.2, 23.5], [15.25, 22.6], [16, 21.65], [15.5, 21], side(1, -3.9, 19.55), side(1, -5.45, 19.55), side(0, 5.45, 19.55)];
const B = [side(1, 3.9, 19.55), [20.7, 14.9], [21.6, 16], [22.9, 15.25], [24.5, 15.2], [26.1, 15.9], [27.1, 16.9], [28, 18.4], [33.8, 16.5], [33.84, 16], [33.3, 14.7], [32.5, 13.4], [31.3, 12.3], [29.9, 11.2], [28.3, 10.3], [25.7, 9.55], [26, 8], [26.4, 6.5], [26.8, 5.4], [26.85, 3.95], side(2, -3.9, 19.55), side(2, -5.45, 19.55), side(1, 5.45, 19.55)];
const strip = [[3.9, 19.55], [3.9, 26.7], [5.7, 26.7], [5.7, 19.55]], D1 = strip.map(p => side(3, ...p)), D2 = flip(strip).map(p => side(4, ...p)), E = [side(3, 4.6, 20), side(3, 4.6, 24.6), [13.8, -23.3], [6.5, -26.3], side(4, -4.6, 26.3), side(4, -4.6, 20)];
// Its front is half round, with five women who carry garlands: [middle, radius, arc]; on the other side mirrored.
const ROUND = [[9.7, -23.7, 4.15, { from: 8, to: -142, n: 5, first: -7, step: 30 }], [-9.7, -23.7, 4.15, { from: 322, to: 172, n: 5, first: 307, step: 30 }]];

export default (ctx, near) => {
  const G = ctx.geo(), D = near ? ctx.geo() : null, O = near ? ctx.geo() : null, W = near ? ctx.geo() : null, V = near ? ctx.geo() : null, K = { sty: S.pfaCast, rough: 0.9 }; PAL(G); near ? fine(G, D, O, K, W, V) : far(G, K);
  ctx.put('terraces', G); if (near) { const F = ctx.geo(); PAL(F); urnsFar(F); ctx.put('urns from afar', F, { until: 10 }); ctx.put('garland women', W, { feature: 0.15 }); ctx.put('women from afar', V, { until: 5.35 }); ctx.put('urns', D, { feature: 0.08 }); ctx.put('key band', O, { feature: 0.06 }); }
};

function fine(G, D, O, K, W, V) {
  const hi = [[-0.2, 1.6], [-0.2, 3.1], [-0.28, 3.2], [-0.4, 3.3], [-0.4, 6.34], [-0.34, 6.38], [-0.34, 6.46], [-0.4, 6.5], [-0.4, 7.3], [-0.34, 7.36], [-0.2, 7.42], [-0.12, 7.56], [0, 7.66], [0, 7.98], [-0.03, 8.02]], lo = [[-0.12, 1.6], [-0.12, 3.05], [-0.22, 3.2], [-0.22, 5.72], [-0.1, 5.82], [0, 5.95], [0, 6.5], [-0.03, 6.55]];
  const build = (L, prof, y, a = 0, b = 0) => { G.use(C.base, { sty: S.pfaBase, rough: 0.92 }); mould(G, L, prof, { closed: true, soft: 24 }); G.use(shade(C.base, 0.86), K); G.cap2(shift(L, -0.03, true), y); if (b) keys(O, shift(L, -0.4, true).slice(a, b), 6.55, 0.7, 0.62, 0.05, C.light, { every: 2, ends: 0.3, t: 0.075, side: false }); }; PAL(G); PAL(O);
  build(A, hi, 8.02, 0, 20); build(flip(A), hi, 8.02, 2, A.length); build(B, hi, 8.02, 0, 21); for (const L of [flip(B), back(B)]) build(L, hi, 8.02, 2, B.length); build(flip(back(B)), hi, 8.02, 0, 21); for (const L of [D1, D2]) { build(L, hi, 8.02, 0, 3); build(flip(L), hi, 8.02, 1, 4); } build(E, lo, 6.55); build(flip(E), lo, 6.55);
  const X = [G, W, O, V].map(() => blank()); for (const [x, z, r, o] of ROUND) drum(...X, x, z, r, { ...o, seg: 24 }); [G, W, O, V].forEach((g, i) => { PAL(g); stamp(g, X[i]); });
  const T = blank(), U = blank(); T.use(C.base, { sty: S.pfaBase, rough: 0.92 }); mould(T, [[-5.7, 26.2], [-5.7, 27.55], [-3.4, 27.55], [-3.4, 26.2]], lo, { closed: true }); T.use(shade(C.base, 0.86), K); T.cap2([[-5.67, 26.2], [-5.67, 27.52], [-3.43, 27.52], [-3.43, 26.2]], 6.55); T.use(C.light, K); T.box(-5.64, 7.98, 25.04, -4.14, 8.42, 26.54); T.box(-5.1, 7.98, 19.8, -4.14, 9.16, 20.74); T.box(-5.16, 9.16, 19.74, -4.08, 9.3, 20.8, '');
  U.at(-4.89, 8.42, 25.79, 0.4); stamp(U, urn(), 3.25); U.at(-4.62, 9.3, 20.27, 0.2); stamp(U, urn(), 2.25); U.at(); mirror(T); eight(G, T); mirror(U); eight(D, U);
}

function far(G, K) {
  const put = (q, w, y) => { G.use(C.base, { sty: S.pfaBase, rough: 0.92 }); mould(G, q, [[-w, 1.6], [-w, y - 0.6], [0, y - 0.35], [0, y]], { closed: true, soft: 40 }); G.use(shade(C.base, 0.86), K); G.cap2(q, y); }; for (const q of [A, flip(A), B, flip(B), back(B), flip(back(B)), D1, flip(D1), D2, flip(D2)]) put(q, 0.35, 8.02); put(E, 0.2, 6.55); put(flip(E), 0.2, 6.55); const N = blank(); for (const [x, z, r, o] of ROUND) drumFar(N, x, z, r, { ...o, seg: 10 }); stamp(G, N);
  const X = blank(); X.use(C.base, { sty: S.pfaBase, rough: 0.92 }); X.box(-5.6, 1.6, 26.2, -3.5, 6.55, 27.45, 'bk'); X.box(-5.64, 7.98, 25.04, -4.14, 8.42, 26.54, 'b'); X.box(-5.1, 7.98, 19.8, -4.14, 9.3, 20.74, 'b'); mirror(X); eight(G, X); urnsFar(G);
}
function urnsFar(G) { const X = blank(); X.use(shade(C.light, 0.9), { sty: S.pfaCarved, rough: 0.9 }); for (const [x, y, z, k] of [[-4.89, 8.42, 25.79, 1], [-4.62, 9.3, 20.27, 0.68]]) X.lathe(x, z, [[0.44 * k, y], [0.24 * k, y + 0.3 * k], [0.88 * k, y + 1.3 * k], [0.9 * k, y + 2.2 * k], [0.4 * k, y + 2.85 * k], [0, y + 3.36 * k]], 6, { smooth: true }); mirror(X); eight(G, X); }
