// After sheet-ground.mjs H11 and seating the cars:
// node tools/heavy.mjs bake --gb 4 --as lead -- node tools/bake/ground/bellevuecheck.mjs
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { CROSS, PLACE, turnOf } from '../../../src/world/ground/facts.js';
import { OUT } from '../../build/geo.mjs';
import { hands } from '../../lib/hand.mjs';
import { unpack } from '../pack.mjs';
import { factsOf, groundOf } from './read.mjs';
import { onBellevue as point } from './bellevue.mjs';

const read = async file => (await unpack(fs.readFileSync(path.join(OUT, file))))[0].data;
const g = await groundOf('H11', (await hands()).of('H11')), D = await factsOf('H11');
const road = [PLACE.ROAD], walk = [PLACE.WALK, PLACE.APRON];
function check(p, kinds) {
  assert.ok(kinds.includes(g.kind(...p)) && g.at(...p) != null, 'Check the ground at ' + p);
}

// Sample the actual triangles, including the ends where the new lines meet
// the survey. A gap can be much shorter than a metre in the class map.
for (let u = -199.75; u <= -8.75; u += 0.25) {
  for (const v of [-7, 5.15]) check(point(u, v), walk);
  for (const v of [-5.7, -1, 3.65]) check(point(u, v), road);
}
const far = await read('sheets/all.bin'), cars = await read('parked.bin');
const near = (a, x, z, r) => {
  const ids = [];
  for (let i = 0; i < a.length; i += 2) if (Math.hypot(x - a[i], z - a[i + 1]) < r) ids.push(i / 2);
  return ids;
};
for (const u of [-208.5, -0.4]) {
  const p = point(u, -1), crossings = near(D.cq, ...p, 12), stops = near(D.sp, ...p, 12);
  assert.equal(crossings.length, 4);
  assert.equal(stops.length, 4);
  for (const i of stops) assert.equal(D.sk[i], 1);
  for (const i of crossings) {
    const x = D.cq[2 * i], z = D.cq[2 * i + 1], t = turnOf(D.ca[2 * i]);
    const at = d => [x + d * Math.cos(t), z + d * Math.sin(t)];
    const lo = -D.cr[2 * i], hi = D.cr[2 * i + 1];
    assert.equal(D.ck[i], CROSS.LINES | 16);
    assert.ok(hi - lo > 9 && hi - lo < 12);
    const match = near(far.cq.array, x, z, 0.12);
    assert.equal(match.length, 1);
    assert.equal(far.ck.array[match[0]], D.ck[i]);
    for (let d = lo + 0.45; d < hi - 0.45; d += 0.25) check(at(d), road);
    for (const d of [lo - 0.55, hi + 0.55]) check(at(d), walk);
    // Include empty spaces. A car one place up from the north crossing
    // previously reached into it only at the highest parking density.
    for (const j of near(cars.at.array, x, z, 10)) {
      const a = cars.at.array[2 * j] - x, b = cars.at.array[2 * j + 1] - z;
      const along = a * Math.cos(t) + b * Math.sin(t), side = b * Math.cos(t) - a * Math.sin(t);
      if (along >= lo && along <= hi) assert.ok(Math.abs(side) > D.ch[i] / 50 + 2.8, 'Check parking near ' + [x, z]);
    }
  }
}
console.log('Bellevue Avenue: both sidewalks, eight crossings with two landings each, stops and parking clearance intact.');
