import { HEDGE, ROCKS, SHRUBS, TREES, W } from './palace-plan.js';
import { BUSHES } from './tunnel-tops.js';

// Palace of Fine Arts: every tree and bush of the grounds stands where the laser scan of 2023 shows it (heights and crowns: that scan; kinds: photographs, see notes.md).
const wet = (x, z) => x > 60 && x < 116 && z > 74 && z < 97, low = (x, z, h, r, species = 'shrub') => ({ species, at: W(x, z).map(v => +v.toFixed(2)), h, r }), clipped = HEDGE.slice(0, HEDGE.length / 2).map((p, i) => [(p[0] + HEDGE[HEDGE.length - 1 - i][0]) / 2, (p[1] + HEDGE[HEDGE.length - 1 - i][1]) / 2]);
const hedge = clipped.slice(1).flatMap((q, i) => { const p = clipped[i], d = Math.hypot(q[0] - p[0], q[1] - p[1]), n = Math.max(1, Math.round(d / 1.5)); return Array.from({ length: n }, (_, k) => [p[0] + (q[0] - p[0]) * k / n, p[1] + (q[1] - p[1]) * k / n]); });
// Low bushes on the bark behind the boulders, about two metres apart, by chance but always the same: x, z, height, radius.
const chance = (i, k) => { const v = Math.sin(i * 127.1 + k * 311.7) * 43758.5453; return v - Math.floor(v); }, bushes = [];
{ let next = 1; let d = 0; ROCKS.slice(1).forEach((b, i) => { const a = ROCKS[i], l = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1e-6; for (; next < d + l; next += 1.5 + 1.3 * chance(bushes.length, 3)) { const t = (next - d) / l, n = bushes.length, o = 1.25 + 1.7 * chance(n, 0), h = 0.6 + 0.75 * chance(n, 1); bushes.push([a[0] + (b[0] - a[0]) * t + (b[1] - a[1]) / l * o, a[1] + (b[1] - a[1]) * t - (b[0] - a[0]) / l * o, h, h * (0.62 + 0.3 * chance(n, 2))]); } d += l; }); }
// Before the two colonnades the planting is higher, as photographs of the south shore show it: a thicket behind the low row, head-high and more, with gaps. Free stay the two places where people stand at the water.
const FREE = [[-71.4, 34.5, 2.6], [-72.7, 33.3, 2.6], [-69.2, 27.8, 2.2], [69.2, 27.8, 2.2]], thicket = [];
{ let next = 0.8, d = 0, n = 0; ROCKS.slice(1).forEach((b, i) => { const a = ROCKS[i], l = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1e-6; for (; next < d + l; next += 1.1 + 1.5 * chance(n, 13)) { n++; const t = (next - d) / l, o = 1.9 + 2.1 * chance(n, 10), x = a[0] + (b[0] - a[0]) * t + (b[1] - a[1]) / l * o, z = a[1] + (b[1] - a[1]) * t - (b[0] - a[0]) / l * o, dense = 0.5 + 0.5 * Math.sin(next * 0.23 + 1.3) * Math.sin(next * 0.071 + 0.4); if ((Math.abs(x) < 39 && z > -6) || chance(n, 11) > 0.35 + 0.65 * dense || FREE.some(([u, v, r]) => Math.hypot(x - u, z - v) < r)) continue; const big = o > 3.1 && chance(n, 12) > 0.72, h = big ? 2.5 + 0.8 * chance(n, 14) : 1.15 + 1.25 * chance(n, 14) * (0.5 + 0.5 * dense); thicket.push([x, z, h, h * (big ? 0.44 : 0.50 + 0.22 * chance(n, 15)), big ? 'pittosporum' : 'shrub']); } d += l; }); }
export default {
  drop: [[0, 0, 52], [0, 62, 62], [46, 12, 50], [-46, 12, 50], [82, 30, 42], [-82, 30, 42], [100, 88, 38], [-100, 88, 37], [112, 112, 14], [-124, 112, 14], [-122, 46, 17], [118, 46, 17], [-124, 8, 16], [60, 110, 17], [-60, 110, 17], [116, 6, 12], [30, 110, 17], [-30, 110, 17], [84, 112, 14], [-88, 112, 14]].map(([x, z, r]) => [...W(x, z).map(v => +v.toFixed(1)), r]),
  add: [
    ...TREES.map(([species, x, z, h, r]) => ({ species, at: W(x, z).map(v => +v.toFixed(2)), h, r, ...(wet(x, z) ? { y: 2.1 } : {}) })),
    ...SHRUBS.map(([x, z], i, l) => i % 2 ? null : low(x, z, ...l[i + 1])).filter(Boolean), ...bushes.map(b => low(...b)), ...thicket.map(b => low(...b)), ...hedge.map(([x, z]) => low(x, z, 1.9, 1.3, 'privet')),
    ...BUSHES,
  ],
};
