// Steps: our own, where the lens goes at the height of the eyes and at the pace of somebody who walks, and those of one or two others near by who walk at a pace of their own. On gravel, or on the stone floor of a court that answers.
// When our foot comes down is asked of the film's cue (S.cue.steps: [second, strength]): with a song of 128 beats a minute a walk of 1.3 metres a second has one step to every beat, so it goes in time with it (minute.mjs). The others do not know the song.
import { clamp, dice, white, band, high, curveOf, add, secs, span, times, pluck, product, level, scatter, ring, TAU } from '../dsp.mjs'; import { place, stereo, Hall } from '../space.mjs'; import { at as curveAt } from '../world.mjs'; import { crackle } from './home.mjs'; import { sole } from './street.mjs';
const { exp, hypot } = Math, bump = (t, a, w) => exp(-(((t - a) / w) ** 2));
// One step on gravel: the heel presses small stones into each other, the foot rolls over them, the toe lets them go. Under it the ground gives a little. Some stones are heard one by one
export const gravel = (d, g = 1) => {
  const n = secs(0.42), long = d.between(0.9, 1.15), heel = 0.045, toe = d.between(0.150, 0.185) * long, much = curveOf(n, t => 2600 * bump(t, heel, 0.022 * long) + 1500 * bump(t, toe, 0.036 * long) + 260 * span(t, heel, toe + 0.05, 0.02, 0.09)), y = crackle(n, much, d, 0.95, [900, 4600]), z = white(n, d);
  add(y, times(band(z, 1750, 0.6), much.map(v => (v / 2600) ** 1.3)), 0, 0.55); add(y, times(band(z, 520, 0.8), much.map(v => (v / 2600) ** 1.6)), 0, 0.50); add(y, product(band(white(n, d), 118, 1.3), pluck(n, 0.006, 0.030)), secs(heel - 0.02), 1.3);
  scatter(n, curveOf(n, t => 34 * span(t, 0.03, 0.26, 0.02, 0.1)), d, i => { const f = d.between(1900, 5200); add(y, ring([[f, 1, 0.012], [f * 1.63, 0.5, 0.008]], 0.03, 0.0004), i, 0.35 * d() ** 2); }); return level(high(y, 75, 0.6), g);
};
const feet = (S, t, side, ahead = 0.3) => { const m = S.lensAt(t), l = hypot(m[3], m[5]) || 1, k = hypot(m[9], m[11]) || 1; return [m[0] + m[3] / l * side + m[9] / k * ahead, m[1] - curveAt(S.W.above, t) + 0.04, m[2] + m[5] / l * side + m[11] / k * ahead]; };

export function steps(S) {
  const { N, T, cue } = S, out = stereo(N); if (!cue.steps) return out; const d = dice('our steps'), stone = cue.ground === 'stone', foot = g => stone ? sole(d, true, g) : gravel(d, g);
  // a court with walls all round and a roof over its walk only: the first answer after a few hundredths, then a tail that the open sky cuts short
  const court = new Hall(N, stone ? { size: 23, time: 1.75, high: 0.42, bright: 2900, low: 0.6, wait: 0.028, seed: 111 } : { size: 60, time: 0.5, high: 0.3, bright: 1600, low: 0.5, wait: 0.06, seed: 113 }), hall = [court, stone ? 0.34 : 0.05, 0.3];
  cue.steps.forEach(([t, g], i) => { const x = foot(g * d.between(0.85, 1)); place(S, out, x, t - (stone ? 0.004 : 0.045), feet(S, t, i % 2 ? 0.11 : -0.11), { near: 1.2, fall: 0.8, bend: 0, gain: stone ? 0.34 : 0.30, hall }); }); // the foot is down when its heel is loaded
  for (const o of cue.others ?? []) { const e = dice(`somebody ${o.side}`), v = 0.70 / o.pace; for (let t = -o.pace * e(), k = 0; t < T; t += e.near(o.pace, 0.02), k++) { const x = stone ? sole(e, o.hard, e.between(0.6, 1)) : gravel(e, e.between(0.6, 1)), way = o.ahead + (o.to ?? 1) * v * (t - T / 2); if (t < 0) continue; place(S, out, x, t, feet(S, t, o.side + (k % 2 ? 0.1 : -0.1), way), { near: 1.5, fall: 0.8, bend: 0, gain: 0.30 * clamp(o.loud ?? 1, 0, 2), dull: stone ? 6000 : 5200, hall: [court, hall[1] * 1.3, 0.3] }); } }
  court.run(out, 0.7); return out;
}
void TAU;
