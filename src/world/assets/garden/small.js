// The smallest things of the city: bees at work, dew, petals that fall, a butterfly, and the two places where the wild parrots sleep (../trees/perch.js, ../trees/roost.js).
//   const small = await open(sf, 'garden')  once the page stands, never before its first picture. 'garden', 'perch', 'roost': only what is named is fetched, several at once if you like, and everything if nothing is named. Everybody gets the same one, and what could not be fetched is asked for again by the next
//   await close()                         all of it out of the city and off the graphics card, as soon as it stands: when a film is over. Who opens later gets new ones
//                                         A cast on its way does not hear at once that its film has been closed. It may ask for the next part only then: open() turns it away with an error as long as no film is on, for nobody would close again what it opened
//   const small = await borrow(sf)        the garden alone, for ./small/near.js: somebody stands before the flowers. giveBack() closes it again unless a film has asked for it as well
//   small.update(dt, clock)               once a picture; clock is the city's clock (sf.clock)
//   small.perch, small.roost              the branch by Coit Tower and the bare top of the poplar by the Embarcadero (../trees/roost.js): seat(s, clock), birds([…]), see there
//   small.flower({ at, clear })           the flower head round that place: frame(clock) -> { at, ahead, up }, the place itself as the wind carries it, in the axes of the city. clear: [[x, y, z], …], a way of a camera from which leaves and leafy shoots are kept away. remove() puts them back
//   small.bee({ seed, load, path, sit })  a bee that does as it is told: set(clock) once a picture, at(clock), remove(), which gives the petal its dew back. See ./small/bee/act.js
//   small.stage({ flower: [x, y, z], bee: seed, land, stay, kind })   one bee that comes down on the head nearest to that place and touches it at exactly that second of the city's clock (./small/bee/visit.js); the next one takes its place. null where no head stands
//   small.frame('bee')                    that bee in this picture: { at, ahead, up }, right after update; null while it is not there
// Everything is worked out from the clock and a chance number, nothing remembers the picture before.
import { openPerch } from '../trees/perch.js';
import { openThread } from '../trees/perch/thread.js';
import { openRoost } from '../trees/roost.js';
import { frame } from '../../../engine/materials.js';
import { store } from './store.js';
import { openBlooms } from './small/blooms.js';
import { openFoliage } from './small/foliage.js';
import { openBees } from './small/bee/draw.js';
import { visit } from './small/bee/visit.js';
import { openDew } from './small/dew.js';
import { openLeafDew } from './small/leafdew.js';

// What there is to open. One thing at a time is remembered, so that after a failure only that is fetched again
const PARTS = {
  perch: async s => { s.perch = await s.get('perch', () => openPerch(s.engine)); s.thread = await s.get('thread', () => openThread(s.engine, s.perch, s.sf)); },
  roost: async s => { s.roost = await s.get('roost', () => openRoost(s.engine, s.sf)); },
  garden: async s => {
    const e = s.engine, S = store(e); [s.blooms, s.foliage] = await Promise.all([s.get('blooms', () => openBlooms(e, S)), s.get('foliage', () => openFoliage(e, S))]);
    [s.bees, s.dew] = await Promise.all([s.get('bees', () => openBees(e, s.blooms)), s.get('dew', () => openDew(e, s.blooms, s.sf))]); s.wet = await s.get('wet', () => openLeafDew(e, s.foliage, s.blooms, s.dew, s.sf));
  },
};
export class Small {
  constructor(sf) { this.sf = sf; this.engine = sf.engine; this.ways = new Map(); this.made = new Map(); this.asked = []; }
  get(name, make) { let p = this.made.get(name); if (!p) { this.made.set(name, p = make()); p.catch(() => { if (this.made.get(name) === p) this.made.delete(name); }); } return p; }
  open(...parts) { const p = Promise.all((parts.length ? parts : Object.keys(PARTS)).map(async k => { if (!PARTS[k]) throw new Error(`small life has no part "${k}"`); await PARTS[k](this); })).then(() => this); this.asked.push(p.catch(() => null)); return p; }
  async leave() { this.over = true; for (const p of this.asked) await p; for (const p of this.made.values()) (await p.catch(() => null))?.leave(); this.made.clear(); }
  flower({ at, clear = null }) { const B = this.blooms, h = B.round(at, 0.3)[0]?.[1], who = {}; if (clear) { this.ways.set(who, clear); this.free(); } return { head: h, remove: () => { if (this.ways.delete(who)) this.free(); }, frame: t => { const w = h ? B.sway(h, t) : [0, 0, 0]; return { at: [at[0] + w[0], at[1] + w[1], at[2] + w[2]], ahead: [0, 0, -1], up: [0, 1, 0] }; } }; }
  free() { this.foliage.clear(this.ways.size ? [...this.ways.values()] : null, 0.1); this.blooms.gone = this.foliage.gone; } // leaves stand aside for the ways that are asked for now, and for no other
  bee(o) { const b = this.bees.add(o), off = b.remove; this.dries(b.act); b.remove = () => { off(); this.dew.dry(b.act); }; return b; }
  dries(a, to = Infinity) { if (a.seat?.head) this.dew.dry(a, a.seat.head, [a.up, a.down].flatMap(w => w ? [0.15, 0.55, 1].map(s => w.body(w.end * s).C) : []), 0.0062 * a.k, a.landed, to); } // no dew where it walks
  stage({ flower, bee = 1, land, ...more }) { this.staged?.remove(); const v = visit(this.blooms, { flower, seed: bee, land, sun: frame.uSunDir.value.toArray(), ...more }); return this.staged = v && this.bee(v); }
  frame(who) { return who === 'bee' && this.staged ? this.staged.at(this.clock) : null; }
  update(dt, clock) { this.clock = clock; this.staged?.set(clock); }
}
let now = null; const mine = sf => now ??= new Small(sf), over = sf => sf.film && !sf.film.on; // on the page of a visitor who has never called for a film, and on the stage page, there is no sf.film: they open and close as they like
export const open = async (sf, ...parts) => { if (over(sf)) throw new Error(`the film that asks for ${parts.join(', ') || 'small life'} has been closed`); const s = mine(sf); s.film = true; await s.open(...parts); for (const p of [s.blooms, s.foliage]) if (p) p.since = undefined; return s; }, close = async () => { const s = now; now = null; await s?.leave(); };
export const borrow = sf => mine(sf).open('garden'), giveBack = () => now && !now.film ? close() : null;
