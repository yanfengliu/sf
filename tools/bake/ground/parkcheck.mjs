// After streets and dress --refit. Set SF_HOME_STREETS to the trial
// directory to compare against the previous street furniture as well.
// node tools/heavy.mjs bake --gb 3 --as lead -- node tools/bake/ground/parkcheck.mjs
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { WORK } from '../../data/lib.mjs';
import { OUT } from '../../build/geo.mjs';
import { unpack } from '../pack.mjs';
import { EXT } from '../lib.mjs';
import { heightGrid } from '../../../src/world/heights.js';
import { SPECS } from '../../../src/world/assets/cars/specs.js';
import { homeWalls, parkingWalls } from './clearance.mjs';

// A wall between wheels, a corner at an angle, a courtyard, a car in a
// different vertical layer and a wall crossing an index cell boundary.
const rect = (x, z, w, d) => [[x, z], [x + w, z], [x + w, z + d], [x, z + d]];
const row = parkingWalls();
row.add(rect(-10, -20, 30, 10).reverse(), 1, 3, 12);
assert.equal(row.hit(0, -16, 0, 0, 4)?.id, 1);
assert.equal(row.hit(0, -16, 0, 0, 13), null);
assert.equal(row.hit(0, -16, 0, 0, 0), null);
assert.equal(row.hit(0, -8, 0, 0)?.id, 1);
assert.equal(row.hit(0, -8, Math.PI / 2, 0), null);
assert.equal(row.hit(21.4, -8.6, Math.PI / 4, 0)?.id, 1);
assert.equal(row.hit(21.4, -8.6, -Math.PI / 4, 0), null);
row.add([[40, 1], [40.2, 1], [40.1, 1.2]], 2);
assert.equal(row.hit(39.9, 0, 0, 1)?.id, 2);
row.add([[60, 0], [75, 0], [75, 10], [70, 10], [70, 2], [65, 2], [65, 10], [60, 10]], 3);
assert.equal(row.hit(67, 6, 0, 0), null);
const rot = homeWalls([{ id: 4, ring: rect(5, 3, 5, 8), a: Math.PI / 2, o: [20, 19], y: 1, h: 5 }]);
assert.equal(rot.hit(25, 13, 0, 2)?.id, 4);
assert.equal(rot.hit(25, 23, 0, 2), null);
if (process.argv.includes('--unit')) {
  console.log('Parking clearance examples passed');
} else {
  const trial = process.env.SF_HOME_STREETS;
  const read = (dir, name) => unpack(fs.readFileSync(path.join(dir, name + '.bin')));
  const wall = homeWalls(JSON.parse(fs.readFileSync(path.join(WORK, 'buildings.json'))));
  const [{ list }] = await read(trial || OUT, 'dress');
  const grid = heightGrid(await read(trial || OUT, 'streets'), EXT, 0.25);
  const clear = ([m, x, y, z, a]) => !wall.hit(x, z, a, m, y);
  for (const [i, name] of list.models.entries()) assert.equal(SPECS[i].name, name);
  assert.ok(list.cars.length > 0);
  assert.equal(list.cars.filter(c => !clear(c)).length, 0, 'car across a wall');
  const carts = l => Object.entries(l.things).filter(([k]) => k.startsWith('cart_')).flatMap(([, v]) => v);
  const bins = carts(list);
  assert.ok(bins.length > 0);
  for (const [x, y, z, a] of bins) {
    const c = Math.cos(a), s = Math.sin(a);
    for (const u of [-0.28, 0, 0.28]) for (const v of [-0.28, 0, 0.28]) {
      const top = grid.at(x + u * c + v * s, z - u * s + v * c);
      assert.ok(top != null && Math.abs(top - y) <= 0.15, 'unsupported cart at ' + [x, z]);
    }
  }
  if (trial) {
    const [{ list: old }] = await read(OUT, 'dress');
    const fixed = ({ cars, things, ...rest }) => ({ ...rest, things: Object.fromEntries(Object.entries(things).filter(([k]) => !k.startsWith('cart_'))) });
    assert.deepEqual(fixed(list), fixed(old), 'refit moved other furniture');
    const plan = l => l.cars.filter(clear).map(([m, x, , z, a]) => [m, x, z, a]);
    assert.deepEqual(plan(list), plan(old), 'refit moved clear spaces');
    console.log('Previously', old.cars.length, 'cars and', carts(old).length, 'carts');
  }
  console.log(list.cars.length, 'clear cars and', bins.length, 'supported carts');
}
