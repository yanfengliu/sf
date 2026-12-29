// Compare one virtual stop using the published pair, or pass --dir for
// a paired stage + net and --days-dir for a different pair of day files.
// Pass --surface to include the paved strip in streets.bin.
import fs from 'node:fs';
import path from 'node:path';
import assert from 'node:assert/strict';
import { again, pack, unpack } from '../bake/pack.mjs';
import { southard } from '../bake/life/southard.mjs';
import { lights } from './lights.mjs';
import { Stream, PIECE } from '../../src/world/life/stream.js';
import { Lay } from '../../src/world/ground/lay.js';

import { GROUND } from '../../src/world/heights.js';
import { ROOT, args } from './open.mjs';

const dir = args.dir, days = args['days-dir'] ?? path.join(ROOT, 'public/world/life');
const read = (root, p) => fs.readFileSync(path.join(root, p + '.bin'));
const sr = read(dir ?? path.join(ROOT, 'data/work/life'), 'stage/J3'), nr = read(dir ?? days, 'J3/net');

async function serviceLane() {
  const P = [], I = [], K = [], box = [28, -10, 42, 3];
  for (const { data } of await unpack(read(ROOT, 'public/world/streets'))) {
    const p = data.position.array, a = data.index.array;
    for (let j = 0; j < a.length; j += 3) {
      const u = a[j] * 3, v = a[j+1] * 3, w = a[j+2] * 3;
      if (Math.max(p[u], p[v], p[w]) < box[0] || Math.min(p[u], p[v], p[w]) > box[2] ||
          Math.max(p[u+2], p[v+2], p[w+2]) < box[1] || Math.min(p[u+2], p[v+2], p[w+2]) > box[3]) continue;
      K.push(data.aT.array[4*a[j]]);
      for (const t of [u, v, w]) {
        I.push(I.length);
        P.push(p[t], p[t+1], p[t+2]);
      }
    }
  }
  return new Lay(P, I, K, box);
}
const floor = args.surface && await serviceLane();
const raw = await again(sr), parts = await again(nr);
const { edge, door, stage, fitted } = await southard(raw[0], parts);
const after = pack(parts), aligned = pack(raw);
assert.ok((await southard(raw[0], parts)).fitted, 'second fit');
assert.ok(pack(parts).equals(after) && pack(raw).equals(aligned), 'fit must be repeatable');

const before = await unpack(nr), next = await unpack(after);
const A = new Stream(), B = new Stream(), lamps = await lights();
A.addNet('J3', before);
B.addNet('J3', next);
for (const s of [A, B]) s.setLights(lamps);
const n = A.nets.get('J3').net, b = B.nets.get('J3').net;
for (let h = 0; h < n.m * 2; h++) assert.deepEqual(n.onward(h), b.onward(h));
function compare(left, right, number) {
  const count = {};
  assert.equal(left.length, right.length);
  for (const [i, item] of left.entries()) {
    const q = right[i];
    assert.equal(q.name, item.name);
    assert.deepEqual(Object.keys(q.data).sort(), Object.keys(item.data).sort());
    for (const [key, col] of Object.entries(item.data)) {
      const x = col.array, y = q.data[key].array;
      assert.equal(x.length, y.length);
      if (Buffer.compare(Buffer.from(x.buffer, x.byteOffset, x.byteLength), Buffer.from(y.buffer, y.byteOffset, y.byteLength)) === 0) continue;
      assert.ok(key === 'xz' || key === 'dxz', 'unexpected change to ' + item.name + '/' + key);
      const from = key === 'xz' ? item.data.first.array[edge+1] - 2 : number;
      for (let j = 0; j < x.length; j++) if (!Object.is(x[j], y[j])) {
        assert.ok(j >= 2 * from && j < 2 * from + (key === 'xz' ? 4 : 2));
        count[key] = (count[key] ?? 0) + 1;
      }
    }
  }
  return count;
}
const changed = [compare(await unpack(sr), await unpack(aligned), stage), compare(before, next, door)];
const pos = (n, k) => [n.mid[0] + n.dxz[k*2], n.mid[1] + n.dxz[k*2+1]];
const dist = ([x, z], [u, v]) => Math.hypot(x - u, z - v);
const end = pos(b, door);
assert.ok(dist(end, [33.5, -4.6]) < .02);
const run = (stream, it, endpoint) => {
  stream.clear();
  stream.live = true;
  const t = stream.t0(it), until = stream.t1(it);
  stream.T = stream.zero = t;
  stream.minute = Math.floor(t / 60);
  stream.left = stream.early = null;
  const group = stream.begin(it, t, null);
  assert.ok(group);
  const s = group.segs[0], finish = Math.max(...s.W.map(w => w.at(-1)));
  const close = group.who.map(() => Infinity), slots = new Map();
  let near = 0, n = 0, off = 0, top = 0, maxHold = 0;
  for (let j = 0; j <= (finish + 20 - t) * 4 && stream.parties.size; j++) {
    const msg = stream.step(t + j * .25, ...endpoint), p = msg.pieces;
    for (const [slot, id] of msg.come) slots.set(slot, group.who.findIndex(v => v.id === id));
    for (let k = 0; k < msg.n * PIECE; k += PIECE) {
      const at = slots.get(p[k]), a = [p[k+2], p[k+3]], c = [p[k+6], p[k+7]];
      const len = dist(a, c), dt = p[k+9] - p[k+5];
      assert.ok(at >= 0 && dt >= 0 && Number.isFinite(len));
      close[at] = Math.min(close[at], dist(a, endpoint), dist(c, endpoint));
      if (Math.min(dist(a, endpoint), dist(c, endpoint)) > 7) continue;
      near = Math.max(near, dt > 0 ? len / dt : 0);
      if (len < .01) maxHold = Math.max(maxHold, dt);
      if (!floor) continue;
      const steps = Math.max(1, Math.ceil(len / .05));
      let prev;
      for (let i = 0; i <= steps; i++) {
        const x = a[0] + (c[0] - a[0]) * i / steps, z = a[1] + (c[1] - a[1]) * i / steps;
        if (x < 28 || x > 42 || z < -10 || z > 3) continue;
        n++;
        if (floor.find(x, z) < 0 || floor.k !== GROUND.ASPHALT) off++;
        if (prev !== undefined) top = Math.max(top, Math.abs(floor.y - prev));
        prev = floor.y;
      }
    }
  }
  return { start: t, until, end: group.end, finish, near, close: Math.max(...close),
    n, off, top, maxHold, party: group.who.length };
};

console.log('Southard', { edge, door, stage, changed, fitted });
for (const day of [179, 190]) {
  const folk = await unpack(read(days, 'folk/' + day));
  A.addFolk(folk);
  B.addFolk(folk);
  const seen = new Set();
  let out = 0, into = 0, turns = 0, people = 0, samples = 0, missed = 0, drift = 0;
  for (let h = 0; h < 24; h++) {
    A.live = false;
    A.addHour('J3', h, await unpack(read(days, 'J3/' + day + '/' + h)));
    const f = A.files.get('J3/' + h), W = f.W;
    A.files.delete(f.key);
    for (let i = 0; i < W.wk.length; i++) {
      const depart = (W.wk[i] >> 1 & 3) === 0 && W.wa[i] === door;
      const arrive = (W.wk[i] >> 3 & 3) === 0 && W.wb[i] === door;
      if (!arrive && !depart) continue;
      const a = { f, i, walk: true }, c = { ...a }, key = A.key(a);
      if (seen.has(key)) continue;
      seen.add(key);
      const way = A.way(a);
      assert.ok(way?.length && (depart ? way[0] : way.at(-1))[0] === edge);
      assert.deepEqual(way, B.way(c));
      assert.equal(A.t1(a), B.t1(c));
      const l = run(A, a, pos(n, door)), r = run(B, c, end);
      for (const k of ['start', 'until', 'end', 'party']) assert.equal(l[k], r[k]);
      assert.ok(r.close < .5 && r.near <= 1.91 && r.maxHold < .2, 'stop, speed or waiting');
      assert.ok(Math.abs(l.finish - r.finish) < .1, 'physical finish drift');
      if (floor) assert.ok(r.n > 0 && r.off === 0 && r.top < .025, 'outside the service lane');
      if (depart) out++;
      else into++;
      turns += way.length;
      people += r.party;
      missed += l.off;
      samples += r.n;
      drift = Math.max(drift, Math.abs(l.finish - r.finish));
    }
  }
  assert.ok(out > 0 && into > 0);
  console.log(day, { out, into, turns, people, samples, missedBefore: missed, drift });
}
