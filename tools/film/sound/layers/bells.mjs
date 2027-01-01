// The great bell between the spires of Saints Peter and Paul, and the horns over the water.
import { RATE, TAU, STEP, clamp, mix, dice, white, band, low, wander, points, ramp, soft, add, secs, curveOf, times, ring, pluck, product, level, tape, slope } from '../dsp.mjs'; import { place, stereo, Hall, echoes } from '../space.mjs';
const { sin, cos, exp, max, min, round, PI, abs } = Math;

// A bell of about a ton: hum, prime, minor third, fifth, octave and the row above them, as they are tuned and as they are measured; each splits into two that beat slowly. [share of the octave's tone, strength, seconds to fade by 60 dB, hertz between the two]
const TONES = [[0.25, 0.42, 24, 0.24], [0.5, 0.50, 13, 0.5], [0.6, 0.95, 11, 0.7], [0.753, 0.30, 5.5, 0.9], [1, 1.0, 6, 1.1], [1.26, 0.22, 3, 1.4], [1.335, 0.18, 2.6, 1.5], [1.507, 0.66, 3.2, 1.7], [2.03, 0.52, 2.1, 2.1], [2.62, 0.36, 1.4, 2.6], [3.24, 0.26, 1.0, 3], [3.92, 0.18, 0.75, 3], [4.63, 0.12, 0.55, 4], [5.4, 0.08, 0.4, 4]];
export function church(S) {
  const { N, T, M, PLACES } = S, out = stereo(N); if (!M.bell && !M.halfPast) return out; const d = dice('church'), nominal = 776, dur = 7, x = ring(TONES.flatMap(([k, g, s, b]) => [[k * nominal, g * 0.62, s, d() * TAU], [k * nominal + b, g * 0.38, s * 0.92, d() * TAU]]), dur, 0.0012), n = secs(0.12); add(x, product(band(white(n, d), 2600, 0.5), pluck(n, 0.0004, 0.006)), 0, 1.6); add(x, product(band(white(n, d), 240, 0.9), pluck(n, 0.002, 0.022)), 0, 1.6); level(x, 1);
  // it is struck when we are still before the spires, so that it is loudest between them and falls away behind
  const t0 = M.struck ?? M.halfPast, square = new Hall(N, { size: 46, time: 2.4, high: 0.35, bright: 2200, low: 0.7, wait: 0.07, seed: 31 }); times(x, curveOf(x.length, t => 1 - ramp(t, 3.4, 6.5))); const walls = [-1, 1].map(s => ({ at: PLACES.spires[s < 0 ? 0 : 1], n: [Math.cos(0.1668), 0, -Math.sin(0.1668)], keep: 0.35, dull: 3500 }));
  place(S, out, x, t0, PLACES.bell, { near: 9, reach: 14, fall: 0.62, gain: M.struck ? 0.35 : 0.19 /* far off, over the roofs */, bend: 1, top: 62, sync: t0, tie: Infinity, walls, hall: [square, 0.35, 0.35] }); square.run(out, 0.5); return out;
}

// A horn driven by air: it begins a little flat and dull, opens up, stands with a slow beat between its two or three trumpets, and sags at the end. L: hertz of each trumpet
export function horn(L, dur, { bright = 1, rough = 0.03, seed = 1, rise = 0.16, fall = 0.22, sag = 0.022 } = {}) {
  const n = secs(dur + fall), d = dice(seed), y = new Float32Array(n), m = points(n), w = wander(n, 1.3, d), air = band(white(n, d), L[0] * 3.2, 0.8), g = curveOf(n, t => soft(t / rise) * (1 - soft((t - dur) / fall))); for (const f of L) { const K = min(22, Math.floor(9000 / f)), ph = Array.from({ length: K + 1 }, () => d() * 0.6); for (let k = 0, i = 0; i < n; k++) { const t = i / RATE, a = g[k], p = f * (1 - 0.035 * exp(-t / 0.07) - sag * soft((t - dur) / fall) * 1.4) * (1 + 0.0014 * w[k]) * TAU / RATE, e = min(n, i + STEP), amp = []; for (let h = 1; h <= K; h++) amp.push(a * (h === 1 ? 0.75 : 1) * h ** (-0.55 - 1.15 / bright * (1.6 - a)) * (1 + 0.10 * sin(h * 2.3))); for (; i < e; i++) { let s = 0; for (let h = 1; h <= K; h++) { ph[h] += p * h; s += sin(ph[h]) * amp[h - 1]; } y[i] += s; } } } times(air, g); add(y, air, 0, rough * 18); return level(y, 1);
}
export function horns(S) {
  const { N, T, M, PLACES } = S, out = stereo(N), hills = [[1.35, 0.30, 460, -0.6, 0.5], [2.6, 0.20, 400, 0.5, 0.9], [4.1, 0.12, 330, -0.2, 1.4]];
  // the Golden Gate Bridge has two horns that talk to each other: the higher one in the middle looks towards the city, the lower one out to sea. Nobody publishes their notes; these are worked out from the length of the trumpets.
  const fog = (L, t, dur, g, p, o = {}) => { const x = horn(L, dur, { bright: 1.7, seed: L[0], rise: 0.22, fall: 0.35 }); place(S, out, x, t, p, { reach: 6000, gain: 1.4 * g, bend: 0, near: 100, dull: 1100 /* so much is left of its overtones that a telephone plays it too */, veil: false, sides: 1.3, ...o }); const y = stereo(N); echoes(y, low(x, 600), t, hills.map(([a, b, ...r]) => [a, b * g * 1.5, ...r]), L[0]); for (const s of ['L', 'R']) add(out[s], y[s]); };
  if (M.leap) { const g = 1 - 0.3 * M.calm; fog([196, 196.9], M.leap * 0.085, 0.95, 0.029 * g, PLACES.midspan); fog([146.8, 147.3], M.leap * 0.085 + 1.42, 1.15, 0.034 * g, PLACES.midspan); }
  // once more, one note alone, far off, while the lens is out over the water and the bridge has not begun to sing
  if (M.bridge) fog([146.8, 147.3], M.bridge[0] - 0.42, 1.35, 0.060, PLACES.midspan);
  if (M.day) { const eve = M.hours(19.3) ?? M.day + 0.8; fog([116.5, 117, 146.8], eve + 0.15, 1.5, 0.13, PLACES.pier);
    // a ferry pulls out in the afternoon: one long note of two trumpets
    const t = M.hours(14.2) ?? M.day, x = horn([233.1, 311.5], 0.95, { bright: 1.25, seed: 7, rise: 0.09, fall: 0.2 }); place(S, out, x, t, PLACES.ferry, { reach: 3000, gain: 0.075, bend: 0, near: 100, dull: 1300, veil: false, sides: 1.6 }); const y = stereo(N); echoes(y, low(x, 900), t, [[0.9, 0.035, 700, 0.5, 0.4], [1.9, 0.022, 550, -0.5, 0.8]], 3); for (const s of ['L', 'R']) add(out[s], y[s]); }
  return out;
}
