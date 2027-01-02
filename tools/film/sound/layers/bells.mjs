// The bell of Saints Peter and Paul over Washington Square, and a fog horn of the Golden Gate Bridge.
import { RATE, TAU, STEP, dice, white, band, low, wander, points, ramp, soft, add, secs, curveOf, times, ring, pluck, product, level } from '../dsp.mjs'; import { place, stereo, Hall, echoes } from '../space.mjs'; import { far } from '../scene.mjs';
const { sin, exp, max, min } = Math;

// A bell of about a ton: hum, prime, minor third, fifth, octave and the row above them, as they are tuned and as they are measured; each splits into two that beat slowly. [share of the octave's tone, strength, seconds to fade by 60 dB, hertz between the two]
const TONES = [[0.25, 0.42, 24, 0.24], [0.5, 0.50, 13, 0.5], [0.6, 0.95, 11, 0.7], [0.753, 0.30, 5.5, 0.9], [1, 1.0, 6, 1.1], [1.26, 0.22, 3, 1.4], [1.335, 0.18, 2.6, 1.5], [1.507, 0.66, 3.2, 1.7], [2.03, 0.52, 2.1, 2.1], [2.62, 0.36, 1.4, 2.6], [3.24, 0.26, 1.0, 3], [3.92, 0.18, 0.75, 3], [4.63, 0.12, 0.55, 4], [5.4, 0.08, 0.4, 4]];
// It strikes twice as we come over the square, soft and from some way off; by the clock of the film it is a little before a quarter to five, and the clock of a tower may be fast
export function church(S) {
  const { N, M, PLACES } = S, out = stereo(N); if (M.church === null) return out; const d = dice('church'), nominal = 776, x = ring(TONES.flatMap(([k, g, s, b]) => [[k * nominal, g * 0.62, s, d() * TAU], [k * nominal + b, g * 0.38, s * 0.92, d() * TAU]]), 7, 0.002), n = secs(0.12), square = new Hall(N, { size: 46, time: 2.6, high: 0.32, bright: 1900, low: 0.7, wait: 0.07, seed: 31 }); add(x, product(band(white(n, d), 1900, 0.5), pluck(n, 0.0008, 0.006)), 0, 0.8); add(x, product(band(white(n, d), 240, 0.9), pluck(n, 0.002, 0.022)), 0, 1.2); level(x, 1); times(x, curveOf(x.length, t => 1 - ramp(t, 3.2, 6.4)));
  for (const [dt, g] of [[-2.9, 0.85], [-0.7, 1]]) place(S, out, x, M.church + dt, PLACES.bell, { near: 9, reach: 40, fall: 0.62, gain: 0.060 * g, bend: 0.25, top: 20, sync: M.church + dt, tie: Infinity, dull: 2600, hall: [square, 0.45, 0.35] }); square.run(out, 0.6); return out;
}

// A horn driven by air: it begins a little flat and dull, opens up, stands with a slow beat between its trumpets, and sags at the end. L: [hertz, strength] of each trumpet
export function horn(L, dur, { bright = 1, rough = 0.03, seed = 1, rise = 0.16, fall = 0.22, sag = 0.022 } = {}) {
  const n = secs(dur + fall), d = dice(seed), y = new Float32Array(n), m = points(n), w = wander(n, 1.3, d), air = band(white(n, d), L[0][0] * 3.2, 0.8), g = curveOf(n, t => soft(t / rise) * (1 - soft((t - dur) / fall))); for (const [f, loud] of L) { const K = min(22, Math.floor(9000 / f)), ph = Array.from({ length: K + 1 }, () => d() * 0.6); for (let k = 0, i = 0; i < n; k++) { const t = i / RATE, a = g[k], p = f * (1 - 0.035 * exp(-t / 0.07) - sag * soft((t - dur) / fall) * 1.4) * (1 + 0.0014 * w[k]) * TAU / RATE, e = min(n, i + STEP), amp = []; for (let h = 1; h <= K; h++) amp.push(loud * a * (h === 1 ? 0.75 : 1) * h ** (-0.55 - 1.15 / bright * (1.6 - a)) * (1 + 0.10 * sin(h * 2.3))); for (; i < e; i++) { let s = 0; for (let h = 1; h <= K; h++) { ph[h] += p * h; s += sin(ph[h]) * amp[h - 1]; } y[i] += s; } } } times(air, g); add(y, air, 0, rough * 18); return level(y, 1);
}
// The horn at the southern tower of the bridge: a low note of two seconds, once, when the bridge already lies behind us and we look back at it. Then the hills on the other side answer. Nobody publishes its note; this one is worked out from the length of its trumpet
export const hornAt = S => S.M.bridge === null ? null : S.cue.horn ?? min(S.T - 8, max(S.M.bridge + 3, S.T - 12)); // the second of the film at which it blows
export function horns(S) {
  const { N, M, PLACES } = S, out = stereo(N); if (M.bridge === null) return out; const hills = [[1.35, 0.30, 460, -0.6, 0.5], [2.6, 0.20, 400, 0.5, 0.9], [4.1, 0.12, 330, -0.2, 1.4]], t = hornAt(S), g = 0.045 * (700 / max(700, far(S.at(t), PLACES.pier))) ** 0.75, x = horn([[146.8, 1], [147.3, 0.3]], S.cue.blow ?? 2, { bright: 1.5, seed: 146.8, rise: 0.35, fall: 0.5 });
  place(S, out, x, t, PLACES.pier, { reach: 1e5, gain: g, bend: 0, near: 100, dull: 1000, sides: 1.2 }); const y = stereo(N); echoes(y, low(x, 560), t, hills.map(([a, b, ...r]) => [a, b * g * 1.1, ...r]), 146.8); for (const s of ['L', 'R']) add(out[s], y[s]); return out;
}
