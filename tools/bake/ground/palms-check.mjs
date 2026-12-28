// Check both painted sheets at their join, the late building, street
// furniture and every parked tyre by C3.4. The optional argument is a
// staged world tree with the same layout as public/world.
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { unpack } from '../pack.mjs';
import { hands } from '../../lib/hand.mjs';
import { OUT } from '../../build/geo.mjs';
import { factsOf } from './read.mjs';
import { wheelFit } from './wheel-fit.mjs';
import { turnOf } from '../../../src/world/ground/facts.js';
import { Roads, Paths } from '../../../src/world/life/roads.js';
import { Walk } from '../../../src/life/net.js';
import { WORK } from '../../data/lib.mjs';
import { johnsonPoint } from './palms.mjs';
import { body, grid, corridors, berths, gap as separation } from '../life/traffic-geometry.mjs';
import { SPECS } from '../../../src/world/assets/cars/specs.js';
import { boxOf } from '../../../src/world/sheets.js';
import { grow } from '../../../src/world/ground/grow.js';
import { Lay } from '../../../src/world/ground/lay.js';
import { sampler, centre, recordOf, unfold } from '../../../src/world/town/record.js';
import * as port from '../../../regions/islands/portico.js';
import { shifts } from '../../../regions/islands/things.js';

const root = process.argv[2] || OUT, read = name => unpack(fs.readFileSync(path.join(root, name + '.bin')));
const [land] = await read('land'), base = sampler({ ...land, a: land.data.city.array });
const town = unfold(...await read('homes/0')), home = recordOf(town, 259, base);
assert.deepEqual(centre(town, 259), port.centre);
assert.deepEqual([home.un, home.fl, home.use, home.year, home.ring.length], [148, 6, 'MRES', 2025, port.outline.length]);
assert(Math.abs(home.y - port.front) <= .021);
assert(Math.abs(home.y + home.h - port.top) <= .041);
const hand = await hands(), sheets = [];
for (const name of ['N1', 'N2']) {
  const f = await factsOf(name, path.join(root, 'sheets'));
  const g = grow(f, boxOf(name), hand.of(name));
  sheets.push(new Lay(g.position, g.index, [], [3950, -2305, 4105, -2111]));
}
function at(x, z) {
  let high = -Infinity;
  for (const s of sheets) if (s.find(x, z) >= 0) high = Math.max(high, s.y);
  assert(Number.isFinite(high), 'ground missing at ' + [x, z]);
  return high;
}
const y = (u, v) => at(...port.world(u, v));
let points = 0, low = Infinity, high = -Infinity, step = 0, seam = 0;
for (let v = -22; v < 85; v += .3) for (let u = .25; u < 58.5; u += .32) {
  if (v <= -.404 * u + .4) continue;
  const h = y(u, v);
  low = Math.min(low, h);
  high = Math.max(high, h);
  step = Math.max(step, Math.abs(h - y(u + .16, v)), Math.abs(h - y(u, v + .16)));
  points++;
}
const edge = boxOf('N2')[1];
for (let i = 0; i < 5000; i++) {
  const x = 3978 + i * .005;
  seam = Math.max(seam, Math.abs(at(x, edge - .002) - at(x, edge + .002)));
}
console.log('ground points', points, { low, high, step, seam });
assert(low > 3.85 && high < 5.1 && step < .075 && seam < .03);

const cars = [];
const { supports } = wheelFit((x, z) => [at(x, z)], base);
let gap = 0, sink = 0;
for (const file of ['things', 'bushes', 'parked']) {
  const [m] = await read(file), D = Object.fromEntries(Object.entries(m.data).map(([k, v]) => [k, v.array]));
  const moved = new Set();
  let tested = 0, peak = 0;
  for (let i = 0; i < m.n; i++) {
    const x = D.at[2 * i], z = D.at[2 * i + 1];
    if (x < 3960 || x > 4100 || z < -2290 || z > -2118) continue;
    const [u, v] = port.local(x, z);
    if (u < -11 || u > 68 || v + .404 * u < -10 || v > 91) continue;
    const Y = base(x, z) + (D.up ?? D.rise)[i] / 100;
    tested++;
    if (file === 'parked') {
      const model = SPECS.findIndex(s => s.name === m.models[D.kind[i]]);
      assert(model >= 0);
      const q = { ...body(x, z, D.yaw[i] * Math.PI / 720, model), model };
      cars.push(q);
      for (const h of supports(q, D.lean[i * 2] / 200, D.lean[i * 2 + 1] / 200)) {
        gap = Math.max(gap, Y - h);
        sink = Math.max(sink, h - Y);
      }
      continue;
    }
    const planted = file === 'bushes' ? .07 * D.size[i * 2] : 0;
    peak = Math.max(peak, Math.abs(Y + planted - at(x, z)));
    if (file === 'things' && m.kinds[D.kind[i]] === 'light_hyde') {
      for (const q of shifts) {
        assert(Math.hypot(q[0] - u, q[1] - v) > .65, 'lamp left in the east wall');
        if (Math.hypot(q[2] - u, q[3] - v) < .035) moved.add(q);
      }
      const door = port.garden.at;
      assert(Math.hypot(u - door[0], v - door[1]) > 2, 'lamp across the garden entrance');
    }
  }
  console.log(file, tested, 'maximum height error', peak);
  assert(tested > 0 && peak < .055);
  if (file === 'things') assert.equal(moved.size, shifts.length);
}
console.log('tyre gap and sink', gap, sink);
assert(gap < .03 && sink < .045);

// Measure against the marked crossing, the full foot lines and all
// active turns. The crossing includes the arm from the curb to the walk.
const objects = file => unpack(fs.readFileSync(file));
const routes = await objects(path.join(OUT, 'life/roads.bin'));
const R = new Roads(routes), B = new Paths(routes);
const traffic = await objects(path.join(WORK, 'life/parking-traffic.bin'));
const usage = traffic.map(({ data }) => Object.fromEntries(Object.entries(data).map(([k, v]) => [k, v.array])));
const lanes = corridors([R, B], usage);
const [lines] = await objects(path.join(WORK, 'life/parking-input/lines.bin'));
const stops = berths(R, lines);
const curves = grid();
const [gx, gz] = johnsonPoint(0, 0);
for (let link = 0; link < R.m * 2; link++) for (let lane = 0; lane < R.lanes(link); lane++) {
  const k = link * 8 + lane;
  if (!usage[0].trips[k]) continue;
  const edge = R.lane(link, lane);
  if (Math.hypot(edge.x[edge.n - 1] - gx, edge.z[edge.n - 1] - gz) > 64) continue;
  for (const m of R.exits(link)) {
    if (m === (link ^ 1)) continue;
    const turn = R.curve(link, lane, m, R.onto(link, lane, m));
    if (!turn.len) continue;
    for (let j = 0, n = Math.ceil(turn.len / .4); j <= n; j++) {
      const { x, z, dx, dz } = R.at(turn, j * turn.len / n, {}), len = Math.hypot(dx, dz);
      if (len < .001) continue;
      curves.add({ x, z, dx: dx / len, dz: dz / len, l: 2.4, w: Math.max(.94, usage[0].broad[k] / 2000) }, 10);
    }
  }
}
function segment([x, z], [u, v], w) {
  const d = Math.hypot(u - x, v - z);
  assert(d > 0);
  return { x: (x + u) / 2, z: (z + v) / 2, dx: (u - x) / d, dz: (v - z) / d, l: d / 2, w };
}
const feet = [], walk = new Walk(await objects(path.join(WORK, 'life/walk.bin')));
for (let e = 0; e < walk.m; e++) {
  const end = walk.from[e + 1], a = walk.shape;
  for (let k = walk.from[e] + 1; k < end; k++) {
    const x = a[2 * k - 2], z = a[2 * k - 1], u = a[2 * k], v = a[2 * k + 1];
    const len = Math.hypot(x - u, z - v);
    if (len && Math.hypot(x - gx, z - gz) < 65 + len) feet.push(segment([x, z], [u, v], 0));
  }
}
const front = await factsOf('N1', path.join(root, 'sheets'));
const cross = [];
for (let i = 0; i < front.ch.length; i++) {
  const x = front.cq[2 * i], z = front.cq[2 * i + 1];
  if (Math.hypot(x - gx, z - gz) > 40) continue;
  const a = turnOf(front.ca[2 * i]), end = r => [x + Math.cos(a) * r, z + Math.sin(a) * r];
  cross.push(segment(end(-front.cr[2 * i]), end(front.cr[2 * i + 1]), front.ch[i] / 50));
}
assert(feet.length && cross.length && cars.length === 3);
const aisle = segment(johnsonPoint(0, 0), johnsonPoint(0, 9), port.garage.width / 2 + .7);
const min = (q, set) => Math.min(Infinity, ...set.map(p => separation(q, p)));
const gaps = [];
for (const q of cars) {
  const { x, z } = q;
  const traffic = lanes.near(x, z).map(p => ({ ...p, w: p.trips ? Math.max(p.broad, p.kind ? .42 : .94) : 1.06 }));
  const moving = Math.min(min(q, traffic), min(q, curves.near(x, z)), min(q, stops.near(x, z)));
  const walk = min(q, feet), apron = separation(q, aisle), stripes = min(q, cross);
  const other = min(q, cars.filter(p => p !== q));
  gaps.push([walk, apron, moving, stripes, other]);
  assert(walk > .9 && apron > 1.8 && moving > .6 && stripes > 1 && other > 1, 'Johnson approach ' + gaps.at(-1));
}
console.log('walk, garage, traffic, crossing, next bumper',
  gaps[0].map((_, i) => Math.min(...gaps.map(g => g[i])).toFixed(3)));
