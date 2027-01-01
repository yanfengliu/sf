// Wind in the trees: behind the kitchen, along the stairs of the crooked block, in the squares. How many trees stand how near is known from the city's own list (world.mjs, W.trees), so it swells over every park and is gone over roofs and water.
// A leaf is no hiss. It taps and slides, and each time one hears a few thousandths of a second; only hundreds of them at once become a rustle. They move in gusts that go through the crown from one side to the other.
import { RATE, STEP, clamp, dice, white, band, high, low, wander, span, add, secs, curveOf, times, ring, pluck, product, points } from '../dsp.mjs'; import { place, stereo, Hall } from '../space.mjs'; import { crackle } from './home.mjs'; import { behind } from './air.mjs'; import { at } from '../world.mjs';
const { exp, max, min, hypot } = Math;

// much: taps a second, as a curve; the slides between them follow it
function rustle(n, much, d, crisp = 1) { const x = crackle(n, much, d, 1, [1600 * crisp, 6800 * crisp]), w = wander(n, 10, d), v = wander(n, 2.6, d), z = white(n, d), g = p => much.map((q, i) => (q / 600) ** p * exp(0.45 * w[i] + 0.3 * v[i])); add(x, times(band(z, 2500 * crisp, 0.55), g(1.1)), 0, 0.30); add(x, times(band(z, 950, 0.7), g(1.4)), 0, 0.08); return x; }
// a twig that is bent aside and springs back
const twig = d => { const n = secs(0.07), f = d.between(700, 1500), y = ring([[f, 1, 0.022], [f * 2.3, 0.6, 0.014], [f * 4.4, 0.3, 0.008]], 0.07, 0.0006); return add(y, product(band(white(n, d), 3000, 0.8), pluck(n, 0.0004, 0.003)), 0, 0.9); };

export function leaves(S) {
  const { N, T, M, W, PLACES } = S, out = stereo(N), d = dice('leaves'), m = points(N), gust = wander(N, 0.35, 'in the trees'), k = 1 - exp(-STEP / RATE / 0.5);
  // the trees all round
  if (W.ready) for (const s of ['L', 'R']) { const own = wander(N, 0.9, `leaves ${s}`), near = new Float32Array(m); for (let i = 0; i < m; i++) near[i] = min(2, at(W.trees[s], i * STEP / RATE)) * (1 - at(W.wet, i * STEP / RATE)); for (let i = 1; i < m; i++) near[i] = near[i - 1] + k * (near[i] - near[i - 1]); for (let i = m - 2; i >= 0; i--) near[i] = near[i + 1] + k * (near[i] - near[i + 1]); const breeze = i => exp(0.50 * clamp(gust[i], -1.6, 1.6) + 0.30 * own[i]), x = rustle(N, near.map((_, i) => 420 * breeze(i)), dice(`tree ${s}`), 0.85); /* whole crowns, so many leaves that none stands out */ times(x, near.map(v => max(0, v - 0.16) ** 1.15)); add(out[s], behind(S, high(low(x, 7500, 0.6), 240, 0.6)), 0, 0.032); }
  // out of the kitchen window close along the tree that stands there: its twigs pass one after the other, each at its own place, on the side where the tree stands and over the head. Some are thick and some thin, and none is a blow
  if (M.tree !== null) {
    const yard = new Hall(N, { size: 11, time: 0.55, high: 0.5, bright: 3200, low: 0.5, wait: 0.015, seed: 65 }), [c, e] = S.around(PLACES.tree, PLACES.crown - 0.6, M.tree), many = max(3, Math.round((e - c) / 0.26));
    for (let q = 0; q < many; q++) { const t = c + (e - c) * (q + d.between(0.15, 0.85)) / many, p = S.lensAt(t), x = PLACES.tree[0] - p[0], z = PLACES.tree[2] - p[2], l = hypot(x, z) || 1, over = q % 4 === 2, off = over ? d.between(-0.35, 0.5) : d.between(1.0, 1.9), up = over ? d.between(0.9, 1.4) : d.between(-0.45, 0.65), spot = [p[0] + x / l * off, p[1] + up, p[2] + z / l * off], a = max(0, t - 1), n = secs(min(T, t + 1) - a), thick = d.between(0.25, 1) ** 1.3, wide = d.between(0.08, 0.16);
      place(S, out, high(rustle(n, curveOf(n, u => 30 + 600 * thick * exp(-(((a + u - t) / wide) ** 2))), d, d.between(0.85, 1.15)), 420, 0.6), a, spot, { near: 0.8, fall: 1, bend: 0.4, top: 18, hall: [yard, 0.10, 0.4], gain: u => 0.030 * span(u, a + 0.4, a + n / RATE - 0.45, 0.4, 0.45) }); if (d() < 0.4) place(S, out, twig(d), t + d.between(-0.05, 0.08), spot, { near: 0.8, bend: 0, gain: 0.022 * d.between(0.4, 1), hall: [yard, 0.1, 0.4] }); } yard.run(out, 0.6); }
  return out;
}
