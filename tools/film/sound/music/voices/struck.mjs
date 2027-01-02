// What is struck with a hammer or a mallet: the electric piano, the vibraphone, small steel bars, bars of wood, bells.
import { RATE, SIX, TAU, bent, clamp, dice, ease, hz, modes, put, secs, shape } from '../core.mjs';
import { white, band, pluck, product } from '../../dsp.mjs';
const { max, min, sin, cos, exp, sqrt, PI, tanh, ceil } = Math;

// ---- electric piano of the Rhodes kind. A rubber hammer strikes a steel tine; the tine hangs on a brass bar tuned to the same note, and both hand the movement to and fro. In front of the tip sits a magnet with a coil.
// Its field is strong only in front of it, so the tip that swings through it gives a bent wave: a little when struck softly (round), a lot when struck hard (it barks). What the coil hears is how fast the field changes.
export function tine(out, at, m, v, len, { pan = 0, gain = 1 } = {}) {
  const f = hz(m), OS = 2, R2 = RATE * OS, hold = max(0.05, len * SIX / RATE - 0.02), ring = clamp(9 * (261 / f) ** 0.7, 1.2, 14), dur = min(hold + 0.3, ring), n = ceil(dur * R2), u = new Float64Array(n);
  const touch = 0.0036 * (261 / f) ** 0.35 * (1.3 - 0.75 * v), soft = q => 1 / (1 + (q * touch / 0.62) ** 2), h1 = soft(f), A = (0.16 + 1.05 * v ** 1.5) * (261 / f) ** 0.3; // how far it swings, in widths of the magnet's field
  const part = (q, a, t60, ph = 0) => { if (q > 19000) return; const k = exp(-6.9078 / (t60 * R2)), c = cos(TAU * q / R2) * k, s = sin(TAU * q / R2) * k; let x = cos(ph) * a, y = sin(ph) * a; for (let i = 0; i < n; i++) { u[i] += y; const t = x * c - y * s; y = x * s + y * c; x = t; } };
  part(f, A * 0.70, ring); part(f + 0.35, A * 0.18, ring * 0.45); part(f, A * 0.22, 0.28); // tine and bar together, their exchange, the first burst
  part(f * 7.1, A * 0.30 * soft(f * 7.1) / h1, 0.55 * (261 / f) ** 0.5); part(f * 19.6, A * 0.24 * soft(f * 19.6) / h1, 0.13 * (261 / f) ** 0.4); part(f * 2.01 + 3, A * 0.006, 0.4);
  const u0 = 0.34, y = new Float32Array(ceil(n / OS)); let last = (1 + u0 * u0) ** -1.5, z = 0; const w = TAU * f / R2, norm = 0.5 / w; for (let i = 0; i < n; i++) { const q = u[i] - u0, p = (1 + q * q) ** -1.5, e = (p - last) * norm; last = p; z += 0.55 * (e - z); if (!(i & 1)) y[i >> 1] = z; }
  shape(y, 0.0008, hold, 0.11 * (261 / f) ** 0.3); { const d = dice(`r${at}.${m}`), k = secs(0.03), q = band(product(white(k, d), pluck(k, 0.001, 0.006)), 420, 0.8); for (let i = 0; i < k && i < y.length; i++) y[i] += q[i] * 0.012 * v; } return put(out, y, at, gain, pan);
}

// ---- vibraphone: bars of light metal tuned 1 : 4 : 10, mallets of yarn, tubes below that only carry the lowest tone, and a disc in each tube that opens and shuts it while a motor turns
export function vibe(out, at, m, v, len, { turn = 5.33, deep = 0.45, hard = 0.5, gain = 1 } = {}) {
  const f = hz(m), t1 = clamp(7.5 * (349 / f) ** 0.75, 1.6, 10), hold = len * SIX / RATE, n = secs(min(t1, hold + 0.5)), a = new Float32Array(n), b = new Float32Array(n), touch = 0.0011 * (1.5 - v) * (1.6 - hard), s = q => 1 / (1 + (q * touch * 1.7) ** 2), d = dice(`v${at}`);
  modes(a, [[f, 0.5 * v, t1]]); const ph = m * 0.9; for (let i = 0; i < n; i++) a[i] *= 1 - deep * (0.5 - 0.5 * cos(TAU * turn * (at + i) / RATE + ph)) * ease(i / RATE / 0.12); modes(b, [[f * 3.985, 0.30 * v * s(f * 4) / s(f), t1 * 0.16, 0], [f * 9.9, 0.20 * v * s(f * 10) / s(f), t1 * 0.05, 0], [f * 2.71, 0.02 * v, 0.05, 1]]);
  const k = secs(0.02), q = band(product(white(k, d), pluck(k, 0.0012, 0.004)), 700, 0.7); for (let i = 0; i < k; i++) b[i] += q[i] * 0.03 * v; for (let i = 0; i < n; i++) a[i] += b[i]; shape(a, 0.0007, hold, 0.3); return put(out, a, at, gain, clamp((m - 77) / 22, -0.6, 0.6));
}
// Small steel bars (glockenspiel), a brass mallet: for the glint on top
export function glock(out, at, m, v, { gain = 1, pan = 0.25 } = {}) { const f = hz(m), t = clamp(2.6 * (1047 / f) ** 0.6, 0.7, 3), y = modes(new Float32Array(secs(t)), [[f, 0.4 * v, t], [f * 2.756, 0.16 * v * v, t * 0.32], [f * 5.404, 0.09 * v * v, t * 0.1], [f * 8.933, 0.04 * v * v, t * 0.04]]); return put(out, shape(y, 0.0004), at, gain, pan); }
// Bars of rosewood with a tube below each, 1 : 3.93 : 9.6, soft rubber
export function wood(out, at, m, v, { gain = 1 } = {}) { const f = hz(m), t = clamp(0.95 * (262 / f) ** 0.7, 0.16, 1.6), y = modes(new Float32Array(secs(t)), [[f, 0.55 * v, t], [f * 3.93, 0.20 * v * (0.5 + v), t * 0.17], [f * 9.6, 0.07 * v * v, t * 0.06], [f * 1.03 + 90, 0.06 * v, 0.03]]), k = secs(0.008), q = band(product(white(k, dice(`w${at}`)), pluck(k, 0.0005, 0.0018)), 1400, 0.8); for (let i = 0; i < k; i++) y[i] += q[i] * 0.07 * v; return put(out, shape(y, 0.0005), at, gain, clamp((m - 70) / 26, -0.5, 0.5)); }
// The bell of a cable car: a small dish of bronze. Its second tone is founded to a fourth above the octave, so it sounds well in the key; each tone is two that beat slowly, as no cast bell is quite round
export function bell(out, at, m, v, { gain = 1, pan = -0.3, hold = 1.6 } = {}) { const f = hz(m), M = [[1, 0.42, 1.5], [2.667, 0.34, 0.9], [4.76, 0.18, 0.5], [7.13, 0.10, 0.26], [9.9, 0.05, 0.14]].flatMap(([r, a, t]) => [[f * r, a * v * 0.62, t], [f * r * 1.0021, a * v * 0.4, t * 0.85, 1]]), y = modes(new Float32Array(secs(1.7)), M); return put(out, shape(y, 0.0003, hold, 0.2), at, gain, pan); }

// The valve amplifier and the two loudspeakers of the electric piano, and its stereo sway from side to side
export function suitcase(S, { rate = 2.1333, deep = 0.3, drive = 1.5 } = {}) { bent(S, v => tanh(drive * v + 0.12) / drive - tanh(0.12) / drive); for (let i = 0; i < S.L.length; i++) { const s = tanh(1.6 * sin(TAU * rate * i / RATE)) / tanh(1.6), a = 1 - deep * (0.5 + 0.5 * s), b = 1 - deep * (0.5 - 0.5 * s), m = 0.5 * (S.L[i] + S.R[i]), d = 0.5 * (S.L[i] - S.R[i]); S.L[i] = m * a + d; S.R[i] = m * b - d; } return S; }
void min; void sqrt; void PI;
