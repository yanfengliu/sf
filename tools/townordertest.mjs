// node tools/townordertest.mjs
import assert from 'node:assert/strict';
import { Mass, PIECE, cornersOf } from '../src/world/town/massing.js';

// Include every wall, high bits of the house and height fields, a pitched
// roof and a flat lid. Start tiny so both old growth boundaries are crossed.
const old = new Mass(2), part = new Mass(2, false);
old.idx = new Uint32Array(8);
for (const m of [old, part]) {
  m.quads = new Uint32Array(8);
  const a = [2, 3], b = [7, 3], c = [7, 8];
  for (const h of [0, 1, 262143]) for (const k of Object.values(PIECE)) {
    if (k === PIECE.ROOF || k === PIECE.LID) m.tri(h, a, b, c, 220, k, 1);
    else m.wall(h, a, b, 5, 0, 5, 210, 215, 220, k);
  }
  m.wall(1, a, b, 5, 0, 5, 10, 10, 10, PIECE.SIDE); // empty wall
}
assert.equal(part.idx, null);
assert.equal(part.nq, 24);
assert.equal(part.ni, 126);
assert.equal(old.ni, part.ni);
assert.deepEqual(part.quads, old.quads);
assert.deepEqual(cornersOf(part.quads, part.nq, part.ni), old.idx.slice(0, old.ni));
assert.equal(cornersOf(part.quads, 0, 0).length, 0);
assert.throws(() => cornersOf(part.quads, part.nq, part.ni - 3), /count/);
console.log('Distant houses keep the same 126 indices across all eight face kinds.');
