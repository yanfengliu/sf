// Who drives others and who brings them their dinner: taxi drivers and couriers. Only their hours are fixed; where they go next depends on who calls.
//   const f = new Fleet(S)      .begin(p, s) a duty begins      .call(kind, who, from, to, s, ready) → { p, pick, at, drop } or null when nobody can come soon      .event(p, s) nobody has called for a while
// The one who can be there first takes the call, also while the last passenger is still on board. In between they wait where they are, have something to eat, or drive to where others have called.
// Residents drive their own car from home or fetch one at the yard of a taxi firm; seven of ten come from other towns (guests.js).
import { act } from './acts.js'; import { AT } from './world.js'; import { TOWN } from './gates.js'; import { hoursOn } from './hours.js'; import { ofMin } from './calendar.js'; import { roll } from './rand.js';
const M = 60, H = 3600, AIRPORT = AT.AWAY + TOWN.findIndex(t => t.name === 'the airport'), away = l => l >= AT.AWAY && l < AT.ROOM;
export const PATIENCE = 34 * M; // nobody waits longer for a car
export class Fleet {
  // Has the app been telling people for some minutes that no car is free? Calls from other towns and for meals say nothing about that.
  short(s) { if (!(this.miss > 0) || Math.abs(s - this.missAt) >= 1800) return false; const m = this.miss * Math.exp((this.missAt - s) / 600); return m > 12 && m > 0.12 * this.calls * Math.exp((this.callAt - s) / 600); }
  constructor(S) { this.S = S; this.on = { taxi: [], meals: [] }; this.of = new Map(); this.asked = { taxi: [], meals: [] }; this.n = { taxi: 0, meals: 0 }; this.stats = { rides: 0, meals: 0, none: 0, wait: 0, empty: 0, full: 0, hours: 0 }; }
  u(what, a, b = 0) { return roll(this.S.W.seed, what, a, this.S.day, b); }
  #go(q, l) { q.loc = l; const [x, z] = this.S.W.xz(l); q.x = x; q.z = z; }
  begin(p, s) {
    const S = this.S, k = S.cur[p], a = S.arg(k), q = { p, kind: a & 1 ? 'meals' : 'taxi', yard: (a & 2) > 0, loc: 0, x: 0, z: 0, ready: s, from: s, end: S.t(k) + S.dur(k), ate: false, since: s, rides: 0, got: 0, k }; this.#go(q, S.loc[p]); if (!q.yard && S.loc[p] === S.home[p]) S.car(p); S.tour[p] = q.yard ? 0 : 2; this.of.set(p, q); this.on[q.kind].push(q); this.#wait(q, s);
  }
  // Nothing to do: the next look around comes after a quarter of an hour or at the end of the duty.
  #wait(q, s) { const S = this.S; S.loc[q.p] = q.loc; S.write(q.p, s, act.calls, q.loc, -1, q.k); S.at(q.p, Math.max(s + 30, Math.min(q.end, s + (11 + 9 * this.u('waits', q.p, s)) * M)), S.PH.CALLS); }
  event(p, s) {
    const S = this.S, W = S.W, q = this.of.get(p); S.loc[p] = q.loc; if (s >= q.end - 90) return this.#off(q, s); if (away(q.loc) && (q.loc !== AIRPORT || s - q.since > 34 * M)) { const l = this.#hot(q, s, Infinity); if (l >= 0) return this.#move(q, s, l); }
    if (!q.ate && s - q.from > 3.2 * H && q.end - s > 1.1 * H && !away(q.loc)) { q.ate = true; const l = this.#table(q, s), t = l < 0 ? s : s + this.#drive(q.loc, l, s); if (l >= 0 && t > s) S.write(p, s, act.van, q.loc, l, q.k); if (l >= 0) { this.#go(q, l); S.money.spend(p, s, S.money.place(l), 1100 + 900 * this.u('eats', p), 'meal', l); } S.write(p, t, act.pause, q.loc, -1, q.k); q.ready = t + (18 + 14 * this.u('eats long', p)) * M; q.since = q.ready; return S.at(p, q.ready, S.PH.CALLS); }
    if (s - q.since > 10 * M && this.u('looks for calls', p, s) < 0.55) { const l = this.#hot(q, s, 4200); if (l >= 0 && l !== q.loc) return this.#move(q, s, l); } this.#wait(q, s);
  }
  #drive(a, b, s) { if (a === b) return 0; const d = this.S.W.byCar(a, b, s); return d < Infinity ? d + 30 : 1800; }
  #move(q, s, l) { const S = this.S, d = this.#drive(q.loc, l, s); this.stats.empty += d; S.loc[q.p] = -1; S.write(q.p, s, act.van, q.loc, l, q.k); this.#go(q, l); q.ready = q.since = s + d; S.at(q.p, s + d, S.PH.CALLS); }
  // Where somebody called not long ago, not too far away.
  #hot(q, s, reach) { const l = this.asked[q.kind]; for (let i = 0; i < 9 && l.length; i++) { const c = l[Math.floor(this.u('goes where', q.p, s * 16 + i) * l.length)]; if (Math.hypot(c[1] - q.x, c[2] - q.z) < reach) return c[0]; } return -1; }
  #table(q, s) { const W = this.S.W, b = W.blockOf(q.loc), l = b < 0 ? [] : W.near(b, 'grill'); for (let i = 0, j = Math.floor(this.u('eats where', q.p) * 4); i < l.length; i++) { const g = l[(i + j) % l.length]; if (W.crow(g, q.loc) < 1400 && hoursOn(W.hours(g), this.S.K.date(this.S.day), W.kind(g)).some(([a, b]) => ofMin(a) <= s + 300 && ofMin(b) > s + 1800)) return g; } return -1; }
  #off(q, s) { const S = this.S, p = q.p, l = this.on[q.kind]; l.splice(l.indexOf(q), 1); this.of.delete(p); this.stats.hours += (s - q.from) / H; if (!q.yard) { S.tour[p] = 2; S.carAt.set(p, q.loc); } S.finish(p, s); }
  // Somebody wants to go from a to b, or have a meal brought from a to b that is ready at a certain time.
  call(kind, who, a, b, s, ready = 0) {
    const S = this.S, W = S.W, [x, z] = W.xz(a), l = this.on[kind], best = []; const most = away(a) ? 9 * M : PATIENCE; /* a taxi is always waiting at the airport: if none of ours, then one from there */ let worst = most; const asked = this.asked[kind]; if (!away(a)) { asked[this.n[kind]++ % 300] = [a, x, z]; if (kind === 'taxi') { this.calls = (this.calls ?? 0) * Math.exp(((this.callAt ?? s) - s) / 600) + 1; this.callAt = s; } }
    for (const q of l) { const t = q.ready > s ? q.ready : s, v = t - s + (away(q.loc) ? q.loc === a ? 0 : 1500 : Math.hypot(q.x - x, q.z - z) / 6.2); if (v >= worst || t > q.end - 8 * M) continue; best.push([v, q]); if (best.length > 4) { best.sort((m, n) => m[0] - n[0]); best.length = 4; worst = Math.min(most, best[3][0] + 1); } }
    let g = null, pick = Infinity; for (const [, q] of best) { const t = Math.max(s, q.ready), go = q.loc === a ? 60 : W.byCar(q.loc, a, t) + 40; if (Math.max(t + go, ready) + (t + go) * 1e-6 < pick) { pick = Math.max(t + go, ready); g = { q, t, go }; } } if (!g || pick - Math.max(s, ready) > most) { this.stats.none++; if (kind === 'taxi' && !away(a) && !W.outside(a)) { this.miss = (this.miss ?? 0) * Math.exp(((this.missAt ?? s) - s) / 600) + 1; this.missAt = s; } return null; }
    const { q, t, go } = g, ride = W.byCar(a, b, pick); if (!(ride < Infinity)) return null; const p = q.p, at = pick + 40 + ride, drop = at + (kind === 'meals' ? 100 : 30); S.cancel(p); S.loc[p] = -1; if (q.loc !== a) S.write(p, t, act.tofare, q.loc, a, q.k, 1, who); if (kind === 'meals') { if (ready > t + go + 30 || q.loc === a) S.write(p, t + go, act.pickup, a, -1, q.k, 1, who); S.write(p, pick, act.bringmeal, a, b, q.k, 1, who); S.write(p, at, act.handover, b, -1, q.k, 1, who); } else S.write(p, pick, act.fare, a, b, q.k, 1 + S.size[who], who);
    this.stats[kind === 'meals' ? 'meals' : 'rides']++; this.stats.wait += pick - Math.max(s, ready); this.stats.empty += go; this.stats.full += ride; this.#go(q, b); q.ready = q.since = Math.round(drop); q.rides++; S.at(p, drop, S.PH.CALLS); return { p, pick: Math.round(pick), at: Math.round(at), drop: Math.round(drop) };
  }
}
