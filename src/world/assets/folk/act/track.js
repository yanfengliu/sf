// How things move from place to place. A hand that reaches for something follows a bell-shaped speed (Flash and Hogan 1985: the smoothest way from here to there), it peaks a little before the
// middle and settles slowly, and a new stroke may begin before the last one is over; the two then simply add up (Flash and Henis 1991). So a movement here is a list of strokes, each with its own
// beginning, length and arc, and any moment of it can be worked out by itself.
//   const h = new Track([x, y, z]); h.to(1.2, .7, [X, Y, Z], { lift: [0, .06, 0] }); h.close(20); h.at(t, out)
import { rnd } from '../walk.js';
const clamp = (x, a = 0, b = 1) => x < a ? a : x > b ? b : x;
export const smooth = s => s <= 0 ? 0 : s >= 1 ? 1 : s * s * s * (10 + s * (6 * s - 15)); // least jerk
const skew = (s, k) => k === 1 ? s : 1 - Math.pow(1 - s, k); // k > 1: quick start, slow end
export class Track {
  constructor(start) { this.n = start.length; this.now = [...start]; this.first = [...start]; this.L = []; this.T = 1e9; this.k = 0; this.wide = 0; }
  // From t on for d seconds to v. lift: how far the way bulges out in its middle. k: how much the stroke hurries at its start. foot: the bulge comes first and goes last, as with a foot that must leave the ground before it moves.
  to(t, d, v, { lift = null, k = 1.18, foot = false } = {}) { const v0 = this.now, L = this.L, e = { t, d: Math.max(.02, d), a: [...v0], v: v.map((x, i) => (x ?? v0[i]) - v0[i]), lift, k, foot }; if (L.length && t < L.at(-1).t) throw new Error('strokes out of order'); L.push(e); this.now = v.map((x, i) => x ?? v0[i]); this.wide = Math.max(this.wide, e.d); return this; }
  hold(t) { this.L.push({ t, d: .02, a: [...this.now], v: this.now.map(() => 0), lift: null, k: 1 }); return this; }
  // Back to the beginning by T, then round again.
  close(T, d = .8) { const L = this.L, last = L.at(-1), t = Math.max(last ? last.t : 0, T - d); if (last && this.now.some((x, i) => Math.abs(x - this.first[i]) > 1e-9)) this.to(t, T - t, this.first); this.T = T; return this; }
  at(t, o = this.o ??= new Float64Array(this.n)) {
    const { L, n, wide } = this; if (this.T < 1e8) t = ((t % this.T) + this.T) % this.T; let j = this.k; if (!L.length || t < L[0].t) { for (let i = 0; i < n; i++) o[i] = this.first[i]; return o; } if (j >= L.length || L[j].t > t) j = 0; while (j + 1 < L.length && L[j + 1].t <= t) j++; this.k = j; let k = j; while (k > 0 && L[k - 1].t + wide > t) k--;
    for (let i = 0; i < n; i++) o[i] = L[k].a[i]; for (; k <= j; k++) { const e = L[k], s = clamp((t - e.t) / e.d), g = smooth(skew(s, e.k)), v = e.v; for (let i = 0; i < n; i++) o[i] += v[i] * g; if (e.lift && s < 1) { const b = e.foot ? 2 * Math.sqrt(g * (1 - g)) : 16 * g * g * (1 - g) * (1 - g); for (let i = 0; i < n; i++) o[i] += (e.lift[i] ?? 0) * b; } } return o;
  }
}
// Slow wandering between -1 and 1, one bump per unit of t: how a hand in the air drifts, how a body sways.
export const drift = (s, t) => { const k = Math.floor(t), f = t - k, u = f * f * (3 - 2 * f), a = rnd(s, k), b = rnd(s, k + 1); return (a + (b - a) * u) * 2 - 1; };
// A row of dice of one's own.
// Where eyes rest that wander over something: they stay, and jump within a twentieth of a second, `rate` times a second on average; -1 to 1.
export const darts = (s, t, rate) => { const x = t * rate; let n = Math.floor(x); if (x - n < .5 * rnd(s + 31, n)) n--; const f = (x - n - .5 * rnd(s + 31, n)) / rate / .05, b = rnd(s, n); if (f >= 1) return b * 2 - 1; const a = rnd(s, n - 1); return (a + (b - a) * smooth(f)) * 2 - 1; };
export const dice = seed => { let k = 0; const R = (a = 1, b) => { const u = rnd(seed, k++); return b === undefined ? u * a : a + (b - a) * u; }; R.pick = (...l) => l[Math.floor(R() * l.length) % l.length]; R.chance = p => R() < p; R.mark = () => k; R.back = n => { k = n; }; return R; };
