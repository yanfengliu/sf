// Exercise both the tapered blades and the broad leaves in Kit.pot.
// Geo.tri accepts vertex indices, so passing points would emit [0,0,0].
import assert from 'node:assert/strict';
import { Kit } from '../../../src/world/buildings/kit.js';

const counts = new Set();
for (let seed = 1; seed <= 32; seed++) {
  const kit = new Kit({ o: [1, 2], a: 0.31, y: 55, seed }, 0, 'D9D7D2');
  const { pos, idx } = kit.pot(3.2, -0.1, 57).done();
  counts.add(idx.length);
  assert(pos.every(Number.isFinite));
  assert(idx.length > 0 && idx.length % 3 === 0);
  for (let i = 0; i < idx.length; i += 3) {
    const a = idx[i], b = idx[i + 1], c = idx[i + 2];
    assert(Math.max(a, b, c) < pos.length / 3);
    assert(a !== b && a !== c && b !== c, 'Repeated index at seed ' + seed);
  }
}
assert(counts.size > 1, 'Expected both types of foliage');
console.log('32 pots, both foliage types, no invalid or repeated indices');
