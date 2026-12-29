// Match the two revised Russian Hill entrances to the existing days.
// Run after public-stairs when replacing this pair. Check both files
// under a fresh --out directory before installing either one.
//   node tools/bake/life/hill-doors.mjs --out <new directory>
import fs from 'node:fs';
import path from 'node:path';
import assert from 'node:assert/strict';
import { pathToFileURL } from 'node:url';
import { again, pack } from '../pack.mjs';
import { args, LIFE, ROOT } from '../../life/open.mjs';
import { Net } from '../../../src/world/life/net.js';
import { southard } from './southard.mjs';
import { lombard } from './lombard.mjs';
import { frontColumns } from './doors.mjs';

// Two private entrances above the public street stairs in Russian Hill.
// Match each original stopping point, independent of door and link numbering.
// Local axes, landings and tread heights follow buildings/block.js. The slope
// between the two middle tread centres avoids a whole riser of vertical error.
function home(name, x, z, old, end, line, approach) {
  const c = .98656414923, s = .16337435372;
  const world = (u, v, y) => [x + c * u + s * v, z - s * u + c * v, y];
  const local = (a, b) => [(a - x) * c - (b - z) * s, (a - x) * s + (b - z) * c];
  return { name, world, local, old, end: end ? world(...end) : old, line: line.map(p => world(...p)), approach };
}

export const homes = [
  // From the west gate, turn across the upper court to the original entrance.
  home('court', 39.42, -81.68, [39.56, -79.66, 78.70], null, [
    [-8.52, 7.346, 77.593], [-8.52, 5.867, 78.63],
    [-8.52, 5.35, 78.63], [-1.05, 5.35, 78.63]
  ], .19),
  // The old address ended outside the west wall. Enter between the posts.
  home('stoop', 73.65, -90.49, [68.40, -84.08, 69], [-3.725, 6.45, 68.12], [
    [-3.835, 10.51, 67.15], [-3.835, 10.19, 67.26],
    [-3.835, 8.59, 68.12], [-3.835, 8.43, 68.12]
  ], .32)
];

const distance = ([x, z], [u, v]) => Math.hypot(x - u, z - v);

function locate(a, [x, z], plan) {
  const stops = a.dxz.array, matches = [];
  for (let i = 0; i < stops.length; i += 2) {
    const q = [stops[i] + x, stops[i + 1] + z];
    if (Math.min(distance(q, plan.old), distance(q, plan.end)) < .025) matches.push(i / 2);
  }
  assert.equal(matches.length, 1, 'expected one ' + plan.name + ' entrance');
  return matches[0];
}

export async function fit(stage, parts) {
  await lombard(stage.data, parts);
  await southard(stage, parts);
  const n = new Net(parts), raw = stage.data, doors = parts.find(p => p.name === 'doors').data;
  assert.equal(stage.sheet, 'J3');
  assert.equal(n.name, stage.sheet);
  const ids = [], local = [], approach = [];
  const matches = homes.map(p => [p, locate(raw, [0, 0], p), locate(doors, n.mid, p)]);
  for (const [p, i, j] of matches.sort((a, b) => a[2] - b[2])) {
    const e = n.de[j];
    assert.ok(e < n.m && raw.edge.array[e] === raw.de.array[i]);
    assert.equal(Math.round(raw.dt.array[i] * 255), n.dt[j]);
    const [x, z, y] = p.end, length = Math.round(distance(p.end, p.line.at(-1)) * 50);
    assert.ok(length > 0 && length <= 255);
    for (const [a, k, [u, v]] of [[raw, i, [0, 0]], [doors, j, n.mid]]) {
      const pos = a.dxz.array, old = [pos[2 * k] + u, pos[2 * k + 1] + v];
      const expected = distance(old, p.old) < .025 ? p.old : p.end;
      assert.equal(a.dy.array[k], Math.round(50 * expected[2]));
      if (p.end !== p.old) {
        pos[2 * k] = x - u;
        pos[2 * k + 1] = z - v;
        a.dy.array[k] = Math.round(y * 50);
      }
      const clear = a.dclear ??= { array: new Uint8Array(a.de.array.length) };
      assert.ok(!clear.array[k] || clear.array[k] === length);
      clear.array[k] = length;
    }
    ids.push([i, p.line]);
    local.push([j, p.line]);
    approach.push(Math.round(p.approach * 100));
  }
  // These are the only two flights on this sheet. Accept the identical
  // result on a second run, and never overwrite someone else's flight.
  function flights(a, rows, mid) {
    const b = frontColumns(rows, mid);
    // Round before packing so the column minimum is stable on a repeat.
    if (mid) b.fxz.array = b.fxz.array.map(x => Math.round(x * 50) / 50);
    b.approach = { array: Uint8Array.from(approach) };
    if (!a.fd) Object.assign(a, b);
    else for (const [k, v] of Object.entries(b)) {
      const prior = a[k].array;
      assert.equal(prior.length, v.array.length);
      assert.ok(prior.every((x, i) => Math.abs(x - v.array[i]) <= (mid && k === 'fxz' ? .0101 : 0)), 'different existing flight');
    }
  }
  flights(raw, ids);
  let F = parts.find(p => p.name === 'flights');
  const rejoin = local.map(q => q[0]);
  if (!F) parts.push(F = { name: 'flights', rejoin, data: {} });
  assert.deepEqual(F.rejoin, rejoin);
  flights(F.data, local, n.mid);
  const result = new Net(parts);
  for (const d of rejoin) assert.ok(Number.isFinite(result.flights.get(d).street), 'missed the sidewalk');
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  const out = args.out;
  assert.ok(typeof out === 'string' && !fs.existsSync(out), 'choose a fresh --out directory');
  const raw = await again(fs.readFileSync(path.join(args.stage ?? path.join(LIFE, 'stage'), 'J3.bin')));
  const parts = await again(fs.readFileSync(path.join(args.dir ?? path.join(ROOT, 'public/world/life'), 'J3/net.bin')));
  await fit(raw[0], parts);
  const stage = pack(raw), net = pack(parts);
  const copy = await again(stage), live = await again(net);
  await fit(copy[0], live);
  assert.ok(pack(copy).equals(stage) && pack(live).equals(net), 'unstable repeat fit');
  fs.mkdirSync(out);
  for (const [folder, file, bytes] of [['stage', 'J3.bin', stage], ['J3', 'net.bin', net]]) {
    fs.mkdirSync(path.join(out, folder));
    fs.writeFileSync(path.join(out, folder, file), bytes, { flag: 'wx' });
  }
  console.log(homes.length, 'entrances, stage and network bytes', stage.length, net.length);
}
