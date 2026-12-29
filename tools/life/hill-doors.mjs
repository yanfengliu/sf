// Check a private hill-doors fit against both day schedules.
//   node tools/life/hill-doors.mjs --dir <trial root>
// Use --days-dir <life> for a private pair. Omit both flags after installation.
import fs from 'node:fs';
import path from 'node:path';
import assert from 'node:assert/strict';
import { again, pack, unpack } from '../bake/pack.mjs';
import { fit, homes } from '../bake/life/hill-doors.mjs';
import { args, LIFE, ROOT } from './open.mjs';
import { lights } from './lights.mjs';
import { Stream, PIECE } from '../../src/world/life/stream.js';

const days = args['days-dir'] ?? path.join(ROOT, 'public/world/life');
const read = name => unpack(fs.readFileSync(path.join(days, name + '.bin')));
const raw = fs.readFileSync(path.join(args.dir ?? LIFE, 'stage/J3.bin'));
const net = fs.readFileSync(path.join(args.dir ?? days, 'J3/net.bin'));
const stage = await again(raw), parts = await again(net), L = new Stream();
await fit(stage[0], parts);
assert.ok(pack(stage).equals(raw) && pack(parts).equals(net), 'second fit must be identical');
L.addNet('J3', parts);
const n = L.nets.get('J3').net, [cx, cz] = n.mid, sites = new Map();
const ordinary = new Stream();
ordinary.addNet('J3', parts.map(p => p.name === 'flights' ? { ...p, rejoin: undefined } : p));
for (const plan of homes) {
  const i = n.de.findIndex((_, j) => Math.hypot(n.dxz[2 * j] + cx - plan.end[0], n.dxz[2 * j + 1] + cz - plan.end[1]) < .025);
  const a = n.flights.get(i);
  assert.ok(a?.length === 5 && Number.isFinite(a.street));
  assert.equal(ordinary.nets.get('J3').net.flights.get(i).street, undefined, 'unmarked flight moved');
  sites.set(i, plan);
}
L.setLights(await lights());
const distance = (a, b) => Math.hypot(a[0] - b[0], a[1] - b[1]);

// Replay each party from its actual scheduled departure, including the
// traffic lights and every companion. Other parties have separate tests.
function check(it, plan, out) {
  L.clear();
  const t = L.t0(it), end = ordinary.t1({ ...it }), way = L.way(it).map(q => [...q]);
  L.T = L.zero = t;
  L.live = true;
  const g = L.begin(it, t, null);
  assert.equal(g.end, end, 'recorded time changed');
  assert.deepEqual(it.way, way, 'draw changed the cached route');
  // The second person can be revealed partway through the first
  // step. The crossing window checks the sill for both directions.
  const expected = out ? [...plan.line].reverse() : [...plan.line, plan.end];
  const stops = g.who.map(() => 0), slots = new Map(), windows = new Set();
  const finish = Math.max(...g.segs[0].W.map(a => a.at(-1))) + 20;
  for (let time = t; time < finish && L.parties.size; time += .25) {
    const msg = L.step(time, plan.end[0], plan.end[1]);
    for (const [slot, id] of msg.come) slots.set(slot, g.who.findIndex(p => p.id === id));
    for (const row of L.guests ?? []) if (row[5] && distance([row[0], row[2]], plan.end) < .03) windows.add(row[3]);
    const a = msg.pieces;
    for (let j = 0; j < msg.n * PIECE; j += PIECE) {
      const k = slots.get(a[j]);
      for (const i of [j + 2, j + 6]) {
        const v = expected[stops[k]];
        if (!v) continue;
        // The west turn crosses the open court, where a companion
        // can step aside. The stair and sill themselves are narrow.
        const limit = plan.name === 'court' && v === plan.line[2] ? .34 : .085;
        if (distance([a[i], a[i + 1]], v) > limit || !(Math.abs(a[i + 2] - v[2]) < .025)) continue;
        stops[k]++;
      }
    }
  }
  assert.equal(windows.size, g.who.length, 'missing resident at door');
  assert.ok(stops.every(v => v === expected.length), 'missed landing or step');
  return g.who.length;
}

for (const day of [179, 190]) {
  L.addFolk(await read('folk/' + day));
  const seen = new Set();
  let walks = 0, arrivals = 0, pairs = 0;
  for (let h = 0; h < 24; h++) {
    L.live = false;
    L.addHour('J3', h, await read('J3/' + day + '/' + h));
    const f = L.files.get('J3/' + h), W = f.W;
    L.files.delete('J3/' + h);
    for (let i = 0; i < W.wk.length; i++) {
      const a = (W.wk[i] >> 1 & 3) === 0 && sites.get(W.wa[i]);
      const b = (W.wk[i] >> 3 & 3) === 0 && sites.get(W.wb[i]);
      if (!a && !b) continue;
      const it = { f, i, walk: true }, key = L.key(it);
      if (seen.has(key)) continue;
      seen.add(key);
      const size = check(it, a || b, !!a);
      walks++;
      if (b) arrivals++;
      if (size > 1) pairs++;
    }
  }
  assert.ok(arrivals && walks > arrivals);
  console.log(day, walks, 'walks,', arrivals, 'arrivals,', pairs, 'with companions');
}
