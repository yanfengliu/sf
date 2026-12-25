import { C, FACETS, M, STY, X, Z, along, axes, face, of, strip } from './plan.js';
import { ccw } from '../../../src/world/assets/landmarks/mesh.js';
import { letters } from '../../../src/world/assets/landmarks/kit.js';
import { deck } from './bowl.js';
import { foul } from './water.js';

// The field: track, mown grass, dirt, mound, bases, chalk; round it the walls, the low rows with their counter and the two dugouts. The laser finds the grass at 3.65; it lies at 3.78 here, because the ground of the city runs through the first rows otherwise.
export const Y = 3.77, PLATE = [-52.25, 26.5]; const MOW = axes(...PLATE, -84), S2 = Math.SQRT1_2; // MOW: the stripes run from the plate to centre field
const bl = (a, b) => [(a - b) * S2, -(a + b) * S2]; // metres from the plate along the line of first base and along that of third base, in the axes of the stripes
const own = ([x, z]) => { const c = Math.cos(MOW.r), s = Math.sin(MOW.r), a = x - PLATE[0], b = z - PLATE[1]; return [a * c - b * s, a * s + b * c]; };
const arc = (cx, cz, r, a0, a1, n) => Array.from({ length: n + 1 }, (_, i) => { const a = (a0 + (a1 - a0) * i / n) * Math.PI / 180; return [cx + r * Math.cos(a), cz + r * Math.sin(a)]; });
const at = (i, u, d) => of(FACETS[i].f, -u, d), corner = (i, d) => of(FACETS[i].f, FACETS[i].r(d), d);

// The grass, corner by corner (from the photograph out of the airship, set into the survey over five known points), and the edge of the track along all walls.
const GRASS = n => [...arc(...PLATE, 10.6, -118, -218.8, n), [-56.4, 35.3], [-42.4, 44.7], [-25.1, 56.8], [-16.7, 62.7], [-4.5, 71.9], [3.3, 73.6], [7.5, 73.2], [16.2, 81], [19.9, 79.9], [45.1, 67.6], [46.8, 63.2], [65, 54.4], [62.3, 28.5], [61.5, 20.7], [59.8, -4.8], [17.6, -47], [16.2, -48.2], [13.5, -48.6], [10.9, -47.2], [0.7, -36.4], [-9.5, -29.3], [-13.4, -26.4], [-25.6, -14.3], [-43.2, 3.8], [-51.4, 12.3]];
const TRACK = () => [[11.7, -53.7], [16.9, -54.3], [20.3, -51.4], [64.6, -7.6], [66.5, 20.4], [67.3, 28.2], [69.7, 50], [70.3, 57.4], [50.4, 67.1], [49.2, 71.5], [17.3, 87.1], [11.4, 81.7], [4.9, 76.3], [-10.9, 74.7], at(13, 57.1, 53.2), at(13, 57, 54.3), at(13, 33.6, 54.3), at(13, 33.5, 53.4), at(13, 15.5, 53.4), at(13, 15.4, 54.3), ...[13, 12, 11, 10, 9, 8, 7, 6, 5, 4].map(i => corner(i, 54.3)), at(3, 44.5, 54.3), at(3, 44.4, 53.4), at(3, 26.6, 53.4), at(3, 26.5, 54.3), corner(3, 54.3), at(2, 68.6, 53.2), [0, -39.8], [5.1, -44.3], [9.1, -50.1]];

export function field(ctx, near) {
  const G = ctx.geo(), D = ctx.geo(), T = ctx.thin(), S = near ? { flat: ctx.geo(), rows: ctx.geo() } : { flat: G }; ground(near, G, D, T); edge(near, G, D, S, T);
  // Metres and feet from the plate as they stand on the wall: what the survey gives between the plate and the wall agrees with every one of them within four feet.
  if (near) for (const [n, p, q, x, y] of [[339, [20.3, -51.3], [64.6, -7.4], 2.2, 5], [354, [20.3, -51.3], [64.6, -7.4], 25, 5], [399, [20.3, -51.3], [64.6, -7.4], 60.4, 5], [391, [64.4, -7.5], [66.4, 20.4], 14, 5], [415, [67.2, 28.2], [69.6, 50], 20.4, 5], [365, [50.34, 66.97], [49.05, 71.16], 2.2, 4.6], [309, [20, 85.3], [17, 86.73], 1.6, 4.6]]) { along(p, q).f(D); D.use(0xd8d2b4, { sty: STY.paint, rough: 0.6 }); letters(D, `${n}`, x, y, 0.17, 0.72, { d: 0.02, t: 0.18 }); }
  foul(ctx, near, G, T, [X + 14.2, 0, Z - 53.55], -0.6, 3.7, 31, 31); ctx.put('field', G); if (near) { ctx.put('field, small', D, { feature: 0.06 }); ctx.put('field, rows from afar', S.flat, { until: 8 }); ctx.put('field, rows', S.rows, { feature: 0.1 }); } ctx.wires('field', T, { round: true });
}

function ground(near, G, D, T) {
  const flat = (g, P, y) => { MOW(g); g.cap2(ccw(P), y); }, n = (a, b) => near ? a : b;
  M.track(G); flat(G, TRACK().map(own), Y); G.use(C.grass, { sty: STY.opMow, rough: 0.95 }); flat(G, GRASS(n(14, 5)).map(own), Y + 0.015);
  // Dirt: a sector round the mound with the lanes to first and third base; the inner grass on top of it, cut out round the bases; the circle of the plate.
  const R = 28.96, w = 1.45, [, m] = bl(18.44 * S2, 18.44 * S2), e = (() => { const c = 18.44 * S2, h = c + w; return c + Math.sqrt(R * R - h * h); })(), [x1, z1] = bl(e, -w), t = Math.atan2(z1 - m, x1) * 180 / Math.PI; M.dirt(G); flat(G, [bl(-w, -w), bl(e, -w), ...arc(0, m, R, t, -180 - t, n(32, 8)).slice(1, -1), bl(-w, e)], Y + 0.03);
  const inner = [[0.25, 0.25], [25.4, 0.25], [26, 3.4], [27.1, 5.1], [27.3, 23.6], [25.35, 25.35]]; G.use(C.grass, { sty: STY.opMow, rough: 0.95 }); flat(G, [...inner, ...inner.slice(1, 5).reverse().map(([a, b]) => [b, a])].map(([a, b]) => bl(a, b)), Y + 0.045);
  M.dirt(G, 0.98); flat(G, arc(0, 0, 4.1, 0, -360, n(32, 10)).slice(1), Y + 0.06); G.lathe(0, m + 0.46, near ? [[2.85, Y + 0.05], [2, Y + 0.14], [1.2, Y + 0.25], [0.65, Y + 0.28], [0, Y + 0.28]] : [[2.85, Y + 0.05], [0, Y + 0.28]], n(24, 8), { smooth: true });
  const line = (p, q, w = 0.1, y = Y + 0.065) => { const l = Math.hypot(q[0] - p[0], q[1] - p[1]), a = (q[0] - p[0]) / l * w / 2, c = (q[1] - p[1]) / l * w / 2; D.quad(p[0] + c, y, p[1] - a, p[0] - c, y, p[1] + a, q[0] - c, y, q[1] + a, q[0] + c, y, q[1] - a); }, up = v => MOW.w(v[0], Y + 0.02, v[1]);
  T.use(0xd4d2c8, 1); for (const [p, q] of [[bl(2, 0), bl(92.2, 0)], [bl(0, 2), bl(0, 102.5)]]) T.seg(...up(p), ...up(q), 0.05); if (!near) return;
  // Chalk: foul lines, lane of the runner, boxes of batters, catcher and coaches; bags, plate and rubber; circles of the next batter.
  MOW(D); D.use(0xd8d7ce, { sty: STY.smooth, rough: 0.9 }); line(bl(1.75, 0), bl(92.6, 0)); line(bl(0, 1.75), bl(0, 102.8)); line(bl(13.7, -0.914), bl(27.4, -0.914)); line(bl(13.7, -0.96), bl(13.7, -0.05));
  for (const s of [-1, 1]) { const q = [[0.37, 0.7], [1.59, 0.7], [1.59, -1.13], [0.37, -1.13]].map(([x, z]) => [s * x, z]); for (let i = 0; i < 4; i++) line(q[i], q[(i + 1) % 4], 0.08); line([s * 0.55, 0.75], [s * 0.55, 2.44], 0.08); } line([-0.6, 2.44], [0.6, 2.44], 0.08); for (let i = 0; i < 20; i++) { const [p, q] = arc(0, 0, 4.03, -24.3 + i * 228.6 / 20, -24.3 + (i + 1) * 228.6 / 20, 1); line(p, q, 0.08); }
  for (const f of [(a, b) => bl(a, -b), (a, b) => bl(b * -1, a)]) { line(f(21.3, 4.57), f(27.4, 4.57)); line(f(21.3, 4.57), f(21.3, 7.6)); line(f(27.4, 4.57), f(27.4, 7.6)); }
  M.white(D); flat(D, [[-0.216, -0.43], [0.216, -0.43], [0.216, -0.216], [0, 0], [-0.216, -0.216]], Y + 0.075); D.box(-0.3, Y + 0.27, m - 0.08, 0.3, Y + 0.31, m + 0.08, ''); for (const [a, b] of [[27.24, 0.19], [27.43, 27.43], [0.19, 27.24]]) { const [x, z] = bl(a, b), o = MOW.w(x, 0, z); D.at(o[0], 0, o[2], MOW.r + Math.PI / 4); D.box(-0.19, Y, -0.19, 0.19, Y + 0.13, 0.19, 'b'); }
  for (const p of [at(3, 53, 57), at(12, 9, 58)]) { MOW(D); const [x, z] = own(p); D.use(0x2c2f2e, { sty: STY.dark, rough: 0.9 }); flat(D, arc(x, z, 0.85, 0, -360, 20).slice(1), Y + 0.025); }
}

// Between the first rows and the grass. All in the axes of a facet: d metres from the edge of the roof.
function edge(near, G, D, S, T) {
  const [F2, F3, F13] = [2, 3, 13].map(i => FACETS[i]), back = { back: true };
  // A rail of dark steel along a line at d, from side to side.
  const rail = (F, d, l, r, y0, y1) => { if (!near) return; F.f(D); M.rack(D); const n = Math.max(1, Math.round((r - l) / 1.9)); for (let i = 0; i <= n; i++) D.cbox(l + 0.04 + (r - l - 0.08) * i / n, (y0 + y1) / 2, d, 0.05, y1 - y0, 0.05, 'tb'); for (const [y, h] of [[y1, 0.07], [y0 + (y1 - y0) * 0.42, 0.04]]) D.box(l, y - h, d - 0.035, r, y, d + 0.035, 'lr'); };
  const padded = F => { M.wall(G, 1.15); };
  // Walkway and padded wall.
  const wall = (F, l, r, y = 3.75) => { const o = { l, r }; M.slab(G, 0.6); strip(G, F, [52.8, y], [49.4, y], o); padded(); strip(G, F, [52.8, y - 0.05], [52.8, 4.45], { ...o, ...back }); strip(G, F, [53.3, 2.9], [53.3, 4.38], o); M.wall(G, 1.7); strip(G, F, [53.3, 4.38], [53.3, 4.45], o); strip(G, F, [53.3, 4.45], [52.8, 4.45], o); };
  // A pale counter behind the walkway, two rows lower than the counter, a brick curb with a rail.
  const well = (F, l, r, d, y1) => {
    const o = { l, r }, a = Math.max(...[51, 54].map(v => typeof l === 'function' ? l(v) : l)), b = Math.min(...[51, 54].map(v => typeof r === 'function' ? r(v) : r)); M.slab(G, 0.7); strip(G, F, [51.4, 3.72], [d - 0.05, 3.72], o); if (y1 > 3.8) { M.step(G); strip(G, F, [d, 3.6], [d, y1], o); }
    M.brick(G, 0.9); strip(G, F, [51.95, 3.4], [51.95, near ? 4.44 : 4.52], o); G.use(0xb3a68f, { sty: STY.timber, rough: 0.7 }); strip(G, F, [52, 4.52], [51.35, 4.52], o); if (near) { strip(G, F, [52, 4.44], [52, 4.52], o); M.wall(G); strip(G, F, [51.4, 3.65], [51.4, 4.52], { ...o, ...back }); } M.slab(G, 0.7); strip(G, F, [54.16, 3.5], [51.95, 3.5], o);
    M.brick(G, 0.9); strip(G, F, [54.4, 2.9], [54.4, near ? 3.96 : 4.02], o); if (near) strip(G, F, [54.16, 3.4], [54.16, 4.02], { ...o, ...back }); M.stone(G, 0.85); if (near) strip(G, F, [54.4, 3.96], [54.4, 4.02], o); strip(G, F, [54.4, 4.02], [54.16, 4.02], o); if (near) deck(S, F, [53.9, 3.52], [52.2, 3.68], 2, [], o); rail(F, 54.28, a, b, 4, 4.68);
  };
  const dugout = (F, u0, u1, y) => {
    const l = -u1, r = -u0, o = { l, r }, side = (x, s, P) => { F.f(G); face(G, (s > 0 ? P : P.slice().reverse()).map(([d, h]) => [x, h, d])); }; M.slab(G); strip(G, F, [47.4, 4.2], [47.7, 5.1], { ...o, ...back }); M.steel(G, 1.35); strip(G, F, [50, 4.86], [50, 5.1], o); G.use(0x272f36, { sty: STY.panel, rough: 0.6 }); strip(G, F, [50, 5.1], [47.7, 5.1], o); if (near) { M.slab(G, 1.15); const q = 0.12; F.f(G); for (const [a, b, c, e] of [[l + 0.1, r - 0.1, 49.86, 49.98], [l + 0.1, r - 0.1, 47.76, 47.88], [l + 0.1, l + 0.1 + q, 47.88, 49.86], [r - 0.1 - q, r - 0.1, 47.88, 49.86]]) G.quad(a, 5.108, e, b, 5.108, e, b, 5.108, c, a, 5.108, c); }
    M.shade(G, 0.5); strip(G, F, [50, 4.86], [47.7, 4.86], { ...o, ...back }); M.wall(G, 0.7); strip(G, F, [48.1, y], [48.1, 4.86], o); M.black(G, 1.3); strip(G, F, [52.2, y], [48.1, y], o); M.slab(G, 0.6); strip(G, F, [52.2, y], [52.2, 3.45], { ...o, ...back }); strip(G, F, [53.3, 3.45], [52.2, 3.45], o); strip(G, F, [53.3, 3.4], [53.3, 3.95], { ...o, ...back }); M.wall(G, 1.15); strip(G, F, [53.5, 2.9], [53.5, 3.95], o); strip(G, F, [53.5, 3.95], [53.3, 3.95], o);
    M.wall(G, 0.9); side(l, 1, [[53.5, y], [48.1, y], [48.1, 4.86], [50, 4.86], [51.4, 4.52], [52, 4.52], [53.5, 4.02]]); side(r, -1, [[53.5, y], [48.1, y], [48.1, 4.86], [50, 4.86], [51.4, 4.52], [52, 4.52], [53.5, 4.02]]); M.steel(G, 1.35); side(l, -1, [[50, 4.4], [47.5, 4.4], [47.7, 5.1], [50, 5.1]]); side(r, 1, [[50, 4.4], [47.5, 4.4], [47.7, 5.1], [50, 5.1]]);
    if (!near) return; F.f(D); G.use(0x5f4a35, { sty: STY.timber, rough: 0.7 }); F.f(G); G.box(l + 0.4, y + 0.4, 48.5, r - 0.4, y + 0.46, 49, ''); G.box(l + 0.4, y + 0.55, 48.4, r - 0.4, y + 0.95, 48.46, ''); G.box(l + 0.4, y, 48.6, r - 0.4, y + 0.4, 48.66, 'b'); M.steel(D); for (let k = 1; k < 6; k++) D.cbox(l + (r - l) * k / 6, (y + 4.86) / 2, 49.85, 0.12, 4.86 - y, 0.12, 'tb'); rail(F, 53.4, l, r, 3.93, 4.68); M.wall(D, 1.1); D.box(l + 1.5, 4.6, 53.34, r - 1.5, 4.76, 53.46, '');
  };
  // From the corner in left field round the plate to the corner in right field.
  wall(F2, -68.65, -34, 3.9); const poly = (P, y, tops) => { for (let i = 0; i + 1 < P.length; i++) { const s = along(P[i], P[i + 1]), h = tops?.[i] ?? 4.45; s.f(G); padded(); G.wall(0, 0, s.L, 0, 2.9, h); M.wall(G, 1.7); G.quad(0, h, 0, s.L, h, 0, s.L, h, -0.5, 0, h, -0.5); padded(); G.quad(s.L, y, -0.5, 0, y, -0.5, 0, h, -0.5, s.L, h, -0.5); } };
  const W = [at(2, 34, 53.3), [5.2, -44.4], [9.2, -50.2], [11.8, -53.7], [16.9, -54.3]]; poly(W, 3.8, [4.45, 4.45, 4.9, 5.9]); G.at(X, 0, Z); M.slab(G, 0.6); G.cap2(ccw([at(2, 34, 52.8), [4.9, -44.8], [8.8, -50.4], [11.4, -53.6], [7, -54.5], [2, -47], at(2, 34, 49)]), 3.9);
  well(F3, -26.6, F3.r, 50.5, 3.73); dugout(F3, 26.6, 44.4, 3); well(F3, F3.l, -44.4, 50.5, 3.73);
  for (const i of [4, 5, 6, 10, 11, 12]) { const F = FACETS[i]; well(F, F.l, F.r, 48.8, 4.08); }
  for (const i of [7, 8, 9]) { const F = FACETS[i], o = {}; M.slab(G, 0.7); strip(G, F, [53.85, 3.72], [48.75, 3.72], o); M.step(G); strip(G, F, [48.8, 3.6], [48.8, 4.08], o); G.use(0xb3a68f, { sty: STY.timber, rough: 0.7 }); strip(G, F, [50.35, 4.76], [49.75, 4.76], o); M.brick(G, 0.9); strip(G, F, [50.3, 3.6], [50.3, 4.76], o); strip(G, F, [54.4, 2.9], [54.4, near ? 4.36 : 4.45], o); M.stone(G, 0.85); strip(G, F, [54.4, 4.45], [53.85, 4.45], o); if (near) { strip(G, F, [54.4, 4.36], [54.4, 4.45], o); M.brick(G, 0.8); strip(G, F, [53.85, 3.7], [53.85, 4.45], back); M.wall(G); strip(G, F, [49.8, 3.7], [49.8, 4.76], back); } if (near) deck(S, F, [53.3, 3.74], [50.8, 3.9], 3, [], o); }
  well(F13, -15.4, F13.r, 50.5, 3.73); dugout(F13, 15.4, 33.6, 3.3); well(F13, -57, -33.6, 50.5, 3.73); wall(F13, -67.7, -57); const E = [[17.3, 87], [11.5, 81.6], [5, 76.2], at(13, 67.7, 53.3)]; poly(E, 3.7); G.at(X, 0, Z); M.slab(G, 0.6); G.cap2(ccw([[17, 87.6], [11.2, 82], [4.8, 76.7], at(13, 67.7, 52.8), at(13, 69, 50.2), [5, 78.6], [11, 84.4], [12.3, 89.6]]), 3.73);
  // Poles that carry the nets, with a rope from top to top.
  const net = P => { if (near) for (let i = 0; i < P.length; i++) { T.use(0x2a2f2e, 1); T.seg(X + P[i][0], 3.7, Z + P[i][1], X + P[i][0], 11.4, Z + P[i][1], 0.06); if (i) { T.use(0x3a3f3d, 0.8); T.seg(X + P[i - 1][0], 11.3, Z + P[i - 1][1], X + P[i][0], 11.3, Z + P[i][1], 0.012); } } }; net([at(2, 40, 53.05), at(3, 6, 54.28), at(3, 26.5, 54.28), at(3, 44.5, 54.28), at(5, 6.4, 54.28)]); net([at(11, 5.8, 54.28), at(13, 15.3, 54.28), at(13, 33.7, 54.28), at(13, 55, 54.28), at(13, 67, 53.05)]);
}
