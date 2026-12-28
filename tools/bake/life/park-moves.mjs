// Move the owner records with parked cars after a local adjustment to the parking survey.
//   node tools/bake/life/park-moves.mjs --dir <life> --moves <moves.json> --out <trial> [--days 179,190]
// Each move gives old and next as [x, z] in metres. A slot may cross a sheet boundary.
// Only the changed parked/<day>/<sheet>.bin files are written. All records refer to the
// original survey so a chain or exchange of slots is applied exactly once.
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { args } from '../../life/open.mjs';
import { pack, unpack } from '../pack.mjs';
import { boxOf, sheetAt } from '../../../src/world/sheets.js';

const source = path.resolve(args.dir), out = path.resolve(args.out);
if (source === out) throw Error('Use a separate folder for the revised parking records');
const days = String(args.days ?? '179,190').split(',').map(Number);
const changes = new Map(), targets = new Set(), sheets = new Set();
const key = (sheet, x, z) => sheet + '/' + x + '/' + z;
function slot(p) {
  assert.ok(Array.isArray(p) && p.length === 2 && p.every(Number.isFinite), 'Expected a parking position [x, z]');
  // Match the Float32 positions in parked.bin and the decimetres in parked.mjs.
  const [x, z] = p.map(Math.fround), sheet = sheetAt(x, z);
  assert.ok(sheet, 'Parking position outside the map');
  const [a, b] = boxOf(sheet), px = Math.round((x - a) * 10), pz = Math.round((z - b) * 10);
  return { sheet, px, pz, key: key(sheet, px, pz) };
}
for (const row of JSON.parse(fs.readFileSync(args.moves, 'utf8'))) {
  const a = slot(row.old), b = slot(row.next);
  assert.ok(!changes.has(a.key) && !targets.has(b.key), 'Two moves claim the same space');
  changes.set(a.key, b);
  targets.add(b.key);
  sheets.add(a.sheet);
  sheets.add(b.sheet);
}
assert.ok(changes.size, 'Expected at least one parking position');

function write(rows, day, sheet) {
  const data = {};
  for (const k of ['px', 'pz']) data[k] = Uint16Array.from(rows, q => q[k]);
  data.pn = Uint8Array.from(rows, q => q.n);
  for (const k of ['po', 'pa', 'pb', 'pk']) {
    const values = rows.flatMap(q => Array.from(q.columns[k].subarray(q.start, q.start + q.n)));
    data[k] = k === 'po' ? Uint32Array.from(values) : Uint8Array.from(values);
  }
  return pack([{ name: 'cars', sheet, day, data }]);
}

const results = new Map();
for (const day of days) {
  assert.ok(Number.isInteger(day) && day > 0);
  const folder = path.join('parked', String(day));
  assert.ok(fs.readdirSync(path.join(source, folder)).some(f => f.endsWith('.bin')), 'Missing owner records');
  const records = new Map([...sheets].map(s => [s, []])), seen = new Set(), changed = new Set();
  let moved = 0, stays = 0;
  for (const sheet of sheets) {
    const file = path.join(source, folder, sheet + '.bin');
    if (!fs.existsSync(file)) continue;
    const [item] = await unpack(fs.readFileSync(file));
    assert.ok(item.name === 'cars' && item.sheet === sheet && item.day === day);
    const columns = Object.fromEntries(Object.entries(item.data).map(([k, v]) => [k, v.array ?? v]));
    let start = 0;
    for (const [i, n] of columns.pn.entries()) {
      const px = columns.px[i], pz = columns.pz[i], id = key(sheet, px, pz), to = changes.get(id);
      const next = to ?? { px, pz, sheet, key: id };
      assert.ok(!seen.has(next.key), 'Two parked cars share an owner position on ' + sheet);
      seen.add(next.key);
      if (id !== next.key) {
        moved++;
        stays += n;
        changed.add(sheet);
        changed.add(next.sheet);
      }
      records.get(next.sheet).push({ ...next, columns, start, n });
      start += n;
    }
    for (const k of ['po', 'pa', 'pb', 'pk']) assert.equal(start, columns[k].length);
  }
  for (const sheet of changed) results.set(path.join(folder, sheet + '.bin'), write(records.get(sheet), day, sheet));
  console.log(day, moved, 'assigned spaces moved with', stays, 'stays across', [...changed].sort().join(' ') || 'no sheets');
}
for (const file of results.keys()) {
  if (fs.existsSync(path.join(out, file))) throw Error('Use a new output folder for the parking records');
}
for (const [file, bytes] of results) {
  const dest = path.join(out, file);
  fs.mkdirSync(path.dirname(dest), { recursive: true });
  fs.writeFileSync(dest, bytes, { flag: 'wx' });
}
