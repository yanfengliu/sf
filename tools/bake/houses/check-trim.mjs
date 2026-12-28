// node tools/heavy.mjs bake --as buildings --gb 4 -- node tools/bake/houses/check-trim.mjs
// Check the clear opening at recessed doors in a repeatable sample of the
// loaded city. Include the steep entrances independently of the sample.
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { OUT } from '../../build/geo.mjs';
import { unpack } from '../pack.mjs';
import { houseSections } from '../ground/sections.mjs';
import { doorReach } from './reach.mjs';
import { recordOf, sampler } from '../../../src/world/town/record.js';
import { build } from '../../../src/world/buildings/house.js';
import { styleOf } from '../../../src/world/buildings/style.js';
import { openShops } from '../../../src/world/buildings/shops.js';
import { doorsOf } from '../../../src/world/buildings/doors.js';
import { MAT } from '../../../src/world/buildings/geo.js';

// Clip a triangle against the space just outside the wall. A narrow board
// across the full doorway can have all its vertices outside that space.
// Floor mouldings share the same paint and shader as curved arches.
const sill = [[0.003, 0.141], [-0.35, 0.35], [0.006, 0.25]];
const frame = [sill[0], sill[1], [0.006, 1.95]];
function crosses(poly, bounds) {
  for (const [axis, range] of bounds.entries()) {
    for (const [side, cut] of range.entries()) {
      const sign = side ? -1 : 1, next = [];
      let a = poly.at(-1), d = (a[axis] - cut) * sign;
      for (const b of poly) {
        const e = (b[axis] - cut) * sign;
        if ((d > 0) !== (e > 0)) next.push(a.map((v, i) => v + (b[i] - v) * d / (d - e)));
        if (e > 0) next.push(b);
        a = b; d = e;
      }
      if (next.length < 3) return false;
      poly = next;
    }
  }
  return true;
}

const read = name => unpack(fs.readFileSync(path.join(OUT, name + '.bin')));
const [land] = await read('land'), surface = sampler({ ...land, a: land.data.city.array });
const shops = openShops(await read('shops'));
let doors = 0, belts = 0, boards = 0, blocked = 0;
for await (const { table, south } of houseSections()) {
  for (let i = 0; i < table.n; i++) {
    const id = table.from + i, r = recordOf(table, id, surface);
    if (r.gone || r.base || (id % 73 && !r.o2?.approach)) continue;
    const st = styleOf(r);
    if (!st.belt && !st.timber) continue;
    const tenants = (south ? shops.south : shops.city).get(id);
    if (tenants) r.shops = tenants;
    for (const lod of [0, 1]) {
      const list = [], { pos, idx, col, sd } = build(r, lod, list);
      for (const d of doorsOf(r, list)) {
        const depth = doorReach(r, list[d.no]);
        if (depth < 0.25 || d.w < 0.8) continue;
        const x = (d.a[0] + d.b[0]) / 2, z = (d.a[1] + d.b[1]) / 2, [u, v] = d.n;
        const point = i => {
          const a = pos[3 * i] - x, b = pos[3 * i + 2] - z;
          return [a * u + b * v - depth, b * u - a * v, pos[3 * i + 1] - d.y0];
        };
        if (!lod) doors++;
        for (let j = 0; j < idx.length; j += 3) {
          const k = 4 * idx[j];
          if (col[k + 3] !== MAT.TRIM) continue;
          const paint = sd[k] === 1 && st.belt ? st.trimCol : sd[k] === 6 && st.timber;
          if (!paint || !paint.every((c, i) => col[k + i] === Math.trunc(c))) continue;
          if (sd[k] === 1) belts++;
          else boards++;
          if (crosses([point(idx[j]), point(idx[j + 1]), point(idx[j + 2])], sd[k] === 1 ? sill : frame)) {
            console.error('Obstruction at building', id, 'opening', d.no, 'detail', lod);
            blocked++;
            break;
          }
        }
      }
    }
  }
}
assert(doors > 0 && belts > 0 && boards > 0, 'Missing trim samples');
console.log({ doors, belts, boards, blocked });
assert.equal(blocked, 0);
