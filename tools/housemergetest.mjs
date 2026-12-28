// node tools/housemergetest.mjs
import assert from 'node:assert/strict';
import { Face, Geo } from '../src/world/buildings/geo.js';
import { build } from '../src/world/buildings/house.js';
import { merge } from '../src/world/buildings/merge.js';

const house = (n, h = 10) => ({
  id: n, o: [n * 14, 4], a: n * 0.16, y: n, ring: [[4, 7], [-4, 7], [-4, -7], [4, -7]],
  year: 1908, fl: Math.round(h / 3), un: 1, use: 'SRES', con: 'D', area: 112, hero: 1, seed: 86590 + n,
  g: [0.89, 1.68, 1.5, 0], e: [{ k: 'o' }, { k: 'p', nb: 12.4 }, { k: 'o' }, { k: 'o' }],
  us: [], vs: [], cell: [0], roof: [{ h }], up: [], h, rc: [88, 88, 86], rm: [[88, 88, 86, 1]], type: 7, style: 0, yard: 0, mood: 1,
});
const bad = { ...house(1), get seed() { throw new Error('bad seed'); } }, gone = { ...house(2), gone: true };
const tower = house(4, 24); tower.plan = tower.ring; tower.g.fill(10);
const block = [house(0), bad, gone, { ...house(3), towers: [tower] }, house(5), house(0)];
for (const lod of [2, 1, 0]) {
  let failures = 0, v = 0, t = 0;
  const out = merge(block, lod, (r, e) => { assert.equal(r, bad); assert.equal(e.message, 'bad seed'); failures++; });
  assert.equal(failures, 1);
  for (const [i, r] of block.entries()) {
    assert.equal(out.start[i], t);
    if (r === bad || r.gone) { assert.equal(out.count[i], 0); continue; }
    const g = build(r, lod);
    for (const k of ['pos', 'nor', 'col', 'uv', 'sd']) {
      const offset = v * (k === 'pos' ? 3 : 4);
      assert.deepEqual(out[k].subarray(offset, offset + g[k].length), g[k], k);
    }
    assert.equal(out.count[i], g.idx.length);
    assert.deepEqual(out.idx.subarray(t, t + g.idx.length), g.idx.map(j => j + v));
    v += g.pos.length / 3; t += g.idx.length;
  }
  assert.ok(t > 0); assert.equal(out.pos.length, v * 3); assert.equal(out.idx.length, t);
}

// A completed house retains independent arrays when the same space is used again.
const room = new Geo(true), a = build(block[0], 2, null, room), b = build(block[3], 2, null, room);
assert.deepEqual(a, build(block[0], 2));
assert.deepEqual(b, build(block[3], 2));
assert.throws(() => merge(block, 2), /bad seed/);
// Check both sides of the shortcuts for width, height, cut-outs and texture wrapping.
function walls(far) {
  const g = new Geo(far), f = new Face(g, [2, -3], [7, 9], 0.4);
  g.pen(2, [8, 12, 19], 9, 0, 20); g.dim = y => y < 5 ? 0.8 : 1;
  for (const width of [0.005, 0.006, 0.007, 7, 118, 119]) {
    f.s0 = 9.9;
    for (const y of [0.003, 0.004, 4.9, 127.9, 128]) {
      const opts = { d: -0.17, gnd: 1.6, cap: 3, beat: 2.6 };
      f.wall(0, width, 0, y);
      f.wall(0, width, 0, [[0, y], [width, 12.2]], [], opts);
      f.wall(0, width, 0, [[0, y], [width / 2, 6], [width, y]], [], opts);
    }
  }
  f.wall(0, 4.5, -1, 7, [{ s0: 1, s1: 2, y0: 0.1, y1: 3 }]);
  return g.finish([4, -1], 0.26, 0);
}
assert.deepEqual(walls(true), walls(false));
console.log('House geometry, materials, triangle ranges, towers and failed builds agree at all three levels.');
