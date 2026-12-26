import { LOOK, bar, board, pole, run, sheet, stand } from './japan.js';
import { boulder } from '../../src/world/assets/landmarks/rocks.js';

// The bridges of the Japanese Tea Garden: the Drum Bridge, nearly half a circle of dark wood; the pair of granite slabs in front of it; the wooden footbridge over the way to the back gate.
// Circle, width and ends: laser scan of 2023. Rails, treads, posts: photographs of 2009 and 2016 (notes.md). x runs along each bridge, z across it, y above the sea.
export const DRUM = [-4407.65, 3503.6, 1.3073], FOOT = [-4434.46, 3494.86, -2.2903];
const { PI, abs, cos, sin, hypot, sqrt, round, min, max } = Math, use = (col, look, o) => G => G.use(col, { ...look, ...o });

export function drumBridge(ctx, near) {
  const F = stand(...DRUM), G = ctx.geo(), W = ctx.geo(); F(G); F(W); const YC = 75.85, R = 2.9, HALF = 0.76, N = near ? 26 : 22, M = near ? 7 : 5;
  const dark = use(0x4b2e27, LOOK.beam, { rough: 0.7 }), rail = use(0x5c382e, LOOK.beam, { rough: 0.62 }), under = use(0x33211b, LOOK.wood, { ao: 0.6 }), worn = use(0x716559, LOOK.wood), riser = use(0x64564a, LOOK.wood), ground = { 1: 75.98, '-1': 76.28 };
  // Along the circle of radius r, then from the angle t0 on out to x1, where it lies `high` above the ground of that end
  const curve = (r, t0, high, x1, n = N, m = M) => { const half = s => { const P = [], y1 = ground[s] + high, p = [r * cos(t0), YC + r * sin(t0)], l = hypot(x1 - p[0], y1 - p[1]) * 0.95, a = [p[0] + sin(t0) * l * 0.42, p[1] - cos(t0) * l * 0.42], b = [x1 - l * 0.42, y1]; for (let i = 0; i < m; i++) { const t = 1 - i / m, q = 1 - t; P.push([0, 1].map(k => q ** 3 * p[k] + 3 * q * q * t * a[k] + 3 * q * t * t * b[k] + t ** 3 * [x1, y1][k])); } return P.map(([x, y]) => [s * x, y]); }; const A = half(-1), B = half(1).reverse(), C = Array.from({ length: n + 1 }, (_, i) => { const t = PI - t0 - (PI - 2 * t0) * i / n; return [r * cos(t), YC + r * sin(t)]; }); return [...A, ...C, ...B]; };
  const top = curve(3.33, 0.55, 0.66, 3.95), mid = curve(3.12, 0.48, 0.42, 3.95), rim = curve(3.0, 0.4, 0.17, 3.95), low = curve(2.58, 0.14, -0.3, 3.05), T = near ? [[-0.038, -0.045], [0.038, -0.045], [0.045, 0.01], [0.03, 0.045], [-0.03, 0.045], [-0.045, 0.01]] : bar(0.085, 0.09);
  for (const z of [-HALF, HALF]) {
    rail(G); run(G, top.map(([x, y]) => [x, y, z]), T); run(G, mid.map(([x, y]) => [x, y, z]), bar(0.055, 0.07));
    dark(G); const w = 0.05, a = z - w, b = z + w, n = rim.length - 1, at = (L, t) => { const q = t * (L.length - 1), i = min(L.length - 2, Math.floor(q)), f = q - i; return [L[i][0] + (L[i + 1][0] - L[i][0]) * f, L[i][1] + (L[i + 1][1] - L[i][1]) * f]; }; // the curved plank that carries the treads: both faces and both edges
    for (const s of [1, -1]) sheet(G, n, 1, (i, j) => { const k = s > 0 ? i : 1 - i, p = at(j ? rim : low, k); return [p[0], p[1], s > 0 ? b : a]; }, { uv: (p, i, j) => [i * n * 0.3, j * 0.4] });
    sheet(G, n, 1, (i, j) => { const p = at(rim, i); return [p[0], p[1], j ? a : b]; }, { face: 1 }); sheet(G, n, 1, (i, j) => { const p = at(low, i); return [p[0], p[1], j ? a : b]; }, { face: -1 });
    if (near) { run(G, curve(2.8, 0.3, 0.02, 3.6).map(([x, y]) => [x, y, z + (z > 0 ? 0.065 : -0.065)]), bar(0.03, 0.06)); }
    rail(G); const k = 17; for (let i = 0; i <= k; i++) { const t = 0.42 + (PI - 0.84) * i / k, c = cos(t), h = sin(t); run(G, [[2.96 * c, YC + 2.96 * h, z], [3.31 * c, YC + 3.31 * h, z]], bar(0.06, 0.06), { caps: 0, up: [0, 0, 1] }); }
    for (const s of [-1, 1]) { const g = ground[s], x = s * 3.98, L = [[0.08, g - 0.4], [0.08, g + 0.66], [0.092, g + 0.67], [0.092, g + 0.71], [0.07, g + 0.72], [0.066, g + 0.75], [0.09, g + 0.8], [0.094, g + 0.86], [0.07, g + 0.93], [0.02, g + 0.98], [0, g + 0.99]]; G.lathe(x, z, near ? L : [[0.08, g - 0.4], [0.085, g + 0.72], [0.09, g + 0.86], [0, g + 0.98]], near ? 14 : 6, near ? { smooth: false } : {}); for (const xx of [3.35]) { rail(G); G.box(s * xx - 0.03, g + 0.1, z - 0.03, s * xx + 0.03, g + (0.66 + 0.06), z + 0.03, 'bt'); } }
  }
  // planks underneath, ribs; the floor: steps below, planks with cleats over the top
  const arc = (r, a, b, n) => Array.from({ length: n + 1 }, (_, i) => { const t = a + (b - a) * i / n; return [r * cos(t), YC + r * sin(t), 0]; }); under(G); run(G, arc(2.66, PI - 0.02, 0.02, N), bar(2 * HALF - 0.08, 0.05)); if (near) for (const z of [-0.26, 0.26]) run(G, arc(2.6, PI - 0.05, 0.05, N).map(([x, y]) => [x, y, z]), bar(0.09, 0.14));
  const y1 = 78.38, e = sqrt(R * R - (y1 - YC) ** 2), t1 = Math.atan2(y1 - YC, e); worn(W); run(W, arc(R - 0.025, PI - t1, t1, near ? 14 : 6), bar(2 * HALF - 0.1, 0.05)); if (near) { riser(W); for (let i = 0; i < 9; i++) { const t = t1 + 0.1 + (PI - 2 * t1 - 0.2) * i / 8, c = cos(t), h = sin(t); run(W, [[(R + 0.012) * c, YC + (R + 0.012) * h, -HALF + 0.12], [(R + 0.012) * c, YC + (R + 0.012) * h, HALF - 0.12]], bar(0.04, 0.03), { up: [c, h, 0] }); } }
  for (const s of [-1, 1]) { const g = ground[s], n = round((y1 - g) / 0.23), d = (y1 - g) / n, X = y => y < YC ? R : sqrt(max(0, R * R - (y - YC) ** 2)); for (let k = 1; k <= n; k++) { const y = g + k * d, a = X(y) + (k < 3 ? 0.1 * (3 - k) : 0.02), b = X(min(y1, y + d)) - 0.06, q = (x0, x1, h0, h1) => W.box(min(s * x0, s * x1), h0, -HALF + 0.05, max(s * x0, s * x1), h1, HALF - 0.05, 'fk'); worn(W); q(a, b, y - 0.045, y); riser(W); q(a - 0.04, a - 0.075, y - d, y - 0.045); } }
  ctx.put('drum bridge', G); ctx.put('drum bridge, treads', W);
}

// The pair of long slabs over the narrow water in front of the bridge, laid side by side, one further than the other; stones under their ends
export function slabs(S, near) {
  const P = stand(-4470 + 46, 3500 + 8.65, -0.06), stone = use(0x56534c, LOOK.plaster), old = use(0x4c4942, LOOK.plaster); P(S); const slab = (x0, x1, z0, z1, y) => { stone(S); S.box(x0, y - 0.2, z0, x1, y, z1, ''); }; slab(-2.45, 1.25, -0.72, -0.02, 75.47); slab(-1.2, 2.5, 0.02, 0.72, 75.46); if (near) for (const [x, z, a, k] of [[-2.2, -0.3, 0.45, 3], [2.2, 0.35, 0.45, 5], [-1.6, 0.75, 0.4, 8], [1.5, -0.8, 0.42, 9]]) boulder(S, x, 75.18, z, a, 0.22, 0.5, { seed: k, col: 0x7f7a70 });
}

export function footbridge(ctx, near) {
  const F = stand(...FOOT), G = ctx.geo(), L = 8.9, HALF = 1.25, grey = use(0x62594e, LOOK.beam), planks = use(0x6e6559, LOOK.wood), dark = use(0x5a5047, LOOK.beam, { ao: 0.75 }), Y = x => 78.98 - 0.42 * (x / L) ** 2, n = near ? 10 : 5, line = (dy, z, a = -L, b = L) => Array.from({ length: n + 1 }, (_, i) => { const x = a + (b - a) * i / n; return [x, Y(x) + dy, z]; }); F(G);
  if (near) { const k = round(2 * L / 0.2); for (let i = 0; i < k; i++) { const x = -L + 2 * L * (i + 0.5) / k; planks(G); G.box(x - 0.093, Y(x) - 0.06, -HALF, x + 0.093, Y(x) + 0.004 * ((i * 7) % 3), HALF, ''); } dark(G); run(G, line(-0.075, 0), bar(2 * HALF - 0.1, 0.02)); } else { planks(G); run(G, line(-0.03, 0), bar(2 * HALF, 0.06)); }
  for (const z of [-1, 1]) { grey(G); run(G, line(-0.22, z * (HALF - 0.12)), bar(0.16, 0.3)); run(G, line(0.07, z * (HALF - 0.08)), bar(0.12, 0.12)); run(G, line(0.93, z * (HALF - 0.05)), bar(0.14, 0.06)); run(G, line(0.62, z * (HALF - 0.05)), bar(0.045, 0.1)); run(G, line(0.33, z * (HALF - 0.05)), bar(0.045, 0.1)); const m = 10; for (let i = 1; i < m; i++) { const x = -L + 2 * L * i / m; G.box(x - 0.05, Y(x) - 0.38, z * (HALF - 0.05) - 0.05, x + 0.05, Y(x) + 0.9, z * (HALF - 0.05) + 0.05, 'bt'); }
    for (const s of [-1, 1]) { const x = s * L, y = Y(L), zz = z * (HALF - 0.02); G.box(x - 0.1, y - 0.5, zz - 0.1, x + 0.1, y + 1.1, zz + 0.1, 'bt'); G.pyramid([[x - 0.12, zz + 0.12], [x + 0.12, zz + 0.12], [x + 0.12, zz - 0.12], [x - 0.12, zz - 0.12]], y + 1.1, x, y + 1.21, zz); } }
  dark(G); run(G, line(-0.24, 0), bar(0.14, 0.3)); // posts with crossed braces where the ground falls away under it
  for (const [x, g] of [[-6.6, 76.7], [-2.4, 76.1], [2.2, 76.15], [6.2, 77.0]]) { grey(G); const y = Y(x) - 0.38; G.box(x - 0.1, y - 0.24, -HALF - 0.12, x + 0.1, y, HALF + 0.12, ''); for (const z of [-HALF + 0.18, HALF - 0.18]) G.box(x - 0.1, g - 0.5, z - 0.1, x + 0.1, y - 0.24, z + 0.1, 'bt'); if (y - g > 1.1) for (const s of [-1, 1]) run(G, [[x + s * 0.115, g + 0.25, -s * (HALF - 0.2)], [x + s * 0.115, y - 0.35, s * (HALF - 0.2)]], bar(0.05, 0.16)); G.box(x - 0.13, g + 0.12, -HALF, x + 0.13, g + 0.28, HALF, 'b'); }
  ctx.put('footbridge', G);
}
