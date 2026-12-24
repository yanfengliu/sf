// The simulation from outside: open the facts, choose a day and a part of the city, let it happen, ask.
//   const life = await Life.open(name => ArrayBuffer of data/work/life/<name>.bin, seed)
//   const day = life.day(179, { box: [x0, z0, x1, z1] })     everybody who lives there, works there or has something to do there; without box: the whole city
//   day.run()                          → the day has happened; day.S is the machine (sim.js), day.S.log the record
//   day.diary(p), day.at(p, t), day.near(x, z, radius, t)      see view.js
import { World, homeLoc, AT, locKind } from './world.js'; import { Habits } from './habits.js'; import { Work } from './work.js'; import { Crews } from './crew.js'; import { Ways } from './ways.js'; import { Ties } from './ties.js'; import { Care } from './care.js'; import { Planner } from './plan.js'; import { Sim } from './sim.js'; import { Guests, DRIVERS } from './guests.js'; import { roll } from './rand.js'; import { Rounds } from './rounds.js';
export class Life {
  static async open(files, seed = 1) { return new Life(await World.open(files, seed)); }
  constructor(W) { this.W = W; this.H = new Habits(W); this.K = new Work(W, this.H); this.ways = new Ways(W, this.H); this.care = new Care(W, this.H, this.K, this.ways); this.K.care = this.care; this.ties = new Ties(W, this.H, this.K, this.ways); this.plan = new Planner(W, this.H, this.K, this.ways, this.care, this.ties); this.rounds = this.plan.rounds = new Rounds(W, this.K, this.ways); }
  day(day, { box = null, guests = true } = {}) { const { W, K } = this; W.transit.open(day, W.seed); K.crews ??= new Crews(W, K); this.ways.known.clear(); this.plan.open(day); return new Day(this, day, box, guests); }
}
export class Day {
  constructor(life, day, box, guests = true) { this.life = life; this.withGuests = guests; this.W = life.W; this.day = day; this.box = box; this.guests = guests ? new Guests(life, day) : null; this.S = new Sim(life, { focus: box, guests: this.guests?.n ?? 0 }); this.S.guests = this.guests; if (this.guests) this.S.money.payer = p => p < life.W.nPeople ? p : this.guests.lead(p); this.homes = new Set(); this.out = new Set(); this.counts = { homes: 0, staff: 0, guests: 0, friends: 0, commuters: 0, halls: 0, visitors: 0, rounds: 0, drivers: 0 }; this.who = new Map(); for (const step of this.load()) this.last = step; }
  inside(l) { const b = this.box; if (!b) return true; const [x, z] = this.W.xz(l); return x >= b[0] && x < b[2] && z >= b[1] && z < b[3]; }
  #home(h, reason) { if (this.homes.has(h)) return; this.homes.add(h); this.counts[reason]++; const r = this.life.plan.household(h); this.S.load(r); for (const p of r.who) { this.who.set(p, reason); if (!this.life.care.grown(p)) continue; const m = this.life.ties.date(p, this.day); if (m) this.later.push(m.other); this.#crew(p); }
    // Whoever minds the children comes too, and the family where one of these minds them; to the homes of the box everybody who works there.
    const W = this.W, near = this.life.care.sitters(W.blockOf(homeLoc(h)), this.day), s = near.of.get(h); if (s) this.later.push(s.who); for (const p of r.who) { const q = near.by.get(p); if (q) this.later.push(W.first[q.h]); } for (const v of this.life.K.comes(h, this.day)) if (v.kind === 2 || this.box && this.inside(homeLoc(h))) this.later.push(v.who); }
  #other(p, reason) { if (this.out.has(p)) return; this.out.add(p); const W = this.W, r = W.isCommuter(p) ? this.life.plan.commuter(p) : this.life.plan.hall(p); this.counts[W.isCommuter(p) ? 'commuters' : 'halls']++; this.S.load(r); this.who.set(p, reason); const m = this.life.ties.date(p, this.day); if (m) this.later.push(m.other); this.#crew(p); }
  // Two people on one truck come both or not at all.
  #crew(p) { if (!this.life.rounds.on(p)) return; const r = this.life.rounds.of(p, this.day); if (r?.mate !== undefined) this.later.push(r.mate); if (r?.lead !== undefined) this.later.push(r.lead); }
  #person(p, reason) { const h = this.W.homeOf[p]; if (h >= 0) this.#home(h, reason); else this.#other(p, reason); }
  // Visitors with a bed in the box or something to look at there.
  #visitors() { const g = this.guests, W = this.W; if (!g) return; for (let q = 0; q < g.list.length; q++) { const drives = g.list[q].kind === 'driver'; if (drives && this.box && roll(W.seed, 'driver in this run', g.list[q].key) > DRIVERS.share) continue; const r = g.plan(q); if (!drives && this.box && !(r.home >= AT.ROOM && this.inside(r.home)) && !r.steps[0].some(s => s.loc < AT.HOME && this.inside(s.loc))) continue; this.S.load(r); for (const p of r.who) this.who.set(p, drives ? 'drivers' : 'visitors'); this.counts[drives ? 'drivers' : 'visitors'] += r.who.length; } }
  // Everybody with something to do in the box. Work comes from the duties of all, outings from a quick look at what each household has in mind.
  *load() {
    const { W, K, plan, ties } = this.life, day = this.day; this.later = []; if (!this.box) { for (let h = 0; h < W.nHomes; h++) { this.#home(h, 'homes'); if (h % 2000 === 0) yield h / W.nHomes; } for (let p = W.inHomes; p < W.nPeople; p++) this.#other(p, 'homes'); this.#visitors(); return; }
    for (let h = 0; h < W.nHomes; h++) if (this.inside(homeLoc(h))) this.#home(h, 'homes'); yield 'homes'; for (let p = W.inHomes; p < W.nResidents; p++) if (this.inside(AT.HALL + p - W.inHomes)) this.#other(p, 'homes');
    const known = new Set(); for (let i = 0; i < W.nPlaces; i++) if (this.inside(i)) known.add(i); this.placesIn = known; const near = this.near = this.#blocks(known); yield 'places';
    for (let p = 0; p < W.nPeople; p++) { const j = W.job[p]; if (j === -1 || p >= W.inHomes && p < W.nResidents) continue; const h = W.homeOf[p]; if (h >= 0 && this.homes.has(h)) continue; let here = false; for (const d of [K.duty(p, day), j >= 0 && known.has(j) ? K.duty(p, day - 1) : null]) { if (!d) continue; if (d.how === 'round' && d.own !== undefined ? roll(W.seed, 'driver in this run', p) < DRIVERS.share : d.how === 'visit' ? d.stops.some(s => this.inside(s.loc)) : d.how !== 'home' && d.how !== 'out' && d.how !== 'crew' && (d.how === 'post' || d.how === 'desk' ? known.has(d.loc) : this.inside(d.loc))) here = true; } if (here) this.#person(p, 'staff'); if (p % 20000 === 0) yield 'staff'; }
    yield 'staff'; if (this.withGuests) for (let h = 0; h < W.nHomes; h++) { if (!this.homes.has(h) && plan.tempted(h, near, known)) this.#home(h, 'guests'); if (h % 5000 === 0) yield 'guests'; }
    for (const p of this.life.rounds.through(day, l => this.inside(l))) this.#person(p, 'rounds'); yield 'rounds'; for (let k = 0; k < this.later.length; k++) this.#person(this.later[k], 'friends'); yield 'friends'; this.#visitors(); yield 'visitors';
  }
  // For every need: the blocks that know a place of it in the box.
  #blocks(known) { const W = this.W, N = W.nNeeds, bits = new Uint8Array(W.blocks * N); for (let k = 0; k < W.blocks * N; k++) for (let i = W.known.kfirst[k]; i < W.known.kfirst[k + 1]; i++) if (known.has(W.known.kplace[i])) { bits[k] = 1; break; } return bits; }
  run(until) { this.S.run(until); return this; }
}
