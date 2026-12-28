// After the final city.mjs passes. The paved streets give each house its
// footing. Once the house settles, trim the apron to the exact door again
// without moving the walls or using that adjustment to move the house.
// node tools/bake/ground/landings.mjs [--write] [--check]
import fs from 'node:fs';
import path from 'node:path';
import assert from 'node:assert/strict';
import { OUT } from '../../build/geo.mjs';
import { again, pack } from '../pack.mjs';
import { boxOf } from '../../../src/world/sheets.js';
import { grow } from '../../../src/world/ground/grow.js';
import { Lay } from '../../../src/world/ground/lay.js';
import { CITY_SOUTH, MARGIN } from '../../../src/world/ground/facts.js';
import { frontDoors } from './lotwalls.mjs';
import { COUNTY } from './south.mjs';

const trial = process.env.SF_SHEETS, folder = trial || path.join(OUT, 'sheets');
const write = process.argv.includes('--write'), check = process.argv.includes('--check');
if (write && (process.env.SF_LAND || process.env.SF_HOMES) && !trial) throw Error('Set SF_SHEETS for a private trial');
const sheets = [...'CDEFGHIJKL'].flatMap(c => [c + '11', c + '12']);
const doors = await frontDoors(sheets), pending = [], margin = MARGIN + 2;
const count = () => ({ total: 0, raised: 0, low: 0, missing: 0, highest: 0 });
const report = { walk: count(), drive: count() }, examples = [];
let moved = 0, biggest = 0, matched = 0;
for (const name of sheets) {
  const file = path.join(folder, name, 'ground.bin'), set = await again(fs.readFileSync(file));
  const box = boxOf(name), D = Object.fromEntries(Object.entries(set[0].data).map(([k, v]) => [k, v.array]));
  const list = doors.get(name).filter(({ x, z }) => z >= COUNTY && x > box[0] - margin && x < box[2] + margin &&
      z > box[1] - margin && z < box[3] + margin);
  const t = D.sill;
  if (!list.length && !t) continue;
  assert.equal(t?.length, list.length * 7, name + ' needs the same survey and door count');
  let changed = false;
  for (let j = 0; j < list.length; j++) {
    const d = list[j], i = j * 7;
    const row = [d.x, d.z, d.y, ...d.out, d.width * (d.kind === 'garage' ? -0.5 : 0.5), t[i + 6] < 0 ? -d.recess : d.recess];
    for (const k of [0, 1, 3, 4, 5, 6]) {
      assert(Math.abs(row[k] - t[i + k]) < 0.007, name + ' changed opening ' + j + ', field ' + k);
    }
    const y = Math.round(Math.fround(row[2]) * 100) / 100;
    matched++;
    const delta = Math.abs(y - t[i + 2]);
    if (delta > 0.005) {
      moved++; changed = true; biggest = Math.max(biggest, delta);
      t[i + 2] = y;
    }
  }
  if (check && changed && !write) throw Error(name + ' still needs the final landing heights');
  if (changed && write) pending.push([file, pack(set)]);
  if (!check) continue;
  const { lay } = grow(D, box), surface = new Lay(lay.P, lay.I, lay.K, box);
  for (const d of list) {
    const { x, z, y, kind, out: [u, v], recess, width } = d;
    if (x < box[0] || x >= box[2] || z < box[1] || z >= Math.min(box[3], CITY_SOUTH)) continue;
    const stats = kind === 'garage' ? report.drive : report.walk;
    stats.total++;
    let hi = -Infinity, lo = Infinity;
    for (const a of [-0.42, 0, 0.42]) for (const b of [0.05, 0.5 * recess + 0.1, recess + 0.12]) {
      const h = surface.at(x + u * b - v * width * a, z + v * b + u * width * a);
      if (h == null) continue;
      hi = Math.max(hi, h - y); lo = Math.min(lo, h - y);
    }
    if (hi === -Infinity) stats.missing++;
    if (hi > 0.15) stats.raised++;
    if (lo < -0.30) stats.low++;
    stats.highest = Math.max(stats.highest, hi);
    if ((hi > 0.15 || hi === -Infinity || kind === 'garage' && lo < -0.30) && examples.length < 30) {
      examples.push([name, kind, x.toFixed(2), z.toFixed(2), hi.toFixed(2), lo.toFixed(2)]);
    }
  }
}
console.log('door records including shared edges', matched, 'adjusted', moved, 'largest (m)', biggest.toFixed(3));
if (check) {
  console.log(report);
  for (const item of examples) console.log(...item);
  assert(report.walk.total > 9000 && report.drive.total > 5000);
  assert.equal(report.walk.missing + report.drive.missing, 0);
  assert.equal(report.walk.raised + report.drive.raised, 0, 'paving above a door');
  assert.equal(report.drive.low, 0, 'gap beneath a garage');
}
for (const [file, bytes] of pending) fs.writeFileSync(file, bytes);
if (write) console.log('street sheets updated', pending.length);
