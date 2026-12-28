// Fit the existing lamps, planting and assigned spaces to the completed
// block. Read the previous world and a trial with land and both sheets.
//   node tools/bake/ground/palm-places.mjs <before> <trial>
// Run both park-moves checks with the previous days and moves.json.
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { again, unpack, pack } from '../pack.mjs';
import { hands } from '../../lib/hand.mjs';
import { factsOf } from './read.mjs';
import { wheelFit } from './wheel-fit.mjs';
import { johnsonPoint } from './palms.mjs';
import { body } from '../life/traffic-geometry.mjs';
import { SPECS } from '../../../src/world/assets/cars/specs.js';
import { boxOf } from '../../../src/world/sheets.js';
import { grow } from '../../../src/world/ground/grow.js';
import { Lay } from '../../../src/world/ground/lay.js';
import { sampler } from '../../../src/world/town/record.js';
import { world } from '../../../regions/islands/portico.js';
import { shifts } from '../../../regions/islands/things.js';

const [before, trial] = process.argv.slice(2);
assert(before && trial && path.resolve(before) !== path.resolve(trial), 'Supply the old world and a new trial');
const hand = await hands(), moves = [];
const snap = x => Math.round(x * 32) / 32;
const lamps = shifts.map(([u, v, a, b]) => ({ from: world(u, v), to: world(a, b).map(snap) }));
// Sort positions along Johnson from the Avenue towards the crossing.
// Break the row at the lobby. Keep all three spaces west of the garage.
const spaces = [
  [4012.625, -2263.09375, -23.35],
  [4009, -2258.78125, -14.05],
  [4005.15625, -2254.1875, -8.24],
].map(([x, z, s]) => ({ from: [x, z], to: johnsonPoint(s, 7.21).map(snap) }));

async function surface(root) {
  const [land] = await unpack(fs.readFileSync(path.join(root, 'land.bin')));
  const base = sampler({ ...land, a: land.data.city.array });
  const sheets = [];
  for (const name of ['N1', 'N2']) {
    const facts = await factsOf(name, path.join(root, 'sheets'));
    const g = grow(facts, boxOf(name), hand.of(name));
    sheets.push(new Lay(g.position, g.index, [], [3950, -2305, 4105, -2111]));
  }
  function at(x, z) {
    let h = -Infinity;
    for (const s of sheets) if (s.find(x, z) >= 0) h = Math.max(h, s.y);
    assert(Number.isFinite(h), 'ground missing at ' + [x, z]);
    return h;
  }
  return { at, base };
}

const old = await surface(before), next = await surface(trial);
const { balance } = wheelFit((x, z) => [next.at(x, z)], next.base);

for (const file of ['things', 'parked', 'bushes', 'trees']) {
  const items = await again(fs.readFileSync(path.join(before, file + '.bin')));
  const p = items[0], D = Object.fromEntries(Object.entries(p.data).map(([k, a]) => [k, a.array]));
  const { at } = D, rise = D.up ?? D.rise;
  let changed = 0, moved = 0;
  for (let i = 0; i < p.n; i++) {
    const x = at[2 * i], z = at[2 * i + 1];
    if (x < 3960 || x > 4100 || z < -2290 || z > -2118) continue;
    const where = file === 'parked' ? spaces.find(({ from }) => x === from[0] && z === from[1])
      : file === 'things' ? lamps.find(({ from }) => Math.hypot(from[0] - x, from[1] - z) < .13) : null;
    const [u, v] = where?.to ?? [x, z], h = next.at(u, v), base = next.base(u, v);
    if (!where && Math.abs(h - old.at(x, z)) < .0001 && Math.abs(old.base(x, z) - base) < .0001) continue;
    if (rise[i] === -32768) { assert(!where); continue; }
    if (where) {
      if (file === 'things') {
        assert.equal(p.kinds[D.kind[i]], 'light_hyde');
        assert.equal(Math.floor((x + 9600) / 160), Math.floor((u + 9600) / 160));
        assert.equal(Math.floor((z + 3600) / 160), Math.floor((v + 3600) / 160));
      } else moves.push({ old: [x, z], next: [u, v] });
      at.set(where.to, 2 * i);
      moved++;
    }
    if (file === 'parked') {
      const model = SPECS.findIndex(s => s.name === p.models[D.kind[i]]);
      assert(model >= 0);
      const q = { ...body(u, v, D.yaw[i] * Math.PI / 720, model), model, y: h };
      const fit = balance(q);
      assert(fit && fit.gap < .03 && fit.sink < .04, 'seat both axles at ' + [u, v]);
      rise[i] = Math.round(100 * (fit.y - base));
      D.lean.set([Math.round(200 * fit.pitch), Math.round(200 * fit.roll)], i * 2);
    } else {
      const level = h - (file === 'bushes' ? .07 * D.size[2 * i] : 0);
      rise[i] = Math.round((level - base) * 100);
      assert(Math.abs(base + rise[i] / 100 - level) <= .00501);
    }
    changed++;
  }
  console.log(file, changed, 'reseated,', moved, 'moved');
  if (file === 'trees') assert.equal(changed, 0, 'review changed trees');
  if (file === 'things') assert.equal(moved, shifts.length);
  if (file === 'parked') {
    assert.equal(moved, spaces.length);
    regroup(p, D);
  }
  if (changed) fs.writeFileSync(path.join(trial, file + '.bin'), pack(items), { flag: 'wx' });
}
fs.writeFileSync(path.join(trial, 'moves.json'), JSON.stringify(moves), { flag: 'wx' });

// Keep the hourly fill order in a single contiguous run for each cell.
// Reorder the two adjacent runs only. Everything else keeps its index.
function regroup(p, D) {
  const cell = (x, z) => 96 * Math.floor((z + 3600) / p.cell) + Math.floor((x + 9600) / p.cell);
  const target = new Set(moves.flatMap(m => [cell(...m.old), cell(...m.next)]));
  const address = i => cell(D.at[i * 2], D.at[i * 2 + 1]);
  const rows = [];
  for (let i = 0; i < p.n; i++) if (target.has(address(i))) rows.push(i);
  assert.equal(rows.at(-1) - rows[0] + 1, rows.length, 'the two runs are no longer adjacent');
  const by = rows.slice().sort((i, j) => address(i) - address(j) || D.turn[i] - D.turn[j] || i - j);
  for (const col of Object.values(D)) {
    const n = col.length / p.n;
    assert(n === 1 || n === 2);
    const temp = by.flatMap(i => Array.from(col.subarray(n * i, n * (i + 1))));
    rows.forEach((i, j) => col.set(temp.slice(n * j, n * (j + 1)), n * i));
  }
  const seen = new Set();
  for (let i = 0; i < p.n; i++) {
    const key = address(i);
    if (i && key === address(i - 1)) {
      if (target.has(key)) assert(D.turn[i] >= D.turn[i - 1]);
    } else {
      if (target.has(key)) assert(!seen.has(key), 'cell repeated ' + key);
      seen.add(key);
    }
  }
}
