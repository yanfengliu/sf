// node tools/heavy.mjs bake --as buildings --gb 4 -- node tools/bake/houses/check-recesses.mjs
// Find recessed doors on the projected end of a bay. Check their
// actual walls and the same walk into and back out of the rooms.
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { OUT } from '../../build/geo.mjs';
import { unpack } from '../pack.mjs';
import { houseSections } from '../ground/sections.mjs';
import { doorReach } from './reach.mjs';
import { recordOf, sampler } from '../../../src/world/town/record.js';
import { build } from '../../../src/world/buildings/house.js';
import { doorsOf } from '../../../src/world/buildings/doors.js';
import { facesOf, lineOf } from '../../../src/world/buildings/levels.js';
import { openShops } from '../../../src/world/buildings/shops.js';
import { place } from '../../../src/world/interiors/stock.js';
import { layout } from '../../../src/world/interiors/inside.js';
import { Ways, ways } from '../../../src/world/interiors/ways.js';
import { sheetAt } from '../../../src/world/sheets.js';

const read = name => unpack(fs.readFileSync(path.join(OUT, name + '.bin')));
const [land] = await read('land'), surface = sampler({ ...land, a: land.data.city.array });
const [{ list }] = await read('buildings'), shops = openShops(await read('shops'));
const facts = new Map();
async function rooms(r, hero) {
  const name = hero ? 'interiors' : 'interiors/' + sheetAt(...r.o);
  if (!facts.has(name)) {
    const [{ list }] = fs.existsSync(path.join(OUT, name + '.bin')) ? await read(name) : [{ list: [] }];
    facts.set(name, new Map(list.map(([x, z, data]) => [place(x, z), data])));
  }
  return facts.get(name).get(place(...r.o));
}

// Avoid making 175,000 meshes. Two faces have to share a straight
// line at a bay's end, one corner measured and one projected.
function possible(r) {
  if (r.gone || r.o2?.traced) return false;
  const faces = facesOf(r);
  if (faces.length < 2) return false;
  const lines = faces.map(f => lineOf(r, f));
  for (const l of lines) for (const x of l.segs) if (x.k === 'bay') {
    for (const j of [0, x.p.length - 2]) {
      const p = x.p[j], q = x.p[j + 1];
      if (r.ring.includes(p) === r.ring.includes(q)) continue;
      for (const { o, t, base } of lines) {
        const at = ([x, z]) => (x - o[0]) * t[1] - (z - o[1]) * t[0] - base;
        if (Math.max(Math.abs(at(p)), Math.abs(at(q))) < 0.028) return true;
      }
    }
  }
  return false;
}

// Clip whole triangles against a person's path. Checking just the
// vertices misses a stone wall spanning the entire entrance.
function clip(p, k, sign, edge) {
  const out = [];
  for (let i = 0; i < p.length; i++) {
    const a = p[i], b = p[(i + 1) % p.length], u = sign * (a[k] - edge), v = sign * (b[k] - edge);
    if (u >= 0) out.push(a);
    if (u * v < 0) out.push(a.map((x, j) => x + u * (b[j] - x) / (u - v)));
  }
  return out;
}
function clear({ idx, pos, nor }, door, reach) {
  const { a, b, n: [u, v], y0 } = door, x = (a[0] + b[0]) / 2, z = (a[1] + b[1]) / 2;
  const toDoor = i => {
    const dx = pos[3 * i] - x, dz = pos[3 * i + 2] - z;
    return [dx * u + dz * v, dz * u - dx * v, pos[3 * i + 1] - y0];
  };
  const limits = [[0.06, reach + 0.36], [-0.26, 0.26], [0.14, 1.92]];
  for (let i = 0; i < idx.length; i += 3) {
    if (nor[4 * idx[i] + 3] < 0) continue; // a swinging leaf or gate
    let p = [idx[i], idx[i + 1], idx[i + 2]].map(toDoor);
    for (let k = 0; p.length && k < 3; k++) {
      p = clip(clip(p, k, 1, limits[k][0]), k, -1, limits[k][1]);
    }
    if (p.length) return false;
  }
  return true;
}

let checked = 0, entries = 0;
async function check(r, key, hero = false) {
  if (!possible(r)) return;
  const ops = [], medium = build(r, 1, ops);
  if (!ops.bayReturn) return;
  const original = [], survey = { ...r, survey: true };
  build(survey, 1, original);
  const doors = doorsOf(r, ops), near = build(r, 0);
  assert.deepEqual(doors, doorsOf(r, original), key + ' leaf mismatch');
  const facts = await rooms(r, hero), before = layout(survey, original, facts), after = layout(r, ops, facts);
  const W = new Ways(ways(after));
  assert.deepEqual(W.gates, new Ways(ways(before)).gates, key + ' visit entrance changed');
  assert.deepEqual(after.P.homes.map(h => h.id), before.P.homes.map(h => h.id), key + ' unit mismatch');
  assert.equal(doors.length, W.gates.length, key + ' missing entrance');
  for (const d of doors) {
    const reach = doorReach(r, ops[d.no]);
    assert(clear(near, d, reach) && clear(medium, d, reach), key + ' blocked approach');
    entries++;
  }
  for (const { at: [x, z], n: [u, v], reach, y } of W.gates) {
    const at = d => [x + d * u, z + d * v], outside = at(-reach - 0.18), inside = at(0.48);
    const go = W.walk(...outside, y, ...inside, 0.215), back = W.walk(go.x, go.z, go.y, ...outside, 0.215);
    assert(Math.hypot(go.x - inside[0], go.z - inside[1]) < 0.01, key + ' entry');
    assert(Math.hypot(back.x - outside[0], back.z - outside[1]) < 0.01, key + ' exit');
  }
  checked++;
}

for (const [i, r] of list.filter(r => !r.gone).entries()) {
  if (shops.hero.has(i)) r.shops = shops.hero.get(i);
  await check(r, 'front ' + i, true);
}
for await (const { table, south } of houseSections()) {
  for (let i = 0; i < table.n; i++) {
    const k = table.from + i, r = recordOf(table, k, surface), t = (south ? shops.south : shops.city).get(k);
    if (t) r.shops = t;
    await check(r, 'city ' + k);
  }
}
assert(checked >= 16 && entries >= 20, 'Missing known corner returns');
console.log(checked, 'bay returns and', entries, 'clear approaches at both levels of detail');
