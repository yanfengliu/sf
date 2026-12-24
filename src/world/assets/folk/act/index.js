// Everything people do beyond standing, talking, sitting and walking. The crowd loads this after the first picture, once somebody needs it (crowd.more): the table of poses, further captured clips, the things in people's hands.
//   crowd.addStanding({ clip: 'eat', on: { table: .74, reach: .38 }, … })      crowd.addWalker({ gait: 'jog', path })      names: ../poses.js
// Each act is one entry { body, make(me), at(me, S, st, t, time) }: make works out what one person needs (its own course of strokes, from its number), at sketches the moment t into S (solve.js). No state in between:
// the same person and time always give the same pose, so any frame can be drawn by itself.
import { load } from '../../../load.js'; import { Clips } from '../motion.js'; import { DOING, Reel, SITS } from '../reel.js'; import { POSES, shown } from '../poses.js'; import { Body, stand } from './solve.js'; import { setOff, link, GAITS } from './gait.js'; import { Kit } from './kit.js'; import { limbs } from './limbs.js';
import * as table from './table.js';
export const ACTS = { ...table.ACTS }, LOADS = {};
const NEEDS = new Set(['aged', 'cane', 'toddle', 'romp', 'jog', 'run', 'brisk', 'handinhand']); void NEEDS;
export class Acts {
  constructor(crowd, all = false) { this.C = crowd; this.all = all; } // all: also what is not marked as made (for the review stage)
  name(n) { return this.all && POSES[n] && (ACTS[n] || GAITS[n] || LOADS[n]) ? n : shown(n); }
  // Sizes of a body that a pose wants to know (surfaces of belly, thighs, mouth): measured from the figure when it was packed.
  fits(p) { return p.v.fit ??= measure(p.v.it); }
  still(p, time, out, o) {
    let b = p.body; if (!b || b.name0 !== p.clip) { const n = this.name(p.clip), def = ACTS[n]; if (!def) { if (n === p.clip) { p.clip = 'idle'; } else { p.clip = n; p.sits = SITS.has(n); } if (!DOING[p.clip]) p.clip = 'idle'; p.reel = new Reel(this.C.M, p.clip, p.v.it.sex, p.seed); return false; } b = p.body = new Body(this.C, p, def, n, { ...POSES[n]?.on, ...p.on }); b.name0 = p.clip; p.sits = def.body === 'sit'; }
    b.pose(time, out, o); return true;
  }
  // Somebody who walks: gives them the gait and the load they asked for.
  join(p) { limbs(p.b); const q = p.ask; if (!q) return; const g = q.gait ? this.name(q.gait) : null; if (g && GAITS[g]) setOff(this.C, p, g, q); const c = q.carry ? this.name(q.carry) : null; if (c && LOADS[c]) { p.load = LOADS[c](this.C, p, q); p.carry = null; } else p.carry = c && c !== 'walk' ? HELD[c] ?? c : null; if (q.mate) this.link(q.mate, p, q.side); }
  // Arms and things of somebody who walks, once legs and trunk are done.
  after(p, b, L, s, time, at, yaw) { stand(at.x, at.y, at.z, yaw); p.go?.after?.(this.C, p, b, L, s, time, at); if (p.load) { stand(at.x, at.y, at.z, yaw); p.load.after(this.C, p, b, L, s, time, at); } if (p.clasp) { stand(at.x, at.y, at.z, yaw); p.clasp.after(this.C, p, b, L, s, time); } }
  link(a, b, side) { link(this.C, a, b, side); }
}
const HELD = { drink: 'cup', bag: 'bag', phone: 'text', 'text-walk': 'text-walk' };
// Until the figures bring measured surfaces: girth and height give them well enough.
function measure(it) { const g = it.girth ?? .19, h = it.H, fem = it.sex === 'f', k = h / 1.75; return { belly: (it.child ? .125 : fem ? .10 + (g - .17) * .6 : .13 + clamp01((g - .185) / .04) * .08) * (it.child ? h / 1.43 : 1), back: (it.child ? .095 : .145) * k, thigh: it.child ? .092 * h / 1.43 : fem ? .095 : .105 + clamp01((g - .185) / .04) * .03, mouth: it.child ? [0, .028, .085] : fem ? [0, .035, .099] : [0, .038, .106] }; }
const clamp01 = x => x < 0 ? 0 : x > 1 ? 1 : x;
export async function open(crowd) { const [head] = await load('folk/moves2.bin'); crowd.M.join(new Clips(head)); const a = new Acts(crowd, crowd.all); a.kit = new Kit(crowd.engine, crowd); return a; }
