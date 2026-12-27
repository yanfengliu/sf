import { shade } from '../../src/world/assets/landmarks/mesh.js';
import { STY } from '../../src/world/assets/landmarks/styles.js';
import { seams, skin } from './copper.js';
import { settle } from './glasshouse.js';
import { dice, drift, hedge, layers, mix, pieces, straps } from './garden.js';
import { PLACE, lerp, spot } from './de-young.plan.js';
import { write } from './script.js';

// What stands around the de Young Museum: the grey lamps whose heads curl like the spathe of a lily, benches like logs, bollards at the drive, hedges, ferns along the east wall, the round pond.
// Axes of the house (de-young.plan.js). Places and heights: laser scan of 2023; shapes: photographs of 2009, 2013 and 2016 (notes.md). Lawns and paving are in de-young.ground.js, palms and magnolias in trees.js.
const GREY = 0x8b9196, PALE = 0xb4b7af, BLACK = 0x25282a, TIMBER = 0x8d877c, REEDS = [0x4f5a2c, 0xa39a5e], FERN = [0x466a22, 0x9aad3c], THUJA = [0x33521f, 0x5b7a2e];
// The ground of the forecourt falls to the drive.
const COLS = [-60, -20, 0, 20, 28, 40, 60, 74], FALL = [[42, [75.95, 75.97, 75.88, 75.85, 75.69, 75.92, 75.97, 75.92]], [50, [75.72, 75.76, 75.58, 75.5, 75.41, 75.52, 75.59, 75.61]], [58, [75.49, 75.49, 75.3, 75.23, 75.17, 75.23, 75.26, 75.24]], [63, [75.35, 75.3, 75.18, 75.04, 75.02, 75.09, 75.17, 75.04]], [67, [75.2, 75.14, 75.0, 74.95, 74.94, 74.97, 75.0, 74.92]]];
const low = (u, v) => lerp(FALL.map(([a, h]) => [a, lerp(COLS.map((c, i) => [c, h[i]]), u)]), v);

// ---- pieces ----
// A lamp: a round post that flattens above three metres, leans back and curls over; the light comes from the hollow of the blade. d: the way its tip points (radians, 0 = +u, a quarter = -v).
const BLADE = [[0, 3.05, 0.066, 0.075], [-0.015, 3.2, 0.076, 0.07], [-0.06, 3.38, 0.1, 0.062], [-0.13, 3.6, 0.14, 0.052], [-0.18, 3.82, 0.166, 0.046], [-0.18, 4.02, 0.182, 0.04], [-0.11, 4.2, 0.19, 0.036], [0.01, 4.33, 0.19, 0.03], [0.17, 4.41, 0.18, 0.024], [0.34, 4.44, 0.15, 0.017], [0.44, 4.445, 0.1, 0.008]];
function lamp(ctx, G, near, u, v, y, d) {
  const c = Math.cos(d), s = -Math.sin(d), B = near ? BLADE : BLADE.filter((_, i) => i % 3 === 0 || i === 10), m = near ? 4 : 1; if (near) { G.use(GREY, { sty: STY.dyCopper, rough: 0.5 }); G.tube(u, y - 0.3, v, u, y + 3.06, v, 0.072, 0.066, 12); G.tube(u, y - 0.05, v, u, y + 0.012, v, 0.13, 0.13, 12, true); G.tube(u, y + 3, v, u, y + 3.03, v, 0.073, 0.073, 12); G.tube(u, y + 3.05, v, u - 0.045 * c, y + 3.36, v - 0.045 * s, 0.066, 0.03, 12); } else { G.use(GREY, { sty: STY.dyCopper, rough: 0.5 }); G.tube(u, y - 0.3, v, u, y + 3.06, v, 0.085, 0.078, 4); }
  for (const face of [1, -1]) { const rows = B.map(([o, h, w, b], i) => { const p = B[Math.max(0, i - 1)], q = B[Math.min(B.length - 1, i + 1)], l = Math.hypot(q[0] - p[0], q[1] - p[1]), n = [(q[1] - p[1]) / l, -(q[0] - p[0]) / l]; const row = []; for (let j = 0; j <= m; j++) { const t = 2 * j / m - 1, back = b * (1 - t * t) + (face < 0 ? 0.012 : 0), x = o - n[0] * back, e = -2 * b * t, k = Math.hypot(w, e), N = [n[0] * w / k * face, n[1] * w / k * face, e / k * face]; G.use(face > 0 ? PALE : GREY, { sty: STY.dyCopper, rough: 0.5, ex: face > 0 ? Math.round(150 * Math.min(1, i / 4)) : 0 }); row.push(G.v(u + x * c - w * t * s, y + h - n[1] * back, v + x * s + w * t * c, N[0] * c - N[2] * s, N[1], N[0] * s + N[2] * c, 0, 0)); } return row; });
    for (let i = 0; i + 1 < rows.length; i++) for (let j = 0; j < m; j++) { const [a, b, e, f] = [rows[i][j], rows[i][j + 1], rows[i + 1][j + 1], rows[i + 1][j]]; if (face > 0) { G.t(a, e, b); G.t(a, f, e); } else { G.t(a, b, e); G.t(a, e, f); } } }
  const g = spot(u + 0.25 * c, v + 0.25 * s, y + 3.9); ctx.glow(g, { cd: 300, tone: 0, reach: 11, seen: 0.05 });
}
// A bench like a split log: grey boards round a black core.
const LOG = [[-0.25, 0.09], [-0.285, 0.2], [-0.275, 0.32], [-0.2, 0.415], [-0.07, 0.455], [0.07, 0.455], [0.2, 0.415], [0.275, 0.32], [0.285, 0.2], [0.25, 0.09]];
function log(G, u, v, y, d, near, l = 2.1) {
  G.at(u, y, v, d); const h = l / 2; G.use(BLACK, { sty: STY.dyCopper }); for (const e of [-1, 1]) for (let i = 1; i + 1 < LOG.length; i++) { const [a, b, c] = [LOG[0], LOG[i], LOG[i + 1]], x = e * (h - 0.012); e < 0 ? G.tri(x, a[1], a[0], x, c[1], c[0], x, b[1], b[0]) : G.tri(x, a[1], a[0], x, b[1], b[0], x, c[1], c[0]); } G.box(-h + 0.12, -0.12, -0.2, h - 0.12, 0.12, 0.2, 'b');
  if (near) { for (let i = 0; i + 1 < LOG.length; i++) { const [a, b] = [LOG[i], LOG[i + 1]], q = 0.9; G.quad(-h, a[1] * 0.96, a[0] * 0.96, -h, b[1] * 0.96, b[0] * 0.96, h, b[1] * 0.96, b[0] * 0.96, h, a[1] * 0.96, a[0] * 0.96); } }
  for (let i = 0; i + 1 < LOG.length; i++) { const [a, b] = [LOG[i], LOG[i + 1]], g = near ? 0.05 : 0, p = [a[0] + (b[0] - a[0]) * g, a[1] + (b[1] - a[1]) * g], q = [b[0] - (b[0] - a[0]) * g, b[1] - (b[1] - a[1]) * g]; G.use(shade(TIMBER, near ? 0.9 + 0.2 * ((i * 7 + Math.round(u * 3)) % 5) / 4 : 0.96), { sty: STY.dyCopper, rough: 0.9, seed: i * 9 }); G.quad(-h, p[1], p[0], -h, q[1], q[0], h, q[1], q[0], h, p[1], p[0]); } G.at();
}
function bollard(G, u, v, y, near) { G.use(0x4d5357, { sty: STY.dyCopper, rough: 0.45 }); if (!near) { G.box(u - 0.075, y - 0.1, v - 0.03, u + 0.075, y + 0.96, v + 0.03); return; } for (const e of [-0.062, 0.062]) G.box(u + e - 0.018, y - 0.1, v - 0.032, u + e + 0.018, y + 0.96, v + 0.032); G.box(u - 0.044, y + 0.925, v - 0.032, u + 0.044, y + 0.96, v + 0.032, 'lr'); G.box(u - 0.044, y + 0.79, v - 0.032, u + 0.044, y + 0.825, v + 0.032, 'lr'); G.box(u - 0.12, y - 0.1, v - 0.07, u + 0.12, y + 0.012, v + 0.07); }
function bin(G, u, v, y, near) { G.use(0x2b2e30, { sty: near ? STY.flute : STY.dyCopper, rough: 0.6 }); G.lathe(u, v, [[0.4, y - 0.05], [0.4, y + 0.06], [0.33, y + 0.93], [0.27, y + 0.93]], near ? 24 : 8); G.use(0x0c0d0e, { sty: STY.dyCopper }); G.lathe(u, v, [[0.27, y + 0.93], [0.25, y + 0.6], [0, y + 0.6]], near ? 16 : 6); }
// The museum's name at the drive: a wall of copper across the way one walks, letters on both faces.
function sign(G, S, D, u, v, y, near) {
  for (const e of [1, -1]) { const at = (s, t) => [u + e * 0.17, t, v + e * (2.3 - s)], p = { at, len: 4.6, foot: y - 0.4, top: y + 1.78, look: () => ['dimples', 'upper', 0.55], seed: 120 + Math.round(v), zero: y - 0.16 }; skin(G, near, p); if (S) seams(S, p); if (D) { D.at(u, 0, v, e * Math.PI / 2); D.use(0xdedcd4, { sty: STY.dyCopper, ex: 60 }); write(D, 'de Young', -1.95, y + 0.75, 0.185, 0.72, { t: 0.13 }); D.at(); } }
  G.use(0x4a4240, { sty: STY.dyCopper }); G.box(u - 0.17, y - 0.4, v - 2.3, u + 0.17, y + 1.78, v + 2.3, 'lrb');
}
const done = (ctx, list) => { for (const [name, G, o] of list) if (G?.n) { settle(G, ...PLACE); ctx.put(name, G, o); } };

// ---- between the front and the drive ----
export function forecourt(ctx, near) {
  const G = ctx.geo(), D = near ? ctx.geo() : null, S = near ? ctx.geo() : null, T = layers(ctx, near), P = near ? ctx.geo() : null;
  for (const [u, v, d] of [[25.6, 49, 0.1], [25.7, 60.15, 0.05], [33.9, 60.1, -0.1], [43.1, 60, 0.2], [52.1, 60, 0], [75.72, 48.76, 3.1], [75.75, 58.5, 3.2], [-62.45, 49.5, 0.1], [-62.4, 60.6, -0.1]]) lamp(ctx, G, near, u, v, low(u, v), d);
  for (const [u, v, d] of [[16.7, 57.8, 0.02], [20.6, 53, 0], [22.4, 48.4, -0.03], [36.2, 51.7, 0], [38.7, 59.4, 0.04], [44.9, 57.6, -0.5], [47.6, 59.5, 0.03], [49.9, 51.6, 0], [-22, 60.6, 0], [-39, 60.6, 0.02]]) log(G, u, v, low(u, v), d, near);
  for (const [u, v] of [[25.2, 57], [45.9, 55.6], [36.6, 43.3], [-56.6, 58.6]]) bin(G, u, v, low(u, v), near); for (let i = 0; i < 17; i++) { const u = 21.6 + 2.04 * i; bollard(D ?? G, u, 66.3, low(u, 66.3), near); }
  sign(G, S, D, -57.65, 61.95, 75.4, near); sign(G, S, D, 70.56, 61.1, 75.13, near);
  // Rows of grasses in front of the window at the corner, a double row in the bed at the drive.
  const R = dice(77), tufts = []; for (const v of [43.2, 48.7, 54.4]) for (let u = 54.8; u < 72.8; u += 1.64) if (Math.hypot(u - 66.6, v - 45.9) > 1.4 && Math.hypot(u - 57.4, v - 54.5) > 1.2) tufts.push([u + 0.3 * R(), v + 0.3 * (R() - 0.5), 0.36, 0.42]); for (const v of [59.4, 60.4, 61.8, 62.7]) for (let u = 54.6; u < 69.6; u += 0.92) tufts.push([u + 0.2 * R(), v + 0.2 * (R() - 0.5), 0.44, 0.62]);
  drift(T, tufts.map(([u, v, r, h]) => [u, v, low(u, v) - 0.04, r * 1.28, h * 1.28]), { cols: REEDS, seed: 8, bare: true }); if (near) tufts.forEach(([u, v, r, h], i) => straps(P, u, v, low(u, v) - 0.03, { n: 40, long: h * 1.4, w: 0.013, rise: 1.5, droop: 1.05, cols: REEDS, spread: 0.12, seed: 900 + i, rough: 0.7 }));
  done(ctx, [['Forecourt', G], ['Forecourt, details', D, { feature: 0.09 }], ['Forecourt, joints', S, { feature: 0.028, shadow: false }], ...pieces(T, 0.1, 'Forecourt, grasses'), ['Forecourt, blades', P, { feature: 0.03 }]]);
}

// ---- along the east wall, and the pond ----
const POND = [88.15, 41.95], RIM = 76.0, WATER = 75.7;
export function eastGarden(ctx, near) {
  const G = ctx.geo(), D = near ? ctx.geo() : null, T = layers(ctx, near), P = near ? ctx.geo() : null, R = dice(31);
  for (const [u, v, y, d] of [[77.34, 11.98, 75.86, 2.6], [75.61, 21.57, 75.89, 3.2], [75.75, 31.25, 75.88, 3.1], [84.4, 2.6, 75.76, 0.9], [91.6, -3.9, 75.63, 0.8], [98.7, -10.4, 75.41, 0.9]]) lamp(ctx, G, near, u, v, y, d);
  for (const [u, v, y, d] of [[81.5, 18.6, 76, 0.1], [97, 18.6, 75.6, 0], [81, 30, 75.86, 0.85], [94.9, 30.1, 75.8, -0.85], [81.9, 52.9, 75.58, -0.75], [94.6, 53.3, 75.5, 0.35], [101.6, 41.1, 75.69, 1.5], [79.6, 5.6, 75.86, 0.72], [81.5, 4, 75.82, 0.72], [87.1, 13.2, 75.62, -0.35], [93.9, -3.4, 75.6, 0.75], [97, -6.2, 75.5, 0.75]]) log(G, u, v, y - 0.02, d, near); for (const [u, v, y] of [[78.4, 9.6, 75.86], [77.4, 9.1, 75.87]]) bin(G, u, v, y, near);
  // sword ferns at the foot of the copper
  const ferns = [], ROWS = [[-1.2, 11.6], [19.4, 27.5], [28.4, 34.9], [35.8, 39.8]]; for (const [a, b] of ROWS) for (let v = a + 0.3; v < b; v += 0.62) for (const u of [71.35, 71.98, 72.6]) ferns.push([u + 0.25 * (R() - 0.5), v + 0.3 * (R() - 0.5), 0.44, 0.62 + 0.14 * R()]); const at = v => lerp([[-2, 76], [12, 75.98], [20, 76.02], [30, 76.12], [40, 76.05]], v);
  for (const [a, b] of ROWS) { const l = [[71.97, a, at(a) - 0.06], [71.97, b, at(b) - 0.06]], o = { side: FERN, many: 1, step: 0.5, seed: 12 + Math.round(a) }; hedge({ near: false, mean: T.mean }, l, { ...o, wide: 2.05, high: 0.8 }); if (near) hedge({ near, mean: ctx.geo(), dark: T.dark, leaf: ctx.geo() }, l.map(([u, v, y], i) => [u, v + (i ? -0.7 : 0.7), y]), { ...o, wide: 1.1, high: 0.3, wave: 0.1 }); } if (near) ferns.forEach(([u, v, , h], i) => straps(P, u, v, at(v) - 0.05, { n: 30, long: h * 1.38, w: 0.07, rise: 1.42, droop: 0.9, cols: FERN, spread: 0.16, seed: 1300 + i, rough: 0.6 }));
  // the path from the north: hoops for bicycles, clumps of tall grass where it begins
  const Y = (u, v) => lerp([[-12, 75.4], [-3, 75.62], [8, 75.8]], v); G.use(0x35383a, { sty: STY.dyCopper, rough: 0.5 }); for (let i = 0; i < 9; i++) { const u = 94.7 + 0.62 * i, v = -2.9 - 0.6 * i, y = Y(u, v), H = near ? 10 : 4, p = Array.from({ length: H + 1 }, (_, k) => { const a = Math.PI * k / H; return [u - 0.36 * 0.62 * Math.cos(a), y + 0.48 + 0.36 * Math.sin(a), v - 0.36 * 0.78 * Math.cos(a)]; }); p.unshift([p[0][0], y - 0.05, p[0][2]]); p.push([p.at(-1)[0], y - 0.05, p.at(-1)[2]]); for (let k = 0; k + 1 < p.length; k++) G.tube(...p[k], ...p[k + 1], 0.03, 0.03, near ? 8 : 4); }
  const tall = []; for (const [u, v, n] of [[102.4, -9.4, 4], [97.4, -14.8, 5], [90.6, -9.6, 4], [78.2, 3, 3], [86.4, 6.6, 3]]) for (let i = 0; i < n; i++) tall.push([u + 2 * (R() - 0.5), v + 2 * (R() - 0.5), 0.55 + 0.2 * R(), 0.95 + 0.3 * R()]); drift(T, tall.map(([u, v, r, h]) => [u, v, Y(u, v) - 0.05, r * 1.15, h * 1.2]), { cols: [0x4e6a26, 0x93a045], seed: 15, bare: true }); if (near) tall.forEach(([u, v, r, h], i) => straps(P, u, v, Y(u, v) - 0.03, { n: 70, long: h * 1.4, w: 0.02, rise: 1.45, droop: 1.1, cols: [0x4e6a26, 0x93a045], spread: 0.3, seed: 1900 + i, rough: 0.7 }));
  // the pond: a dark ring to sit on, still water, lilies, high leaves at the back
  const n = near ? 72 : 28, [x, z] = POND; G.use(0x57534e, { sty: STY.dyCopper, rough: 0.8 }); G.lathe(x, z, [[11.2, 74.9], [11.2, RIM]], n, { smooth: true }); G.use(0x6b6660, { sty: STY.dyCopper, rough: 0.8 }); G.lathe(x, z, [[11.2, RIM], [10.35, RIM]], n); G.use(0x2c2a27, { sty: STY.dyCopper }); G.lathe(x, z, [[10.35, RIM], [10.35, 75.3]], n, { smooth: true }); G.use(0x171b12, { sty: STY.dyCopper, rough: 0.6 }); G.lathe(x, z, [[10.4, WATER - 0.09], [0, WATER - 0.09]], n); // the dark bed: real water lies 9 cm above it (tools/bake/ponds.mjs), without it the bed looks like still water in shade
  const pads = near ? 260 : 60, Q = near ? D : G; for (let i = 0; i < pads; i++) { const a = R() * 6.283, r = 9.9 * Math.sqrt(R()), u = x + r * Math.cos(a), v = z + r * Math.sin(a); if (u - x > 1 && v - z < 2 && r > 3) continue; const q = (near ? 0.1 : 0.26) + 0.09 * R(), t = R() * 6.283, k = near ? 9 : 5; Q.use([0x5c7a34, 0x7d8f3c, 0x486a30, 0x8a7a3a, 0x7a4a34][Math.floor(R() * 4.6)], { sty: STY.ggLeaf, rough: 0.4 }); const c = Q.v(u, WATER + 0.014, v, 0, 1, 0, 0, 0), E = []; for (let j = 0; j <= k; j++) { const b = t + (0.3 + 5.7 * j / k); E.push(Q.v(u + q * Math.cos(b), WATER + 0.014, v + q * Math.sin(b), 0, 1, 0, 0, 0)); } for (let j = 0; j < k; j++) Q.t(c, E[j + 1], E[j]); }
  const reeds = []; for (let i = 0; i < 34; i++) { const a = -1.5 + 1.75 * R(), r = 5.2 + 4.4 * R(); reeds.push([x + r * Math.cos(a), z + r * Math.sin(a), 0.42 + 0.25 * R(), 0.8 + 0.6 * R()]); } drift(T, reeds.map(([u, v, r, h]) => [u, v, WATER - 0.1, r * 1.25, h * 1.32]), { cols: [0x3d5a26, 0x73883a], seed: 14, bare: true }); if (near) reeds.forEach(([u, v, r, h], i) => straps(P, u, v, WATER - 0.05, { n: 22, long: h * 1.35, w: 0.05, rise: 1.4, droop: 0.9, cols: [0x3d5a26, 0x73883a], spread: 0.2, seed: 1700 + i }));
  done(ctx, [['East garden', G], ['East garden, lilies', D, { feature: 0.1 }], ...pieces(T, 0.1, 'East garden, ferns'), ['East garden, fronds', P, { feature: 0.045 }]]);
}

// ---- the clipped hedge at the west end, two rows deep, the way to the terrace on its south side ----
export function westHedge(ctx, near) {
  const T = layers(ctx, near), y = u => lerp([[-104, 75.18], [-98, 75.34], [-90, 75.55], [-80, 75.69], [-70, 75.84], [-57, 75.97]], u) - 0.05, line = (u0, u1, off) => { const n = 8, out = []; for (let i = 0; i <= n; i++) { const u = u0 + (u1 - u0) * i / n; out.push([u, 41.55 - (u + 57.4) * 0.4495 - off, y(u)]); } return out; };
  const o = { wide: 1.45, high: 1.9, side: THUJA, top: THUJA.map(c => mix(c, 0x6d8238, 0.3)), size: 0.1, slim: 0.36, many: 170, step: 0.45, wave: 0.1, turned: 0.5 }; hedge(T, line(-103.6, -57.4, 0.4), { ...o, seed: 5 }); hedge(T, line(-96, -71.4, 1.95), { ...o, high: 1.96, seed: 6 });
  done(ctx, pieces(T, 0.15, 'West hedge'));
}
