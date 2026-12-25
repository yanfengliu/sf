import { STY } from '../../src/world/assets/landmarks/styles.js';
import { settle } from './kit.js';
import { AT } from './city-hall/plan.js';
import { hedge, layers, pieces } from './hedge.js';

// What grows clipped round City Hall: hedges along the moats and the carriage drive, a tall block on the west side, the rims of the planters before the south door; and the rails of the moats.
// Axes of City Hall (u to Polk Street, v to Grove Street), heights above the sea; lines and heights from the laser points of 2023, the kind of plant and the shape of the rails are guessed after photographs (notes.md).
const box = { side: [0x2c431f, 0x46642c], top: [0x39552a, 0x55773a], size: 0.07, many: 105, step: 0.4, slim: 0.62 };
const along = (P, d) => P.map((p, i) => { const a = P[Math.max(0, i - 1)], b = P[Math.min(P.length - 1, i + 1)], l = Math.hypot(b[0] - a[0], b[1] - a[1]); return [p[0] - (b[1] - a[1]) / l * d, p[1] + (b[0] - a[0]) / l * d, ...p.slice(2)]; });

// Round a moat, in the quarter with the signs e (east or west) and s (south or north); ground and top at a few places of the way round.
const MOAT = (e, s, H) => [[47.1, 14.2], [47.1, 30], [47.1, 46.6], [49.7, 47.4], [49.7, 59.1], [46.9, 62.6], [43.9, 65.3]].map(([u, v], i) => [e * u, s * v, ...H[i]]);
const LINES = [
  // [line of [u, v, ground, height], width]
  [MOAT(1, -1, [[20.25, 0.85], [20.3, 0.82], [20.33, 0.8], [20.33, 0.8], [20.34, 0.8], [20.36, 0.8], [20.4, 0.8]]), 1], [MOAT(1, 1, [[20.08, 0.62], [19.98, 0.68], [19.82, 0.72], [19.8, 0.72], [19.7, 0.8], [19.68, 0.82], [19.66, 0.84]]), 1],
  [MOAT(-1, -1, [[21.13, 1.1], [21.2, 1.3], [21.22, 1.4], [21.2, 1.4], [21.2, 1.2], [21.2, 1], [21.18, 0.95]]), 1.1], [MOAT(-1, 1, [[20.58, 0.7], [20.5, 0.78], [20.3, 0.95], [20.3, 0.95], [20.12, 1.1], [20.08, 1.1], [20.06, 1.1]]), 1.1],
  // outside the carriage drive
  [along([[-39.4, -81.6, 21.2, 1], [-39, -79, 21.2, 1], [-37.3, -76.3, 21.2, 1], [-34.7, -73.3, 21.2, 1], [-31.3, -70.7, 21.15, 1.02], [-28, -69, 21.08, 1.06], [-24.8, -67.8, 21.05, 1.08]], 0.75), 1], [along([[24.8, -67.7, 20.4, 1.05], [27.3, -68.7, 20.4, 1.05], [31.3, -71, 20.42, 1.05], [35.3, -74.7, 20.43, 1.05], [38, -78, 20.42, 1.05], [39.5, -81.6, 20.4, 1.05]], 0.75), 1],
  // north edges of its two beds, and beside the way through the middle
  [[[-31.6, -81.6, 21.02, 0.8], [-18, -81.6, 20.9, 0.82], [-6.6, -81.6, 20.76, 0.86]], 0.9], [[[6.6, -81.6, 20.66, 0.86], [18, -81.6, 20.56, 0.82], [32, -81.6, 20.42, 0.8]], 0.9], [[[-4.7, -80.2, 20.74, 0.95], [-4.7, -75, 20.7, 1]], 0.8], [[[4.7, -75, 20.6, 1], [4.7, -80.2, 20.64, 0.95]], 0.8],
  // beside the south forecourt
  [[[-23.2, 80.2, 18.95, 2.1], [-23.2, 74, 19.45, 1.7], [-23.2, 67.6, 19.95, 1.25]], 1], [[[23.4, 67.6, 19.6, 0.5], [23.4, 74, 19.25, 0.8], [23.4, 80.2, 18.92, 1.08]], 1],
  // rims of the planters
  ...[-1, 1].map(s => [[[4.7, 81.9], [4.7, 75.3], [5.5, 73.9], [7, 72.85], [11.7, 72.85], [13.5, 73.65], [14.6, 75.3], [15.15, 78], [15.15, 81.9]].map(([u, v]) => [s * u, v, 19.02, 0.95]), 1.2]),
];

export default (ctx, near) => {
  const T = layers(ctx, near), G = near ? ctx.geo() : T.mean, L = ctx.thin(), B = near ? ctx.thin() : null; let seed = 40;
  for (const [line, wide] of LINES) hedge(T, line, { ...box, wide, high: Math.max(...line.map(p => p[3])), seed: seed++, foot: 0.5 });
  hedge(T, [[-53.4, -41.6, 20.48, 1.7], [-53.4, -28, 20.42, 1.78], [-53.4, -14.6, 20.3, 1.85]], { ...box, wide: 5, high: 1.85, step: 0.6, wave: 0.1, turned: 0.5, many: 60, size: 0.09, seed: 71, foot: 0.5 }); // the tall block beside the west steps
  // rails on a low curb round the moats
  for (const e of [1, -1]) for (const s of [1, -1]) { const y = e > 0 ? (s > 0 ? 19.95 : 20.3) : s > 0 ? 20.45 : 21.18, P = [[45.95, 13.6], [45.95, 47], [48.5, 47.05], [48.5, 58.9], [46.1, 61.4], [43.5, 62.8], [40.5, 66.6], [24.4, 66.6]].map(([u, v], i) => [e * u, s * v, y - (s > 0 ? 0.04 * i : -0.01 * i)]);
    for (let i = 0; i + 1 < P.length; i++) { const a = P[i], b = P[i + 1], l = Math.hypot(b[0] - a[0], b[1] - a[1]), nx = (b[1] - a[1]) / l * 0.13, nz = -(b[0] - a[0]) / l * 0.13, f = (t, h) => [a[0] + (b[0] - a[0]) * t, a[2] + (b[2] - a[2]) * t + h, a[1] + (b[1] - a[1]) * t], n = Math.max(1, Math.round(l / 2.4)), t0 = Math.min(a[2], b[2]);
      G.use(0xa7a297, { sty: STY.concrete }); for (const k of [1, -1]) { const [p, q] = k > 0 ? [a, b] : [b, a]; G.wall(p[0] - nx * k, p[1] - nz * k, q[0] - nx * k, q[1] - nz * k, 17.4, t0 + 0.16); } G.quad(a[0] - nx, t0 + 0.16, a[1] - nz, b[0] - nx, t0 + 0.16, b[1] - nz, b[0] + nx, t0 + 0.16, b[1] + nz, a[0] + nx, t0 + 0.16, a[1] + nz); G.quad(b[0] - nx, t0 + 0.16, b[1] - nz, a[0] - nx, t0 + 0.16, a[1] - nz, a[0] + nx, t0 + 0.16, a[1] + nz, b[0] + nx, t0 + 0.16, b[1] + nz);
      L.use(0x9b9a92); for (const h of near ? [0.3, 1.02] : [1.02]) L.seg(...f(0, h), ...f(1, h), 0.018); for (let k = 0; k <= n; k++) if (near || k === n) L.seg(...f(k / n, 0.05), ...f(k / n, 1.2), 0.028); if (near) { const m = Math.round(l / 0.27); B.use(0x9b9a92); for (let k = 1; k < m; k++) B.seg(...f(k / m, 0.3), ...f(k / m, 1.14), 0.009); } } }
  for (const [name, g, o] of [...pieces(T, box.size, 'hedges'), ...(near ? [['curb of the moats', G]] : [])]) { settle(g, ...AT); ctx.put(name, g, o); }
  const c = Math.cos(AT[2]), s = Math.sin(AT[2]); for (const M of [L, B]) if (M) for (let i = 0; i < M.n; i++) for (const Q of [M.A, M.B]) { const j = i * 4, x = Q[j], z = Q[j + 2]; Q[j] = AT[0] + x * c + z * s; Q[j + 2] = AT[1] - x * s + z * c; }
  ctx.wires('rails of the moats', L, { round: true }); if (B) ctx.wires('bars of the moats', B, { round: true, feature: 0.03 });
};
