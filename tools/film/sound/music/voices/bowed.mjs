// The strings, twice: a section of players as on the records of the seventies, for runs, stabs and the high line; and the string machine of the same years, for the cushion below.
import { RATE, SIX, LEN, TAU, clamp, dice, ease, eq, hz, secs, stereo } from '../core.mjs';
const { max, min, sin, cos, exp, floor, ceil, PI, sqrt, abs } = Math;

// One round of a saw with as many overtones as there is room for below 15 kHz
const TABLES = new Map(), SIZE = 4096; function saw(f, roof = 15000) { const h = max(1, floor(roof / f)); let t = TABLES.get(h); if (!t) { t = new Float32Array(SIZE + 1); for (let k = 1; k <= h; k++) { const a = 1 / k * (1 - 0.6 * (k / (h + 1)) ** 2), w = TAU * k / SIZE; for (let i = 0; i <= SIZE; i++) t[i] += a * sin(w * i); } for (let i = 0; i <= SIZE; i++) t[i] *= 0.55; TABLES.set(h, t); } return t; }

// A group of players on one note. Each has a fiddle slightly off, a hand that sways at its own pace, a place on the stage, and comes in a hair before or after the others.
// o: len (sixteenths), short: a bow that bounces, from: a semitone distance to slide from, swell: how much it grows until its end
export function section(out, at, m, v, o = {}) {
  const many = o.many ?? 8, len = (o.len ?? 4) * SIX / RATE, f = hz(m), t = saw(f), rise = o.short ? 0.016 : o.rise ?? 0.06, gone = o.short ? 0.07 : 0.11, { L, R } = out;
  for (let p = 0; p < many; p++) { const d = dice(`s${m}.${at}.${p}`), q = dice(`player${p}`), own = q.gauss() * 4.5 + d.gauss() * 2, rate = 5.3 + 0.9 * q(), sway = (o.short ? 4 : 11 + 4 * q()), ph = q() * TAU, late = q.gauss() * 0.007 + d.gauss() * 0.003, i0 = at + secs(late), n = secs(len + gone), pan = clamp(((p + 0.5) / many * 2 - 1) * 0.85), a = (pan + 1) * PI / 4, l = cos(a), r = sin(a), g = v / sqrt(many) * 0.42; let x = d() * SIZE;
    for (let i = 0; i < n;) { const e = min(n, i + 32), s = i / RATE, env = (1 - exp(-s / rise * 2.2)) * (s > len ? exp(-(s - len) / gone * 3.2) : 1) * (o.short ? exp(-s / 0.35) : 1) * (1 + (o.swell ?? 0) * min(1, s / len)), c = own + sway * ease((s - 0.1) / 0.22) * sin(TAU * rate * s + ph) + (o.from ?? 0) * 100 * (1 - ease(s / 0.09)), w = f * 2 ** (c / 1200) / RATE * SIZE, gl = g * env * l, gr = g * env * r; for (; i < e; i++) { const k = x | 0, y = t[k] + (t[k + 1] - t[k]) * (x - k), j = i0 + i; if (j >= 0 && j < L.length) { L[j] += y * gl; R[j] += y * gr; } x += w; if (x >= SIZE) x -= SIZE; } } }
  return out;
}
// The wooden bodies and the hair on the string
export const fiddles = S => eq(S, ['hp', 190], ['peak', 290, 3, 1.4], ['peak', 480, 2.5, 1.5], ['peak', 1050, 1.5, 1.4], ['peak', 1700, -3, 1.2], ['peak', 2700, 3, 1.1], ['lp', 7800, 0, 0.6]);

// The string machine: one saw per key, an octave above it the same, and three delay lines that wander slowly and quickly, a third of a turn apart. That, and nothing else, made the sound.
export function keys(y, at, m, v, { len = 16, rise = 0.22, gone = 0.35, upper = 0.5 } = {}) { const n = secs(len * SIX / RATE + gone), hold = len * SIX / RATE; for (const [k, g] of [[1, 1], [2, upper]]) { const f = hz(m) * k, t = saw(f, 11000), w = f / RATE * SIZE; let x = (at * w) % SIZE; if (x < 0) x += SIZE; for (let i = 0; i < n && at + i < y.length; i++) { const s = i / RATE, env = s < hold ? 1 - exp(-s / rise * 2.3) : (1 - exp(-hold / rise * 2.3)) * exp(-(s - hold) / gone * 4), j = x | 0; y[at + i] += (t[j] + (t[j + 1] - t[j]) * (x - j)) * env * g * v * 0.2; x += w; if (x >= SIZE) x -= SIZE; } } return y; }
export function ensemble(x, { slow = 0.63, fast = 6.1, far = 0.0016, near = 0.00021 } = {}) { const n = x.length, out = stereo(n), at = [0, 1 / 3, 2 / 3]; eq(x, ['hp', 210], ['peak', 900, 2, 0.8], ['lp', 6200, 0, 0.6]); for (let k = 0; k < 3; k++) { const gl = [0.62, 0.45, 0.16][k], gr = [0.16, 0.45, 0.62][k]; for (let i = 0; i < n; i++) { const t = i / RATE, p = i - (0.0055 + far * sin(TAU * (slow * t + at[k])) + near * sin(TAU * (fast * t + at[k]))) * RATE; if (p < 1) continue; const j = p | 0, u = p - j, a = x[j - 1], b = x[j], c = x[j + 1] ?? 0, d = x[j + 2] ?? 0, y = b + u * 0.5 * (c - a + u * (2 * a - 5 * b + 4 * c - d + u * (3 * (b - c) + d - a))); out.L[i] += y * gl; out.R[i] += y * gr; } } return out; }
void LEN; void ceil; void abs;
