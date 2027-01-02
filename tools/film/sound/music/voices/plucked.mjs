// Everything with a plucked string: the guzheng that carries the tune, two clean funk guitars, the electric bass, the clavinet.
// A string fixed at both ends is worked out as what it is, a sum of its own tones: how strong each is follows from where it is plucked and where it is heard, how long it lasts from the losses in steel and air.
// It moves in two planes at once, one that drives the bridge and dies soon, one that lingers: that gives the quick first fall and the long end of a real one.
import { RATE, SIX, LEN, TAU, clamp, dice, ease, eq, fold, hz, modes, put, secs, shape, stereo } from '../core.mjs';
import { white, band, pluck, product } from '../../dsp.mjs';
const { max, min, sin, cos, exp, sqrt, PI, abs, floor, round, log } = Math;

export function string(f, v, dur, { at = 0.13, pick = null, stiff = 1.2e-4, low = 5, high = 1.4, knee = 3000, steep = 1.5, edge = 7000, top = 17000, hold = Infinity, damp = 0.08, rise = 0.0006, slow = 0.25, apart = 0.5, /* thousandths between its two planes */ bend = null, tilt = 1 } = {}) {
  const n = secs(dur), y = new Float32Array(n), M = []; let e = 0; for (let k = 1; k < 120; k++) { const q = k * f * sqrt((1 + stiff * k * k) / (1 + stiff)); if (q > top) break; let a = sin(k * PI * at) / k ** tilt * exp(-((q / edge) ** 1.3)); if (pick) { let s = 0; for (const p of pick) s += sin(k * PI * p); a *= s / pick.length; } const t = 1 / (1 / low + (q / knee) ** steep / high); e += a * a; M.push([q, a * (1 - slow), t * 0.6, PI / 2], [q * (1 + apart * 0.001 * (k % 2 ? 1 : -0.6)), a * slow, t * 1.35, PI / 2 + 0.35]); }
  return shape(modes(y, M, { n, bend, gain: v / sqrt(e) * 0.5 }), rise, hold, damp);
}
const cents = c => 2 ** (c / 1200);

// ---- guzheng: 21 strings of wound steel over a box of paulownia, plucked with nails of horn near the bridge at the right, bent by the left hand.
// o: len (sixteenths), in: how many semitones below it is taken and pressed up at once, up: the same but slower, like a voice, vib: how deep the left hand sways, st: stopped at once by the palm
export function zheng(out, at, m, v, o = {}) {
  const f = hz(m), d = dice(`z${at}.${m}`), hard = 0.35 + 0.65 * v, low = clamp(4.4 * (440 / f) ** 0.55, 1.5, 7), len = (o.len ?? 4) * SIX / RATE, dur = o.st ? 0.5 : min(low * 1.1, len + 1.5), late = o.up ? 0.045 : 0.012, take = o.up ? 0.085 : 0.05, from = -100 * (o.up ?? o.in ?? 0), sway = o.vib ?? 0;
  const bend = t => cents(from * (1 - ease((t - late) / take)) + 7 * v * exp(-t / 0.035) + sway * 26 * ease((t - 0.16) / 0.2) * (0.5 - 0.5 * cos(TAU * 5.4 * (t - 0.16))));
  const y = string(f, v, dur, { at: 0.105 + 0.02 * ((m * 7) % 5) / 5, stiff: 1.1e-4 * (f / 440) ** 0.6, low: o.st ? 0.22 : low, high: 1.5, knee: 3300, steep: 1.4, edge: 2600 + 8200 * hard ** 1.6, hold: o.st ? 0.07 : len + 0.12, damp: o.st ? 0.07 : 0.75, rise: 0.00035, slow: 0.3, bend: from || sway || v > 0.3 ? bend : null });
  // the nail: it scratches along the winding for two milliseconds and lets go
  { const k = secs(0.012), q = product(white(k, d), pluck(k, 0.0008, 0.0016)), lo = band(q, 2900, 0.9), hi = band(q, 6400, 1.1); for (let i = 0; i < k; i++) y[i] += (lo[i] * 0.10 + hi[i] * 0.075) * hard * hard; }
  return put(out, y, at, 1, clamp((m - 74) / 30, -0.35, 0.35));
}
// The box: its lowest tones as measured on such instruments (air and board between 90 and 700 hertz), above that a dense field, and the knock when a nail pulls
let BOX = null; export function soundbox() {
  if (BOX) return BOX; const n = secs(0.3); BOX = stereo(n); for (const [c, seed] of [['L', 3], ['R', 8]]) { const d = dice(`box${seed}`), M = [[96, 0.5, 0.2], [139, 0.7, 0.19], [188, 0.9, 0.17], [243, 1.1, 0.15], [311, 1.2, 0.13], [382, 1.1, 0.12], [468, 1, 0.1], [572, 0.9, 0.09], [690, 0.8, 0.08]].map(([f, a, t]) => [f * d.near(1, 0.012), a * 0.055 * d.near(1, 0.2), t, d() * TAU]); for (let f = 780; f < 9000; f += d.between(45, 130) * (f / 1500) ** 0.5) M.push([f, d.sign() * 0.036 * (f < 2600 ? 1 : (2600 / f) ** 0.55) * d.between(0.4, 1.5), 0.075 * (800 / f) ** 0.45, d() * TAU]); const x = modes(new Float32Array(n), M); x[0] += 1; BOX[c] = x; } return BOX;
}
export const boxed = S => { const B = soundbox(); return { L: fold(S.L, B.L, 0, S.L.length), R: fold(S.R, B.R, 0, S.R.length) }; };

// ---- clean electric guitar, two coils at once (the hollow, quacking sound of funk). chord: pitches, low to high; down: the plectrum goes from low to high, else back; mute: the left hand only touches, so it is a scratch with hardly any pitch
export function chop(y, at, chord, v, { down = true, hold = 0.085, mute = false, palm = false, bright = 1 } = {}) {
  const S = down ? chord : [...chord].reverse(), d = dice(`g${at}`), gap = secs(down ? 0.0042 : 0.0034); S.forEach((m, i) => {
    const f = hz(m), a = v * (down ? 1 - 0.07 * i : 0.94 - 0.05 * i), x = mute
      ? string(f * 1.003, a * 0.55, 0.09, { at: 0.16, pick: [0.13, 0.25], stiff: 9e-5, low: 0.055, high: 0.05, knee: 2600, steep: 0.6, edge: 5200 * bright, top: 9000, rise: 0.0003, slow: 0.1 })
      : string(f, a, palm ? 0.35 : hold + 0.16, { at: 0.17, pick: [0.118, 0.236], stiff: 7e-5, low: palm ? 0.24 : 3.5, high: palm ? 0.12 : 0.8, knee: palm ? 1500 : 2600, steep: 1.2, edge: (2600 + 4600 * v) * bright, top: 11000, hold, damp: palm ? 0.05 : 0.055, rise: 0.0004, slow: 0.2, bend: t => cents(5 * v * exp(-t / 0.03)) });
    const k = secs(0.006), q = product(white(k, d), pluck(k, 0.0003, mute ? 0.0016 : 0.0009)), s = band(q, mute ? 2100 : 3000, 0.8); for (let j = 0; j < k; j++) x[j] += s[j] * v * (mute ? 0.16 : 0.07);
    const p = at + i * gap; for (let j = max(0, -p); j < x.length && p + j < y.length; j++) y[p + j] += x[j];
  }); return y;
}

// ---- electric bass, played with two fingers, the octave pulled with the thumb side. o: len (sixteenths), pop: pulled, dead: only touched, from: the pitch it slides in from, glide: seconds of the slide
export function bass(y, at, m, v, o = {}) {
  const f = hz(m), d = dice(`b${at}`), len = (o.len ?? 2) * SIX / RATE, hold = o.dead ? 0.03 : max(0.05, len - 0.03), glide = o.glide ?? 0.1, lead = o.from ? secs(glide) : 0;
  // on a slide the finger runs over frets: the pitch goes in small steps, rounded by the finger
  const steps = o.from ? m - o.from : 0, bend = o.from ? t => { const u = clamp(t / glide) * abs(steps), k = floor(u), q = k + ease((u - k) * 1.6); return cents(-100 * steps + 100 * Math.sign(steps) * min(abs(steps), q)); } : t => cents(9 * v * exp(-t / 0.04));
  const x = string(f, v, min(4, hold + lead / RATE + 0.22), { at: o.pop ? 0.14 : 0.21, pick: [0.185], stiff: 1.6e-4, low: o.dead ? 0.1 : 4.2, high: o.dead ? 0.05 : o.pop ? 0.8 : 0.6, knee: 800, steep: 1.25, edge: o.pop ? 1900 + 2600 * v : 900 + 1900 * v, top: 7000, hold: hold + lead / RATE, damp: 0.07, rise: o.pop ? 0.0009 : 0.0018, slow: 0.35, apart: 0.7, bend });
  { const k = secs(0.02), q = product(white(k, d), pluck(k, 0.0006, o.pop ? 0.0022 : 0.0035)), s = band(q, o.pop ? 2300 : 900, 0.8); for (let i = 0; i < k; i++) x[i] += s[i] * v * (o.pop ? 0.085 : o.dead ? 0.10 : 0.035); }
  const p = at - lead; for (let i = max(0, -p); i < x.length && p + i < y.length; i++) y[p + i] += x[i]; return y;
}

// ---- clavinet: a rubber tip drives the string onto an anvil, close to its end; wool stops it when the key comes up
export function clav(y, at, m, v, len = 1) {
  const f = hz(m), x = string(f, v, len * SIX / RATE + 0.12, { at: 0.045, pick: [0.09, 0.2], stiff: 2.2e-4, low: 2.6, high: 0.7, knee: 2200, steep: 1.1, edge: 3000 + 5000 * v, top: 12000, hold: max(0.045, len * SIX / RATE - 0.02), damp: 0.045, rise: 0.0005, slow: 0.15, tilt: 0.85 }), k = secs(0.008), q = band(product(white(k, dice(`c${at}`)), pluck(k, 0.0003, 0.0012)), 1500, 0.9); for (let i = 0; i < k; i++) x[i] += q[i] * 0.12 * v;
  for (let i = 0; i < x.length && at + i < y.length; i++) y[at + i] += x[i]; return y;
}
void LEN; void log; void round; void cos; void eq;
