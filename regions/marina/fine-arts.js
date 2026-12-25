import { mould, shift, ribbon, arc, glow, shade } from '../../src/world/assets/landmarks/kit.js';
import { C, S, RAD, TAU, PAL, blank, stamp, mirror, along, both, ring8, eight, row, put, onArc, pillow, eggs, rosette, block, keys, scroll, fluted, flutedFace, baseline, capital, plainCapital, flatCapital, jar, toPier, toArch, vault, archband } from './palace.js';

import far from './fine-arts-far.js';
import { genius, relief, set } from './palace-figures.js';
import { floodlit, indoors, rotunda } from './palace-night.js';

// Palace of Fine Arts: the rotunda. Eight arches round an octagon, on every pier a pair of red columns, an attic with reliefs and statues, a low dome. Sources, measurements and guesses: notes.md.
const cos = Math.cos, sin = Math.sin, H = Math.hypot, T11 = Math.tan(Math.PI / 16), S11 = sin(Math.PI / 16), C11 = cos(Math.PI / 16), A8 = Math.PI / 8;
const MID = 21.39, R = 5.26, FACE = 20.13, BACK = 15.25, FOOT = 20.86, SOF = 27.7; // arch: height of its centre, radius; planes of its outer and inner wall; top of the impost; foot of the entablature
const x3 = ([x, z], y) => [x, y, z];
function stampAt(G, T, x, y, z, k = 1) { const o = [G.ox, G.oy, G.oz]; [G.ox, G.oy, G.oz] = G.place(x, y, z); stamp(G, T, k); [G.ox, G.oy, G.oz] = o; }

// Left half of a pier's plan, from the axis inside round the jamb to the axis outside.
const JAMB = [[0, BACK / cos(A8)], toPier(5.3, BACK), toPier(5.3, 16.7), toPier(5.55, 16.7), toPier(5.55, 18.35), toPier(5.3, 18.35), toPier(5.3, 20), toPier(5.8, 20), toPier(5.8, 20.72), toPier(5.93, 20.72), [-2.45, 21.6], [0, 21.6]];
// Left half of the great cornice over a pier, e metres inside its edge: along the return, over the facet to the fold with its notch. Every pier is broken outwards by 11.25 degrees to both sides.
const edge = (e, half = 0.2 + 0.42 * e, deep = 0.25 - 0.1 * e) => { const x = -4.74 + e * (C11 + S11), z = 24.777 - e * (C11 - S11), f = 25.72 - e / C11, t = (z * cos(A8) - x * sin(A8) - 22.4 + e) / C11; return [[x + S11 * t, z - C11 * t], [x, z], [-half, f - half * T11], [-half, f - half * T11 - deep], [0, f - deep]]; };

const show = (ctx, name, G, o) => { floodlit(G, rotunda); indoors(G); ctx.put(name, G, o); };

export default (ctx, near) => {
  const G = ctx.geo(), D = near ? ctx.geo() : null, O = near ? ctx.geo() : null; PAL(G); // the mass; carved work; the smallest ornament
  if (near) { const n = 24, W = { sty: S.pfaWall, rough: 0.9 }, K = { sty: S.pfaCast, rough: 0.9 }, V = { sty: S.pfaCarved, rough: 0.88 };
    piers(G, D, W, K); columns(ctx, G, K); arches(G, D, O, n, W, K); entablature(G, D, O, W, K, V); attic(G, D, O, W, K, V); crown(G, O, K, V); ceiling(G, D); } else far(G, edge);
  // Night: warm lamps on the ledges of the imposts throw their light up into the vaults; the ceiling gets what is left.
  glow(G, 0, (x, y, z, e) => y > 24 && e < 24 ? e : e * Math.max(0.62, 1.2 - Math.max(0, y - 21) * 0.055));
  show(ctx, 'rotunda', G); if (near) { show(ctx, 'carved work', D, { feature: 0.16 }); show(ctx, 'small ornament', O, { feature: 0.06 }); }
  ctx.glow(PAL.w(0, 18, 0), { cd: 420, tone: 1, reach: 27 }); // what the vaults throw back on floor and piers
};

// Jambs with fluted pilasters down to the floor, impost, wall behind the columns, pedestal.
function piers(G, D, W, K) {
  const T = blank(), B = blank(), tops = [FOOT, 18.75, 18.75, 18.75, 18.75, 18.75, 18.75, SOF + 0.05, SOF + 0.05, SOF + 0.05, SOF + 0.05], flutes = { 1: 6, 5: 6, 6: 2 };
  for (let i = 0; i + 1 < JAMB.length; i++) { const a = JAMB[i], b = JAMB[i + 1], l = H(b[0] - a[0], b[1] - a[1]); T.use(C.wall, W); if (!flutes[i]) { T.wall(...a, ...b, 1.6, tops[i]); continue; } T.wall(...a, ...b, 1.6, 3.9, 0, 1.6, l, 3.9); T.use(C.cast, K); along(T, a, b, L => { flutedFace(T, 0, L, 3.9, 16.62, 0, flutes[i], { edge: i === 6 ? 0.07 : 0.11 }); T.quad(0, 16.62, 0, L, 16.62, 0, L, 18.75, 0, 0, 18.75, 0, 0, 16.62, L, 18.75); }); }
  T.use(C.cast, K); mould(T, JAMB.slice(0, 9), [[0.16, 1.6], [0.16, 3.18], [0.2, 3.24], [0.2, 3.42], [0.08, 3.5], [0.06, 3.64], [0.12, 3.7], [0.12, 3.84], [0, 3.92]]);
  const I = [toPier(5.28, 13.9), toPier(5.28, 20.05), toPier(5.8, 20.05)]; T.use(C.light, K); mould(T, I, [[-0.3, 18.7], [0, 18.7], [0, 18.92], [0.03, 18.94], [0.03, 19.2], [0.08, 19.24], [0.14, 19.34], [0.14, 19.56], [0.2, 19.6], [0.2, 20], [0.52, 20], [0.54, 20.02], [0.54, 20.32], [0.58, 20.36], [0.6, 20.46], [0.67, 20.6], [0.67, 20.85], [-0.06, FOOT]], { caps: true });
  row(B, block(0.24, 0.36, 0.3, C.light, 0.03), I, 19.62, 0.52, { out: 0.2, ends: 0.12 }); for (const [i, w] of [[1, 1.45], [5, 1.65], [6, 0.5]]) { const a = JAMB[i], b = JAMB[i + 1], l = H(b[0] - a[0], b[1] - a[1]); put(B, flatCapital(w, 2.09, 0.42), (a[0] + b[0]) / 2, 16.62, (a[1] + b[1]) / 2, (b[0] - a[0]) / l, (b[1] - a[1]) / l); } mirror(B); eight(D, B, 0.5);
  const Q = [[-3.35, 20.95], [-4.05, 24.3], [-0.55, 24.996], [-0.55, 24.45], [0, 24.45]]; T.use(C.light, { sty: S.pfaBase, rough: 0.9 }); mould(T, Q, [[0, 7.9], [0, 8.34], [-0.05, 8.4], [-0.2, 8.46], [-0.36, 8.6], [-0.38, 8.66], [-0.38, 9.34], [-0.3, 9.4], [-0.12, 9.48], [-0.05, 9.54], [-0.05, 9.75]]);
  mirror(T); T.cap2(both(shift(Q, -0.05)), 9.75); eight(G, T, 0.5);
}

// Sixteen red columns outside in pairs, eight of ochre inside that stand on the floor.
function columns(ctx, G, K) {
  const F = ctx.geo(), N = ctx.geo(), base = blank(), far = blank(), red = { sty: S.pfaShaft, rough: 0.86 }, ochre = { sty: S.pfaShaft, rough: 0.88 };
  base.use(C.light, K); base.box(-1.62, 9.7, -1.62, 1.62, 10.05, 1.62); base.lathe(0, 0, baseline(0.95, 10.05, 1.15), 16, { smooth: true });
  far.use(C.red, red); far.lathe(0, 0, [[0.92, 11.18], [0.92, 16.5], [0.86, 25.02]], 12, { smooth: true }); stamp(far.at(0, 25, 0), plainCapital({ r: 0.88, h: 2.7, reach: 1.62, seg: 10}));
  const inner = blank(), a = blank(); inner.use(C.cast, K); inner.box(-1.2, 1.6, -1.2, 1.2, 3.15, 1.2); inner.lathe(0, 0, baseline(0.8, 3.15, 0.95), 18, { smooth: true }); a.use(C.cast, ochre); a.lathe(0, 0, [[0.78, 4.08], [0.7, 17.72]], 12, { smooth: true }); stamp(a.at(0, 17.7, 0), plainCapital({ r: 0.72, h: 2.75, reach: 1.5, seg: 6 }));
  const fine = blank(), b = blank(); fine.use(C.red, red); fluted(fine, 11.18, 25.02, 0.95, 0.88, { mid: 0 }); stamp(fine.at(0, 25, 0), capital({ r: 0.88, h: 2.7, reach: 1.68, sides: [3, 0, 1], genius: genius(0.88, 2.7) })); b.use(C.cast, ochre); fluted(b, 4.08, 17.72, 0.8, 0.72, { n: 20, mid: 0 }); stamp(b.at(0, 17.7, 0), capital({ r: 0.72, h: 2.75, reach: 1.5, sides: [3, 0, 1] }));
  const set = (g, T, x, z, t) => { PAL(g, x, z, t); stamp(g, T); };
  for (let k = 0; k < 8; k++) { const t = (k + 0.5) * TAU / 8, c = cos(t), s = sin(t); for (const e of [-1, 1]) { const x = 2 * e * c + 22.8 * s, z = 22.8 * c - 2 * e * s, q = t + e * Math.PI / 16; set(G, base, x, z, q); set(F, far, x, z, q); set(N, fine, x, z, q); } set(G, inner, 14.75 * s, 14.75 * c, t); set(F, a, 14.75 * s, 14.75 * c, t); set(N, b, 14.75 * s, 14.75 * c, t + Math.PI); }
  show(ctx, 'columns from afar', F, { until: 9 }); show(ctx, 'columns', N, { feature: 0.09 }); PAL(G);
}

// Wall over the arch, vault, archivolt, frame, inner wall.
function arches(G, D, O, n, W, K) {
  const T = blank(), B = blank(), low = FOOT - 0.1, L = [[-R, low]]; for (let i = 0; i <= n; i++) { const a = Math.PI * (1 - i / n); L.push([R * cos(a), MID + R * sin(a)]); } L.push([R, low]);
  const front = (z, x, top) => { const q = (a, b, c, e, f, g, h, i) => T.quad8(a, b, z, c, e, z, f, g, z, h, i, z, a, b, c, e, f, g, h, i); q(-x, low, -R, low, -R, top, -x, top); q(R, low, x, low, x, top, R, top); for (let i = 1; i + 2 < L.length; i++) q(...L[i], ...L[i + 1], L[i + 1][0], top, L[i][0], top); };
  T.use(C.wall, W); front(FACE, 5.8, SOF + 0.05); T.use(C.wall, { sty: S.pfaVault, rough: 0.9, ex: 38 }); vault(T, R, MID, low, FACE + 0.04, BACK - 0.04, n);
  T.use(C.wall, { ...K, ex: 24 }); T.at(0, 0, 0, Math.PI); archband(T, MID, low, [[7.14, -BACK], [7.1, -BACK + 0.14], [6.98, -BACK + 0.14], [6.9, -BACK + 0.05], [6.4, -BACK + 0.05], [6.36, -BACK + 0.1], [6.26, -BACK + 0.1], [6.22, -BACK + 0.04], [R, -BACK + 0.04]], n); T.at();
  T.use(C.light, K); archband(T, MID, low, [[6.2, FACE], [6.2, FACE + 0.08], [6.12, FACE + 0.16], [5.95, FACE + 0.16], [5.87, FACE + 0.08], [5.74, FACE + 0.08], [5.72, FACE + 0.04], [R, FACE + 0.04]], n);
  T.use(C.light, { ...K, ex: 34 }); for (const [z, w, h] of [[19.87, 0.07, 0.035], [19.68, 0.07, 0.035], [16.17, 0.1, 0.05], [15.7, 0.42, 0.04]]) { const i = R - h; vault(T, i, MID, low, z + w / 2, z - w / 2, n); if (z > 18) archband(T, MID, low, [[R, z + w / 2], [i, z + w / 2]], n); else { T.at(0, 0, 0, Math.PI); archband(T, MID, low, [[R, w / 2 - z], [i, w / 2 - z]], n); T.at(); } }
  T.use(C.light, K); ribbon(T, [[-5.62, 23.7], [-5.62, 27.3], [5.62, 27.3], [5.62, 23.7]], 0.3, FACE + 0.1, 0.1); for (const s of [1, -1]) ribbon(T, [[3.62, 26.64], [5.16, 26.64], [5.16, 25.14], ...arc(0, MID, 6.38, 6.38, 36, 55.4, 4).slice(1, -1)].map(([x, y]) => [x * s, y]), 0.07, FACE + 0.035, 0.035, { closed: true });
  const egg = eggs(0.3, 0.26, 0.06, C.light); for (let i = 0; i < 62; i++) onArc(B, egg, 0, MID, 5.9, Math.PI / 2 + (i - 30.5) * 0.0505, FACE + 0.13); for (let i = 0; i < 34; i++) { B.at((i - 16.5) * 0.33, 27.17, FACE + 0.1); stamp(B, egg); } B.at(); eight(O, B);
  const M = blank(); set(M, 'lion', { y: 26.5, z: FACE + 0.02, k: 1.38 }); for (const s of [-1, 1]) set(M, 'lion', { x: s * 5.61, y: 22.1, z: FACE + 0.02, k: 1.3, flip: s > 0 }); eight(D, M);
  eight(G, T);
}

// Over the pairs of columns architrave and a frieze of scrolls, over the arches a sunk panel, round everything the great cornice.
function entablature(G, D, O, W, K, V) {
  const T = blank(), B = blank(), E = edge(1.5, 0.75, 0.1); T.use(C.light, K); mould(T, E, [[-0.1, SOF], [-0.1, 28.2], [-0.07, 28.22], [-0.07, 28.29], [-0.04, 28.31], [-0.04, 28.68], [0, 28.72], [0.06, 28.78], [0.1, 28.88], [0.1, 28.96], [0, 28.98], [0, 30.06]]);
  const flower = rosette(0.27, 0.16, C.light), curl = (x, dir) => { B.use(shade(C.light, 1.05), V); scroll(B, x, 29.5, 0.5, 0, 0.17, { dir, turns: 1.15, w: 0.24, plate: false }); stampAt(B, flower, x, 29.5, 0.04); for (const [p, q, t, l] of [[0.52, 0.36, 0.7, 0.2], [-0.52, 0.36, -0.7, 0.2], [0.52, -0.36, -0.7, 0.2], [-0.52, -0.36, 0.7, 0.2], [0.54, 0, 1.57, 0.24], [0.2, 0.5, 0.35, 0.15], [-0.2, -0.5, 0.35, 0.15]]) pillow(B, x + p, 29.5 + q, 0, l, l * 0.42, 0.14, 5, t); }; along(B, E[1], E[2], () => { curl(0.6, 1); curl(1.7, -1); }); along(B, E[0], E[1], L => { curl(L - 0.6, -1); curl(L - 1.68, 1); }); mirror(B); eight(D, B, 0.5);
  mirror(T); T.cap2(both(shift(E, -0.1)), SOF, false); eight(G, T, 0.5);
  const P = blank(); P.use(C.light, K); mould(P, [[-5.95, 20.9], [5.95, 20.9]], [[-0.9, SOF], [-0.1, SOF], [-0.1, 28.02], [0, 28.08], [0, 28.24]]); P.use(C.wall, W); P.box(-5.95, 28.24, 20.5, -5.1, 30.06, 20.9, 'btk'); P.box(5.1, 28.24, 20.5, 5.95, 30.06, 20.9, 'btk'); P.wall(-5.1, 20.83, 5.1, 20.83, 28.24, 30.06); P.use(C.light, K); ribbon(P, [[-5.04, 28.31], [5.04, 28.31], [5.04, 29.95], [-5.04, 29.95]], 0.14, 20.94, 0.12, { closed: true }); eight(G, P);
  // the great cornice, one closed ring with a break over every pier
  const lv = [[1.5, 30.04], [1.46, 30.1], [1.31, 30.16], [1.31, 30.38], [0.32, 30.38], [0.3, 30.4], [0.3, 30.65], [0.25, 30.67], [0.25, 30.7], [0.17, 30.74], [0.05, 30.95], [0, 31.1]], ringOf = e => ring8(edge(e)); G.use(C.light, K); let A = ringOf(lv[0][0]);
  for (let i = 0; i + 1 < lv.length; i++) { const Q = ringOf(lv[i + 1][0]); if (Math.abs(lv[i][1] - lv[i + 1][1]) < 1e-4) G.ring(Q, A, lv[i][1], false); else G.loft(A, lv[i][1], Q, lv[i + 1][1]); A = Q; }
  G.use(C.flash, { sty: S.pfaCast, rough: 0.7 }); G.loft(A, 31.1, A, 31.16); G.use(shade(C.flash, 0.86), { sty: S.pfaCast, rough: 0.85 }); const f = [[-2.72, 20.9], [-2.72, 23.46], [-0.6, 23.46], [-0.5, 23.46], [0, 23.46]], Q = ring8(f); for (let i = 0; i < A.length; i++) { const j = (i + 1) % A.length; G.quad(...x3(A[i], 31.16), ...x3(A[j], 31.16), ...x3(Q[j], 31.25), ...x3(Q[i], 31.25), ...A[i], ...Q[j]); }
  const M = blank(), m = block(0.38, 0.29, 0.54, C.light, 0.035), q = edge(1.31), U = blank(); along(M, q[0], q[1], L => { for (const u of [0.25, 1.15, 2.05]) if (u < L - 0.2) stampAt(M, m, L - u, 30.085, 0); }); along(M, q[1], q[2], () => { for (const u of [0.15, 1.05, 1.95, 2.8]) stampAt(M, m, u, 30.085, 0); }); mirror(M); for (let i = 0; i < 10; i++) stampAt(U, m, (i - 4.5) * 0.995, 30.085, 21.09); eight(D, M, 0.5); eight(D, U);
  const leaf = blank(), key = blank(); leaf.use(C.light, V); pillow(leaf, 0, 0.16, 0, 0.1, 0.17, 0.05, 5); key.use(shade(C.dark, 0.95), K); key.quad(-0.08, 0.06, 0.006, 0.08, 0.06, 0.006, 0.08, 0.2, 0.006, -0.08, 0.2, 0.006); PAL(O); row(O, leaf, ringOf(0.1), 30.72, 0.3, { closed: true }); row(O, key, ringOf(0.3), 30.4, 0.3, { closed: true });
}

// Walls with sunk reliefs, on the piers a niche for the statue between two slabs, fluted corners, cornice, scrolls, jars.
function attic(G, D, O, W, K, V) {
  const T = blank(), B = blank(), z0 = 20.3, x0 = 5.6, [w, a, b] = [4.9, 31.95, 36.3], d = 0.32; T.use(C.wall, W); T.box(-x0, 31.1, 20, x0, 31.78, 20.62, 'bklr'); T.quad(-x0, 31.78, z0, x0, 31.78, z0, x0, a, z0, -x0, a, z0, -x0, 31.78, x0, a); T.wall(-x0, z0, -w, z0, a, b, -x0, a, -w, b); T.wall(w, z0, x0, z0, a, b, w, a, x0, b); T.quad(-x0, b, z0, x0, b, z0, x0, 37.05, z0, -x0, 37.05, z0, -x0, b, x0, 37.05);
  T.use(shade(C.wall, 0.94), K); T.wall(-w, z0 - d, w, z0 - d, a, b); T.quad(-w, a, z0, w, a, z0, w, a, z0 - d, -w, a, z0 - d); T.quad(-w, b, z0 - d, w, b, z0 - d, w, b, z0, -w, b, z0); T.quad(-w, a, z0, -w, a, z0 - d, -w, b, z0 - d, -w, b, z0); T.quad(w, a, z0 - d, w, a, z0, w, b, z0, w, b, z0 - d);
  T.use(C.light, K); ribbon(T, [[-5.02, 31.86], [5.02, 31.86], [5.02, 36.94], [-5.02, 36.94]], 0.15, z0 + 0.13, 0.13, { closed: true }); ribbon(T, [[-4.88, 31.95], [4.88, 31.95], [4.88, 36.36], [-4.88, 36.36]], 0.09, z0 + 0.06, 0.06, { closed: true }); for (const s of [-1, 1]) T.box(s * 5.4 - 0.1, 31.95, z0, s * 5.4 + 0.1, 36.85, z0 + 0.05, 'k'); T.use(shade(C.wall, 0.8), K); T.quad(-4.8, 36.44, z0 + 0.012, 4.8, 36.44, z0 + 0.012, 4.8, 36.8, z0 + 0.012, -4.8, 36.8, z0 + 0.012); keys(B, [[-4.75, z0 + 0.02], [4.75, z0 + 0.02]], 36.47, 0.3, 0.42, 0.045, C.light, { ends: 0.05, side: false, t: 0.045 }); eight(O, B);
  // the cornice runs from one niche over the arch to the next
  const side = [toArch(-2.6, (20.5 - 2.6 * sin(A8)) / cos(A8)), toArch(-2.6, 23.35), toArch(-1.45, 23.35)], flip = L => L.map(([x, z]) => [-x, z]).reverse(), line = [...flip(side), ...side]; T.use(C.light, K); mould(T, line, [[-0.3, 37], [0, 37], [0.05, 37.05], [0.09, 37.12], [0.09, 37.3], [0.2, 37.36], [0.34, 37.5], [0.36, 37.56], [0.74, 37.6], [0.76, 37.62], [0.76, 37.88], [0.82, 37.92], [0.92, 38.06], [0.95, 38.16], [0.93, 38.2]], { caps: true });
  const e = blank(), L = blank(); e.use(C.light, V); pillow(e, 0, 0, 0, 0.085, 0.085, 0.09, 6); row(L, e, shift(line, 0.94), 38.1, 0.42); eight(O, L); eight(G, T);
  const rim = [toArch(-1.3, 22.1)], roof = [], L8 = [...flip(rim), ...shift(line, 0.93), ...rim]; for (let k = 0; k < 8; k++) { const t = k * TAU / 8, c = cos(t), s = sin(t); for (const [x, z] of L8) roof.push([x * c + z * s, z * c - x * s]); } G.use(shade(C.flash, 0.72), { sty: S.pfaCast, rough: 0.92 }); G.ring(roof, roof.map(([x, z]) => { const l = H(x, z); return [x / l * 19.9, z / l * 19.9]; }), 38.2);

  const P = blank(), F = blank(), z1 = 23.2, z2 = 23.35, y = 38.88; P.use(C.wall, W); P.wall(-2.6, 20.7, -2.6, 21.95, 31.1, 37.05); P.box(-2.7, 31.1, 21.95, -1.3, 32.22, z2 + 0.1, 'b'); P.use(C.cast, K); along(P, [-2.6, 21.95], [-2.6, z2], L => flutedFace(P, 0, L, 32.2, 37.05, 0, 5, { edge: 0.1 })); flutedFace(P, -2.6, -1.95, 32.2, 37.05, z2, 3, { edge: 0.08 }); P.use(C.wall, W);
  P.wall(-1.95, z2, -1.95, z1, 31.1, 37.05); P.box(-1.95, 31.1, 22, -1.28, y, z1, 'b'); P.wall(-1.28, 22.72, 0, 22.72, 32.3, 39.05); P.quad(-1.28, 39.05, 22.72, 0, 39.05, 22.72, 0, 39.32, 22.72, -1.28, 39.6, 22.72); P.quad(-1.28, 39.6, 22.72, 0, 39.32, 22.72, 0, 39.32, 22, -1.28, 39.6, 22); P.wall(0, 22, -1.28, 22, 38, 39.32); P.tri(0, 39.32, 22, -1.28, 39.32, 22, -1.28, 39.6, 22); P.quad(-1.28, y, 22, -1.28, y, 22.72, -1.28, 39.6, 22.72, -1.28, 39.6, 22);
  P.use(C.light, K); mould(P, [[-1.28, 23.1], [-1.24, 23.62], [-0.98, 23.98], [-0.52, 24.2], [0, 24.26]], [[0.06, 31.1], [0.06, 31.42], [0, 31.48], [0, 32.3], [0.05, 32.34], [0.05, 32.45], [-0.4, 32.47]], { soft: 40 }); P.quad(-1.28, 32.46, 23.55, 0, 32.46, 23.9, 0, 32.46, 22.7, -1.28, 32.46, 22.7);
  // S-shaped scroll on every slab: a big curl beside the head, a smaller one outside
  const sx = -1.45, sy = 39.28, r = 0.46, ox = -2.52, oy = 39.06, q = 0.33, spiral = (cx, cy, r0, a0, a1, k, m) => Array.from({ length: m + 1 }, (_, i) => { const t = i / m, u = a0 + (a1 - a0) * t, rr = r0 * (1 - k * t); return [cx + rr * cos(u), cy + rr * sin(u)]; });
  P.use(shade(C.light, 0.97), K); ribbon(P, [...spiral(sx, sy, r, Math.PI * 0.62, -Math.PI * 2.3, 0.78, 16).reverse(), ...spiral(ox, oy, q, -Math.PI * 0.42, -Math.PI * 3.1, 0.78, 14)], 0.13, 23.42, 1.2); P.use(shade(C.light, 0.7), K); for (const [x, yy, rr] of [[sx, sy, r * 0.86], [ox, oy, q * 0.86]]) { const o = P.v(x, yy, 23.3, 0, 0, 1, x, yy); for (let i = 0; i <= 12; i++) { const u = i / 12 * TAU; P.v(x + rr * cos(u), yy + rr * sin(u), 23.3, 0, 0, 1, x, yy); if (i) P.t(o, o + i, o + i + 1); } } stampAt(F, rosette(0.13, 0.08, C.light), sx, sy, 23.4); stampAt(F, rosette(0.1, 0.08, C.light), ox, oy, 23.4); mirror(F); eight(O, F, 0.5); P.box(-2.5, 38.15, 22.1, -1.9, 38.78, 23.1, 'b'); mirror(P); eight(G, P, 0.5);
  for (let k = 0; k < 8; k++) { const t = (k + 0.5) * TAU / 8, c = cos(t), n = sin(t); for (const q of [-1, 1]) { PAL(G, 2.9 * q * c + 20.9 * n, 20.9 * c - 2.9 * q * n, t, 38.18); stamp(G, jar(), 2.72); } PAL(G, 22.72 * n, 22.72 * c, t, 32.45); set(G, k & 1 ? 'man' : 'woman'); } PAL(G);
  // the three panels, in the order they have from the lagoon round to the back
  const R = { A: relief('A'), B: relief('B'), C: relief('C') }; for (let k = 0; k < 8; k++) { const t = k * TAU / 8, r = z0 - d + 0.004; PAL(D, r * sin(t), r * cos(t), t, a); stamp(D, R['BCBA'[k % 4]]); } PAL(D);
}

// Drum with a roll of plaited stone, low dome.
function crown(G, O, K, V) {
  const m = 72; PAL(G); G.use(C.wall, K); G.lathe(0, 0, [[20.4, 38], [20.4, 38.95], [20.5, 39], [20.52, 39.2], [20.4, 39.42], [20.1, 39.54], [19.2, 39.6], [17.95, 39.68]], m, { smooth: true }); G.lathe(0, 0, [[18, 39.6], [18, 41.5], [18.16, 41.56], [18.16, 41.72], [18.05, 41.78]], m); G.use(C.light, K); G.lathe(0, 0, [[18.05, 41.76], [18.24, 41.88], [18.33, 42.1], [18.32, 42.35], [18.18, 42.6], [17.9, 42.76], [17.6, 42.78]], m, { smooth: true }); G.lathe(0, 0, [[17.6, 42.78], [16.85, 42.66], [16.85, 43.72], [16.7, 43.87], [15.7, 43.87]], m);
  const T = blank(), n = 60, st = 18.33 * TAU / n; T.use(shade(C.light, 1.06), V); for (const [x, y, z, a] of [[0, 42.02, 0, 1], [st / 2, 42.36, -0.02, -1]]) pillow(T, x, y, z, st * 0.36, 0.13, 0.09, 5, a * 0.75); for (let i = 0; i < n; i++) { const a = i / n * TAU; PAL(O, 18.27 * sin(a), 18.27 * cos(a), a); stamp(O, T); } PAL(O);
  const dome = [[15.72, 43.85], [15.35, 44.5], [14.75, 45.36], [14, 46.27], [12.9, 47.38], [11.5, 48.53], [10, 49.46], [8.4, 50.21], [6.6, 50.82], [4.6, 51.3], [2.4, 51.59], [0, 51.69]]; for (let i = 0; i < 48; i++) { const f = sin(i * 12.9898) * 43758.5453, r = f - Math.floor(f); G.use(shade(C.dome, 0.9 + 0.12 * r), { sty: S.pfaDome, rough: 0.82, seed: r }); G.lathe(0, 0, dome, 1, { smooth: true, a0: i / 48 * TAU, a1: (i + 1) / 48 * TAU, cells: [1, 1] }); }
}

// The ceiling is part of a sphere round a point 23.9 m up; ribs leave eight-sided, six-sided and three-cornered coffers. Joints: [degrees off the axis, degrees from the top], read out of a photograph with a solved camera.
function ceiling(G, D) {
  const cy = 23.9, at = (a, p, r) => [r * sin(p * RAD) * sin(a * RAD), cy + r * cos(p * RAD), r * sin(p * RAD) * cos(a * RAD)], face = p => p < 24 ? 16.13 - 0.33 * Math.max(0, p - 15.8) / 8.2 : 15.8, J = (a, p) => at(a, p, face(p)), rope = t => { const r = 7.95, x = r * sin(t), y = MID + r * cos(t); return [x, y, Math.sqrt(15.8 * 15.8 - x * x - (y - cy) ** 2)]; };
  let end = 0.7; for (let i = 0; i < 40; i++) { const [x, , z] = rope(end); end += (Math.tan(A8) - x / z) * 0.5; } PAL(G);
  const T = blank(); T.use(C.cast, { sty: S.pfaCast, rough: 0.9, ex: 20 }); T.box(-1.02, 20.42, 13.72, 1.02, 22.3, 16.4, 'f'); T.box(-1.14, 22.3, 13.6, 1.14, 22.46, 16.4, 'f'); T.at(0, 0, 0, Math.PI); ribbon(T, [[-0.85, 20.62], [0.85, 20.62], [0.85, 22.14], [-0.85, 22.14]], 0.1, -13.68, 0.05, { closed: true }); T.at(); eight(G, T, 0.5); for (let k = 0; k < 8; k++) { const t = (k + 0.5) * TAU / 8; PAL(D, 15.05 * sin(t), 15.05 * cos(t), t + Math.PI, 22.45); set(D, 'angel'); } PAL(D); // blocks over the inner columns, angels on them
  const P = blank(), rib = { sty: S.pfaCarved, rough: 0.88, ex: 17 }, flat = { sty: S.pfaCast, rough: 0.86, ex: 20 }, mix = (a, b, t) => a.map((v, i) => v + (b[i] - v) * t), up = (q, d) => { const l = H(q[0], q[1] - cy, q[2]), k = (l + d) / l; return [q[0] * k, cy + (q[1] - cy) * k, q[2] * k]; }, loop = (W, A, B) => { for (let i = 0; i < A.length; i++) { const j = (i + 1) % A.length; W.quad(...A[i], ...A[j], ...B[j], ...B[i], 0, 0, 1, 1); } };
  // coffer: ribs from the joints O to its edge, two steps up, the cream field Q
  const cell = (W, O, Q) => { const q = Q.map(([a, p]) => at(a, p, 16.5)), low = q.map((v, i) => up(v, face(Q[i][1]) - 16.5)), e1 = O.map((o, i) => mix(o, low[i], 0.42)), e2 = O.map((o, i) => mix(o, low[i], 0.74)), f1 = e1.map(p => up(p, 0.24)), f2 = e2.map(p => up(p, 0.24)), g2 = e2.map(p => up(p, 0.62)); W.use(C.rib, rib); loop(W, O, e1); W.use(shade(C.rib, 0.72), rib); loop(W, e1, f1); W.use(shade(C.rib, 1.12), rib); loop(W, f1, f2); W.use(shade(C.rib, 0.72), rib); loop(W, f2, g2); W.use(shade(C.panel, 0.92), flat); loop(W, g2, q); W.use(C.panel, flat); const c = q.reduce((s, p) => s.map((v, i) => v + p[i] / q.length), [0, 0, 0]), top = up(c, 16.5 - H(c[0], c[1] - cy, c[2])); const o = W.n, dir = ([x, y, z]) => { const l = H(x, y - cy, z); return [-x / l, (cy - y) / l, -z / l]; }; W.v(...top, ...dir(top), 0, 0); q.forEach((v, i) => { W.v(...v, ...dir(v), v[0], v[2]); W.t(o + 1 + i, o + 1 + (i + 1) % q.length, o); }); };
  const mir = p => [-p[0], p[1], p[2]], sym = L => [...L, ...L.slice().reverse().filter(p => p[0] !== 0).map(([a, p]) => [-a, p])], j = L => sym(L).map(q => J(...q)), E = 15.8, right = [J(9.4, 37.7), J(12.6, 41.4), J(16.3, 45.5), J(16.3, 56.4), J(16.3, 67.5), rope(end * 0.62), rope(end * 0.42), rope(end * 0.21)];
  cell(P, [...right, rope(0), ...right.slice().reverse().map(mir)], sym([[3.9, 41.4], [7.1, 43.2], [9.8, 46.3], [11.8, 56.4], [12.4, 65.4], [11.5, 68], [7.5, 67.4], [3.8, 66.9], [0, 66.8]])); cell(P, j([[6.2, 23.9], [14.9, 29.5], [9.4, 37.7]]), sym([[2.3, 25.7], [6.1, 29.1], [3.1, 32.3]])); cell(P, j([[11.25, E], [6.2, 23.9]]), sym([[4.6, 17.7], [2.6, 21]])); eight(G, P);
  const Q = blank(); cell(Q, j([[11.25, E], [16.3, 23.9], [7.6, 29.5]]), sym([[2.2, 19.6], [5.9, 22.2], [1.7, 25.4]])); cell(Q, j([[7.6, 29.5], [13.1, 37.7], [6.2, 45.5]]), sym([[3.3, 31.9], [6.8, 36], [3, 40.1]])); cell(Q, j([[6.2, 45.5], [6.2, 56.4], [6.2, 67.5]]), sym([[1.6, 48.7], [1.8, 54.7], [2, 60.8]]));
  const turn = ([x, y, z]) => { const [a, b] = toPier(x, z); return [a, y, b]; }, L = turn(rope(end * 0.62)), M = turn(rope(end * 0.82)), N = turn(rope(end)), ap = J(0, 76.6), f1 = J(6.2, 67.5); cell(Q, [f1, mir(L), ap, L, mir(f1)], [[4, 69.4], [2.4, 70.7], [0, 72.6], [-2.4, 70.7], [-4, 69.4]]); Q.use(C.rib, rib); Q.tri(...L, ...ap, ...M); Q.tri(...M, ...ap, ...N); Q.tri(...mir(L), ...mir(M), ...ap); Q.tri(...mir(M), ...N, ...ap); eight(G, Q, 0.5);
  PAL(G); const round = { a0: 11.25 * RAD, a1: 11.25 * RAD + TAU }; G.use(C.panel, flat); G.lathe(0, 0, [[0, 39.52], [3.75, 39.52]], 16, round); G.use(C.rib, rib); G.lathe(0, 0, [[3.75, 39.52], [3.75, 39.36], [4.15, 39.36], [4.15, 39.46], [4.42, 39.42]], 16, round); G.use(shade(C.rib, 0.4), { ...flat, ex: 12 }); G.lathe(0, 0, [2, 16, 30, 42, 54, 66.5].map(a => [16.72 * sin(a * RAD), cy + 16.72 * cos(a * RAD)]), 32, { smooth: true });
  // the moulding like a rope round each arch, from the wall to the sphere
  const B = blank(), prof = [[7.1, 0], [7.16, 0.55], [7.34, 1.02], [7.6, 1.2], [7.85, 1.08], [7.95, 1]], k = 44, z0 = BACK + 0.02, RR = prof.map(([r, w]) => { const pt = t => [r * sin(t), MID + r * cos(t), z0 - (z0 - rope(t)[2]) * w]; let e = 0.8; for (let i = 0; i < 30; i++) { const [x, , z] = pt(e); e += (Math.tan(A8) - x / z) * 0.6; } return Array.from({ length: k + 1 }, (_, i) => pt(-e + 2 * e * i / k)); });
  for (let q = 0; q + 1 < RR.length; q++) for (let i = 0; i < k; i++) { B.use(shade(C.light, (i + q) & 1 ? 0.93 : 1), { ...rib, ex: 22 }); B.quad(...RR[q][i + 1], ...RR[q][i], ...RR[q + 1][i], ...RR[q + 1][i + 1], i, q, i + 1, q + 1); } eight(G, B);
}
