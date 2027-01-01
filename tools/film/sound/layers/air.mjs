// The air at the lens: a wide, calm breath that grows with the speed, but only up to a walk in the wind, and never to a storm. Hardly anything in it is hiss: most of it lies between a hundred and a thousand hertz, as in a garden on a hill.
// Wind is never one noise. It comes in breaths of several seconds, and a stronger one is also a brighter one; over them run small eddies, which reach one ear a little before the other.
import { STEP, clamp, wander, white, band, low, high, slope, times, add, points, RATE } from '../dsp.mjs'; import { stereo } from '../space.mjs'; import { at } from '../world.mjs';
const { exp, min, log1p } = Math, db = v => 10 ** (v / 20);

// What sounds outdoors all round us is heard through walls and panes like everything else out there
export function behind(S, x, from = 0) { const g = new Float32Array(points(x.length)), f = new Float32Array(g.length); let shut = false; for (let i = 0; i < g.length; i++) { const [v, hz] = S.veil(from + i * STEP / RATE); g[i] = v; f[i] = hz; shut ||= hz < 19000; } return times(shut ? low(x, f, 0.6) : x, g); }

export function air(S) {
  const { N, W } = S, out = stereo(N), m = points(N), breath = wander(N, 0.16, 'breath'), gust = wander(N, 0.45, 'gust'), pace = new Float32Array(m), up = new Float32Array(m), open = new Float32Array(m);
  // how fast, smoothed over a good second: a lens has no skin that would feel every jerk
  { let v = S.pace(0), h = at(W.above, 0); const k = 1 - exp(-STEP / RATE / 1.1); for (let i = 0; i < m; i++) { const t = min(S.T, i * STEP / RATE + 0.5); v += k * (S.pace(t) - v); h += k * (at(W.above, t) - h); pace[i] = clamp(log1p(v / 7) / log1p(70 / 7)); up[i] = clamp(h / 150); open[i] = at(W.wet, t); } for (let i = 1; i < m; i++) open[i] = open[i - 1] + 0.4 * k * (open[i] - open[i - 1]); }
  const force = (i, t) => 1.0 * pace[i] + 0.16 * up[i] + 0.05 * open[i]; // 0: nothing stirs … 1.2: as fast as it gets
  const both = ['L', 'R'].map((s, j) => ({ s, w: wander(N, 1.1, `eddy ${s}`), q: wander(N, 0.3, `side ${s}`), sign: j ? 1 : -1 }));
  // three parts: the body, the breath, and what is thin and bright in it
  const mid = [white(N, 'air low'), white(N, 'air middle')]; for (const { s, w, q, sign } of both) {
    const lean = i => clamp(-2.2 * S.turn(i * STEP / RATE) * sign, -0.5, 0.5), wave = (i, a, b, c) => a * breath[i] + b * gust[i] + c * (0.7 * w[i] + 0.5 * q[i]) + 0.25 * lean(i), make = (seed, shared, k, f, wide, g) => { const z = white(N, `${seed} ${s}`); if (shared) for (let i = 0; i < N; i++) z[i] = z[i] * (1 - k) + shared[i] * k; const c = new Float32Array(m), a = new Float32Array(m); for (let i = 0; i < m; i++) { const u = force(i); c[i] = f(u) * exp(0.22 * breath[i] + 0.12 * gust[i] + 0.10 * w[i]); a[i] = g(u) * exp(wave(i, 0.19, 0.11, 0.11)); } return times(band(slope(z, c.map(v => 1.15 * v)), c, wide), a); }; // above its middle each part falls by nine decibels an octave: wind, and no hiss
    const x = make('a', mid[0], 0.5, u => 105 + 45 * u, 0.55, u => db(-26 + 11 * u)); add(x, make('b', mid[1], 0.3, u => 230 + 170 * u, 0.5, u => db(-27 + 11 * u))); add(x, make('c', null, 0, u => 850 + 500 * u, 0.5, u => db(-44.5 + 11.5 * u)));
    add(out[s], behind(S, high(slope(x, 5200), 55, 0.6)), 0, 0.41); }
  return out;
}
