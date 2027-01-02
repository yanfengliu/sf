// The playgrounds that had nothing on them (plan.js, lay.mjs): their pieces and fences as copies of a few shapes (kit.js, field.js). The floors lie in the ground (ground.js).
import { Field, celled } from '../field.js';
import { grounds } from './plan.js';
import { KIND, unpack, panels } from './expand.js';
import * as K from './kit.js';
const SHAPES = [...KIND, 'seat', 'fence', 'gate'];
export function pieces() {
  const out = [];
  grounds.forEach((packed, g) => {
    const { ring, items, skip, gate } = unpack(packed, g);
    for (const [kind, x, z, yaw, seed] of items) {
      out.push({ x, z, yaw, seed, kind });
      const name = KIND[kind]; if (name !== 'swings2' && name !== 'swings1') continue; const c = Math.cos(yaw), s = Math.sin(yaw);
      for (const bay of name === 'swings2' ? [-1.6, 1.6] : [0]) for (const e of [-0.7, 0.7]) { const u = bay + e; out.push({ x: x + u * c, z: z - u * s, yaw, seed: (seed + u * 0.173 + 1) % 1, kind: SHAPES.indexOf('seat') }); }
    }
    panels(ring).forEach(([x, z, yaw, half], i) => { if (!skip.includes(i)) out.push({ x, z, yaw, seed: half, kind: SHAPES.indexOf(i === gate ? 'gate' : 'fence') }); });
  });
  return out;
}
export function open(engine, ground) {
  const a = celled(pieces(), 48);
  return new Field(engine, { name: 'playground-pieces', kinds: SHAPES.map(n => [K[n](true), K[n](false)]), to: [55, 430], copies: a.copies, cells: a.cells, surface: K.SURFACE, move: K.MOVE, cast: 0, shade: 45, moves: true, ground });
}
