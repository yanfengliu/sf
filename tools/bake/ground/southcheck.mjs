// After sheet-ground, yards and seat. Test what the page unpacks, including
// the rounded centres and turns of parking spaces that are empty by day.
// node tools/heavy.mjs bake --gb 4 --as lead -- node tools/bake/ground/southcheck.mjs
// For an isolated run, SF_SHEETS holds the sheets, all.bin, moved trees,
// parked cars and door lists. SF_HOMES and SF_OSM supply the same inputs.
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { WORK } from '../../data/lib.mjs';
import { OUT, segDist } from '../../build/geo.mjs';
import { hands } from '../../lib/hand.mjs';
import { unpack } from '../pack.mjs';
import { Segments, dist, inPoly } from '../lib.mjs';
import { GONE } from '../trees/stand.mjs';
import { Decks } from '../freeways/stand.mjs';
import { houseSections } from './sections.mjs';
import { factsOf } from './read.mjs';
import { parkingWalls } from './clearance.mjs';
import { mapLines } from './lines.mjs';
import { COUNTY, END } from './south.mjs';
import { STREETS } from '../../../src/world/places.js';
import { boxOf, sheetAt } from '../../../src/world/sheets.js';
import { centre } from '../../../src/world/town/record.js';
import { SPECS } from '../../../src/world/assets/cars/specs.js';
import { CITY_SOUTH, LINE, PLACE, lines, turnOf } from '../../../src/world/ground/facts.js';
import { FINE } from '../../../src/world/ground/yards.js';
import { grow } from '../../../src/world/ground/grow.js';
import { Lay } from '../../../src/world/ground/lay.js';

const trial = process.env.SF_SHEETS, folder = trial || path.join(OUT, 'sheets');
const read = async (base, name) => (await unpack(fs.readFileSync(path.join(base, name + '.bin'))))[0];
const names = [...'CDEFGHIJKL'].flatMap(a => [a + 11, a + 12]);
const all = await read(folder, 'all'), road = all.data.south.array, W = STREETS.w / 2;
assert.equal(STREETS.z0 + STREETS.farH, CITY_SOUTH);
assert.equal(road.length, W * (CITY_SOUTH - COUNTY));
const decks = new Decks(), hand = await hands(), parked = await read(trial || OUT, 'parked'), trees = await read(trial || OUT, 'trees');
const walls = parkingWalls(), cells = new Map(), cell = x => Math.floor(x / 20), entry = (i, j) => i * 65536 + j;
const inWall = (x, z) => cells.get(entry(cell(x), cell(z)))?.some(p => inPoly(p, x, z));
for await (const { table: T } of houseSections()) for (let i = 0; i < T.n; i++) {
  const [x, z] = centre(T, i);
  if (z < COUNTY - 150) continue;
  const p = [];
  for (let j = T.start[i]; j < T.start[i + 1]; j++) p.push([x + T.p[j * 2] / 50, z + T.p[j * 2 + 1] / 50]);
  walls.add(p, T.from + i);
  const X = p.map(q => q[0]), Z = p.map(q => q[1]);
  for (let j = cell(Math.min(...Z)); j <= cell(Math.max(...Z)); j++) for (let k = cell(Math.min(...X)); k <= cell(Math.max(...X)); k++) {
    const id = entry(k, j);
    if (!cells.has(id)) cells.set(id, []);
    cells.get(id).push(p);
  }
}
const openings = new Segments(6), garages = [], doors = trial || path.join(WORK, 'frontdoors');
for (const n of names) {
  assert.ok(all.names.includes(n), 'Missing ' + n);
  for (const [x, z, u, v, garage, width] of JSON.parse(fs.readFileSync(path.join(doors, n + '.json')))) {
    if (z < COUNTY - 5 || sheetAt(x, z) !== n) continue;
    assert.ok(Math.abs(Math.hypot(u, v) - 1) < 0.002 && width > 0, 'Invalid entrance normal or width');
    openings.add([x, z], [x + 1.6 * u, z + 1.6 * v], Math.max(0.54, width / 2 - 0.06));
    if (garage) garages.push([x, z]);
  }
}
const ways = mapLines(process.env.SF_OSM ? JSON.parse(fs.readFileSync(path.join(process.env.SF_OSM, 'city.json'))) : null)
  .streets.filter(w => w.t.highway === 'residential' && !/^(private|no)$/.test(w.t.access) && w.p.some(p => p[1] >= COUNTY));
const totals = {}, faults = {};
const add = (k, v = 1) => { totals[k] = (totals[k] || 0) + v; };
function report(label, x, z) {
  const f = faults[label] ??= { count: 0, examples: [] };
  if (f.count++ < 4) f.examples.push([sheetAt(x, z), +x.toFixed(2), +z.toFixed(2)]);
}
function samples(a, b, step, visit) {
  const length = dist(a, b), parts = Math.ceil(length / step);
  for (let i = 0; i < parts; i++) {
    const t = (i + 0.5) / parts;
    visit(a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t, length / parts);
  }
}

// A diagonal curb used to leave the street open at the join in front
// of the garage. Include the rounded lip and lowered driveway triangles,
// which the coarse walking mesh omits. Both sheets may reach over the cut.
const seam = [], cut = -3540, middle = 10837.69;
function readCut({ position, index }) {
  const both = new Lay(position, index, [], [cut - 1, middle - 15, cut + 1, middle + 15]);
  const at = (x, z) => both.find(x, z) < 0 ? -Infinity : both.y;
  seam.push(Array.from({ length: 1793 }, (_, i) => {
    const z = middle + (i - 896) / 64;
    return [at(cut - 0.002, z), at(cut + 0.002, z)];
  }));
}
function checkCut() {
  assert.equal(seam.length, 2);
  for (let i = 0; i < seam[0].length; i++) {
    const z = middle + (i - 896) / 64;
    const left = Math.max(seam[0][i][0], seam[1][i][0]);
    const right = Math.max(seam[0][i][1], seam[1][i][1]);
    // A ray on either side of the actual curb can differ by its full rise.
    const limit = Math.abs(z - 10837.018) < 0.01 ? 0.16 : 0.02;
    if (!(Math.abs(left - right) <= limit)) report('openCurb', cut, z);
    add('pairedStreetSamples');
  }
}

for (const n of names) {
  const D = await factsOf(n), b = boxOf(n), ground = grow(D, b, hand.of(n)), { lay } = ground;
  if (n === 'F11' || n === 'G11') readCut(ground);
  const g = new Lay(lay.P, lay.I, lay.K, b);
  const own = (x, z) => z >= COUNTY && z <= END && sheetAt(x, z) === n;
  const drives = new Segments(8), paint = new Segments(8), ramps = new Segments(8), curb = new Segments(8);
  lines(D.lp, D.ln, (p, i) => {
    if (D.lk[i] !== LINE.CURB) return;
    curb.line(p, false, 1);
    for (let j = 1; j < p.length; j++) samples(p[j - 1], p[j], 0.4, (x, z, m) => {
      if (!own(x, z)) return;
      add('curbMetres', m);
      if (inWall(x, z)) report('curbThroughHouse', x, z);
    });
  });
  for (let i = 0; i < D.ck.length; i++) {
    const x = D.cq[2 * i], z = D.cq[2 * i + 1], a = turnOf(D.ca[2 * i]);
    const at = d => [x + d * Math.cos(a), z + d * Math.sin(a)];
    paint.add(at(-D.cr[2 * i]), at(D.cr[2 * i + 1]), D.ch[i] / 50);
    if (own(x, z)) add('crossings');
  }
  for (let i = 0; i < D.dw.length; i++) {
    const x = D.dp[2 * i], z = D.dp[2 * i + 1], dx = D.dq[2 * i], dz = D.dq[2 * i + 1];
    if (own(x, z)) add('driveways');
    drives.add([x, z], [x, z], D.dw[i] / 20);
    if (dx || dz) ramps.add([x + dx, z + dz], [x, z], D.dw[i] / 20);
  }
  for (const [x, z] of garages) if (own(x, z)) {
    add('garages');
    if (ramps.around(x, z, 3).some(e => Math.hypot(x - e.a[0], z - e.a[1]) < 0.75)) add('atRamp');
  }
  for (const w of ways) for (let i = 1; i < w.p.length; i++) samples(w.p[i - 1], w.p[i], 2, (x, z, m) => {
    if (!own(x, z)) return;
    add('residentialMetres', m);
    if (g.kind(x, z) === PLACE.ROAD) add('onPavement', m);
    else if (decks.under(x, z).some(d => d.r.city === 'over' && !d.r.rail)) add('onBridge', m);
    if (curb.near(x, z, 8.5).tag) add('nearCurb', m);
  });
  for (let z = Math.max(b[1], COUNTY) + 1; z < Math.min(b[3], END); z += 2) for (let x = b[0] + 1; x < b[2]; x += 2) {
    const i = Math.floor((x - STREETS.x0) / 2) + W * Math.floor((z - COUNTY) / 2);
    const d = road[2 * i] - 128;
    if (Math.abs(d) <= 12) continue;
    const k = g.kind(x, z);
    if (k === 255 || k === PLACE.TOP || k === PLACE.MADE) continue;
    add('distantSamples');
    if ((d < 0) !== (k === PLACE.ROAD)) add('distantMismatch');
  }
  const { at, yaw, kind, turn } = parked.data;
  for (let i = 0; i < parked.n; i++) {
    const x = at.array[i * 2], z = at.array[i * 2 + 1];
    if (!own(x, z)) continue;
    const a = yaw.array[i] * Math.PI / 720, m = kind.array[i], s = Math.sin(a), c = Math.cos(a), half = SPECS[m].L / 2;
    assert.equal(SPECS[m].name, parked.models[m]);
    add('spaces');
    if (turn.array[i] < 100) add('taken');
    if (walls.hit(x, z, a, m)) report('carThroughWall', x, z);
    if (g.kind(x, z) !== PLACE.ROAD) continue;
    add('curbside');
    for (const e of drives.around(x, z, 7)) {
      const u = e.a[0] - x, v = e.a[1] - z;
      if (Math.abs(s * u + c * v) < half + e.tag + 0.04 && Math.abs(c * u - s * v) < 2.45) {
        report('blockedDrive', x, z); break;
      }
    }
    for (const e of paint.around(x, z, 8)) {
      const u = e.b[0] - e.a[0], v = e.b[1] - e.a[1], length = Math.hypot(u, v);
      if (length < 0.5) continue;
      const d = ((x - e.a[0]) * u + (z - e.a[1]) * v) / length;
      const across = ((x - e.a[0]) * v - (z - e.a[1]) * u) / length;
      if (d > -0.1 && d < length + 0.1 && Math.abs(across) < half + e.tag + 0.04) {
        report('blockedCrossing', x, z); break;
      }
    }
  }
  const t = trees.data.at.array;
  for (let i = 0; i < trees.n; i++) {
    if (trees.data.kind.array[i * 4] === GONE) continue;
    const x = t[2 * i], z = t[2 * i + 1];
    if (!own(x, z)) continue;
    add('trees');
    if (trees.data.rise.array[i] === -32768) report('unseatedTree', x, z);
    if (g.kind(x, z) === PLACE.ROAD) report('treeInRoad', x, z);
    if (inWall(x, z)) report('treeInside', x, z);
  }

  const yard = await read(path.join(folder, n), 'yard'), ends = yard.data.fa.array;
  for (let i = 0; i < ends.length; i += 4) {
    const point = j => [b[0] + ends[j] / FINE, b[1] + ends[j + 1] / FINE];
    const a = point(i), q = point(i + 2);
    if (Math.max(a[1], q[1]) < COUNTY) continue;
    const errors = new Set();
    samples(a, q, 0.14, (x, z, m) => {
      if (!own(x, z)) return;
      add('fenceMetres', m);
      const k = g.kind(x, z);
      if (k === PLACE.ROAD || k === PLACE.WALK || k === PLACE.APRON) errors.add('fenceAcrossStreet');
      if (inWall(x, z)) errors.add('fenceInHouse');
      if (openings.around(x, z, 3).some(e => segDist(x, z, e.a, e.b) < e.tag)) errors.add('fenceInDoor');
      if (ramps.around(x, z, 3).some(e => segDist(x, z, e.a, e.b) < e.tag - 0.12)) errors.add('fenceInDrive');
    });
    for (const error of errors) report(error, ...a);
  }
}

checkCut();
console.log(Object.fromEntries(Object.entries(totals).map(([k, v]) => [k, Math.round(v)])));
if (Object.keys(faults).length) console.log(JSON.stringify(faults));
assert.ok(totals.curbMetres > 150000 && totals.nearCurb / totals.residentialMetres > 0.99);
assert.ok(totals.residentialMetres > 68000 && totals.onPavement / totals.residentialMetres > 0.995);
assert.ok(totals.crossings >= 160 && totals.driveways > 5000 && totals.atRamp / totals.garages > 0.94);
assert.ok(totals.spaces > 20000 && totals.curbside > 14000 && totals.taken < totals.spaces);
assert.ok(totals.fenceMetres > 50000 && totals.trees > 1000);
assert.ok(totals.distantSamples > 2e6 && (totals.distantMismatch || 0) < totals.distantSamples / 1000);
assert.deepEqual(Object.keys(faults), [], 'Check failed placements');
