// The birds of the city. A bird is something somebody moves: set() says everything about one moment, and the same words always give the same picture. Nothing in here keeps time by itself.
//   const B = await open(sf);                       once per page, after it stands. Sets sf.birds.
//   const a = B.actor({ kind: 'parrot', seed: 3 }); a.set({ … }); a.place('eye'); a.remove();
//   const F = B.flock({ kind, n, seed, path, … }); F.set(t); F.remove();      line: { … }: one behind the other (flock.js)
//   words of set() for tight places and slow air: narrow, tuck, hang, faces, perch: 0 (docs/work/birds.md)
//   B.update(dt, clock)                             once per moment, after the people have moved
//   await B.fine()                                  beforehand, for a look from less than an arm's length: has the shaders for it built
//   B.forget()                                      lets go of those pictures again (about 100 MB each), when a film is closed
//   await B.mirror({ bird: a, part: 'eye-left' })   beforehand, while nobody looks: what the city round that eye looks like, for its cornea to mirror. Also { at, out, hour, day, stop }
import { Drawn } from './draw.js';
import { Sights } from './sight.js';
import { Flock } from './flock.js';
export { KINDS } from './kinds.js';
export { LAST, MOVES, LIFT, GRIP } from './moves.js';
export { pilot, track, ring, course } from './pilot.js';

export class Birds {
  constructor(sf) { this.sf = sf; this.engine = sf.engine; this.D = new Drawn(this.engine, 400, sf); this.flocks = []; }
  actor(o) { return this.D.add(o); }
  // A crowd round a path, see flock.js. update() moves it, or call set(t) yourself and pass `own: true`.
  flock(o) { const f = new Flock(this, o); if (!o.own) this.flocks.push(f); return f; }
  // The shaders for a look from less than an arm's length. They are built by themselves when the first bird comes near; a film waits for them beforehand.
  fine() { return this.D.fine(); }
  // Takes a picture of everything round an eye, about a second on a big canvas. Then every bird within a few metres of there mirrors it, as long as the hour is about the same. bird: an actor as just set; or at: the place of an eye, out: the way it looks. hour, day: in which light, without them as it is now. The camera and the hour are put back afterwards. Resolves with null, and nothing is kept, when stop.now is set meanwhile or forget() called.
  async mirror({ bird, part = 'eye-left', at, out, ...o } = {}) { await this.D.fine(); if (o.stop?.now) return null; if (bird) { const p = bird.place(part); at = p.at; out = p.ahead; } return (this.D.sights ??= new Sights(this.sf)).take({ at, out, ...o }); }
  // Lets go of all pictures of mirror(), about 100 MB of the card each: when a film is closed. Whoever needs one again takes it again.
  forget() { this.D.forget(); }
  update(dt, clock) { for (const f of this.flocks) f.set(clock); }
}
const coming = new WeakMap(); // the city and a film may ask at the same time: there is one set of birds for a page. After a failure the next one who asks tries again
export async function open(sf) { if (sf.birds) return sf.birds; let p = coming.get(sf); if (!p) { p = (async () => { const B = new Birds(sf); await B.D.open(); return sf.birds = B; })(); coming.set(sf, p); p.catch(() => coming.delete(sf)); } return p; }
