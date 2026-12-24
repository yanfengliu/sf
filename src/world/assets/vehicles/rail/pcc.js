// PCC streetcar of the F line at four levels: near (inside and out), across the street, down the road, a coloured shape far away.
import { Mesher } from '../../../kit.js';
import { RAIL } from '../rail.facts.js';
import { skin } from './pcc.body.js';
import { front, back, lip, bumper, doorway, fittings, leaf, LEAVES } from './pcc.ends.js';
import { sides, under } from './pcc.trim.js';
import { wheel } from './bogie.js';
import { inside } from './pcc.inside.js';
import { gear, pole, ROPEUP } from './pcc.roof.js';
import { middle, away } from './pcc.far.js';
import { lightField, applyLight } from './bake.js';
import { marks } from './pcc.marks.js';
import { marks as rectangles } from '../rail.decals.js';
const pack = f => { const m = new Mesher(); f(m); return m; }, BOX = [[-1.42, 1.42], [0, 3.68], [-7.5, 7.2]]; let field = null;
// Light that bounces around in the cabin: the field only knows the first bounce
const lift = (x, y, z) => (y > 0.9 && y < 3.09 && x > -1.2 && x < 1.2 && z > -6.9 && z < 6.6 ? 2.8 : 1);
export function build(lod) {
  if (lod > 1) return { sections: [pack(m => (lod > 2 ? away(m) : middle(m, rectangles('pcc'))))], wheel: lod > 2 ? null : pack(m => wheel(m, 2)), leaves: [], pole: lod > 2 ? null : pack(m => pole(m, 2)) };
  const q = Math.min(1, lod), D = rectangles('pcc'), m = new Mesher(), L = LEAVES.map(([d, k]) => pack(leaf(d, k, q))), hang = RAIL.pcc.doors.flatMap(d => d.leaves), at = i => hang.find(l => l.leaf === i).shut;
  skin(m, q); front(m, q); back(m, q); lip(m, q); bumper(m, -1, q); bumper(m, 1, q); doorway(m, q); fittings(m, q, D); sides(m, q); gear(m, q); under(m, q); inside(m, q, { cards: [0, 1, 2, 3, 4].map(i => D['card' + i]), notices: [D.notice, D.story], exit: D.exit, rounds: D.rounds, inside: D['1050s'] }); marks(m, q, D);
  field ??= lightField([m], BOX); applyLight(m, field, { lift }); L.forEach((l, i) => applyLight(l, field, { at: at(i), lift }));
  return { sections: [m], wheel: pack(m => { wheel(m, q); for (let i = 0; i < m.count; i++) for (let k = 0; k < 3; k++) m.col[i * 4 + k] = Math.round(m.col[i * 4 + k] * 0.72); }), leaves: L, pole: pack(m => pole(m, q, { rope: ROPEUP })) };
}
