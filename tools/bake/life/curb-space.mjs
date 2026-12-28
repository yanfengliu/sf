// Run after the street survey, lanes, bicycles, tracks and an initial lines pass.
//   node tools/bake/life/curb-space.mjs --dir <measured life> --out <separate results>
// Optional --routes points at the last paired publication and --parking at a saved survey.
// For repeat measurements --traffic reads the saved per-lane usage of that publication.
// Install the paired roads.bin and parked.bin together. Refresh lotcars, lots, furniture
// and lines as needed before generating both days. Repeated runs start from the survey.
import fs from 'node:fs';
import { tracks } from './offtrack.mjs';
import { GONE } from '../trees/stand.mjs';
import path from 'node:path';
import assert from 'node:assert/strict';
import { unpack, pack, again } from '../pack.mjs';
import { factsOf } from '../ground/read.mjs';
import { parkingWalls } from '../ground/clearance.mjs';
import { rings } from './doors.mjs';
import { Decks } from '../freeways/stand.mjs';
import { hands } from '../../lib/hand.mjs';
import { Roads, Paths } from '../../../src/world/life/roads.js';
import { heightIn } from '../../../src/world/heights.js';
import { boxOf, sheetAt } from '../../../src/world/sheets.js';
import { SPECS } from '../../../src/world/assets/cars/specs.js';
import { KINDS } from '../../../src/world/things/kinds.js';
import { grow } from '../../../src/world/ground/grow.js';
import { Lay } from '../../../src/world/ground/lay.js';
import { PLACE, CROSS, turnOf } from '../../../src/world/ground/facts.js';
import { body, gap, grid, corridors, clearance, berths } from './traffic-geometry.mjs';
import { ROOT } from '../../data/lib.mjs';
import { traffic } from './traffic-widths.mjs';
import { balance } from './curb-lanes.mjs';

const option = (name, fallback) => {
  const k = process.argv.indexOf('--' + name);
  if (k === -1) return fallback;
  if (!process.argv[k + 1] || process.argv[k + 1].startsWith('--')) throw Error('Expected a path for --' + name);
  return path.resolve(process.argv[k + 1]);
};
const world = path.join(ROOT, 'public/world'), dir = option('dir'), out = option('out');
if (!dir || !out || out === dir) throw Error('Set --dir and a separate --out folder');
const source = option('parking', path.join(world, 'parked.bin')), reference = option('routes', path.join(world, 'life'));
if (source === path.join(out, 'parked.bin') || reference === out) throw Error('Preserve the parking survey and previous routes');
const read = async file => unpack(fs.readFileSync(file));
const bytes = fs.readFileSync(path.join(dir, 'roads.bin')), streets = await unpack(bytes);
const roads = [new Roads(streets), new Paths(streets)], saved = option('traffic');
if (saved && option('routes')) throw Error('Choose either saved --traffic or the paired --routes');
const usage = saved
  ? (await read(saved)).map(({ data }) => Object.fromEntries(Object.entries(data).map(([k, v]) => [k, v.array])))
  : await traffic(reference, streets);
assert.equal(usage.length, roads.length);
for (const [k, r] of roads.entries()) {
  const u = usage[k];
  for (const column of [u.trips, u.width, u.broad, u.commercial]) assert.equal(column.length, r.m * 16);
  for (let i = 0; i < u.trips.length; i++) if (u.trips[i]) {
    if ((i & 7) >= r.lanes(i >> 3) || !u.width[i] || u.width[i] > u.broad[i] || u.commercial[i] > u.trips[i]) {
      throw Error('Saved traffic differs from the measured lanes at ' + (i >> 3));
    }
  }
}
const stops = berths(roads[0], (await read(path.join(dir, 'lines.bin')))[0]);
const rails = await tracks(path.join(dir, 'rails.bin')), hand = await hands();
if (!rails) throw Error('Expected rails.bin beside roads.bin');
const [park] = await again(fs.readFileSync(source)), field = n => park.data[n].array ?? park.data[n];
const pos = field('at'), yaw = field('yaw'), kind = field('kind'), turn = field('turn'), up = field('up'), lean = field('lean');
const [map] = await read(path.join(world, 'land.bin')), base = { ...map, a: map.data.city.array };
const height = (x, z) => heightIn(base, x, z);
const models = park.models.map(n => SPECS.findIndex(q => q.name === n));
assert.ok(models.every(k => k >= 0));
const parked = grid(), cars = Array.from({ length: park.n }, (_, i) => {
  const x = pos[i * 2], z = pos[i * 2 + 1], a = yaw[i] * Math.PI / 720, model = models[kind[i]];
  const q = { ...body(x, z, a, model), i, y: height(x, z) + up[i] / 100, model, a };
  parked.add(q, 10.5); // includes room for both parked neighbours to shift
  return q;
});
const shifts = await balance({ roads, usage, parked, cars, turn, stops, rails, hand });
const items = await again(bytes), eo = items.find(i => i.name === 'edges').data.eo;
(eo.array ?? eo).set(roads[0].eo);
const roadBytes = pack(items), fresh = await unpack(roadBytes), measured = new Roads(fresh);
assert.equal(measured.mark(), roads[0].stamp);
assert.deepEqual(measured.eo, roads[0].eo);
const shape = corridors([measured, new Paths(fresh)], usage);
const used = usage.map(u => u.trips.filter(n => n > 0).length);
console.log('active car lanes', used[0], 'active bicycle lanes', used[1], 'stops', stops.count, 'lane pairs', shifts.length);

// A pedestrian crossing, the frontage of a bell-mouth or a nearby parked car can all
// rule out a move that looks feasible on the road plan. Check them on the grown sheet.
// Wider vehicles can ask for extra room on approaches and at frequently used stops.
// These requests never cause a space to be removed.
const large = new Map();
function truck(p) {
  if (!large.has(p)) large.set(p, { ...p, w: p.broad, soft: true });
  return large.get(p);
}
const bus = p => ({ ...p, kind: 2, soft: true, trips: 0 });
const plans = new Map();
const blocked = (q, p, d) => p.trips ? d < 0 : d < -.6 && Math.abs(q.dx * p.dx + q.dz * p.dz) < .55;
for (const q of cars) {
  if (turn[q.i] >= 100) continue;
  const sheet = sheetAt(q.x, q.z);
  if (!sheet) continue;
  const near = shape.near(q.x, q.z), hits = near.filter(p => blocked(q, p, gap(q, p)));
  const by = stops.near(q.x, q.z);
  for (const s of by) if (!s.curb && gap(q, s) < 0) hits.push(bus(s));
  for (const p of near) if (p.broad > p.w && gap(q, p) < .30) {
    const s = truck(p), d = gap(q, s);
    if (d < 0 && (p.narrow || by.some(b => b.link === p.link && gap(q, b) < 2.5) || p.commercial >= 100 && d < -.075)) hits.push(s);
  }
  if (!hits.length) continue;
  if (!plans.has(sheet)) plans.set(sheet, []);
  plans.get(sheet).push({ q, hits });
}
const other = grid(), [trees] = await read(path.join(world, 'trees.bin')), [things] = await read(path.join(world, 'things.bin'));
function posts(at, size) {
  for (let i = 0; i < at.length / 2; i++) {
    const x = at[2 * i], z = at[2 * i + 1], w = size(i);
    if (w > 0) other.add({ x, z, w }, 7);
  }
}
posts(trees.data.at.array, i => trees.data.kind.array[i * 4] === GONE ? 0 : .32);
const radii = things.kinds.map(n => /head|hung|plate|name|flag|wire/.test(n) ? 0 : Math.min(.55, Math.max(.12, KINDS.find(k => k.name === n)?.r ?? .2)));
posts(things.data.at.array, i => radii[things.data.kind.array[i]]);
const decks = new Decks(), start = performance.now();
const cell = (x, z) => Math.floor((z + 3600) / park.cell) * 96 + Math.floor((x + 9600) / park.cell);
const round = v => Math.round(v * 1000) / 1000, edits = [], drop = new Set();
async function sheetGround(sheet) {
  const D = await factsOf(sheet), box = boxOf(sheet), g = grow(D, box, hand.of(sheet));
  const lay = new Lay(g.lay.P, g.lay.I, g.lay.K, box), paint = grid();
  for (let i = 0; i < D.ck.length; i++) if ((D.ck[i] & 15) !== CROSS.NONE) {
    const t = turnOf(D.ca[i * 2]), dx = Math.cos(t), dz = Math.sin(t);
    const a = D.cr[2 * i], b = D.cr[2 * i + 1], m = (b - a) / 2;
    paint.add({ x: D.cq[i * 2] + dx * m, z: D.cq[i * 2 + 1] + dz * m, dx, dz, l: (a + b) / 2 + .3, w: D.ch[i] / 50 + .45 }, 6);
  }
  const walls = parkingWalls(), drives = grid();
  for (const w of await rings(sheet)) walls.add(w.ring, 1);
  for (let i = 0; i < D.dw.length; i++) drives.add({ x: D.dp[i * 2], z: D.dp[i * 2 + 1], w: D.dw[i] / 20 }, 8);
  return { lay, paint, walls, drives };
}

function obstacle(q, near) {
  for (const p of near) {
    const x = p.x - q.x, z = p.z - q.z;
    const a = Math.max(0, Math.abs(x * q.dx + z * q.dz) - q.l);
    const b = Math.max(0, Math.abs(z * q.dx - x * q.dz) - q.w);
    if (Math.hypot(a, b) < p.w + .05) return true;
  }
  return false;
}

// Shifts in metres along and across the car. Steering adjustments are quarter-degrees
// in the same format as parked.bin. Try the shortest shifts first and prefer the same yaw.
const options = [], along = [0, .18, -.18, .38, -.38, .62, -.62, .95, -.95, 1.35, -1.35, 1.8, -1.8, 2.3, -2.3];
const across = [0, ...[.035, .065, .1, .14, .18, .22, .28, .35, .42, .5, .65, .85, 1, 1.25].flatMap(v => [v, -v])];
for (const b of across) for (const a of along) for (const k of [0, 2, -2, 4, -4, 7, -7, 12, -12, 20, -20]) {
  if (a || b || k) options.push([a, b, k, Math.hypot(a, b) + Math.abs(k) * .035]);
}
options.sort((a, b) => a[3] - b[3]);

// Match the wheelbase, seat and tilt calculations in seat.mjs and reject the wrong deck.
function surface(q, lay) {
  const sample = (f, r) => [q.x + q.dx * f - q.dz * r, q.z + q.dz * f + q.dx * r];
  for (const f of [-.99, -.5, 0, .5, .99]) for (const r of [-1, 0, 1]) {
    if (lay.kind(...sample(q.l * f, q.w * r)) !== PLACE.ROAD) return false;
  }
  const w = SPECS[q.model].wb / 2;
  const y = [lay.at(...sample(w, 0)), lay.at(...sample(-w, 0)), lay.at(...sample(0, .8)), lay.at(...sample(0, -.8))];
  if (y.some(v => !Number.isFinite(v))) return false;
  q.y = (y[0] + y[1]) / 2;
  q.pitch = Math.atan2(y[0] - y[1], w * 2);
  q.roll = Math.atan2(y[2] - y[3], 1.6);
  if (Math.abs(q.pitch) > .6 || Math.abs(q.roll) > .6 || y.some(v => Math.abs(v - q.y) > 1.4)) return false;
  const deck = decks.car(q.x, q.z, q.dx, q.dz, q.y);
  if (deck === false) return false;
  if (deck) { q.y = deck.y; q.pitch = Math.atan(deck.along); q.roll = Math.atan(deck.across); }
  return true;
}
function byTrack(q) {
  if (rails.near(q.x, q.z) > 5.4) return false;
  for (const f of [-1, -.5, 0, .5, 1]) for (const r of [-1, 0, 1]) {
    const x = q.x + q.dx * q.l * f - q.dz * q.w * r, z = q.z + q.dz * q.l * f + q.dx * q.w * r;
    if (rails.near(x, z) < 1.6) return true;
  }
  return false;
}

function shift(q, ground, optional) {
  const base = cell(q.x, q.z), near = parked.near(q.x, q.z), fixed = other.near(q.x, q.z);
  const paint = ground.paint.near(q.x, q.z), drive = ground.drives.near(q.x, q.z);
  const close = p => gap(q, p) < 3.4 && clearance(q, p, ground.lay) < 1.9;
  // A move can cross a triangle boundary. A missing height at the old projection
  // must never make an adjoining section of a ground-level lane disappear.
  const traffic = shape.near(q.x, q.z).filter(p => gap(q, p) < 3.4);
  const heavy = traffic.filter(p => p.broad > p.w && clearance(q, p, ground.lay) < 1.9).map(truck);
  const all = [...stops.near(q.x, q.z).filter(close), ...heavy], was = all.map(p => Math.min(0, gap(q, p)));
  let best = null, price = Infinity;
  for (const [a, b, k, cost] of options) {
    if (cost >= price || optional && cost > .72) break;
    const x = Math.round((q.x + a * q.dx - b * q.dz) * 32) / 32;
    const z = Math.round((q.z + a * q.dz + b * q.dx) * 32) / 32;
    if (cell(x, z) !== base || sheetAt(x, z) !== sheetAt(q.x, q.z)) continue;
    const yaw = q.a + k * Math.PI / 720;
    const n = { ...q, ...body(x, z, yaw, q.model), a: yaw };
    const blocks = p => gap(n, p) < .035 && (!p.deck || clearance(n, p, ground.lay) < 1);
    if (traffic.some(blocks)) continue;
    if (near.some(p => p.i !== q.i && !drop.has(p.i) && Math.abs(p.y - q.y) < 1.65 && gap(n, p) < .18)) continue;
    if (paint.some(p => gap(n, p) < 0) || obstacle(n, fixed)) continue;
    if (drive.some(p => Math.hypot(x - p.x, z - p.z) < p.w + 1.3 && Math.hypot(x - p.x, z - p.z) < Math.hypot(q.x - p.x, q.z - p.z) - .05)) continue;
    // Reject any increase in overlap with a larger truck or a bus at its stop.
    let priceNow = cost;
    for (let i = 0; i < all.length; i++) {
      const d = gap(n, all[i]);
      if (d < was[i] || optional && d < 0) { priceNow = Infinity; break; }
      if (d < 0) priceNow += .5 - d * 2;
    }
    if (priceNow >= price) continue;
    if (byTrack(n) || !surface(n, ground.lay) || Math.abs(n.y - q.y) > .85 || ground.walls.hit(x, z, n.a, n.model, n.y)) continue;
    if (traffic.some(blocks)) continue; // now with its new wheel heights
    best = n;
    price = priceNow;
  }
  return best;
}

let skipped = 0, missing = 0, done = 0, softMoved = 0;
const deferred = [];
for (const [sheet, list] of plans) {
  if (!fs.existsSync(path.join(world, 'sheets', sheet, 'ground.bin'))) { missing += list.length; continue; }
  const g = await sheetGround(sheet), jobs = [];
  for (const { q, hits } of list) {
    const active = hits.map(p => ({ p, d: gap(q, p), h: clearance(q, p, g.lay) }))
      .filter(v => v.h < .65).sort((a, b) => !!a.p.soft - !!b.p.soft || a.d - b.d);
    if (!active.length) { skipped++; continue; }
    const first = active[0], p = first.p, old = q.i;
    const reason = {
      old, sheet, x: q.x, z: q.z, model: q.model, turn: turn[old], link: p.link, lane: p.lane,
      traffic: p.kind === 2 ? 'bus' : p.kind ? 'bike' : p.soft ? 'truck' : 'car',
      trips: p.trips, bodyWidth: round(2 * p.w), depth: round(-first.d), level: round(first.h),
      deck: p.deck, crosswise: !p.soft && !p.trips,
      conflicts: [...new Set(active.map(v => [v.p.soft && v.p.kind === 0 ? 3 : v.p.kind, v.p.link, v.p.lane].join('/')))]
    };
    jobs.push({ q, old, reason, optional: !!p.soft });
  }
  jobs.sort((a, b) => a.optional - b.optional);
  let retry = jobs;
  do {
    const failed = [];
    for (const job of retry) {
      const { q, old, reason, optional } = job, n = shift(q, g, optional);
      if (!n && optional) { failed.push(job); continue; }
      if (!n) drop.add(old);
      else {
        yaw[old] = ((Math.round(n.a * 720 / Math.PI) % 1440) + 1440) % 1440;
        reason.yaw = yaw[old];
        Object.assign(q, n);
        pos[old * 2] = n.x;
        pos[old * 2 + 1] = n.z;
        up[old] = Math.round((n.y - height(n.x, n.z)) * 100);
        lean[old * 2] = Math.round(n.pitch * 200);
        lean[old * 2 + 1] = Math.round(n.roll * 200);
        reason.to = [n.x, n.z];
        if (optional) softMoved++;
      }
      edits.push(reason);
    }
    if (!failed.length || failed.length === retry.length) {
      for (const job of failed) deferred.push(job.reason);
      break;
    }
    retry = failed; // an adjacent shift may have made room
  } while (true);
  if (++done % 10 === 0) console.log(Math.round((performance.now() - start) / 1000) + 's', done, 'of', plans.size, sheet, edits.length, 'adjusted', drop.size, 'removed');
}

// Preserve the original order of every field. The report carries original row numbers,
// even when dropping an obstruction ahead of them renumbers the packed records.
function filter(d) {
  const src = d.array ?? d, n = d.size ?? 1;
  assert.equal(src.length, park.n * n);
  const dst = new src.constructor((park.n - drop.size) * n);
  let j = 0;
  for (let i = 0; i < park.n; i++) if (!drop.has(i)) for (let k = 0; k < n; k++) dst[j++] = src[i * n + k];
  return d.array ? { ...d, array: dst } : dst;
}
const result = pack([{ ...park, n: park.n - drop.size, data: Object.fromEntries(Object.entries(park.data).map(([name, d]) => [name, filter(d)])) }]);
const verify = (await unpack(result))[0];
assert.equal(verify.n, park.n - drop.size);
const groups = Object.groupBy(edits, r => r.crosswise ? 'crosswise' : r.traffic);
const counts = Object.fromEntries(Object.entries(groups).map(([k, a]) => [k, [a.length, a.filter(v => v.to).length, a.filter(v => !v.to).length]]));
const summary = { n: park.n, kept: verify.n, missing, skipped, softMoved, unresolved: deferred.length, counts };
fs.mkdirSync(out, { recursive: true });
fs.writeFileSync(path.join(out, 'roads.bin'), roadBytes);
fs.writeFileSync(path.join(out, 'parked.bin'), result);
if (!saved) fs.writeFileSync(path.join(out, 'traffic.bin'), pack(usage.map(({ trips, width, broad, commercial }, i) => ({
  name: 'usage' + i, data: { trips, width, broad, commercial }
}))));
fs.writeFileSync(path.join(out, 'report.json'), JSON.stringify({ ...summary, shifts, edits, deferred }));
console.log(summary);
