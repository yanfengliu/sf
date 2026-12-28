// Reseat parked cars after fitting Yerba Buena Island. Keep the survey,
// the owner's space on both days and the renderer's cell ordering together.
//   node tools/bake/ground/island-parking.mjs <roads.bin> <parked.bin> <stays.json> <fresh folder>
//   node tools/bake/ground/island-parking.mjs <roads.bin> <parked.bin> --check
// Use parking-stays.mjs on the original days. Follow with lotcars.mjs,
// lots.mjs, things.mjs, --check and both park-moves scripts. See the island
// notes for the order. All coordinates refer to the same street survey.
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { again, unpack, pack } from '../pack.mjs';
import { Walk, spot } from '../../../src/life/net.js';
import { Roads, Paths } from '../../../src/world/life/roads.js';
import { heightIn } from '../../../src/world/heights.js';
import { Shape } from '../../../src/world/assets/cars/body.js';
import { SPECS } from '../../../src/world/assets/cars/specs.js';
import { grid, body, gap, corridors, clearance, berths } from '../life/traffic-geometry.mjs';
import { ground, streets, survey } from './isle-drive.mjs';
import { WORK } from '../../data/lib.mjs';
import { OUT } from '../../build/geo.mjs';
import { FINE, H, SOFT, TURN, W } from '../../../src/world/ground/yards.js';
import { boxOf, sheetAt } from '../../../src/world/sheets.js';
import { KINDS } from '../../../src/world/things/kinds.js';
import { CROSS, turnOf } from '../../../src/world/ground/facts.js';
import { factsOf } from './read.mjs';
import { bridge } from './island-mesh.mjs';
import { parkingWalls } from './clearance.mjs';
import { rings } from '../life/doors.mjs';

const [roadFile, file, records, output] = process.argv.slice(2);
const check = records === '--check';
assert(roadFile && file && records && (check ? !output : output && !fs.existsSync(output)),
  'Pass the roads, parked cars, stays and a fresh output folder, or use --check');

const read = f => unpack(fs.readFileSync(f));
const [park] = await again(fs.readFileSync(file));
const net = await read(roadFile), R = new Roads(net), B = new Paths(net);
assert.equal(R.stamp, 3596988934, 'recheck island link numbers');
const traffic = await read(path.join(WORK, 'life/parking-traffic.bin'));
const usage = traffic.map(({ data }) => Object.fromEntries(Object.entries(data).map(([k, v]) => [k, v.array])));
const lanes = corridors([R, B], usage);
const [lines] = await read(path.join(WORK, 'life/parking-input/lines.bin'));
const stops = berths(R, lines);
const [l] = await read(path.join(OUT, 'land.bin'));
const land = { ...l, a: l.data.city.array }, base = (x, z) => heightIn(land, x, z);
const at = await ground(), lay = { at: (x, z) => at(x, z, true)[0] };
const models = park.models.map(n => SPECS.findIndex(q => q.name === n));
const D = Object.fromEntries(Object.entries(park.data).map(([k, v]) => [k, v.array ?? v]));
const pairs = [], places = grid();
// Include the nine spaces at Pier E2 as neighbours only.
for (let i = 0; i < park.n; i++) {
  const x = D.at[2 * i], z = D.at[2 * i + 1];
  if (x < 4170 || x > 5175 || z < -1499 || z > -727) continue;
  const a = D.yaw[i] * Math.PI / 720, model = models[D.kind[i]];
  const q = { ...body(x, z, a, model), i, a, model, y: D.up[i] / 100 + base(x, z), lot: D.lot[i], turn: D.turn[i] };
  places.add(q, 8); pairs.push(q);
}
// Add the swept path through the junction at the end of each active lane.
const curves = grid();
for (const [link] of streets) for (const l of [link, link ^ 1]) for (let lane = 0; lane < R.lanes(l); lane++) {
  const k = l * 8 + lane;
  if (!usage[0].trips[k]) continue;
  for (const m of R.exits(l)) {
    if (m === (l ^ 1)) continue;
    const p = R.curve(l, lane, m, R.onto(l, lane, m));
    if (!p.len) continue;
    for (let j = 0, n = Math.ceil(p.len / .6); j <= n; j++) {
      const { x, y, z, dx, dz } = R.at(p, j * p.len / n, {}), mag = Math.hypot(dx, dz); if (mag < .001) continue;
      curves.add({ x, z, y, dx: dx / mag, dz: dz / mag, l: 2.4, w: Math.max(.94, usage[0].width[k] / 2000), link: l, to: m }, 8);
    }
  }
}
function seat(q) {
  const { x, z, dx, dz, l, w } = q, wb = SPECS[q.model].wb / 2;
  const sample = (f, r) => at(x + dx * f - dz * r, z + dz * f + dx * r, true);
  const [a, b, d, e] = [[wb, 0], [-wb, 0], [0, .8], [0, -.8]].map(p => sample(...p)[0]);
  const y = (a + b) / 2, pitch = Math.atan2(a - b, wb * 2), roll = Math.atan2(d - e, 1.6);
  const p = [];
  for (const f of [-1, -.5, 0, .5, 1]) for (const r of [-1, 0, 1]) {
    const [h, kind] = sample(l * f, w * r);
    p.push([kind, Math.abs(h - (y + Math.tan(pitch) * l * f + Math.tan(roll) * w * r))]);
  }
  const c = p.map(q => q[0]), err = Math.max(...p.map(q => q[1]));
  return { y, pitch, roll, c, err };
}

const geo = bridge();
const groundDir = process.env.SF_SHEETS || path.join(OUT, 'sheets');
const sources = process.env.SF_OBJECTS || OUT;
const obstacles = grid(), lineside = grid(), walls = parkingWalls(), garages = grid();
const yards = {}, spaces = [];
function inside(x, z) { return x >= 4190 && x <= 5160 && z >= -1472 && z <= -750; }
for (const key of ['N2', 'O2', 'N3', 'O3']) {
  const [y] = await read(path.join(groundDir, key, 'yard.bin'));
  const [x0, z0, x1, z1] = boxOf(key), d = y.data;
  yards[key] = (x, z) => d.id.array[Math.floor((z - z0) * H / (z1 - z0)) * W + Math.floor((x - x0) * W / (x1 - x0))];
  const P = d.fa.array;
  for (let i = 0; i < P.length; i += 4) {
    const x = x0 + P[i] / FINE, z = z0 + P[i + 1] / FINE;
    const u = x0 + P[i + 2] / FINE - x, v = z0 + P[i + 3] / FINE - z, d = Math.hypot(u, v);
    if (d > .01) lineside.add({ x: x + u / 2, z: z + v / 2, dx: u / d, dz: v / d, l: d / 2, w: .1, type: 'rail' }, 6);
  }
  const A = d.sa.array, K = d.sk.array;
  for (let i = 0; i < K.length / 4; i++) {
    const x = x0 + A[i * 3] / FINE, z = z0 + A[i * 3 + 1] / FINE, t = A[i * 3 + 2] / TURN;
    const dx = Math.cos(t), dz = Math.sin(t), wide = K[4 * i + 1] / 50, deep = K[4 * i + 2] / 25;
    for (let j = 0; j < K[4 * i]; j++) {
      const a = x + dx * (j + .5) * wide - dz * deep / 2, b = z + dz * (j + .5) * wide + dx * deep / 2;
      if (inside(a, b)) spaces.push({ x: a, z: b, dx: -dz, dz: dx, wide, deep });
    }
  }
  const D = await factsOf(key);
  for (let i = 0; i < D.ck.length; i++) if ((D.ck[i] & 15) !== CROSS.NONE) {
    const t = turnOf(D.ca[i * 2]), dx = Math.cos(t), dz = Math.sin(t);
    const a = D.cr[2 * i], b = D.cr[2 * i + 1], m = (b - a) / 2;
    lineside.add({ x: D.cq[i * 2] + dx * m, z: D.cq[i * 2 + 1] + dz * m, dx, dz, l: (a + b) / 2 + .3, w: D.ch[i] / 50 + .45, type: 'cross' }, 6);
  }
  for (let i = 0; i < D.dw.length; i++) garages.add({ x: D.dp[i * 2], z: D.dp[i * 2 + 1], w: D.dw[i] / 20 }, 8);
  for (const w of await rings(key)) walls.add(w.ring, 1);
}
for (const key of ['things', 'trees', 'bushes']) {
  const [t] = await read(path.join(sources, key + '.bin')), d = t.data;
  for (let i = 0; i < t.n; i++) {
    const x = d.at.array[i * 2], z = d.at.array[i * 2 + 1];
    if (x < 4180 || x > 5170 || z < -1482 || z > -740) continue;
    if (key === 'things') {
      const name = t.kinds[d.kind.array[i]];
      if (/head|hung|plate|name|flag|wire/.test(name)) continue;
      obstacles.add({ x, z, w: Math.min(.55, Math.max(.12, KINDS.find(q => q.name === name)?.r ?? .2)), type: name }, 7);
    } else if (d.kind.array[4 * i] !== 255) {
      obstacles.add({ x, z, w: key === 'trees' ? .32 : d.size.array[i * 2 + 1], type: key }, 8);
    }
  }
}
function hit(q, near) {
  for (const p of near) {
    const x = p.x - q.x, z = p.z - q.z;
    const a = Math.max(0, Math.abs(x * q.dx + z * q.dz) - q.l);
    const b = Math.max(0, Math.abs(z * q.dx - x * q.dz) - q.w);
    if (a * a + b * b < (p.w + .05) ** 2) return p.type;
  }
}
function issue(q, current = false) {
  const { x, z, dx, dz, l, w, lot } = q, kind = lot ? 2 : 0;
  // No curb parking on either side of the linked exit and entrance roads.
  // Include the triangular shoulder and the branch up to the lookout trail.
  if (!lot && x >= 4850 && x < 4968 && z > -1166 && z < -875) return 'ramp';
  const [centre, k] = at(x, z, true);
  if (k !== kind) return 'surface';
  if (lot && yards[sheetAt(x, z)](x, z) >= SOFT) return 'soft';
  q.y = centre;
  const n = places.near(x, z);
  if (n.some(p => p.i !== q.i && !p.skip && Math.abs(p.y - q.y) < 1.65 && gap(q, p) < (current ? .025 : .17))) return 'parked';
  for (const p of lanes.near(x, z)) {
    // An unused lane still needs room for a car. Leaving only the
    // centreline clear allowed three rows across Sims Road.
    const width = p.trips ? Math.max(p.broad / 2000, p.kind ? .42 : .94) : 1.06;
    const b = { ...p, w: width };
    if (gap(q, b) < .06 && (!p.deck || clearance(q, p, lay) < 1.85)) return p.trips ? 'lane' : 'empty';
  }
  if (curves.near(x, z).some(p => (!Number.isFinite(p.y) || Math.abs(q.y - p.y) < 1.85) && gap(q, p) < .06)) return 'turn';
  if (stops.near(x, z).some(p => gap(q, p) < .08)) return 'bus';
  const raised = hit(q, obstacles.near(x, z));
  if (raised) return raised;
  for (const p of lineside.near(x, z)) if (gap(q, p) < .05) return p.type;
  if (!lot && garages.near(x, z).some(p => Math.hypot(x - p.x, z - p.z) < p.w + 1.3)) return 'drive';
  const s = seat(q);
  if (!Number.isFinite(s.y) || !Number.isFinite(s.err)) return 'rim';
  if (s.c.some(q => q !== kind)) return 'edge';
  if (s.err > .14) return 'rough';
  // Both rows on Macalla follow a steep, continuously graded lot.
  const grade = lot && x > 4400 && x < 4527 && z < -1101 && z > -1170 ? .216 : .14;
  if (Math.abs(s.roll) > grade || Math.abs(s.pitch) > (lot ? grade : .24)) return 'tilt';
  if (walls.hit(x, z, q.a, q.model, s.y)) return 'building';
  if (geo.touches(x, z, Math.hypot(l, w), s.y - .22, s.y + 2.45)) return 'bridge';
  const wb = SPECS[q.model].wb / 2;
  for (const a of [-wb, wb]) for (const b of [-.79, .79]) {
    const u = x + a * dx - b * dz, v = z + a * dz + b * dx, [y] = at(u, v, true);
    if (!(Math.abs(s.y + a * Math.tan(s.pitch) + b * Math.tan(s.roll) - y) < .077)) return 'wheel';
    if (lot && yards[sheetAt(u, v)](u, v) >= SOFT) return 'bank';
  }
  q.y = s.y; q.pitch = s.pitch; q.roll = s.roll; q.err = s.err;
}
function stopAt(q, x, z, a, lot) {
  const angle = ((Math.round(a * 720 / Math.PI) % 1440) + 1440) % 1440;
  a = angle * Math.PI / 720;
  return { ...body(Math.round(x * 32) / 32, Math.round(z * 32) / 32, a, q.model), i: q.i, model: q.model, turn: q.turn, a, angle, lot };
}
const test = pairs.filter(q => inside(q.x, q.z));
assert(test.length > 0 && park.cell === 160);

// Use the front overhang and track of the actual model. Roll, then pitch
// and finally yaw, in the same order as the parked-car vertex shader.
const wheels = SPECS.map(o => {
  const t = o.track ?? new Shape(o).track;
  const f = o.L / 2 - o.fa;
  return [[f, -t], [f, t], [f - o.wb, -t], [f - o.wb, t]];
});
function supports(q, p, r) {
  const cp = Math.cos(p), sp = Math.sin(p), cr = Math.cos(r), sr = Math.sin(r);
  return wheels[q.model].map(([f, t]) => {
    const side = t * cr - .001 * sr, y = t * sr + .001 * cr, front = f * cp - y * sp;
    const [h] = at(q.x + q.dx * front - q.dz * side, q.z + q.dz * front + q.dx * side, true);
    return h - f * sp - y * cp;
  });
}
function balance(q) {
  const ref = base(q.x, q.z), [[, b]] = wheels[q.model];
  const raw = supports(q, 0, 0), wb = SPECS[q.model].wb;
  const a = Math.atan2((raw[0] + raw[1] - raw[2] - raw[3]) / 2, wb);
  const r = Math.atan2((raw[1] + raw[3] - raw[0] - raw[2]) / 2, -2 * b);
  let best;
  for (let i = -2; i <= 2; i++) for (let j = -2; j <= 2; j++) {
    const pitch = (Math.round(a * 200) + i) / 200, roll = (Math.round(r * 200) + j) / 200;
    if (Math.abs(pitch) > .245 || Math.abs(roll) > .22) continue;
    const levels = supports(q, pitch, roll);
    const low = Math.min(...levels), high = Math.max(...levels);
    const y = ref + Math.round(((low + high) / 2 - ref - .004) * 100) / 100;
    if (!Number.isFinite(y) || Math.abs(y - q.y) > .09) continue;
    const err = Math.max(y - low + .004, high - y - .004);
    if (!best || err < best.err) best = { y, pitch, roll, err, gap: y - low, sink: high - y };
  }
  return best;
}

// On this hill a short distance on the map may cost an extra lap of
// Macalla. Use the same walking network as the daily timetable. The
// connections across the lot and from the nearest edge to the address
// remain estimates. Cache repeated destinations at parking precision.
const walk = check ? null : new Walk(await read(path.join(WORK, 'life/walk.bin')));
const feet = new Map(), journeys = new Map();
function foot(x, z) {
  const k = Math.round(x * 10) + ',' + Math.round(z * 10);
  if (feet.has(k)) return feet.get(k);
  const n = walk.near(x, z, null, 60);
  if (!n) return null;
  const p = { spot: spot(n.edge, n.t), d: n.d };
  feet.set(k, p);
  return p;
}
function distance(p, x, z) {
  const a = foot(p.x, p.z), b = foot(x, z);
  if (!a || !b) return Infinity;
  const k = a.spot + ',' + b.spot;
  if (!journeys.has(k)) {
    const path = walk.path(a.spot, b.spot);
    journeys.set(k, path ? walk.length(path) : Infinity);
  }
  return a.d + b.d + journeys.get(k);
}

if (check) inspect(D);
else await fit();

async function fit() {
  const invalid = [], valid = [];
  const fixed = new Map();
  for (const q of test) {
    const p = stopAt(q, q.x, q.z, q.a, q.lot), fail = issue(p, true);
    if (fail) { q.bad = fail; invalid.push(q); }
    else { Object.assign(q, p); valid.push(q); fixed.set(q.i, p); }
  }
  for (const q of invalid) q.skip = true;
  console.log(test.length, valid.length, invalid.length, spaces.length, hist(invalid));
  const visits = readVisits();
  const left = nudge(invalid, fixed);
  curbs(fixed);
  match(left, fixed);
  for (const q of test) settle(q, fixed);
  const report = [...fixed.values()];
  assert(report.every(q => q.gap < .03 && q.sink < .04), 'some tyres need reseating');
  console.log('worst gap', Math.max(...report.map(q => q.gap)), 'sink', Math.max(...report.map(q => q.sink)));
  exchange(fixed);
  await write(fixed, changes(fixed, visits));
}

function hist(items, key = q => q.bad) {
  const counts = {};
  for (const q of items) counts[key(q)] = (counts[key(q)] || 0) + 1;
  return counts;
}

function readVisits() {
  const residents = new Map();
  const coord = q => Math.round(q.x * 10) + ',' + Math.round(q.z * 10);
  for (const q of JSON.parse(fs.readFileSync(records, 'utf8'))) {
    assert(!residents.has(coord(q)), 'duplicate ownership record');
    residents.set(coord(q), q.stays);
  }
  let scheduled = 0, visits = 0;
  for (const q of test) {
    q.stays = residents.get(coord(q)) ?? [];
    for (const s of q.stays) assert(s.to?.length === 2 && s.to.every(Number.isFinite), 'missing destination');
    if (q.stays.length) scheduled++;
    visits += q.stays.length;
  }
  console.log(scheduled, 'assigned spaces,', visits, 'stays');
  assert(scheduled > 0);
  return visits;
}

// The stay limit comes from life/parked.mjs. Prefer the shorter path to
// the destination and penalise adding distance at the familiar end.
function routeCost(q, p) {
  const moved = Math.hypot(q.x - p.x, q.z - p.z);
  let cost = (.33 * moved) ** 2 + ((p.y - q.y) * 1.9) ** 2;
  for (const { kind, to: [x, z] } of q.stays) {
    const old = Math.hypot(q.x - x, q.z - z), next = Math.hypot(p.x - x, p.z - z);
    if (next > Math.max(old, kind === 'home' ? 450 : 600)) return Infinity;
    const previous = distance(q, x, z), proposed = distance(p, x, z);
    if (!Number.isFinite(proposed)) return Infinity;
    // Prefer short journeys without sending the previous users far out
    // of their way. A move beyond the neighbouring block costs more.
    cost += ((13 * Math.max(0, next - old - 90)) ** 2 + next ** 2 + (4.7 * Math.max(0, next - old)) ** 2 +
      (.5 * proposed) ** 2 + (3.5 * Math.max(0, proposed - previous)) ** 2) / q.stays.length;
  }
  return cost;
}

// First try to keep the same stripe or stretch of curb. Search in
// increasing order of translation and change in bearing.
function list(lot) {
  const steps = [];
  const side = lot ? [0, .12, -.12, .24, -.24] : [0, .21, -.21, .42, -.42, .66, -.66, .9, -.9, 1.15, -1.15, 1.4, -1.4, 1.7, -1.7, 2, -2, 2.4, -2.4, 2.8, -2.8, 3.2, -3.2];
  const along = lot ? [0, .12, -.12, .24, -.24, .35, -.35] : [0, .45, -.45, 1, -1, 1.65, -1.65, 2.45, -2.45, 3.35, -3.35];
  for (const a of along) for (const b of side) for (const c of (lot ? [0, 7, -7] : [0, 10, -10, 20, -20, 36, -36, 56, -56])) {
    steps.push([a, b, c, Math.hypot(a, b) + .02 * Math.abs(c)]);
  }
  return steps.sort((a, b) => a[3] - b[3]);
}

function nudge(invalid, fixed) {
  const steps = [list(false), list(true)];
  let moved = 0;
  function priority(q) { return (q.lot ? 0 : 200) + (q.turn >= 100 ? 100 : 0) + q.turn / 4; }
  invalid.sort((a, b) => priority(a) - priority(b));
  for (const q of invalid) {
    if (q.bad === 'ramp' && q.x > 4855 && q.x < 4963 && q.z > -1161 && q.z < -880) continue;
    for (const [a, b, k] of steps[+!!q.lot]) {
      const x = q.x + a * q.dx - b * q.dz, z = q.z + a * q.dz + b * q.dx;
      const p = stopAt(q, x, z, q.a + k * Math.PI / 720, q.lot);
      if (!inside(p.x, p.z)) continue;
      if (issue(p) || !Number.isFinite(routeCost(q, p))) continue;
      fixed.set(q.i, p);
      places.add(p, 8);
      moved++;
      break;
    }
  }
  const left = invalid.filter(q => !fixed.has(q.i));
  console.log('moved', moved, 'left', left.length, 'morning', left.filter(q => q.turn < 100).length, 'in rows', left.filter(q => q.lot).length, hist(left));
  return left;
}

// Sample only the two sides of local streets close to the old spaces.
// Step inward from the curb. At a bend follow the chord of a parked car.
function curbs(fixed) {
  const roads = survey();
  const singles = new Set([8916443, 1562993848, 1562993849, 8917525, 1055870064, 456140682]);
  const locals = [8916443, 1562993848, 1562993849, 198399586, 456140682, 1055870064,
    1249412151, 1370667345, 662177833, 1055870067, 8917525, 1562993796, 8916394, 662177834];
  const sides = grid();
  for (const id of locals) {
    const p = roads.get(id).p;
    const len = [0];
    for (let i = 1; i < p.length; i++) len.push(len.at(-1) + Math.hypot(p[i][0] - p[i - 1][0], p[i][1] - p[i - 1][1]));
    const point = d => {
      const j = len.findIndex(u => u >= d);
      const a = p[j - 1], b = p[j], t = (d - len[j - 1]) / (len[j] - len[j - 1]);
      return [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t];
    };
    const last = len.at(-1);
    for (let d = 3; d <= last - 3; d += .8) {
      const [x, z] = point(d), [a, b] = point(d - 2.5), [c, e] = point(d + 2.5);
      const f = Math.hypot(c - a, e - b), dx = (c - a) / f, dz = (e - b) / f;
      if (singles.has(id)) sides.add({ x, z, dx, dz, id }, 5);
      // Keep Sims and the bike lane on the summit loop free of new spaces.
      if (id === 1055870064 || id === 456140682 || d < 8 || d > last - 8 || f < 4.92) continue;
      for (const k of [1, -1]) {

        const sign = singles.has(id) ? 1 : k;
        for (const b of [4.4, 4.19, 3.98, 3.77, 3.56, 3.35, 3.14, 2.93, 2.72, 2.51, 2.3, 2.09]) {
          const u = x - dz * k * b, v = z + dx * k * b;
          if (!inside(u, v) || at(u, v, true)[1] !== 0) continue;
          if (spaces.some(s => s.curb && Math.hypot(s.x - u, s.z - v) < 5.93)) continue;
          const t = stopAt({ i: -2, model: 7 }, u, v, Math.atan2(-dx * sign, -dz * sign), 0);
          if (issue(t)) continue;
          spaces.push({ x: u, z: v, dx: dx * sign, dz: dz * sign, id, curb: true });
          break;
        }
      }
    }
  }

  for (const q of fixed.values()) {
    if (q.lot) continue;
    let best = 25, near;
    for (const p of sides.near(q.x, q.z)) {
      const d = (p.z - q.z) ** 2 + (p.x - q.x) ** 2;
      if (d < best) { best = d; near = p; }
    }
    if (near && q.dx * near.dx + q.dz * near.dz < -.5) {
      const rev = stopAt(q, q.x, q.z, q.a + Math.PI, 0);
      if (!issue(rev, true)) Object.assign(q, rev);
    }
  }
}

// Minimise squared distance among compatible bays. A pass over positions
// in file order would use the short cars' only clearances on the wrong row.
function assign(cost) {
  const n = cost.length, m = cost[0].length;
  assert(m >= n);
  const u = new Float64Array(n + 1), v = new Float64Array(m + 1);
  const p = new Int32Array(m + 1), way = new Int32Array(m + 1);
  for (let i = 1; i <= n; i++) {
    p[0] = i;
    const best = new Float64Array(m + 1).fill(Infinity), seen = new Uint8Array(m + 1);
    let at = 0;
    do {
      seen[at] = 1;
      const k = p[at], row = cost[k - 1];
      let next = 0, d = Infinity;
      for (let j = 1; j <= m; j++) if (!seen[j]) {
        const c = row[j - 1] - u[k] - v[j];
        if (c < best[j]) { best[j] = c; way[j] = at; }
        if (best[j] < d) { next = j; d = best[j]; }
      }
      for (let j = 0; j <= m; j++) if (seen[j]) { u[p[j]] += d; v[j] -= d; } else best[j] -= d;
      at = next;
    } while (p[at]);
    while (at) { p[at] = p[way[at]]; at = way[at]; }
  }
  const result = new Int32Array(n).fill(-1);
  for (let j = 1; j <= m; j++) if (p[j]) result[p[j] - 1] = j - 1;
  return result;
}

function match(left, fixed) {
  const east = p => p.x > 4990 && p.z > -1310;
  const north = p => p.x > 4890 && p.z <= -1310;
  const spaceSet = spaces.filter(s => !places.near(s.x, s.z).some(q => !q.skip && Math.hypot(q.x - s.x, q.z - s.z) < 1.5));
  const unavailable = 1e12;
  const choices = left.map(q => spaceSet.map(s => {
    // Keep new arrivals out of the restricted waterfront lots.
    if (east(q) !== east(s) && q.stays.length) return null;
    const a = Math.atan2(-s.dx, -s.dz) + (!s.curb && q.i % 7 === 1 ? Math.PI : 0);
    for (const [u, v] of [[0, 0], [.13, 0], [-.13, 0], [0, .12], [0, -.12]]) {
      const t = stopAt(q, s.x + s.dx * u - s.dz * v, s.z + s.dz * u + s.dx * v, a, s.curb ? 0 : 1);
      if (issue(t)) continue;
      const cost = routeCost(q, t) + (east(q) !== east(s) ? 1600 : 0);
      if (Number.isFinite(cost)) return { t, cost };
    }
    return null;
  }));
  function fill() {
    if (!choices.length) return;
    let matches;
    for (let r = 0; r <= 5 * left.length; r++) {
      matches = assign(choices.map(row => row.map(q => q?.cost ?? unavailable)));
      let bad = -1;
      for (let i = 0; i < left.length; i++) {
        const a = choices[i][matches[i]];
        if (!a) continue;
        // Reject a twisted bay before sending this car up the hill.
        if (!(balance(a.t)?.err < 0.026)) { bad = i; break; }
        for (let j = 0; j < i; j++) {
          const b = choices[j][matches[j]];
          if (!b || Math.abs(a.t.y - b.t.y) > 1.65 || gap(a.t, b.t) > .16) continue;
          bad = a.t.l > b.t.l ? i : j; break;
        }
        if (bad >= 0) break;
      }
      if (bad < 0) break;
      choices[bad][matches[bad]] = null;
    }
    for (const [i, j] of matches.entries()) {
      const a = choices[i][j];
      if (!a) continue;
      assert(!issue(a.t));
      fixed.set(a.t.i, a.t); places.add(a.t, 8);
    }
  }
  fill();
  const miss = left.filter(q => !fixed.has(q.i)), summary = q => east(q) ? 'east' : north(q) ? 'north' : 'west';
  console.log('available', spaceSet.length, hist(spaceSet, summary), 'competing', hist(left, summary), 'missing', hist(miss, summary));
  assert.equal(miss.length, 0, 'unplaced island cars');
}

// A diagonal break in the paving can leave one tyre high even though
// the centreline and axle midpoints all pass. Search close to the stripe,
// using only positions and tilt angles the packed file can represent.
function settle(q, fixed) {
  const home = fixed.get(q.i);
  let best = balance(home), chosen = home;
  assert(best, 'invalid axle plane at ' + q.i);
  if (best.err > .021) {
    let limit = best.err;
    const along = home.lot ? [.08, -.08, .16, -.16, .24, -.24, .32, -.32, .42, -.42] :
      [.1, -.1, .25, -.25, .45, -.45, .7, -.7, .9, -.9];
    for (const a of [0, ...along]) for (const b of [0, .09, -.09, .18, -.18]) for (const k of [0, 3, -3, 6, -6]) {
      const t = stopAt(q, home.x + home.dx * a - home.dz * b, home.z + home.dz * a + home.dx * b, home.a + k * Math.PI / 720, home.lot);
      if (!inside(t.x, t.z) || issue(t) || !Number.isFinite(routeCost(q, t))) continue;
      const fit = balance(t);
      if (!fit) continue;
      const cost = fit.err + .009 * Math.hypot(a, b) + .00042 * Math.abs(k);
      if (cost < limit) { limit = cost; best = fit; chosen = t; }
    }
  }
  // Where a sloped lot leaves one tyre high, use an empty marked bay.
  // Only unscheduled spaces may change lots here.
  if (best.err > .023 && !q.stays.length && home.lot) {
    const d = s => Math.hypot(s.x - home.x, s.z - home.z);
    for (const s of spaces.filter(q => !q.curb).sort((a, b) => d(a) - d(b))) {
      if (places.near(s.x, s.z).some(a => !a.skip && a.i !== q.i && Math.hypot(s.x - a.x, s.z - a.z) < 1.5)) continue;
      for (const u of [0, .12, -.12, .24, -.24]) {
        const t = stopAt(q, s.x + s.dx * u, s.z + s.dz * u, Math.atan2(-s.dx, -s.dz), 1);
        if (issue(t)) continue;
        const fit = balance(t);
        if (!fit || fit.err >= best.err) continue;
        best = fit;
        chosen = t;
        if (best.err < .019) break;
      }
      if (best.err < .019) break;
    }
  }
  fixed.set(q.i, chosen);
  Object.assign(chosen, best);
  if (chosen !== home) {
    for (const other of places.near(home.x, home.z)) if (other.i === q.i) other.skip = true;
    places.add(chosen, 8);
  }
}

// Exchange bays between identical models, preserving the tyre fit.
// Keep each car with its timetable. Do not mix the waterfront lots
// and the streets above.
function exchange(fixed) {
  const east = p => p.x > 4990 && p.z > -1310;
  let count = 0;
  for (const model of new Set(test.map(q => q.model))) {
    const group = test.filter(q => q.model === model);
    const slots = group.map(q => fixed.get(q.i));
    const costs = group.map((q, i) => slots.map((b, j) => {
      const a = slots[i];
      if (east(a) !== east(b)) return 1e10;
      if (!q.stays.length) return i === j ? 0 : 12;
      if (i !== j && !(foot(b.x, b.z)?.d <= 41)) return 1e10;
      let cost = 0;
      for (const { to: [x, z] } of q.stays) {
        const old = Math.hypot(x - q.x, z - q.z), direct = Math.hypot(x - b.x, z - b.z);
        if (i !== j && direct > Math.min(368, old + 96)) return 1e10;
        const from = distance(q, x, z), next = distance(b, x, z);
        if (!Number.isFinite(next)) return 1e10;
        cost += next + .28 * direct + .11 * Math.max(0, next - from) ** 2
          + .03 * Math.max(0, direct - old - 67) ** 2 + .01 * Math.max(0, next - 755) ** 2;
      }
      return cost / q.stays.length + (i === j ? 0 : 22);
    }));
    for (const [i, j] of assign(costs).entries()) {
      if (i === j) continue;
      assert(costs[i][j] < 1e10);
      const q = group[i];
      fixed.set(q.i, { ...slots[j], i: q.i, turn: q.turn });
      if (q.stays.length) count++;
    }
  }
  console.log('same-model exchanges', count);
}

function changes(fixed, visits) {
  const moves = [];
  let before = 0, after = 0, worst = 0, extra = 0;
  let onFoot = 0, prior = 0, detour = 0, longest = 0;
  for (const q of test) {
    const p = fixed.get(q.i);
    assert(Number.isFinite(routeCost(q, p)));
    if (p.x !== q.x || p.z !== q.z) moves.push({ old: [q.x, q.z], next: [p.x, p.z] });
    for (const { to: [x, z] } of q.stays) {
      const d = Math.hypot(x - p.x, z - p.z), old = Math.hypot(x - q.x, z - q.z);
      const a = distance(q, x, z), b = distance(p, x, z);
      assert(Number.isFinite(a) && Number.isFinite(b), 'no walking route');
      prior += a;
      onFoot += b;
      detour = Math.max(detour, b - a);
      longest = Math.max(longest, b);
      before += old;
      after += d;
      extra = Math.max(extra, d - old);
      worst = Math.max(worst, d);
    }
  }
  console.log(moves.length, 'changes in location, mean distance to destination in metres',
    Math.round(before / visits), 'to', Math.round(after / visits), 'longest', Math.round(worst), 'largest increase', Math.round(extra));
  console.log(visits, 'estimated walks, mean metres from', Math.round(prior / visits), 'to',
    Math.round(onFoot / visits), 'longest', Math.round(longest), 'largest increase', Math.round(detour));
  return moves;
}

async function write(fixed, moves) {
  const touched = new Set();
  const cell = (x, z) => Math.floor((z + 3600) / park.cell) * 96 + Math.floor((x + 9600) / park.cell);
  for (const p of test) {
    touched.add(cell(p.x, p.z));
    const q = fixed.get(p.i);
    touched.add(cell(q.x, q.z));
  }
  // Only reorder island records. The renderer expects a single run per
  // cell, sorted by the time it fills. Preserve all other record numbers.
  const ix = test.map(q => q.i);
  const rows = [...fixed.values()].sort((a, b) => cell(a.x, a.z) - cell(b.x, b.z) || a.turn - b.turn || a.i - b.i);
  const coordinates = new Set();
  for (let i = 0; i < park.n; i++) {
    if (fixed.has(i)) continue;
    assert(!touched.has(cell(D.at[2 * i], D.at[2 * i + 1])), 'shared cell ' + i);
  }
  const out = Object.fromEntries(Object.entries(D).map(([k, v]) => [k, v.slice()]));
  for (let j = 0; j < rows.length; j++) {
    const q = rows[j], i = ix[j];
    const key = Math.round(q.x * 10) + ',' + Math.round(q.z * 10);
    assert(!coordinates.has(key));
    coordinates.add(key);
    out.kind[i] = D.kind[q.i];
    out.turn[i] = D.turn[q.i];
    out.at[2 * i] = q.x;
    out.at[2 * i + 1] = q.z;
    out.yaw[i] = q.angle;
    out.lot[i] = q.lot;
    out.lean[2 * i] = Math.round(q.pitch * 200);
    out.lean[2 * i + 1] = Math.round(q.roll * 200);
    const rise = Math.round((q.y - base(q.x, q.z)) * 100);
    assert(Number.isFinite(rise) && Math.abs(rise) < 32768);
    out.up[i] = rise;
  }
  const data = Object.fromEntries(Object.entries(park.data).map(([k, d]) => [k, d.array ? { ...d, array: out[k] } : out[k]]));
  const bin = pack([{ ...park, data }]);
  const [verify] = await unpack(bin);
  for (const [k, a] of Object.entries(out)) assert.deepEqual(verify.data[k].array, a, k);
  console.log('packed', bin.length, 'in cells', touched.size);
  fs.mkdirSync(output);
  fs.writeFileSync(path.join(output, 'parked.bin'), bin, { flag: 'wx' });
  fs.writeFileSync(path.join(output, 'moves.json'), JSON.stringify(moves), { flag: 'wx' });
}

// Check the quantised records as the renderer will load them. Reload
// them in a fresh process after the lot lights and street furniture.
function inspect(data) {
  let gap = 0, sink = 0, worst = 0, last = -1, c = -1;
  const spots = new Set(), cells = new Set();
  for (const p of test) {
    const { x, z, i } = p;
    const k = Math.floor((z + 3600) / park.cell) * 96 + Math.floor((x + 9600) / park.cell);
    if (k !== c) {
      assert(!cells.has(k), 'repeated cell ' + k);
      cells.add(k);
      last = -1;
      c = k;
    }
    assert(data.turn[i] >= last, 'non-monotone cell ' + k);
    last = data.turn[i];
    const q = stopAt(p, x, z, p.a, p.lot);
    const key = Math.round(x * 10) + ',' + Math.round(z * 10);
    assert(!spots.has(key), 'duplicate space ' + key);
    spots.add(key);
    const fault = issue(q, true);
    assert(!fault, 'car ' + i + ' at ' + key + ': ' + fault);
    const heights = supports(q, data.lean[2 * i] / 200, data.lean[2 * i + 1] / 200);
    const y = base(x, z) + data.up[i] / 100;
    for (const h of heights) {
      assert(Number.isFinite(h), 'no ground under wheel ' + i);
      if (y - h > gap) { gap = y - h; worst = i; }
      sink = Math.max(sink, h - y);
    }
  }
  console.log('checked', test.length, 'cars in', cells.size, 'cells, highest tyre', gap, 'at', worst, 'deepest', sink);
  assert(gap < .03 && sink < .04, 'refit tyres before publishing');
}
