// When the view jumps, a walking file may reach the page after the first frame.
// Compare the same files loaded in either order, with and without making room.
//   node tools/life/arrivals.mjs --dir <life folder> --days 179,190
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { Stream } from '../../src/world/life/stream.js';
import { M } from '../../src/world/life/styles.js';
import { unpack } from '../bake/pack.mjs';
import { args } from './open.mjs';

const dir = args.dir ?? 'public/world/life', days = String(args.days ?? '179,190').split(',').map(Number);
const read = (...parts) => unpack(fs.readFileSync(path.join(dir, ...parts)));
const bridge = [-5124.9, -1351.99, 90];
const controls = [
  ['K3', 12.5, 916, -727, 160],
  ['J3', 12.5, -215, -455, 130],
  ['K4', 13.5, 1102, 1500, 145],
  ['K4', 16.5, 995, 755, 135]
];

function observe(folk, sheet, net, hour, h, shift, [x, z, reach], late, adjust) {
  const time = (h - 4) * 3600, t0 = time - shift;
  const s = new Stream({ reach: reach + 30, most: 6000 });
  let changed = 0, samples = 0, close = 0, fast = 0, peak = 0;
  const enter = s.joinWalk;
  assert.equal(typeof enter, 'function');
  s.joinWalk = function (g, p, q, segment, t) {
    if (!adjust) return;
    const end = g.until, next = enter.call(this, g, p, q, segment, t);
    if (!next) return;
    assert.ok(late && p.sent < 0 && g.it.walk && !segment.approach && !q.belt);
    assert.equal(next.move, M.walk);
    assert.ok(g.until - end >= -0.001 && g.until - end <= 0.851);
    changed += g.who.length;
    peak = Math.max(peak, g.until - end);
    return next;
  };
  s.zero = t0;
  if (late) { s.jump(t0, x, z); s.step(t0, x, z); }
  s.addFolk(folk);
  s.addNet(sheet, net);
  s.addHour(sheet, Math.floor(t0 / 3600), hour);
  if (!late) s.jump(t0, x, z);
  s.step(t0, x, z);
  const poses = [], last = new Map();
  for (let i = 0; i < 24; i++) {
    const t = time + i / 4;
    s.step(t, x, z);
    const grid = new Map();
    for (const g of s.parties) for (const p of g.who) {
      if (p.party !== g || p.slot < 0) continue;
      const q = s.shown(p, t);
      if (!q || Math.hypot(q.x - x, q.z - z) > reach) continue;
      assert.ok(Number.isFinite(q.x + q.z));
      poses.push(i, p.slot, q.x, q.z, p.y);
      const prev = last.get(p.id);
      if (g.it.walk) {
        samples++;
        if (prev && prev.i === i - 1 && Math.hypot(q.x - prev.x, q.z - prev.z) > 1.25) fast++;
      }
      last.set(p.id, { ...q, i });
      const a = Math.floor(q.x), b = Math.floor(q.z);
      for (let u = a - 1; u <= a + 1; u++) for (let v = b - 1; v <= b + 1; v++) {
        const others = grid.get(u * 65536 + v);
        if (!others) continue;
        for (const o of others) {
          if ((!g.it.walk && !o.walk) || Math.abs(o.y - p.y) > 1.6) continue;
          if (Math.hypot(o.x - q.x, o.z - q.z) < 0.32) close++;
        }
      }
      const k = a * 65536 + b, rows = grid.get(k) ?? [];
      rows.push({ ...q, y: p.y, walk: g.it.walk });
      grid.set(k, rows);
    }
  }
  return { poses, samples, close, changed, fast, peak };
}

for (const day of days) {
  assert.ok(day === 179 || day === 190);
  const folk = await read('folk', day + '.bin');
  let close = 0, after = 0, samples = 0, changed = 0, late = 0, held = 0;
  async function pair(sheet, h, view, shifts, warm = false, control = false) {
    const n = await read(sheet, 'net.bin'), hour = await read(sheet, String(day), Math.floor(h - 4) + '.bin');
    for (const shift of shifts) {
      const test = adjust => observe(folk, sheet, n, hour, h, shift, view, !warm, adjust);
      const a = test(false), b = test(true);
      if (warm || control || !b.changed) assert.deepEqual(b.poses, a.poses, sheet + ' should keep the same positions');
      assert.ok(b.fast <= a.fast, sheet + ' must not add jumps');
      if (warm || control) held += b.poses.length / 5;
      else {
        samples += b.samples;
        changed += b.changed;
        close += a.close;
        after += b.close;
        late = Math.max(late, b.peak);
      }
    }
  }
  for (const h of [8.5, 10.5, 12.5, 13.5, 14.5, 16.5, 18.5, 20.5]) await pair('E2', h, bridge, [0, 0.55, 1.32]);
  await pair('E2', 13.5, bridge, [1.32], true);
  for (const [sheet, h, ...view] of controls) await pair(sheet, h, view, [1.32], false, true);
  assert.ok(samples && held);
  assert.ok(after <= close, 'more pairs under 32 cm on the bridge');
  console.log(day, 'bridge walker samples', samples, 'under 32 cm', close, 'to', after,
    'entries adjusted', changed, 'longest wait', late.toFixed(2), 's, unchanged controls', held);
}
