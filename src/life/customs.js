// What the city does together on some days and in some places: markets, ball games, parades, tai chi in the square, musicians at the Wharf. The list is data with a source for every line (tools/life/customs.json and regions/<region>/places.js, put together by tools/bake/life/customs.mjs); here it is worked out who comes.
//   const C = new Customs(W, K); C.open(day)      .today: the entries of that day with their hours a, b in seconds after 04:00
//   .of(p, home, duty) → those of them p has in mind today (duty: what work.js says, or a function that asks it)      .plays(p, day) → the turn of a street musician as a duty, or null      .crowd(c) → how many people from outside the city come
// An entry: { name, loc, on: rule, from, to: hours of the clock, people: at the busiest time, stay: minutes, act, say, did, where: is the place still to be named?, kind, habit, visitors: share of people from elsewhere, who: { age: [lo, hi], origin }, shifts }
import { F } from './acts.js'; import { roll, hash } from './rand.js'; import { AT, homeLoc } from './world.js'; import { ORIGIN } from './origins.js'; import { dateOf } from './calendar.js';
const M = 60, H = 3600, DAY = ['Mo', 'Tu', 'We', 'Th', 'Fr', 'Sa', 'Su'], LENGTH = [31, 28, 31, 30, 31, 30, 31, 31, 30, 31, 30, 31];
const MOON = [32, 62, 91, 121, 150, 180, 210, 239, 269, 298, 328, 357]; // the months of the Chinese calendar in a year that begins on a Saturday with the lunar new year on February 1: the day on which each begins
const REACH = { habit: 650, market: 1500, food: 2200, service: 1500, night: 2600, fair: 3800, concert: 3500, parade: 6000, fireworks: 4500, race: 5000, game: 9000 }; // metres after which a third as many come: an assumption
const WHOLE = new Set(['game', 'concert', 'service', 'fireworks']), AGAIN = 0.6; // who comes stays from beginning to end; regulars of a habit come on six days of ten
const TRIP = new Set(['game', 'concert', 'parade', 'fireworks', 'race', 'fair']); // people come from other towns for these; to the rest visitors go who are about there anyway
const PLAY = new Set([2700, 2740, 2752, 2755, 2770]); // actors, dancers, musicians, disc jockeys, performers
export const days = text => { const out = new Set(); for (const part of String(text).split(',')) { const [a, b] = part.split(/[-–]/).map(q => DAY.indexOf(q.trim())); if (a < 0) continue; if (b === undefined || b < 0) out.add(a); else for (let i = a; ; i = (i + 1) % 7) { out.add(i); if (i === b) break; } } return out; };
const hour = h => ((h < 4 ? h + 24 : h) - 4) * H;
// Does an entry fall on a date?
export function falls(on, date, seed = 1, id = 0) {
  if (on.months && !on.months.includes(date.month)) return false; if (on.date) { const [m, d] = on.date.split('-').map(Number); return date.month === m && date.date === d; } if (on.lunar) { const [m, d] = on.lunar.split('-').map(Number); return date.d === MOON[m - 1] + d - 1; }
  if (on.share) return roll(seed, 'home stand', id, Math.floor((date.day + 4) / 7)) < (on.share[DAY[date.wd]] ?? 0); // a team is at home for a week and away for the next
  if (on.month && date.month !== on.month || on.wd && !days(on.wd).has(date.wd)) return false; if (on.nth) return on.nth > 0 ? Math.ceil(date.date / 7) === on.nth : date.date > LENGTH[date.month - 1] - 7; return true;
}
export class Customs {
  constructor(W, K) { this.W = W; this.K = K; this.list = W.customs.map((c, i) => ({ ...c, i })); this.day = -1; this.today = []; this.turns = new Map(); this.counts = new Map(); }
  open(day) {
    if (this.day === day) return this; this.day = day; const date = dateOf(day), W = this.W; this.sample = null; this.today = this.list.filter(c => !c.shifts && falls(c.on, date, W.seed, c.i)).map(c => this.#ready(c)); return this;
  }
  // How many people of the age and origin an entry is for live in each block.
  #people(who) {
    const key = JSON.stringify(who ?? 0); let n = this.counts.get(key); if (n) return n; const W = this.W; if (!this.block) { this.block = new Uint16Array(W.nResidents); for (let p = 0; p < W.nResidents; p++) this.block[p] = W.blockOf(W.homeOf[p] >= 0 ? homeLoc(W.homeOf[p]) : AT.HALL + p - W.inHomes); } n = new Float32Array(W.blocks); for (let p = 0; p < W.nResidents; p++) if (this.suits(who, p)) n[this.block[p]]++; this.counts.set(key, n); return n;
  }
  suits(who, p) { const a = this.W.age(p); if (a < 14) return false; if (!who) return true; if (who.age && (a < who.age[0] || a > who.age[1])) return false; if (!who.origin) return true; const o = ORIGIN[this.W.origin(p)]; return who.origin === o || who.origin === 'chinese' && o === 'mandarin' || who.origin === 'latin' && /mexican|central/.test(o); }
  #free(d, c, stay) { if (!d || d.how === 'home' || d.how === 'care') return true; if (c.whole) return d.to < c.a - 40 * M || d.from > c.b + 40 * M; const need = stay * M + 50 * M; return Math.min(d.from, c.b) - c.a > need || c.b - Math.max(d.to, c.a) > need; } // is there time for it next to a duty?
  #ready(c) {
    const W = this.W, r = { ...c, a: hour(c.from), b: hour(c.to), whole: WHOLE.has(c.kind) && !c.habit }; if (r.b <= r.a) r.b += 24 * H; const long = (r.b - r.a) / M; r.stay = r.whole ? long : Math.min(long, c.stay ?? 45); r.all = c.people * (r.whole ? 1 : Math.max(1, 0.7 * long / r.stay)); r.own = r.all * (1 - (c.visitors ?? 0));
    const n = this.#people(c.who), tau = REACH[c.habit ? 'habit' : c.kind] ?? 2500, [x, z] = W.xz(c.loc), f = r.f = new Float32Array(W.blocks); for (let b = 0; b < W.blocks; b++) if (n[b]) { const v = Math.exp(-Math.hypot(W.bxz[b * 2] - x, W.bxz[b * 2 + 1] - z) / tau); f[b] = v < 0.004 ? 0 : v; }
    if (!this.sample) { this.sample = []; for (let k = 0; this.sample.length < 1200; k++) { const p = hash(W.seed, 'sample', k) % W.nResidents; if (W.age(p) >= 14) this.sample.push([p, this.K.duty(p, this.day)]); } } const S = c.who ? this.sample.filter(([p]) => this.suits(c.who, p)) : this.sample, free = S.length < 25 ? 0.7 : Math.max(0.08, S.filter(([, d]) => this.#free(d, r, r.stay)).length / S.length);
    // The nearer, the more often; the number that comes is given, so the level follows from it.
    r.cap = c.habit ? 0.5 : c.kind === 'fireworks' || c.kind === 'parade' ? 0.6 : 0.3; let k = 0, want = r.own / free / (c.habit ? AGAIN : 1); { let sum = 0; for (let b = 0; b < W.blocks; b++) sum += n[b] * f[b]; k = sum ? want / sum : 0; for (let t = 0; t < 6 && k; t++) { let s = 0; for (let b = 0; b < W.blocks; b++) s += n[b] * Math.min(r.cap, k * f[b]); if (s >= want * 0.99) break; k *= Math.min(3, want / s); } } r.k = k; return r;
  }
  of(p, home, duty) {
    if (!this.today.length || p >= this.W.nResidents) return []; const W = this.W, b = W.blockOf(home), out = []; for (const c of this.today) { const v = Math.min(c.cap, c.k * c.f[b]); if (!(v > 0) || !(c.habit ? roll(W.seed, 'regular', p, c.i) < v && roll(W.seed, 'comes today', p, this.day, c.i) < AGAIN : roll(W.seed, 'goes there', p, this.day, c.i) < v) || !this.suits(c.who, p) || !this.#free(typeof duty === 'function' ? duty() : duty, c, c.stay)) continue; out.push(c); } return out;
  }
  // What an entry means in a day plan (see Planner.detail).
  wish(c, u, v) {
    const long = (c.b - c.a) / M, dur = c.whole ? long : Math.min(long, c.stay * (0.6 + 0.85 * u)), t = c.whole ? c.a : c.a + v * Math.max(0, c.b - c.a - dur * M); return { custom: c, at: c.loc, what: c.act, why: 'custom', dur: Math.round(dur), min: Math.max(4, Math.round(dur * (c.whole ? 0.7 : 0.5))), t, lo: c.whole ? c.a - 25 * M : c.a, hi: c.b + 5 * M, arg: c.i, flags: c.whole ? F.FIX : 0, ...(c.kind === 'game' || c.kind === 'service' ? { fix: 1 } : {}), ...(c.kind === 'food' ? { meal: t < 11 * H ? 1 : 2 } : {}) };
  }
  // People who come to it from outside the city, and whether they come for it alone.
  crowd(c) { return { n: c.all * (c.visitors ?? 0), trip: TRIP.has(c.kind) && !c.habit }; }
  // Musicians and other artists who play for tips at the marked spots: always the same few dozen, by turns.
  plays(p, day) { return this.turn(day).get(p) ?? null; }
  busker(p) { this.turn(this.day); return this.regular.has(p); }
  turn(day) {
    let m = this.turns.get(day); if (!m) { this.turns.set(day, m = new Map()); if (this.turns.size > 6) this.turns.delete(this.turns.keys().next().value); const W = this.W, date = dateOf(day); if (!this.pool) { this.pool = []; for (let q = 0; q < W.nResidents; q++) if ((W.job[q] === -2 || W.job[q] === -1) && PLAY.has(W.get(q, 'occ')) && W.age(q) > 17 && W.age(q) < 72 && !(W.get(q, 'hard') & 5) && !W.visitsOf.has(q)) this.pool.push(q); }
      if (this.pool.length) for (const c of this.list) { if (!c.shifts || !falls(c.on, date, W.seed, c.i)) continue; const n = Math.round(c.people * (date.off ? 1 : 0.7)), own = Math.max(6, c.people * c.shifts.length * 3); c.shifts.forEach(([a, b], s) => { for (let k = 0; k < n; k++) for (let t = 0; t < 12; t++) { const q = this.pool[hash(W.seed, 'plays at', c.i, hash(W.seed, 'whose turn', day, s * 64 + k, t) % own) % this.pool.length]; if (m.has(q) || this.K.absent(q, day)) continue; m.set(q, { how: 'busk', loc: c.loc, from: hour(a), to: hour(b), custom: c.i }); break; } }); } if (!this.regular) { this.regular = new Set(); if (this.pool.length) for (const c of this.list) if (c.shifts) for (let k = 0; k < Math.max(6, c.people * c.shifts.length * 3); k++) this.regular.add(this.pool[hash(W.seed, 'plays at', c.i, k) % this.pool.length]); } } return m;
  }
}
