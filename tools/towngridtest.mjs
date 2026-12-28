// node tools/towngridtest.mjs
import assert from 'node:assert/strict';
import { heightsFrom, shareGrid } from '../src/world/town/grid.js';
import { sampler } from '../src/world/town/record.js';

const W = 17, H = 31, a = new Uint16Array(W * H + 11).subarray(5, 5 + W * H);
for (let i = 0; i < a.length; i++) a[i] = i * 4243;
a[1] = 65535;
const grid = { x0: -350, z0: 811, W, H, res: 7.5, k: 0.04, b: -20, a };
const original = a.slice(), at = sampler({ ...grid, a: original }), shared = shareGrid(grid);
assert.equal(shared.a.size, original.byteLength);
assert.equal(shareGrid({ ...grid, a: new Uint32Array(a) }), null);
a.fill(0);
let reads = 0;
const file = async (name, want) => {
  reads++;
  assert.equal(name, 'land.bin');
  assert.equal(want(null, 'city'), true);
  assert.equal(want(null, 'near'), false);
  return [{ ...grid, data: { city: { array: original } } }];
};
async function check(g, expected) {
  const before = reads, sample = await heightsFrom(g, file);
  assert.equal(reads - before, expected);
  for (let i = 0; i < 4096; i++) {
    const x = -389 + (i * 497.48 % 221), z = 755 + (i * 81.36 % 343);
    assert.equal(sample(x, z), at(x, z));
  }
}
for (let i = 0; i < 5; i++) await check(structuredClone(shared), 0);
await check(null, 1);
await check({ ...shared, a: shared.a.slice(2) }, 1);
await check({ ...shared, a: { arrayBuffer: async () => { throw new Error('read failed'); } } }, 1);
await assert.rejects(heightsFrom(null, async () => { throw new Error('missing'); }), /missing/);
console.log('Town elevations agree across five cloned messages, a fresh read and two recovery paths.');
