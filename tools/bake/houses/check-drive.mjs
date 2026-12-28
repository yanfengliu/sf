// node tools/heavy.mjs bake --as buildings --gb 4 -- node tools/bake/houses/check-drive.mjs
// Check the fitted Grove garage against the released walk and the
// surrounding house. No house numbers, writes or stored room plans.
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { OUT } from '../../build/geo.mjs';
import { hands } from '../../lib/hand.mjs';
import { unpack } from '../pack.mjs';
import { factsOf } from '../ground/read.mjs';
import { houseSections } from '../ground/sections.mjs';
import { centre, recordOf, sampler } from '../../../src/world/town/record.js';
import { knownAt } from '../../../src/world/buildings/known.js';
import { build } from '../../../src/world/buildings/house.js';
import { openings } from '../../../src/world/buildings/openings.js';
import { layout, toWorld } from '../../../src/world/interiors/inside.js';
import { driveAt } from '../../../src/world/interiors/drive.js';
import { place } from '../../../src/world/interiors/stock.js';
import { ways, Ways } from '../../../src/world/interiors/ways.js';
import { boxOf, sheetAt } from '../../../src/world/sheets.js';
import { Lay } from '../../../src/world/ground/lay.js';
import { grow } from '../../../src/world/ground/grow.js';
import { marsh } from '../../../src/world/ponds/belts.js';
import { ponds } from '../../../src/world/ponds/list.js';

const read = name => unpack(fs.readFileSync(path.join(OUT, name + '.bin')));
const [land] = await read('land'), surface = sampler({ ...land, a: land.data.city.array });
let r;
for await (const { table } of houseSections()) {
  for (let i = 0; i < table.n; i++) {
    if (!knownAt(...centre(table, i))?.set?.groveApron) continue;
    assert(!r, 'Multiple houses share the fitted garage');
    r = recordOf(table, table.from + i, surface);
  }
}
assert(r?.o2?.groveApron);
const sheet = sheetAt(...r.o), box = boxOf(sheet), [{ list }] = await read('interiors/' + sheet);
const facts = list.find(([x, z]) => place(x, z) === place(...r.o))?.[2];
const [{ data }] = await read('sheets/' + sheet + '/yard'), hand = await hands({ disk: true });
const yard = Object.fromEntries(Object.entries(data).map(([key, field]) => [key, field.array]));
const { lay } = grow(await factsOf(sheet), box, hand.of(sheet), marsh(yard, box, ponds(await read('ponds'))));
const ground = new Lay(lay.P, lay.I, lay.K, box);

// The level sill still sets the trace. Keep every other furnishing,
// all doors and the visit paths independent of the slope.
const before = { ...r, survey: true, o2: { ...r.o2, groveApron: false } }, ops = openings(r);
assert.deepEqual(ops, openings(before));
const garage = ops.find(o => o.kind === 'garage');
const L = layout(r, ops, facts), base = layout(before, ops, facts), W = new Ways(ways(L));
const z = L.P.zones.find(q => q.ramp), room = L.W.get(z.id), slab = z.y + r.y;
const snapshot = ({ P, F }) => [
  P.zones.map(q => [q.name, q.k, q.y, q.h, q.home, q.loops]),
  P.doors.map(d => [d.a, d.b, d.at, d.kind, d.n, d.w, d.motion]),
  F.pieces.filter(p => p.room !== z.id || p.kind !== 'car').map(p => [p.room, p.kind, p.at, p.n, p.w, p.h, p.d, p.y]),
];
assert.deepEqual(snapshot(L), snapshot(base));
assert.deepEqual(W.gates, new Ways(ways(base)).gates);

// The garage is drawn independently on each side. Check jambs,
// width, depth and head against the recessed outside shutter.
const s = room.segs.find(q => q.doors.some(d => d.garage)), leaf = s.doors.find(d => d.garage);
const [a, b, c] = z.ramp.cut, near = (x, y, tol = 0.002) => assert(Math.abs(x - y) < tol, x + ' versus ' + y);
const local = ([u, v]) => { const [x, , z] = toWorld(r, [u, 0, v]); return W.toPlan(x, z); };
const jambs = [garage.a, garage.b].map(local).sort((p, q) => p[0] - q[0]);
near(jambs[0][0], a); near(jambs[1][0], c);
for (const [, v] of jambs) near(v, b);
near((s.a[0] + leaf.s0) / 1000, a); near((s.a[0] + leaf.s1) / 1000, c);
near(slab + leaf.head / 1000, r.y + garage.y1);
near(s.a[1] / 1000 - 0.1, z.ramp.rows[1][0]);

// Intersect the actual exterior triangles at each sample. Follow the
// ramp from the walk to the slab, then replay the walk to each stall.
function apron(lod) {
  const { pos: P, idx: I, nor: N } = build(r, lod), faces = [];
  const point = i => [...W.toPlan(P[3 * i], P[3 * i + 2]), P[3 * i + 1]];
  for (let i = 0; i < I.length; i += 3) {
    if (N[4 * I[i] + 1] < 12) continue;
    const p = [point(I[i]), point(I[i + 1]), point(I[i + 2])];
    if (p.some(([x, v, y]) => x < a - 0.01 || x > c + 0.01 || v < -0.01 || v > b + 0.01 || y > slab)) continue;
    if (Math.max(...p.map(q => q[2])) - Math.min(...p.map(q => q[2])) > 0.03) faces.push(p);
  }
  assert.equal(faces.length, 2);
  for (const p of faces) for (const [x, v, y] of p) {
    if (v < 0.01) near(y, ground.at(...W.toWorld(x, -0.005)), 0.035);
    else near(y, slab + driveAt(z.ramp, x < (a + c) / 2 ? a : c, b));
  }
}
apron(0); apron(1);
let worst = 0, min = Infinity, samples = 0;
for (let i = 0; i <= 40; i++) {
  const x = a + 0.01 + (c - a - 0.02) * i / 40;
  let last = driveAt(z.ramp, x, 0.64);
  for (let j = 64; j <= 400; j++) {
    const v = j / 100, p = W.floor(x, v, z.y);
    assert.equal(p.room, z.id);
    const h = driveAt(z.ramp, x, v);
    near(p.y, z.y + h);
    min = Math.min(min, slab + h - ground.at(...W.toWorld(x, v)));
    worst = Math.max(worst, Math.abs(h - last) * 100);
    last = h;
    samples++;
  }
  near(last, 0);
}
assert(min > 0.002 && worst < 0.25);
const cars = L.F.pieces.filter(p => p.room === z.id && p.kind === 'car');
assert.equal(cars.length, 3);
const start = [-11.87, 0.765, z.y];
for (const { at: [x, v], n: [u, w] } of [...cars, { at: [-2969, 1080], n: [0, 0] }]) {
  const k = x / 1000 - 1.34 * w - 0.21 * u, t = v / 1000 + 1.34 * u - 0.21 * w;
  const p = W.free(k, t, z.y, 0.215), stop = [k, t, p.y];
  assert.equal(p.room, z.id);
  for (const [from, to] of [[start, stop], [stop, start]]) {
    let at = from;
    for (const [x, v, y] of W.route(...from, ...to, 0.215).slice(1)) {
      const q = W.walk(...at, x, v, 0.215);
      near(q.x, x, 0.04); near(q.z, v, 0.04); near(q.y, y, 0.125);
      at = [q.x, q.z, q.y];
    }
  }
}
console.log('Both panels align,', samples, 'ramp samples, minimum above ground', min.toFixed(3), 'm, grade', worst.toFixed(3), 'and all stalls reachable.');
