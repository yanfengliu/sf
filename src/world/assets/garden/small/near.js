// The bees right before one's eyes, for ./town.js. Whoever stands before a hydrangea or strolls past it sees them with shell, fur and wings (./bee/draw.js), with their feet on the petals, and the flower heads with every petal (./blooms.js). All of that is large and is fetched only then; when nobody has been near for two minutes it goes again.
//   const n = new Near(town)
//   n.look(d, pace)          now and then: metres from the eye to the next hydrangea, metres a second the eye moves
//   n.take(list, clock, was) those of the bees of this picture that ./bee/specks.js still has to draw; the others are drawn here. was: the second of the last picture
//   n.rest()                 nobody is here
// A bee is the same one from near and from afar: where it is, ./swarm.js says; ./bee/act.js moves its legs, and for every flower on its way there is one act. What has to be looked for on a flower, the spots for six feet, is found beforehand, a little in every picture. In the air both hold themselves alike; on a flower the bee from afar glides within half a second to where the one from near stands, and only then do they change places.
import { frame } from '../../../../engine/materials.js';
import { flat, slerp } from './bee/axes.js';
import { add } from '../math.js';

const { max, min, tan, PI } = Math, HERE = 2.6, SLOW = 1.6, AWAY = 45, KEEP = 120e3, SHOW = [1.15, 1.35], SOON = 2.6, MOST = 3, WORK = 0.5, GLIDE = 0.5; // metres to a bush, metres a second; metres and milliseconds after which all goes; metres from a normal lens at which a bee is drawn here and until which it stays; from where on it is prepared; how many at once; milliseconds a picture for looking; seconds
const mix = (a, b, k) => a.map((x, i) => x + (b[i] - x) * k);
export class Near {
  constructor(town) { this.town = town; this.slow = 0; this.again = 0; this.last = 0; this.acts = new Map(); this.shown = new Set(); }
  get small() { return this.got && !this.got.over ? this.got : null; }
  look(d, pace) {
    const t = performance.now(); if (d < AWAY) this.last = t; if (d < HERE && pace < SLOW) { if (++this.slow > 2) this.fetch(); } else this.slow = 0; if (this.small && t - this.last > KEEP) { this.rest(); this.got = null; this.back(); }
  }
  fetch() {
    if (this.small || performance.now() < this.again) return this.asked; return this.asked ??= (async () => { try { const { borrow, giveBack } = await import('../small.js'), { Act } = await import('./bee/act.js'), s = await borrow(this.town.sf); this.Act = Act; this.back = giveBack; if (!s.film && !this.town.sure) for (const p of [s.blooms, s.foliage]) p.since = frame.uTime.value; this.acts.clear(); this.got = s; } catch (err) { this.again = performance.now() + 60e3; console.error('[sf] flowers from near', err); } finally { this.asked = null; } })();
  }
  // Which flower of its way a bee is busy with: up to the middle of the flight to the next
  stop(T, t) { let i = 0; while (i < T.stops.length - 1 && t > (T.stops[i].until + T.stops[i + 1].from) / 2) i++; return i; }
  act(T, i) {
    let L = this.acts.get(T); if (!L) this.acts.set(T, L = []); return L[i] ??= (() => { const s = T.stops[i], head = !!s.low, act = new this.Act(this.small.blooms, { kind: T.kind, seed: T.seed % 9973, load: T.load, later: true, sky: t => this.town.swarm.pose(T, t), sit: { at: s.p, normal: s.n, ahead: head ? flat(add(s.p, s.low, -1), s.n) : s.y, from: s.from, until: s.until, wide: head ? 0 : s.b.plant.name === 'lavender' ? 0.5 : 0.9 } }); return { act, job: act.ready(), done: false, since: null, last: null, it: null }; })();
  }
  take(list, clock, was = clock) {
    if (!this.small) { if (this.shown.size) this.rest(); return list; } const cam = this.town.engine.camera, sure = this.town.sure, k = min(1.6, tan(cam.fov * PI / 360) / tan(25 * PI / 180)), far = [], now = new Set(), jobs = []; let many = 0;
    for (const b of list) {
      const d = b.d * k, T = b.trip; if (d > SOON || many >= MOST) { far.push(b); continue; } many++; const i = this.stop(T, clock), a = this.act(T, i), s = T.stops[i]; for (const q of [a, i + 1 < T.stops.length && clock > s.until - 3 ? this.act(T, i + 1) : null]) if (q && !q.done) jobs.push(q); if (sure) this.work(jobs, Infinity); if (!a.done) { far.push(b); continue; }
      const on = t => t > s.from - 0.1 && t < s.until + 0.1, x = { t: clock, q: a.act.at(clock) }, y = a.last?.t === was ? a.last : { t: was, q: was === clock ? x.q : a.act.at(was) }; a.last = x; a.since ??= sure || !on(clock) ? -1e9 : clock; const w = max(0, min(1, (clock - a.since) / GLIDE)), g = w * w * (3 - 2 * w);
      if (g < 1 || b.fade < 1 || d > SHOW[this.shown.has(a) || this.was?.has(T) ? 1 : 0]) { if (x.q && y.q) { b.now = g < 1 ? { ...b.now, C: mix(b.now.C, x.q.C, g), A: slerp(b.now.A, x.q.A, g) } : { ...b.now, C: x.q.C, A: x.q.A }; b.was = g < 1 ? { ...b.was, C: mix(b.was.C, y.q.C, g), A: slerp(b.was.A, y.q.A, g) } : { ...b.was, C: y.q.C, A: y.q.A }; } far.push(b); continue; }
      a.it ??= this.small.bees.add(a.act); a.it.set(clock); a.it.known = x; a.it.last = y; a.trip = T; now.add(a);
    }
    for (const a of this.shown) if (!now.has(a)) { a.it.remove(); a.it = null; a.act.push(); } /* the flower still feels it */ this.shown = now; this.was = new Set([...now].map(a => a.trip)); this.work(jobs, WORK);
    if (this.acts.size > 8) for (const T of this.acts.keys()) if (clock > T.end || clock < T.begin - 1) this.drop(T); return far;
  }
  work(jobs, ms) { const t0 = performance.now(); for (const a of jobs) while (!a.done) { if (a.done = a.job.next().done) this.small.dries(a.act, a.act.until); if (performance.now() - t0 > ms) return; } }
  drop(T) { for (const a of this.acts.get(T)) if (a) { a.act.leave(); this.small?.dew.dry(a.act); } this.acts.delete(T); }
  rest() { for (const a of this.shown) a.it?.remove(); this.shown = new Set(); this.was = null; for (const T of [...this.acts.keys()]) this.drop(T); }
}
