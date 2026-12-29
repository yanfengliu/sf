// Replay both released days at one shifted entrance and check each step.
//   node tools/life/corner-entry.mjs [--sheet D8|F8] --dir <trial root>
// Omit --dir after installation. --days-dir can select a private day pair.
import fs from 'node:fs';
import path from 'node:path';
import assert from 'node:assert/strict';
import { unpack } from '../bake/pack.mjs';
import { args, LIFE, ROOT } from './open.mjs';
import { lights } from './lights.mjs';
import { Stream, PIECE } from '../../src/world/life/stream.js';

const sheet = args.sheet ?? 'D8', days = args['days-dir'] ?? path.join(ROOT, 'public/world/life');
const read = f => unpack(fs.readFileSync(f));
const s = new Stream(), cost = new Stream();
const parts = await read(path.join(args.dir ?? days, sheet, 'net.bin'));
s.addNet(sheet, parts);
cost.addNet(sheet, parts.filter(p => p.name !== 'flights'));
s.setLights(await lights());
const n = s.nets.get(sheet).net, [ox, oz] = n.mid;
assert.ok(sheet === 'D8' || sheet === 'F8');
const [x, z, u, v, noses, levels] = sheet === 'F8'
  ? [-4022.1537, 6645.5546, .98058, .19612, [[1.53, 1.545], [1.81, 1.825]], [116.466, 116.341, 116.215]]
  : [-6173.8189, 6146.1686, .9987, .051, [[1.24], [1.5201], [1.78, 1.7952]], [70.417, 70.227, 70.037, 69.906]];
const local = (a, b) => [(a - x) * u + (b - z) * v, (b - z) * u - (a - x) * v];
const end = (a, b) => Math.hypot(a - x - .35 * u, b - z - .35 * v) < .03;
const targets = [...n.flights].filter(([k]) => end(n.dxz[2 * k] + ox, n.dxz[2 * k + 1] + oz));
assert.equal(targets.length, 1);
const [[d, line]] = targets;
const raw = (await read(path.join(args.dir ?? LIFE, 'stage', sheet + '.bin')))[0].data;
const ids = raw.fd.array.filter(k => end(raw.dxz.array[2 * k], raw.dxz.array[2 * k + 1]));
assert.equal(ids.length, 1);
const i = ids[0];
assert.equal(raw.edge.array[n.de[d]], raw.de.array[i]);
assert.equal(Math.round(raw.dt.array[i] * 255), n.dt[d]);
assert.equal(raw.dclear.array[i], n.dclear[d]);
assert.equal(line.length, 4);
// Compare both sides of each riser, including the near mesh's projecting lip.
let across = 0, rise = 0, windows = 0;
function check(it, out) {
  const t = s.t0(it), due = cost.t1({ ...it });
  s.clear();
  s.T = s.zero = t;
  s.live = true;
  const g = s.begin(it, t, null);
  assert.equal(g.end, due);
  assert.equal(g.segs[0].threshold?.[out ? 'from' : 'to'], d);
  const visits = new Set(), hits = new Set();
  for (let now = t; now < g.until + 12 && s.parties.size; now += .25) {
    const msg = s.step(now, x, z), p = msg.pieces;
    for (const row of s.guests ?? []) {
      if (visits.has(row[3]) || !row[5]) continue;
      assert.ok(end(row[0], row[2]));
      assert.ok(Math.abs(row[1] - levels[0]) < .03 && row[4] > row[3]);
      visits.add(row[3]);
    }
    for (let j = 0; j < msg.n * PIECE; j += PIECE) {
      const [a, b] = local(p[j + 2], p[j + 3]), [c, e] = local(p[j + 6], p[j + 7]);
      if (Math.max(Math.abs(b), Math.abs(e)) > .6 || !Number.isFinite(p[j + 4] + p[j + 8])) continue;
      for (const [i, edges] of noses.entries()) for (const at of edges) {
        if (a === c || at < Math.min(a, c) || at > Math.max(a, c)) continue;
        const y = p[j + 4] + (p[j + 8] - p[j + 4]) * (at - a) / (c - a);
        rise = Math.max(rise, Math.abs(y - levels[i]), Math.abs(y - levels[i + 1]));
      }
      for (let k = 0; k <= 50; k++) {
        const f = k / 50, r = a + (c - a) * f;
        if (r < .32 || r > 2.02) continue;
        const h = p[j + 4] + (p[j + 8] - p[j + 4]) * f;
        const level = levels[noses.filter(([start]) => r >= start).length];
        across = Math.max(across, Math.abs(b + (e - b) * f));
        rise = Math.max(rise, Math.abs(h - level));
        hits.add(level);
      }
    }
  }
  assert.equal(hits.size, levels.length, 'missed a drawn level');
  assert.equal(visits.size, g.who.length, 'missing leaf opening');
  windows += visits.size;
}

for (const day of [179, 190]) {
  s.addFolk(await read(path.join(days, 'folk', day + '.bin')));
  let departures = 0, arrivals = 0, records = 0;
  const seen = new Set();
  for (let h = 0; h < 24; h++) {
    const file = path.join(days, sheet, String(day), h + '.bin');
    if (!fs.existsSync(file)) continue;
    s.live = false;
    s.addHour(sheet, h, await read(file));
    const f = s.files.get(sheet + '/' + h), { W } = f;
    s.files.delete(f.key);
    for (let i = 0; i < W.wk.length; i++) {
      const k = W.wk[i], out = !(k >> 1 & 3) && W.wa[i] === d, back = !(k >> 3 & 3) && W.wb[i] === d;
      if (!out && !back) continue;
      records++;
      const it = { f, i, walk: true }, key = s.key(it);
      if (seen.has(key)) continue;
      seen.add(key);
      check(it, out);
      if (out) departures++; else arrivals++;
    }
  }
  assert.ok(arrivals && departures);
  console.log({ day, departures, arrivals, records });
}
assert.ok(across < .045 && rise < .10);
console.log({ across, rise, windows });
