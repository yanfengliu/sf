// What the other parts of the city may ask of a roof: where its terrace is and where somebody can sit, lie, stand or cook on it, where warm air comes out, where a cat may sleep and where birds like to sit. All of it follows from the record of the house, exactly as it is drawn (plan.js). Places are in the metres of the city. No three.js.
//   terraceOf(r)  → null, or { at: [x, y, z], w, d, turn, lamps, rail, places }     at: the middle of its boards, w along its x and d along its z; turn: rotation about y; lamps: a string of lamps hangs over it; rail: height of the railing above the boards
//                   places: [{ kind, x, y, z, heading, up, … }]     x, z: the middle of the hips, y: the boards, up: height of the seat (0: standing), heading: rotation about y, 0 faces -z, positive turns left, as in ../folk/crowd.js
//                   kinds: 'chair' (at a table: top, its height, edge, how far ahead of the hips it begins, table: the same number for all who sit at it), 'lounge' (a low wooden chair that leans back), 'lie' (a lounger, long 1.9, head end behind), 'open' (a chair by itself), 'view' (standing at the railing and looking out), 'grill' (standing before the grill, top .9)
//   steamOf(r)    → [{ at: [x, y, z], kind: 'flue' | 'hood', seed }]     the mouths of flues and of the fans over kitchens, for ../yards/steam.js
//   restsOf(r)    → [{ at: [x, y, z], turn, kind: 'warm' | 'edge' | 'perch', w, d }]     warm: a sunny spot beside a chimney, a skylight or a machine, for cats; edge: the cap of a parapet, perch: the top of a chimney, a dish or an aerial, for birds
import { KINDS } from './kinds.js'; import { planOf } from './plan.js'; import { mouths, placed } from './block.js';

const known = new WeakMap(), plan = r => { let P = known.get(r); if (!P) known.set(r, P = planOf(r)); return P; }, KIND = { cook: 'grill', stand: 'view', lie: 'lie' };
export function terraceOf(r) {
  const P = plan(r), D = P.decks[0]; if (!D) return null; const at = placed(r), T = P.things.find(t => t.name === 'deck_table' && t.piece && !t.step);
  return { at: at(D.u, D.v, D.y), w: D.w, d: D.d, turn: r.a, lamps: D.lamps, rail: 1.06, places: P.spots.map(s => { const [x, y, z] = at(s.u, s.v, s.y), kind = KIND[s.kind] ?? (s.at === 'table' ? 'chair' : s.at === 'view' ? 'lounge' : 'open'); return { kind, x, y, z, heading: r.a + s.a, up: s.seat ?? 0, ...(kind === 'chair' ? { top: 0.74, edge: 0.32, table: T ? 1 : 0 } : kind === 'grill' ? { top: 0.9, edge: 0.42 } : kind === 'lie' ? { long: 1.9 } : {}) }; }) };
}
export const steamOf = r => mouths(r, plan(r)); // those of a whole block come with it as its field steam, see sf.roofs.blocks
export function restsOf(r) {
  const P = plan(r), at = placed(r), F = P.floor, out = []; if (!F) return out; const south = [-Math.sin(r.a), Math.cos(r.a)]; // towards the south in the axes of the house
  for (const t of P.things) { const K = KINDS[t.k], h = K.h * t.s[1]; if (/chimney|light|machine|hatch/.test(K.group) && !t.piece && !t.lean) { const e = Math.abs(south[0]) * t.q.hw + Math.abs(south[1]) * t.q.hd + 0.32, u = t.u + south[0] * e, v = t.v + south[1] * e; if (F.level(u, v) !== null) out.push({ at: at(u, v, t.y), turn: r.a, kind: 'warm', w: 0.6, d: 0.6 }); } if (/chimney|aerial|dish/.test(K.group)) out.push({ at: at(t.u, t.v, t.y + h), turn: r.a + t.a, kind: 'perch', w: t.q.hw * 2, d: t.q.hd * 2 }); }
  for (const e of F.edges) if (/[foa]/.test(e.k) && e.k !== 'wall' && e.L > 2 && e.over < 1.3 && e.over > 0) { const p = F.by(e, e.L / 2, 0.08); out.push({ at: at(p[0], p[1], e.y + e.over), turn: r.a + Math.atan2(-e.t[1], e.t[0]), kind: 'edge', w: e.L, d: 0.2 }); } return out;
}
