// The things on the golf courses (plan.js, lay.mjs) as copies of a few shapes (kit.js, field.js). The courses themselves lie in the ground (../ground.js).
import { Field, celled } from '../field.js';
import { things } from './expand.js';
import * as K from './kit.js';
const SHAPES = ['flag', 'mark', 'rake', 'sign', 'post'];
export function pieces() {
  const out = [];
  SHAPES.forEach((name, kind) => { for (const q of things(name)) out.push({ x: q.x, z: q.z, yaw: q.yaw, kind, seed: name === 'post' ? 1 : q.col, lift: name === 'rake' ? 0.005 : 0 }); });
  return out;
}
export function open(engine, ground) {
  const a = celled(pieces(), 64);
  return new Field(engine, { name: 'golf-things', kinds: SHAPES.map(n => [K[n](true), K[n](false)]), to: [45, 900], copies: a.copies, cells: a.cells, surface: K.SURFACE, move: K.MOVE, cast: 0, shade: 60, moves: true, ground });
}
