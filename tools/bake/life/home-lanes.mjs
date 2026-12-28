// The first sheet keeps its parked cars in dress.bin, outside the citywide survey.
// Move lanes through gaps in those rows. Keep all parked cars, stop positions, road
// directions and route prices. Run once on the original curb-space fit for both days.
//   node tools/bake/life/home-lanes.mjs --dir <fit> --life <life> --out <adjusted fit>
// Optional --traffic gives the per-lane use from curb-space for a different survey.
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { args, ROOT } from '../../life/open.mjs';
import { unpack, again, pack } from '../pack.mjs';
import { ground, G } from './footways.mjs';
import { tracks } from './offtrack.mjs';
import { body, gap, grid, corridors, clearance, berths } from './traffic-geometry.mjs';
import { Roads, Paths } from '../../../src/world/life/roads.js';
import { SPECS } from '../../../src/world/assets/cars/specs.js';
import { heightIn } from '../../../src/world/heights.js';
import { HOME, sheetAt, boxOf } from '../../../src/world/sheets.js';

const dir = path.resolve(args.dir), life = path.resolve(args.life), out = path.resolve(args.out);
for (const f of ['parked.bin', 'roads.bin']) {
  if (fs.existsSync(path.join(out, f))) throw Error('Keep the original fit and use an empty output folder');
}
const world = path.join(ROOT, 'public/world');
const read = async f => unpack(fs.readFileSync(f));
const bytes = fs.readFileSync(path.join(dir, 'roads.bin')), items = await unpack(bytes);
const R = new Roads(items), B = new Paths(items);
assert.equal(R.mark(), R.stamp);
assert.equal(B.mark(), R.stamp);
const usage = (await read(args.traffic ?? path.join(ROOT, 'data/work/life/parking-traffic.bin')))
  .map(({ data }) => Object.fromEntries(Object.entries(data).map(([k, a]) => [k, a.array ?? a])));
const [U, V] = usage;
assert.equal(usage.length, 2);
for (const u of usage) for (const k of ['trips', 'width', 'broad']) assert.equal(u[k].length, 16 * R.m);
const rails = await tracks(path.join(life, 'rails.bin')), site = await ground(HOME);
const [lines] = await read(path.join(life, 'lines.bin')), stops = berths(R, lines);
const [dress] = await read(path.join(world, 'dress.bin')), [map] = await read(path.join(world, 'land.bin'));
const base = { ...map, a: map.data.city.array }, seat = { at: (x, z) => site.height(x, z) };
const parked = grid(), incoming = corridors([R, B], usage), queue = new Map();
function addCar(x, z, y, yaw, model, i) {
  const q = { ...body(x, z, yaw, SPECS.findIndex(s => s.name === model)), i, y };
  parked.add(q, 15);
  return q;
}
for (const [i, [k, x, y, z, a]] of dress.list.cars.entries()) {
  const q = addCar(x, z, y, a, dress.list.models[k], i);
  for (const p of incoming.near(x, z)) {
    const d = gap(p, q);
    if (!p.trips || d >= 0 || clearance(q, p, seat) >= .65) continue;
    const l = p.link & ~1;
    if (!queue.has(l)) queue.set(l, { l, priority: 0 });
    const row = queue.get(l);
    row[p.kind ? 'bike' : 'car'] = true;
    row.priority -= d * p.trips;
  }
}
// Also check adjacent spaces from the main survey, especially along the sheet edges.
const parking = fs.readFileSync(path.join(dir, 'parked.bin')), [P] = await unpack(parking);
const field = k => P.data[k].array ?? P.data[k];
const xy = field('at'), yaw = field('yaw'), kind = field('kind'), up = field('up');
const [x0, z0, x1, z1] = boxOf(HOME);
for (let i = 0; i < P.n; i++) {
  const x = xy[i * 2], z = xy[i * 2 + 1];
  if (x < x0 - 18 || x > x1 + 18 || z < z0 - 18 || z > z1 + 18) continue;
  addCar(x, z, heightIn(base, x, z) + up[i] / 100, yaw[i] * Math.PI / 720, P.models[kind[i]], i + dress.list.cars.length);
}

const rows = [...queue.values()].filter(({ l }) => !R.deck(l) && !B.painted(l) && !B.painted(l + 1)
  && R.corners(l).every(p => sheetAt(...p) === HOME)).sort((a, b) => b.priority - a.priority);
function byTrack(l) {
  const len = R.len[l >> 1], n = Math.max(1, Math.ceil(len));
  for (let i = 0; i <= n; i++) if (rails.near(...R.point(l, i * len / n)) < 4.5) return true;
  return false;
}

// The stop table numbers the lanes from the left. Even a short approach to an
// actual stop retains its offset, including the sideways distance the bus pulls in.
const boarding = new Set();
{
  const d = Object.fromEntries(Object.entries(lines.data).map(([k, v]) => [k, v.array ?? v]));
  let turn = 0, stop = 0;
  for (let p = 0; p < d.pm.length; p++) {
    if (d.pm[p]) {
      const route = new Uint16Array(d.pd[p] + 1);
      R.read(d.pe[p], d.pc, turn, turn + d.pd[p], route, 0);
      for (let k = 0; k < d.pm[p]; k++, stop++) boarding.add(route[d.st[stop]] * 8 + d.sl[stop]);
    }
    turn += d.pd[p];
  }
}

// Measure the centres and both edges against the built street. The coarse search
// favours clearing whole rows, then smaller overlaps, including the widest trucks.
// Check the selected changes again at 40 cm spacing with the full sweep.
const cm = v => Math.round(100 * v);
function profile(T, l, i, fine = false) {
  const u = T === R ? U : V, lane = l * 8 + i, p = T.lane(l, i);
  const w = Math.max(T === R ? 1.025 : .36, u.width[lane] / 2000);
  const width = Math.max(w, u.broad[lane] / 2000), hits = new Map(), trucks = new Map();
  const centres = [], edges = [];
  let outside = false, rail = false, missing = false;
  for (let k = 1; k < p.n; k++) {
    const x = p.x[k - 1], z = p.z[k - 1], a = p.x[k] - x, b = p.z[k] - z, len = Math.hypot(a, b);
    if (len < .001) continue;
    const dx = a / len, dz = b / len, near = new Set(), m = Math.ceil(len / (fine ? .4 : .65));
    const span = { x: x + a / 2, z: z + b / 2, dx, dz, l: len / 2, w };
    for (let j = 0; j <= m; j++) {
      const X = x + a * j / m, Z = z + b * j / m, t = (p.s[k - 1] + len * j / m) / p.len;
      if (j % 8 === 0 || j === m) for (const q of parked.near(X, Z)) near.add(q);
      if (sheetAt(X, Z) !== HOME) outside = true;
      if (fine && rails.near(X, Z) < (T === B ? 2.15 : 2.42)) rail = true;
      if (site.kind(X, Z) !== G.ROAD) centres.push(t);
      for (const s of [-w, w]) if (site.kind(X - dz * s, Z + dx * s) !== G.ROAD) edges.push(t);
    }
    for (const q of near) {
      const d = gap(q, span);
      if (d > Math.max(.35, width - w + .04)) continue;
      const h = clearance(q, span, seat);
      if (!Number.isFinite(h)) { missing = true; continue; }
      if (h > .65) continue;
      const depth = (fine ? 0 : .04) - d;
      if (depth > 0) hits.set(q.i, Math.max(hits.get(q.i) ?? 0, depth));
      const large = -gap(q, { ...span, w: width });
      if (large > 0) trucks.set(q.i, Math.max(trucks.get(q.i) ?? 0, large));
    }
  }
  const remaining = [...hits.values()].filter(d => d > .04).length;
  const depth = [...hits.values()].reduce((s, v) => s + v, 0), trips = u.trips[lane];
  const score = (remaining + depth * .7) * (trips ? 1 + Math.min(3, Math.log10(trips + 1)) * .13 : .15)
    + [...trucks.values()].reduce((s, v) => s + .1 + v * .05, 0);
  return { p, o: cm(T.off(l, i)), hits, trucks, centres, edges, outside, rail, missing, remaining, score };
}
function safe(a, b, fine = false) {
  if (fine && a.p.n === b.p.n && a.p.x.every((x, j) => x === b.p.x[j] && a.p.z[j] === b.p.z[j])) return true;
  if (b.outside || b.missing || b.rail) return false;
  for (const k of ['centres', 'edges']) {
    if (b[k].length > a[k].length) return false;
    if (fine && b[k].some(t => !a[k].some(v => Math.abs(v - t) < .017))) return false;
  }
  for (const k of ['hits', 'trucks']) for (const [i, d] of b[k]) if (d > (a[k].get(i) ?? 0) + .001) return false;
  return true;
}

// Each road has two starting offsets and a single step between parallel lanes.
// For the initial search price one lane at a time. Install a whole street only
// after checking that both directions and all their lanes fit together.
function trial(T, l, i, limit) {
  const p = T === B ? B.bo : R.eo, k = T === B ? l : 3 * (l >> 1) + (l & 1);
  const base = p[k], ref = profile(T, l, i), options = new Map([[ref.o, ref]]);
  function set(value) {
    p[k] = value;
    T.pieces.delete(8 * l + i);
    if (T === B) T.cut?.delete(l);
  }
  for (let d = 5; d <= limit; d += 5) for (const delta of [-d, d]) {
    if (T === B && delta >= 100) continue;
    set(base + delta);
    const v = profile(T, l, i);
    if (safe(ref, v)) options.set(v.o, v);
  }
  set(base);
  return { ref, options };
}
const moved = { car: 0, bike: 0 }, cleared = { ...moved };
function record(k, a, b) {
  moved[k] += a.filter((v, i) => v.o !== b[i].o).length;
  cleared[k] += a.reduce((sum, v, i) => sum + v.hits.size - b[i].hits.size, 0);
}
const cost = (a, b) => b.score + .001 * Math.abs(a.o - b.o);
function pair(l, step) {
  const [a, b] = [l, l + 1].map(q => trial(R, q, 0, stops.routes.has(q) ? 0 : 285));
  const clear = Math.max(235, Math.ceil((Math.max(2050, U.broad[8 * l]) + Math.max(2050, U.broad[8 * (l + 1)])) / 20) + 13);
  const old = a.ref.o + b.ref.o, narrow = R.narrow(l);
  let best = .25, result;
  for (const v of a.options.values()) for (const w of b.options.values()) {
    const space = v.o + w.o;
    if (narrow ? space !== old : space < Math.min(clear, old) || space > Math.max(360, old) || Math.min(v.o, w.o) < -115) continue;
    // A lateral shift changes how early two cars can meet at the next junction.
    if (R.rank(l) < 5 && a.ref.remaining + b.ref.remaining <= v.remaining + w.remaining) continue;
    const gain = a.ref.score + b.ref.score - cost(a.ref, v) - cost(b.ref, w);
    if (gain > best) { best = gain; result = [v.o, w.o, step]; }
  }
  return result;
}

// Two lanes moving the same way need space even if the outer lane is busier.
// Keep the inner gap when both sides carry traffic, and keep every boarding lane
// in its original place. Wider one-way streets need room for the turns as well.
function parallel(l, old) {
  const sides = [l, l + 1].map(q => Array.from({ length: R.lanes(q) },
    (_, i) => trial(R, q, i, boarding.has(8 * q + i) ? 0 : 130)));
  const both = sides.every(s => s.length);
  function sets(d, step) {
    const list = sides[d], q = l + d, choices = [];
    if (!list.length) return [{ start: old[d], score: 0, gain: 0 }];
    for (const start of list[0].options.keys()) {
      if (both && start < 85) continue;
      const v = list.map((p, i) => p.options.get(start + step * i));
      if (v.some(p => !p)) continue;
      const outer = v.at(-1).o / 100;
      if (V.trips[q * 8] && outer > B.off(q) + .001 && outer > R.off(q, v.length - 1)) continue;
      choices.push({
        start, score: v.reduce((s, p, i) => s + cost(list[i].ref, p), 0),
        gain: v.reduce((s, p, i) => s + list[i].ref.remaining - p.remaining, 0)
      });
    }
    return choices;
  }
  const previous = sides.flat().reduce((s, v) => s + v.ref.score, 0);
  let best = .25, result;
  for (let h = old[2]; h >= Math.min(280, old[2]); h -= 5) {
    const right = sets(0, h), left = sets(1, h);
    for (const a of right) for (const b of left) {
      if (both && a.start + b.start < old[0] + old[1]) continue;
      // Moving parallel lanes can delay a turn even when the overlap is shallower.
      if (a.gain + b.gain <= 0) continue;
      const gain = previous - a.score - b.score - .002 * (old[2] - h);
      if (gain > best) {
        best = gain;
        result = [a.start, b.start, h];
      }
    }
  }
  return result;
}
for (const { l, car } of rows) {
  if (!car || byTrack(l) || Math.max(R.lanes(l), R.lanes(l + 1)) >= 3) continue;
  const at = 3 * (l >> 1), old = R.eo.slice(at, at + 3), single = R.lanes(l) === 1 && R.lanes(l + 1) === 1;
  // Moving both lanes on a one-way bus route can block a following turn.
  if ((!R.lanes(l) || !R.lanes(l + 1)) && (stops.routes.has(l) || stops.routes.has(l + 1))) continue;
  const next = single ? pair(l, old[2]) : !R.narrow(l) && parallel(l, old);
  if (!next) continue;
  const lanes = [l, l + 1].flatMap(q => Array.from({ length: R.lanes(q) }, (_, i) => [q, i]));
  const check = () => lanes.map(([q, i]) => profile(R, q, i, true));
  function install(triple) {
    R.eo.set(triple, at);
    for (const [q, i] of lanes) R.pieces.delete(q * 8 + i);
  }
  const before = check();
  install(next);
  const after = check();
  // Check the gain again with the finer samples and without the search margin.
  const count = a => a.reduce((n, v) => n + v.hits.size, 0);
  const clears = single && R.rank(l) >= 5 || count(after) < count(before);
  if (clears && after.every((v, i) => safe(before[i], v, true))) record('car', before, after);
  else install(old);
}

// Changing a bicycle line also changes where the turns meet the lines that
// precede and follow it. Test all of those shortened or lengthened ends too.
function choose(l, choices) {
  const node = B.from(l), old = B.bo[l];
  const links = [...new Set([l, ...B.exits(l), ...B.come.subarray(B.into[node], B.into[node + 1])])];
  function set(o) {
    B.bo[l] = o;
    for (const q of links) { B.cut.delete(q); B.pieces.delete(8 * q); }
  }
  const check = () => links.map(q => profile(B, q, 0, true));
  const before = check();
  for (const { o } of choices.sort((a, b) => b.gain - a.gain)) {
    set(o);
    const after = check();
    if (after.every((v, i) => safe(before[i], v, true))) {
      record('bike', before, after);
      return;
    }
  }
  set(old);
}
for (const row of rows) if (row.bike) for (const l of [row.l, row.l + 1]) {
  if (!V.trips[l * 8]) continue;
  const { ref, options } = trial(B, l, 0, 390);
  if (!ref.remaining) continue;
  const opposite = R.lanes(l ^ 1), inner = R.off(l, R.lanes(l) - 1);
  const middle = opposite ? (R.off(l, 0) - R.off(l ^ 1, 0)) / 2 : -Infinity;
  const choices = [];
  for (const v of options.values()) {
    const at = v.o / 100, side = at - inner;
    if (side < .08 || at < middle + .42 || at > R.eh[l] / 10 - .45) continue;
    if (opposite && at + B.off(l ^ 1) < .84) continue;
    const gain = ref.score - cost(ref, v) - (side < 1.72 ? .07 : 0);
    if (gain > .18) choices.push({ gain, o: v.o });
  }
  if (choices.length) choose(l, choices);
}

const result = await again(bytes);
for (const [name, key, values] of [['edges', 'eo', R.eo], ['bikes', 'bo', B.bo]]) {
  const column = result.find(r => r.name === name).data[key];
  (column.array ?? column).set(values);
}
fs.mkdirSync(out, { recursive: true });
fs.writeFileSync(path.join(out, 'roads.bin'), pack(result), { flag: 'wx' });
fs.writeFileSync(path.join(out, 'parked.bin'), parking, { flag: 'wx' });
for (const k of ['car', 'bike']) console.log(HOME, k, moved[k], 'offsets adjusted,', cleared[k], 'lane and parking overlaps cleared');
