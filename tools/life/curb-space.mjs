// Check a paired parking and road fit against the survey before installing it.
// node tools/life/curb-space.mjs --dir <fit> --parking <survey.bin>
// The saved release inputs are the defaults. For a fresh survey also pass --measured
// for the original roads and --traffic for the new usage table if it is elsewhere.
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { ROOT } from '../data/lib.mjs';
import { unpack } from '../bake/pack.mjs';
import { body, gap, grid, corridors, clearance, berths } from '../bake/life/traffic-geometry.mjs';
import { Roads, Paths } from '../../src/world/life/roads.js';
import { SPECS } from '../../src/world/assets/cars/specs.js';
import { heightIn } from '../../src/world/heights.js';
import { sheetAt } from '../../src/world/sheets.js';

const opt = (name, fallback) => {
  const k = process.argv.indexOf('--' + name);
  return k < 0 ? fallback : path.resolve(process.argv[k + 1]);
};
const work = path.join(ROOT, 'data/work/life'), dir = opt('dir');
if (!dir) throw Error('Expected the folder of the fit after --dir');
const measured = opt('measured', path.join(work, 'parking-input'));
const survey = opt('parking', path.join(work, 'parking-survey.bin'));
const local = path.join(dir, 'traffic.bin');
const widths = opt('traffic', fs.existsSync(local) ? local : path.join(work, 'parking-traffic.bin'));
const read = async file => unpack(fs.readFileSync(file));

// The end of a crosswise car and the side of a diagonal one can both be the closest edge.
{
  const a = body(0, 0, 0, 0), b = body(2, 0, 0, 0), c = body(2, 0, Math.PI / 2, 0);
  assert.ok(Math.abs(gap(a, b) - (2 - SPECS[0].W)) < 1e-9);
  assert.ok(gap(a, c) < 0);
  const d = body(-1.6, 3.6, Math.PI / 4, 0);
  assert.ok(Math.abs(gap(d, c) - gap(c, d)) < 1e-9);
  const deck = { ...a, deck: true, y0: 5, y1: 7 };
  assert.equal(clearance({ ...b, y: 1 }, deck, { at: () => 1 }), 5);
  assert.equal(clearance({ ...b, y: 1 }, a, { at: () => 1 }), 0);
}

const [old] = await read(survey), [now] = await read(path.join(dir, 'parked.bin'));
const report = JSON.parse(fs.readFileSync(path.join(dir, 'report.json'), 'utf8'));
assert.equal(report.n, old.n);
assert.equal(report.kept, now.n);
assert.equal(report.missing, 0);
assert.deepEqual(old.models, now.models);
assert.equal(old.cell, now.cell);
const raw = await read(path.join(measured, 'roads.bin')), fresh = await read(path.join(dir, 'roads.bin'));
const A = new Roads(raw), R = new Roads(fresh), B = new Paths(fresh);
assert.equal(R.mark(), R.stamp);
assert.equal(A.mark(), R.mark());
assert.deepEqual(A.el, R.el);
assert.deepEqual(new Paths(raw).bo, B.bo);
const stops = berths(A, (await read(path.join(measured, 'lines.bin')))[0]);
const offsets = A.eo.slice(), touched = new Set();
for (const q of report.shifts) {
  const { l, shift, before } = q, e = (l >> 1) * 3;
  assert.ok(!(l & 1) && !touched.has(l) && !R.narrow(l) && !R.deck(l));
  assert.equal(R.lanes(l), 1);
  assert.equal(R.lanes(l + 1), 1);
  assert.equal(B.bl[l >> 3] >> (l & 7) & 3, 0);
  assert.ok(!stops.routes.has(l) && !stops.routes.has(l + 1));
  assert.deepEqual([A.eo[e], A.eo[e + 1]], before);
  assert.ok(Number.isInteger(shift) && Math.abs(shift) <= 50 && q.gain >= 3);
  offsets[e] += shift;
  offsets[e + 1] -= shift;
  touched.add(l);
}
assert.deepEqual(R.eo, offsets);
const usage = (await read(widths)).map(({ data }) => Object.fromEntries(Object.entries(data).map(([k, v]) => [k, v.array])));
const shape = corridors([R, B], usage);
const [land] = await read(path.join(ROOT, 'public/world/land.bin')), base = { ...land, a: land.data.city.array };
const edits = new Map(report.edits.map(q => [q.old, q]));
assert.equal(edits.size, report.edits.length);
const cells = grid(), moved = [], models = old.models.map(n => SPECS.findIndex(q => q.name === n));
const P = now.data, O = old.data, ids = new Set(), cell = v => Math.floor(v / old.cell);
let j = 0, dropped = 0, far = 0, tight = Infinity, overhead = Infinity, wider = 0;
for (let i = 0; i < old.n; i++) {
  const r = edits.get(i), oldX = O.at.array[i * 2], oldZ = O.at.array[i * 2 + 1];
  if (r) {
    assert.equal(oldX, r.x);
    assert.equal(oldZ, r.z);
    assert.equal(O.turn.array[i], r.turn);
    assert.ok(r.turn < 100 && r.level < .651 && r.conflicts.length);
    if (r.traffic === 'truck' || r.traffic === 'bus') { assert.ok(r.to); wider++; }
    if (!r.to) { dropped++; continue; }
  }
  const x = P.at.array[j * 2], z = P.at.array[j * 2 + 1], id = x + '/' + z;
  for (const [key, d] of Object.entries(P)) {
    if (r && ['at', 'up', 'lean', 'yaw'].includes(key)) continue;
    const n = d.size ?? 1;
    for (let k = 0; k < n; k++) assert.equal(d.array[j * n + k], O[key].array[i * n + k], key + ' at row ' + i);
  }
  const q = { ...body(x, z, P.yaw.array[j] * Math.PI / 720, models[P.kind.array[j]]), j };
  if (r) {
    assert.deepEqual(r.to, [x, z]);
    assert.equal(P.yaw.array[j], r.yaw);
    assert.equal(cell(x + 9600), cell(oldX + 9600));
    assert.equal(cell(z + 3600), cell(oldZ + 3600));
    assert.equal(sheetAt(x, z), sheetAt(oldX, oldZ));
    assert.ok(!ids.has(id));
    far = Math.max(far, Math.hypot(x - oldX, z - oldZ));
    q.y = heightIn(base, x, z) + P.up.array[j] / 100;
    moved.push(q);
  }
  cells.add(q, 8);
  ids.add(id);
  j++;
}
assert.equal(j, now.n);
assert.equal(dropped, old.n - now.n);
assert.equal(moved.length + dropped, edits.size);
assert.equal(wider, report.softMoved);
assert.ok(far < 2.75);
for (const q of moved) {
  for (const p of cells.near(q.x, q.z)) if (p.j !== q.j) tight = Math.min(tight, gap(q, p));
  // Requery at the packed destination. A footprint over a different street can only be
  // excused by a measured deck height, including where the original projection was absent.
  for (const p of shape.near(q.x, q.z)) if (p.trips && gap(q, p) < 0) {
    assert.ok(p.deck, 'Parked car ' + q.j + ' intersects surface lane ' + p.link);
    const h = clearance(q, p, { at: () => null });
    assert.ok(Number.isFinite(h) && h >= 1, 'Missing deck clearance at car ' + q.j);
    overhead = Math.min(overhead, h);
  }
}
assert.ok(tight >= .17);
console.log('parking rows', old.n, 'to', now.n, 'moved', moved.length, 'optional shifts', wider, 'removed', dropped);
console.log('shifted lane pairs', touched.size, 'furthest move', far.toFixed(3), 'minimum gap', tight.toFixed(3),
  'least deck separation', overhead === Infinity ? 'no crossings' : overhead.toFixed(3));
