// node tools/bake/ground/check-quays.mjs
// Check the delivered retaining wall and the playable ground on either side.
// Build one sheet at a time. Keep only the samples needed at its two joins.
import fs from 'node:fs';
import assert from 'node:assert/strict';
import { again } from '../pack.mjs';
import { boxOf } from '../../../src/world/sheets.js';
import { grow } from '../../../src/world/ground/grow.js';
import { Lay } from '../../../src/world/ground/lay.js';
import { LINE } from '../../../src/world/ground/facts.js';

function frontage(data, box, land) {
  const { lp, ln, lk, wy } = data;
  let offset = 0, wall = 0, length = 0, dry = 0, wet = 0;
  const within = (x, z) => x > box[0] && z > box[1] && x < box[2] && z < box[3];
  for (let line = 0; line < ln.length; line++) {
    const start = offset, end = start + ln[line] - 1;
    offset += ln[line];
    if (lk[line] !== LINE.WALL || Math.hypot(lp[start * 2] - 3740, lp[start * 2 + 1] - 5447.91) > .15 ||
        Math.hypot(lp[end * 2] - 3881.98, lp[end * 2 + 1] - 5700) > .15) continue;
    wall++;
    for (let j = start; j < end; j++) {
      const x = lp[j * 2], z = lp[j * 2 + 1], dx = lp[j * 2 + 2] - x, dz = lp[j * 2 + 3] - z;
      const len = Math.hypot(dx, dz), n = Math.ceil(len * 8);
      length += len;
      for (let i = 0; i < n; i++) {
        const t = (i + .5) / n, a = x + dx * t, b = z + dz * t;
        const y = wy[j * 3 + 1] * (1 - t) + wy[j * 3 + 4] * t;
        for (const r of [.22, .5, 1.1, 2]) {
          const u = -dz * r / len, v = dx * r / len;
          if (within(a + u, b + v)) {
            const deck = land.at(a + u, b + v);
            assert(deck != null && Math.abs(deck - y) < .25, 'broken apron at ' + [a + u, b + v]);
            dry++;
          }
          if (within(a - u, b - v)) {
            assert((land.at(a - u, b - v) ?? -2) < .95, 'blocked water at ' + [a - u, b - v]);
            wet++;
          }
        }
      }
    }
  }
  assert.equal(wall, 1);
  assert(Math.abs(length - 381.56) < .2 && dry > 12000 && wet > 12000);
  console.log('Quay', length.toFixed(2), 'm, ground', dry, 'water', wet);
}

async function sample(name) {
  const [s] = await again(fs.readFileSync('public/world/sheets/' + name + '/ground.bin'));
  const data = Object.fromEntries(Object.entries(s.data).map(([k, v]) => [k, v.array]));
  const box = boxOf(name), { P, I, K } = grow(data, box).lay, land = new Lay(P, I, K, box);
  const middle = name === 'N7', out = {};
  if (middle) frontage(data, box, land);
  if (name !== 'N8') out.west = Array.from({ length: 1041 }, (_, i) => land.at(3740 + (middle ? .02 : -.02), 5435 + i * .025));
  if (name !== 'M7') out.south = Array.from({ length: 961 }, (_, i) => land.at(3870 + i * .025, 5700 + (middle ? -.02 : .02)));
  return out;
}

const at = await sample('N7');
for (const [name, edge] of [['M7', 'west'], ['N8', 'south']]) {
  const across = (await sample(name))[edge];
  let gap = 0, joined = 0;
  for (let i = 0; i < across.length; i++) {
    const a = at[edge][i] ?? -2, b = across[i] ?? -2;
    assert.equal(a > .95, b > .95, 'water edge at ' + name + ' sample ' + i);
    if (a > .95) { joined++; gap = Math.max(gap, Math.abs(a - b)); }
  }
  assert(joined > 100 && gap < .04, 'quay join at ' + name);
  console.log(name, across.length, 'pairs, largest dry difference', (1000 * gap).toFixed(1), 'mm');
}
