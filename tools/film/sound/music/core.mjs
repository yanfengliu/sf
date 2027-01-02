// The workbench of the song: the grid, pitches, things that ring as sums of dying tones, equalisers, bent waves without false tones, compressors, rooms.
import { RATE, TAU, clamp, dice, fold, svf } from '../dsp.mjs';
export { RATE, TAU, clamp, dice, fold };
const { max, min, abs, exp, log, log10, sin, cos, tan, sqrt, floor, ceil, round, PI, tanh, hypot } = Math;

// ---- the grid: 128 beats a minute, 32 bars of four beats, a sixteenth is 5625 samples, the whole is exactly 60 seconds
export const BPM = 128, BARS = 32, SIX = 5625, BEAT = 4 * SIX, BAR = 16 * SIX, LEN = BARS * BAR, T = LEN / RATE;
export const dB = v => 10 ** (v / 20), toDb = v => 20 * log10(max(1e-12, v)), secs = s => round(s * RATE), lerp = (a, b, k) => a + (b - a) * k, ease = k => { k = clamp(k); return k * k * (3 - 2 * k); };
const STEPS = { C: 0, D: 2, E: 4, F: 5, G: 7, A: 9, B: 11 }, NAMES = ['C', 'C#', 'D', 'Eb', 'E', 'F', 'F#', 'G', 'G#', 'A', 'Bb', 'B'];
export const midi = s => { const m = /^([A-G])([#b]?)(-?\d)$/.exec(s); if (!m) throw new Error(`no pitch: ${s}`); return 12 * (+m[3] + 1) + STEPS[m[1]] + (m[2] === '#' ? 1 : m[2] === 'b' ? -1 : 0); };
export const hz = m => 440 * 2 ** ((m - 69) / 12), nameOf = m => NAMES[(m % 12 + 12) % 12] + (floor(m / 12) - 1);

export const stereo = (n = LEN) => ({ L: new Float32Array(n), R: new Float32Array(n) });
export const scale = (S, g) => { for (const x of [S.L, S.R]) for (let i = 0; i < x.length; i++) x[i] *= g; return S; };
export const mixIn = (out, x, g = 1) => { for (const c of ['L', 'R']) { const a = out[c], b = x[c]; for (let i = 0; i < a.length; i++) a[i] += b[i] * g; } return out; };
// A mono sound into a stereo track. pan: -1 left to 1 right, equally strong everywhere
export function put(out, x, at, g = 1, pan = 0) { const a = (pan + 1) * PI / 4, l = cos(a) * g * Math.SQRT2, r = sin(a) * g * Math.SQRT2, { L, R } = out, i0 = max(0, -at), i1 = min(x.length, L.length - at); for (let i = i0; i < i1; i++) { const v = x[i]; L[at + i] += v * l; R[at + i] += v * r; } return out; }

// ---- things that ring. M: [hertz, strength, seconds until 60 dB quieter, phase][]. bend: seconds => factor on every pitch
export function modes(y, M, { at = 0, n = y.length - at, bend = null, gain = 1 } = {}) {
  const end = min(n, y.length - at); let B = null; if (bend) { B = new Float64Array(ceil(end / 32) + 1); for (let k = 0; k < B.length; k++) B[k] = bend(k * 32 / RATE); }
  for (const [f, a0, t60, ph = 0] of M) {
    const a = a0 * gain; if (f >= 20500 || f <= 0 || abs(a) < 1e-7) continue; const e = min(end, ceil(t60 * RATE * (log(abs(a)) + 16.1) / 6.9078)), d = exp(-6.9078 / (t60 * RATE)); let u = cos(ph) * a, v = sin(ph) * a, j = at;
    if (!B) { const c = cos(TAU * f / RATE) * d, s = sin(TAU * f / RATE) * d; for (let i = 0; i < e; i++, j++) { y[j] += v; const t = u * c - v * s; v = u * s + v * c; u = t; } }
    else for (let i = 0, k = 0; i < e; k++) { const w = TAU * f * B[k] / RATE, c = cos(w) * d, s = sin(w) * d, q = min(e, i + 32); for (; i < q; i++, j++) { y[j] += v; const t = u * c - v * s; v = u * s + v * c; u = t; } }
  } return y;
}
// In over `a` seconds (never a click), and from `hold` on gone within `gone` seconds (60 dB)
export function shape(y, a, hold = Infinity, gone = 0.08) { const n = y.length, m = min(n, max(2, secs(a))); for (let i = 0; i < m; i++) y[i] *= 0.5 - 0.5 * cos(PI * i / m); const h = secs(hold); if (h < n) { const k = exp(-6.9078 / (gone * RATE)); let g = 1, q = 1; for (let i = max(0, h); i < n; i++) { q += 0.004 * (k - q); g *= q; y[i] *= g; } } const e = min(n, 192); for (let i = 0; i < e; i++) y[n - 1 - i] *= i / e; return y; }

// ---- equaliser (Bristow-Johnson). bands: [kind, hertz, decibels or nothing, q]; kinds: hp lp peak low high
export function eq(x, ...bands) {
  for (const [kind, f0, gain = 0, q = 0.707] of bands) {
    const w = TAU * min(f0, 23000) / RATE, c = cos(w), al = sin(w) / (2 * q), A = 10 ** (gain / 40), r = 2 * sqrt(A) * al; let b0, b1, b2, a0, a1, a2;
    if (kind === 'hp') { b0 = (1 + c) / 2; b1 = -(1 + c); b2 = b0; a0 = 1 + al; a1 = -2 * c; a2 = 1 - al; } else if (kind === 'lp') { b0 = (1 - c) / 2; b1 = 1 - c; b2 = b0; a0 = 1 + al; a1 = -2 * c; a2 = 1 - al; }
    else if (kind === 'peak') { b0 = 1 + al * A; b1 = -2 * c; b2 = 1 - al * A; a0 = 1 + al / A; a1 = -2 * c; a2 = 1 - al / A; } else if (kind === 'low') { b0 = A * (A + 1 - (A - 1) * c + r); b1 = 2 * A * (A - 1 - (A + 1) * c); b2 = A * (A + 1 - (A - 1) * c - r); a0 = A + 1 + (A - 1) * c + r; a1 = -2 * (A - 1 + (A + 1) * c); a2 = A + 1 + (A - 1) * c - r; }
    else if (kind === 'high') { b0 = A * (A + 1 + (A - 1) * c + r); b1 = -2 * A * (A - 1 + (A + 1) * c); b2 = A * (A + 1 + (A - 1) * c - r); a0 = A + 1 - (A - 1) * c + r; a1 = 2 * (A - 1 - (A + 1) * c); a2 = A + 1 - (A - 1) * c - r; } else throw new Error(kind);
    b0 /= a0; b1 /= a0; b2 /= a0; a1 /= a0; a2 /= a0;
    for (const y of x.L ? [x.L, x.R] : [x]) { let s1 = 0, s2 = 0; for (let i = 0; i < y.length; i++) { const v = y[i], o = b0 * v + s1; s1 = b1 * v - a1 * o + s2; s2 = b2 * v - a2 * o; if (s1 < 1e-20 && s1 > -1e-20) s1 = 0; if (s2 < 1e-20 && s2 > -1e-20) s2 = 0; y[i] = o; } }
  } return x;
}
// A filter whose cut-off moves: f(seconds) in hertz
export function sweep(x, kind, f, q = 0.8) { const n = x.L ? x.L.length : x.length, c = new Float32Array(ceil(n / 64) + 2); for (let i = 0; i < c.length; i++) c[i] = f(i * 64 / RATE); if (x.L) { svf(x.L, kind, c, q, x.L); svf(x.R, kind, c, q, x.R); } else svf(x, kind, c, q, x); return x; }

// ---- bent waves: worked out at four times the rate, so that what the bend adds above hearing does not fall back as false tones
const TAPS = 24, FIR = (() => { const n = TAPS * 4, h = new Float64Array(n); let s = 0; for (let i = 0; i < n; i++) { const x = i - (n - 1) / 2, k = x * 0.5 * 0.9 / 4 * 2, w = 0.42 + 0.5 * cos(TAU * x / n) + 0.08 * cos(2 * TAU * x / n); h[i] = (abs(k) < 1e-9 ? 1 : sin(PI * k) / (PI * k)) * w; s += h[i]; } return h.map(v => v / s); })();
export function bent(x, f) {
  if (x.L) { bent(x.L, f); bent(x.R, f); return x; } const n = x.length, N4 = TAPS * 4, H = Array.from({ length: 4 }, (_, p) => Float64Array.from({ length: TAPS }, (_, k) => FIR[k * 4 + p] * 4)), buf = new Float64Array(TAPS * 2), up = new Float64Array(N4 * 2), y = new Float32Array(n); let bi = 0, ui = 0; const late = 24; // both filters together: (96-1)/2*2/4 samples, about 24
  for (let i = 0; i < n + late; i++) { const v = i < n ? x[i] : 0; bi = bi ? bi - 1 : TAPS - 1; buf[bi] = buf[bi + TAPS] = v; for (let p = 0; p < 4; p++) { const h = H[p]; let s = 0; for (let k = 0; k < TAPS; k++) s += h[k] * buf[bi + k]; ui = ui ? ui - 1 : N4 - 1; up[ui] = up[ui + N4] = f(s); } if (i >= late) { let s = 0; for (let k = 0; k < N4; k++) s += FIR[k] * up[ui + k]; y[i - late] = s; } }
  x.set(y); return x;
}
// Warmth of a valve or a tape: even and odd overtones, loud parts leaned on. amount: how hard it is driven, lean: how unequal both halves are
export const warm = (amount, lean = 0.1) => { const o = tanh(lean), k = 1 / (amount * (1 - o * o)); return v => (tanh(amount * v + lean) - o) * k; };

// ---- levels
// A compressor for one or two sides, with a key if something else shall steer it. Gives the decibels it took at most.
export function squeeze(S, { at = -18, ratio = 3, quick = 5, slow = 120, knee = 6, up = 0, key = null, rms = 0 } = {}) {
  const X = S.L ? [S.L, S.R] : [S], K = key ? (key.L ? [key.L, key.R] : [key]) : X, n = X[0].length, a = exp(-1 / (quick / 1000 * RATE)), r = exp(-1 / (slow / 1000 * RATE)), m = rms ? exp(-1 / (rms / 1000 * RATE)) : 0, g0 = dB(up); let g = 0, e = 0, most = 0;
  for (let i = 0; i < n; i++) { let v = 0; for (const k of K) { const w = abs(k[i]); if (w > v) v = w; } if (m) { e = m * e + (1 - m) * v * v; v = sqrt(e); } const l = v > 1e-6 ? 20 * log10(v) : -120, o = l - at; let w = 0; if (o > knee / 2) w = o * (1 - 1 / ratio); else if (o > -knee / 2) { const q = o + knee / 2; w = q * q / (2 * knee) * (1 - 1 / ratio); } g = w > g ? a * g + (1 - a) * w : r * g + (1 - r) * w; if (g > most) most = g; const f = g > 0.001 ? 10 ** (-g / 20) * g0 : g0; for (const x of X) x[i] *= f; } return most;
}
// Everything steps back a little when the bass drum speaks: at: samples of its strokes, deep: decibels, back: ms until it is over
export function duck(S, at, deep, back = 130, lead = 2) { const n = (S.L ?? S).length, w = secs(back / 1000), l = secs(lead / 1000), g = new Float32Array(n).fill(0); for (const [t, k = 1] of at) for (let i = max(0, t - l); i < min(n, t + w); i++) { const u = (i - t) / w, v = (i < t ? 1 + (i - t) / l : (1 - ease(u))) * k; if (v > g[i]) g[i] = v; } for (const x of S.L ? [S.L, S.R] : [S]) for (let i = 0; i < n; i++) if (g[i]) x[i] *= 10 ** (-deep * g[i] / 20); return S; }

// ---- rooms, as the answer to one click. All are two sided and as strong as the click that started them
const even = S => { let e = 0; for (const x of [S.L, S.R]) for (const v of x) e += v * v; return scale(S, 1 / sqrt(e / 2)); };
// A real box: walls, floor and ceiling as mirrors, each reflection duller than the one before. size: metres, keep: what a wall gives back of lows, middles and highs
export function box({ size = [5.2, 4.1, 2.8], from = [1.6, 2.3, 0.9], ears = [[3.4, 1.9, 1.6], [3.5, 2.7, 1.6]], keep = [0.86, 0.82, 0.68], time = 0.45, direct = false } = {}) {
  const n = secs(time), out = stereo(n), C = 343, R = ceil(time * C / min(...size) / 2), put3 = [0, 1, 2].map(() => stereo(n)); for (let e = 0; e < 2; e++) { const E = ears[e], c = e ? 'R' : 'L'; for (let x = -R; x <= R; x++) for (let y = -R; y <= R; y++) for (let z = -R; z <= R; z++) for (let m = 0; m < 8; m++) { const q = [m & 1, m >> 1 & 1, m >> 2 & 1], i = [x, y, z], p = [0, 1, 2].map(k => (1 - 2 * q[k]) * from[k] + 2 * i[k] * size[k]), r = hypot(p[0] - E[0], p[1] - E[1], p[2] - E[2]), t = r / C * RATE, k = floor(t), hits = [0, 1, 2].reduce((s, j) => s + abs(2 * i[j] - q[j]), 0); if (k >= n - 1 || (!hits && !direct)) continue; const u = t - k; for (let b = 0; b < 3; b++) { const a = keep[b] ** hits / r; put3[b][c][k] += a * (1 - u); put3[b][c][k + 1] += a * u; } } }
  const lo = put3[0], mi = put3[1], hi = put3[2]; for (const c of ['L', 'R']) { eq(lo[c], ['lp', 400], ['hp', 60]); eq(mi[c], ['hp', 400], ['lp', 3200]); eq(hi[c], ['hp', 3200], ['lp', 14000]); const t0 = lo[c].findIndex(v => abs(v) > 1e-5); for (let i = 0; i < n; i++) out[c][i] = (lo[c][i] + mi[c][i] + hi[c][i]) * (i > n * 0.7 ? (n - i) / (n * 0.3) : 1); void t0; } return even(out);
}
// A sheet of steel, 2 m by 1 m and half a millimetre thick, on springs, as its own tones (the plates of the studios): dense at once, high tones first
export function plate({ time = 1.9, high = 0.55, top = 9000, seed = 'plate', wide = 2, tall = 1, thick = 0.0005 } = {}) {
  const n = secs(time * 1.05), out = stereo(n), K = PI / 2 * thick * 5050 / sqrt(12) , d = dice(seed), drive = [0.83, 0.37], ear = [[0.44, 0.61], [1.53, 0.29]], { L, R } = out; for (let m = 1; ; m++) { const fm = K * (m / wide) ** 2; if (fm > top) break; for (let q = 1; ; q++) { const f = K * ((m / wide) ** 2 + (q / tall) ** 2); if (f > top) break; if (f < 45 || (f > 3500 && d() > 3500 / f)) continue; const w = sin(m * PI * drive[0] / wide) * sin(q * PI * drive[1] / tall) * (f > 3500 ? sqrt(f / 3500) : 1), l = w * sin(m * PI * ear[0][0] / wide) * sin(q * PI * ear[0][1] / tall), r = w * sin(m * PI * ear[1][0] / wide) * sin(q * PI * ear[1][1] / tall), t60 = time / (1 + (f / 4200) ** 1.1 * (1 / high - 1)) * (f < 200 ? 0.75 : 1), g = 1 / sqrt(1 + (f / 5000) ** 2), e = min(n, secs(t60)), k = exp(-6.9078 / (t60 * RATE)), c = cos(TAU * f / RATE) * k, s = sin(TAU * f / RATE) * k; let u = g, v = 0; for (let i = 0; i < e; i++) { L[i] += v * l; R[i] += v * r; const t = u * c - v * s; v = u * s + v * c; u = t; } } }
  for (const c of [L, R]) { eq(c, ['hp', 140]); for (let i = 0; i < 24; i++) c[i] *= i / 24; for (let i = 0; i < 2000; i++) c[n - 1 - i] *= i / 2000; } return even(out);
}
// A hall of stone: first a few walls far away, then an even long end
export function hall({ time = 3, high = 0.45, wait = 0.022, seed = 'hall', top = 7000 } = {}) {
  const n = secs(time * 1.1), out = stereo(n), d = dice(seed); for (const c of ['L', 'R']) { const x = out[c], B = [[125, 1], [250, 1.05], [500, 1], [1000, 0.95], [2000, 0.8], [4000, high * 1.25], [8000, high * 0.8]]; for (const [f, k] of B) { const y = new Float32Array(n), t = time * k, g = exp(-6.9078 / (t * RATE)); let a = 1; for (let i = 0; i < n; i++) { y[i] = d.gauss() * a; a *= g; } svf(y, 'band', f, 1.1, y); for (let i = 0; i < n; i++) x[i] += y[i]; } const w = secs(wait); for (let i = 0; i < n; i++) { const t = i - w; x[i] *= t < 0 ? 0 : ease(t / secs(0.05)); } for (let k = 0; k < 9; k++) { const i = w * 0.6 + secs(d.between(0, 0.075)), a = d.sign() * d.between(4, 11); x[floor(i)] += a; x[floor(i) + 1] += a * 0.6; } eq(x, ['lp', top], ['hp', 110]); } return even(out);
}
// One side or two through a room
export const through = (x, room, n = LEN) => x.L ? { L: fold(x.L, room.L, 0, n), R: fold(x.R, room.R, 0, n) } : { L: fold(x, room.L, 0, n), R: fold(x, room.R, 0, n) };
