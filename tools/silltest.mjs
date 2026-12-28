// node tools/silltest.mjs — driveway edges and street seams without a city bake.
import assert from 'node:assert/strict';
import { boxOf } from '../src/world/sheets.js';
import { LINE, PLACE, streetBox } from '../src/world/ground/facts.js';
import { landings } from '../src/world/ground/sills.js';
import { pinsOf } from '../src/world/ground/hem.js';
import { joinContours } from './bake/ground/join.mjs';

assert.equal(landings(), null);
const test = landings([0, 0, 100, 0, 1, -2.35, 0.22]);
const m = test.divisions(-3.4, 0.56, 2.1, 0.56);
assert(m > 10);
assert.equal(test.divisions(-3.4, 4, 2.1, 4), 1);
const x = [], z = [], used = [], walk = [], lot = [];
for (let k = 0; k <= m; k++) {
  x.push(-3.4 + 5.5 * k / m);
  z.push(0.56);
  used.push(1 << PLACE.LOT | 1 << PLACE.WALK);
  walk.push(101.2);
  lot.push(99.5);
}
// A protected road corner even if the pavement touches it.
x.push(0); z.push(0.6); used.push(1 << PLACE.ROAD | 1 << PLACE.WALK);
walk.push(100.6); lot.push(100);
test.fit(x, z, used, lot, walk);
assert.equal(walk.at(-1), 100.6);
for (let k = 0; k <= m; k++) if (Math.abs(x[k]) <= 2.35) {
  assert.equal(walk[k], 99.965);
  assert.equal(lot[k], walk[k]);
}
assert.equal(walk[0], 101.2);

// A negative recess requests a level door pad at the inside of a corner.
// Keep its depth positive in the mesh, and leave ordinary front steps alone.
for (const pad of [true, false]) {
  const sill = landings([-4, 8, 21, -1, 0, 0.51, pad ? -0.72 : 0.72]);
  const added = [];
  sill.corners({ at: () => PLACE.WALK }, (x, z) => added.push([x, z]));
  assert.equal(added.length, pad ? 20 : 4);
  assert.equal(added.some(([x, z]) => x === -4.72 && z === 8), pad);
  assert(added.every(([x]) => x <= -3.82 && x >= -5.08));
  const walk = [18, 23, 26], lot = [18, 23, 26];
  const both = 1 << PLACE.WALK | 1 << PLACE.LOT;
  sill.fit([-4.6, -4.72, -4.8], [8, 8, 8], [both, both, both | 1 << PLACE.ROAD], lot, walk);
  assert.deepEqual(walk, [pad ? 20.965 : 18, 20.965, 26]);
  assert.deepEqual(lot, walk);
}
assert.equal(streetBox(boxOf('F12'))[3], 11760);
assert.deepEqual(streetBox(boxOf('F11')), boxOf('F11'));

const edge = boxOf('F11')[2];
const run = (z, k = LINE.CURB, sign = 1) => ({ D: {
  lp: [edge - sign, z, edge + sign, z], ln: [2], lk: [k],
} });
const join = other => joinContours(new Map([['F11', run(10837)], ['G11', other]]),
  (n, i) => n === 'F11' && i === 1 ? 'G11' : null);
const pins = join(run(10837.06));
assert.deepEqual(pins.get('F11'), pins.get('G11'));
const at = pins.get('F11')[3];
assert(Math.abs(at - 10837.03) < 1e-8);
assert.deepEqual(pins.get('F11'), [0, 1, edge, at]);
for (const b of [run(10836), run(10837.01, LINE.LOT), run(10837.1, LINE.CURB, -1)]) {
  assert.equal(join(b).get('F11').length, 0);
}
const insert = pinsOf(pins.get('F11')), h = [2, 4], p = [[edge - 1, 10837], [edge + 1, 10837]];
insert(0, p, h);
assert.deepEqual(h, [2, 3, 4]);
assert.deepEqual(p[1], [edge, at]);
const close = [[edge - 0.03, 10837], p[2]];
insert(0, close, [2, 4]);
assert.equal(close.length, 2);
assert.deepEqual(close[0], p[1]);
console.log('Driveway height, door pads, road protection and matching street edges passed.');
