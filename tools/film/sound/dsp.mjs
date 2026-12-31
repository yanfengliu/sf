// The workshop of the film's sound: chance that falls the same way every time, filters, curves that steer them, sounds read at a changing pace, and the way from a sound to its frequencies.
// A sound is a Float32Array at RATE samples a second. A curve is a Float32Array with one value every STEP samples; in between it goes in straight lines.
export const RATE = 48000, STEP = 64, TAU = 2 * Math.PI;
const { max, min, exp, log, sin, cos, tan, abs, sqrt, floor, ceil, PI, round } = Math;
export const clamp = (v, a = 0, b = 1) => v < a ? a : v > b ? b : v, mix = (a, b, k) => a + (b - a) * k, soft = k => { k = clamp(k); return k * k * (3 - 2 * k); }, dB = v => 10 ** (v / 20), toDb = v => 20 * Math.log10(max(1e-12, v)), secs = s => round(s * RATE);
// From 0 to 1 between a and b, and from 1 to 0 when b lies before a
export const ramp = (t, a, b) => soft((t - a) / (b - a));
// 1 between a and b, coming in over `l` seconds before a and leaving over `r` seconds after b
export const span = (t, a, b, l = 0.3, r = l) => ramp(t, a - l, a) * (1 - ramp(t, b, b + r));
// [[second, value], …] as a function, softly from one to the next
export const track = P => t => { if (t <= P[0][0]) return P[0][1]; for (let i = 1; i < P.length; i++) if (t < P[i][0]) return mix(P[i - 1][1], P[i][1], soft((t - P[i - 1][0]) / (P[i][0] - P[i - 1][0]))); return P.at(-1)[1]; };

// ---- chance
export const seedOf = s => { let h = 2166136261; for (const c of String(s)) h = Math.imul(h ^ c.charCodeAt(0), 16777619); return h | 0; };
export function dice(seed) {
  if (typeof seed === 'string') seed = seedOf(seed); let a = seed ^ 0x9e3779b9, b = Math.imul(seed ^ 0x5bd1e995, 0x2545f491), c = seed + 0x1b873593 | 0, d = 1, spare = null;
  const next = () => { const t = (a + b | 0) + d | 0; d = d + 1 | 0; a = b ^ b >>> 9; b = c + (c << 3) | 0; c = (c << 21 | c >>> 11) + t | 0; return (t >>> 0) / 4294967296; }; for (let i = 0; i < 16; i++) next();
  next.gauss = () => { if (spare !== null) { const v = spare; spare = null; return v; } let u, v, s; do { u = 2 * next() - 1; v = 2 * next() - 1; s = u * u + v * v; } while (s >= 1 || s < 1e-12); const m = sqrt(-2 * log(s) / s); spare = v * m; return u * m; };
  next.between = (p, q) => p + (q - p) * next(); next.int = n => floor(next() * n); next.pick = L => L[floor(next() * L.length)]; next.wait = mean => -mean * log(1 - next()); next.sign = () => next() < 0.5 ? -1 : 1; next.near = (v, k = 0.1) => v * exp(k * next.gauss()); return next; // near: about v, give or take the share k
}
export function white(n, seed) { const d = typeof seed === 'function' ? seed : dice(seed), x = new Float32Array(n); for (let i = 0; i < n; i++) x[i] = d.gauss(); return x; }
// Calls put(sample, how many a second) for events that fall by chance, much[…] of them a second: a curve, which may begin at nothing and stand still in between
export function scatter(n, much, d, put) { let due = d.wait(1); for (let j = 0, i = 0; i < n; j++, i += STEP) { const r = much[min(much.length - 1, j)]; let left = r * STEP / RATE, at = i; while (left > due) { left -= due; at += due / r * RATE; due = d.wait(1); const k = round(at); if (k < n) put(k, r); } due -= left; } }
// A value that wanders: mean 0, spread 1, with movements of about `hz` a second and slower. A curve of n samples.
export function wander(n, hz, seed) {
  const d = typeof seed === 'function' ? seed : dice(seed), m = ceil(n / STEP) + 2, c = new Float32Array(m), k = 1 - exp(-TAU * hz * STEP / RATE), g = sqrt((2 - k) / k); let p = d.gauss() / g, q = p; const h = 1.25; for (let i = 0; i < m; i++) { p += k * (d.gauss() - p); q += k * (p - q); c[i] = q * g * h * 1.13; } return c;
}

// ---- curves
export const points = n => ceil(n / STEP) + 2;
export const curveOf = (n, f, from = 0) => { const m = points(n), c = new Float32Array(m); for (let i = 0; i < m; i++) c[i] = f((from + i * STEP) / RATE, i); return c; };
const isCurve = v => v instanceof Float32Array;
// A curve has one value for every STEP samples. An envelope with one for every sample would be read 64 times too slowly, and mostly be silent: once a cloth and an eyelid lost half of their sound that way
const asCurve = (c, x) => { if (c.length === x.length && x.length > 2 * STEP) throw new Error('this is a curve with one value for every sample: product() takes those, everything else wants curveOf() or wander()'); return true; };
export const read = (c, i) => { const u = i / STEP, k = floor(u); return k < 0 ? c[0] : k + 1 >= c.length ? c[c.length - 1] : c[k] + (c[k + 1] - c[k]) * (u - k); };
export function times(x, c) { if (!isCurve(c)) { for (let i = 0; i < x.length; i++) x[i] *= c; return x; } asCurve(c, x); const n = x.length; for (let k = 0, i = 0; i < n; k++) { let v = c[min(k, c.length - 1)]; const d = (c[min(k + 1, c.length - 1)] - v) / STEP, e = min(n, i + STEP); for (; i < e; i++) { x[i] *= v; v += d; } } return x; }
export function add(out, x, at = 0, g = 1) { const a = max(0, -at), b = min(x.length, out.length - at); for (let i = a; i < b; i++) out[at + i] += x[i] * g; return out; }
// How loud a sound is, as a curve: its power, evened out over `ms`
export function follow(x, ms) { const c = new Float32Array(points(x.length)), k = 1 - exp(-STEP / RATE / (ms / 1000)); let e = 0; for (let j = 0; j < c.length; j++) { let s = 0; const a = j * STEP, b = min(x.length, a + STEP); for (let i = a; i < b; i++) s += x[i] * x[i]; e += k * (s / STEP - e); c[j] = sqrt(e); } return c; }
export const rms = (x, a = 0, b = x.length) => { let s = 0; for (let i = a; i < b; i++) s += x[i] * x[i]; return sqrt(s / max(1, b - a)); };
export const peak = x => { let p = 0; for (let i = 0; i < x.length; i++) { const v = abs(x[i]); if (v > p) p = v; } return p; };
export const level = (x, to = 1) => { const p = peak(x); if (p > 0) for (let i = 0; i < x.length; i++) x[i] *= to / p; return x; };

// ---- filters. Cut-off and width may be curves.
// After a sound has ended, the memory of a filter fades for ever and ends among numbers so small that the processor needs a hundred times as long for each. So below 1e-18 it is nothing, and nothing through an empty filter is not worked out.
export const faint = (a, b) => a < 1e-18 && a > -1e-18 && b < 1e-18 && b > -1e-18, still = (x, i, e) => { for (; i < e; i++) if (x[i] !== 0) return false; return true; };
// kind: low, high, band (peak stays at 1), notch. After Zavalishin, stands still or moving
export function svf(x, kind, f, q = 0.707, y = new Float32Array(x.length)) {
  const n = x.length, cf = isCurve(f) && asCurve(f, x), cq = isCurve(q) && asCurve(q, x); let s1 = 0, s2 = 0, g = tan(PI * clamp(cf ? f[0] : f, 5, 22000) / RATE), k = 1 / (cq ? q[0] : q); const m = kind === 'low' ? 0 : kind === 'band' ? 1 : kind === 'high' ? 2 : 3;
  for (let j = 0, i = 0; i < n; j++) { const e = min(n, i + STEP); let g1 = g, k1 = k; if (cf) g1 = tan(PI * clamp(f[min(j + 1, f.length - 1)], 5, 22000) / RATE); if (cq) k1 = 1 / q[min(j + 1, q.length - 1)]; const dg = (g1 - g) / STEP, dk = (k1 - k) / STEP; if (faint(s1, s2)) { s1 = s2 = 0; if (still(x, i, e)) { y.fill(0, i, e); i = e; g = g1; k = k1; continue; } }
    for (; i < e; i++) { const a1 = 1 / (1 + g * (g + k)), a2 = g * a1, v3 = x[i] - s2, v1 = a1 * s1 + a2 * v3, v2 = s2 + a2 * s1 + g * a2 * v3; s1 = 2 * v1 - s1; s2 = 2 * v2 - s2; y[i] = m === 0 ? v2 : m === 1 ? k * v1 : m === 2 ? x[i] - k * v1 - v2 : x[i] - k * v1; g += dg; k += dk; } g = g1; k = k1; }
  return y;
}
export const low = (x, f, q) => svf(x, 'low', f, q), high = (x, f, q) => svf(x, 'high', f, q), band = (x, f, q) => svf(x, 'band', f, q);
// One gentle slope (6 dB an octave)
export function slope(x, f, y = new Float32Array(x.length)) { const n = x.length, c = isCurve(f) && asCurve(f, x), kOf = v => 1 - exp(-TAU * clamp(v, 1, 23000) / RATE); let s = 0, k = kOf(c ? f[0] : f); for (let j = 0, i = 0; i < n; j++) { const e = min(n, i + STEP), k1 = c ? kOf(f[min(j + 1, f.length - 1)]) : k, d = (k1 - k) / STEP; if (faint(s, 0)) { s = 0; if (still(x, i, e)) { y.fill(0, i, e); i = e; k = k1; continue; } } for (; i < e; i++) { s += k * (x[i] - s); y[i] = s; k += d; } k = k1; } return y; }
export const rise = (x, f) => { const y = slope(x, f); for (let i = 0; i < x.length; i++) y[i] = x[i] - y[i]; return y; };
// A bell or a shelf of `db` decibels at f (after Bristow-Johnson)
export function tilt(x, kind, f, db, q = 0.8, y = new Float32Array(x.length)) {
  const A = 10 ** (db / 40), w = TAU * min(f, 21000) / RATE, c = cos(w), s = sin(w) / 2 / q, r = 2 * sqrt(A) * s; let b0, b1, b2, a0, a1, a2; if (kind === 'bell') { b0 = 1 + s * A; b1 = a1 = -2 * c; b2 = 1 - s * A; a0 = 1 + s / A; a2 = 1 - s / A; } else { const g = kind === 'top' ? 1 : -1, d = g * c; b0 = A * (A + 1 + (A - 1) * d + r); b1 = -g * 2 * A * (A - 1 + (A + 1) * d); b2 = A * (A + 1 + (A - 1) * d - r); a0 = A + 1 - (A - 1) * d + r; a1 = g * 2 * (A - 1 - (A + 1) * d); a2 = A + 1 - (A - 1) * d - r; }
  b0 /= a0; b1 /= a0; b2 /= a0; a1 /= a0; a2 /= a0; let p = 0, z = 0; for (let i = 0; i < x.length;) { const e = min(x.length, i + STEP); if (faint(p, z)) { p = z = 0; if (still(x, i, e)) { y.fill(0, i, e); i = e; continue; } } for (; i < e; i++) { const v = x[i], o = b0 * v + p; p = b1 * v - a1 * o + z; z = b2 * v - a2 * o; y[i] = o; } } return y;
}
// Takes the standing part out, so that nothing pushes the membrane to one side
export function centre(x, f = 18) { const r = 1 - TAU * f / RATE; let a = 0, b = 0; for (let i = 0; i < x.length; i++) { const v = x[i]; b = v - a + r * b; if (b < 1e-18 && b > -1e-18) b = 0; a = v; x[i] = b; } return x; }

// ---- time
// A sound read from place p on, between its samples, along a curve of third degree
export const between = (x, p) => { const i = floor(p), u = p - i, n = x.length; if (i < -1 || i > n) return 0; const a = i > 0 ? x[i - 1] : 0, b = i >= 0 && i < n ? x[i] : 0, c = i + 1 < n ? x[i + 1] : 0, d = i + 2 < n ? x[i + 2] : 0; return b + u * 0.5 * (c - a + u * (2 * a - 5 * b + 4 * c - d + u * (3 * (b - c) + d - a))); };
// The same sound at another pace: rate is a number or a curve (1: as it is, 0.5: half as fast and an octave lower), n: how many samples to make at most. Ends where the sound ends.
export function tape(x, rate, n = Infinity) {
  const c = isCurve(rate) && asCurve(rate, x), y = new Float32Array(min(n, c ? n : ceil(x.length / rate) + 4)); let p = 0, k = 0; const m = y.length; for (let i = 0; i < m; k++) { let r = c ? rate[min(k, rate.length - 1)] : rate; const d = c ? (rate[min(k + 1, rate.length - 1)] - r) / STEP : 0, e = min(m, i + STEP); for (; i < e; i++) { if (p >= x.length + 2) return y.subarray(0, i); y[i] = between(x, p); p += r; r += d; } } return y;
}
// Sounds that ring: L is a list of [hertz, strength, seconds until 60 dB quieter, phase]. The blow itself takes `softness` seconds, and never no time at all: that would be a click.
export function ring(L, dur, softness = 0.00025) {
  const n = secs(dur), y = new Float32Array(n); for (const [f, a, t60, ph = 0] of L) { if (f >= 21000 || f <= 0) continue; const w = TAU * f / RATE, d = exp(-6.9078 / (t60 * RATE)), c = cos(w) * d, s = sin(w) * d; let u = cos(ph) * a, v = sin(ph) * a; const e = min(n, secs(t60 * 1.6)); for (let i = 0; i < e; i++) { y[i] += v; const t = u * c - v * s; v = u * s + v * c; u = t; } }
  if (softness) { const m = min(n, secs(softness)); for (let i = 0; i < m; i++) y[i] *= 0.5 - 0.5 * cos(PI * i / m); } const m = min(n, 480); for (let i = 0; i < m; i++) y[n - 1 - i] *= i / m; return y;
}
// The rise and fall of one short event: quick up in `a` seconds, down in `b`, n samples
export const pluck = (n, a, b) => { const y = new Float32Array(n), k = exp(-1 / (b * RATE)), m = max(1, secs(a)); let v = 1; for (let i = 0; i < n; i++) { y[i] = i < m ? 0.5 - 0.5 * cos(PI * i / m) : v; if (i >= m) v *= k; } const e = min(n, 240); for (let i = 0; i < e; i++) y[n - 1 - i] *= i / e; return y; };
export const hump = (n, at = 0.5, p = 2) => { const y = new Float32Array(n); for (let i = 0; i < n; i++) { const u = (i + 0.5) / n, v = u < at ? u / at : (1 - u) / (1 - at); y[i] = sin(v * PI / 2) ** p; } return y; }; // one swell: at: where it is highest, p: how pointed
export const product = (x, y) => { for (let i = 0; i < x.length; i++) x[i] *= y[i]; return x; };

// ---- frequencies
const TABLES = new Map(); const tableOf = n => { let t = TABLES.get(n); if (!t) { const c = new Float64Array(n / 2), s = new Float64Array(n / 2), r = new Uint32Array(n), b = Math.log2(n); for (let i = 0; i < n / 2; i++) { c[i] = cos(TAU * i / n); s[i] = -sin(TAU * i / n); } for (let i = 0; i < n; i++) { let v = 0; for (let k = 0; k < b; k++) v |= (i >> k & 1) << b - 1 - k; r[i] = v; } TABLES.set(n, t = { c, s, r }); } return t; };
// Real and imaginary part, in place; n has to be a power of two. back: the other way
export function fft(re, im, back = false) {
  const n = re.length, { c, s, r } = tableOf(n); for (let i = 0; i < n; i++) { const j = r[i]; if (j > i) { let t = re[i]; re[i] = re[j]; re[j] = t; t = im[i]; im[i] = im[j]; im[j] = t; } }
  for (let h = 1; h < n; h <<= 1) { const st = n / h / 2; for (let i = 0; i < n; i += 2 * h) for (let j = 0, k = 0; j < h; j++, k += st) { const wr = c[k], wi = back ? -s[k] : s[k], a = i + j, b = a + h, xr = re[b] * wr - im[b] * wi, xi = re[b] * wi + im[b] * wr; re[b] = re[a] - xr; im[b] = im[a] - xi; re[a] += xr; im[a] += xi; } } if (back) for (let i = 0; i < n; i++) { re[i] /= n; im[i] /= n; }
}
// A filter with a spectrum drawn by hand: P: [[hertz, decibels], …], straight lines over the octaves. taps: how finely it can follow
export function drawn(x, P, taps = 1024) {
  const N = taps * 2, re = new Float64Array(N), im = new Float64Array(N), g = f => { const l = log(max(f, 1)); if (l <= log(P[0][0])) return P[0][1]; for (let i = 1; i < P.length; i++) if (l < log(P[i][0])) { const a = log(P[i - 1][0]), b = log(P[i][0]); return mix(P[i - 1][1], P[i][1], (l - a) / (b - a)); } return P.at(-1)[1]; };
  for (let i = 0; i <= N / 2; i++) { const v = dB(g(i * RATE / N)); re[i] = v; if (i && i < N / 2) re[N - i] = v; } fft(re, im, true); const h = new Float32Array(taps); for (let i = 0; i < taps; i++) h[i] = re[(i - taps / 2 + N) % N] * (0.5 - 0.5 * cos(TAU * (i + 0.5) / taps)); return fold(x, h, taps / 2);
}
// Every sample of x starts the sound h. skip: samples to leave out in front
export function fold(x, h, skip = 0, n = x.length) {
  let N = 1; while (N < h.length * 4) N <<= 1; N = max(N, 4096); const B = N - h.length + 1, hr = new Float64Array(N), hi = new Float64Array(N), y = new Float32Array(n); hr.set(h); fft(hr, hi); const re = new Float64Array(N), im = new Float64Array(N);
  for (let i = 0; i < x.length; i += 2 * B) { re.fill(0); im.fill(0); for (let k = 0; k < B; k++) { re[k] = i + k < x.length ? x[i + k] : 0; im[k] = i + B + k < x.length ? x[i + B + k] : 0; } fft(re, im); for (let k = 0; k < N; k++) { const a = re[k] * hr[k] - im[k] * hi[k]; im[k] = re[k] * hi[k] + im[k] * hr[k]; re[k] = a; } fft(re, im, true); for (let k = 0; k < N; k++) { const a = i + k - skip, b = a + B; if (a >= 0 && a < n) y[a] += re[k]; if (b >= 0 && b < n) y[b] += im[k]; } } return y;
}
