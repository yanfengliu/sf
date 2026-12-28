// Skeletons and clips shared by the walking tests. No renderer needed.
import fs from 'node:fs';
import { unpack } from '../bake/pack.mjs';
import { Crowd } from '../../src/world/assets/folk/crowd.js';
import { Clips } from '../../src/world/assets/folk/motion.js';
import { Acts, sizes } from '../../src/world/assets/folk/act/index.js';
import { I } from '../../src/world/assets/folk/pose.js';

const file = n => unpack(fs.readFileSync('public/world/folk/' + n + '.bin'));
const items = await file('cast'), moves = new Clips((await file('moves'))[0]), [later] = await file('moves2');
moves.join(new Clips(later));
for (const it of items) it.shape ??= Object.fromEntries(it.shapes.map((s, i) => [s.name, i]));
const people = items.map((it, k) => ({ it, k, id: it.id }));
const C = Reflect.construct(Object.getPrototypeOf(Crowd), [], Crowd);
const noop = () => {};
Object.assign(C, { A: { people, by: Object.fromEntries(people.map(p => [p.id, p])), things: {} }, M: moves, engine: { camera: { position: { x: 0, y: 1.6, z: 3 } } }, stands: [], walkers: [], riders: [], n: 0, free: [], draw: { list: [], room: noop } });
C.acts = new Acts(C, sizes(later), true);

function sole(b, s, part, matrix, off) {
  const g = b.foot[s], j = part ? I.toe[s] : I.foot[s], k = part === 2 ? g.tip : part === 1 ? 0 : -g.heel;
  const x = b.b[j * 3] + g.f[0] * k / b.k, y = b.b[j * 3 + 1] - (part ? g.th : g.h) / b.k, z = b.b[j * 3 + 2] + g.f[2] * k / b.k;
  const at = q => matrix[q] * x + matrix[q+1] * y + matrix[q+2] * z + matrix[q+3];
  off += j*12;
  return [at(off),at(off+4),at(off+8)];
}

export { C, items, people, noop, sole };
