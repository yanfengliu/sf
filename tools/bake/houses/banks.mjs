// When lotwalls puts a garage door in the retaining wall at street level,
// close its duplicate high on the house. Run after city.mjs and shops.mjs.
// node tools/bake/houses/banks.mjs [--write]     HOMES for a complete trial.
// SF_LAND and SF_WALL_GATES choose the trial land.bin and gates directory.
import fs from 'node:fs';
import path from 'node:path';
import { WORK } from '../../data/lib.mjs';
import { OUT } from '../../build/geo.mjs';
import { Segments } from '../lib.mjs';
import { again, pack, unpack } from '../pack.mjs';
import { centre, recordOf, sampler, SECTIONS, SOUTH, unfold } from '../../../src/world/town/record.js';
import { openings } from '../../../src/world/buildings/openings.js';
import { openShops } from '../../../src/world/buildings/shops.js';

const write = process.argv.includes('--write'), trial = process.env.HOMES;
if (!trial && (process.env.SF_LAND || process.env.SF_WALL_GATES)) throw new Error('Use HOMES with a trial land or wall survey');
const homes = trial || path.join(OUT, 'homes'), wallDir = process.env.SF_WALL_GATES || path.join(WORK, 'gates');
const [land] = await unpack(fs.readFileSync(process.env.SF_LAND || path.join(OUT, 'land.bin')));
const ground = sampler({ ...land, a: land.data.city.array });
const shops = openShops(await unpack(fs.readFileSync(path.join(trial || OUT, 'shops.bin'))));
const grid = new Segments(24), gates = [];
for (const file of fs.readdirSync(wallDir).filter(f => f.endsWith('.json'))) {
  for (const gate of JSON.parse(fs.readFileSync(path.join(wallDir, file)))) {
    const p = [gate.x, gate.z];
    gate.hits = new Map();
    grid.add(p, p, gate);
    gates.push(gate);
  }
}
if (!gates.length) throw new Error('No garage gates found in ' + wallDir);

// The wall builder projects the centre of the opening along the wall
// normal. A nearby garage is insufficient. Its projection must coincide
// with this gate, and at least a full car height must separate the two.
function match(r, nearby, id) {
  const c = Math.cos(r.a), s = Math.sin(r.a);
  for (const d of openings(r, { survey: true })) {
    if (d.kind !== 'garage') continue;
    if (d.slot !== 0 && d.slot !== 1) throw new Error('Missing original garage slot for ' + id);
    const u = (d.a[0] + d.b[0]) / 2, v = (d.a[1] + d.b[1]) / 2;
    const x = r.o[0] + c * u + s * v, z = r.o[1] - s * u + c * v;
    const nx = c * d.n[0] + s * d.n[1], nz = -s * d.n[0] + c * d.n[1];
    for (const { tag: gate } of nearby) {
      const dx = gate.x - x, dz = gate.z - z, [gx, gz] = gate.out;
      const reach = dx * gx + dz * gz, cross = Math.abs(dx * gz - dz * gx);
      if (reach < 0.35 || reach > 15.15 || cross > 0.04) continue;
      if (nx * gx + nz * gz < 0.8 || r.y + d.y0 - gate.y < 1.8) continue;
      gate.hits.set(id * 2 + d.slot, { id, slot: d.slot });
    }
  }
}

const files = [];
let city = 0;
for (const k of [...Array(SECTIONS).keys(), ...SOUTH]) {
  const file = path.join(homes, k + '.bin'), south = k >= SECTIONS;
  const T = unfold(...await unpack(fs.readFileSync(file)));
  if (south) T.from += city;
  else city += T.n;
  files.push({ file, from: T.from, lot: T.lot });
  for (let i = 0; i < T.n; i++) {
    const [x, z] = centre(T, i), id = T.from + i;
    let radius = 0;
    for (let p = 2 * T.start[i]; p < 2 * T.start[i + 1]; p++) radius = Math.max(radius, Math.abs(T.p[p]));
    radius = radius / 50 + 17;
    const nearby = grid.around(x, z, radius).filter(({ tag: g }) => Math.max(Math.abs(x - g.x), Math.abs(z - g.z)) <= radius);
    if (!nearby.length) continue;
    const r = recordOf(T, id, ground);
    if (!r.gar) continue;
    const known = (south ? shops.south : shops.city).get(id);
    if (known) r.shops = known;
    match(r, nearby, id);
  }
}

// Survey sheets overlap. Several copies of one gate count once. A gate
// aligned with two different upper openings does not decide either one.
const marked = new Map();
let missed = 0, ambiguous = 0, doors = 0;
for (const { hits } of gates) {
  if (!hits.size) { missed++; continue; }
  if (hits.size !== 1) { ambiguous++; continue; }
  const [{ id, slot }] = hits.values(), mask = marked.get(id) ?? 0;
  if (!(mask & (1 << slot))) doors++;
  marked.set(id, mask | (1 << slot));
}
if (!marked.size) throw new Error('No upper garages matched the gates in ' + wallDir);
const changed = [];
for (const { file, from, lot } of files) {
  const next = lot.map((v, i) => (v & 63) | ((marked.get(from + i) ?? 0) << 6));
  if (next.every((v, i) => v === lot[i])) continue;
  const items = await again(fs.readFileSync(file));
  items[0].data.lot.array.set(next);
  const bytes = pack(items);
  const [check] = await unpack(bytes);
  if (!next.every((v, i) => check.data.lot.array[i] === v)) throw new Error('Garage flags lost in ' + file);
  changed.push({ file, bytes });
}
if (write) for (const { file, bytes } of changed) fs.writeFileSync(file, bytes);
console.log({ gates: gates.length, missed, ambiguous, houses: marked.size, doors, changed: changed.length, write });
