import { STY, plain } from '../../src/world/assets/landmarks/styles.js';
import { frame } from '../../src/world/assets/landmarks/parts.js';
import { letters, width } from '../../src/world/assets/landmarks/kit.js';

// The Camera Obscura ("Giant Camera") on the plaza of the Cliff House, 1946, dressed up as a camera in 1957. Sizes: laser scan of 2023 (body 6.05 by 6.9 m, roof at 20.4 m, point of the turret at 23.0 m) and two photographs whose cameras were solved on it (notes.md).
plain('coBoard', 'concrete', { joint: [0.2, 0, 0.012, 0.3], weather: [0.07, 0.22, 0.07, 0] });
plain('coShingle', 'ribbed', { joint: [0.17, 0.16, 0.014, 0.34], weather: [0.26, 0.12, 0.16, 0] });
const CO = frame(-8320.9, 2625.5, 70.4 * Math.PI / 180), { PI, cos, sin, round, atan } = Math; // +z looks to the road over the beach (the side with the name), +x to the plaza (the side with the doors)
const CREAM = 0xd9cda3, LIST = 0xcabf97, BLUE = 0x4a8fb8, BLACK = 0x1d1c1b, FOOT = 17.45, TOP = 20.4, x0 = -3.05, x1 = 3, zf = 3.35, zb = 3.55, rec = [1.72, 2.58], CUT = 5.8; // the front stands at z = zf, the back at z = -zb; recess of the door in the front; the corner towards the sea is cut off along x + z = -CUT, where the parapet of the plaza passes
const BANDS = [[18.79, 18.855, BLACK], [18.855, 19.06, BLUE], [19.06, 19.12, BLACK]], AT = [-0.42, 0], TW = 0.78, TURN = 77 * PI / 180; // the stripe; middle, half width and turn of the turret's pyramid (it turns by itself, so any direction is right)
const LEVEL = [[FOOT, zf - 0.32, zb - 0.32], [17.62, zf - 0.32, zb - 0.32], [18.08, zf, zb], [19.86, zf, zb], [TOP - 0.06, 2.62, 2.62]]; // height, half depth in front and behind
const q = (g, a, b, c, d, z) => g.quad(a, b, z, c, b, z, c, d, z, a, d, z, a, b, c, d);

function body(G) {
  const cream = o => G.use(CREAM, { sty: STY.paint, rough: 0.7, ...o }), dark = () => G.use(0x6f6853, { sty: STY.concrete, rough: 0.9 }), cut = b => [Math.max(x0, b - CUT), Math.min(b, CUT + x0)]; // where the cut begins on the back (x) and on the end wall (-z)
  CO(G); for (const [l, r] of [[x0, rec[0]], [rec[1], x1]]) { // the front: a slope at the foot, the wall with its stripe
    dark(); q(G, l, FOOT, r, 17.62, zf - 0.32); cream(); G.quad(l, 17.62, zf - 0.32, r, 17.62, zf - 0.32, r, 18.08, zf, l, 18.08, zf); q(G, l, 18.08, r, 18.79, zf); q(G, l, 19.12, r, 19.86, zf); for (const [y0, y1, c] of BANDS) { G.use(c, { sty: STY.paint, rough: 0.6 }); q(G, l, y0, r, y1, zf); } }
  cream(); G.quad(x0, 19.86, zf, x1, 19.86, zf, x1, TOP - 0.06, 2.62, x0, TOP - 0.06, 2.62);
  for (let i = 0; i + 1 < LEVEL.length; i++) { const [y, f, b] = LEVEL[i], [Y, g, c] = LEVEL[i + 1], [p, r] = cut(b), [P, R] = cut(c); // back, cut corner and the two ends
    if (i) cream(); else dark(); G.quad(x1, y, -b, p, y, -b, P, Y, -c, x1, Y, -c); if (r < b) { if (R < c) G.quad(p, y, -b, x0, y, -r, x0, Y, -R, P, Y, -c); else G.tri(p, y, -b, x0, y, -r, x0, Y, -c); }
    if (i) cream({ sty: STY.coBoard }); G.quad8(x0, y, -r, x0, y, f, x0, Y, g, x0, Y, -R, -r, y, f, y, g, Y, -R, Y); G.quad8(x1, y, f, x1, y, -b, x1, Y, -c, x1, Y, g, -f, y, b, y, c, Y, -g, Y); }
  CO(G); cream(); q(G, rec[0], FOOT, rec[1], 19.8, zf - 0.5); q(G, rec[0], 19.8, rec[1], 19.86, zf); G.quad(rec[0], 19.8, zf - 0.5, rec[1], 19.8, zf - 0.5, rec[1], 19.8, zf, rec[0], 19.8, zf); // the recess and its cheeks, round which the stripe runs
  for (const [x, s] of [[rec[0], 1], [rec[1], -1]]) for (const [y0, y1, c] of [[17.5, 18.79, CREAM], ...BANDS, [19.12, 19.8, CREAM]]) { G.use(c, { sty: STY.paint, rough: 0.65 }); s > 0 ? G.wall(x, zf, x, zf - 0.5, y0, y1) : G.wall(x, zf - 0.5, x, zf, y0, y1); }
  for (const [y0, y1, c] of BANDS) { G.use(c, { sty: STY.paint, rough: 0.6 }); q(G, rec[0], y0, rec[1], y1, zf - 0.494); }
  G.use(0x3b3a3a, { sty: STY.roof, rough: 0.95 }); G.box(x0 - 0.06, TOP - 0.06, -2.68, x1 + 0.06, TOP, 2.68);
}
function turret(G, near) {
  const seg = near ? 28 : 12; CO(G); G.use(CREAM, { sty: STY.coBoard, rough: 0.7 }); G.lathe(...AT, [[1.1, TOP - 0.05], [1.1, 21.98]], seg, { smooth: true }); G.use(0x2e2c2a, { sty: STY.concrete }); G.lathe(...AT, [[1.1, 21.98], [0, 21.99]], seg);
  G.use(BLUE, { sty: STY.coBoard, rough: 0.75 }); G.lathe(...AT, [[1.4, 21.02], [1.4, 21.42]], seg, { smooth: true }); G.use(0x6a4a35, { sty: STY.concrete, rough: 0.9 }); G.lathe(...AT, [[1.4, 21.42], [1.09, 21.38]], seg); G.lathe(...AT, [[1.09, 21.02], [1.4, 21.02]], seg);
  CO(G, ...AT, TURN); G.use(0x757060, { sty: STY.coShingle, rough: 0.95 }); const P = [[-TW, TW], [TW, TW], [TW, -TW], [-TW, -TW]]; for (let i = 0; i < 4; i++) { const a = P[i], b = P[(i + 1) % 4], n = G.n; G.tri(a[0], 21.97, a[1], b[0], 21.97, b[1], 0, 23, 0); G.U.set([0, 0, 2 * TW, 0, TW, 1.29], n * 2); }
}
function name(F, z) { // GIANT CAMERA: the last letter is a solid triangle
  F.use(BLACK, { sty: STY.paint, rough: 0.6 }); const h = 0.345, y = 19.235, put = (text, a, b) => letters(F, text, a, y, z, h, { t: 0.21, d: 0, a: 0, wide: (b - a) / width(text, h) }); put('GIANT', -2.35, -0.86); put('CAMER', -0.55, 1); F.quad(1.04, y, z, 1.33, y, z, 1.21, y + h, z, 1.16, y + h, z);
}
const slope = (u, v, e) => [u, 21.97 + v + e * 0.6, TW * (1 - v / 1.03) + e * 0.8]; // a place on the front face of the pyramid: u from its middle, v above its foot, e in front of it

function details(ctx) {
  const F = ctx.geo(); CO(F); name(F, zf + 0.012);
  const list = (x, y, z, X, Y, Z) => F.box(x, y, z, X, Y, Z, 'k'), d = zf - 0.49, [l, r] = rec; F.use(LIST, { sty: STY.paint, rough: 0.7 }); list(x0, 19.84, zf, x1, 19.88, zf + 0.02); list(l + 0.03, 17.62, d, l + 0.09, 19.7, d + 0.04); list(r - 0.09, 17.62, d, r - 0.03, 19.7, d + 0.04); list(l + 0.09, 19.64, d, r - 0.09, 19.7, d + 0.04);
  F.use(0x8d8a80, { sty: STY.smooth, rough: 0.35 }); F.lathe(l + 0.16, d + 0.05, [[0, 18.68], [0.035, 18.69], [0.035, 18.75], [0, 18.76]], 8); F.use(0xd8d5c9, { sty: STY.paint }); list(2.02, 18.89, d + 0.005, 2.34, 19.02, d + 0.02); F.use(BLACK, { sty: STY.paint }); letters(F, 'EXIT', 2.18, 18.92, d + 0.023, 0.07, { t: 0.2, d: 0 });
  // the end with the doors: two leaves of boards with battens
  CO(F, x1, 0, PI / 2); for (const [a, b] of [[-1.3, -0.16], [-0.12, 1.02]]) { F.use(0xd2c69d, { sty: STY.coBoard, rough: 0.7 }); list(a, 17.62, 0, b, 19.72, 0.06); F.use(LIST, { sty: STY.paint, rough: 0.7 }); for (const y of [17.75, 18.6, 19.5]) list(a + 0.14, y, 0.06, b - 0.14, y + 0.11, 0.085); for (const x of [a + 0.04, b - 0.14]) list(x, 17.7, 0.06, x + 0.1, 19.66, 0.085); }
  // two "film knobs": toothed discs
  for (const x of [-2.78, 1.9]) { CO(F, x1, -x, PI / 2); F.use(BLACK, { sty: STY.paint, rough: 0.55 }); const n = 30, y = 19.03, T = 0.2, at = (i, k) => { const a = i / n * 2 * PI; return [k * cos(a), y + k * sin(a)]; }, side = (a, b) => F.quad(b[0], b[1], 0, a[0], a[1], 0, a[0], a[1], T, b[0], b[1], T); for (let i = 0; i < n; i++) { const a = at(i, 0.46), b = at(i + 0.55, 0.46), c = at(i + 0.55, 0.425), e = at(i + 1, 0.425), f = at(i + 1, 0.46); side(b, a); side(c, b); side(e, c); side(f, e); F.tri(0, y, T, ...a, T, ...b, T); F.tri(0, y, T, ...c, T, ...e, T); } }
  // the leaning board with the name in a pale frame, on a housing on the roof's edge
  CO(F, x1, 0, PI / 2); const z = y => 0.42 - (y - 19.88) * 0.2, S = [[-1.5, 19.88], [1, 19.88], [0.88, 20.92], [-1.38, 20.92]].map(([x, y]) => [x, y, z(y)]); F.use(BLACK, { sty: STY.paint, rough: 0.6 }); F.quad(...S[0], ...S[1], ...S[2], ...S[3]); F.use(LIST, { sty: STY.paint, rough: 0.7 }); for (let i = 0; i < 4; i++) { const a = S[i], b = S[(i + 1) % 4], to = p => { const y = 20.4 + (p[1] - 20.4) * 0.92; return [-0.25 + (p[0] + 0.25) * 0.965, y, z(y) + 0.02]; }, up = p => [p[0], p[1], p[2] + 0.02]; F.quad(...up(a), ...up(b), ...to(b), ...to(a)); }
  F.use(0x2a2927, { sty: STY.concrete }); F.quad(...S[3], ...S[2], S[2][0], TOP, -0.4, S[3][0], TOP, -0.4); F.tri(...S[1], S[1][0], TOP, -0.4, ...S[2]); F.tri(S[0][0], TOP, -0.4, ...S[0], ...S[3]); F.quad(S[0][0], 19.88, 0, S[1][0], 19.88, 0, ...S[1], ...S[0]);
  const N = ctx.geo(), lean = atan(0.2), nx = cos(lean) * cos(CO.r), nz = -cos(lean) * sin(CO.r), ny = sin(lean), nor = (round(nx * 127) & 255) | ((round(ny * 127) & 255) << 8) | ((round(nz * 127) & 255) << 16); N.use(0xd9d6cb, { sty: STY.paint, rough: 0.7 }); for (const [text, y, h, w] of [['CAMERA OBSCURA', 20.52, 0.2, 0.8], ['AND', 20.33, 0.1, 0.9], ['HOLOGRAPH  GALLERY', 20.05, 0.15, 0.8]]) letters(N, text, 0, y, 0, h, { t: 0.13, d: 0, wide: w });
  for (let i = 0; i < N.n; i++) { const y = N.P[i * 3 + 1]; N.P.set(CO.w(x1 + z(y) + 0.008, y, 0.25 - N.P[i * 3]), i * 3); N.N[i] = ((N.N[i] & 0xff000000) | nor) >>> 0; }
  // the eye with its mirror on the side of the sea, and patches where the shingles were renewed
  CO(F, ...AT, TURN + PI); F.use(0x141414, { sty: STY.smooth, rough: 0.2 }); const o = F.n; F.v(...slope(0, 0.4, 0.02), 0, 0.6, 0.8, 0, 0); for (let i = 0; i <= 20; i++) { const a = i / 20 * 2 * PI; F.v(...slope(0.21 * cos(a), 0.4 + 0.17 * sin(a), 0.02), 0, 0.6, 0.8, 0, 0); if (i) F.t(o, o + i, o + i + 1); } F.use(0x57536a, { sty: STY.glass, rough: 0.1 }); F.quad(...slope(-0.12, 0.33, 0.03), ...slope(0.12, 0.33, 0.03), ...slope(0.12, 0.46, 0.09), ...slope(-0.12, 0.46, 0.09));
  for (const [k, L] of [[0, [[-0.42, 0.18, 0.2, 0.12], [0.1, 0.42, 0.16, 0.1]]], [1, [[-0.1, 0.62, 0.14, 0.1], [0.2, 0.12, 0.24, 0.1]]], [3, [[-0.3, 0.3, 0.2, 0.12]]]]) { CO(F, ...AT, TURN + k * PI / 2); F.use(0x4f7562, { sty: STY.coShingle, rough: 0.95 }); for (const [u, v, w, h] of L) F.quad(...slope(u, v, 0.012), ...slope(u + w, v, 0.012), ...slope(u + w, v + h, 0.012), ...slope(u, v + h, 0.012), u, v, u + w, v + h * 1.24); }
  ctx.put('letters, doors, knobs', F, { feature: 0.03 }); ctx.put('name board', N, { feature: 0.02 });
}

export default (ctx, near) => {
  const G = ctx.geo(); body(G); turret(G, near); ctx.put('body', G); if (near) return details(ctx);
  const L = ctx.geo(); CO(L); L.use(BLACK, { sty: STY.paint, rough: 0.6 }); L.box(x1, 19.88, -1, x1 + 0.3, 20.9, 1.5, 'l'); for (const z of [2.78, -1.9]) L.box(x1, 18.63, z - 0.41, x1 + 0.2, 19.43, z + 0.41, 'l'); name(L, zf + 0.012); ctx.put('signs from afar', L);
};
