// node tools/heavy.mjs bake --gb 2 --as lead -- node tools/bake/yards/check-entrances.mjs [--all]
// A timber boundary used to go through the front flight even though
// the door opened. Test the packed sheet as seen from the pavement.
import fs from 'node:fs';
import assert from 'node:assert/strict';
import { FINE, FENCE } from '../../../src/world/ground/yards.js';
import { boxOf } from '../../../src/world/sheets.js';
import { Segments } from '../lib.mjs';
import { unpack } from '../pack.mjs';
import { frontDoors } from '../ground/lotwalls.mjs';
import { clearEntries } from './doorways.mjs';

const rows = (pts, kinds) => ({
  fa: { array: Uint16Array.from(pts.flat(), v => Math.round(v * FINE)) },
  fk: { array: Uint8Array.from(kinds.flatMap(k => [k, 181, 119, 9])) }
});
const cross = [6, 11, 14, 11], passage = [10, 10, 0, 1, 0, .95];
const box = [0, 0], second = [11, 10, 0, 1, 0, 1.94];
for (const kind of [FENCE.BOARDS, FENCE.LATTICE]) {
  for (const doors of [[passage, second], [second, passage, second]]) {
    const q = rows([cross], [kind]);
    assert.equal(clearEntries(q, box, doors), 1);
    assert.deepEqual(q, rows([[6, 11, 9.02, 11], [12.2, 11, 14, 11]], [kind, kind]));
    assert.equal(clearEntries(q, box, doors), 0);
  }
  const q = rows([[9.2, 11, 10.8, 11], [10, 14, 10, 8]], [kind, kind]);
  assert.equal(clearEntries(q, box, [passage]), 2);
  assert.deepEqual(q, rows([[10, 14, 10, 12.7], [10, 9.86, 10, 8]], [kind, kind]));
}
const others = Object.values(FENCE).filter(k => k !== FENCE.BOARDS && k !== FENCE.LATTICE);
const keep = rows([...others.map(() => cross), [10.65, 10, 10.65, 12], [6, 13, 14, 13], [6, 8, 14, 8]],
  [...others, FENCE.LATTICE, FENCE.BOARDS, FENCE.BOARDS]);
const copy = structuredClone(keep);
assert.equal(clearEntries(keep, box, [passage]), 0);
assert.deepEqual(keep, copy);
assert.equal(clearEntries(rows([cross], [FENCE.BOARDS]), box, [[10, 10, 0, 1, 1, 3]]), 0);

const root = 'public/world/sheets', all = process.argv.includes('--all');
const names = all ? fs.readdirSync(root).filter(n => /^[A-Z]\d+$/.test(n) && fs.existsSync(root + '/' + n + '/yard.bin')) : ['H11'];
const live = all && await frontDoors(names);
const round = (x, n = 2) => +x.toFixed(n);
let count = 0, samples = 0, found = false;
for (const name of names) {
  const [{ data }] = await unpack(fs.readFileSync(root + '/' + name + '/yard.bin'));
  const doors = all ? live.get(name).map(o => [round(o.x), round(o.z), round(o.out[0], 4), round(o.out[1], 4), o.kind === 'garage', round(o.width)])
    : JSON.parse(fs.readFileSync('data/work/frontdoors/' + name + '.json'));
  const [x0, z0] = boxOf(name), a = data.fa.array, k = data.fk.array, wood = new Segments(4);
  const point = i => [x0 + a[i] / FINE, z0 + a[i + 1] / FINE];
  for (let i = 0; i < k.length; i += 4) {
    if (k[i] === FENCE.BOARDS || k[i] === FENCE.LATTICE) wood.add(point(i), point(i + 2), i);
  }
  for (const [x, z, u, v, garage] of doors) {
    if (garage) continue;
    if (name === 'H11' && Math.hypot(x + 1572.89, z - 9897.04) < .15) found = true;
    count++;
    for (let i = 2; i <= 11; i++) {
      const { tag } = wood.near(x + i * .2 * u, z + i * .2 * v, .39);
      assert.equal(tag, null, `${name} timber across approach at ${x}, ${z} (row ${tag / 4})`);
      samples++;
    }
  }
  assert.equal(clearEntries(data, [x0, z0], doors), 0, name);
}
assert.ok(found && count > 500);
console.log(`Checked ${names.length} yard ${names.length === 1 ? 'file' : 'files'}, ${count} pedestrian approaches including sheet margins, ${samples} clear samples`);
