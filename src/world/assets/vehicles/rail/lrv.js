// LRV4 of Muni Metro at four levels. Both ends are alike, so one half is modelled and the other is the same turned round; what differs is the gear on the roof, the letter behind the number and which lamps burn.
// The light that reaches each vertex is worked out once for a half, with the first metre of the other half behind it.
import * as THREE from 'three';
import { Mesher } from '../../../kit.js';
import { RAIL } from '../rail.facts.js';
import { flanks, ring, screen, chin, coupler } from './lrv.front.js';
import { sides, letters } from './lrv.body.js';
import { leaf, plate, wells } from './lrv.doors.js';
import { wheel, bogie, belly } from './lrv.bogie.js';
import { roofA, roofB } from './lrv.roof.js';
import { joint } from './lrv.joint.js';
import { room, seats, rails, number } from './lrv.inside.js';
import { cabin } from './lrv.cab.js';
import { HALF } from './lrv.shape.js';
import { lamp } from './lrv.look.js';
import { join } from './shape.js';
import { middle as mid, away } from './lrv.far.js';
import { lightField, applyLight } from './bake.js';
import { marks as rectangles } from '../rail.decals.js';
import { cells } from './figures.js';
const pack = f => { const m = new Mesher(); f(m); return m; }, TURN = new THREE.Matrix4().makeRotationY(Math.PI), move = z => new THREE.Matrix4().makeTranslation(0, 0, z), FRONT = move(-HALF / 2), BACK = TURN.clone().multiply(FRONT), OTHER = move(2 * HALF).multiply(TURN), BOX = [[-1.44, 1.44], [0, 3.68], [-4.2, HALF + 1.1]]; let field = null;
// Light bounces between the pale walls of the cabin; the field knows only the first bounce
const lift = (x, y, z) => { const w = Math.abs(x); return w < 1.3 && y > 0.86 && y < 3.07 && z > -2.46 ? 2.5 + Math.max(0, 1.7 - y) * 2.2 : w < 1.2 && y > 0.94 && y < 2.9 && z > -3.62 && z <= -2.46 ? 1.6 : 1; };
export function build(lod) {
  if (lod > 1) return { sections: [true, false].map(lead => pack(m => join(m, pack(m => (lod > 2 ? away(m, lead) : mid(m, lead, rectangles('lrv')))), lead ? FRONT : BACK))), wheel: null, leaves: [], pole: null };
  const q = Math.min(1, lod), D = rectangles('lrv'), half = pack(m => { flanks(m, q); ring(m, q); coupler(m, q); sides(m, q, D); wells(m, q); belly(m, q); joint(m, q, D); room(m, q, D); seats(m, q, D); rails(m, q, D); cabin(m, q); });
  const ends = [true, false].map(lead => pack(m => { const d = { ...D, lrvno: cells('2087', D.lfig, lead ? D.lA : D.lB), lrvside: cells('2087', D.lfigd, lead ? D.lAd : D.lBd) }; screen(m, q, d, lead ? lamp('#ffb23a', 0.24) : lamp('#ff2414', 0.17)); chin(m, q, d, lead); letters(m, q, d); number(m, q, d); (lead ? roofA : roofB)(m, q); bogie(m, q); })), middle = pack(m => join(m, pack(m => bogie(m, q, [true, true])), move(HALF)));
  field ??= lightField([half, ends[0], middle, pack(m => join(m, half, OTHER))], BOX); for (const m of [half, ...ends, middle]) applyLight(m, field, { lift });
  const L = [0, 1, 2, 3].map(k => pack(leaf(k, q, D))).concat([0, 1, 2, 3].map(k => pack(plate(k, q)))), hang = RAIL.lrv.doors.filter(d => d.section === 0).flatMap(d => d.leaves); L.forEach((l, i) => { const [x, y, z, yaw] = hang.find(h => h.leaf === i).shut; applyLight(l, field, { at: [x, y, z + HALF / 2, yaw], lift }); });
  const A = pack(m => { for (const o of [half, ends[0], middle]) join(m, o, FRONT); }), B = pack(m => { for (const o of [half, ends[1]]) join(m, o, BACK); });
  return { sections: [A, B], wheel: pack(m => { wheel(m, q); for (let i = 0; i < m.count; i++) for (let k = 0; k < 3; k++) m.col[i * 4 + k] = Math.round(m.col[i * 4 + k] * 0.72); }), leaves: L, pole: null };
}
