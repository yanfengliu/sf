// Replay the two road files as the page will load them. Check every changed
// lane (including the neighbours of a bicycle turn), the parking survey, the
// stop positions and the complete ordered lists of exits for both road users.
//   node tools/life/home-lanes.mjs --dir <fit> --life <life> --after <adjusted fit>
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { args, ROOT } from './open.mjs';
import { unpack } from '../bake/pack.mjs';
import { ground, G } from '../bake/life/footways.mjs';
import { tracks } from '../bake/life/offtrack.mjs';
import { body, gap, grid, clearance } from '../bake/life/traffic-geometry.mjs';
import { Roads, Paths } from '../../src/world/life/roads.js';
import { SPECS } from '../../src/world/assets/cars/specs.js';
import { heightIn } from '../../src/world/heights.js';
import { HOME, boxOf, sheetAt } from '../../src/world/sheets.js';

const read = (dir, name) => fs.readFileSync(path.join(dir, name + '.bin'));
const parts = (dir, name) => unpack(read(dir, name));
const data = item => Object.fromEntries(Object.entries(item.data).map(([k, v]) => [k, v.array ?? v]));
const city = path.join(ROOT, 'public/world');
const parking = read(args.dir, 'parked');
assert.ok(parking.equals(read(args.after, 'parked')), 'Parking has changed');
const [P] = await unpack(parking), [map] = await parts(city, 'land'), [dress] = await parts(city, 'dress');
const before = await parts(args.dir, 'roads'), after = await parts(args.after, 'roads');
function fixed(items) {
  return items.map(item => {
    const fields = { ...item.data };
    if (item.name === 'edges') delete fields.eo;
    if (item.name === 'bikes') delete fields.bo;
    return { ...item, data: fields };
  });
}
assert.deepEqual(fixed(before), fixed(after), 'Changed a road column other than the offsets');
const R = new Roads(before), S = new Roads(after), B = new Paths(before), C = new Paths(after);
assert.equal(R.eo.length, S.eo.length);
assert.equal(B.bo.length, C.bo.length);
const [lines] = await parts(args.life, 'lines'), L = data(lines);
assert.equal(lines.stamp, R.stamp);
const site = await ground(HOME), rails = await tracks(path.join(args.life, 'rails.bin'));
const seat = { at: (x, z) => site.height(x, z) };
const use = (await unpack(fs.readFileSync(args.traffic ?? path.join(ROOT, 'data/work/life/parking-traffic.bin')))).map(data);
for (const u of use) for (const k of ['width', 'broad', 'trips']) assert.equal(u[k].length, R.m * 16);

let turn = 0, stop = 0;
for (let p = 0; p < L.pm.length; p++) {
  if (L.pm[p]) {
    const path = new Uint16Array(L.pd[p] + 1);
    R.read(L.pe[p], L.pc, turn, turn + L.pd[p], path, 0);
    for (let i = 0; i < L.pm[p]; i++, stop++) {
      const link = path[L.st[stop]], lane = L.sl[stop];
      assert.equal(R.off(link, lane), S.off(link, lane), 'Moved a boarding lane on ' + link);
    }
  }
  turn += L.pd[p];
}
assert.equal(stop, L.st.length);
assert.equal(turn, L.pc.length);

const parked = grid(), survey = { ...map, a: data(map).city };
const { at, kind, yaw, up } = data(P), [x0, z0, x1, z1] = boxOf(HOME);
const type = m => SPECS.findIndex(s => s.name === m);
for (let i = 0; i < P.n; i++) {
  const x = at[2 * i], z = at[2 * i + 1];
  if (x < x0 - 20 || x > x1 + 20 || z < z0 - 20 || z > z1 + 20) continue;
  const y = heightIn(survey, x, z) + up[i] / 100;
  parked.add({ ...body(x, z, yaw[i] * Math.PI / 720, type(P.models[kind[i]])), i, y }, 16);
}
for (const [i, [k, x, y, z, a]] of dress.list.cars.entries()) {
  parked.add({ ...body(x, z, a, type(dress.list.models[k])), i: i + P.n, y }, 16);
}

// Compare both the ordinary lane and the largest body to use it. Where a
// parked car already protruded into a lane, do not let the overlap grow.
function audit(p, u, key, bike) {
  const w = Math.max(bike ? .36 : 1.025, u.width[key] / 2000);
  const widths = [w, Math.max(w, u.broad[key] / 2000)];
  const contacts = [new Map(), new Map()], misses = [[], []];
  for (let k = 1; k < p.n; k++) {
    const a = p.x[k - 1], b = p.z[k - 1], x = p.x[k], z = p.z[k];
    const distance = Math.hypot(x - a, z - b);
    if (distance < .001) continue;
    const dx = (x - a) / distance, dz = (z - b) / distance;
    const span = { x: (x + a) / 2, z: (z + b) / 2, l: distance / 2, dx, dz };
    const near = new Set(), samples = Math.ceil(distance / .4);
    for (let j = 0; j <= samples; j++) {
      const X = a + (x - a) * j / samples, Z = b + (z - b) * j / samples;
      const t = (p.s[k - 1] + distance * j / samples) / p.len;
      if (j % 11 === 0 || j === samples) for (const c of parked.near(X, Z)) near.add(c);
      assert.equal(sheetAt(X, Z), HOME, 'Changed a lane on another sheet');
      assert.ok(rails.near(X, Z) >= (bike ? 2.15 : 2.42), 'Moved beside a track');
      for (const s of [-w, 0, w]) {
        if (site.kind(X - dz * s, Z + dx * s) !== G.ROAD) misses[s ? 1 : 0].push(t);
      }
    }
    for (const c of near) for (const [i, width] of widths.entries()) {
      const lane = { ...span, w: width }, depth = -gap(lane, c);
      if (depth <= 0 || clearance(c, lane, seat) > .65) continue;
      const hits = contacts[i];
      hits.set(c.i, Math.max(depth, hits.get(c.i) ?? 0));
    }
  }
  return { contacts, misses };
}

for (const [A, Z, u, bike] of [[R, S, use[0], false], [B, C, use[1], true]]) {
  assert.equal(A.mark(), A.stamp);
  assert.equal(Z.mark(), A.stamp);
  const cleared = new Map();
  let links = 0, turns = 0, altered = 0, shifts = 0, hits = 0, left = 0, wide = 0, remaining = 0;
  for (let l = 0; l < A.m * 2; l++) {
    assert.equal(A.lanes(l), Z.lanes(l));
    if (!A.lanes(l)) {
      if (bike) assert.equal(A.off(l), Z.off(l));
      continue;
    }
    links++;
    assert.equal(A.from(l), Z.from(l));
    assert.equal(A.to(l), Z.to(l));
    assert.equal(A.cost(l), Z.cost(l));
    assert.deepEqual(A.exits(l), Z.exits(l));
    for (const q of A.exits(l)) {
      assert.equal(A.turn(l, q), Z.turn(l, q));
      turns++;
    }
    for (let j = 0; j < A.lanes(l); j++) {
      const p = A.lane(l, j), q = Z.lane(l, j), key = l * 8 + j;
      const moved = A.off(l, j) !== Z.off(l, j);
      if (!moved && p.n === q.n && p.x.every((x, k) => x === q.x[k] && p.z[k] === q.z[k])) continue;
      if (moved) {
        shifts++;
        assert.ok(!R.deck(l) && !B.painted(l) && !B.painted(l ^ 1));
        assert.ok(R.corners(l).every(v => sheetAt(...v) === HOME));
        if (bike) {
          assert.ok(u.trips[key] > 0 && C.off(l) >= S.off(l, S.lanes(l) - 1) + .079);
          if (C.lanes(l ^ 1)) assert.ok(C.off(l) + C.off(l ^ 1) > .839);
        } else {
          if (j > 0) assert.ok(Z.off(l, j) - Z.off(l, j - 1) >= Math.min(2.8, A.off(l, j) - A.off(l, j - 1)) - .001);
          if (R.narrow(l)) assert.ok(Math.abs(S.off(l, 0) + S.off(l ^ 1, 0) - R.off(l, 0) - R.off(l ^ 1, 0)) < .001);
        }
      }
      altered++;
      const a = audit(p, u, key, bike), b = audit(q, u, key, bike);
      for (const i of [0, 1]) {
        assert.ok(b.misses[i].length <= a.misses[i].length, 'More pavement misses on ' + l);
        assert.ok(b.misses[i].every(t => a.misses[i].some(v => Math.abs(v - t) < .017)), 'Left the road on ' + l);
        for (const [id, d] of b.contacts[i]) {
          assert.ok(d <= (a.contacts[i].get(id) ?? 0) + .001, 'New or deeper parking overlap on ' + l);
        }
      }
      // Count actual bodies per street across both directions. A change on a
      // busier road or a multi-lane approach has to clear at least one car.
      if (moved && !bike && (A.rank(l) < 5 || A.lanes(l) !== 1 || A.lanes(l ^ 1) !== 1)) {
        const street = l >> 1;
        cleared.set(street, (cleared.get(street) ?? 0) + a.contacts[0].size - b.contacts[0].size);
      }
      hits += a.contacts[0].size;
      left += b.contacts[0].size;
      wide += a.contacts[1].size;
      remaining += b.contacts[1].size;
    }
  }
  for (const [street, n] of cleared) assert.ok(n > 0, 'No parked-car conflict cleared on ' + (street * 2));
  assert.ok(left <= hits && remaining <= wide);
  console.log(bike ? 'Bicycles' : 'Cars', links, 'directions,', turns, 'exits,', A.stamp, 'stamp,',
    shifts, 'offsets,', altered, 'lanes including neighbours,', hits, 'to', left, 'contacts,', wide, 'to', remaining, 'widest');
}
console.log('Matched', P.n, 'survey positions,', dress.list.cars.length, 'first-sheet cars and', stop, 'bus stops');
