// node tools/heavy.mjs bake --as buildings --gb 4 -- node tools/bake/houses/check-portico.mjs
// Read-only. SF_HOMES can point to a trial homes directory and SF_LAND
// to its corresponding land.bin. Run after seating and registering C3.4.
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { OUT } from '../../build/geo.mjs';
import { unpack } from '../pack.mjs';
import { centre, recordOf, sampler, unfold } from '../../../src/world/town/record.js';
import { build } from '../../../src/world/buildings/house.js';
import { openings } from '../../../src/world/buildings/openings.js';
import { doorsOf } from '../../../src/world/buildings/doors.js';
import { roofOf, stepsOf } from '../../../src/world/buildings/levels.js';
import { styleOf } from '../../../src/world/buildings/style.js';
import { Mass } from '../../../src/world/town/massing.js';
import { portico } from '../../../src/world/buildings/portico.js';
import { sheetAt } from '../../../src/world/sheets.js';
import { place } from '../../../src/world/interiors/stock.js';
import { layout } from '../../../src/world/interiors/inside.js';
import { misfit, place as worldAt, rooms, unseen } from '../../../src/world/interiors/cell.js';
import { spotOf } from '../../../src/world/interiors/sights.js';
import { courtWay } from '../../../src/world/interiors/court.js';
import { Ways, ways } from '../../../src/world/interiors/ways.js';
import houses from '../../../regions/islands/houses.js';
import { centre as expected, floors, front, garden, garage, homes, levels, lobby, main, outline, world } from '../../../regions/islands/portico.js';

const read = f => unpack(fs.readFileSync(f));
const [land] = await read(process.env.SF_LAND ?? path.join(OUT, 'land.bin'));
const T = unfold(...await read(path.join(process.env.SF_HOMES ?? path.join(OUT, 'homes'), '0.bin')));
const surface = sampler({ ...land, a: land.data.city.array });
const close = (a, b, d = 0.001) => assert(Math.abs(a - b) <= d, `${a} outside ${b} ± ${d}`);
const dist = (a, b) => Math.hypot(a[0] - b[0], a[1] - b[1]);
const own = (r, [x, z]) => {
  const c = Math.cos(r.a), s = Math.sin(r.a), u = x - r.o[0], v = z - r.o[1];
  return [u * c - v * s, u * s + v * c];
};
function inside(r, point) {
  const [x, z] = own(r, point), ring = r.ring;
  let yes = false;
  for (let i = 0, j = ring.length - 1; i < ring.length; j = i++) {
    const [a, b] = ring[j], [u, v] = ring[i];
    if ((b > z) !== (v > z) && x < a + (u - a) * (z - b) / (v - b)) yes = !yes;
  }
  return yes;
}

// Registration uses containment. Fail if a neighbour can take this
// model too, or if a repack loses the original town and visitor slot.
assert.equal(houses.filter(h => h === portico).length, 1);
assert.equal(portico.name, 'Avenue of the Palms');
const hits = [];
for (let i = 0; i < T.n; i++) {
  if (dist(centre(T, i), expected) > 210) continue;
  const r = recordOf(T, i + T.from, surface);
  if (inside(r, portico.at)) hits.push(i + T.from);
}
assert.deepEqual(hits, [259]);
const r = recordOf(T, hits[0], surface);
assert.deepEqual(r.o, expected);
assert.deepEqual([r.use, r.fl, r.un, r.ring.length], ['MRES', 6, 148, outline.length]);
assert.equal(r.un, homes);
close(r.y, front);
outline.forEach((p, i) => close(dist(own(r, world(...p)), r.ring[i]), 0, 0.036));
Object.assign(r, portico.record);
r.o2 = { ...r.o2, ...portico.set, traced: portico.build };
const roof = roofOf(r), mass = new Mass(1);
mass.house(0, 0, r, styleOf(r));
assert(mass.nq > 0);
assert.equal(stepsOf(r, roof).length, 4);
assert.equal(r.up.length, 2);
for (const [x, z, , , , y] of r.up) close(roof.at(x, z), y);
for (const [x, z, level] of [[29, 34, 1], [10, 34, 6], [45, 34, 6], [29, 7, 6], [29, 72, 6]])
  close(roof.at(...own(r, world(x, z))) + r.y, levels[level]);

const list = openings(r), leaves = doorsOf(r, list), counts = [];
assert.equal(leaves.length, 3);
const entries = [lobby, main, garden];
for (const d of [...entries, garage]) {
  const kind = d === garage ? 'garage' : 'door';
  const q = list.find(o => o.kind === kind && dist(o.a.map((u, i) => (u + o.b[i]) / 2), own(r, world(...d.at))) < 0.23);
  assert(q);
  close(q.w, d.width);
  close(q.y0 + r.y, d.y);
}
for (const lod of [0, 1, 2]) {
  const ops = [], g = build(r, lod, ops);
  assert(g.idx.length && g.idx.every(i => i < g.pos.length / 3));
  assert(g.pos.every(Number.isFinite) && g.uv.every(Number.isFinite));
  for (let i = 0; i < g.idx.length; i += 3) {
    const a = g.idx[i], b = g.idx[i + 1], c = g.idx[i + 2];
    assert(a !== b && a !== c && b !== c, 'Repeated triangle index at detail ' + lod);
  }
  assert.equal(ops.length, list.length);
  for (const [i, q] of ops.entries()) {
    for (const k of ['kind', 'a', 'b', 'y0', 'y1']) assert.deepEqual(q[k], list[i][k]);
  }
  counts.push(g.idx.length / 3);
}

const file = path.join(OUT, 'interiors', sheetAt(...r.o) + '.bin');
const facts = fs.existsSync(file) ? (await read(file))[0].list.find(([x, z]) => place(x, z) === place(...r.o))?.[2] : null;
const L = layout(r, list, facts), P = L.P, W = new Ways(ways(L));
const seen = unseen(L, list);
assert(!misfit(seen));
assert.equal(seen.bare.length, 0);
assert.equal(P.levels.length, floors);
assert.deepEqual(P.homes.map(h => h.nth).sort((a, b) => a - b), Array.from({ length: homes }, (_, i) => i));
assert.equal(P.stairs.length, 2 * (floors - 1));
assert.deepEqual(P.notes, []);
assert.equal(W.gates.length, entries.length);
for (const g of W.gates) {
  const d = leaves.find(d => d.no === P.doors[g.door].swing?.i);
  assert(d);
  close(g.y + r.y, d.y0);
  close(dist(W.toWorld(...g.at), d.a.map((a, i) => (a + d.b[i]) / 2)), 0, 0.18);
  for (const w of [-0.37, 0, 0.37]) {
    const at = s => [g.at[0] + s * g.n[0] - w * g.n[1], g.at[1] + s * g.n[1] + w * g.n[0]];
    const a = at(-0.28), b = at(1.05), inside = W.walk(...a, g.y, ...b, 0.24);
    close(dist([inside.x, inside.z], b), 0, 0.04);
    assert.equal(inside.room, g.room);
    const out = W.walk(inside.x, inside.z, inside.y, ...a, 0.24);
    close(dist([out.x, out.z], a), 0, 0.04);
  }
}

let samples = 0, high = 0, head = Infinity;
for (let home = 0; home < homes; home++) {
  const spot = spotOf(L, { home }, worldAt, W);
  assert(spot && P.zones[spot.room].home === home);
  const path = courtWay(P, W, spot);
  assert(path, 'No guided walk to index ' + home);
  let [x, z, y] = path.way[0];
  for (const [u, v, h] of path.way.slice(1)) {
    const trail = [], reached = W.walk(x, z, y, u, v, path.body, trail);
    close(dist([reached.x, reached.z], [u, v]), 0, 0.05);
    close(reached.y, h, 0.15);
    for (const [, , q, room, over] of trail) {
      const owner = P.zones[room]?.home;
      assert(!(owner >= 0 && owner !== home), 'Took a shortcut through another home');
      high = Math.max(high, Math.abs(q - y));
      head = Math.min(head, over - q);
      y = q;
      samples++;
    }
    x = reached.x; z = reached.z; y = reached.y;
  }
  close(dist(W.toWorld(x, z), spot.at), 0, 0.06);
}
assert(high <= 0.205 && head >= 2);
console.log(`${homes} visits, ${rooms(L).length} rooms, ${samples} steps sampled. Largest rise or fall ${high.toFixed(3)} m, least headroom ${head.toFixed(3)} m.`);
console.log(`${leaves.length} entrances, ${list.length} openings at all scales. Triangles ${counts.join(', ')}.`);
