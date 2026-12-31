// A cat that goes to and fro on the top of its garden wall: it sits and looks round, gets up, turns, walks along to the other end and sits there, and after a while it comes back. All of it follows from the clock. No three.js.
//   const R = new Roam({ at, dir, seed }, G)      at, dir: a place on the wall and the way the wall runs; G: around() of away.js
//   R.step(ms) -> true: the whole walk is known and has been looked at; false: this wall is no good for it; null: not through yet. A little before every picture
//   R.half(clock) -> 0 or 1: at which end its walk begins now;  R.ends[half]: { at, dir } its frame there, sitting
//   R.at(clock, half, row) -> { floor, sits: seconds it still sits, 0 on its way, calm: how much it looks round (0 .. 1) }      fills the row in that frame;  R.where(half, row): where its chest is in the city
//   R.late: added to the clock; whoever holds it back keeps the cat sitting
import { Away } from './away.js';
import { hash } from './coats.js';
import { middle, seated, trip } from './moves.js';
import { Ways } from './ways.js';

const { hypot, cos, sin, min, max, floor, abs, PI } = Math, soft = x => { x = max(0, min(1, x)); return x * x * (3 - 2 * x); }, LEAST = 22, MOST = 48, WIDE = 0.135; // points of its way, 0.12 m apart; half as wide as this the top must be where it turns round (m)

export class Roam {
  constructor({ at, dir, seed = 1 }, G) { Object.assign(this, { G, seed, ends: [], parts: [], good: null, line: null, made: 0 }); this.ways = new Ways(at, G.look, { dir, mid: [at[0], at[2]] }); }
  // Two trips one after the other, each in the frame of the place it begins at. The first one only leads to where the round begins
  step(ms = 0.15) {
    if (this.good !== null) return this.good; const t0 = performance.now(), over = () => performance.now() - t0 > ms, no = () => (this.good = false);
    if (!this.line) { const T = this.ways.tops; while (T.some(t => !t.done)) { this.ways.ridge(T.find(t => !t.done)); if (over()) return null; } const L = T[0].L.length >= T[1].L.length ? T[0].L : T[1].L, n = min(L.length, LEAST + floor(hash(this.seed, 81) * (MOST - LEAST))); if (n < LEAST) return no(); this.line = L.slice(0, n); return null; }
    if (this.made < 3) { const p = this.parts[this.made - 1] ?? null; if (!this.lead(p)) return no(); this.made++; return null; }
    if (this.parts.length === 3) this.parts.shift(); // the first one only led there
    for (const p of this.parts) if (p.ok === undefined) { const g = Away.prototype.judge.call(p, ms); if (g === false) return no(); if (g) p.ok = true; return null; }
    this.ends = this.parts.map(p => p.base); const [a, b] = this.parts, off = (p, q) => hypot(...[0, 1, 2].map(k => p.at[k] - q.at[k])) + abs(sin((p.dir - q.dir) / 2)); if (off(b.next, a.base) > 0.004 || off(a.next, b.base) > 0.004) return no();
    this.stay = [0, 1].map(i => 16 + 26 * hash(this.seed, 82, i)); this.long = this.stay[0] + a.trip.long + this.stay[1] + b.trip.long; this.late = hash(this.seed, 83) * this.long; return this.good = true;
  }
  // The next trip, from where the one before (p) has ended
  lead(p) {
    const L = this.made & 1 ? this.line.slice().reverse() : this.line, [x, , z] = L[0], [X, , Z] = L[4], along = Math.atan2(X - x, Z - z), base = p ? p.next : { at: [x, L[0][1], z], dir: along }, c = cos(base.dir), s = sin(base.dir), place = (a, b) => [base.at[0] + (a * c + b * s) / 1000, base.at[2] + (b * c - a * s) / 1000], ground = (a, b) => { const y = this.G.high(...place(a, b)); return y === null ? -1e4 : (y - base.at[1]) * 1000; };
    if (![0.16, 0, -0.16].every(l => [-WIDE, WIDE].every(w => { const y = this.G.high(x + sin(along) * l + cos(along) * w, z + cos(along) * l - sin(along) * w); return y !== null && abs(y - L[0][1]) < 0.05; }))) return false; // wide enough to turn round
    const from = seated(ground), m = place(...middle(from)), own = ([a, y, b]) => { const e = a - base.at[0], f = b - base.at[2]; return [(e * c - f * s) * 1000, (y - base.at[1]) * 1000, (e * s + f * c) * 1000]; }, way = [[m[0], L[0][1], m[1]], ...L.filter(q => (q[0] - m[0]) * sin(along) + (q[2] - m[1]) * cos(along) > 0.06)], side = hash(this.seed, 84) < 0.5 ? 1 : -1, T = trip({ pose: 'sit', from, hurry: 1.1, gait: 'walk', ground, plan: { turn: p ? side * PI / 2 : 0, back: p ? side * PI / 2 : 0, line: way.map(own) } }), [a, y, b, d] = T.parts.at(-1).m.rests, [A, B] = place(a, b);
    const { m: M } = T.parts.at(-1); this.parts.push({ base, place, trip: T, down: T.long - (M.long - M.sits), ground, rate: 60, k: 0, seen: [], next: { at: [A, base.at[1] + y / 1000, B], dir: base.dir + d } }); return true;
  }
  when(clock) { return ((clock + this.late) % this.long + this.long) % this.long; }
  half(clock) { return this.when(clock) < this.stay[0] + this.parts[0].trip.long ? 0 : 1; }
  at(clock, half, row) { let t = this.when(clock) - (half ? this.stay[0] + this.parts[0].trip.long : 0); if (t > this.long / 2 + 20) t -= this.long; /* a moment before its time: it has just sat down */ const { trip: T } = this.parts[half], u = t - this.stay[half]; T.at(max(0, min(u, T.long)), row); const q = this.parts[half].down; return { floor: u > q ? T.parts.at(-1).m.rests[1] : -1e9, sits: max(0, -u), calm: 1 - 0.75 * soft(u / 0.6) * (1 - soft((u - q) / 0.7)) }; }
  where(half, row) { return Away.prototype.where.call(this.parts[half], row); }
}
