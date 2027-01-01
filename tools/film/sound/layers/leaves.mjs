// Twigs and leaves that go by within reach of the ears. Behind the kitchen window stands a tree whose twigs hang into the way: first one hears it from the room, as a rustle outside; then they brush past, one after the other, each at its own place, on the side where the tree stands and over the head. Further down it is the crowns and hedges along the street, each for as long as the lens passes it.
// A leaf is no hiss. It taps and slides, and each time one hears a few thousandths of a second; only hundreds of them at once become a rustle. They move in the same wind as everything else, and more where the lens has just gone through.
import { RATE, STEP, clamp, dice, white, band, high, wander, span, add, secs, curveOf, times, ring, pluck, product } from '../dsp.mjs'; import { place, stereo, Hall } from '../space.mjs'; import { crackle } from './home.mjs'; import { passing } from '../passing.mjs';
const { exp, max, min, hypot, floor, abs } = Math;

// much: taps a second, as a curve; the slides between them follow it
function rustle(n, much, d, crisp = 1) { const x = crackle(n, much, d, 1, [1600 * crisp, 6800 * crisp]), w = wander(n, 10, d), v = wander(n, 2.6, d), z = white(n, d), g = p => much.map((q, i) => (q / 600) ** p * exp(0.45 * w[i] + 0.3 * v[i])); add(x, times(band(z, 2500 * crisp, 0.55), g(1.1)), 0, 0.30); add(x, times(band(z, 950, 0.7), g(1.4)), 0, 0.08); return x; }
// a twig that is bent aside and springs back
const twig = d => { const n = secs(0.07), f = d.between(700, 1500), y = ring([[f, 1, 0.022], [f * 2.3, 0.6, 0.014], [f * 4.4, 0.3, 0.008]], 0.07, 0.0006); return add(y, product(band(white(n, d), 3000, 0.8), pluck(n, 0.0004, 0.003)), 0, 0.9); };

export async function leaves(S) {
  const { N, T, M, PLACES } = S, out = stereo(N); if (!M.plain) return out; const d = dice('leaves'), yard = new Hall(N, { size: 11, time: 0.55, high: 0.5, bright: 3200, low: 0.5, wait: 0.015, seed: 65 }), taken = [];
  if (M.tree !== null) {
    const t0 = M.tree, [a, b] = S.around(PLACES.tree, 26, t0), n = secs(b - a), gust = wander(n, 0.8, 'in the tree'), o = { near: 0.55, fall: 1, bend: 0.5, top: 18, hall: [yard, 0.10, 0.4] }, breeze = i => 1.15 * exp(0.7 * clamp(gust[min(gust.length - 1, i)], -1.4, 1.6));
    // the crown as a whole
    place(S, out, high(rustle(n, curveOf(n, (t, i) => 230 * breeze(i)), d, 0.9), 220, 0.6), a, PLACES.tree, { near: 3, fall: 0.9, gain: t => 0.085 * span(t, a + 0.6, b - 0.7, 0.6, 0.7), hall: [yard, 0.15, 0.4] });
    // and its twigs: one every sixth of a second or so, a metre from the lens, so long as it is that close to the crown. Each is over in an instant, some are thick and some thin, so that one hears them one by one
    const [c, e] = S.around(PLACES.tree, PLACES.crown - 0.6, t0), many = max(5, Math.round((e - c) / 0.17));
    for (let q = 0; q < many; q++) {
      const t = c + (e - c) * (q + d.between(0.15, 0.85)) / many, m = S.lensAt(t), x = PLACES.tree[0] - m[0], z = PLACES.tree[2] - m[2], l = hypot(x, z) || 1, over = q % 4 === 2, away = over ? d.between(-0.35, 0.5) : d.between(0.7, 1.35), up = over ? d.between(0.75, 1.1) : d.between(-0.45, 0.65), at = [m[0] + x / l * away, m[1] + up, m[2] + z / l * away], f = max(a, t - 0.9), k = secs(min(b, t + 0.9) - f), thick = d.between(0.25, 1) ** 1.3, wide = d.between(0.06, 0.13), close = t => thick * exp(-(((t - 0.02) / wide) ** 2));
      place(S, out, high(rustle(k, curveOf(k, (u, i) => 26 * breeze(floor((f - a) * RATE / STEP) + i) + 760 * close(f + u - t)), d, d.between(0.85, 1.2)), 420, 0.6), f, at, { ...o, gain: u => 0.0175 * span(u, f + 0.35, f + k / RATE - 0.4, 0.35, 0.4) });
      if (d() < 0.55) place(S, out, twig(d), t + d.between(-0.05, 0.08), at, { ...o, gain: 0.018 * d.between(0.4, 1) });
    } taken.push([a, b]);
  }
  // the others along the way: whatever comes within seven metres while the lens is slow enough to hear leaves and not only air; one at a time
  const L = (await passing(S)).things.filter(q => q.kind === 'tree' && q.d < 7 && S.pace(q.t) < 24 && taken.every(([a, b]) => q.t < a || q.t > b)).sort((p, q) => p.d / p.size ** 0.5 - q.d / q.size ** 0.5), kept = []; for (const q of L) if (kept.every(p => abs(p.t - q.t) > 0.34)) kept.push(q);
  for (const q of kept.sort((p, r) => p.t - r.t)) { const long = clamp((q.d + q.size + 1.5) / max(2, S.pace(q.t)), 0.25, 1.1), a = max(0, q.t - 1.6 * long), k = secs(min(T, q.t + 1.8 * long) - a), e = S.at(q.t), v = q.at.map((c, i) => c - e[i]), l = hypot(...v) || 1, at = e.map((c, i) => c + v[i] / l * max(0.9, q.d)); place(S, out, high(rustle(k, curveOf(k, t => 120 + 420 * exp(-(((a + t - q.t) / long / 0.7) ** 2))), d, d.between(0.85, 1.1)), 260, 0.6), a, at, { near: 1, fall: 0.85, bend: 0.5, top: 25, gain: t => 0.075 * clamp(q.size / 2.2, 0.4, 1.1) * span(t, a + 0.6 * long, a + k / RATE - 0.7 * long, 0.6 * long, 0.7 * long) }); }
  yard.run(out, 0.6); return out;
}
