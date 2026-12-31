// The birds of the city. A bird is something somebody moves: set() says everything about one moment, and the same words always give the same picture. Nothing in here keeps time by itself.
//   const B = await open(sf);                       once per page, after it stands. Sets sf.birds.
//   const a = B.actor({ kind: 'parrot', seed: 3 }); a.set({ … }); a.place('eye'); a.remove();
//   const F = B.flock({ kind, n, seed, path, … }); F.set(t); F.remove();
//   B.update(dt, clock)                             once per moment, after the people have moved
import { Drawn } from './draw.js';
import { Flock } from './flock.js';
export { KINDS } from './kinds.js';
export { LAST, MOVES, LIFT, GRIP } from './moves.js';
export { pilot, track, ring, course } from './pilot.js';

export class Birds {
  constructor(sf) { this.sf = sf; this.engine = sf.engine; this.D = new Drawn(this.engine); this.flocks = []; }
  actor(o) { return this.D.add(o); }
  // A crowd round a path, see flock.js. update() moves it, or call set(t) yourself and pass `own: true`.
  flock(o) { const f = new Flock(this, o); if (!o.own) this.flocks.push(f); return f; }
  update(dt, clock) { for (const f of this.flocks) f.set(clock); }
}
export async function open(sf) { if (sf.birds) return sf.birds; const B = new Birds(sf); await B.D.open(); return sf.birds = B; }
