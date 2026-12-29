// Replay both days over the public steps and their transfer paths.
// Pass --dir <trial> for comparison to installed data and --days-dir
// <life> for alternate hours. Use --crowd to include 135-second replays.
import fs from 'node:fs';
import path from 'node:path';
import assert from 'node:assert/strict';
import { ROOT, args } from './open.mjs';
import { Stream, PIECE } from '../../src/world/life/stream.js';
import { unpack } from '../bake/pack.mjs';
import { lights } from './lights.mjs';
import { streets } from '../bake/life/lombard.mjs';
const days = args['days-dir'] ?? path.join(ROOT, 'public/world/life');
const lines = JSON.parse(fs.readFileSync(path.join(ROOT, 'data/work/lines.json')));
const read = (dir, name) => unpack(fs.readFileSync(path.join(dir, name + '.bin')));

// Include the returned ends of the top bar. Add room for the tube itself,
// the curved joints and the rounding of the coordinates.
const index = new Map();
for (const { id, p } of lines.rails) {
  if (!/^[ns]-/.test(id)) continue;
  const line = p.map(([x, y, z]) => [x, z]);
  function end([x, z], [u, v]) {
    const a = .3 / Math.hypot(x - u, z - v);
    return [x + (x - u) * a, z + (z - v) * a];
  }
  line.unshift(end(line[0], line[1]));
  line.push(end(line.at(-1), line.at(-2)));
  for (let k = 1; k < line.length; k++) {
    const [x, z] = line[k - 1], [u, v] = line[k];
    const dx = u - x, dz = v - z, inv = 1 / (dx * dx + dz * dz || 1);
    const span = { x, z, dx, dz, inv };
    for (let i = Math.floor(Math.min(x, u) - .8); i <= Math.max(x, u) + .8; i++) {
      for (let j = Math.floor(Math.min(z, v) - .8); j <= Math.max(z, v) + .8; j++) {
        const key = i * 65536 + j;
        if (!index.has(key)) index.set(key, []);
        index.get(key).push(span);
      }
    }
  }
}
function clearance(x, z) {
  let min = 1;
  for (const s of index.get(Math.floor(x) * 65536 + Math.floor(z)) ?? []) {
    const a = x - s.x, b = z - s.z;
    const t = Math.min(1, Math.max(0, (a * s.dx + b * s.dz) * s.inv));
    const d = (a - t * s.dx) ** 2 + (b - t * s.dz) ** 2;
    if (d < min) min = d;
  }
  return Math.sqrt(min) - .05;
}
function follow(stream, it, stats) {
  stream.clear();
  stream.T = stream.zero = stream.t0(it);
  const g = stream.begin({ i: it.i, f: it.f, walk: true }, stream.T, null);
  if (!g) return false;
  stats.walks++;
  for (const s of g.segs) {
    if (!s.X) continue;
    for (let i = 1; i < s.X.length; i++) {
      if (Math.max(s.X[i - 1], s.X[i]) < -1 || Math.min(s.X[i - 1], s.X[i]) > 132 ||
        Math.max(s.Z[i - 1], s.Z[i]) < -90 || Math.min(s.Z[i - 1], s.Z[i]) > -46) continue;
      for (let k = 0; k < g.who.length; k++) {
        const [ax, az] = stream.place(s, k, i - 1, []), [bx, bz] = stream.place(s, k, i, []);
        const N = Math.max(1, Math.ceil(Math.hypot(bx - ax, bz - az) / .08));
        for (let j = 0; j <= N; j++) {
          const x = ax + (bx - ax) * j / N, z = az + (bz - az) * j / N;
          const gap = clearance(x, z);
          if (gap < .8) stats.samples++;
          if (gap < stats.gap) stats.gap = gap;
        }
      }
    }
  }
  return true;
}

const setup = async (root, reach = 1100) => {
  const s = new Stream({ most: reach < 200 ? 1800 : 10000, reach });
  s.addNet('J3', await read(root, 'J3/net'));
  const sheet = s.nets.get('J3');
  s.x = sheet.x; s.z = sheet.z;
  s.setLights(await lights());
  return s;
};

// Find the closest point during every overlap. A person can pass
// another between callbacks. The endpoint distance would miss it.
function passing(spans) {
  spans.sort((a, b) => a.t - b.t);
  let gap = 1;
  const active = [];
  for (const a of spans) {
    for (let i = active.length - 1; i >= 0; i--) {
      const b = active[i];
      if (b.end < a.t) { active.splice(i, 1); continue; }
      if (b.slot === a.slot) continue;
      const dx = a.x - b.x - b.vx * (a.t - b.t), dz = a.z - b.z - b.vz * (a.t - b.t);
      const vx = a.vx - b.vx, vz = a.vz - b.vz;
      const dt = -(dx * vx + dz * vz) / (vx * vx + vz * vz || 1);
      const t = Math.max(0, Math.min(Math.min(a.end, b.end) - a.t, dt));
      gap = Math.min(gap, Math.hypot(dx + t * vx, dz + t * vz));
    }
    active.push(a);
  }
  return gap;
}

// Scheduled centre lines miss steps aside, waits and unscheduled
// strolls. Check actual motion at the busy hour with other people
// present on this sheet, including the two groups sharing a landing.
async function crowd(day, hour, actors) {
  const s = await setup(args.dir ?? days, 150);
  const about = JSON.parse(fs.readFileSync(path.join(days, 'about.json'), 'utf8'));
  s.kids = new Set((about.bodies ?? []).flatMap((name, i) => /Child/.test(name) ? [i] : []));
  s.addFolk(actors);
  s.addHour('J3', hour, await read(days, 'J3/' + day + '/' + hour));
  const start = (hour + .5) * 3600;
  s.zero = start;
  s.jump(start, 59, -67);
  let samples = 0, gap = 1;
  const spans = [];
  for (let t = start; t < start + 135; t += .25) {
    const o = s.step(t, 59, -67), a = o.pieces;
    for (let i = 0; i < o.n * PIECE; i += PIECE) {
      const x = a[i + 2], z = a[i + 3], dx = a[i + 6] - x, dz = a[i + 7] - z;
      if (x < -3 || x > 134 || z < -92 || z > -44 || a[i + 11]) continue;
      const n = Math.max(1, Math.ceil(Math.hypot(dx, dz) / .08)), old = samples;
      for (let j = 0; j <= n; j++) {
        const d = clearance(x + dx * j / n, z + dz * j / n);
        if (d < .8) samples++;
        gap = Math.min(gap, d);
      }
      const t = a[i + 5], end = a[i + 9], dt = end - t;
      if (samples > old && dt > 0) spans.push({ slot: a[i], x, z, t, end, vx: dx / dt, vz: dz / dt });
    }
  }
  const between = passing(spans);
  console.log(day, 'local hour', hour + 4.5, round({ samples, gap, between }));
  assert.ok(samples && gap >= .24 && between >= .37);
}

const base = await setup(days), next = await setup(args.dir ?? days);
const n = next.nets.get('J3').net, old = base.nets.get('J3').net;
const selected = streets(n, lines);
assert.deepEqual([...n.stairLanes.keys()], [...selected.keys()]);
for (let h = 0; h < 2 * n.m; h++) assert.deepEqual(n.onward(h), old.onward(h));
const stats = () => ({ walks: 0, samples: 0, gap: 1 });
const round = data => JSON.stringify(data, (_, v) => typeof v === 'number' ? Math.round(v * 1000) / 1000 : v);
for (const day of [179, 190]) {
  const actors = await read(days, 'folk/' + day);
  if (args.crowd) for (const hour of [8, 10, 14]) await crowd(day, hour, actors);
  base.addFolk(actors); next.addFolk(actors);
  const after = stats();
  let readCount = 0, affected = 0;
  for (let h = 0; h < 24; h++) {
    base.files.clear(); base.live = false;
    base.addHour('J3', h, await read(days, 'J3/' + day + '/' + h));
    const f = base.files.get('J3/' + h), { W } = f;
    next.files = base.files;
    for (let i = 0; i < W.wk.length; i++) {
      if (Math.floor(W.wt[i] / 3600) !== h) continue;
      readCount++;
      const it = { i, f, walk: true }, way = base.way(it);
      if (!way?.some(([e]) => selected.has(e))) continue;
      affected++;
      const q = { i, f, walk: true };
      assert.deepEqual(next.way(q), way, 'changed recorded turn');
      assert.equal(next.t1(q), base.t1(it), 'changed recorded trip time');
      if (base.ids(it).every(k => !f.P.tall[k])) continue;
      assert.ok(follow(next, q, after));
    }
  }
  console.log(day, readCount, 'read,', affected, 'using the stairs or a crossing', round(after));
  assert.ok(affected && after.walks && after.samples && after.gap >= .24);
}
