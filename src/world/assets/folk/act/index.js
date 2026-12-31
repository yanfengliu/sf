// Everything people do beyond standing, talking, sitting and walking. The crowd loads this after the first picture, once somebody needs it (crowd.more): the table of poses, further captured clips, the things in people's hands.
//   crowd.addStanding({ clip: 'eat', on: { table: .74, reach: .38 }, … })      crowd.addWalker({ gait: 'jog', path })      names: ../poses.js
// Each act is one entry { body, make(me), at(me, S, st, t, time) }: make works out what one person needs (its own course of strokes, from its number), at sketches the moment t into S (solve.js). No state in between:
// the same person and time always give the same pose, so any frame can be drawn by itself.
import { load } from '../../../load.js'; import { Clips } from '../motion.js'; import { DOING, Reel, SITS } from '../reel.js'; import { POSES, shown } from '../poses.js'; import { Body, stand } from './solve.js'; import { setOff, link, GAITS } from './gait.js'; import { Kit } from './kit.js'; import { limbs } from './limbs.js'; import { outline } from './touch.js';
import * as table from './table.js'; import * as desk from './desk.js'; import * as sofa from './sofa.js'; import * as lounge from './lounge.js'; import * as ground from './ground.js'; import * as lunch from './lunch.js'; import * as low from './low.js'; import * as garden from './garden.js'; import * as toys from './toys.js'; import * as pet from './pet.js'; import * as yoga from './yoga.js'; import * as lying from './lying.js'; import * as wheels from './wheels.js'; import * as riding from './riding.js'; import * as work from './work.js'; import * as lever from './lever.js'; import * as marvel from './marvel.js'; import * as kitchen from './kitchen.js'; import * as study from './study.js'; import * as linen from './linen.js'; import * as painter from './painter.js'; import * as counter from './counter.js'; import * as rider from './rider.js'; import * as carry from './carry.js'; import * as push from './push.js'; import * as ropes from './ropes.js'; import * as lean from './lean.js'; import * as play from './play.js'; import * as street from './street.js'; import * as field from './field.js';
export const ACTS = { ...table.ACTS, ...desk.ACTS, ...sofa.ACTS, ...lounge.ACTS, ...marvel.ACTS, ...ground.ACTS, ...lunch.ACTS, ...low.ACTS, ...garden.ACTS, ...toys.ACTS, ...pet.ACTS, ...yoga.ACTS, ...lying.ACTS, ...wheels.ACTS, ...riding.ACTS, ...work.ACTS, ...lever.ACTS, ...kitchen.ACTS, ...study.ACTS, ...linen.ACTS, ...painter.ACTS, ...counter.ACTS, ...rider.ACTS, ...lean.ACTS, ...play.ACTS, ...street.ACTS, ...field.ACTS }, LOADS = { ...carry.LOADS, ...push.LOADS, ...ropes.LOADS };
export class Acts {
  constructor(crowd, sizes = {}, all = false) { this.C = crowd; this.sizes = sizes; this.all = all; } // sizes: how thick everybody is (tools/bake/folk/moves.mjs, fits). all: also what is not marked as made (for the review stage)
  name(n) { return this.all && POSES[n] && (ACTS[n] || GAITS[n] || LOADS[n]) ? n : shown(n); }
  // Sizes of a body that a pose wants to know, in metres as big as this person is.
  fits(p) { const f = this.sizes[p.v.it.id], k = p.b.k, by = x => typeof x === 'number' ? x * k : x.map(by), o = {}; for (const n in f) if (n !== 'O') o[n] = by(f[n]); o.belly = Math.max(...o.F.slice(1, 5)); return o; }
  outline(p) { return outline(p, this.sizes, this.C.A.by); }
  still(p, time, out, o) { const b = this.ready(p); if (!b) return false; const d = time - b.then; b.then = time; if (p.far > 50 || d > 1 && p.far > 20) b.cold = true; if (d > 0 && d < .2) b.ahead(time); b.pose(time, out, o); return true; }
  // The plan of somebody's act, made when it is first needed (some milliseconds; with `until`, a moment as performance.now() counts, only a part of it: undefined as long as it isn't done). null: the crowd shows them itself.
  ready(p, until) {
    let b = p.body; if (!b || b.name0 !== p.clip) { const n = this.name(p.clip), def = ACTS[n]; if (!def) { if (n === p.clip) { p.clip = 'idle'; } else { p.clip = n; p.sits = SITS.has(n); } if (!DOING[p.clip]) p.clip = 'idle'; p.reel = new Reel(this.C.M, p.clip, p.v.it.sex, p.seed); return null; } b = p.body = new Body(this.C, p, def, n, { ...POSES[n]?.on, ...p.on }); b.name0 = p.clip; p.sits = def.body === 'sit'; }
    if (b.plan && !b.work(until)) return undefined; return b;
  }
  // Somebody is told to do what they do already, with other numbers. If these are such that the act reads anew in every picture (live: their names), it goes on without a new plan and nobody passes over into anything. True if that is so.
  goesOn(p, o) { const b = p.body, live = b?.def.live; if (!live || b.name0 !== o.clip || Object.keys(o).some(n => n !== 'clip' && n !== 'on')) return false; const on = { ...POSES[b.name]?.on, ...o.on }; for (const n of new Set([...Object.keys(on), ...Object.keys(b.on)])) if (on[n] !== b.on[n] && !live.includes(n)) return false; p.on = o.on; b.on = on; return true; }
  body(clip) { const n = this.name(clip); return ACTS[n]?.body ?? (SITS.has(n) ? 'sit' : 'stand'); }
  // Somebody whose turn it is: the plan, and the elbows of the first moments, as far as that gets until a certain moment. True once they can begin. Who lies or rides has nobody to stand in for them and is not seen before that.
  prepare(p, time, until) { const b = this.ready(p, until); if (b === undefined) return false; if (b) { if (!b.warm(time, until)) return false; b.cold = p.far > 45; } return true; }
  // Somebody who walks: gives them the gait and the load they asked for.
  join(p) { limbs(p.b); const q = p.ask; if (!q) return; const g = q.gait ? this.name(q.gait) : null; if (g && GAITS[g]) setOff(this.C, p, g, q); const c = q.carry ? this.name(q.carry) : null; if (c && LOADS[c]) { p.load = LOADS[c](this.C, p, q); p.carry = null; } else p.carry = c && c !== 'walk' ? HELD[c] ?? c : null; if (q.mate) this.link(q.mate, p, q.side); }
  // Arms and things of somebody who walks, once legs and trunk are done.
  after(p, b, L, s, time, at, yaw) { stand(at.x, at.y, at.z, yaw); p.go?.after?.(this.C, p, b, L, s, time, at); if (p.load) { stand(at.x, at.y, at.z, yaw); p.load.after(this.C, p, b, L, s, time, at); } if (p.clasp) { stand(at.x, at.y, at.z, yaw); p.clasp.after(this.C, p, b, L, s, time); } }
  link(a, b, side) { link(this.C, a, b, side); }
}
const HELD = { drink: 'cup', bag: 'bag', phone: 'text', 'text-walk': 'text-walk' };
// What moves2.bin says about bodies: how thick they are, and their outline points (touch.js).
export const sizes = head => { head.fits.points = head.data.O?.array; return head.fits; };
export async function open(crowd) { const [head] = await load('folk/moves2.bin'); crowd.M.join(new Clips(head)); const a = new Acts(crowd, sizes(head), crowd.all); a.kit = new Kit(crowd.engine, crowd); return a; }
