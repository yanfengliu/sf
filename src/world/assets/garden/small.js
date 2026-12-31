// The smallest things of the city: bees at work, dew, petals that fall, a butterfly, and the branch the wild parrots sleep on (../trees/perch.js).
//   const small = await open(sf)          once the page stands, never before its first picture
//   small.update(dt, clock)               once a picture; clock is the city's clock (sf.clock)
//   small.perch                           the branch, see there
//   small.flower({ at, clear })           the flower head round that place: frame(clock) -> { at, ahead, up }, the place itself as the wind carries it, in the axes of the city. clear: [[x, y, z], …], a way of a camera from which single leaves are kept away
//   small.bee({ seed, load, path, sit })  a bee that does as it is told: set(clock) once a picture, at(clock), remove(). See ./small/bee/act.js
// Everything is worked out from the clock and a chance number, nothing remembers the picture before.
import { openPerch } from '../trees/perch.js';
import { store } from './store.js';
import { openBlooms } from './small/blooms.js';
import { openBees } from './small/bee/draw.js';

class Small {
  constructor(sf) { this.sf = sf; this.engine = sf.engine; }
  async open() { [this.perch, this.blooms] = await Promise.all([openPerch(this.engine), openBlooms(this.engine, store(this.engine))]); this.bees = await openBees(this.engine, this.blooms); return this; }
  flower({ at, clear = null }) { const B = this.blooms, h = B.round(at, 0.3)[0]?.[1]; if (clear) B.clear(clear, 0.1); return { head: h, frame: t => { const w = h ? B.sway(h, t) : [0, 0, 0]; return { at: [at[0] + w[0], at[1] + w[1], at[2] + w[2]], ahead: [0, 0, -1], up: [0, 1, 0] }; } }; }
  bee(o) { return this.bees.add(o); }
  update(dt, clock) { this.clock = clock; }
}
let made = null; export const open = sf => made ??= new Small(sf).open();
