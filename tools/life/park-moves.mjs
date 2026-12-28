// Check the owner schedules by position and exercise the same lookups as a click.
//   node tools/life/park-moves.mjs --dir <life> --moves <moves.json> --after <trial> [--days 179,190]
// Also pass --from <old parked.bin> --to <new parked.bin> to compare every displayed space.
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { args } from './open.mjs';
import { unpack } from '../bake/pack.mjs';
import { Cards } from '../../src/world/life/cards.js';
import { boxOf, sheetAt } from '../../src/world/sheets.js';

const movements = JSON.parse(fs.readFileSync(args.moves, 'utf8'));
const routes = new Map(), sheets = new Set(), destinations = new Set();
const address = (x, z) => sheetAt(x, z) + '/' + Math.round(x * 10) + '/' + Math.round(z * 10);
for (const { old, next } of movements) {
  const from = old.map(Math.fround), to = next.map(Math.fround), a = address(...from), b = address(...to);
  assert.ok(sheetAt(...from) && sheetAt(...to) && !routes.has(a) && !destinations.has(b), 'Ambiguous parking move');
  routes.set(a, { from, to, b });
  destinations.add(b);
  sheets.add(sheetAt(...from));
  sheets.add(sheetAt(...to));
}
assert.ok(routes.size);
const field = (item, k) => item.data[k].array ?? item.data[k];
if (args.from || args.to) {
  assert.ok(args.from && args.to, 'Give both --from and --to surveys');
  const counts = new Map(), touched = new Set(), arrived = new Set();
  for (const [file, sign] of [[args.from, 1], [args.to, -1]]) {
    const [p] = await unpack(fs.readFileSync(file)), at = field(p, 'at');
    for (let i = 0; i < p.n; i++) {
      const key = address(at[2 * i], at[2 * i + 1]), mapped = sign === 1 && routes.get(key);
      if (mapped) {
        assert.ok(!touched.has(key), 'Ambiguous source in the parking survey');
        touched.add(key);
      }
      if (sign === -1 && destinations.has(key)) {
        assert.ok(!arrived.has(key), 'Two displayed cars share a destination');
        arrived.add(key);
      }
      const k = mapped ? mapped.b : key;
      counts.set(k, (counts.get(k) ?? 0) + sign);
    }
  }
  assert.equal(touched.size, routes.size, 'Missing source in the parking survey');
  assert.equal(arrived.size, routes.size, 'Missing destination in the adjusted survey');
  for (const difference of counts.values()) assert.equal(difference, 0, 'A parking position differs from the move list');
  console.log('Matched all displayed parking positions,', touched.size, 'in the move list');
}
const reader = trial => async rel => {
  const file = path.join(args.after, rel);
  const src = trial && fs.existsSync(file) ? file : path.join(args.dir, rel);
  return fs.existsSync(src) ? unpack(fs.readFileSync(src)) : null;
};
const before = reader(false), after = reader(true), previous = new Cards(before), current = new Cards(after);
async function schedules(day, get) {
  const slots = new Map();
  for (const sheet of sheets) {
    const q = await get('parked/' + day + '/' + sheet + '.bin');
    if (!q) continue;
    const [r] = q, [x0, z0] = boxOf(sheet);
    assert.ok(q.length === 1 && r.sheet === sheet && r.day === day && r.name === 'cars');
    const [px, pz, pn, po, pa, pb, pk] = ['px', 'pz', 'pn', 'po', 'pa', 'pb', 'pk'].map(k => field(r, k));
    assert.equal(px.length, pn.length);
    assert.equal(pz.length, pn.length);
    let j = 0;
    for (let i = 0; i < px.length; i++) {
      const id = [sheet, x0 * 10 + px[i], z0 * 10 + pz[i]].join('/'), stays = [];
      assert.ok(!slots.has(id) && pn[i], 'Two owner records occupy the same position');
      for (let k = 0; k < pn[i]; k++, j++) {
        assert.ok(pa[j] < pb[j] && pb[j] <= 144 && (!k || pb[j - 1] <= pa[j]));
        stays.push([po[j], pa[j], pb[j], pk[j]]);
      }
      slots.set(id, stays);
    }
    for (const column of [po, pa, pb, pk]) assert.equal(j, column.length);
  }
  return slots;
}
for (const day of String(args.days ?? '179,190').split(',').map(Number)) {
  assert.ok(fs.existsSync(path.join(args.dir, 'parked', String(day))));
  const a = await schedules(day, before), b = await schedules(day, after);
  assert.equal(a.size, b.size);
  let moves = 0, clicks = 0;
  for (const [key, stays] of a) {
    const q = routes.get(key), target = q?.b ?? key;
    assert.ok(JSON.stringify(stays) === JSON.stringify(b.get(target)), 'Changed owner or duration');
    b.delete(target);
    if (!q) continue;
    if (target !== key) moves++;
    for (const [id, start, end, kind] of stays) {
      for (const t of [600 * start, 600 * end - 1]) {
        const x = await previous.owner(...q.from, day, t), y = await current.owner(...q.to, day, t);
        assert.ok(x?.id === id && y?.id === id && y.kind === kind && y.from === 600 * start && y.until === 600 * end, 'Wrong owner at a move');
        const p = await current.space([id], ...q.to, day, t, .2);
        assert.ok(p && Math.hypot(p[0] - q.to[0], p[1] - q.to[1]) < .072, 'Missing parked car');
        clicks++;
      }
    }
  }
  assert.equal(b.size, 0);
  console.log(day, a.size, 'owner schedules checked,', moves, 'moved,', clicks, 'owner and space lookups');
}
