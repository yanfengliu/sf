// Which operator drives which bus, streetcar or cable car: the duties of a service day (transit.js) given to the people of each yard. Everybody has two days off in a row; early risers get the early duties, day after day the same people, so that there is always a night's sleep between two of them.
//   new Crews(W, work)      .duty(p, day) → undefined (not an operator), null (off) or { how: 'crew', loc: yard, from, to, d: duty, second: rides as conductor } or { how: 'crew', standby: true, ... }
//   .of(day, trip) → [driver, conductor]      trip numbered as in transit.js for that day (yesterday's, today's and tomorrow's service days)
import { YARDS } from './lines.js'; import { roll } from './rand.js';
const OPS = new Set([9122, 9265, 9240]), SLOT = 16384;
export class Crews {
  constructor(W, work) {
    this.W = W; this.work = work; this.days = new Map(); this.yards = new Map(); this.yardOf = new Map(); for (let i = 0; i < W.nPlaces; i++) if (W.kind(i) === 'depot' && YARDS.includes(W.placeName(i)) && !this.yards.has(W.placeName(i))) this.yards.set(W.placeName(i), i);
    // People of each yard with their days off: a pair of days next to each other, spread so that every weekday keeps as many as its timetable needs.
    this.staff = new Map(); for (const [y, i] of this.yards) { const l = Array.from(W.workers(i)).filter(p => OPS.has(W.get(p, 'occ'))), need = [0, 1, 2, 3, 4, 5, 6].map(wd => this.#need(y, wd < 5 ? 179 : wd === 5 ? 183 : 184)), have = new Array(7).fill(l.length), off = new Map(); l.sort((a, b) => roll(W.seed, 'rank', a) - roll(W.seed, 'rank', b)); for (const p of l) { let best = 0, top = -Infinity; for (let d = 0; d < 7; d++) { const e = (d + 1) % 7, v = have[d] - need[d] * 1.09 + have[e] - need[e] * 1.09; if (v > top) { top = v; best = d; } } have[best]--; have[(best + 1) % 7]--; off.set(p, best); this.yardOf.set(p, y); }
      // Early to late by the arrival they told; who comes in the evening is one of the night people.
      const at = p => { const a = W.get(p, 'arrive'); return a === 65535 ? 420 + roll(W.seed, 'early', p) * 540 : a < 180 ? a + 1440 : a; }; l.sort((a, b) => at(a) - at(b) || a - b); this.staff.set(y, { l, off, at }); }
  }
  #need(y, day) { let n = 0; for (const d of this.W.transit.duties(day, this.W.seed)) if (d.yard === y) n += d.crew; return n; }
  // The duties of a day with their people.
  day(day) {
    let r = this.days.get(day); if (r) return r; r = { by: new Map(), trips: new Map(), open: 0, spare: 0 }; this.days.set(day, r); if (this.days.size > 6) this.days.delete(this.days.keys().next().value); const W = this.W, wd = this.work.date(day).wd, all = W.transit.duties(day, W.seed);
    for (const [y, s] of this.staff) {
      const duties = all.filter(d => d.yard === y).sort((a, b) => a.t0 - b.t0), seats = []; for (const d of duties) for (let k = 0; k < d.crew; k++) seats.push({ d, second: k > 0 }); const people = s.l.filter(p => { const o = s.off.get(p); return o !== wd && (o + 1) % 7 !== wd && !this.work.absent(p, day); }), extra = people.length - seats.length;
      // One after the other in the order of the clock; those too many are on call at the yard, spread over the day.
      const spare = new Set(); if (extra > 0) for (let k = 0; k < extra; k++) spare.add(Math.floor((k + 0.5) * people.length / extra)); let i = 0; people.forEach((p, k) => { if (spare.has(k)) { const near = seats[Math.min(seats.length - 1, i)]; const t0 = Math.max(3600, Math.min(16 * 3600, near ? near.d.t0 : 3 * 3600)); r.by.set(p, { how: 'crew', loc: this.yards.get(y), from: t0, to: t0 + 7.5 * 3600, standby: true }); r.spare++; return; } const q = seats[i++]; if (!q) return; r.by.set(p, { how: 'crew', loc: this.yards.get(y), from: q.d.t0, to: q.d.t1, d: q.d, second: q.second }); });
      // Remaining runs start late. Offer overtime to the latest starters
      // on their day off, so the first crew tomorrow can sleep.
      for (; i < seats.length; i++) { const q = seats[i], p = s.l.findLast(p => !people.includes(p) && !r.by.has(p) && !this.work.absent(p, day)); if (p === undefined) { r.open++; continue; } r.by.set(p, { how: 'crew', loc: this.yards.get(y), from: q.d.t0, to: q.d.t1, d: q.d, second: q.second, overtime: true }); }
    }
    for (const [p, e] of r.by) if (e.d) for (const q of e.d.pieces) for (const t of q.trips) { let c = r.trips.get(t); if (!c) r.trips.set(t, c = [-1, -1]); c[e.second ? 1 : 0] = p; } return r;
  }
  duty(p, day) { if (!this.yardOf.has(p)) return undefined; return this.day(day).by.get(p) ?? null; }
  of(day, trip) { return this.day(day + (trip >> 14) - 1).trips.get(trip & (SLOT - 1)) ?? null; }
}
