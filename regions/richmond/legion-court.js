import { mould, pierce, dentils, letters, arc, ribbon, shift } from '../../src/world/assets/landmarks/kit.js';
import { ashlar, holed, squares, stamp, once, tint, rnd, atticBase, shaft, ionicCapital, ionicBlock, corinthianCapital, baluster, garland, coil, spiral } from './kit.js';
import { STY, C, Y, SIDEROW, FRONTROW, BACKROW, CORNICE } from './legion-stone.js';

// Court of honour: floors, the colonnades with their balustrades, the portico before the main door, the glass pyramid and the Thinker's pedestal. Right half (x > 0) at rest unless a function says otherwise.
const U = 15.48, PI2 = Math.PI / 2, down = (G, x0, x1, z0, z1, y) => G.quad(x0, y, z0, x1, y, z0, x1, y, z1, x0, y, z1, x0, z0, x1, z1), up = (G, x0, x1, z0, z1, y) => G.quad(x0, y, z1, x1, y, z1, x1, y, z0, x0, y, z0, x0, z0, x1, z1);

// ---- floors ----
export function floors(G, near) {
  G.use(C.pave, { sty: STY.lhPave, seed: 101, rough: 0.8 }); up(G, 14.9, 17.92, 6.36, 46.66, Y.floor); up(G, 4.95, 17.92, 46.66, 50.45, Y.floor); up(G, 5.72, 17.92, 3.42, 6.36, Y.floor); up(G, 0, 6.3, 6.2, 11.45, Y.floor); { const y = z => 116.6 - 0.28 * (z - 46.5) / 4.18, q = (a, b, c, d) => G.quad(a, y(d), d, b, y(d), d, b, y(c), c, a, y(c), c, a, c, b, d); q(0, 2.135, 46.5, 50.68); q(2.135, 3.12, 47.5, 49.73); }
  G.use(0xa6a196, { sty: STY.lhStain, seed: 102 }); G.wall(14.9, 6.36, 14.9, 46.66, 116.2, Y.floor); G.wall(14.9, 46.66, 4.95, 46.66, 116.2, Y.floor); G.wall(6.3, 6.36, 14.9, 6.36, 116.2, Y.floor); G.wall(0, 11.45, 6.3, 11.45, 116.2, Y.floor); G.wall(6.3, 11.45, 6.3, 6.36, 116.2, Y.floor);
  G.use(0x7b776b, { sty: STY.lhStain, seed: 103 }); G.wall(4.95, 50.45, 18.1, 50.45, Y.foot, 116.68); G.use(0x908b7e, { sty: STY.lhStain, seed: 104 }); G.box(4.95, 116.67, 50.3, 18.1, Y.floor, 50.48, 'kb');
}
// Slabs of the court, whole: strips 0.8 m wide at 45 degrees, squares and doubles in turn, their joints shifted by half a stone from strip to strip; round the pyramid two strips run along its curb. Module and pattern from a photograph laid flat.
const M = 0.8, M0 = 0.42;
export function paving(G, near) {
  const x0 = -14.9, x1 = 14.9, z0 = 6.36, z1 = 46.6, y = Y.court, k = Math.SQRT1_2, uv = (x, z) => [(x + z) * k - M0, (z - x) * k - M0]; G.use(C.pave, { sty: STY.lhPave, seed: 105, rough: 0.85 }); const S = G.C;
  if (!near) { G.quad8(x0, y, z1, x1, y, z1, x1, y, z0, x0, y, z0, ...uv(x0, z1), ...uv(x1, z1), ...uv(x1, z0), ...uv(x0, z0)); return; }
  const clip = (P, a, c, s) => { const O = []; for (let i = 0; i < P.length; i++) { const p = P[i], q = P[(i + 1) % P.length], u = (p[a] - c) * s, v = (q[a] - c) * s; if (u >= 0) O.push(p); if (u * v < 0) { const t = u / (u - v); O.push(p.map((e, n) => e + (q[n] - e) * t)); } } return O; };
  // dust and dirt stay along the kerbs, at the piers of the gateway and round the Thinker's slab
  const calm = (x, z) => { const e = Math.min(x1 - Math.abs(x), z - z0, z1 - z, Math.hypot(Math.max(0, Math.abs(x) - 1.36), Math.max(0, Math.abs(z - 36) - 1.36))), t = Math.min(1, Math.max(0, e) / 0.75); return Math.round(127 * (0.5 + 0.5 * t * (2 - t))); };
  // a stone between two joints each way, p across and q along its strip; the joints of the style lie at its edges
  const slab = (p0, p1, q0, q1, tone) => { const u = Math.min(M, p1 - p0), v = Math.min(M, q1 - q0); let P = [[p0, q0, 0, 0], [p0, q1, 0, v], [p1, q1, u, v], [p1, q0, u, 0]].map(([p, q, a, b]) => [(p - q) * k, (p + q) * k, a, b]); P = clip(clip(clip(clip(P, 0, x0, 1), 0, x1, -1), 1, z0, 1), 1, z1, -1); if (P.length < 3) return; let a = 0; for (let i = 0; i < P.length; i++) { const c = P[i], d = P[(i + 1) % P.length]; a += c[0] * d[1] - d[0] * c[1]; } if (Math.abs(a) < 0.01) return; G.C = tint(S, tone); const o = G.n; for (const [x, z, c, d] of P) { G.ao = calm(x, z); G.v(x, y, z, 0, 1, 0, c, d); } for (let i = 1; i + 1 < P.length; i++) a > 0 ? G.t(o, o + i + 1, o + i) : G.t(o, o + i, o + i + 1); };
  const strip = (i, q0, q1, turned) => { let j = q0, n = 0; while (j < q1 - 1e-6) { const r = rnd(i, Math.round(j * 2), 5 + turned), l = Math.min(q1 - j, n || (i & 1) === 0 ? (r < 0.42 ? 2 : 1) : 0.5), a = M0 + M * i, b = M0 + M * j, e = 0.94 + 0.12 * rnd(i, Math.round(j * 2), 9), t = e * (rnd(i, Math.round(j * 2), 11) > 0.94 ? 0.9 : 1); turned ? slab(b, b + M * l, a, a + M, t) : slab(a, a + M, b, b + M * l, t); j += l; n++; } };
  // p and q in modules: the pyramid's curb covers 14 to 22 both ways
  for (let i = -9; i < 55; i++) { if (i >= 12 && i < 24) { strip(i, -9, 12, 0); strip(i, 24, 55, 0); } else strip(i, -9, 55, 0); }
  for (const i of [12, 13, 22, 23]) strip(i, 12, 24, 1); for (const i of [12, 13, 22, 23]) strip(i, 14, 22, 0); G.C = S; G.ao = 127;
}
// Leaves of the eucalyptus trees in the park: blown together along the kerbs and at the Thinker's slab, a few all over the floor.
export function leaves(G) {
  const T = [0x6b5533, 0x7d6a44, 0x57533a, 0x6f4a2f, 0x877a58, 0x4d4029]; let i = 0; G.at();
  const leaf = (x, z, y = Y.court) => { const r = n => rnd(i, n, 77), a = r(1) * 6.283, l = 0.04 + 0.045 * r(2), w = 0.007 + 0.006 * r(3), h = 0.003 + 0.02 * r(4) * r(4), b = (r(5) - 0.5) * 0.5 * l, c = Math.cos(a), s = Math.sin(a), at = (u, v, q) => [x + u * c - v * s, y + 0.003 + q, z + u * s + v * c]; i++; G.use(tint(T[i % 6], 0.8 + 0.4 * r(6)), { sty: STY.paint, rough: 0.62, seed: i }); const A = at(-l, 2.2 * b, h), B = at(-0.3 * l, 0.2 * b - w, 0), D = at(-0.3 * l, 0.2 * b + w, 0.002), E = at(0.4 * l, 0.35 * b - w * 0.8, 0), F = at(0.4 * l, 0.35 * b + w * 0.8, 0.002), K = at(l, 2 * b, h * 0.7); G.tri(...A, ...D, ...B); G.quad(...B, ...D, ...F, ...E); G.tri(...E, ...F, ...K); };
  const q = n => rnd(i, n, 41), near = n => q(n) ** 2 * 0.55 + 0.02; for (let k = 0; k < 90; k++) { const e = k % 2 ? 1 : -1; leaf(e * (14.88 - near(1)), 8 + 38 * q(2)); } for (let k = 0; k < 70; k++) { const e = k % 2 ? 1 : -1; leaf(e * (5.1 + 9.6 * q(1)), 46.58 - near(2)); }
  for (let k = 0; k < 46; k++) { const a = 1.38 + near(1), b = (q(2) * 2 - 1) * 1.6; k % 4 === 0 ? leaf(a, 36 + b) : k % 4 === 1 ? leaf(-a, 36 + b) : k % 4 === 2 ? leaf(b, 36 + a) : leaf(b, 36 - a); } for (let k = 0; k < 9; k++) leaf((q(1) < 0.5 ? 1 : -1) * (0.7 + 0.55 * q(2)), 36 + (q(3) * 2 - 1) * 1.2, 116.9); for (let k = 0; k < 110; k++) leaf((q(1) * 2 - 1) * 14, 25 + 21 * q(2));
}

// ---- columns ----
// Every column as [x, z, turn]; turn: where its capital's flat faces look.
export const COLUMNS = { front: [...FRONTROW.map(x => [x, 49.93, 0]), ...FRONTROW.slice(0, 6).map(x => [x, 47.24, 0]), [2.64, 50.15, 0], [2.64, 47, 0]], side: [...SIDEROW.map((z, k) => [U, z, k === 23 || !k ? 0 : PI2]), ...BACKROW.map(x => [x, 5.78, 0])] };
const Geo = ctx => () => { const g = ctx.geo(); g.use(C.column, { sty: STY.lhCarved, rough: 0.82 }); return g; };
export function patterns(ctx) {
  const geo = Geo(ctx), F = Y.floor, T = Y.soffit;
  return {
    shaft: once(() => { const g = geo(); g.at(0, 0, 0); g.use(C.column, { sty: STY.lhShaft, rough: 0.85 }); shaft(g, 0.3, 0.262, F + 0.32, T - 0.27, 16); for (let i = 0; i < g.n; i++) g.U[i * 2] = 0.62; return g; }),
    base: once(() => { const g = geo(); g.use(0xb9b5a8, { sty: STY.lhCarved }); g.at(0, F, 0); atticBase(g, 0.3, { seg: 16 }); return g; }),
    foot: once(() => { const g = geo(); g.use(C.light, { sty: STY.lhCarved }); squares(g, 0, 0, [[0.45, F], [0.45, F + 0.124], [0.443, F + 0.13], [0.37, F + 0.132], [0.37, F + 0.33]]); return g; }),
    capital: once(() => { const g = geo(); g.use(C.carved, { sty: STY.lhCarved }); g.at(0, T, 0); ionicCapital(g, 0.262); return g; }),
    crown: once(() => { const g = geo(); g.use(C.carved, { sty: STY.lhCarved }); g.at(0, T, 0); ionicCapital(g, 0.262, { close: true }); return g; }),
    block: once(() => { const g = geo(); g.use(C.carved, { sty: STY.lhCarved }); g.at(0, T, 0); ionicBlock(g, 0.262); return g; }),
    far: once(() => { const g = geo(); g.lathe(0, 0, [[0.33, F], [0.28, T - 0.3]], 5, { smooth: true }); g.use(C.carved, { sty: STY.lhCarved }); g.box(-0.39, T - 0.33, -0.31, 0.39, T, 0.31, 'tb'); return g; }),
  };
}
export function columns(G, P, list, what) { for (let i = 0; i < list.length; i++) { const [x, z, r] = list[i]; for (const w of what) stamp(G, P[w](), x, 0, z, r, { tone: 0.95 + 0.09 * rnd(i, 3, Math.round(z * 10)) }); } }

// ---- ceilings and walls of the loggias ----
export function loggias(G, D, near) {
  const y = 122.18, S = Y.soffit; G.use(C.carved, { sty: STY.lhCarved, seed: 111 }); // insides and undersides of the beams on the columns
  G.wall(15.765, 47.525, 15.765, 5.495, S, y); G.wall(15.765, 5.495, 5.72, 5.495, S, y); G.wall(4.88, 47.525, 15.765, 47.525, S, y); G.wall(17.92, 49.645, 4.88, 49.645, S, y); down(G, 15.205, 15.765, 5.495, 46.945, S); down(G, 5.72, 15.765, 5.495, 6.065, S); down(G, 4.88, 15.765, 46.945, 47.525, S); down(G, 4.88, 17.92, 49.645, 50.215, S);
  G.use(0xaea99b, { sty: STY.lhCarved, seed: 112 }); down(G, 15.765, 17.92, 3.42, 49.645, y); down(G, 5.72, 15.765, 3.42, 5.495, y); down(G, 4.88, 15.765, 47.525, 49.645, y);
  // walls: courses with channels, a smooth skirting; the block behind the portico
  const wall = (a, b) => { const L = Math.hypot(b[0] - a[0], b[1] - a[1]); G.use(C.loggia, { sty: STY.lhChannel, seed: 113 }); if (near) G.wall(...a, ...b, Y.floor + 0.045, y, 0, 0, L, y - Y.floor - 0.045); else G.wall(a[0], a[1], b[0], b[1], 116.7, y, 0, 0, L, y - 116.7); G.use(C.stone, { sty: STY.lhStain, seed: 114 }); if (near) mould(G, [a, b], [[0.03, Y.floor], [0.03, Y.floor + 0.42], [0.05, Y.floor + 0.425], [0.05, Y.floor + 0.455], [0, Y.floor + 0.47]]); };
  wall([5.72, 3.42], [17.92, 3.42]); wall([17.92, 3.42], [17.92, 50.72]); G.use(C.stone, { sty: STY.lhStone, seed: 115 }); near ? ashlar(G, [5.72, 6.5], [5.72, 3.42], 116.7, 125.04, [], { foot: 116.815 }) : G.wall(5.72, 6.5, 5.72, 3.42, 116.7, 125.04, 0, 0, 3.08, 8.34);
  if (near) { // shallow coffers between ribs over the columns, a small moulding along the wall
    G.use(C.carved, { sty: STY.lhCarved, seed: 116 }); mould(G, [[5.72, 3.42], [17.92, 3.42], [17.92, 49.645]], [[0, 121.98], [0.03, 122], [0.03, 122.06], [0.09, 122.13], [0.09, y]]);
    D.use(0xb2ad9f, { sty: STY.lhCarved, seed: 117 }); const bay = (x0, x1, z0, z1) => { const a = 0.2, h = 0.09; D.box(x0, y - h, z0, x0 + a, y, z1, 'tl'); D.box(x1 - a, y - h, z0, x1, y, z1, 'tr'); D.box(x0 + a, y - h, z0, x1 - a, y, z0 + a, 'tlrk'); D.box(x0 + a, y - h, z1 - a, x1 - a, y, z1, 'tlrf'); }; for (let k = 0; k < 23; k++) bay(15.77, 17.82, SIDEROW[k], SIDEROW[k + 1]); for (let k = 0; k < 6; k++) bay(FRONTROW[k], FRONTROW[k + 1], 47.53, 49.64); bay(15.77, 17.82, 47.53, 49.64); const B = [...BACKROW.slice().reverse(), 15.77]; for (let k = 0; k < 5; k++) bay(B[k], B[k + 1], 3.52, 5.49);
  }
  // flat roofs behind the balustrades
  G.use(0x77746b, { sty: STY.roof, seed: 118 }); G.quad(4.88, 123.22, 49.95, 17.9, 122.95, 49.95, 17.9, 122.95, 47.2, 4.88, 123.22, 47.2, 0, 0, 13, 2.7); G.quad(15.45, 122.95, 47.3, 15.45, 122.95, 5.7, 17.86, 123.55, 5.7, 17.86, 123.55, 47.3, 0, 0, 41, 2.4); G.quad(5.72, 122.95, 5.75, 15.5, 122.95, 5.75, 15.5, 123.55, 3.45, 5.72, 123.55, 3.45, 0, 0, 10, 2.3); G.quad(15.45, 122.95, 5.75, 17.86, 123.55, 5.75, 17.86, 123.55, 3.45, 15.45, 123.55, 3.45, 0, 0, 2.4, 2.3); G.quad(17.86, 122.95, 50.6, 17.86, 122.95, 47.3, 17.86, 123.55, 47.3, 17.86, 122.96, 50.6);
}

// ---- balustrades ----
// Along the local x axis from 0 to L, middle at z = 0, on y = 123: a plain course, dies at D, a rail; seven balusters a panel. F fine balusters, S simple ones for a middle distance.
const HW = 0.215;
function rail(G, F, S, near, L, D, face = 0) {
  if (!near) { const w = HW, q = (y0, y1, d) => { G.quad(0, y0, d, L, y0, d, L, y1, d, 0, y1, d, 0, 0, L / 0.17, 1); G.quad(L, y0, -d, 0, y0, -d, 0, y1, -d, L, y1, -d, 0, 0, L / 0.17, 1); }; G.use(0x98948a, { sty: STY.lhStain, seed: 121 }); q(122.9, 123.37, w); q(123.83, 124.03, w + 0.02); G.use(0x9a968a, { sty: STY.lhBal }); q(123.37, 123.83, w - 0.1); G.use(0x8a867b, { sty: STY.lhStain, seed: 124 }); up(G, 0, L, -w - 0.02, w + 0.02, 124.03); return; }
  G.use(0x98948a, { sty: STY.lhStain, seed: 121 }); G.box(0, 122.9, -HW, L, 123.37, HW, 'btlr'); const E = [[0, D[0][1]], ...D.slice(1)], y0 = 123.37, y1 = 123.83, w = 0.17; let e = null; G.use(0xa39f94, { sty: STY.lhStain, seed: 122 });
  for (const [a, b] of E) if (b - a > 0.01) G.box(a, y0, -w, b, y1, w, 'bt'); for (let i = 0; i + 1 < E.length; i++) { const a = E[i][1], b = E[i + 1][0], n = Math.max(3, Math.round((b - a) / 0.17)); G.use(0x918d82, { sty: STY.lhStain }); up(G, a, b, -HW, HW, y0); for (let k = 0; k < n; k++) stamp(F, face(), a + (k + 0.5) * (b - a) / n, y0, 0); S.use(0x9a968a, { sty: STY.lhBal }); S.quad(a, y0, 0.05, b, y0, 0.05, b, y1, 0.05, a, y1, 0.05, 0, 0, n, 1); S.quad(b, y0, -0.05, a, y0, -0.05, a, y1, -0.05, b, y1, -0.05, 0, 0, n, 1); G.use(0xa39f94, { sty: STY.lhStain, seed: 122 }); }
  G.use(0xa09c91, { sty: STY.lhStain, seed: 123 }); const P = [[0.17, y1], [0.2, y1 + 0.02], [0.2, y1 + 0.045], [0.235, y1 + 0.075], [0.235, y1 + 0.17], [0.215, y1 + 0.2]]; for (let i = 0; i + 1 < P.length; i++) { const [a, p] = P[i], [b, q] = P[i + 1]; G.quad(0, p, a, L, p, a, L, q, b, 0, q, b, 0, p, L, q); G.quad(L, p, -a, 0, p, -a, 0, q, -b, L, q, -b, 0, p, L, q); } G.use(0x8a867b, { sty: STY.lhStain, seed: 124 }); up(G, 0, L, -P.at(-1)[0], P.at(-1)[0], y1 + 0.2); for (let i = 0; i + 1 < E.length; i++) down(G, E[i][1], E[i + 1][0], -0.17, 0.17, y1);
}
export function balustrades(ctx, G, F, S, near) {
  const make = f => once(() => { const g = ctx.geo(); g.use(C.carved, { sty: STY.lhCarved, rough: 0.85 }); f(g); return g; }), face = make(g => baluster(g, 0.46, 0.06, 4)), h = 0.245;
  const run = (x, z, r, L, D) => { for (const g of [G, F, S]) g.at(x, 0, z, r); rail(G, F, S, near, L, D, face); for (const g of [G, F, S]) g.at(); };
  run(4.88, 50.115, 0, 13.25, FRONTROW.map((x, k) => [x - h - 4.88, k === 7 ? 13.25 : x + h - 4.88])); // front screen
  run(4.88, 47.025, 0, 10.4, [...FRONTROW.slice(0, 6).map(x => [x - h - 4.88, x + h - 4.88]), [15.02 - 4.88, 10.4]]); // screen towards the court
  run(15.27, 46.805, PI2, 40.645, [[0, 0], ...SIDEROW.slice(1, 23).reverse().map(z => [46.805 - z - h, 46.805 - z + h]), [40.645, 40.645]]); // side: from the drive to the portico
  run(5.72, 5.94, 0, 9.77, [[0, 6.6 + h - 5.72], ...BACKROW.slice(0, 4).reverse().map(x => [x - h - 5.72, x + h - 5.72]), [15.02 - 5.72, 9.77]]);
}

// ---- portico before the main door ----
export const PORTICO = [1.07, 3.2, 5.34], PZ = 10.62; const CAPH = 1.13;
const FRONTWALL = [[0, 11.06], [5.72, 11.06], [5.72, 3.45]];
export function portico(ctx, G, D, near) {
  const F = Y.floor, T = 125.03, z = 6.5; const pattern = f => once(() => { const g = ctx.geo(); g.use(C.column, { sty: STY.lhCarved, rough: 0.82 }); f(g); return g; });
  const col = pattern(g => { if (near) { g.use(C.light, { sty: STY.lhCarved }); g.at(0, F, 0); g.box(-0.675, 0, -0.675, 0.675, 0.18, 0.675); g.lathe(0, 0, [[0.63, 0.18], [0.665, 0.23], [0.655, 0.29], [0.6, 0.32], [0.56, 0.35], [0.572, 0.41], [0.605, 0.435], [0.598, 0.49], [0.55, 0.52], [0.52, 0.55], [0.49, 0.62]], 28, { smooth: true }); g.at(); g.use(C.column, { sty: STY.lhShaft }); shaft(g, 0.49, 0.415, F + 0.62, T - CAPH, 32); } else { g.lathe(0, 0, [[0.6, F], [0.49, F + 0.6], [0.42, T - CAPH]], 6, { smooth: true }); g.use(C.shade, { sty: STY.lhCarved }); g.lathe(0, 0, [[0.44, T - CAPH], [0.76, T]], 6, { smooth: true }); } }), cap = pattern(g => { g.use(C.carved, { sty: STY.lhCarved }); g.at(0, T, 0); corinthianCapital(g, 0.415, CAPH); });
  for (const x of PORTICO) { stamp(G, col(), x, 0, PZ); if (near) stamp(D, cap(), x, 0, PZ); }
  // entablature with the motto's frieze, deep cornice, attic
  const W = FRONTWALL; G.use(C.carved, { sty: STY.lhCarved, seed: 131 }); mould(G, W, near ? [[-0.03, T], [-0.03, T + 0.16], [0, T + 0.165], [0, T + 0.37], [0.03, T + 0.39], [0.07, T + 0.46], [0.085, T + 0.5], [0.085, T + 0.54], [0, T + 0.55]] : [[-0.03, T], [0.085, T + 0.5], [0, T + 0.55]]); G.use(C.stone, { sty: STY.lhStone, seed: 132 }); mould(G, W, [[0, T + 0.54], [0, T + 1.19]]);
  const c0 = 126.2, K = near ? [[0, c0], [0.04, c0 + 0.02], [0.04, c0 + 0.06], [0.09, c0 + 0.11], [0.1, c0 + 0.16], [0.17, c0 + 0.17], [0.18, c0 + 0.23], [0.26, c0 + 0.31], [0.27, c0 + 0.36], [0.6, c0 + 0.38], [0.6, c0 + 0.36], [0.615, c0 + 0.36], [0.615, c0 + 0.56], [0.63, c0 + 0.57], [0.66, c0 + 0.63], [0.7, c0 + 0.71]] : [[0, c0], [0.27, c0 + 0.36], [0.615, c0 + 0.37], [0.7, c0 + 0.71]]; G.use(C.carved, { sty: STY.lhCarved, seed: 133 }); mould(G, W, K); G.use(C.stain, { sty: STY.lhStain, seed: 134 }); mould(G, W, near ? [[0.7, c0 + 0.71], [0.77, c0 + 0.83], [0.8, c0 + 0.86], [0.8, c0 + 0.91], [-0.04, c0 + 0.96]] : [[0.7, c0 + 0.71], [0.8, c0 + 0.88], [-0.04, c0 + 0.96]]);
  const A = [[0, 11.02], [5.65, 11.02], [5.65, 3.45]]; G.use(C.stone, { sty: STY.lhStone, seed: 135 }); if (near) for (let i = 0; i < 2; i++) ashlar(G, A[i], A[i + 1], 127.12, 128.42, [], { foot: 127.12 }); else mould(G, A, [[0, 127.12], [0, 128.42]]); G.use(C.carved, { sty: STY.lhCarved, seed: 137 }); mould(G, A, near ? [[0, 128.4], [0.05, 128.43], [0.09, 128.5], [0.24, 128.505], [0.24, 128.57], [0.27, 128.59]] : [[0, 128.4], [0.24, 128.505], [0.27, 128.59]]); G.use(C.stain, { sty: STY.lhStain, seed: 138 }); mould(G, A, near ? [[0.27, 128.59], [0.4, 128.67], [0.42, 128.7], [0.24, 128.74], [0.24, 129.02], [-0.12, 129.02], [-0.12, 126.1]] : [[0.27, 128.59], [0.42, 128.7], [0.24, 129.02], [-0.12, 129.02], [-0.12, 126.1]]); G.quad(0, 129.06, 6.55, 5.65, 129.06, 6.55, 5.65, 129.06, 6, 0, 129.06, 6); G.quad(0, 126.1, 6.55, 5.55, 126.1, 6.55, 5.55, 129.06, 6.55, 0, 129.06, 6.55); G.use(C.felt, { sty: STY.roof, seed: 139 }); up(G, 0, 5.6, 6.4, 11, 126.24);
  // ceiling: a tray with stepped coves behind the beams
  G.use(C.carved, { sty: STY.lhCarved, seed: 140 }); const x1 = 5.0, z1 = 10.2, z0 = 6.5; down(G, 0, 5.69, z1, 11.03, T); down(G, x1, 5.69, z0, z1, T); { const R = near ? [[0, T], [0, T + 0.3], [0.1, T + 0.32], [0.14, T + 0.42], [0.3, T + 0.44], [0.34, T + 0.56], [0.52, T + 0.58], [0.6, T + 0.72], [0.62, T + 0.8]] : [[0, T], [0, T + 0.3], [0.62, T + 0.8]]; G.use(0xb4aea0, { sty: STY.paint, seed: 141 }); mould(G, [[x1, z0], [x1, z1], [0, z1]], R); down(G, 0, x1 - 0.6, z0, z1 - 0.6, T + 0.8); G.quad(0, T - 0.1, z0 + 0.002, x1, T - 0.1, z0 + 0.002, x1, T + 0.82, z0 + 0.002, 0, T + 0.82, z0 + 0.002); }
  wallBehind(G, D, near, z);
}
// The wall under the portico: relief field above, a frieze of festoons, the great door in its frame.
export const RELIEF = { x: 5.32, y0: 123, y1: 124.93, z: 6.42 };
function wallBehind(G, D, near, z) {
  const T = 125.06, F = Y.floor, w = 0.97, h = 121.05, R = RELIEF; G.use(C.stone, { sty: STY.lhStone, seed: 151 });
  if (!near) { G.quad(w, F, z, 5.72, F, z, 5.72, T, z, w, T, z, 0, 0, 4.83, 8.3); G.quad(0, h, z, w, h, z, w, T, z, 0, T, z, 0, 0, w, 4); G.use(C.dark, { sty: STY.dark }); G.quad(0, F, z - 0.02, w, F, z - 0.02, w, h, z - 0.02, 0, h, z - 0.02); G.use(C.carved, { sty: STY.lhCarved }); G.box(w, F, z, 1.4, 121.4, z + 0.08, 'k'); G.box(0, 121.8, z, 1.75, 122.07, z + 0.4, 'k'); G.use(0xa8a294, { sty: STY.lhCarved }); G.quad(0, R.y0, z + 0.01, R.x, R.y0, z + 0.01, R.x, R.y1, z + 0.01, 0, R.y1, z + 0.01); return; }
  ashlar(G, [0, z], [5.72, z], 117.1, T, [[0, 1.02, 116, h + 0.05], [0, R.x, R.y0, R.y1]], { foot: 117.1, uv: [1.24, 0.305 / 0.335] }); G.use(C.carved, { sty: STY.lhCarved, seed: 153 }); mould(G, [[1.4, z], [5.72, z], [5.72, 3.42]], [[0.05, F], [0.05, 117.05], [0.02, 117.08], [0, 117.1]]); mould(G, [[1.4, z], [5.72, z]], [[0, 118.0], [0.025, 118.01], [0.025, 118.09], [0.01, 118.1], [0.01, 118.2], [0.03, 118.21], [0.03, 118.28], [0, 118.3]]);
  // sunk field of the relief with a small frame
  { const d = z - R.z, x = R.x; G.quad(0, R.y0, z, x, R.y0, z, x, R.y0, z - d, 0, R.y0, z - d); G.quad(0, R.y1, z - d, x, R.y1, z - d, x, R.y1, z, 0, R.y1, z); G.quad(x, R.y0, z - d, x, R.y0, z, x, R.y1, z, x, R.y1, z - d); D.use(C.shade, { sty: STY.lhCarved }); }
  // door: moulded casing, consoles, dentilled cornice
  D.use(C.carved, { sty: STY.lhCarved, seed: 154 }); const P = [[0.43, 0], [0.43, 0.1], [0.38, 0.12], [0.33, 0.06], [0.17, 0.05], [0.15, 0.075], [0.03, 0.065], [0, 0.03], [0, -0.55]]; for (let i = 0; i + 1 < P.length; i++) { const [a, p] = P[i], [b, q] = P[i + 1]; D.quad(w + b, F, z + q, w + a, F, z + p, w + a, h + a, z + p, w + b, h + b, z + q); D.quad(0, h + b, z + q, w + b, h + b, z + q, w + a, h + a, z + p, 0, h + a, z + p); }
  D.use(C.stone, { sty: STY.lhCarved, seed: 155 }); D.quad(0, 121.48, z + 0.03, 1.5, 121.48, z + 0.03, 1.5, 121.75, z + 0.03, 0, 121.75, z + 0.03); D.use(C.carved, { sty: STY.lhCarved, seed: 156 }); const L = [[0, z + 0.05], [1.62, z + 0.05], [1.62, z]]; mould(D, L, [[0, 121.7], [0.03, 121.72], [0.06, 121.79], [0.24, 121.795], [0.24, 121.9], [0.27, 121.92], [0.34, 122.03], [0.35, 122.07], [-0.04, 122.1]]); dentils(D, [[0, z + 0.11], [1.68, z + 0.11]], 121.715, 0.07, 0.075, 0.09, 0.08);
  { const c = 1.64, cw = 0.105; D.box(c - cw, 121.62, z, c + cw, 121.72, z + 0.3, 'k'); const S = [...spiral(z + 0.17, 121.5, 0.115, 0.03, 90, -270, 9).reverse(), [z + 0.28, 121.42], [z + 0.24, 121.2], [z + 0.14, 121.0], [z + 0.12, 120.9], ...spiral(z + 0.075, 120.82, 0.06, 0.02, 60, -200, 6)]; for (let i = 0; i + 1 < S.length; i++) { const [a, p] = S[i], [b, q] = S[i + 1]; D.quad(c - cw, q, b, c + cw, q, b, c + cw, p, a, c - cw, p, a); D.quad(c + cw, q, b, c + cw, q, z, c + cw, p, z, c + cw, p, a); D.quad(c - cw, q, z, c - cw, q, b, c - cw, p, a, c - cw, p, z); } }
  // open leaves and the dim vestibule with its glass screen
  D.use(0x35322b, { sty: STY.lhBronze, rough: 0.4, seed: 157 }); D.box(w - 0.06, F + 0.02, z - 1.35, w - 0.01, h - 0.02, z - 0.5, 'b'); for (let k = 0; k < 4; k++) D.box(w - 0.075, F + 0.25 + k * 1.02, z - 1.25, w - 0.06, F + 1.12 + k * 1.02, z - 0.6, 'rb'); D.use(0x59564d, { sty: STY.paint, seed: 158 }); D.wall(w, z - 0.55, w, z - 2.6, F, h); D.quad(0, h, z - 2.6, w, h, z - 2.6, w, h, z - 0.55, 0, h, z - 0.55); D.use(0x6d695f, { sty: STY.lhPave }); up(D, 0, w, z - 2.6, z, F + 0.004); D.use(0x9d8a5c, { sty: STY.paint, ex: 60 }); D.quad(0, F, z - 2.6, w, F, z - 2.6, w, h, z - 2.6, 0, h, z - 2.6); D.use(0x26241f, { sty: STY.lhBronze, rough: 0.4 }); for (const x of [0.02, 0.5, 0.94]) D.box(x - 0.03, F, z - 2.56, x + 0.03, h, z - 2.5, 'kb'); for (const y of [F + 0.05, 119.3, 120.3]) D.box(0, y, z - 2.56, w, y + 0.07, z - 2.5, 'k');
  // festoons
  D.use(C.light, { sty: STY.lhCarved, seed: 159 }); for (let k = 0; k < 3; k++) { const a = 1.98 + k * 1.16, b = a + 1.16, m = (a + b) / 2, zz = z + 0.01; if (b > 5.5) break; garland(D, Array.from({ length: 9 }, (_, i) => { const t = i / 8; return [a + 0.1 + (b - a - 0.2) * t, 121.5 - 0.27 * Math.sin(Math.PI * t)]; }), zz, 0.06, 0.12); for (const x of k ? [b] : [a, b]) { garland(D, [[x, 121.12], [x, 121.5]], zz, 0.055, 0.1); garland(D, [[x - 0.07, 121.47], [x - 0.15, 121.6]], zz, 0.04, 0.08); garland(D, [[x + 0.07, 121.47], [x + 0.15, 121.6]], zz, 0.04, 0.08); } }
  D.use(0x33362f, { sty: STY.lhBronze, rough: 0.45, seed: 160 }); D.box(3.12, 118.68, z, 3.9, 119.24, z + 0.03, 'k'); D.use(0x57594c, { sty: STY.lhBronze, rough: 0.4 }); D.quad(3.15, 118.71, z + 0.036, 3.87, 118.71, z + 0.036, 3.87, 119.21, z + 0.036, 3.15, 119.21, z + 0.036);
}
// What stands under the portico on the axis or on one side only: motto, lantern, stands with bills.
export function porticoThings(D, near) {
  D.at(); if (!near) { D.use(0x87837a, { sty: STY.paint }); D.quad(-3.1, 125.71, 11.075, 3.1, 125.71, 11.075, 3.1, 126.05, 11.075, -3.1, 126.05, 11.075); return; } D.use(0x2f2d27, { sty: STY.paint, rough: 0.9 }); letters(D, 'HONNEUR  ET  PATRIE', 0.04, 125.71, 11.068, 0.34, { t: 0.105, d: 0.02, gap: 0.2, serif: 0.55, wide: 1.02 });
  D.use(0x2b2a26, { sty: STY.lhBronze, rough: 0.4 }); D.tube(0, 125.83, 8.6, 0, 125.35, 8.6, 0.012, 0.012, 5); D.lathe(0, 8.6, [[0.05, 125.32], [0.17, 125.2], [0.17, 125.17]], 8); D.lathe(0, 8.6, [[0, 124.74], [0.1, 124.78], [0.12, 124.8]], 8); D.use(0xe9e2c8, { sty: STY.paint, ex: 90 }); D.lathe(0, 8.6, [[0.115, 124.8], [0.16, 125.17]], 8);
  for (const [x, z, r, c, d] of [[-2.35, 9.6, 0.1, 0x20262c, 0x8a5a3a], [2.5, 9.7, -0.12, 0x5d5a86, 0x6f8a4e], [0, 5.9, 0, 0x2f4d63, 0xb7a06a]]) { if (!z || !x) continue; D.at(x, Y.floor, z, r); D.use(0xb9bbb8, { sty: STY.smooth, rough: 0.35 }); D.box(-0.47, 0.03, -0.03, 0.47, 1.93, 0.03, 'b'); D.box(-0.3, 0, -0.24, 0.3, 0.035, 0.24, 'b'); D.use(c, { sty: STY.paint, rough: 0.5 }); for (const s of [1, -1]) { const q = (x0, y0, x1, y1, z) => s > 0 ? D.quad(x0, y0, z, x1, y0, z, x1, y1, z, x0, y1, z) : D.quad(x1, y0, -z, x0, y0, -z, x0, y1, -z, x1, y1, -z); D.use(c, { sty: STY.paint, rough: 0.5 }); q(-0.43, 0.08, 0.43, 1.88, 0.036); D.use(d, { sty: STY.paint, rough: 0.5 }); q(-0.2, 0.75, 0.2, 1.5, 0.042); D.use(0xdcd8cc, { sty: STY.paint, rough: 0.5 }); q(-0.32, 0.42, 0.32, 0.47, 0.042); q(-0.25, 0.32, 0.25, 0.35, 0.042); q(-0.28, 0.22, 0.28, 0.25, 0.042); } D.at(); }
}

// ---- glass pyramid over the gallery below, turned by 45 degrees; whole ----
// A curb of speckled granite, a frame of bright steel, clear greenish glass held by tubes. Glass one looks through cannot be drawn: what shows behind a pane (ledge, grille, tubes, lamp, the shadow in the pit) is painted on it, after a face of the photographed one laid flat.
export const CURB = 3.385; const GLASS = 2.6, TOP = 118, LID = 117.1;
export function pyramid(G, D, W, near) {
  const e = CURB, g = GLASS, y = LID, mid = 21.1, q = g - 0.09, y0 = y + 0.07, side = f => { for (let k = 0; k < 4; k++) { const c = Math.round(Math.cos(k * PI2)), s = Math.round(Math.sin(k * PI2)); f((x, h, z) => [x * c + z * s, h, -x * s + z * c], k); } }, Q = (H, p, ...L) => H.quad(...L.flatMap(q => p(...q))); // four sides alike: p(along, height, out)
  G.at(0, 0, mid, Math.PI / 4); D.at(0, 0, mid, Math.PI / 4); const face = y - 0.32;
  side((p, n4) => {
    G.use(C.granite, { sty: STY.lhGranite, seed: 171, rough: 0.7 }); { const n = G.n, k = Math.SQRT1_2, sideways = n4 % 2; Q(G, p, [-e, face, e], [e, face, e], [e, y - 0.012, e], [-e, y - 0.012, e]); Q(G, p, [-e, y - 0.012, e], [e, y - 0.012, e], [e - 0.012, y, e - 0.012], [-e + 0.012, y, e - 0.012]); Q(G, p, [-e + 0.012, y, e - 0.012], [e - 0.012, y, e - 0.012], [g - 0.01, y, g - 0.01], [-g + 0.01, y, g - 0.01]); for (let i = n; i < G.n; i++) { const a = G.P[i * 3], b = G.P[i * 3 + 1], c = G.P[i * 3 + 2] - mid, u = (a - c) * k, v = (a + c) * k; G.U[i * 2] = sideways ? v : u; G.U[i * 2 + 1] = b + (i >= n + 8 ? sideways ? u : v : 0); } }
    G.use(0x3f3c36, { sty: STY.paint }); Q(G, p, [-e, face, e], [-e + 0.16, face, e - 0.16], [e - 0.16, face, e - 0.16], [e, face, e]); Q(G, p, [-e + 0.16, 116.4, e - 0.16], [e - 0.16, 116.4, e - 0.16], [e - 0.16, face, e - 0.16], [-e + 0.16, face, e - 0.16]);
    G.use(0xc6c8c7, { sty: STY.smooth, rough: 0.28, seed: 172 }); Q(G, p, [-g, y, g], [g, y, g], [g, y + 0.055, g], [-g, y + 0.055, g]); Q(G, p, [-g, y + 0.055, g], [g, y + 0.055, g], [q, y + 0.075, q], [-q, y + 0.075, q]);
    pane(G, D, p, n4 % 2, near, q, y0);
  });
  if (near) { // joints of the curb, the fitting at the tip
    D.use(0x5d564a, { sty: STY.paint }); side(p => { for (const u of [1.17, 2.75, 4.28, 5.7]) { const x = u - e; Q(D, p, [x - 0.003, face, e + 0.003], [x + 0.003, face, e + 0.003], [x + 0.003, y + 0.003, e + 0.003], [x - 0.003, y + 0.003, e + 0.003]); if (Math.abs(x) < g) Q(D, p, [x - 0.003, y + 0.003, e], [x + 0.003, y + 0.003, e], [x + 0.003, y + 0.003, g], [x - 0.003, y + 0.003, g]); } });
    D.use(0x1f2423, { sty: STY.smooth, rough: 0.35 }); D.lathe(0, 0, [[0.03, TOP - 0.01], [0.022, TOP + 0.02], [0, TOP + 0.024]], 8); }
  G.at(); D.at();
}
// One face: s from 0 to 1 along its foot, t up the slope, flip: mirror image. Layers 5 mm apart.
function pane(G, D, p, flip, near, q, y0) {
  const rise = (TOP - y0) / q, l = Math.hypot(1, rise), at = (s, t, h = 0) => p((s - 0.5) * 2 * q * (flip ? -1 : 1), y0 + (TOP - y0) * t + h / l, q * (1 - t) + h * rise / l), glass = (H, c) => H.use(c, { sty: STY.smooth, rough: 0.07, seed: 173 + flip }), poly = (H, h, ...L) => { const P = L.map(([i, j]) => at(i / 1200, 1 - j / 620, h)); if (flip) P.reverse(); for (let i = 1; i + 1 < P.length; i++) H.tri(...P[0], ...P[i], ...P[i + 1]); }; // corners in pixels of the picture laid flat, counter-clockwise
  glass(G, near ? 0x5d7d73 : 0x58776e); poly(G, 0, [0, 620], [1200, 620], [600, 0]); if (!near) return;
  const strip = (h, w, ...L) => { for (let i = 0; i + 1 < L.length; i++) { const [a, b] = L[i], [c, d] = L[i + 1], k = w / 2 / Math.hypot(c - a, d - b), x = -(d - b) * k, z = (c - a) * k; poly(D, h, [a + x, b + z], [c + x, d + z], [c - x, d - z], [a - x, b - z]); } };
  // shadow in the pit, the light ledge on its far side, the floor before it
  glass(D, 0x476660); poly(D, 0.005, [505, 104], [600, 152], [700, 190], [842, 262], [600, 12]); poly(D, 0.005, [872, 300], [905, 390], [985, 575], [1186, 616]); poly(D, 0.005, [225, 410], [420, 380], [460, 330], [345, 285]); glass(D, 0x779b8f); poly(D, 0.005, [84, 600], [86, 616], [330, 515], [330, 495]); poly(D, 0.005, [330, 495], [330, 515], [600, 400], [600, 380]); poly(D, 0.005, [600, 380], [600, 400], [846, 292], [838, 280]); glass(D, 0x678a7f); poly(D, 0.005, [560, 616], [1090, 616], [985, 575], [900, 402], [700, 520]);
  // grille
  glass(D, 0x4e6d65); poly(D, 0.01, [325, 614], [520, 614], [640, 522], [610, 480]); poly(D, 0.01, [610, 480], [640, 522], [900, 402], [884, 336]); glass(D, 0x3f605a); for (let k = 0; k < 6; k++) { const t = k / 5; strip(0.015, 5, [340 + 150 * t, 608 - 4 * t], [618 + 20 * t, 484 + 30 * t], [886 + 12 * t, 342 + 48 * t]); }
  // lamp and tubes: a dark edge, a bright middle
  glass(D, 0x35514c); poly(D, 0.01, [978, 566], [986, 582], [1002, 582], [1012, 570], [1004, 558], [988, 556]);
  const tube = (w, ...L) => { glass(D, 0x4d6f68); strip(0.02, w, ...L); glass(D, 0xa9bdb6); strip(0.025, w * 0.42, ...L); }; tube(17, [654, 84], [690, 612]); tube(13, [640, 96], [598, 420]); tube(9, [335, 282], [450, 374], [700, 466], [1092, 612]); tube(6, [842, 280], [850, 612]); tube(5, [770, 210], [540, 470], [410, 600]);
  // black joints: from the middle of the ridges to the middle of the foot, a stub to the frame, the ridges themselves
  D.use(0x161a19, { sty: STY.smooth, rough: 0.35 }); strip(0.03, 10, [312, 290], [610, 584]); strip(0.03, 10, [872, 284], [610, 584]); strip(0.03, 10, [610, 580], [610, 618]); poly(D, 0.03, [0, 620], [10, 620], [600, 10], [600, 0]); poly(D, 0.03, [600, 0], [600, 10], [1190, 620], [1200, 620]);
}
