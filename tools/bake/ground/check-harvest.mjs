// Test the drawn faces as well as the ground a walker uses. On a
// raised road the survey-only door may be behind a different bay.
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { OUT } from '../../build/geo.mjs';
import { hands } from '../../lib/hand.mjs';
import { unpack } from '../pack.mjs';
import { houseSections } from './sections.mjs';
import { factsOf } from './read.mjs';
import { boxOf } from '../../../src/world/sheets.js';
import { grow } from '../../../src/world/ground/grow.js';
import { Lay } from '../../../src/world/ground/lay.js';
import { recordOf, sampler } from '../../../src/world/town/record.js';
import { build } from '../../../src/world/buildings/house.js';
import { openings } from '../../../src/world/buildings/openings.js';
import { doorsOf } from '../../../src/world/buildings/doors.js';
import { at, along, fronts } from '../../../regions/excelsior/ground.js';

const read = name => unpack(fs.readFileSync(path.join(OUT, name + '.bin')));
const [land] = await read('land'), base = sampler({ ...land, a: land.data.city.array });
const box = boxOf('J12'), data = await factsOf('J12'), hand = await hands({ disk: true });
const patch = [510, 11160, 603, 11206], g = grow(data, box, hand.of('J12'));
const walk = new Lay(g.lay.P, g.lay.I, g.lay.K, patch);
const mesh = new Lay(g.position, g.index, [], patch);
const before = grow(data, box), street = new Lay(before.lay.P, before.lay.I, before.lay.K, patch);
let n = 0, change = 0, rise = 0, tracks = 0;
function ground(p) {
  const y = walk.at(...p), h = mesh.at(...p);
  assert(y !== null && h !== null && Math.abs(y - h) < .021, 'Walking surface at ' + p);
  n++;
  return y;
}

for (const [a, b, steps] of fronts) {
  const start = a - .29 * steps;
  // A guard must be drawn beside the walk, never across it.
  for (let u = start + .05; u < b - .15; u += .03) {
    const y = ground(at(u, .85));
    for (const d of u < a - .08 ? [.16, 1.54] : [1.54]) {
      const top = mesh.at(...at(u, d));
      assert(top !== null && top > y + .82 && top < y + 1.13, 'Guard beside ' + u);
    }
  }
  for (let i = 0; i <= 20; i++) {
    const d = .35 + .05 * i;
    let foot = ground(at(start - .6, d)), count = 0;
    // Include the joint itself and both lips of the top tread.
    for (let k = Math.ceil((start - a - .6) * 200); k < (b - .16 - a) * 200; k++) {
      const p = at(a + k / 200, d), y = ground(p), dy = y - foot;
      assert(dy > -.021 && dy < .185, 'Stair at ' + p + ' changed by ' + dy);
      if (dy > .09) count++;
      rise = Math.max(rise, dy);
      foot = y;
    }
    assert.equal(count, steps);
    tracks++;
  }
}
for (let u = -34; u <= 25; u += .08) for (let d = 2; d < 9; d += .1) {
  const p = at(u, d), old = street.at(...p), y = walk.at(...p);
  assert(old !== null && y !== null);
  change = Math.max(change, Math.abs(y - old));
}
assert(change < .015, 'Changed lane profile by ' + change);

const wanted = new Set([171066, 171067, 171069, 171093, 171094]);
for await (const { table, south } of houseSections()) {
  if (!south) continue;
  for (const id of wanted) {
    if (id < table.from || id >= table.from + table.n) continue;
    const r = recordOf(table, id, base), doors = doorsOf(r, openings(r));
    assert.equal(doors.length, 1);
    const [{ a, b, n: [u, v], y0 }] = doors;
    const x = (a[0] + b[0]) / 2, z = (a[1] + b[1]) / 2;
    for (const lod of [0, 1]) {
      const { pos, nor, idx } = build(r, lod), floor = [];
      for (let i = 0; i < idx.length; i += 3) {
        const j = idx[i];
        // Movable gates and doors do not form part of a tread.
        if (nor[4 * j + 3] < 0 || nor[4 * j + 1] < 90 || pos[3 * j + 1] > y0 + .2) continue;
        floor.push(j, idx[i + 1], idx[i + 2]);
      }
      const steps = new Lay(pos, floor, [], patch);
      for (const t of [-.29, 0, .29]) {
        let foot = y0, landed = false;
        for (let j = 1; j < 700; j++) {
          const s = j / 100, p = [x + s * u - t * v, z + s * v + t * u];
          const y = Math.max(ground(p), steps.at(...p) ?? -Infinity);
          const dy = Math.abs(y - foot);
          assert(dy < .19, 'Threshold at ' + p + ' on ' + id + ' changed by ' + dy);
          rise = Math.max(rise, dy);
          foot = y;
          // Stop in the clear strip of the landing, before its rail.
          const distance = along(p);
          if (Math.hypot(...at(distance, .85).map((x, k) => x - p[k])) < .01) {
            assert(fronts.some(([a, b]) => distance > a + .15 && distance < b - .15));
            landed = true;
            break;
          }
        }
        assert(landed, 'Missed landing on ' + id);
        tracks++;
      }
    }
    wanted.delete(id);
  }
}
assert.equal(wanted.size, 0);
console.log({ tracks, samples: n, maxStep: rise, laneChange: change });
