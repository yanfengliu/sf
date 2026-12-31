// The smallest things of the city: bees at work, dew, petals that fall, a butterfly, and the two places where the wild parrots sleep (../trees/perch.js, ../trees/roost.js).
//   const small = await open(sf)          once the page stands, never before its first picture
//   small.update(dt, clock)               once a picture; clock is the city's clock (sf.clock)
//   small.perch, small.roost              the branch by Coit Tower and the bare top of the poplar by the Embarcadero (../trees/roost.js): seat(s, clock), birds([…]), see there
//   small.flower({ at, clear })           the flower head round that place: frame(clock) -> { at, ahead, up }, the place itself as the wind carries it, in the axes of the city. clear: [[x, y, z], …], a way of a camera from which leaves and leafy shoots are kept away. remove() puts them back
//   small.bee({ seed, load, path, sit })  a bee that does as it is told: set(clock) once a picture, at(clock), remove(), which gives the petal its dew back. See ./small/bee/act.js
// Everything is worked out from the clock and a chance number, nothing remembers the picture before.
import { openPerch } from '../trees/perch.js';
import { openRoost } from '../trees/roost.js';
import { store } from './store.js';
import { openBlooms } from './small/blooms.js';
import { openFoliage } from './small/foliage.js';
import { openBees } from './small/bee/draw.js';
import { openDew } from './small/dew.js';

export class Small {
  constructor(sf) { this.sf = sf; this.engine = sf.engine; this.ways = new Map(); }
  async open() { const e = this.engine; [this.perch, this.roost, this.blooms, this.foliage] = await Promise.all([openPerch(e), openRoost(e, this.sf), openBlooms(e, store(e)), openFoliage(e, store(e))]); [this.bees, this.dew] = await Promise.all([openBees(e, this.blooms), openDew(e, this.blooms, this.sf)]); return this; }
  flower({ at, clear = null }) { const B = this.blooms, h = B.round(at, 0.3)[0]?.[1], who = {}; if (clear) { this.ways.set(who, clear); this.free(); } return { head: h, remove: () => { if (this.ways.delete(who)) this.free(); }, frame: t => { const w = h ? B.sway(h, t) : [0, 0, 0]; return { at: [at[0] + w[0], at[1] + w[1], at[2] + w[2]], ahead: [0, 0, -1], up: [0, 1, 0] }; } }; }
  free() { this.foliage.clear(this.ways.size ? [...this.ways.values()] : null, 0.1); this.blooms.gone = this.foliage.gone; } // leaves stand aside for the ways that are asked for now, and for no other
  bee(o) { const b = this.bees.add(o), a = b.act, off = b.remove; if (a.seat) { this.dew.dry(b, a.seat.head, [0.15, 0.55, 1].map(s => a.body(a.end * s).C), 0.0062 * a.k); b.remove = () => { off(); this.dew.dry(b); }; } return b; } // no dew where it walks
  update(dt, clock) { this.clock = clock; }
}
let made = null; export const open = sf => made ??= new Small(sf).open();
