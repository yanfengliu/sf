// Fit the four island sheets to the rest of the city. The garage survey,
// bank flags, frontages and numbering of other sheets must survive the run.
//   node tools/bake/ground/island-seats.mjs <seat/houses.json> <new folder>
//   With SF_SEAT=<folder>/houses.json and HOMES=<folder>/city run
//     node tools/bake/city.mjs --keep-city-garages
//   node tools/bake/ground/island-seats.mjs --collect <folder>
// The two files to install are houses.json and homes/0.bin. See the island notes.
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { OUT } from '../../build/geo.mjs';
import { WORK } from '../../data/lib.mjs';
import { again, pack, unpack } from '../pack.mjs';
import { centre, unfold } from '../../../src/world/town/record.js';
import { sheetAt } from '../../../src/world/sheets.js';

const [file, dir] = process.argv.slice(2);
assert(file && dir, 'Give the trial seat file or --collect, followed by the trial folder');
const read = f => JSON.parse(fs.readFileSync(f, 'utf8'));
const merged = path.join(dir, 'houses.json');
const prior = read(path.join(WORK, 'seat', 'houses.json'));
const section = path.join(OUT, 'homes', '0.bin');
const current = fs.readFileSync(section);
const original = unfold(...await unpack(current));
const island = new Set(['N2', 'O2', 'N3', 'O3']);
const key = i => original.o[i * 2] + ',' + original.o[i * 2 + 1];
const held = new Set();
for (let i = 0; i < original.n; i++) {
  if (island.has(sheetAt(...centre(original, i)))) held.add(key(i));
}

if (file === '--collect') await collect();
else merge();

function merge() {
  assert(!fs.existsSync(dir), 'Use a fresh trial folder');
  const rows = Object.entries(read(file)), changed = new Set();
  let corners = 0;
  for (const [k, values] of rows) {
    const old = prior[k];
    assert.equal(values.length, old?.length, 'Footprint changed, ' + k);
    for (const [i, v] of values.entries()) {
      assert(Number.isInteger(v));
      if (v === -32768 || old[i] === v) continue;
      // The raw survey can also contain unchanged footprints retired from the city.
      assert(held.has(k), 'Not an island building in section zero, ' + k);
      old[i] = v;
      changed.add(k);
      corners++;
    }
  }
  assert(rows.length > 0);
  fs.mkdirSync(dir);
  fs.mkdirSync(path.join(dir, 'city'));
  fs.writeFileSync(merged, JSON.stringify(prior), { flag: 'wx' });
  console.log(rows.length, 'island footprints,', changed.size, 'changed,', corners, 'corners');
}

async function collect() {
  const after = read(merged), allowed = new Set();
  assert.equal(Object.keys(after).length, Object.keys(prior).length);
  for (const [k, values] of Object.entries(prior)) {
    const next = after[k];
    assert.equal(values.length, next?.length, 'Mismatch at ' + k);
    if (values.every((v, i) => v === next[i])) continue;
    assert(held.has(k), 'Seat outside the four sheets, ' + k);
    allowed.add(k);
  }
  const city = file => fs.readFileSync(path.join(dir, 'city', file));
  assert(city('addresses.bin').equals(fs.readFileSync(path.join(OUT, 'addresses.bin'))), 'Address table changed');
  const items = await again(current), fresh = await again(city('0.bin'));
  const target = items[0], source = fresh[0];
  for (const k of ['name', 'n', 'from', 'x0', 'z0']) assert.equal(source[k], target[k], k);
  // Keep all previous survey edits in the lot and wall columns. A change in
  // foundation height can change the scan heights encoded relative to it.
  for (const [k, column] of Object.entries(source.data)) {
    if (k === 'rise' || k === 'y' || /^r\d+$/.test(k)) target.data[k] = column;
    else if (k !== 'lot') assert.deepEqual(target.data[k].array, column.array, k);
  }
  const bin = pack(items), check = await unpack(bin);
  for (const [k, col] of Object.entries(target.data)) assert.deepEqual(check[0].data[k].array, col.array, k);
  const a = original, b = unfold(...check);
  const differs = (k, i, j, m = i, n = j) => {
    const before = a[k].subarray(i, j), next = b[k].subarray(m, n);
    return before.length !== next.length || !before.every((v, i) => v === next[i]);
  };
  let count = 0, roofs = 0;
  for (let i = 0; i < a.n; i++) {
    const roof = differs('rb', a.rs[i], a.rs[i + 1], b.rs[i], b.rs[i + 1]);
    if (!roof && !differs('y', 3 * i, 3 * i + 3) && !differs('rise', a.start[i], a.start[i + 1])) continue;
    assert(allowed.has(key(i)), 'Unexpected building change, ' + (a.from + i));
    if (roof) roofs++;
    count++;
  }
  assert.equal(count, allowed.size, 'Some changed seats did not reach the city');
  fs.mkdirSync(path.join(dir, 'homes'));
  fs.writeFileSync(path.join(dir, 'homes', '0.bin'), bin, { flag: 'wx' });
  console.log('Section of', b.n, 'buildings. Changed', count, 'including', roofs, 'relative roof encodings');
}
