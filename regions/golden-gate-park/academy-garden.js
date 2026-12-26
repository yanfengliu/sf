import { bush, dice, layers, pieces } from './garden.js';
import { stand } from './japan.js';
import { FLOOR, PLACE } from './academy.plan.js';
import { level } from './academy.ground.js';

// What grows low before the Academy of Sciences: ferns along the walls under the open strips of the canopy, beds with rows of low shrubs beside the forecourt, ropes along the walks. The palms are in trees.js.
// Rows and hedges: laser scan of 2023; kinds and colours: photographs of 2018 to 2026 (notes.md). Which plant stands where in a row is drawn by lot.
const { max, round } = Math;
// step: from one plant to the next, fat: how far its leaves reach beyond its body
const FERN = { cols: [0x24401d, 0x44682f], size: 0.24, slim: 0.24, many: 80, fat: 0.13, step: 2.1 }, HEDGE = { cols: [0x22381c, 0x3f5e2a], size: 0.12, slim: 0.55, many: 150, fat: 0.09, step: 1.1 }, ORANGE = { cols: [0x4a5a2a, 0x76803c], size: 0.13, slim: 0.4, many: 130, bloom: [0xb4581c, 0.3], fat: 0.1, step: 1.6 }, MAUVE = { cols: [0x515546, 0x7a7a68], size: 0.12, slim: 0.35, many: 140, bloom: [0x6e5872, 0.35], fat: 0.1, step: 1.7 }, GREEN = { cols: [0x4a6428, 0x7d8c3c], size: 0.12, slim: 0.45, many: 120, fat: 0.1, step: 1.75 }, LOW = { cols: [0x31501f, 0x5a7630], size: 0.12, slim: 0.6, many: 110, fat: 0.1, step: 1.4 };
// rows of the two beds: [x0, x1, z0, z1, height, kind]
const ROWS = [
  [-33.2, -20, 57.2, 58.9, 0.72, HEDGE], [-23.6, -19, 51.3, 53.2, 0.66, ORANGE], [-26.4, -25.2, 51.2, 52.4, 0.6, ORANGE], [-27.4, -19, 48, 50.6, 0.3, MAUVE], [-34.6, -26.8, 52.4, 53.6, 0.24, GREEN], [-31, -19, 54.2, 56.4, 0.22, GREEN], [-24.4, -19, 59.6, 61.6, 0.2, LOW],
  [18.9, 33, 57.3, 58.9, 0.78, HEDGE], [19, 27, 52.2, 53.8, 0.42, ORANGE], [19, 31, 48.2, 50.8, 0.26, MAUVE], [19, 29, 54.6, 56, 0.24, GREEN], [18.9, 26, 59.6, 61.6, 0.2, LOW]];
export default (ctx, near) => {
  const F = stand(...PLACE), T = layers(ctx, near), W = ctx.thin(); for (const g of [T.mean, T.dark, T.leaf]) if (g) F(g);
  const row = ([x0, x1, z0, z1, h, kind], k, y) => { const R = dice(300 + k), nx = max(1, round((x1 - x0) / kind.step)), nz = max(1, round((z1 - z0) / kind.step)), a = (x1 - x0) / nx, b = (z1 - z0) / nz; for (let i = 0; i < nx; i++) for (let j = 0; j < nz; j++) { const x = x0 + (i + 0.5 + (R() - 0.5) * 0.3) * a, z = z0 + (j + 0.5 + (R() - 0.5) * 0.2) * b; bush(T, x, z, (y ?? level(x, z)) - 0.03, max(a, b) * 0.56, h * (0.78 + 0.4 * R()), { ...kind, seed: 1000 * k + i * 20 + j }); } };
  ROWS.forEach((r, k) => row(r, k)); [[-64, -26, 0.8], [28.6, 63.4, 0.75]].forEach(([a, b, h], k) => row([a, b, 41, 44.6, h, FERN], 40 + k, FLOOR - 0.06));
  // ropes on short posts along the walks and above the low walls
  if (near) { const wire = (p, q, r, col) => { const [a, b] = F.w(p[0], p[2]), [c, d] = F.w(q[0], q[2]); W.use(col); W.seg(a, p[1], b, c, q[1], d, r); }; for (const [x0, x1, z] of [[-45, -19.6, 61.6], [-58, -29, 47.95], [34, 68, 61.6], [34, 68, 47.95]]) { const n = round((x1 - x0) / 2.6); let last = null; for (let i = 0; i <= n; i++) { const x = x0 + (x1 - x0) * i / n, y = level(x, z), p = [x, y + 0.62, z]; wire([x, y - 0.1, z], [x, y + 0.7, z], 0.035, 0x6d6252); if (last) for (let k = 0; k < 4; k++) { const at = t => [last[0] + (p[0] - last[0]) * t, last[1] + (p[1] - last[1]) * t - 0.7 * t * (1 - t), z]; wire(at(k / 4), at((k + 1) / 4), 0.012, 0x857863); } last = p; } } ctx.wires('rope', W, {}); }
  for (const [n, g, o] of pieces(T, 0.1, 'shrubs')) if (g?.n) ctx.put(n, g, o);
};
