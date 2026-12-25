// How people get from door to door: the usual way to work as they told the census, and the best way for any other trip at that hour.
//   commute(p, home, job, t) → { mode, s }     mode: 'foot', 'bus' (all that runs on a timetable), 'car', 'bike', 'cab'
//   go(p, a, b, t, legs) → the better of walking and riding, exact: { mode, s, way }
import { AT, locKind } from './world.js'; import { roll } from './rand.js'; import { TOWN } from './gates.js';
const MODE = { 1: 'car', 2: 'bus', 3: 'bus', 4: 'bus', 5: 'bus', 6: 'bus', 7: 'cab', 8: 'car', 9: 'bike', 10: 'foot', 11: 'bus', 12: 'bike', 0: 'bus' };
const AIRPORT = AT.AWAY + TOWN.findIndex(t => t.name === 'the airport'), town = l => l >= AT.AWAY && l < AT.ROOM && l !== AIRPORT; // a taxi to another town is a rare treat, not a habit
const INTO = [10, 77, 56, 63, 140], OFF = [0, 90, 60, 60, 60]; // seconds from the street down to the platform for somebody in time, and up again: corner, BART, underground stop, train, ferry
export class Ways {
  // On the way to work and from there people keep to what they told the census: 0, or the code of their usual way (1 car, 2 to 6 public transport, 7 taxi, 9 bicycle, 10 on foot).
  usual(p, a, b) { if (p >= this.W.nPeople) return 0; const j = this.W.job[p]; return j >= 0 && (a === j || b === j) ? this.W.way(p) : 0; }
  constructor(W, H) { this.W = W; this.H = H; this.known = new Map(); this.backs = new Map(); this.avoid = -1; }
  bike(a, b) { return this.W.onFoot(a, b) / 3.1 + 100; } // hills slow a bicycle about as much as a walker
  // At the wheel, with the walk to the car, the search for a space and the walk to the door.
  car(a, b, t, own = false) { const W = this.W, s = W.byCar(a, b, t); return s + 150 + (b >= AT.AWAY && b < AT.ROOM ? 120 : own ? 210 : W.parking(b, t + s) * 0.8 + 150); }
  // From across the bay to work in the city between about half past five and half past nine: five lanes let some 9,300 cars an hour through, so part of those who would rather drive take the train.
  full(home, job, t) { const c = home >= AT.AWAY && home < AT.FAR ? TOWN[home - AT.AWAY].county : 0; return (c === 1 || c === 13 || c === 95) && t > 1.8 * 3600 && t < 6 * 3600; }
  hasCar(p) { const W = this.W, h = W.homeOf[p]; return this.H.licence(p) && (h < 0 ? W.isCommuter(p) : W.f.cars[W.homeRec[h]] > 0); }
  commute(p, home, job, t) {
    if (home === job) return { mode: 'foot', s: 0 }; const key = p + ':' + job + ':' + (t < 9000 ? 0 : t < 21600 ? 1 : t < 39600 ? 2 : t < 54000 ? 3 : 4); let r = this.known.get(key); if (r) return r;
    const W = this.W, legs = this.H.legs(p), foot = W.onFoot(home, job) * legs; let mode = MODE[W.way(p)] ?? 'bus'; const hours = t; if (mode === 'car' && !this.hasCar(p)) mode = 'bus'; if (mode === 'car' && W.isCommuter(p) && this.full(home, job, t) && roll(W.seed, 'the bridge is full', p) < (t < 4.6 * 3600 ? 0.36 : 0.24) && TOWN[home - AT.AWAY]?.county !== 95) mode = 'bus'; if (mode === 'foot' && foot > 2700) mode = 'bus'; if (mode === 'bike' && (home >= AT.AWAY || foot > 9500 || W.age(p) > 74)) mode = 'bus';
    if (mode === 'bus') { const w = W.byBus(home, job, hours, 1.25 * legs); if (foot < 2400 && (!w || foot < w.time * 0.95)) r = { mode: 'foot', s: foot }; else if (w && w.time < 7200) r = { mode, s: w.time * 1.04 + 60 }; else if (this.hasCar(p) || home >= AT.AWAY && home < AT.ROOM) mode = 'car'; else r = foot < 3600 ? { mode: 'foot', s: foot } : { mode: 'cab', s: W.byCar(home, job, hours) + 420 }; }
    if (!r) r = mode === 'foot' ? { mode, s: foot } : mode === 'bike' ? { mode, s: this.bike(home, job) } : mode === 'cab' ? { mode, s: W.byCar(home, job, hours) + 420 } : { mode: 'car', s: this.car(home, job, hours, true) }; if (!(r.s < 4 * 3600)) r = { mode: 'cab', s: 5400 }; this.known.set(key, r); if (this.known.size > 9e5) this.known.clear(); return r;
  }
  // On foot or by bus, streetcar, train, whichever costs less trouble. slow: the pace of the slowest who comes along; fun: somebody who likes to ride the cable car.
  go(p, a, b, t, slow = 0) { const W = this.W, legs = slow || this.H.legs(p), foot = W.onFoot(a, b) * legs; if (foot < 420) return { mode: 'foot', s: foot }; const like = 0.85 + 0.5 * roll(W.seed, 'likes walking', p), w = W.byBus(a, b, t, 1.2 * legs); if (!w) return foot < Infinity ? { mode: 'foot', s: foot } : null; return foot * like * (foot > 1800 ? 1.25 : 1) < w.cost + 200 && foot < 5400 ? { mode: 'foot', s: foot } : { mode: 'bus', s: w.time, way: w }; }
  // Seconds between a door (or a town's houses) and one of the stops near it, at an easy pace.
  // The way up from a stop is not the way down to it.
  back(place, door) { if (door < 0) return this.outer(door, place); const k = door * 4096 + place; let s = this.backs.get(k); if (s === undefined) { if (this.backs.size > 4e5) this.backs.clear(); this.backs.set(k, s = this.W.walk.time(this.W.transit.spot[place], door)); } return s; }
  outer(door, place) { const l = this.W.transit.near(door); for (let i = 0; i < l.length; i += 2) if (l[i] === place) return l[i + 1]; if (door < 0) return 900; const k = -door * 4096 - place; let s = this.backs.get(k); if (s === undefined) this.backs.set(k, s = this.W.walk.time(door, this.W.transit.spot[place])); return s < Infinity ? s : 900; }
  // One way with the vehicles that really come: when one is there when one sets out at t, and how long one stands at the first stop.
  trace(w, a, b, t, legs) {
    const W = this.W, T = W.transit, L = w.legs ??= T.legs(w) ?? []; if (!L.length) return null; const A = W.spot(a), B = W.spot(b); let s = t + this.outer(A, w.a) * (A < 0 ? 1 : legs), first = -1, wait = 0, late = 0; // late: vehicles that will be full, going by those who were left behind a moment ago
    for (const g of L) { if (g.walk !== undefined) { s += g.s * legs; continue; } const { n, g: h } = T.soonest(g, s + INTO[T.kind[T.place(g.ride, g.i)]]); if (n < 0) return null; if (this.jam?.size) late += this.ahead(T.rfirst[h.ride] + h.i, h, s); const still = T.time(n, h.i) - s; if (first < 0) first = still; else wait += Math.max(0, still - 90); s = T.time(n, h.j); } return { arrive: s + this.back(w.b, B) * (B < 0 ? 1 : legs) + (B < 0 ? 0 : OFF[T.kind[w.b]]), first, wait, late };
  }
  // What somebody does who looks at the timetable at t: { mode, leave, arrive, way }. Who would stand at the stop for long leaves later.
  pass(p) { return roll(this.W.seed, 'pass', p) < (p < this.W.nPeople ? 0.42 : 0.3); }
  exact(p, a, b, t, slow = 0, now = false, by = Infinity) {
    const late = x => x > by ? (x - by) * 6 : 0, W = this.W, legs = slow || this.H.legs(p), foot = W.onFoot(a, b) * legs; if (foot < 420 || foot < 7200 && (W.walkOnly(a) || W.walkOnly(b))) return { mode: 'foot', leave: t, arrive: t + foot }; const usual = this.usual(p, a, b); if (usual === 10 && foot < 2700 && t + foot < by + 300) return { mode: 'foot', leave: t, arrive: t + foot }; let best = null, low = Infinity; const only = b >= AT.AWAY && b < AT.ROOM && this.left ? this.left.get(p) ?? -1 : -1; // back to the station where the car stands
    if (a !== AT.FAR && b !== AT.FAR) for (const w of W.transit.ways(W.spot(a), W.spot(b), (240 + t / 60) % 1440, 1.2 * legs, only < 0 && this.avoid < 0 && !this.sea && !this.jam?.size ? 3 : 9)) { if (only >= 0 && w.b !== only) continue; if (w.cost - w.time * 0.4 > low + (this.sea ? 3000 : 0)) break; if (this.avoid >= 0 && (w.legs ??= W.transit.legs(w) ?? []).some(g => g.ride !== undefined && W.transit.rline[g.ride] === this.avoid)) continue; const r = this.trace(w, a, b, t, legs); if (!r) continue; const cable = w.legs.some(g => g.ride !== undefined && W.transit.lineOf(g.ride).type.startsWith('cable')); if (cable && (this.noCable || !this.pass(p))) continue; const slack = now ? 0 : Math.max(0, r.first - 150), hop = cable ? 0 : w.legs.reduce((s, g) => s + (g.ride === undefined ? 0 : Math.max(0, 500 - W.onFoot(AT.STOP + W.transit.place(g.ride, g.i), AT.STOP + W.transit.place(g.ride, g.j)) * legs)), 0) /* nobody waits for a bus to ride one block */, v = w.cost - w.time + r.arrive - t + hop * 1.4 - slack * 0.55 + late(r.arrive) + r.late * 1.3 - (this.sea && w.legs.some(g => g.ride !== undefined && W.transit.lineOf(g.ride).type === 'ferry') ? 3000 : 0); if (v < low) { low = v; best = { mode: 'bus', leave: t + slack, arrive: r.arrive, way: w, wait: r.wait, late: r.late }; } }
    if (only >= 0 && !best) { this.left.delete(p); return this.exact(p, a, b, t, slow, now, by); }
    // Nobody stands at a corner for half an hour when a later start brings them there with the same train.
    if (best && !now) for (let more = best.wait; more > 300; more /= 2) { const r = this.trace(best.way, a, b, best.leave + more, legs); if (r && r.arrive <= best.arrive + 20) { best.leave += more; break; } }
    // A taxi, for whom the time saved is worth the fare.
    if (low > 900 && foot > 720 /* nobody takes a taxi for three blocks */ && !this.noTaxi && !this.short?.(t)) { const drive = W.byCar(a, b, t); if (drive < Infinity) { const v = drive + 380 + this.fare(drive, town(a) || town(b)) / (this.worth(p, t) * (town(a) || town(b) ? 0.4 : 1) * (usual ? usual === 7 ? 4 : 0.22 : 1)) + late(t + drive + 380); /* twice a day it is too dear for nearly everybody */ if (v < low && !(foot < 5400 && foot + late(t + foot) < v)) { low = v; best = { mode: 'cab', leave: t, arrive: t + drive + 380 }; } } }
    const like = 0.85 + 0.5 * roll(W.seed, 'likes walking', p); return foot < 5400 && foot * like * (foot > 1800 ? 1.25 : 1) + late(t + foot) < low + 200 || !best && foot < 9000 ? { mode: 'foot', leave: t, arrive: t + foot } : best;
  }
  fare(s, far = false) { return 415 + s * (far ? 3 : 1.7); } // far: over the freeway, more miles to the minute
  // cents: about 4 dollars to begin with, 3.25 a mile and 65 for a minute in traffic: together about a dollar a minute
  // Cents somebody pays for a second saved (a family in one car saves it for everybody): half of what an hour is worth to the family, more late at night, and as much as one likes or dislikes to spend.
  worth(p, t) { const W = this.W, own = p < W.nPeople, inc = own ? W.f.income[W.r.family[W.rec[p]]] || 6e4 : 17e4; return Math.max(12, Math.min(90, inc / 1.6 / 2080 * 0.5)) * 100 / 3600 * (this.sizeOf?.(p) ?? 1) ** 0.7 * ((own ? 0.45 : 0.9) + (own ? 2.6 : 3.6) * roll(W.seed, 'likes taxis', p) ** 2) * (t > 17.5 * 3600 || t < 3600 ? 4.5 : t > 16 * 3600 ? 2.9 : t > 15 * 3600 ? 1.7 : t < 13 * 3600 ? 0.8 : 1); }
  // When to set out to be there by a time, not before s.
  leaveFor(p, a, b, s, by, slow = 0) {
    // Later and later as long as one is there in time; earlier and earlier until one is: where little runs, that can be an hour.
    let t = Math.max(s, by - this.rough(p, a, b) - 240), good = -1; for (let i = 0; i < 9; i++) {
      const r = this.exact(p, a, b, t, slow, false, by); if (!r) break; const early = by - r.arrive;
      if (early >= 0) { good = Math.max(good, r.mode === 'bus' ? r.leave : t + early); if (early < 420 || r.mode !== 'bus' || i > 2) break; t = Math.max(r.leave, t) + early * 0.8; } else { if (good >= 0 || t <= s) break; t = Math.max(s, t - Math.max(-early, i * 240) - 180); }
    } return good >= 0 ? good : Math.max(s, t);
  }
  // Rough seconds for a plan.
  rough(p, a, b, car = false) { if (a === b) return 0; const far = a >= AT.AWAY && a < AT.ROOM ? a : b >= AT.AWAY && b < AT.ROOM ? b : 0; if (far) return ((far === AT.FAR ? 75 : TOWN[far - AT.AWAY].minutes) + 22) * 60; return (this.W.rough(a, b, car) * (car ? 1 : this.H.legs(p)) + 1.5) * 60; }
}
export const outside = l => locKind(l) === 'away';
