import { boulder, dice } from '../../src/world/assets/landmarks/rocks.js';
import { HUNTINGTON, RAINBOW } from './plan.js';
import { LEVEL, PARTS, POOL, side } from './water.js';

// The far version holds more triangles than other landmarks may (9,000 instead of 6,000), so that the two look alike while zooming.
// Rocks around the water: a face of boulders under every ledge, larger ones at both ends of its lip, and loose ones down the banks. Heights are the laser's; which rock lies where is a throw of dice.
const COL = [0x4c463b, 0x575043, 0x413c32, 0x3b3f2d, 0x54493a, 0x454a35];
const build = ({ ledges, banks }, seed, pool = []) => (ctx, near) => {
  const G = ctx.geo(), F = ctx.geo(), rnd = dice(seed); let no = 0;
  const rock = (g, x, y, z, a, b, c, rot, level, half = -1) => { if (!near && half >= 0) { if (half % 2) { no++; return; } a *= 1.5; c *= 1.35; } /* from afar one rock stands for two */ boulder(g, x, y, z, a, b, c, { rot, seed: seed * 40 + no++, level, cuts: 26, dent: 0.10, col: COL[(rnd() * COL.length) | 0], lying: false }); };
  const ground = (b, o) => { const at = [-5, -3.5, -2.2, 0, 2.2, 3.5, 5]; let i = 0; while (i < 5 && o > at[i + 1]) i++; const k = (o - at[i]) / (at[i + 1] - at[i]); return b[4 + i] + (b[5 + i] - b[4 + i]) * k; };
  ledges.forEach((l, no2) => { const [x0, z0, x1, z1, y, foot, w] = l, { t, n, long } = side(l), turn = Math.atan2(-n[1], n[0]), H = y - foot, rows = Math.max(1, Math.round(H / 0.95)), h = H / rows;
    for (let r = 0; r < rows; r++) { const m = Math.round((w + 0.9) / 1.05), top = y - r * h; for (let i = 0; i < m; i++) { const o = ((i + 0.5 + (r % 2 ? 0.25 : -0.25)) / m - 0.5) * (w + 0.9), back = 0.62 - r * 0.10 + 0.14 * rnd(), b = h * (0.72 + 0.2 * rnd()); rock(G, x1 - t[0] * back + n[0] * o, top - b - (r ? 0 : 0.06), z1 - t[1] * back + n[1] * o, 0.66 + 0.2 * rnd(), b, 0.52 + 0.16 * rnd(), turn + (rnd() - 0.5) * 0.5, near ? 2 : 0, r ? i : -1); } }
    for (const s of [-1, 1]) { const o = s * (w / 2 + 0.62 + 0.25 * rnd()), b = 0.5 + 0.35 * rnd(); rock(G, x1 - t[0] * 0.5 + n[0] * o, y + 0.32 - b * 0.5, z1 - t[1] * 0.5 + n[1] * o, 0.62 + 0.3 * rnd(), b, 0.75 + 0.4 * rnd(), rnd() * 6.28, near ? 2 : 0); if (H > 2) rock(G, x1 + t[0] * 0.25 + n[0] * o * 1.12, y - H * 0.5, z1 + t[1] * 0.25 + n[1] * o * 1.12, 0.7 + 0.3 * rnd(), H * 0.34, 0.8 + 0.3 * rnd(), rnd() * 6.28, near ? 2 : 0); }
    for (let i = 0; i < 3; i++) { const o = (rnd() - 0.5) * (w + 1.2), q = 0.95 + 0.7 * rnd(), a = 0.22 + 0.24 * rnd(); rock(F, x1 + t[0] * q + n[0] * o, foot + a * 0.1, z1 + t[1] * q + n[1] * o, a * 1.3, a * 0.8, a, rnd() * 6.28, 2); }
    // a rock stands in the lip where the water parts; the sides of the ledge are rock from the hill up
    const P = PARTS[no2 % PARTS.length]; for (let i = 1; i < P.length; i++) { const o = (P[i - 1][1] + P[i][0]) / 2 * w, a = Math.max(0.24, (P[i][0] - P[i - 1][1]) * w * 0.62); rock(G, x1 - t[0] * 0.12 + n[0] * o, y - 0.10, z1 - t[1] * 0.12 + n[1] * o, a, 0.42, 0.5, turn + (rnd() - 0.5) * 0.6, near ? 2 : 0); }
    const near2 = (x, z) => banks.reduce((a, b) => { const d = (b[0] - x) ** 2 + (b[1] - z) ** 2; return d < a[0] ? [d, b] : a; }, [1e9])[1];
    for (const s of [-1, 1]) for (let q = 0.3; q < long; q += 0.95) { const o = s * (w / 2 + 0.55 + 0.2 * rnd()), x = x0 + t[0] * q + n[0] * o, z = z0 + t[1] * q + n[1] * o, g = ground(near2(x, z), o); for (let h0 = Math.min(g, y - 0.2); h0 < y + 0.15; h0 += 0.72) rock(G, x + (rnd() - 0.5) * 0.2, h0 + 0.12, z + (rnd() - 0.5) * 0.2, 0.62 + 0.25 * rnd(), 0.5 + 0.12 * rnd(), 0.6 + 0.25 * rnd(), rnd() * 6.28, near ? 2 : 0); } });
  for (const b of banks) for (const s of [-1, 1]) for (let i = 0; i < 2; i++) { const o = s * (1.9 + 2.6 * rnd() * rnd()), a = 0.42 + 0.75 * rnd() * rnd(), q = (rnd() - 0.5) * 1.4; rock(i ? F : G, b[0] - b[3] * o + b[2] * q, ground(b, o) - a * 0.18, b[1] + b[2] * o + b[3] * q, a * 1.15, a * 0.8, a, rnd() * 6.28, near ? 2 : 0); }
  // rocks lie around the pool, half in the water
  const cx = pool.reduce((a, p) => a + p[0], 0) / pool.length, cz = pool.reduce((a, p) => a + p[1], 0) / pool.length; for (const [x, z] of pool) { if (rnd() < 0.12) continue; const a = 0.34 + 0.42 * rnd() * rnd(), l = Math.hypot(x - cx, z - cz), k = 0.12 + 0.3 * rnd(); rock(G, x + (x - cx) / l * k, LEVEL + a * (0.05 + 0.2 * rnd()), z + (z - cz) / l * k, a * 1.35, a * 0.72, a, Math.atan2(-(x - cx), z - cz) + (rnd() - 0.5) * 0.9, near ? 2 : 0); }
  ctx.put('rocks', G); if (near) ctx.put('small-rocks', F, { feature: 0.2 });
};
export const huntington = build(HUNTINGTON, 5, POOL), rainbow = build(RAINBOW, 8);
