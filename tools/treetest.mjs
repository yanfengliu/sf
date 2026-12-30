// node tools/treetest.mjs — the choice of tree, ties within a cell and what reaches the graphics card.
import assert from 'node:assert/strict';
import { crown, through, treeFinder } from '../src/app/finders.js';
import { Zoom } from '../src/app/zoom.js';
import { CELL, layout, keyIn } from '../src/world/assets/trees/layout.js';
import { cast, pick } from '../src/world/assets/trees/shape.js';
import { packed } from '../src/world/assets/trees/clear.js';

const models = [0, 1, 2, 3].map(k => ({ id: 'oak', k, H: 4 + k, R: 2, i: 10 + k, vary: [0, 0] }));
const kinds = cast(models);
for (let seed = 0; seed < 65536; seed++) {
  const H = 4 + seed % 17 / 4, R = 1 + seed % 7 / 3, h = Math.log(H), r = Math.log(R) - h;
  const scores = kinds.map(q => Math.abs(h - q.h) + 0.6 * Math.abs(r - q.r) + ((seed * 0.12084 + q.o) % 1) * 0.35);
  assert.equal(pick(kinds, H, R, seed), kinds[scores.indexOf(Math.min(...scores))]);
}

// The 24-tree cell retains planting order. In larger ones compare each column with
// planting the tree alone, then doing a stable sort. Skipped slots also carry cuts.
const groups = [25, 24, 68, 0, 31], hero = [0, 0, 4 * CELL, CELL], rows = [];
for (const [cell, count] of groups.entries()) {
  for (let i = -1; i < count; i++) {
    const n = rows.length, h = 2 + (n % 3), flags = n % 4;
    const planes = Array.from({ length: n % 4 }, (_, k) => [n % 127, k, n % 67]);
    rows.push({ cell, at: [cell * CELL + 1 + i / 4, 8], size: [h, 1], kind: [i < 0 ? 255 : 0, flags, 0, 0], seed: n * 137, tint: 16 + (n % 16), planes });
  }
}
const source = list => ({
  n: list.length, hero, species: ['oak'], at: list.flatMap(t => t.at), size: list.flatMap(t => t.size), kind: list.flatMap(t => t.kind),
  seed: list.map(t => t.seed), tint: list.map(t => t.tint), cuts: list.map(t => t.planes.length), cut: list.flatMap(t => t.planes.flat())
});
const all = layout(source(rows), models), { step, sooner } = all.columns;
assert.equal(all.D.length, all.n * step);
let offset = 0;
for (const [cell, count] of groups.entries()) {
  assert.equal(all.start[cell], offset);
  const expected = rows.filter(t => t.cell === cell && t.kind[0] !== 255).map(t => ({ t, one: layout(source([t]), models) }));
  if (count > 24) expected.sort((a, b) => a.one.D[sooner] - b.one.D[sooner]);
  for (const { t, one } of expected) {
    for (const [k, width] of [['D', step], ['C', 4], ['M', 1], ['G', 8]]) {
      assert.deepEqual(all[k].subarray(offset * width, (offset + 1) * width), one[k].subarray(0, width), `${k} at ${offset}`);
    }
    assert.equal(all.G[offset * 8 + 5] >>> 23 & 1, Number(cell < 4 && t.kind[1] === 3));
    assert.deepEqual([...all.G.subarray(offset * 8 + 6, offset * 8 + 8)], packed(t.planes));
    const brightness = 0.7 * 2 ** ((t.tint & 15) / 15);
    assert.equal(all.G[offset * 8 + 4] >>> 24, Math.round(brightness * 128));
    offset++;
  }
  assert.equal(all.start[cell + 1], offset);
}
assert.equal(all.n, offset);
assert.equal(layout([], models).n, 0);

// Pick two trees on different blocks and ground levels. The camera
// can pass below their pruned branches and hits the crowns higher up.
const lib = { models: [{ id: 'plane', k: 0, H: 8, R: 2, i: 0 }] };
const pair = [{ x: -131, y: 9, z: 237 }, { x: 1820, y: 21, z: -29 }];
const wood = layout(pair.map(p => ({ ...p, id: 'plane', H: 10, R: 3, street: true })), lib.models);
wood.lib = lib;
wood.key = (u, v) => keyIn(wood.bw, u, v);
const find = treeFinder(wood);
for (const { x, y, z } of pair) {
  const i = wood.C[0] === x ? 0 : 1, c = crown(wood, i);
  assert.deepEqual([c.x, c.y, c.z, c.H, c.R], [x, y, z, 10, 3 * 1.08 + 0.15]);
  const mid = y + c.cy;
  assert.deepEqual(find({ x, y: mid, z }).top, [x, y + 10.4, z]);
  assert.equal(find({ x, y: y - 1, z }), null);
  assert.equal(through(wood, [x - 5, mid, z], [x + 5, mid, z]).length, 1);
  assert.equal(through(wood, [x - 5, y, z], [x + 5, y, z]).length, 0);
  const zoom = new Zoom({ dress: { trees: { forest: wood } }, groundAt: () => y });
  const { low, out } = zoom.ridge(x, z, y + 1.6, 1, 0);
  assert.equal(low, y + 2.3);
  assert(out > 3);
}
console.log(`Passed all 65,536 seeds and ${offset} trees across ${groups.length} cells.`);
