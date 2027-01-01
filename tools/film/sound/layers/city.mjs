// The city below. From a roof one hears no single car, but one hears that they drive: tyres on asphalt, each street for itself, one comes nearer as we fly over it and another falls behind. Without them a flight over a city stands still.
// Nobody can say which car drives where in the picture, so these are streets and not cars: a place on the ground beside our way, and along it somebody at thirty kilometres an hour.
import { RATE, TAU, clamp, dice, white, band, low, high, slope, wander, span, add, secs, curveOf, times } from '../dsp.mjs'; import { place, stereo, Hall } from '../space.mjs'; import { passing } from '../passing.mjs';
const { sin, cos, exp, max, min } = Math;

export async function city(S) {
  const { N, T, M } = S, out = stereo(N); if (!M.plain) return out; const P = await passing(S), d = dice('city'), air = new Hall(N, { size: 60, time: 1.6, high: 0.3, bright: 1500, low: 0.7, wait: 0.06, seed: 91 }), from = (M.flat?.to ?? 0) + 1.5, ground = (x, z, y) => { const g = P.ground?.(x, z); return Number.isFinite(g) ? g : y - 40; };
  // how high above the ground: between houses one hears the street one is in, from above all of them
  const high0 = t => { const [x, y, z] = S.at(t); return y - ground(x, z, y); }, open = t => 0.35 + 0.65 * clamp((high0(t) - 8) / 45);
  for (let t0 = from, k = 0; t0 < T + 4; t0 += 1.15 * d.near(1, 0.15), k++) {
    // a street we reach in a second or two, to the left and to the right in turn
    const q = min(T, t0 + 1.5), m = S.lensAt(q), past = max(0, t0 + 1.5 - T) * S.pace(T - 0.1), aside = (k % 2 ? 1 : -1) * d.between(24, 95), x = m[0] + m[3] * aside + m[9] * past, z = m[2] + m[5] * aside + m[11] * past, y = ground(x, z, m[1]) + 0.5, way = d() * TAU, v = d.between(5, 10), a = max(0, t0 - 4.5), b = min(T, t0 + 6.5), n = secs(b - a); if (n < RATE) continue;
    const s = white(n, d), w = wander(n, 0.7, d), f = d.near(840, 0.14), heavy = d() < 0.22, sound = add(band(s, f, 0.75), slope(high(s, 70), 260), 0, heavy ? 1.1 : 0.5); add(sound, band(s, f * 2.6, 0.7), 0, 0.22);
    if (heavy) { const h = new Float32Array(n), rev = d.between(21, 27); let p = 0; for (let i = 0; i < n; i++) { p += rev / RATE; h[i] = (sin(TAU * p * 2) + 0.6 * sin(TAU * p * 4 + 1) + 0.35 * sin(TAU * p * 6 + 2)) * 0.5; } add(sound, low(h, 190), 0, 0.5); } // a bus or a lorry among them
    times(sound, curveOf(n, (t, i) => exp(0.35 * w[i]))); place(S, out, sound, a, t => [x + cos(way) * v * (S.city(t) - S.city(t0)), y, z + sin(way) * v * (S.city(t) - S.city(t0))], { near: 14, fall: 0.85, bend: 0.8, top: 30, gain: t => 0.30 * open(t) * span(t, a + 2.2, b - 2.6, 2.2, 2.6), hall: [[air, 0.35, 0.5]] });
  }
  air.run(out, 0.5); return out;
}
