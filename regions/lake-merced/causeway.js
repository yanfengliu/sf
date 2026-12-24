import { STY } from '../../src/world/assets/landmarks/styles.js';
import { shade } from '../../src/world/assets/landmarks/mesh.js';
import { dice } from '../../src/world/assets/landmarks/rocks.js';

// The causeway between South and Impound Lake: a white concrete balustrade on each side, one across each end with a gap for people on foot. Lines and heights from the laser scan, its make from a photograph (data/raw/photos/lakes, March 2018).
export const NORTH = [[-6013.35, 9899.71, 8.52], [-6001.83, 9896.25, 8.55], [-5973.06, 9887.75, 8.63], [-5944.31, 9879.19, 8.71], [-5915.54, 9870.69, 8.79], [-5884.29, 9861.35, 8.87]], SOUTH = [[-6010.86, 9908.05, 8.52], [-5999.42, 9904.56, 8.55], [-5970.64, 9896.1, 8.63], [-5941.87, 9887.57, 8.71], [-5913.14, 9878.95, 8.79], [-5881.19, 9869.27, 8.87]];
const part = (a, b, t) => [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t, a[2] + (b[2] - a[2]) * t], W = [NORTH[0], SOUTH[0]], E = [NORTH.at(-1), SOUTH.at(-1)];
export const RUNS = [NORTH, SOUTH, [W[0], part(...W, 0.47)], [part(...W, 0.6), W[1]], [E[0], part(...E, 0.42)], [part(...E, 0.55), E[1]]];
const WHITE = 0xd3d2cd, WORN = 0xb9b7ac, TOP = 0x9c9880;
export default (ctx, near) => {
  const G = ctx.geo(), rnd = dice(17);
  for (const run of RUNS) for (let i = 0; i + 1 < run.length; i++) {
    const a = run[i], b = run[i + 1], l = Math.hypot(b[0] - a[0], b[1] - a[1]), m = Math.max(1, Math.round(l / 3.05)), rot = Math.atan2(-(b[1] - a[1]), b[0] - a[0]), p = l / m;
    for (let k = 0; k < m; k++) { const t = (k + 0.5) / m, c = part(a, b, t); G.at(c[0], c[2], c[1], rot); const h = p / 2, col = k2 => shade(rnd() < 0.2 ? WORN : WHITE, k2 * (0.94 + 0.1 * rnd())), use = (c3, o = {}) => G.use(c3, { sty: STY.concrete, rough: 0.92, seed: Math.floor(rnd() * 255), ...o });
      // Post at the panel's left end (and one more at the end of the run), a little higher and wider than the rail, its cap in two steps.
      const post = x => { use(col(1)); G.box(x - 0.21, -0.25, -0.21, x + 0.21, 1.08, 0.21, 'b'); use(TOP); G.box(x - 0.235, 1.08, -0.235, x + 0.235, 1.15, 0.235, 'b'); }; post(-h); if (k === m - 1 && i === run.length - 2) post(h);
      const x0 = -h + 0.21, x1 = h - 0.21; use(col(0.98)); G.box(x0, 0.80, -0.17, x1, 1.07, 0.17, 'lrt'); use(TOP, { rough: 1 }); G.quad(x0, 1.07, 0.17, x1, 1.07, 0.17, x1, 1.07, -0.17, x0, 1.07, -0.17); use(col(0.92)); G.box(x0, -0.25, -0.15, x1, 0.16, 0.15, 'lrb');
      // Between rail and foot stand slats with gaps as wide as they are; from afar both together are one paler wall.
      if (near) { const n = Math.max(3, Math.round((x1 - x0) / 0.262)), s = (x1 - x0) / n; for (let j = 0; j < n; j++) { const x = x0 + (j + 0.5) * s; use(col(0.97), { ao: 0.92 }); G.box(x - 0.073, 0.16, -0.105, x + 0.073, 0.80, 0.105, 'tb'); } }
      else { use(shade(WHITE, 0.72)); G.box(x0, 0.16, -0.08, x1, 0.80, 0.08, 'lrtb'); } } }
  ctx.put('Lake Merced causeway', G);
};
