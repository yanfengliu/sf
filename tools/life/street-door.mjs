// Replay the fitted entrance, its companions and neighboring addresses.
//   node tools/life/street-door.mjs --dir <trial root>
// Omit --dir after installation. --days-dir is the life root of a private pair.
import fs from 'node:fs';
import path from 'node:path';
import assert from 'node:assert/strict';
import { unpack } from '../bake/pack.mjs';
import { args, LIFE, ROOT } from './open.mjs';
import { lights } from './lights.mjs';
import { WAY } from '../../src/life/way.js';
import { Stream } from '../../src/world/life/stream.js';

const sheet = 'L11', days = args['days-dir'] ?? path.join(ROOT, 'public/world/life');
const read = file => unpack(fs.readFileSync(file));
const s = new Stream(), plain = new Stream();
const parts = await read(path.join(args.dir ?? days, sheet, 'net.bin'));
s.addNet(sheet, parts);
plain.addNet(sheet, parts.map(p => p.name === 'doors' ? { ...p, links: undefined } : p));
const n = s.nets.get(sheet).net, [x, z] = n.mid, [[door, via]] = n.doorLinks;
const e = n.de[door], [side] = via[0], [cross] = via[1];
assert.equal(n.doorLinks.size, 1);
assert.equal(via.length, 2);
assert.equal(n.kind[side], WAY.WALK);
assert.equal(n.kind[cross], WAY.PLAIN);
assert.deepEqual(n.path(side, via[0][1], e, n.dt[door] / 255, 60).filter(q => q[1] !== q[2]), via);
const raw = (await read(path.join(args.dir ?? LIFE, 'stage', sheet + '.bin')))[0].data, pos = raw.dxz.array;
const stops = Array.from(raw.de.array.keys()).filter(i => Math.hypot(pos[i * 2] - x - n.dxz[door * 2], pos[i * 2 + 1] - z - n.dxz[door * 2 + 1]) < .025);
assert.equal(stops.length, 1);
assert.equal(raw.de.array[stops[0]], raw.edge.array[e]);
assert.equal(raw.dy.array[stops[0]], n.dy[door]);
assert.equal(Math.round(raw.dt.array[stops[0]] * 255), n.dt[door]);
const L = await lights();
s.setLights(L);
plain.setLights(L);

function trace(stream, it, phase) {
  stream.clear();
  stream.off = phase;
  const row = { ...it }, way = stream.way(row).map(q => [...q]), due = stream.t1(row);
  const party = stream.begin(row, stream.t0(row), null), seg = party.segs[0];
  assert.equal(party.end, due);
  assert.deepEqual(way, row.way);
  return { due, end: party.until, tracks: party.who.map((_, j) => Array.from(seg.X, (_, i) => {
    const p = [];
    stream.place(seg, j, i, p);
    return [p[0] - x, p[1] - z, stream.when(seg, j, i)];
  })) };
}

let margin = Infinity;
function crossing(points, run) {
  let found = false;
  for (let i = 1; i < points.length; i++) {
    const [x, z, t] = points[i - 1], [u, v, w] = points[i];
    const len = Math.hypot(u - x, v - z), steps = Math.max(1, Math.ceil(len / .15));
    assert.ok(len <= (run ? 4.8 : 1.9) * Math.max(0, w - t) + .001, 'jump or speed limit');
    for (let k = 0; k <= steps; k++) {
      const [a, d] = n.onto(cross, x + (u - x) * k / steps, z + (v - z) * k / steps);
      if (a < .15 || a > .85 || d > 8) continue;
      assert.ok(len > .01 || w - t < .2, 'wait in traffic');
      found = true;
      margin = Math.min(margin, n.at(cross, a)[2] - d);
    }
  }
  return found;
}

let crossed = 0, local = 0, cases = 0, controls = 0;
for (const day of [179, 190]) {
  const distinct = new Set();
  const folk = await read(path.join(days, 'folk', day + '.bin'));
  s.addFolk(folk);
  plain.addFolk(folk);
  for (let h = 0; h < 24; h++) {
    const file = path.join(days, sheet, String(day), h + '.bin');
    if (!fs.existsSync(file)) continue;
    s.addHour(sheet, h, await read(file));
    const f = s.files.get(sheet + '/' + h), { W, S } = f;
    plain.files.set(f.key, f);
    assert.ok(!S.sk.some((k, i) => !k && S.sp[i] === door), 'revisit curb placement for new stays');
    for (let i = 0; i < W.wk.length; i++) {
      const k = W.wk[i], a = k >> 1 & 3 ? -1 : W.wa[i], b = k >> 3 & 3 ? -1 : W.wb[i];
      const it = { f, i, walk: true };
      if (a !== door && b !== door) {
        if (n.de[a] !== e && n.de[b] !== e) continue;
        assert.deepEqual(trace(s, it, 0), trace(plain, it, 0));
        controls++;
        continue;
      }
      distinct.add(s.key(it));
      const path = s.way({ ...it }).filter(([e, p, q]) => Math.abs(p - q) * n.len[e] > .05);
      const needed = path.at(a === door ? 0 : -1)[0] !== cross;
      if (needed) crossed++; else local++;
      const phases = path.some(([e]) => n.kind[e] === WAY.SIGNAL) ? [0, -87, -65, -53, -39, -27, -11, 15, 34, 47, 68, 92] : [0];
      for (const phase of phases) {
        const next = trace(s, it, phase), old = trace(plain, it, phase);
        assert.equal(next.due, old.due);
        assert.equal(next.tracks.length, old.tracks.length);
        for (const q of next.tracks) assert.equal(crossing(q, k & 1), needed, 'wrong side of the road');
        cases++;
      }
    }
    s.files.delete(f.key);
    plain.files.delete(f.key);
  }
  console.log(day, distinct.size, 'distinct walks');
}
assert.ok(crossed && local && controls && margin >= .30);
console.log({ crossed, local, cases, controls, margin });
