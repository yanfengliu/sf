import { shade } from '../../src/world/assets/landmarks/kit.js';
import { C, S, TAU, RAD, blank, put, pillow, palmette } from './palace.js';
import { set } from './palace-figures.js';

// The round planters behind the rotunda of the Palace of Fine Arts, one at the first box of each arm and one half round in each low terrace: women who carry a garland on their shoulders, a tripod with a bowl between every two of them, a crest of palmettes on top. r: the crest's radius; from, to: the arc that is built, degrees from +x towards +z, going down; n women, the first at `first`, `step` apart.
const cos = Math.cos, sin = Math.sin, K = { sty: S.pfaCast, rough: 0.9 }, W = { sty: S.pfaWall, rough: 0.9 }, V = { sty: S.pfaCarved, rough: 0.9 }, FOOT = 3.47, IN = 0.36;
const once = f => { let v; return () => v ??= f(); };
const tripod = once(() => { const T = blank(); T.use(C.light, K); T.box(-0.27, 0, 0, 0.27, 0.13, 0.24, 'kb'); for (const x of [-0.15, 0, 0.15]) { T.box(x - 0.045, 0.13, 0.04, x + 0.045, 0.2, 0.2, 'kb'); T.box(x - 0.026, 0.2, 0.05, x + 0.026, 0.98, 0.13, 'kbt'); T.box(x - 0.04, 0.5, 0.05, x + 0.04, 0.56, 0.145, 'k'); } T.box(-0.22, 0.98, 0, 0.22, 1.06, 0.17, 'k'); T.use(shade(C.light, 1.04), V); T.lathe(0, 0, [[0.13, 1.06], [0.23, 1.18], [0.26, 1.27], [0.29, 1.28], [0.29, 1.35], [0.02, 1.35]], 8, { a0: Math.PI, a1: TAU }); for (const s of [-1, 1]) for (let i = 0; i < 2; i++) T.box(s * (0.3 + i * 0.05) - 0.03, 0.72 + i * 0.1, 0.02, s * (0.3 + i * 0.05) + 0.03, 1.34 - i * 0.03, 0.12 - i * 0.03, 'k'); return T; });
const crest = once(() => { const P = palmette(0.46, 0.4, 0.09, shade(C.light, 0.62)); for (let i = 0; i < P.n; i++) P.P[i * 3 + 1] += 6.12; return P; });

export function drum(G, D, O, A, cx, cz, r, { from = 360, to = 0, n = 7, first = 0, step = 360 / 7, seg = 48 } = {}) {
  const R = r - IN, arc = { smooth: true, a0: from * RAD, a1: (2 * from - to) * RAD }, flat = { ...arc, smooth: false }, turn = (P, o = arc) => G.lathe(cx, cz, P, seg, o), spot = (T, a, y, out, H = O) => { const c = cos(a), s = sin(a); put(H, T, cx + (R + out) * c, y, cz + (R + out) * s, s, -c); };
  G.use(shade(C.base, 0.96), { sty: S.pfaBase, rough: 0.92 }); turn([[R + 0.27, 1.6], [R + 0.27, 3.13]], flat); G.use(shade(C.base, 0.8), K); turn([[R + 0.27, 3.13], [R + 0.2, 3.18]]); G.use(shade(C.light, 0.86), V); turn([[R + 0.2, 3.18], [R + 0.31, 3.23], [R + 0.34, 3.32], [R + 0.31, 3.41], [R + 0.22, FOOT], [R, FOOT + 0.005]]);
  G.use(C.light, W); turn([[R, FOOT], [R, 5.86]], flat); G.use(shade(C.light, 1.02), K); turn([[R, 5.86], [R + 0.05, 5.865], [R + 0.05, 5.94], [R + 0.08, 5.95], [R + 0.13, 6.08], [R + 0.15, 6.085]], flat); turn([[R + 0.15, 6.085], [R + 0.18, 6.15], [R + 0.27, 6.22], [R + 0.3, 6.24]]); G.use(shade(C.light, 0.6), V); turn([[R + 0.3, 6.24], [R + 0.36, 6.33], [R + 0.35, 6.45], [R + 0.27, 6.52], [R - 0.06, 6.5], [R - 0.08, 6.4]]); G.use(C.soil, { sty: S.pfaCast, rough: 0.97 }); turn([[R - 0.07, 6.42], [0, 6.44]], flat);
  // plait, leaves, crest
  const span = (from - to) * RAD, a0 = from * RAD, along = (gap, out, f) => { const m = Math.round(span * (R + out) / gap); for (let i = 0; i < m; i++) f(a0 - (i + 0.5) / m * span); }, leaf = blank(), braid = [blank(), blank()], roll = blank(); leaf.use(shade(C.light, 0.9), V); pillow(leaf, 0, 0.06, 0, 0.055, 0.07, 0.045, 4); braid.forEach((T, i) => { T.use(shade(C.light, 0.78), V); pillow(T, 0, i ? 0.035 : -0.035, 0, 0.085, 0.038, 0.035, 4, i ? -0.6 : 0.6); });
  along(0.15, 0.33, a => { spot(braid[0], a, 3.32, 0.33); spot(braid[1], a + 0.02, 3.32, 0.33); }); along(0.15, 0.1, a => spot(leaf, a, 5.95, 0.085)); along(0.52, 0.36, a => spot(crest(), a, 0, 0.34, D)); roll.use(shade(C.light, 0.56), V); for (const s of [-1, 1]) pillow(roll, s * 0.075, 6.3, 0, 0.065, 0.075, 0.075, 5); along(0.52, 0.36, a => spot(roll, a + 0.26 / r, 0, 0.35, D));
  // the women, the garland between them, tripods
  for (let i = 0; i < n; i++) {
    const a = (first - i * step) * RAD, c = cos(a), s = sin(a), o = { x: cx + (R - 0.01) * c, y: FOOT, z: cz + (R - 0.01) * s, turn: Math.atan2(c, s), col: C.light, dark: 0.55 }; set(D, 'bearer', { ...o, flip: !!(i & 1) }); A.at(o.x, FOOT, o.z, o.turn); veil(A); A.at();
    if (i + 1 < n || Math.abs(n * step - 360) < 0.5) { const b = a - step * RAD; swag(D, cx, cz, R, a - 0.52 / R, b + 0.52 / R); spot(tripod(), (a + b) / 2, FOOT, -0.005, D); }
  }
}
// A woman of the planter from afar.
function veil(G) { G.use(shade(C.light, 0.82), V); for (const [a, b, y0, y1, z] of [[0.36, 0.3, 0.02, 1.6, 0.3], [0.3, 0.12, 1.6, 2.4, 0.24]]) { G.quad(-a, y0, 0.01, 0, y0, z, 0, y1, z, -b, y1, 0.01); G.quad(0, y0, z, a, y0, 0.01, b, y1, 0.01, 0, y1, z); } }
// Garland of leaves hanging from hand to hand along the wall, with the fringed ends of the bands that tie it.
function swag(G, cx, cz, R, a, b) {
  const m = 9, n = 5, o = G.n; G.use(shade(C.light, 0.93), V); for (let i = 0; i <= m; i++) { const t = i / m, w = a + (b - a) * t, c = cos(w), s = sin(w), y = FOOT + 2.0 - 0.3 * sin(Math.PI * t), r = 0.115 + 0.03 * sin(Math.PI * t); for (let j = 0; j <= n; j++) { const e = Math.PI * (j / n - 0.5), odd = (i + j) & 1, k = r * (odd ? 1.13 : 0.96), q = k * cos(e) * 1.1; G.ao = j === 0 || j === n ? 70 : odd ? 127 : 90; G.v(cx + (R + q) * c, y + k * sin(e), cz + (R + q) * s, cos(e) * c, sin(e), cos(e) * s, t * 2, y); } } G.ao = 127;
  for (let i = 0; i < m; i++) for (let j = 0; j < n; j++) { const p = o + i * (n + 1) + j, q = p + n + 1; G.t(p, q, q + 1); G.t(p, q + 1, p + 1); }
  for (const w of [a, b]) { const c = cos(w), s = sin(w), T = blank(); T.use(shade(C.light, 0.95), V); T.box(-0.05, FOOT + 1.55, 0, 0.05, FOOT + 1.98, 0.05, 'kt'); T.box(-0.058, FOOT + 1.55, 0, 0.058, FOOT + 1.62, 0.062, 'k'); put(G, T, cx + R * c, 0, cz + R * s, s, -c); }
}
export function drumFar(G, cx, cz, r, { from = 360, to = 0, n = 7, first = 0, step = 360 / 7, seg = 16 } = {}) {
  const R = r - IN, o = { smooth: true, a0: from * RAD, a1: (2 * from - to) * RAD }, turn = P => G.lathe(cx, cz, P, seg, o); G.use(shade(C.base, 0.94), { sty: S.pfaBase, rough: 0.92 }); turn([[R + 0.3, 1.6], [R + 0.3, 3.4], [R, 3.47]]); G.use(C.light, W); turn([[R, 3.47], [R, 5.86], [R + 0.26, 6.2]]); G.use(shade(C.light, 0.58), V); turn([[R + 0.3, 6.24], [R + 0.3, 6.5]]); G.use(C.soil, { sty: S.pfaCast, rough: 0.97 }); turn([[R + 0.3, 6.5], [0, 6.46]]); for (let i = 0; i < n; i++) { const a = (first - i * step) * RAD, c = cos(a), s = sin(a); G.at(cx + R * c, FOOT, cz + R * s, Math.atan2(c, s)); veil(G); G.at(); }
}
