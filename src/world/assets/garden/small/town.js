// Bees for everybody who walks past flowers, petals that come loose from the hydrangeas, and now and then a butterfly. This little watcher only looks twice a second how near the next plant in bloom is; the rest is loaded once somebody comes within twenty-five metres of one.
//   const t = await town(sf)     once, some time after the first picture
//   t.update(dt, clock)          once a picture. It may be left out: the engine calls it before every picture anyway
//   t.near, t.list, t.flying, t.lying   metres to the next plant in bloom, the bees of this picture, the butterflies and the loose petals
//   await t.all(near)            for still pictures and tests: loads at once and leaves nothing for later pictures; near: also what ./near.js fetches for somebody who stands right before the flowers
// Who flies where follows from the place and the clock alone (./swarm.js, ./fall.js, ./butterfly/flight.js). What is decided here is only who may be shown: nobody comes into being before one's eyes. A bee fades in and out where the picture ends for it, about fourteen metres away; one that was on its way before all this was loaded and is nearer than that stays away until its next visit.
import { frame } from '../../../../engine/materials.js';
import { store } from '../store.js';
import { Near } from './near.js';

const { hypot, max, min, abs, asin, PI } = Math, sat = x => max(0, min(1, x)), WAKE = 25, SLEEP = 40, JUMP = 12, CLOSE = 6.5, CUT = 0.35;
const built = what => new Promise((ok, no) => { const w = new Worker(new URL('./build.worker.js', import.meta.url), { type: 'module' }); w.onerror = e => no(new Error(what + ': ' + e.message)); w.onmessage = ({ data }) => { w.terminate(); console.log('[sf] ' + what + ' of the city: built in', Math.round(data.ms), 'ms, away from the page'); ok(data); }; w.postMessage(what); });
class Town {
  constructor(sf) { this.sf = sf; this.engine = sf.engine; this.store = store(sf.engine); this.near = this.bush = Infinity; this.looked = -1e9; this.close = new Near(this); this.seen = new Map(); this.list = []; this.flying = []; this.lying = []; this.k = 1; this.cut = -1e9; this.sure = false; this.again = -Infinity; this.tries = 0; this.moves = 'some'; sf.engine.sets.push(this); }
  main() {} shadow(cam) { const near = cam.right - cam.left < 40; for (const d of [this.specks, this.wings, this.loose]) d?.casts(near); }
  flush() { try { this.update(0, frame.uTime.value); } catch (err) { this.failed = true; this.rest(); console.error('[sf] bees', err); } } // nobody hangs in the air then, and the pictures go on

  look(e) { const next = L => { let q = Infinity; for (const { m } of L) { const x = m[12] - e.x, y = m[13] - e.y, z = m[14] - e.z, d = x * x + y * y + z * z; if (d < q) q = d; } return Math.sqrt(q); }; this.bush = next(this.store.flowers); this.near = min(this.bush, next(this.store.blooms)); }
  async bees() { const [{ Swarm }, { openSpecks }, got, { hydrangeaLods }] = await Promise.all([import('./swarm.js'), import('./bee/specks.js'), built('town'), import('../hydrangea.js')]), s = new Swarm({ shoots: v => hydrangeaLods.last[v].S, seats: got.seats }); this.specks = await openSpecks(this.engine, got); this.swarm = s; this.plants(); }
  async butterflies() { const [{ Flight }, { openButterflies }, more] = await Promise.all([import('./butterfly/flight.js'), import('./butterfly/look.js'), built('butterfly')]); this.wings = await openButterflies(this.engine, more); this.Flight = Flight; }
  async petals() { const [{ Fall }, { openFallen }] = await Promise.all([import('./fall.js'), import('./fallen.js')]); this.loose = await openFallen(this.engine); this.Fall = Fall; }
  // What cannot be fetched is left out for half a minute and then asked for again, five times at most; the bees do not wait for the others, and none of these for the other
  async load() { if (!this.swarm) await this.bees(); let bad = null; for (const [there, get] of [['Fall', 'petals'], ['Flight', 'butterflies']]) if (!this[there]) try { await this[get](); } catch (err) { bad ??= err; } if (bad) throw bad; }
  plants() { const { flowers, blooms } = this.store; this.count = flowers.length + blooms.length; this.job = this.swarm.planting([...flowers.map(f => ({ name: 'hydrangea', ...f })), ...blooms]); this.flight = this.fall = null; if (this.sure) while (!this.job.next().done); }
  start() { if (performance.now() < this.again || this.tries > 4) return; return this.loading ??= this.load().catch(err => { this.loading = null; this.tries++; this.again = performance.now() + 30000; console.error('[sf] bees', err); }); }
  async all(near = false) { this.sure = true; await this.start(); if (near) await this.close.fetch(); if (this.swarm) while (!this.job.next().done); this.now = null; return this; }

  // The light of the hour. When somebody turns the clock, all of them fade away and those of the new hour come.
  light(dt) {
    const s = frame.uSunDir.value, w = frame.uWind.value, day = this.sf.day ?? 172, l = this.lit; if (l && l[0] === s.x && l[1] === s.y && l[2] === s.z && l[3] === w.z && l[4] === day) { this.k = min(1, this.k + dt / 0.8); return; }
    if (l && !this.sure && this.list.length + this.flying.length + this.lying.length) { this.k -= dt / 0.4; if (this.k > 0) return; } this.k = this.sure || !l ? 1 : 0; this.lit = [s.x, s.y, s.z, w.z, day]; this.hour = { up: asin(max(-1, min(1, s.y))) * 180 / PI, wind: { x: w.x, y: w.y, z: w.z }, day, sun: [s.x, s.y, s.z] }; this.swarm.light(this.hour); this.flight?.light(this.hour); this.seen.clear(); if (l) this.cut = this.clock;
  }
  rest() { this.list = []; this.flying = []; this.lying = []; this.specks?.hide(); this.wings?.hide(); this.loose?.hide(); this.close.rest(); this.seen.clear(); this.now = null; }
  // Those of a rule that may be shown now, with where they were one picture ago. near, late: who first comes to light nearer than this stays away; who comes to light within that range fades in
  shown(rule, clock, step, fresh, near, late) {
    const out = []; if (!this.sure) rule.ahead(fresh ? 1.5 : 0.1);
    for (const b of rule.at(clock, this.eye, this.sure)) { const T = b.trip; let from = this.seen.get(T); if (from === undefined) this.seen.set(T, from = fresh || clock - T.begin < 1 || b.d > late ? -1e9 : b.d < near ? Infinity : clock); b.fade *= sat((clock - from) / 1.2) * max(0, this.k); if (b.fade > 0.01) { b.now = rule.pose(T, clock); b.was = step > 0 ? rule.pose(T, clock - step) : b.now; out.push(b); } } return out;
  }
  update(dt, clock) {
    if (this.failed || clock === this.now) return; const e = this.engine.camera.position, film = this.sf.film?.on; this.now = this.clock = clock; if (film) { this.rest(); this.gone = true; return; } // a film brings its own; once it is closed it stays loaded (film.F), but these come back
    if (abs(clock - this.looked) > 0.5) { const p = this.stood, gap = clock - this.looked; this.looked = clock; this.stood = [e.x, e.y, e.z]; this.look(e); if (this.near < WAKE) this.start(); if (this.swarm) this.close.look(this.bush, p && gap > 0 && gap < 5 ? hypot(e.x - p[0], e.y - p[1], e.z - p[2]) / gap : Infinity); } if (!this.swarm || this.near > SLEEP) { if (this.list.length + this.flying.length + this.lying.length) this.rest(); return; }
    const S = this.swarm, step = max(0, frame.uTime.value - frame.uPrevTime.value), was = this.eye; this.eye = [e.x, e.y, e.z]; if (this.gone || was && hypot(e.x - was[0], e.y - was[1], e.z - was[2]) > JUMP) { this.gone = false; this.cut = clock; this.seen.clear(); }
    if (!this.job.done) { this.job.done = this.job.next().done; if (!this.job.done) return; } if (this.count !== this.store.flowers.length + this.store.blooms.length) this.plants(); this.light(dt || step); if (this.Flight && !this.flight) { this.flight = new this.Flight(S); this.flight.light(this.hour); }
    const fresh = this.sure || clock - this.cut < CUT; this.list = this.shown(S, clock, step, fresh, CLOSE, 0.8 * (S.R ?? 14)); { const far = this.close.take(this.list, clock, clock - step); if (far.length) this.specks.draw(far); else this.specks.hide(); } if (this.flight) { this.flying = this.shown(this.flight, clock, step, fresh, 15, 30); if (this.flying.length) this.wings.draw(this.flying); else this.wings.hide(); }
    if (this.Fall) { this.fall ??= new this.Fall(S, (x, z) => this.sf.groundAt(x, z)); this.lying = this.shown(this.fall, clock, step, fresh, 1.2, 5.6); if (this.lying.length) this.loose.draw(this.lying, clock); else this.loose.hide(); } // petals fall in every light
    if (this.seen.size > 64) for (const T of this.seen.keys()) if (clock > T.end) this.seen.delete(T);
  }
}
let made = null; export const town = async sf => made ??= new Town(sf);
