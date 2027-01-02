import { shade } from '../../src/world/assets/landmarks/mesh.js';
import { STY, plain } from '../../src/world/assets/landmarks/styles.js';
import { bush, dice, hedge, ivy, layers, pieces, railing } from './garden.js';
import { settle } from './glasshouse.js';
import { MID, TURN, spot } from './concourse.plan.js';

// What stands on the banks and walks of the Music Concourse: the low hedge at the head of the bank with its squat posts, balls of clipped shrub along the drive, ivy beside the gentle ways, the small lamps with white globes.
// The benches stand in the city's own list (things.js), where people find them. Axes: concourse.plan.js. Every place and height is from the laser points of 2023; shapes are from photographs taken from the museum's tower and in the bowl (notes.md).
plain('mcPost', 'concrete', { weather: [0.16, 0.3, 0.14, 0], fine: { of: 'stone', pit: 0.45, sand: 0.85, soot: 0.6, grow: 0.85, lichen: 0.6, chip: 0.3 } }); // cast a hundred years ago, grey with a growth of lichen
plain('mcPaint', 'metal', { weather: [0.1, 0.16, 0.14, 0] });
plain('mcGlobe', 'concrete', { weather: [0.03, 0.05, 0.06, 0] });
const CAST = 0x8a8579, IRON = 0x3c4a44, PAINT = 0x56665c, GLOBE = 0xe4e0d2, BOX = [0x2c431c, 0x56732e], BALL = [0x39511f, 0x71862f], IVY = [0x223a19, 0x4c6a2b];

// A post: a round drum on a plinth, a wider cap with a low dome.
function post(G, u, v, y, near) { G.use(CAST, { sty: STY.mcPost, rough: 0.94, seed: Math.round(u * 7) }); const P = near ? [[0.27, -0.2], [0.27, 0.1], [0.262, 0.118], [0.235, 0.135], [0.228, 0.155], [0.222, 0.5], [0.218, 0.8], [0.222, 0.835], [0.246, 0.86], [0.262, 0.875], [0.268, 0.9], [0.266, 0.945], [0.25, 0.968], [0.19, 1.005], [0.1, 1.03], [0, 1.038]] : [[0.27, -0.2], [0.27, 0.12], [0.224, 0.15], [0.22, 0.83], [0.266, 0.88], [0.266, 0.95], [0, 1.035]]; G.lathe(u, v, P.map(([r, h]) => [r, y + h]), near ? 28 : 8); }
// A lamp of the walks: square plinth, fluted foot, a slender post with rings, a neck of leaves, a globe like an acorn. 3.5 m.
function lamp(ctx, G, D, u, v, y, near) {
  G.use(PAINT, { sty: STY.mcPaint, rough: 0.55, seed: Math.round(u * 3 + v) }); const B = near ? D : G, turn = (P, n, o) => B.lathe(u, v, P.map(([r, h]) => [r, y + h]), n, o);
  if (near) { D.use(CAST, { sty: STY.mcPost, rough: 0.94, seed: Math.round(u) }); D.box(u - 0.24, y - 0.25, v - 0.24, u + 0.24, y + 0.1, v + 0.24, 'b'); D.use(PAINT, { sty: STY.mcPaint, rough: 0.5, seed: Math.round(u * 3 + v) });
    D.box(u - 0.19, y + 0.1, v - 0.19, u + 0.19, y + 0.17, v + 0.19, 'b'); turn([[0.18, 0.17], [0.182, 0.2], [0.15, 0.235], [0.14, 0.26]], 24);
    const n = 12, rows = [[0.138, 0.26, 0.01], [0.13, 0.36, 0.014], [0.108, 0.6, 0.013], [0.09, 0.78, 0.008]], o = B.n, m = n * 6; for (const [r, h, d] of rows) for (let i = 0; i <= m; i++) { const a = i / m * 2 * Math.PI, f = Math.cos(a * n), q = r - d * (0.5 - 0.5 * f), t = d * n * 0.5 * Math.sin(a * n) / q, c = Math.cos(a), s = Math.sin(a), l = Math.hypot(1, t); B.v(u + c * q, y + h, v + s * q, (c - s * -t) / l, 0.06, (s + c * -t) / l, 0, 0); } for (let j = 0; j + 1 < rows.length; j++) for (let i = 0; i < m; i++) { const a = o + j * (m + 1) + i, b = a + m + 1; B.t(a, b, a + 1); B.t(a + 1, b, b + 1); } // flutes
    turn([[0.092, 0.78], [0.112, 0.8], [0.114, 0.825], [0.094, 0.845], [0.072, 0.87], [0.062, 0.93], [0.055, 1.4], [0.049, 2.3], [0.046, 2.72], [0.06, 2.735], [0.066, 2.76], [0.06, 2.785], [0.046, 2.8], [0.05, 2.86], [0.072, 2.91], [0.098, 2.95], [0.112, 2.975], [0.116, 3.0], [0.1, 3.012]], 20);
    D.use(GLOBE, { sty: STY.mcGlobe, rough: 0.28, ex: 26 }); turn([[0.1, 3.01], [0.125, 3.04], [0.155, 3.1], [0.168, 3.17], [0.166, 3.24], [0.15, 3.31], [0.118, 3.375], [0.08, 3.42], [0.052, 3.45], [0.04, 3.47], [0.026, 3.5], [0, 3.512]], 28, { smooth: true }); }
  else { turn([[0.19, 0], [0.18, 0.2], [0.13, 0.3], [0.09, 0.8], [0.06, 0.9], [0.05, 2.9], [0.11, 3.0]], 6); G.use(GLOBE, { sty: STY.mcGlobe, rough: 0.3, ex: 26 }); turn([[0.11, 3.0], [0.168, 3.17], [0.14, 3.34], [0, 3.5]], 6); }
  const g = spot(u, v); ctx.glow([g[0], y + 3.2, g[1]], { cd: 260, tone: 0, reach: 11, seen: 0.06 });
}
const at = (L, x) => { if (x <= L[0][0]) return L[0][1]; for (let i = 1; i < L.length; i++) if (x <= L[i][0]) { const [a, p] = L[i - 1], [b, q] = L[i]; return p + (q - p) * (x - a) / (b - a); } return L.at(-1)[1]; };
const done = (ctx, list) => { for (const [name, G, o] of list) if (G?.n) { settle(G, ...MID, TURN); ctx.put(name, G, o); } };

// ---- the northern side ----
const HEAD = [[-103.1, 74.43], [-98.1, 74.47], [-94.1, 74.48], [-89.4, 74.46], [-85.1, 74.44], [-80.6, 74.44], [-76.4, 74.45], [-71.9, 74.46], [-67.6, 74.46], [-63.2, 74.48], [-59.1, 74.47], [-54.9, 74.52], [-46, 74.54], [-36.5, 74.55]];
// Clipped shrubs along the drive: u, v, height. They stand in a bed a little above the promenade; about one every metre and a half, no two alike.
const BALLS = [[-88, -63.5, 0.6], [-86.6, -63.5, 0.72], [-85.1, -63.6, 0.9], [-83.4, -63.5, 0.91], [-81.9, -63.6, 0.87], [-80.6, -63.6, 0.85], [-78.9, -63.6, 0.94], [-77.4, -63.6, 0.86], [-75.9, -63.7, 0.91], [-74.3, -63.8, 0.93], [-72.8, -63.7, 0.95], [-71.1, -63.7, 0.95], [-69.7, -63.7, 0.84], [-68.1, -63.7, 0.99], [-66.6, -63.7, 1], [-64.9, -63.7, 0.96], [-63.3, -63.8, 0.93], [-61.2, -63.7, 0.95], [-59.6, -64, 0.61], [-58.1, -63.8, 0.78], [-56.6, -63.7, 0.85], [-55.3, -63.7, 0.95], [-53.8, -63.7, 0.84], [-52.2, -63.7, 0.8], [-50.9, -63.6, 0.84], [-49.4, -63.8, 0.86], [-47.9, -63.8, 0.78],
  [-46.3, -63.7, 0.99], [-44.7, -63.6, 0.84], [-43.1, -63.9, 0.76], [-41.6, -63.8, 0.76], [-39.6, -63.9, 1.05], [-37, -63.9, 0.96], [-35.4, -63.7, 0.86], [-33.7, -63.9, 1], [-32.2, -63.7, 0.89], [-30.8, -63.6, 0.77], [-29.4, -63.9, 0.83], [-27.9, -63.8, 0.75], [-26.4, -63.9, 0.9], [-24.9, -63.9, 0.84], [-23.2, -63.9, 0.69], [-21.7, -63.9, 0.69], [-20.3, -63.9, 0.77], [-18.7, -64, 0.8], [-17.3, -64, 0.8], [-15.7, -64, 0.86], [-14.3, -64.1, 0.85], [-12.5, -63.7, 1], [-11.1, -63.8, 0.8], [-9.4, -64, 1],
  [5.1, -64, 0.79], [6.5, -63.8, 0.86], [8.6, -64, 0.68], [11.1, -64.2, 0.82], [12.9, -64.2, 0.96], [14.4, -64.1, 0.66], [15.9, -64.1, 0.67], [17.4, -64.3, 0.71], [19.4, -64, 1.1], [22.1, -64.3, 0.75], [23.6, -64.4, 0.77], [25.1, -64.2, 0.78], [26.4, -64.3, 0.74], [28.2, -64.2, 0.9], [29.6, -64.3, 0.77], [31.1, -64.3, 0.58], [32.6, -64.3, 0.75], [34.1, -64.3, 0.72], [35.9, -64.3, 0.84], [37.6, -64.4, 0.82], [38.9, -64.2, 0.87], [52.6, -64.1, 0.64], [54.4, -64.2, 1.1], [55.9, -64.4, 1], [57.4, -64.2, 1.05], [59.1, -64.4, 0.96], [60.6, -64.4, 0.98], [62.4, -64.7, 1.1], [63.8, -64.4, 0.89], [65.9, -64.5, 1.05], [67.6, -64.2, 1], [69.1, -64.4, 0.9], [71.4, -64.4, 1.1], [73, -64.1, 0.94], [74.5, -64.1, 0.97]];
const balls = (T, a, b) => BALLS.filter(([u]) => u > a && u <= b).forEach(([u, v, h], i) => { const r = 0.5 + 0.28 * (h - 0.6) + 0.07 * Math.sin(u * 5.1); bush(T, u, v, 74.62, r, h + 0.16, { cols: i % 5 === 3 ? [0x46541f, 0x84843a] : BALL, size: 0.056, slim: 0.6, many: 1050, gap: 0.5, seed: 40 + Math.round(u * 10), rich: true, fat: 0.1 }); });

// West of the broad steps: bank with its hedge.
export function northWest(ctx, near) {
  const G = ctx.geo(), D = near ? ctx.geo() : null, T = layers(ctx, near), line = []; for (let u = -102.4; u <= -54.5; u += 2.2) line.push([u, -56.72 + 0.05 * Math.sin(u * 1.3), at(HEAD, u) - 0.03, 0.56 + 0.05 * Math.sin(u * 0.9) + 0.035 * Math.sin(u * 2.3 + 1)]);
  hedge(T, line, { wide: 1.0, high: 0.6, side: BOX, top: [0x3a5522, 0x71893a], size: 0.056, slim: 0.6, many: 820, gap: 0.66, turned: 0.2, wave: 0.045, seed: 61 });
  for (const [u, y] of HEAD) if (u < -54) post(D ?? G, u, -57.42, y, near); balls(T, -95, -45.5); for (const [u, v, y] of [[-55.1, -48.5, 72.78], [-45.1, -48.35, 72.72], [-102.1, -48.4, 72.95]]) lamp(ctx, G, D, u, v, y, near);
  done(ctx, [['Concourse, north', G], ['Concourse, posts and lamps', D, { feature: 0.05 }], ...pieces(T, 0.05, 'Concourse, hedges')]);
}
// Between the two flights of broad steps: ivy on both sides of the gentle ways, rails along them.
const bed = (u, v) => 72.62 + 1.86 * Math.max(0, Math.min(1, (-48 - v) / 9.6)) - 0.004 * (u + 46); // height of the soil there
export function northMiddle(ctx, near) {
  const G = ctx.geo(), D = near ? ctx.geo() : null, T = layers(ctx, near), W = ctx.thin(), R = dice(311), up = u => -53.5 - 3.5 * (u + 46.35) / 16.95, down0 = u => -52.9 + 3.9 * (u + 46.35) / 27.75, down1 = u => -51.2 + 3.8 * (u + 46.35) / 25.65, list = [];
  for (let u = -45.6; u < -17; u += 1.2) for (let v = -57.9; v < -47.6; v += 1.15) { const a = u + 0.6 * (R() - 0.5), b = v + 0.6 * (R() - 0.5), mid = b > up(Math.min(a, -29.4)) + 0.55 && b < down0(Math.min(a, -18.6)) - 0.55 && a > -44.6, low = b > down1(Math.min(a, -20.7)) + 0.5 && b < -47.9 && a < -21, top = a < -36 && a > -45.7 && b < -57.1 + 0.2; if (!mid && !low && !top) continue; list.push([a, b, bed(a, b) + (mid ? 0.12 : 0), 0.86 + 0.3 * R(), (mid ? 0.62 : 0.5) + 0.25 * R()]); }
  list.forEach(([u, v, y, r, h], i) => bush(T, u, v, y - 0.15, r, h, { cols: i % 7 === 2 ? [0x3a3d1c, 0x77713a] : IVY, ...(u < -29 && v > -54 - (u + 46) * 0.1 ? { leaves: ivy, size: 0.135, slim: 1.05, many: 88 } : { size: 0.12, slim: 0.9, many: 96 }), gap: 0.5, seed: 700 + i }));
  balls(T, -45.5, -9); for (const [u, v, y] of [[-7.1, -48.4, 72.4]]) lamp(ctx, G, D, u, v, y, near);
  const P = (a, b, f, y0, y1) => Array.from({ length: 9 }, (_, i) => { const u = a + (b - a) * i / 8, p = spot(u, f(u)); return [p[0], y0 + (y1 - y0) * i / 8, p[1]]; }); railing(W, P(-46.1, -19, u => down0(u) - 0.02, 73.74, 72.54), { high: 0.9, gap: 9, post: 2.6, col: IRON, bars: false, r: 0.012, rail: 0.021, foot: 0.45, posts: 0.021 }); railing(W, P(-46.1, -29.6, u => up(u) + 0.02, 73.76, 74.48), { high: 0.9, gap: 9, post: 2.6, col: IRON, bars: false, r: 0.012, rail: 0.021, foot: 0.45, posts: 0.021 });
  done(ctx, [['Concourse, north', G], ['Concourse, lamps', D, { feature: 0.05 }], ...pieces(T, 0.08, 'Concourse, ivy')]); ctx.wires('Concourse, rails', W, { round: true });
}
