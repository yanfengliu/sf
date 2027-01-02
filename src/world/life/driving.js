// How everybody drives who is at the wheel near the camera: they keep to their lane, follow one another, stop at lines, at lights and for people on foot, let others pass and change lanes before a turn.
// The trips come from the simulated day (tools/bake/life/drives.mjs). Runs in the helper of the page (near.worker.js) and in Node for the tests (tools/life/driving.mjs); no three.js.
//   const D = new Driving({ reach, most, folk });   D.addRoads(items);   D.setLights(L, off);   D.addTrips(part, items);   D.drop(part)        folk: the Stream with everybody on foot
//   D.jump(T, x, z)                    everybody to where they are at T (seconds after 04:00), after half a minute of driving that nobody sees; slots begin anew
//   D.step(T, x, z, look)              → { come: [[slot, vehicle, paint, key, t]], go: [[slot, t]], n, states: STATE numbers each }        look: { x, z, wide }: where the camera looks and the cosine of half its angle
//              signs: [slot, key, label] of a vehicle on rails that goes on with another trip (lines.js)
//   states: slot, t (after `zero`), front axle x, z, rear axle x, z, heights of both (NaN: the ground), metres driven, steering (radians, right positive), 1 brake lights + 2 blinks left + 4 blinks right,
//           (8: the doors on the left are open, not those on the right, 16: at a platform as high as the floor, 32 or 64: keep the first or second section shut), third axle of a jointed bus x, z (NaN: none), how far the doors are open (0 to 1), height of the third axle
//   D.tracks                           streetcars, light rail and cable cars on their rails (rails.js); D.railsAt: the time of this look
//   D.lines                            the buses among them, by the timetable (lines.js); their vehicle in `come` is -1 - number in D.models
//   D.invite(list)                     vehicles that a film puts on the road (app/film/cast.js). They keep to their own timetable and the page draws them, but everybody here drives as if they were one of them
//   D.keepFree(list)                   the way of a film's lens, under which nobody drives while it lasts
//   D.show(list)                       those of them that the page draws as it draws the city's own: bicycles and who rides them, trucks that stand at a door
//   const Y = new Driving({ reach, most, folk, wheels: true });   Y.other = D; D.other = Y;        those on bicycles, on the same streets (roads.js, Paths; trips: the item `bikes` of a part). D.jump and D.step take them along, then Y.out is what Y.step would have returned.
//                                      Both see each other: cars pass with room to spare or stay behind (beside), whoever turns lets those go first who ride straight on (hooks), and at junctions the same rules hold for all (empty, yields)
import { bridge, extendPart, turnoff } from './bridge.js';
import { roll } from '../../life/rand.js'; import { act } from '../../life/acts.js'; import { Paths, Roads, SIGN, TURN, legs } from './roads.js'; import { SPECS } from '../assets/cars/specs.js'; import { TRUCKS } from '../assets/vehicles/work.facts.js'; import { CYCLES } from '../assets/vehicles/cycle.facts.js'; import { Lines, busKey } from './lines.js'; import { Rails } from './rails.js'; import { open as opened } from './trips.js';
export const STATE = 15, TICK = 0.1, AHEAD = 1; const hyp = Math.hypot, clamp = (v, a, b) => v < a ? a : v > b ? b : v, R7 = (what, a, b = 0) => roll(7, what, a, b);
// How far from the camera people on bicycles ride and how many at most: the same for the page and for the tests. From above a street is seen over half a kilometre, and a bicycle with its rider is still four pixels high there.
export const BIKES = { reach: 480, most: 160 };
const RUN = 26 /* seconds of driving before a jump shows */, FILM = 560 /* metres: nobody from farther away comes near the lens of a film in that time and the seconds it lasts */, PART = 1200, STOP = 2.1 /* how hard one brakes, m/s² */, LOOK = 75, NEAR = 170 /* nearer than this nobody comes or goes while one looks */, HARD = -6, LEAN = 3 /* seconds a change of lanes takes at full speed, never less than nine metres */;
export const SIZE = Object.fromEntries(SPECS.map(o => [o.name, { L: o.L, W: o.W, wb: o.wb, fo: (o.L - o.wb) / 2, go: 1.7 }])); for (const n of ['cargovan', 'flatbed']) SIZE[n] = { ...SIZE.van, go: 1.2 };
// Trucks and taxis with a model of their own (assets/vehicles/work.js): the page draws them the way it draws the buses (fleet.js), and in `come` they are numbered like those.
export const MADE = new Set(['boxtruck', 'stepvan', 'garbage', 'taxi']); for (const n of MADE) { const F = TRUCKS[n], s = F.sections[0]; SIZE[n] = { L: F.length, W: F.width, wb: s.guides[1] - s.guides[0], fo: s.guides[0] - s.ends[0], go: F.kind === 'small' ? 1.7 : 1.2 }; }
for (const n of ['bicycle', 'ebike']) { const F = CYCLES[n], s = F.sections[0]; MADE.add(n); SIZE[n] = { L: F.length, W: F.width, wb: s.guides[1] - s.guides[0], fo: s.guides[0] - s.ends[0], go: n === 'ebike' ? 1.3 : 0.95 }; } // drawn by cycles.js
const AIR = 0.92 /* metres between car and bicycle, as the law of California asks */, TIGHT = 0.36 /* and with less than this nobody passes */;
const STANDS = { stepvan: [55, 115], garbage: [28, 55], boxtruck: [70, 140] }, BESIDE = 0.35 /* metres towards the curb */; // seconds in the second row before a customer's door: my guess
const O = {}, Q = {}, Q1 = {}, SHOW = {}, QF = [], QP = [], QD = [], SIDE1 = { d: 0, l: 0 }, CELL = 12, cell = (a, b) => (Math.imul(a, 73856093) ^ Math.imul(b, 19349663)) & 4095; // squares of 12 m, by a number out of 4096
// A piece remembers the last vehicle across its end. Release it when
// trimming the driver's history if the rear has also passed the 2.5 m
// entry margin. A long bus can still be over the previous piece.
function clearTails(c, b) {
  for (; b; b = b.up) {
    const p = b.p;
    if (p.tail === c && c.run - p.tailRun - c.L > 2.5) p.tail = null;
  }
}

export class Driving {
  constructor({ reach = 1100, most = 900, folk = null, wheels = false } = {}) { Object.assign(this, { reach, most, folk, wheels, shown: [], lens: [] /* where the lens of a film is (keepFree) */, barred: new Set() /* whose trips it leaves out */, lost: [] /* slots of a film that the page does not know to be empty yet */, other: null, low: Math.min(300, reach / 2), out: null, R: null, radius: reach, parts: new Map(), railsAt: 0, off: 0, T: 0, t: 0, x: 0, z: 0, look: null, zero: 0, live: false, stats: { came: 0, went: 0, arrived: 0, crossed: 0, red: 0, hard: 0, freed: 0, lost: 0 } }); this.models = []; this.cast = []; this.lines = new Lines(this); this.tracks = new Rails(this); this.clear(); }
  clear() { for (const c of this.shown) { c.slot = -1; c.x = NaN; c.run = 0; } if (this.R) for (const p of this.R.list) { p.q.length = 0; p.tail = null; p.side = null; } this.cars = []; this.free = []; this.top = 0; this.leaving = []; this.trips = []; this.busy = new Map(); this.turns = new Map(); this.strips = new Map(); this.head = new Int32Array(4096).fill(-1); this.next = new Int32Array(8192); this.marks = []; this.marked = 0; this.seen1 = []; this.beat = 0; for (const P of this.parts.values()) { P.at = 0; P.start = 0; } this.lines.clear(); this.tracks.clear(); this.onTrack = []; this.tardy = []; this.in1 = new Map(); this.in1at = -9; for (const c of this.cast) { c.piece = c.prev = null; c.locks.length = 0; } }
  addRoads(items) {
    this.bridge = this.wheels ? null : bridge(items);
    this.crossing = !!this.bridge;
    const R = this.R = this.wheels ? new Paths(items) : this.bridge?.R ?? new Roads(items), n = this.streets = new Uint8Array(R.n), plain = this.plain = new Uint8Array(R.n).fill(1); this.in = new Uint8Array(R.m); this.cx = NaN; this.cz = NaN; for (let e = 0; e < R.m; e++) { if (n[R.a[e]] < 255) n[R.a[e]]++; if (n[R.b[e]] < 255) n[R.b[e]]++; }
    // plain: a place where nobody has to stop: a bend, the end of a street, or freeways that part and meet
    for (let v = 0; v < R.n; v++) for (let i = R.into[v]; i < R.into[v + 1]; i++) { const l = R.come[i]; if (R.sign(l) || n[v] > 2 && (R.kind[l >> 1] > 1 || !R.deck(l))) plain[v] = 0; } if (this.lit) R.setLights(this.lit);
  }
  setLights(L, off = 0) { this.lit = L; this.off = off; this.R?.setLights(L); }
  addTrips(part, items) {
    const [h] = items; if (h.stamp !== undefined && h.stamp !== this.R.stamp) throw new Error('these trips were made with another table of streets'); const routes = this.bridge?.coded ?? this.R, d = opened(h, routes), n = d.dt.length, first = new Uint32Array(n + 1); for (let i = 0; i < n; i++) first[i + 1] = first[i] + d.dn[i] + 1; const links = new Uint16Array(first[n]); let c = 0; for (let i = 0; i < n; i++) { routes.read(d.de[i], d.dc, c, c + d.dn[i], links, first[i]); c += d.dn[i]; }
    const seat = new Uint32Array(n + 1); if (d.dk) for (let i = 0; i < n; i++) seat[i + 1] = seat[i] + d.dk[i]; const P = { part, n, first, links, d, seat, at: 0, models: h.models, sizes: h.models.map(m => SIZE[m] ?? SIZE.sedan) }; if (this.bridge) extendPart(P, this.bridge);
    this.parts.set(part, P); if (this.live) this.wake(P, this.t);
  }
  drop(part) {
    this.parts.delete(part);
    // A single stale neighbour also pins its entire page of trips.
    this.seen1.length = QF.length = QP.length = 0;
    for (const [node, turn] of this.turns) if (this.t - turn.t >= 0.6) this.turns.delete(node);
    if (this.t - this.in1at > 0.45 || this.t < this.in1at) this.in1.clear();
  }
  // Trips of a part that have begun by t, and where each one is by the times of the simulation: on link k until second u.
  wake(P, t) {
    const { d, early, gate } = P, t0 = P.part * PART;
    if (this.crossing && early) while (P.start < early.length) {
      const i = early[P.start], a = t0 + d.dt[i] / 10;
      if (a - this.bridge.early > t) break;
      P.start++;
      if (a + d.dd[i] + (gate[i] & 2 ? this.bridge.late : 0) <= t) continue;
      const start = a - this.bridge.early;
      if (this.afoot(P, i, t)) this.tardy.push({ P, i, a: start, free: 0 });
      else this.start(P, i, start, t);
    }
    while (P.at < P.n && t0 + d.dt[P.at] / 10 <= t) {
      const i = P.at++, a = t0 + d.dt[i] / 10;
      const span = this.crossing ? gate?.[i] : 0;
      if (span & 1 || a + d.dd[i] + (span & 2 ? this.bridge.late : 0) <= t) continue;
      if (this.afoot(P, i, t)) this.tardy.push({ P, i, a, free: 0 });
      else this.start(P, i, a, t);
    }
  }
  start(P, i, a, t) {
    const { d } = P, { R, bridge } = this, f = P.first[i], n = P.first[i + 1] - f;
    const gate = P.gate?.[i], lo = gate & 1 ? bridge.before.length : 0, hi = gate & 2 ? n - bridge.after.length : n;
    // Keep the city's original share of every trip. The time on the added
    // span comes from its own speed limit, outside the printed schedule.
    let all = 0;
    for (let k = f + lo; k < f + hi; k++) all += R.cost(P.links[k]);
    const k = this.crossing ? 0 : lo;
    const city = d.dd[i] / (all || 1), scale = k < lo ? 1 : city;
    const end = a + (k < lo ? bridge.early : 0) + d.dd[i] + (this.crossing && hi < n ? bridge.late : 0);
    const e = { P, i, k, n, u: a + R.cost(P.links[f + k]) * scale, end, scale, lo, hi, city, car: null, done: false };
    this.go(e, t);
    this.trips.push(e);
  }
  // Is one of them still on the way to the car? Then it sets out when they are there, a quarter of an hour late at most.
  afoot(P, i, t) { const F = this.folk?.people; if (!F?.size) return false; const at = this.quiet ? this.T : t, up = id => (F.get(id)?.party?.until ?? 0) > at + 0.5; if (up(P.d.dw[i])) return true; for (let k = P.seat[i]; k < P.seat[i + 1]; k++) if (up(P.d.dr[k])) return true; return false; }
  await(t) { const l = this.tardy; for (let j = 0; j < l.length; j++) { const w = l[j]; if (this.afoot(w.P, w.i, t) && t < w.a + 900) { w.free = 0; continue; } w.free ||= t; if (t - w.free < 2 && t < w.a + 900) continue; l[j--] = l[l.length - 1]; l.pop(); this.start(w.P, w.i, t, t); } }
  // The car somebody sits in here who has not arrived yet.
  carOf(id) { if (this.t - this.in1at > 0.45 || this.t < this.in1at) { this.in1at = this.t; this.in1.clear(); for (const c of this.cars) if (!c.bus && !c.own) for (const q of this.aboard(c)) this.in1.set(q, c); } const c = this.in1.get(id); return c && !c.gone && !c.own ? c : !this.wheels && this.other?.R ? this.other.carOf(id) : null; }
  go(e, t) {
    if (e.way) return this.lines.go(e, t);
    const { P, i } = e, f = P.first[i];
    while (e.u < t && e.k < e.n - 1) {
      e.k++;
      if (e.k === e.lo) e.scale = e.city;
      if (e.k === e.hi) e.scale = 1;
      e.u += this.R.cost(P.links[f + e.k]) * e.scale;
    }
  }

  // ---- which streets are near
  region(x, z) {
    // The camera can fly here without a clock reset. Start the advance
    // queue at the first driver who has not already set out. Keep it
    // running until the next reset so no one departs twice.
    if (!this.crossing && this.bridge?.near(x, z, this.reach)) {
      this.crossing = true;
      for (const P of this.parts.values()) while (P.early?.[P.start] < P.at) P.start++;
      for (const e of this.trips) if (e.hi < e.n) e.end += this.bridge.late;
    }
    if (hyp(x - this.cx, z - this.cz) < 40 && Math.abs(this.was - this.radius) < 25) return; this.cx = x; this.cz = z; this.was = this.radius; const { R } = this, r2 = (this.radius + 20) ** 2, w2 = this.wheels ? r2 : (this.reach + 20) ** 2, p = R.p; for (let e = 0; e < R.m; e++) { let on = 0; for (let i = R.f[e]; i < R.f[e + 1]; i++) { const dx = p[i * 2] - x, dz = p[i * 2 + 1] - z, d2 = dx * dx + dz * dz; if (d2 < r2) { on = 2; break; } if (d2 < w2) on = 1; } this.in[e] = on; } }
  // How far from the camera somebody is still there. Where streets are full the radius of those who drive themselves shrinks (tick). Buses, streetcars and cable cars are few, and from above one sees them from afar: they keep the whole reach, or a full downtown would push them out of the picture.
  far(bus) { return bus ? this.reach : this.radius; }
  // Could somebody see it from the camera, near enough to notice that it was not there before?
  seen(x, z) { const dx = x - this.x, dz = z - this.z, d = hyp(dx, dz); if (d > NEAR) return false; if (d < 12) return true; const L = this.look; return !L || (dx * L.x + dz * L.z) / d > L.wide; }

  // ---- the clock
  jump(T, x = this.x, z = this.z) {
    const W = !this.wheels && this.other?.R ? [this, this.other] : [this], end = Math.max(-Infinity, ...this.lens.map(q => q.lens.at(-1)[2])) - this.off, warm = () => { for (const w of W) { if (this.lens.length) w.radius = Math.min(w.reach, FILM); w.set(T, x, z); } if (!this.R) return; while (this.t < T - 1e-6) for (const w of W) w.tick(0.2); for (const w of W) w.quiet = false; };
    for (const w of W) w.barred.clear(); warm(); if (!this.R) return;
    for (let k = 0, n = 1; n && k < 6 && end > T; k++) { n = 0; while (this.t < end) for (const w of W) n += w.spy(); for (const w of W) w.out = null; warm(); } // a film: everybody drives on to its end while nobody looks; who comes under its lens is left out, and so on until nobody does
  }
  // list: [{ lens: [[x, z, second by the clock of the page], …], r }]: while a film lasts nobody drives within r metres of the place where its lens is at that moment. To be told before the jump to its beginning; []: no film any more.
  keepFree(list) { this.lens = list; if (!list.length) this.barred.clear(); }
  // One step that nobody sees. How many came under the lens?
  spy() {
    this.out = { come: [], go: [], buses: [], signs: [], n: 0, states: this.buffer ??= new Float32Array(STATE * 4096) }; this.tick(TICK); let n = 0; const t = this.t + this.off;
    for (const { lens: L, r } of this.lens) { let i = L.length - 2; while (i > 0 && L[i][2] > t) i--; const a = L[i], b = L[i + 1] ?? a; if (t < a[2] - 0.2 || t > b[2] + 0.2) continue; const u = clamp((t - a[2]) / (b[2] - a[2] || 1), 0, 1), x = a[0] + (b[0] - a[0]) * u, z = a[1] + (b[1] - a[1]) * u; for (const c of this.cars) { if (!(Math.abs(c.x - x) < r + 12 && Math.abs(c.z - z) < r + 12)) continue; const dx = c.rx - c.x, dz = c.rz - c.z, k = clamp(((x - c.x) * dx + (z - c.z) * dz) / (dx * dx + dz * dz || 1), 0, 1); if (hyp(c.x + dx * k - x, c.z + dz * k - z) < r && !this.barred.has(c.key)) { this.barred.add(c.key); n++; } } }
    return n;
  }
  set(T, x, z) {
    // Far from the bridge, keep the original order of departures and
    // admissions to live traffic. This also avoids waking distant cars.
    this.crossing = !!this.bridge?.near(x, z, this.reach);
    this.clear(); this.T = T; this.x = x; this.z = z; this.live = true; if (!this.R) return; this.region(x, z); const t = this.t = T - RUN; this.quiet = true; this.cue(t); for (const P of this.parts.values()) this.wake(P, t); this.lines.wake(t); for (const e of this.trips) this.enter(e, t);
  }
  step(T, x, z, look = null) {
    const out = this.begin(T, x, z, look), o = !this.wheels && this.other?.R && this.other.live ? this.other : null; o?.begin(T, x, z, look); if (this.live && this.R) while (this.t < T + AHEAD - 1e-6) { this.tick(TICK); if (o && o.t < this.t - 1e-6) o.tick(TICK); } return out;
  }
  begin(T, x, z, look) {
    const out = this.out = { come: [], go: [], buses: [], signs: [], n: 0, states: this.buffer ??= new Float32Array(STATE * 4096) }; this.T = T; this.x = x; this.z = z; this.look = look; if (this.lost.length) out.go.push(...this.lost.splice(0)); if (!this.live || !this.R) return out; while (this.leaving.length && this.leaving[0][1] < T - 2) this.free.push(this.leaving.shift()[0]);
    this.region(x, z); return out;
  }
  tick(dt) {
    const t = this.t += dt, B = this.beat++, { trips, cars } = this; for (const P of this.parts.values()) this.wake(P, t); if (B % 10 === 0 && this.tardy.length) this.await(t); this.lines.wake(t); this.tracks.wake(t); if (B % 5 === 0) this.tracks.enter(t); if (this.wheels) { this.onTrack = this.other.onTrack; this.railsAt = this.other.railsAt; } else { this.onTrack.length = 0; this.tracks.points(t, this.railsAt, this.onTrack); this.cue(t); } // new trips; and a fifth of the others: is one now on a street near by?
    if (this.quiet || B % 2 === 0) for (let i = (B >> 1) % 5; i < trips.length; i += 5) { const e = trips[i]; if (!e.car) this.go(e, t); if (e.done || t > e.end && !e.car) { trips[i] = trips[trips.length - 1]; trips.pop(); i -= 5; continue; } if (!e.car) this.enter(e, t); }
    this.head.fill(-1); this.marked = 0; for (const c of cars) this.mark(c); for (const c of this.cast) if (c.piece) this.mark(c);
    if (this.marks.length > this.marked) this.marks.length = this.marked;
    for (const c of cars) this.think(c, t, dt); for (let i = 0; i < cars.length; i++) { const c = cars[i]; this.move(c, t, dt); if (c.gone) { cars[i] = cars[cars.length - 1]; cars.pop(); i--; } }
    if (!this.quiet) for (const c of this.shown) this.plays(c, t, dt);
    if (cars.length > this.most) this.radius = Math.max(this.low, this.radius - 6 * dt); else if (cars.length < this.most * 0.85 && this.radius < this.reach) this.radius = Math.min(this.reach, this.radius + 6 * dt);
  }

  // ---- vehicles of a film
  // list: [{ L, W: metres, rail: on the tracks of the cable cars, from, step, rows: x, z of the middle, the way it faces, metres a second, every `step` seconds from `from` on (clock of the page) }]. Before and after that nobody here knows of it.
  // Nobody steers them here, and they stop for nobody. Whoever comes behind keeps their distance, whoever is close ahead does not dawdle, and who would still be in the way a quarter of a minute later is taken out while nobody sees it (shoo).
  invite(list) { for (const c of this.cast) this.lift(c); this.cast = list.map((film, i) => ({ film, key: 3e7 + i, e: null, piece: null, prev: null, plan: [], locks: [], s: 0, v: 0, a: 0, L: film.L, W: film.W, wb: film.L * 0.6, fo: film.L * 0.2, run: 0, x: NaN, z: NaN, rx: NaN, rz: NaN, y: NaN, yr: NaN, since: -1, held: 0, nud: 0, out: 0, lean: 1, gone: false, bus: null, rest: null, way: null })); if (this.live && this.R) this.cue(this.t); }
  cue(t) {
    for (const c of this.cast) {
      const { rows, from, step, rail } = c.film, u = (t + this.off - from) / step, i = Math.floor(u); if (!(i >= 0) || i * 5 + 9 >= rows.length) { this.lift(c); c.x = NaN; continue; } if (this.beat % 5 === 0) this.shoo(c, i, t);
      const f = u - i, at = k => rows[i * 5 + k] + (rows[i * 5 + 5 + k] - rows[i * 5 + k]) * f, l = hyp(at(2), at(3)) || 1, x = at(0), z = at(1), dx = at(2) / l, dz = at(3) / l, v = at(4), half = c.L / 2, ahead = half - c.fo, gone = hyp(x + dx * ahead - c.x, z + dz * ahead - c.z); c.v = v; c.x = x + dx * ahead; c.z = z + dz * ahead; c.rx = c.x - dx * c.wb; c.rz = c.z - dz * c.wb;
      if (rail) { const n = Math.ceil(c.L / 9), b = v * (t - this.railsAt); for (let k = 0; k < n; k++) { const d = half - c.L * (k + 0.5) / n - b; this.onTrack.push(x + dx * d, z + dz * d, dx, dz, v); } continue; }
      const X = x + dx * half, Z = z + dz * half; if (c.piece) c.run += gone;
      const way = c.way ??= this.wayOf(c); let p = way[i]; if (!p) { this.lift(c); continue; } let s = this.R.find(p, X, Z); if (s > p.len - 0.01 && way[i + 1] && way[i + 1] !== p) { p = way[i + 1]; s = this.R.find(p, X, Z); } c.s = s;
      if (p === c.piece) { const q = p.q; for (let k = q.indexOf(c); k > 0 && q[k - 1].s < s; k--) { q[k] = q[k - 1]; q[k - 1] = c; } } else if (c.piece && gone < 9) { this.over(c, p); if (p.curve && !this.plain[p.node]) this.lock(c, p).passed = c.run - s; } else { this.lift(c); c.piece = p; let k = 0; while (k < p.q.length && p.q[k].s > s) k++; p.q.splice(k, 0, c); } if (c.locks.length) this.unlock(c);
    }
  }
  // list: [{ made: a model with one of its own (MADE), paint, who: number of the rider's body, blink: 6 with both blinkers on, from, step, rows }], rows as for invite, through which the traffic knows of them.
  show(list) { for (const c of this.shown) { if (c.slot >= 0) { this.lost.push([c.slot, this.t]); this.leaving.push([c.slot, this.t]); } c.slot = -1; c.gone = true; } this.shown = list.map((film, i) => ({ film, made: film.made, paint: film.paint ?? 0, vehicle: -1, key: 4e7 + i, ...SIZE[film.made], slot: -1, x: NaN, z: NaN, rx: NaN, rz: NaN, y: NaN, yr: NaN, tx: NaN, tz: NaN, ux: 0, uz: 1, run: 0, steer: 0, v: 0, a: 0, blink: film.blink ?? 0, bus: null, wheel: this.wheels, gone: true })); }
  plays(c, t, dt) {
    const { rows, from, step } = c.film, u = (t + this.off - from) / step, i = Math.floor(u); if (!(i >= 0) || i * 5 + 9 >= rows.length) { if (c.slot >= 0) { this.out.go.push([c.slot, t]); this.leaving.push([c.slot, t]); } c.slot = -1; c.gone = true; c.x = NaN; return; }
    const f = u - i, at = k => rows[i * 5 + k] + (rows[i * 5 + 5 + k] - rows[i * 5 + k]) * f, l = hyp(at(2), at(3)) || 1, ux = at(2) / l, uz = at(3) / l, v = at(4), ahead = c.L / 2 - c.fo, x = at(0) + ux * ahead, z = at(1) + uz * ahead, d = c.x === c.x ? hyp(x - c.x, z - c.z) : 0;
    if (d > 0.01) c.steer += (clamp(Math.atan(c.wb * Math.asin(clamp(c.ux * uz - c.uz * ux, -1, 1)) / d), -0.62, 0.62) - c.steer) * 0.45; c.run += d; c.a = c.gone ? 0 : (v - c.v) / dt; c.v = v; c.ux = ux; c.uz = uz; c.x = x; c.z = z; c.rx = x - ux * c.wb; c.rz = z - uz * c.wb; c.gone = false;
    if (c.slot < 0) { c.slot = this.free.pop() ?? this.top++; this.out.come.push([c.slot, -1, c.paint, c.key, t]); this.out.buses.push({ model: c.made, paint: c.paint, truck: true, title: (TRUCKS[c.made] ?? CYCLES[c.made]).label }); } this.tell(c, t);
  }
  shoo(c, i, t) {
    const { rows, from, step, rail } = c.film, { head, next, marks, cars } = this, end = Math.min(rows.length / 5, i + 15 / step), now = t + this.off - from, x0 = rows[i * 5], z0 = rows[i * 5 + 1], u0 = rows[i * 5 + 2], v0 = rows[i * 5 + 3]; for (let k = i; k < end; k += 2) {
      const x = rows[k * 5], z = rows[k * 5 + 1], dx = rows[k * 5 + 2], dz = rows[k * 5 + 3], w = k * step - now, a = Math.floor(x / CELL), b = Math.floor(z / CELL); for (let g = -1; g <= 1; g++) for (let h = -1; h <= 1; h++) for (let q = head[cell(a + g, b + h)]; q >= 0; q = next[q]) {
        const o = marks[q]; if (o.film || o.rail || o.gone || !o.e) continue; const hx = (o.x - o.rx) / o.wb, hz = (o.z - o.rz) / o.wb, d = o.fo - o.L / 2 + (rail ? 0 : o.v * w), ex = o.x + hx * d - x, ez = o.z + hz * d - z, same = hx * dx + hz * dz, far = ex * dx + ez * dz, most = (o.L + c.L) / 2 + 1; if (same < 0.5 || far > most || far + (rail ? o.v * w * same : 0) < -most /* on rails: also whoever drives on well now, they may have to stop before they are past */ || Math.abs(ez * dx - ex * dz) > (o.W + c.W) / 2 || (o.x - x0) * u0 + (o.z - z0) * v0 < 0 && k - i < 4 || !this.quiet && this.seen(o.x, o.z)) continue;
        o.e.done = true; this.leave(o, t); const j = cars.indexOf(o); if (j >= 0) { cars[j] = cars[cars.length - 1]; cars.pop(); } } } }
  lift(c) { const p = c.piece; if (!p) return; const i = p.q.indexOf(c); if (i >= 0) p.q.splice(i, 1); if (p.tail === c) p.tail = null; for (let b = c.prev; b; b = b.up) if (b.p.tail === c) b.p.tail = null; this.unlock(c, true); c.piece = c.prev = null; }
  // Which piece of road is under its front at every row: the lane that leads the same way and lies nearest, and between two lanes the curve across the junction. null: it drives where nobody else does.
  wayOf(c) {
    const { R } = this, { rows } = c.film, n = rows.length / 5, half = c.L / 2, L = new Set(), W = []; let x0 = 1e9, x1 = -1e9, z0 = 1e9, z1 = -1e9; for (let i = 0; i < n; i++) { const x = rows[i * 5], z = rows[i * 5 + 1]; x0 = Math.min(x0, x - 9); x1 = Math.max(x1, x + 9); z0 = Math.min(z0, z - 9); z1 = Math.max(z1, z + 9); }
    for (let e = 0; e < R.m; e++) { let a0 = 1e9, a1 = -1e9, b0 = 1e9, b1 = -1e9; for (let k = R.f[e]; k < R.f[e + 1]; k++) { const x = R.p[k * 2], z = R.p[k * 2 + 1]; if (x < a0) a0 = x; if (x > a1) a1 = x; if (z < b0) b0 = z; if (z > b1) b1 = z; } if (a1 > x0 && a0 < x1 && b1 > z0 && b0 < z1) for (const l of [e * 2, e * 2 + 1]) for (let k = 0; k < R.lanes(l); k++) L.add(R.lane(l, k)); }
    for (let i = 0; i < n; i++) { const dx = rows[i * 5 + 2], dz = rows[i * 5 + 3], X = rows[i * 5] + dx * half, Z = rows[i * 5 + 1] + dz * half; let best = null, low = 2.6; for (const p of L) { const s = R.find(p, X, Z); R.at(p, s, O); const l = hyp(O.dx, O.dz) || 1; if ((O.dx * dx + O.dz * dz) / l < 0.5) continue; const d = hyp(O.x - X, O.z - Z) + (s < 0.01 || s > p.len - 0.01 ? 0.6 : 0); if (d < low) { low = d; best = p; } } W.push(best); }
    for (let i = 1; i < n; i++) if (!W[i] && W[i - 1]) { let j = i; while (j < n && !W[j]) j++; const a = W[i - 1], b = W[j]; if (b && !a.curve && R.to(a.link) === R.from(b.link) && R.exits(a.link).includes(b.link)) { const q = R.curve(a.link, a.lane, b.link, b.lane); for (; i < j; i++) W[i] = q; } else i = j; } return W;
  }

  // ---- coming and going
  // Which side one has to be on before the next turn within 180 m: 0 left, 1 no matter, 2 right.
  side(L, k, n) { if (this.bridge && turnoff(L, k)) return 2; const { R } = this; let d = 0; for (let j = k; j < n - 1 && d < 180; j++) { const w = R.turn(L[j], L[j + 1]); if (w !== TURN.ahead) return w === TURN.right ? 2 : 0; d += R.len[L[j + 1] >> 1]; } return 1; }
  enter(e, t) {
    const { P, i, k } = e, { R } = this, bus = e.way ? this.lines.model(e.line) : null, f = bus ? 0 : P.first[i], l = bus ? e.way.links[k] : P.links[f + k]; if (this.in[l >> 1] < (bus ? 1 : 2) || this.cars.length >= this.most * (bus ? 1.3 : 1.15)) return; const size = bus ? this.lines.sizes.get(bus) : P.sizes[P.d.dv[i]], key = bus ? busKey(e.r) : (this.wheels ? 2e7 : 0) + P.part * 65536 + i, links = this.barred.has(key) ? null : bus ? e.way.links : P.links.subarray(f, P.first[i + 1]); if (!links) return; const n = R.lanes(l), side = this.side(links, k, e.n), st = bus ? e.way.stops[e.j] : null, lane = n < 2 ? 0 : st?.k === k ? Math.min(n - 1, st.lane) : side === 2 ? n - 1 : side === 0 ? 0 : bus ? n - 1 : Math.min(n - 1, Math.floor(R7('lane', key, l) * n)), p = R.lane(l, lane); if (p.len < 6 || R.narrow(l) && !this.alone(l)) return;
    // A deferred admission in the very short portal junction would put
    // a slow car in front of drivers already moving at freeway speed.
    if (!this.quiet && !bus && P.gate?.[i] && this.bridge.portal.has(l)) return;
    const s = bus ? st?.k === k && e.d >= st.at - 1 ? this.lines.spot(e.way, st, p, size.L) : clamp(R.find(p, ...R.point(l, e.d - e.way.cum[k])), 0.5, p.len - 1) : clamp(clamp(1 - (e.u - t) / Math.max(0.1, R.cost(l) * e.scale), 0, 1) * p.len, 0.5, p.len - 1); R.at(p, s, O); if (!this.quiet && this.seen(O.x, O.z) || hyp(O.x - this.x, O.z - this.z) > this.far(bus) + 60 /* a long street, a bridge: it begins near by, but the car is still far away */) return; const q = p.q; let j = 0; while (j < q.length && q[j].s > s) j++; const a = q[j - 1], b = q[j]; let v = Math.min(O.v * 0.9, Math.sqrt(2 * 1.6 * (p.len - s)));
    if (a) { const g = a.s - a.L - s; if (g < 2.5) return; v = Math.min(v, a.v + 0.5 * Math.max(0, g - 3)); } else if (p.tail && p.len + (p.tail.run - p.tailRun) - p.tail.L - s < 2.5) return; if (b && s - size.L - b.s < 2.5 + Math.max(0, b.v - v) * 1.4 + b.v * 0.5) return; if (s < size.L + 1) for (const g of p.ins ?? []) if (g.q.length) return; /* somebody is just turning in */ if (this.taken(O, size, p)) return;
    const c = { e, key, links, k, n: e.n, piece: p, prev: null, s, v, a: 0, L: size.L, W: size.W, wb: size.wb, fo: size.fo, go: size.go * (0.85 + 0.35 * R7('goes', key)), pace: 0.87 + 0.26 * R7('pace', key), gap: 1.6 + 1.1 * R7('gap', key), T: 1.05 + 0.5 * R7('time', key), plan: [], locks: [], since: -1, held: 0, ahead: 0, off0: 0, lean: 1, over: 9, side: null, wish: side, changed: t, run: 0, slot: -1, x: NaN, z: NaN, rx: NaN, rz: NaN, y: NaN, yr: NaN, steer: 0, folkD: 1e9, asked: -9, blink: 0, stuck: 0, gone: false, own: null, vehicle: bus ? -1 - this.model(bus) : MADE.has(P.models[P.d.dv[i]]) ? -1 - this.model(P.models[P.d.dv[i]]) : P.d.dv[i], made: !bus && MADE.has(P.models[P.d.dv[i]]) ? P.models[P.d.dv[i]] : null, paint: bus ? 0 : P.d.dp[i], lead: null, eyed: null, see: 1e9, seeAt: 0, stare: 0, blind: 0, bus: bus ? this.lines.board(e, bus, t) : null, hitch: size.hitch ?? 0, tl: size.tl ?? 0, tx: NaN, tz: NaN, pulls: 0, rest: null, out: 0, nud: 0, goal: 0, calm: 99, mate: null, wheel: this.wheels, motor: 0 };
    if (c.wheel) { c.motor = c.made === 'ebike' ? 1 : 0; c.pace = 0.84 + 0.3 * R7('pace', key); c.gap = 0.5 + 0.5 * R7('gap', key); c.T = 0.6 + 0.4 * R7('time', key); c.v = Math.min(c.v, this.leg(c, p) * c.pace); }
    q.splice(j, 0, c); e.car = c; this.cars.push(c); this.stats.came++; this.extend(c); this.place(c); this.mark(c);
  }
  // Is somebody of another lane or street standing where this one would come into being?
  taken(o, size, p) { return this.full(o, size, p) || !!this.other?.R && this.other.full(o, size, p); }
  full(o, size, p) { const l = hyp(o.dx, o.dz) || 1, dx = o.dx / l, dz = o.dz / l, x = o.x - dx * size.L / 2, z = o.z - dz * size.L / 2, a = Math.floor(x / CELL), b = Math.floor(z / CELL); for (let i = -1; i <= 1; i++) for (let j = -1; j <= 1; j++) for (let k = this.head[cell(a + i, b + j)]; k >= 0; k = this.next[k]) { const c = this.marks[k]; if (c.gone || c.piece === p || (c.y === c.y) !== (o.y === o.y)) continue; const ex = (c.x + c.rx) / 2 - x, ez = (c.z + c.rz) / 2 - z; if (Math.abs(ex * dx + ez * dz) < (c.L + size.L) / 2 + 0.5 && Math.abs(ez * dx - ex * dz) < (c.W + size.W) / 2) return true; } return false; }
  mark(c) { const i = this.marked, h = cell(Math.floor(c.x / CELL), Math.floor(c.z / CELL)); if (i >= 8192) return; this.marks[i] = c; this.next[i] = this.head[h]; this.head[h] = i; this.marked++; }
  model(name) { let i = this.models.indexOf(name); if (i < 0) i = this.models.push(name) - 1; return i; }
  leave(c, t) {
    if (c.rail) return this.tracks.leave(c, t); const e = c.e; if (c.own) e.done = true; if (c.bus) this.lines.standing.delete(c.bus.r * 128 + (c.bus.way.stops[c.bus.j]?.i ?? 0)); if (!e.done && !e.way) { e.k = Math.min(c.k, e.n - 1); e.scale = e.k < e.lo || e.k >= e.hi ? 1 : e.city; e.u = t + this.R.cost(c.piece.link) * e.scale * (1 - c.s / Math.max(1, c.piece.len)); e.end = Math.max(e.end, e.u + 5); } const q = c.piece.q, i = q.indexOf(c); if (i >= 0) q.splice(i, 1); if (c.piece.tail === c) c.piece.tail = null; for (let b = c.prev; b; b = b.up) if (b.p.tail === c) b.p.tail = null;
    this.unlock(c, true); this.aside(c); c.gone = true; e.car = null; if (c.slot >= 0) { this.out?.go.push([c.slot, t]); this.leaving.push([c.slot, t]); c.slot = -1; } this.stats.went++;
  }
  // The next pieces of road, at least 75 m of them.
  extend(c) {
    const { R } = this; let l = c.piece.link, i = c.piece.lane, k = c.k, d = c.piece.len - c.s; const d0 = d; if (c.piece.curve && !c.plan.length) c.plan.push(R.lane(l, i)); for (const p of c.plan) { d += p.len; l = p.link; i = p.lane; if (p.curve) k++; }
    const look = c.piece.merge ?? LOOK;
    while (d < look && k < c.n - 1) { const m = c.links[k + 1]; if (R.to(l) !== R.from(m)) break; const j = R.onto(l, i, m), a = R.curve(l, i, m, j), b = R.lane(m, j); c.plan.push(a, b); d += a.len + b.len; l = m; i = j; k++; } c.ahead = k < c.n - 1 ? d - d0 : 1e9;
  }
  // Whoever has decided to cross a junction holds the way until the tail is out of it.
  lock(c, curve) { for (const k of c.locks) if (k.path === curve) return k; const k = { c, path: curve, node: curve.node, passed: -1 }, l = this.busy.get(curve.node); c.locks.push(k); if (l) l.push(k); else this.busy.set(curve.node, [k]); return k; }
  unlock(c, all = false, begun = false) { for (let i = c.locks.length - 1; i >= 0; i--) { const k = c.locks[i]; if (!all && !(begun ? k.passed < 0 : k.passed >= 0 && c.run - k.passed > k.path.len + c.L + 0.3)) continue; c.locks.splice(i, 1); const l = this.busy.get(k.node), j = l ? l.indexOf(k) : -1; if (j >= 0) l.splice(j, 1); if (l && !l.length) this.busy.delete(k.node); } }

  drop1(c, k) { c.locks.splice(c.locks.indexOf(k), 1); const l = this.busy.get(k.node), j = l ? l.indexOf(k) : -1; if (j >= 0) l.splice(j, 1); if (l && !l.length) this.busy.delete(k.node); }

  // At the stop line a turning driver can see that the queue beyond
  // the corner has stopped moving. Look one lane farther over, once
  // a second, only while stopped and before entering the junction.
  turnLane(c, t) {
    const { R } = this, p = c.piece, r = c.plan[0];
    if (p.curve || p.len - c.s >= 5 || !r?.curve || r.from !== p || r.turn === TURN.ahead || r.turn === TURN.back) return;
    if (R.lanes(r.link) < 2 || c.locks.some(k => k.passed < 0) || r.lane !== R.onto(p.link, p.lane, r.link) || this.room(c, r)) return;
    const light = R.sign(p.link) === SIGN.light && R.light(p.link);
    if (light && R.shows(light, t + this.off, SHOW) !== 2) return;
    const j = r.lane + (r.turn === TURN.left ? 1 : -1), lane = R.lane(r.link, j), tail = lane.q.at(-1);
    if (lane.len <= 20 || tail && tail.s - tail.L <= c.L + 4) return;
    const curve = R.curve(p.link, p.lane, r.link, j);
    if (!this.empty(c, curve) || this.railed(c, lane, c.L + 1)) return;
    // Rejoin the very same route. Reservations already made by other
    // drivers also count against the space in this lane.
    const old = c.plan, ahead = c.ahead;
    c.plan = [curve, lane]; this.extend(c);
    if (!this.room(c, curve)) { c.plan = old; c.ahead = ahead; }
  }

  // ---- what each driver decides
  think(c, t, dt) {
    if (c.rail) return this.tracks.think(c, t, dt);
    if (!c.bus && !c.wheel && c.stuck > 9 && c.v < 0.5 && (this.beat + c.key) % 5 === 0) this.turnLane(c, t);
    const { R } = this, p = c.piece, v = c.v, q = p.q, i = q.indexOf(c), f = i > 0 ? q[i - 1] : null, ab = 2 * Math.sqrt(c.go * STOP); R.at(p, Math.min(p.len, c.s + v * 0.4), O); let top = (c.wheel ? Math.min(O.v, this.leg(c, p)) : O.v) * c.pace, a = 9, lead = f;
    const near = (g, dv, s0, T) => { const w = s0 + Math.max(0, v * T + v * dv / ab), r = w / Math.max(0.1, g); return c.go * (1 - r * r); }, hold = (g, dv, s0, T) => { const b = near(g, dv, s0, T); if (b < a) a = b; };
    const zip = (r, mine) => { const B = R.lane(r.link, r.lane); if (B.ins.length < 2) return; const see = (o, his) => { const g = mine - his; if (o === c || g < 0 || g === 0 && o.key > c.key) return; const b = Math.max(-3, near(Math.max(0.8, g - o.L), v - o.v, c.gap, c.T)); if (b < a) { a = b; lead = o; } }; for (const x of B.ins) if (x !== r) this.before(x, see); };
    if (lead && !p.curve && p.keep.length && lead.v < 2.5) { const to = lead.s - lead.L - c.gap; for (const [k0, k1] of p.keep) if (to > k0 - 0.2 && to - c.L < k1 && c.s < k0) { hold(k0 - 0.3 - c.s, v, 0.3, 0.4); break; } }
    const halt = c.bus ? this.lines.halt(c, t, dt) : c.rest ? this.rests(c, t, dt) : 1e9; if (halt < 1e8) { hold(halt, v, 0.2, 0.3); if ((c.bus ?? c.rest).since >= 0) {
      // Buses can be at the first stop four minutes early. A scheduled
      // stop is service time. Begin counting a queue after the doors shut.
      c.stuck = 0; c.a = clamp(-v / dt, HARD, 0); c.lead = 'stop'; return;
    } } if (c.bus) top = Math.min(top, this.lines.pace(c, t));
    if (p.side) for (const o of p.side) { const s = o.s * p.len / o.piece.len; if (o !== c && s > c.s) { hold(Math.max(0.4, s - o.L - c.s), v - o.v, c.gap, c.T); lead = o; } } // still half in this lane
    if (c.side && c.lean < 0.75) { const s = c.s * c.side.len / p.len, l = c.side.q; let j = l.length - 1; while (j >= 0 && l[j].s <= s) j--; if (j >= 0) { const o = l[j], g = o.s - o.L - s; hold(Math.max(0.3, g), v - o.v, 1, 0.8); } } // and the one ahead in the lane they are leaving
    // Check for traffic joining alongside even with a car directly ahead.
    if (p.merge && p.len - c.s < p.merge && c.plan[0]?.lane === 4) {
      const r = c.plan[0];
      zip(r, p.len - c.s + r.len);
    }
    if (p.curve && this.plain[p.node]) zip(p, p.len - c.s); if (f) hold(f.s - f.L - c.s, v - f.v, c.gap, c.T); else {
      let d = p.len - c.s; const look = Math.min(LOOK, 16 + v * 4.4); if (p.tail) { const o = p.tail, g = o.run - p.tailRun - o.L; if (g > 0 || o.gone) p.tail = null; else { hold(d + g, v - o.v, c.gap, c.T); lead = o; } }
      for (let j = 0; j < c.plan.length && d < look; j++) {
        const r = c.plan[j]; if (r.curve) {
          if (halt < d + 0.6) { hold(d - 0.15, v, 0.55, 0.35); break; } if (!this.pass(c, r, d, t, dt)) { hold(d - 0.15, v, 0.55, 0.35); break; }
          if (this.plain[r.node]) zip(r, d + r.len); else for (const k of this.busy.get(r.node) ?? []) if (k.c !== c && k.path !== r && k.path.from === r.from) { const w = R.clash(r, k.path), so = (k.passed >= 0 ? k.c.run - k.passed : 0) - k.c.L; if (w && so < w[1]) { hold(d + so, v - k.c.v, c.gap, c.T); lead = k.c; } } } // from the same lane, but turning off another way
        const v0 = r.v[0] * c.pace; if (v0 < top) top = Math.min(top, Math.sqrt(v0 * v0 + 2 * 1.5 * d)); const o = r.q[r.q.length - 1]; if (o && o !== c) { hold(d + o.s - o.L, v - o.v, c.gap, c.T); lead = o; break; } if (r.tail && r.tail !== c) { const x = r.tail, g = x.run - r.tailRun - x.L; if (g > 0 || x.gone) r.tail = null; else { hold(d + r.len + g, v - x.v, c.gap, c.T); lead = x; break; } } d += r.len; } }
    if (c.own || !c.bus && c.k === c.n - 1 && !p.curve && c.s > p.len * 0.55 - 50) top = Math.min(top, c.wheel ? 3.5 : 6); // near the end of the trip they slow down and look for a place
    if ((this.beat + c.key & 1) === 0) { c.see = this.eyes(c); c.seeAt = c.run; } if (c.see < 40 && c.eyed) { const g = c.see - (c.run - c.seeAt), b = near(Math.max(0.1, g), v - c.eyed.v, 0.7, 0.5); if (b < a) { a = b; lead = c.eyed; if (v < 0.2) { c.stare += dt; if (c.stare > 7) { c.stare = 0; c.blind = t + 5; } } } else c.stare = 0; } else c.stare = 0;
    c.goal = 0; c.calm = 99; if (this.other?.cars.length && (c.wheel || hyp(c.x - this.x, c.z - this.z) < this.other.radius + 60)) { const b = this.beside(c, near); if (b < a) { a = b; lead = c.mate; } top = Math.min(top, c.calm); }
    if (this.folk && !this.quiet) { const w = this.people(c, t); if (w < 40) { const b = near(w, v, 0.6, 0.45); if (b < a) { a = b; lead = 'people'; } } } if (this.onTrack.length) { const w = this.onRails(c, t); if (w < 40) { const b = near(w, v, 1, 0.6); if (b < a) { a = b; lead = 'cable car'; } } } c.lead = lead;
    for (const g of this.cast) { if (!(g.x === g.x)) continue; const ux = (g.x - g.rx) / g.wb, uz = (g.z - g.rz) / g.wb, ex = c.x - g.x, ez = c.z - g.z, d = ex * ux + ez * uz; if (d > 0 && d < 15 + c.L && Math.abs(ez * ux - ex * uz) < 1.7 && (c.x - c.rx) * ux + (c.z - c.rz) * uz > 0.7 * c.wb) top = Math.max(top, g.v * 1.15 + 0.5); } /* one of a film comes up behind */ const fr = v / Math.max(0.5, top), free = c.go * (1 - (fr > 1 ? 1 + (fr - 1) * 5 : fr ** 4)); c.a = clamp(Math.min(a, free), HARD, c.go); if (c.a < -4 && v > 1 && !this.quiet) this.stats.hard++; if (!p.curve && p.len >= 12) this.lanes(c, p, t, f);
  }
  // May they drive on across the junction ahead? d: metres to the line. Only the first one in the lane asks.
  pass(c, r, d, t, dt) {
    const node = r.node; if (this.plain[node]) return true; const { R } = this, l = r.from.link; for (const k of c.locks) if (k.path === r) { if (R.sign(l) !== SIGN.light || d < c.v * c.v / 6 + 0.4) return true; const q = R.light(l); if (!q || R.shows(q, t + this.off, SHOW) || r.from.len < 18) return true; this.drop1(c, k); return false; } if (d > 60) return true; const turn = r.turn, brake = c.v * c.v / (2 * 2.5); let sign = R.sign(l), must = false;
    if (sign === SIGN.light) {
      const q = R.light(l); if (!q) sign = SIGN.none; else if (r.from.len < 18 && this.litAt(R.from(l))) { /* between two halves of one junction: out of it, but not into somebody who stands there */ if (c.held < 20 && d < brake + 3 && !this.empty(c, r)) { if (c.v < 0.5) c.held += dt; return false; } if (d < brake + 3) this.lock(c, r); return true; } else {
        const s = R.shows(q, t + this.off, SHOW); if (s === 1) { if (c.v > 1 && d < c.v * c.v / (2 * 3)) { this.lock(c, r); return true; } /* too late to stop */ if (turn !== TURN.left || d > 3) return false; } else if (s === 0) { if (turn !== TURN.right || this.lit.ahead[q.no] > 0) return false; must = true; } } }
    if (sign === SIGN.stop || sign === SIGN.none && this.minor(l, node)) must = true;
    if (must && c.wheel && sign !== SIGN.light) { if (d > 4 || c.v > 3) return false; if (c.since < 0) c.since = t; } /* they roll up to a stop sign, look and go */ else if (must) { if (d > 2.4) return false; if (c.since < 0) { if (c.v > 0.3) return false; c.since = t; } if (t - c.since < 0.4 + 1.1 * R7('halts', c.key, node)) return false; }
    if (R.narrow(r.link) && c.held < 60 && !this.alone(r.link)) { if (c.v < 0.5 && d < 4) c.held += dt; return false; }
    const urge = c.held, clear = this.empty(c, r); if (sign !== SIGN.light && this.turnOf(c, r, d, t, clear) || !clear || urge < 70 && !this.room(c, r) || urge < 26 && !this.yields(c, r, d, t, sign, must)) { if (c.v < 0.5 && d < 4) c.held += dt; return false; }
    if (must || d < brake + 2.5 || c.v < 2 && d < 5) { this.lock(c, r); this.stats.crossed++; if (urge > 26) this.stats.freed++; c.held = 0; c.since = -1; } return true;
  }
  // Everybody on their way into curve x, with the metres to its end.
  before(x, f) { for (const o of x.q) f(o, x.len - o.s); const l = x.from; for (const o of l.q) if (o.plan[0] === x) f(o, l.len - o.s + x.len); if (l.len < 45) for (const y of l.ins) { for (const o of y.q) if (o.plan[1] === x) f(o, y.len - o.s + l.len + x.len); for (const o of y.from.q) if (o.plan[0] === y && o.plan[2] === x) f(o, y.from.len - o.s + y.len + l.len + x.len); } }
  litAt(node) { const { R } = this; for (let i = R.into[node]; i < R.into[node + 1]; i++) if (R.sign(R.come[i]) === SIGN.light) return true; return false; }
  // A small street without a sign gives way to a bigger one.
  minor(l, node) { const { R } = this, k = R.rank(l); if (k < 6) return false; for (let i = R.into[node]; i < R.into[node + 1]; i++) { const m = R.come[i]; if (m >> 1 !== l >> 1 && R.rank(m) < k && R.rank(m) < 7) return true; } return false; }
  // At a junction without lights whoever has stood at the line for long gets the next turn: when there is room behind it, nobody whose way crosses theirs and who can still stop sets out any more. A turn that comes to nothing lapses after a quarter of a minute and may begin again as much later. true: it is somebody else's turn.
  turnOf(c, r, d, t, clear) {
    const q = this.turns.get(r.node), now = q && t - q.t < 0.6; if (now && q.c !== c) return t - q.since < 15 && q.c.held > c.held && q.r.from !== r.from && d > c.v * c.v / 6 && !!this.R.clash(r, q.r);
    if (!clear && c.held > 20 && d < 4 && this.room(c, r)) { if (!now) this.turns.set(r.node, { c, r, t, since: t }); else { q.t = t; q.r = r; if (t - q.since > 30) q.since = t; } } return false;
  }
  // Nobody in the junction whose way crosses theirs.
  empty(c, r) { for (const k of this.busy.get(r.node) ?? []) { if (k.c === c || k.path === r || k.path.from === r.from) continue; const w = this.R.clash(r, k.path); if (w && (k.passed >= 0 ? k.c.run - k.passed : 0) - k.c.L <= w[3]) return false; }
    if (this.other?.R) for (const k of this.other.busy.get(r.node) ?? []) { if (k.path.from.link === r.from.link && k.path.turn === r.turn) continue; const w = this.R.clash(r, k.path); if (w && (k.passed >= 0 ? k.c.run - k.passed : 0) - k.c.L <= w[3]) return false; } return true; }
  // Streets with room for one direction at a time: nobody comes the other way, up to the next junction or to where the street is wide again.
  strip(l) { let o = this.strips.get(l); if (o) return o; const { R } = this; o = [l]; let k = l; while (o.length < 12 && this.plain[R.to(k)]) { const next = R.exits(k).filter(m => m !== (k ^ 1)); if (next.length !== 1 || !R.narrow(next[0])) break; o.push(k = next[0]); } this.strips.set(l, o); return o; }
  alone(l) { return this.lonely(l, this.strip(l)) && (!this.other?.R || this.other.lonely(l, this.strip(l))); }
  lonely(l, S) { const { R } = this, end = S[S.length - 1]; for (let i = 0; i < S.length; i++) { if (R.pieces.get((S[i] ^ 1) * 8)?.q.length) return false; if (i && R.curve(S[i] ^ 1, 0, S[i - 1] ^ 1, 0).q.length) return false; } for (const k of this.busy.get(R.to(end)) ?? []) if (k.path.link === (end ^ 1)) return false; return true; }
  // Room behind the junction: nobody stops in the middle of it. A piece too short to stand on does not count: they look past it.
  room(c, r) { const b = this.R.lane(r.link, r.lane), P = c.plan; let g = 0; for (let k = P.indexOf(r) + 1; ; k++) { const x = P[k]; if (!x) { g += 99; break; } const o = x.q[x.q.length - 1]; if (o && o !== c) { g += o.v > 3 ? 99 : o.s - o.L; break; } g += x.len; if (!x.curve && x.len >= 9) { g += 6; break; } } for (const k of this.busy.get(r.node) ?? []) if (k.c !== c && k.path.link === r.link && k.path.lane === r.lane && k.c.piece !== b && k.c.prev?.p !== b) g -= k.c.L + 2; return g > c.L + 1; }
  // Does everybody else let them go? Only the first three of each lane count.
  yields(c, r, d, t, sign, must) {
    const { R } = this, l = r.from.link, node = r.node, mine = R.rank(l), lit = sign === SIGN.light, onRed = lit && must, cover = m => (-c.v + Math.sqrt(c.v * c.v + 3.4 * Math.max(0, m))) / 1.7; if (this.other?.R && r.turn !== TURN.ahead && c.held < 12 && this.hooks(c, r, d, cover)) return false; if (lit && !onRed && r.turn !== TURN.left && r.turn !== TURN.back) return true;
    for (let i = R.into[node]; i < R.into[node + 1]; i++) {
      const m = R.come[i]; if (m === l) { if (R.lanes(l) > 1) for (let k = 0; k < R.lanes(l); k++) { const f = k === r.from.lane ? null : R.pieces.get(l * 8 + k)?.q[0], pf = f?.plan[0]; if (!pf?.curve || pf.turn === r.turn && k > r.from.lane === (r.turn === TURN.left)) continue; const w = R.clash(r, pf); if (w && f.piece.len - f.s < 9 && (f.key > c.key || pf.turn === TURN.ahead && r.turn !== TURN.ahead) && c.held < 9) return false; } continue; } const sm = R.sign(m), n = R.lanes(m), all = this.other?.R ? n + this.other.R.lanes(m) : n; let yellow = false; if (sm === SIGN.light) { const q = R.light(m); if (q) { const s = R.shows(q, t + this.off, SHOW); if (s === 0) continue; yellow = s === 1; } }
      const stops = sm === SIGN.stop || sm === SIGN.none && this.minor(m, node); if (stops && !must) continue; for (let k = 0; k < all; k++) {
        const q = k < n ? this.coming(R, m, k, 3) : this.coming(this.other.R, m, k - n, 3); for (let z = 0; z < q; z++) {
          const f = QF[z], pf = QP[z], df = QD[z]; if (!pf?.curve || f.locks.some(k => k.path === pf)) continue; const w = R.clash(r, pf); if (!w) continue; if (df > 70) break; if (yellow && df > f.v * f.v / 6) continue; if (lit && !onRed && pf.turn === TURN.left) continue; // both turn left in front of each other
          if (!lit) { if (stops) { /* whoever stood there first */ if (z || f.since < 0 || f.since > c.since || f.since === c.since && f.key > c.key || t - f.since > 7) continue; return false; } if (!must) { const kf = R.rank(m); if (kf > mine) continue; if (kf === mine && !(r.turn === TURN.left && pf.turn !== TURN.left)) { if (f.v < 1 && df < 4 && f.key > c.key) continue; if (!this.fromRight(l, m)) continue; } } }
          if (f.v < 0.3 && df > 6) continue; const tf = (df + w[2]) / Math.max(f.v, 2.5), out = cover(d + w[1] + c.L), into = cover(d + w[0]); if (tf < out + 0.7 && tf + (w[3] - w[2] + f.L) / Math.max(3, f.v) > into - 0.3) return false; } } }
    return true;
  }
  // The first ones who come along lane k of m, the curves they will take (QP) and the metres they have to go (QD). Behind a stub they come along the street before it. Returns how many.
  coming(Z, m, k, most) {
    let n = 0; const a = Z.pieces.get(m * 8 + k), p = Z.lead.get(m); if (a) for (const f of a.q) { if (n === most) return n; QF[n] = f; QP[n] = f.plan[0]; QD[n++] = a.len - f.s; } if (p === undefined) return n;
    const b = Z.pieces.get(p * 8 + Math.min(k, Z.lanes(p) - 1)); if (b) for (const f of b.q) { if (n === most) return n; QF[n] = f; QP[n] = f.plan[2]; QD[n++] = b.len - f.s + (f.plan[0]?.len ?? 0) + (f.plan[1]?.len ?? 0); } return n;
  }
  // Whoever turns off lets those of the other kind go first who come along the same street and ride or drive straight on.
  hooks(c, r, d, cover) {
    const l = r.from.link, Z = this.other.R; for (let k = 0; k < Z.lanes(l); k++) { const q = this.coming(Z, l, k, 4); for (let z = 0; z < q; z++) { const f = QF[z], pf = QP[z], df = QD[z]; if (df > 45) break; if (!pf?.curve || pf.turn === r.turn || pf.turn !== TURN.ahead && !(f.key > c.key) || f.v < 0.3 && df > 3) continue; const w = this.R.clash(r, pf); if (!w) continue; const tf = (df + w[2]) / Math.max(f.v, 1.5); if (tf < cover(d + w[1] + c.L) + 0.4 && tf + (w[3] - w[2] + f.L) / Math.max(2, f.v) > cover(d + w[0]) - 0.4) return true; } } return false;
  }
  fromRight(l, m) { const [ax, az] = this.R.heading(l, 1), [bx, bz] = this.R.heading(m, 1); return ax * bz - az * bx < -0.3; } // whoever comes from the right drives to my left

  // ---- people on foot: metres to the first one who is or will be in the way. Their next seconds are known (stream.js), so one can always brake in time.
  people(c, t) {
    const p = c.piece; if (!p.curve && p.len - c.s > 32 && c.s > 16 && this.R.kind[p.link >> 1] < 7 && !p.keep.some(k => k[0] - c.s < 30 && k[1] > c.s - 1)) { c.folkD = 1e9; return 1e9; } if (t - c.asked < 0.19) return c.folkD > 1e8 ? 1e9 : Math.max(0.1, c.folkD -= c.v * (t - c.asked)); c.asked = t; const G = this.folk.moving, v = c.v, reach = Math.min(28, 5 + v * 0.7 + v * v / 4.2), wide = c.W / 2 + 0.32; let d = 0.4, j = -1, r = p, s = c.s + 0.4, i = 0; c.folkD = 1e9;
    while (d < reach) {
      while (s > r.len) { s -= r.len; r = c.plan[++j]; if (!r) return 1e9; i = 0; } while (i < r.n - 2 && r.s[i + 1] < s) i++; const u = (s - r.s[i]) / (r.s[i + 1] - r.s[i] || 1), x = r.x[i] + (r.x[i + 1] - r.x[i]) * u, z = r.z[i] + (r.z[i + 1] - r.z[i]) * u, ta = t + d / Math.max(v, 2.2), t0 = Math.min(ta - 0.8, t + 1), t1 = ta + 1.3, gx = Math.floor(x / 2), gz = Math.floor(z / 2);
      for (let a = -1; a <= 1; a++) for (let b = -1; b <= 1; b++) for (const o of G.get((gx + a) * 65536 + gz + b) ?? []) { if (o[5] < t0 || o[2] > t1) continue; const w = o[5] - o[2] || 1, f0 = clamp((t0 - o[2]) / w, 0, 1), f1 = clamp((t1 - o[2]) / w, 0, 1), ax = o[0] + (o[3] - o[0]) * f0 - x, az = o[1] + (o[4] - o[1]) * f0 - z, bx = (o[3] - o[0]) * (f1 - f0), bz = (o[4] - o[1]) * (f1 - f0), m = bx * bx + bz * bz, k = m > 1e-6 ? clamp(-(ax * bx + az * bz) / m, 0, 1) : 0; if (hyp(ax + bx * k, az + bz * k) < wide) return c.folkD = Math.max(0.1, d - 1.5); }
      d += 1.5; s += 1.5; } return 1e9;
  }

  // Eyes: whoever stands or drives bodily in the way within the next metres and goes about the same way, though they belong to another lane or street (slip lanes, lanes that grow together, freeways that part). Of two who see each other one goes first.
  eyes(c) {
    c.eyed = null; if (c.blind > this.t) return 1e9; const { head, next, marks } = this, reach = Math.min(14, 4 + c.v * 1.4), gx = Math.floor(c.x / CELL), gz = Math.floor(c.z / CELL), hx = (c.x - c.rx) / c.wb, hz = (c.z - c.rz) / c.wb, mx = c.x + hx * c.fo, mz = c.z + hz * c.fo, N = this.seen1; let n = 0;
    for (let a = -1; a <= 1; a++) for (let b = -1; b <= 1; b++) { for (let q = head[cell(gx + a, gz + b)]; q >= 0; q = next[q]) { const o = marks[q]; if (o.piece === c.piece || o === c || o.eyed === c || o.gone) continue; const ex = o.x - mx, ez = o.z - mz, al = ex * hx + ez * hz; if (al < -2 || al > reach + o.L || Math.abs(ex * hz - ez * hx) > 5 || (o.y === o.y) !== (c.y === c.y) || Math.abs((o.y || 0) - (c.y || 0)) > 2.5) continue; const ox = (o.x - o.rx) / o.wb, oz = (o.z - o.rz) / o.wb; if (ox * hx + oz * hz < 0.4) continue; N[n++] = o; } } if (!n) return 1e9;
    let d = 0.8, j = -1, p = c.piece, s = c.s + d, i = 0; const off = (c.bus ? c.bus.out : 0) - c.nud; while (d < reach) {
      while (s > p.len) { s -= p.len; p = c.plan[++j]; i = 0; if (!p) return 1e9; } while (i < p.n - 2 && p.s[i + 1] < s) i++; const L = p.s[i + 1] - p.s[i] || 1, u = (s - p.s[i]) / L, dx = (p.x[i + 1] - p.x[i]) / L, dz = (p.z[i + 1] - p.z[i]) / L, x = p.x[i] + dx * L * u - dz * off, z = p.z[i] + dz * L * u + dx * off;
      for (let q = 0; q < n; q++) { const o = N[q]; if (o.piece === p) continue; const ox = (o.x - o.rx) / o.wb, oz = (o.z - o.rz) / o.wb, fx = o.x + ox * o.fo, fz = o.z + oz * o.fo, al = clamp((fx - x) * ox + (fz - z) * oz, 0, o.L); if (hyp(fx - ox * al - x, fz - oz * al - z) > (c.W + o.W) / 2 - 0.04) continue; const ahead = (fx - mx) * dx + (fz - mz) * dz; if (ahead < -0.3 || ahead < 0.3 && o.key > c.key) continue; c.eyed = o; return Math.max(0.1, d - 1); }
      d += 1.6; s += 1.6; } return 1e9;
  }
  // ---- cars and bicycles side by side
  leg(c, p) { return p[c.motor ? 'leg1' : 'leg0'] ??= legs(this.R.grade(p.link), c.motor); } // as fast as these legs, or this motor, go where the street rises like this
  // Where a point lies along the own way: metres ahead of the front and metres to the right of the line. null: the way does not come by.
  along(c, x, z, reach) { let j = -1, p = c.piece, s = c.s, i = 0, d = 0; while (d < reach + 4) { while (i < p.n - 2 && p.s[i + 1] <= s) i++; const w = p.s[i + 1] - p.s[i] || 1e-3, dx = (p.x[i + 1] - p.x[i]) / w, dz = (p.z[i + 1] - p.z[i]) / w, u = (x - p.x[i]) * dx + (z - p.z[i]) * dz; if (u <= w) { SIDE1.d = d + p.s[i] + u - s; SIDE1.l = (z - p.z[i]) * dx - (x - p.x[i]) * dz; return SIDE1; } d += p.s[i + 1] - s; s = p.s[i + 1]; if (i >= p.n - 2) { p = c.plan[++j]; if (!p) return null; s = 0; i = 0; } } return null; }
  // How far a car may go to the left of its lane to pass a bicycle: up to the line in the middle; in a quiet street beyond it, when nobody comes the other way.
  spare(c) {
    const p = c.piece, { R } = this, l = p.link; if (p.curve) return c.nud; if (R.narrow(l)) return 0; if (p.lane > 0) return 0.5; if (!R.lanes(l ^ 1)) return 0.45; const own = clamp(R.off(l, 0) - c.W / 2 - 0.12, 0, 0.8); if (R.rank(l) < 4 || p.len - c.s < 25) return own;
    const q = R.pieces.get((l ^ 1) * 8); if (q) { const at = q.len * (1 - c.s / p.len); for (const o of q.q) if (o.s < at + 4 && at - o.s < 75) return own; } return own + 1.1;
  }
  // The others who go the same way close by. Returns how hard one has to brake for them (9: not at all), c.goal: metres to go to the left, c.calm: how fast one may pass.
  // A car goes round a bicycle with AIR between them where the street allows, more slowly where there is less, and stays behind it where there is not even TIGHT. A bicycle passes a row of cars where a hand's breadth is free, else it waits behind them; around a bus at its stop or a truck in the second row it rides on the left if nobody comes from behind.
  beside(c, near) {
    const { head, next, marks } = this.other, W = c.wheel, reach = W ? 26 : 36, hx = (c.x - c.rx) / c.wb, hz = (c.z - c.rz) / c.wb, mx = c.x + hx * c.fo, mz = c.z + hz * c.fo, gx = Math.floor(mx / CELL), gz = Math.floor(mz / CELL), n = W ? 3 : 4, off = this.shift(c) + (c.bus ? c.bus.out : c.out) - c.nud; let a = 9, room = -1; c.mate = null;
    for (let i = -n; i <= n; i++) for (let j = -n; j <= n; j++) for (let q = head[cell(gx + i, gz + j)]; q >= 0; q = next[q]) {
      const o = marks[q]; if (o.gone || o.rail || Math.floor(o.x / CELL) !== gx + i || Math.floor(o.z / CELL) !== gz + j || (o.y === o.y) !== (c.y === c.y) || Math.abs((o.y || 0) - (c.y || 0)) > 2.5) continue; const ox = (o.x - o.rx) / o.wb, oz = (o.z - o.rz) / o.wb, same = ox * hx + oz * hz; if (same < 0.6) continue;
      const ex = o.x + ox * (o.fo - o.L) - mx, ez = o.z + oz * (o.fo - o.L) - mz, al = ex * hx + ez * hz, fore = al + o.L * same; if (fore < -c.L - 1 || al > reach) continue; let d = al, l = ez * hx - ex * hz; if (al > 3) { const w = this.along(c, o.x + ox * (o.fo - o.L), o.z + oz * (o.fo - o.L), reach); if (!w || Math.abs(w.l) > 7) continue; d = w.d; l = w.l - off; } else { const f = l + o.L * (oz * hx - ox * hz); l = l * f < 0 ? 0 : Math.abs(f) < Math.abs(l) ? f : l; } // l: how far to the right of this one's middle
      const half = (c.W + o.W) / 2, free = Math.abs(l) - half, want = (d, s0, T) => { const b = near(Math.max(0.3, d), c.v - o.v, s0, T); if (b < a) { a = b; c.mate = o; } }; if (Math.abs(l) > half + 2.2) continue;
      if (W) {
        if (free >= 0.15) { if (free < 0.6 && d < 3 && fore > 0) c.calm = Math.min(c.calm, o.v + 3); continue; } if (d < -0.6) { if (fore > 1 && a > -1.2) { a = -1.2; c.mate = o; } continue; } // beside each other, and it comes nearer: let it go ahead
        const stands = (o.bus ?? o.rest)?.since >= 0, g = half + 0.5 - (l - c.nud); if (stands && g < 3.7 && d < 14 + c.v * 1.5 && (c.nud > g * 0.5 || this.vacant(c, o, g))) c.goal = Math.max(c.goal, g); want(d, stands ? 4 : 0.8, 0.6);
      } else {
        if (l < 0) { if (free < TIGHT && d > -0.5) want(d, 1.2, 0.8); continue; } // on the left: going round something, or about to turn
        if (room < 0) room = this.spare(c); const at = l - c.nud, g = clamp(half + AIR - at, 0, room); if (at + g - half >= TIGHT && d < 8 + 2.2 * c.v) c.goal = Math.max(c.goal, g); if (free < TIGHT) { if (d > -0.4) want(d, 1.2, 0.7); else if (fore > 0.4 && a > -0.7) { a = -0.7; c.mate = o; } } else if (free < AIR && d < 6 && fore > 0) c.calm = Math.min(c.calm, o.v + 2.5 + 7 * (free - TIGHT));
      }
    } return a;
  }
  // Nobody in the lane a bicycle would swing out into, beside it, coming from behind or against it.
  vacant(c, o, g) { const hx = (c.x - c.rx) / c.wb, hz = (c.z - c.rz) / c.wb; for (const q of this.other.cars) { if (q === o || q.gone) continue; const ex = q.x - c.x, ez = q.z - c.z, al = ex * hx + ez * hz, l = ez * hx - ex * hz; if (al > -(6 + 3 * q.v) && al < 32 && l < 0.6 && l > c.nud - g - 1.5) return false; } return true; }

  // Whatever runs on rails keeps to its track. onTrack: x, z, direction and speed of a point every nine metres at railsAt; metres to where one is or will be in the way.
  onRails(c, t) {
    const Q = this.onTrack; let best = 1e9; for (let k = 0; k < Q.length; k += 5) {
      if (hyp(Q[k] - c.x, Q[k + 1] - c.z) > 45) continue; let d = 0.4, j = -1, p = c.piece, s = c.s + 0.4, i = 0; while (d < 32) {
        while (p && s > p.len) { s -= p.len; p = c.plan[++j]; i = 0; } if (!p) break; while (i < p.n - 2 && p.s[i + 1] < s) i++; const u = (s - p.s[i]) / (p.s[i + 1] - p.s[i] || 1), go = Q[k + 4] * (t + d / Math.max(c.v, 2.2) - this.railsAt), ux = p.x[i + 1] - p.x[i], uz = p.z[i + 1] - p.z[i], x = p.x[i] + ux * u - Q[k] - Q[k + 2] * go, z = p.z[i] + uz * u - Q[k + 1] - Q[k + 3] * go;
        if (Math.abs(x * Q[k + 2] + z * Q[k + 3]) < 4.7 && Math.abs(z * Q[k + 2] - x * Q[k + 3]) < (ux * Q[k + 2] + uz * Q[k + 3] < -0.5 * hyp(ux, uz) ? 0.5 : 1.45) /* what comes the other way beside this lane passes, even if it is tight */ + c.W / 2) { best = Math.min(best, Math.max(0.1, d - 1.5)); break; } d += 1.5; s += 1.5; } } return best;
  }

  // Is something on rails where this car would be in lane p at s?
  railed(c, p, s) { const Q = this.onTrack; if (!Q.length) return false; this.R.at(p, Math.max(0, s - c.L / 2), Q1); const w = this.t - this.railsAt; for (let k = 0; k < Q.length; k += 5) { const x = Q1.x - Q[k] - Q[k + 2] * Q[k + 4] * w, z = Q1.z - Q[k + 1] - Q[k + 3] * Q[k + 4] * w; if (Math.abs(x * Q[k + 2] + z * Q[k + 3]) < 7.5 + c.L / 2 && Math.abs(z * Q[k + 2] - x * Q[k + 3]) < 1.45 + c.W / 2) return true; } return false; }

  // ---- lanes
  lanes(c, p, t, f) {
    const { R } = this, n = R.lanes(p.link); if (c.lean < 1) return; const r0 = c.plan[0], left = p.len - c.s; c.blink = r0?.curve && left < 45 ? r0.turn === TURN.left ? 2 : r0.turn === TURN.right ? 4 : 0 : 0; if (c.pulls) c.blink = c.pulls; if (n < 2 || t - c.changed < 2.5 || left < 6 || c.locks.some(k => k.passed < 0)) return; let to = -1;
    const want = c.bus ? this.lines.lane(c, n) : c.wish === 2 ? n - 1 : c.wish === 0 ? 0 : -1; if (want >= 0) { if (p.lane !== want) to = p.lane + Math.sign(want - p.lane); } else if (f && f.v < c.v * 0.7 + 0.5 && f.v < 5 && left > 45 && f.s - f.L - c.s < 14) { const o = [p.lane - 1, p.lane + 1].filter(k => k >= 0 && k < n); to = o[Math.floor(R7('goes round', c.key, Math.floor(t)) * o.length)] ?? -1; } if (to < 0) return;
    c.blink = to < p.lane ? 2 : 4; const over = clamp(c.v * LEAN, c.bus ? 16 : 9, 38); if (left < over + 1 || c.bus && this.lines.next1(c) < over + 4) return; const b = R.lane(p.link, to), s = clamp(c.s * b.len / p.len, 0, b.len - 0.1), q = b.q; let j = 0; while (j < q.length && q[j].s > s) j++; const x = q[j - 1], y = q[j], push = want >= 0 && left < 40 ? 0.45 : 1; if (x && x.s - x.L - s < (x.v < 1 ? over : 3) + Math.max(0, c.v - x.v) * 1.6 + c.v * 0.5 * push) return; if (y && s - c.L - y.s < 1.6 + Math.max(0, y.v - c.v) * 1.8 + y.v * 0.6 * push) return; if (s < c.L + 1) return; if (b.side) for (const o of b.side) if (Math.abs(o.s - s) < 12) return; if (this.railed(c, b, s)) return;
    R.at(p, c.s, O); R.at(b, s, Q); const l = hyp(Q.dx, Q.dz) || 1, now = this.shift(c); c.off0 = ((O.x - Q.x) * -Q.dz + (O.z - Q.z) * Q.dx) / l + now; if (c.side) this.aside(c); /* or they would stand in the way of the lane before last for ever */ c.lean = 0; c.over = over; c.side = p; (p.side ??= []).push(c); p.q.splice(p.q.indexOf(c), 1); q.splice(j, 0, c); clearTails(c, c.prev); c.prev = null; c.piece = b; c.s = s; c.changed = t; c.since = -1; c.plan.length = 0; this.extend(c);
  }
  // How far beside the middle of the lane one still is after changing it, metres to the right.
  shift(c) { const u = c.lean; return u >= 1 ? 0 : c.off0 * (1 - u * u * u * (u * (u * 6 - 15) + 10)); }
  aside(c) { const l = c.side?.side, i = l ? l.indexOf(c) : -1; if (i >= 0) l.splice(i, 1); c.side = null; }

  // ---- motion
  move(c, t, dt) {
    if (c.rail) return this.tracks.move(c, t, dt); const { R } = this, v1 = Math.max(0, c.v + c.a * dt), ds = (c.v + v1) / 2 * dt; c.v = v1; c.s += ds; c.run += ds; if (c.goal !== c.nud) { const w = ds * (c.wheel ? c.v < 3 ? 0.5 : 0.28 : 0.07); c.nud += clamp(c.goal - c.nud, -w, w); } if (c.lean < 1) c.lean += ds / c.over; if (c.lean >= 1 && c.side) this.aside(c); if (c.piece.len - c.s + c.ahead < (c.piece.merge ?? LOOK)) this.extend(c); if (v1 < 0.2) c.stuck += dt; else c.stuck = 0;
    while (c.s > c.piece.len) {
      const p = c.piece, r = c.plan.shift(); if (c.side) this.aside(c); if (!r) { c.own ??= Array.from(c.links); if (!this.onward(c, t)) return; if (!c.plan.length) { c.s = p.len; c.v = 0; break; } continue; }
      c.s -= p.len; this.over(c, r);
      if (r.curve) { c.k++; c.wish = this.side(c.links, c.k, c.n); c.held = 0; c.since = -1; c.blink = r.turn === TURN.left ? 2 : r.turn === TURN.right ? 4 : 0; if (!this.plain[r.node]) { this.lock(c, r).passed = c.run - c.s; const l = r.from.link; if (R.sign(l) === SIGN.light && r.turn !== TURN.right && !this.quiet) { const g = R.light(l); if (g && R.shows(g, t + this.off, SHOW) === 0 && !(r.from.len < 18 && this.litAt(R.from(l)))) this.stats.red++; } } } this.extend(c);
    }
    if (c.locks.length) this.unlock(c); this.place(c); if (!c.piece.curve && c.k === c.n - 1 && !(c.bus && !c.own && c.bus.j < c.bus.way.stops.length)) { const p = c.piece; if (!c.own && (c.bus || c.s > p.len * 0.55)) { this.stats.arrived++; c.own = Array.from(c.links); if (c.made) this.rest(c); } if (c.own && !c.rest && (p.len - c.s < 55 || !this.seen(c.x, c.z) || this.quiet) && !this.onward(c, t)) return; }
    if (this.quiet) return; if ((this.beat + c.key) % 10 === 0) { const far = hyp(c.x - this.x, c.z - this.z) > this.far(c.bus) + 90, jam = c.stuck > 75 && !this.seen(c.x, c.z); if (jam) { this.stats.lost++; c.e.done = true; } if (far || jam) { this.leave(c, t); return; } }
    if (c.slot < 0) { c.slot = this.free.pop() ?? this.top++; this.out.come.push([c.slot, c.vehicle, c.paint, c.key, t]); if (c.bus) this.out.buses.push(this.lines.label(c)); else if (c.made) this.out.buses.push({ model: c.made, paint: c.paint, truck: true, title: (TRUCKS[c.made] ?? CYCLES[c.made]).label }); } this.tell(c, t);
  }
  // From one piece of road onto the next one, r. c.s: where the front is on that.
  over(c, r) { const p = c.piece, q = p.q, i = q.indexOf(c); if (i >= 0) q.splice(i, 1); p.tail = c; p.tailRun = c.run - c.s; c.prev = { p, up: c.prev }; let far = p.len, b = c.prev; for (let k = 0; b && k < 14; k++) { if (far > 14 || k === 13) { clearTails(c, b.up); b.up = null; } b = b.up; if (b) far += b.p.len; } c.piece = r; r.q.push(c); for (let k = r.q.length - 1; k > 0 && r.q[k - 1].s < r.q[k].s; k--) { const x = r.q[k]; r.q[k] = r.q[k - 1]; r.q[k - 1] = x; } }
  // Whoever works from a truck stands in the second row at the customer's door, both blinkers on: beside another lane, or in a quiet street with nobody close behind. Then they drive on like the others.
  rest(c) {
    const p = c.piece, { R } = this, n = R.lanes(p.link), s = c.s + c.v * c.v / 2.6 + 4, y = p.q[p.q.indexOf(c) + 1]; if (this.quiet || c.e.P.d.dx[c.e.i] !== act.van || p.lane !== n - 1 || s > p.len - 14 || hyp(c.x - this.x, c.z - this.z) > 420) return; if (n < 2 ? R.rank(p.link) < 5 || y && c.s - y.s < 60 : R.rank(p.link) < 3) return; // not on the arteries, and in a street with one lane only where nobody is close behind
    const [a, b] = STANDS[c.made]; c.rest = { s, k: c.k, since: -1, run: 0, long: a + (b - a) * R7('at the door', c.key) }; this.stats.stood = (this.stats.stood ?? 0) + 1;
  }
  // Metres to where they stand, 1e9 once they go on.
  rests(c, t, dt) {
    const r = c.rest, ds = c.v * dt * 0.1, d = !c.piece.curve && c.k === r.k ? r.s - c.s : -9, over = r.since >= 0 ? t - r.since > r.long : d < -3; c.out = clamp(c.out + clamp((over ? 0 : BESIDE) - c.out, -ds, ds), 0, BESIDE);
    if (over) { c.pulls = c.out > 0.05 ? 2 : 0; if (c.out <= 0) c.rest = null; return 1e9; } c.pulls = c.blink = 6; if (d < 1.2 && c.v < 0.25) { if (r.since < 0) r.since = t; c.stuck = 0; } return d;
  }
  // Arrived. Whoever could be seen vanishing drives on around the corner, as one does who finds no place; the others are gone. True while they drive on.
  onward(c, t) {
    const l = c.links[c.links.length - 1], { R } = this; if (this.quiet || !this.seen(c.x, c.z) || c.own.length > c.e.n + 16) { this.leave(c, t); return false; } const o = R.exits(l), good = o.filter(m => m !== (l ^ 1) && R.kind[m >> 1] >= 2), u = R7('looks round', c.key, c.own.length), right = good.find(m => R.turn(l, m) === TURN.right), m = right !== undefined && u < 0.55 ? right : good.length ? good[Math.floor(u * 7919) % good.length] : o[0];
    if (m === undefined) { this.leave(c, t); return false; } c.own.push(m); c.links = c.own; c.n = c.own.length; c.wish = this.side(c.links, c.k, c.n); this.extend(c); return true;
  }
  // Front axle on the line, the rear one towed behind it as on a real car.
  place(c) {
    const { R } = this; let p = c.piece, s = c.s - c.fo; for (let b = c.prev; s < 0 && b; b = b.up) { p = b.p; s += p.len; } R.at(p, s, O); if (c.wheel || !this.quiet && (p.curve || p.n > 2 || s < 6 || s > p.len - 6) && hyp(c.x - this.x, c.z - this.z) < 340) this.round(c, O); const l = hyp(O.dx, O.dz) || 1, dx = O.dx / l, dz = O.dz / l, o = this.shift(c) + (c.bus ? c.bus.out : c.out) - c.nud; c.x = O.x - dz * o; c.z = O.z + dx * o; c.y = O.y; if (!(c.rx === c.rx)) { c.rx = c.x - dx * c.wb; c.rz = c.z - dz * c.wb; }
    let ax = c.x - c.rx, az = c.z - c.rz; const L = hyp(ax, az) || 1; ax /= L; az /= L; c.rx = c.x - ax * c.wb; c.rz = c.z - az * c.wb; c.steer += (clamp(Math.atan2(ax * dz - az * dx, ax * dx + az * dz), -0.62, 0.62) - c.steer) * 0.45; if (c.y === c.y) { s -= c.wb; for (let b = c.prev; s < 0 && b; b = b.up) if (b.p === p) { p = b.up?.p ?? p; s += p.len; } c.yr = p.y ? R.at(p, Math.max(0, s), Q).y : c.y; if (c.tl) { let p = c.piece, s = c.s - c.fo - c.wb - c.hitch - c.tl; for (let b = c.prev; s < 0 && b; b = b.up) { p = b.p; s += p.len; } c.ty = p.y ? R.at(p, Math.max(0, s), Q).y : c.yr; } } else c.yr = c.ty = NaN;
    if (c.tl) { const bx = c.x - c.rx, bz = c.z - c.rz, w = hyp(bx, bz) || 1, jx = c.rx - bx / w * c.hitch, jz = c.rz - bz / w * c.hitch; if (!(c.tx === c.tx)) { c.tx = jx - bx / w * c.tl; c.tz = jz - bz / w * c.tl; } const ux = jx - c.tx, uz = jz - c.tz, q = hyp(ux, uz) || 1; c.tx = jx - ux / q * c.tl; c.tz = jz - uz / q * c.tl; }
  }
  // Lines have corners, wheels do not: the front axle is in the middle of the places from two metres before to two metres behind, on a fast road up to six.
  round(c, O) {
    let X = 0, Z = 0, U = 0, W = 0; const e = c.wheel ? 1 : clamp(c.v / 8, 1, 3); for (let i = -2; i <= 2; i++) { let p = c.piece, s = c.s - c.fo + i * e; for (let b = c.prev; s < 0 && b; b = b.up) { p = b.p; s += p.len; } for (let j = 0; s > p.len && p === (j ? c.plan[j - 1] : c.piece) && c.plan[j]; j++) { s -= p.len; p = c.plan[j]; } this.R.at(p, s, Q); const g = (3 - Math.abs(i)) / 9, l = hyp(Q.dx, Q.dz) || 1; X += Q.x * g; Z += Q.z * g; U += Q.dx / l * g; W += Q.dz / l * g; } O.x = X; O.z = Z; O.dx = U; O.dz = W;
  }
  tell(c, t) { const o = this.out, i = o.n * STATE; if (i + STATE > o.states.length) { const b = new Float32Array(o.states.length * 2); b.set(o.states); o.states = this.buffer = b; } const a = o.states; a[i] = c.slot; a[i + 1] = t - this.zero; a[i + 2] = c.x; a[i + 3] = c.z; a[i + 4] = c.rx; a[i + 5] = c.rz; a[i + 6] = c.y; a[i + 7] = c.yr; a[i + 8] = c.run; a[i + 9] = c.steer; a[i + 10] = (c.a < -0.55 || c.v < 0.25 ? 1 : 0) + c.blink + (c.bus?.side ?? 0); a[i + 11] = c.tx; a[i + 12] = c.tz; a[i + 13] = c.bus ? c.bus.door : 0; a[i + 14] = c.ty ?? NaN; o.n++; }

  // ---- questions
  near(x, z, r) { const out = []; for (const c of this.cars) { const d = hyp((c.x + c.rx) / 2 - x, (c.z + c.rz) / 2 - z); if (d <= r) out.push({ d, slot: c.slot, x: c.x, z: c.z, v: c.v, ...this.trip(c) }); } return out.sort((a, b) => a.d - b.d); }
  trip(c) { if (c.bus) return this.lines.about(c); const { P, i } = c.e, d = P.d; return { part: P.part, no: i, id: d.dw[i], act: d.dx[i], why: d.dy[i], mates: d.dm[i], model: P.models[d.dv[i]] }; }
  // Who sits in a car: whoever is at the wheel first. The same for a trip that has no car here.
  aboard(c) { const { P, i } = c.e ?? c; if (c.own) return [P.d.dw[i]]; /* it has arrived and lets everybody out */ return [P.d.dw[i], ...(P.d.dr?.subarray(P.seat[i], P.seat[i + 1]) ?? [])]; }
  holds(e, id) { const { P, i } = e; if (P.d.dw[i] === id) return true; for (let k = P.seat[i]; k < P.seat[i + 1]; k++) if (P.d.dr[k] === id) return true; return false; }
  // Where the trip of a car ends, and when it will be there at the pace of the simulated day.
  ends(c) { const { P, i, lo, hi } = c.e, { R } = this, f = P.first[i], p = v => [R.nx[v * 2], R.nx[v * 2 + 1]]; return [p(R.from(P.links[f + lo])), p(R.to(P.links[f + hi - 1]))]; } // original gates for the driver's story
  goal(c, T) {
    const { P, i, lo, hi, city } = c.e, f = P.first[i], z = P.first[i + 1] - 1, l = P.links[z], [x, y] = this.R.point(l, this.R.len[l >> 1] * 0.6);
    const rate = k => k < lo || k >= hi ? 1 : city;
    let left = 0;
    for (let k = f + Math.min(c.k, z - f); k <= z; k++) left += this.R.cost(P.links[k]) * rate(k - f);
    if (!c.own) left -= this.R.cost(c.piece.link) * rate(c.k) * Math.min(1, c.s / Math.max(1, c.piece.len));
    return { x, z: y, t: Math.round(T + Math.max(5, left)) };
  }
  // Where a trip or a bus that is too far away to be driven here should be at T: [x, z].
  spot(e, T) { if (e.way?.rail) return this.tracks.spot(e, T); this.go(e, T); if (e.way) return this.R.point(e.way.links[e.k], e.d - e.way.cum[e.k]); const l = e.P.links[e.P.first[e.i] + e.k], c = this.R.cost(l) * e.scale; return this.R.point(l, this.R.len[l >> 1] * clamp(1 - (e.u - T) / Math.max(0.1, c), 0, 1)); }
  bySlot(s) { return this.cars.find(c => c.slot === s) ?? null; }
}
