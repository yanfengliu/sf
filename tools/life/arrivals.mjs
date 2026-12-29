// When the view jumps, a walking file may reach the page after the first frame.
// Compare the same files loaded in either order, with and without making room.
//   node tools/life/arrivals.mjs --dir <life folder> --days 179,190
//   --sample checks one short bridge scene per day, including a warm entry.
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { Stream, LEAD } from '../../src/world/life/stream.js';
import { at, road, fit, LG, inFile, column, meeting, keepRight } from '../../src/world/life/gate.js';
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

// Folded pairs still reach every knot at the same time. Check that they
// keep their midpoint along the deck and return to the ordinary route.
const [x0, z0] = at(0, 0), [x1, z1] = at(1, 0), ux = x1 - x0, uz = z1 - z0;
function formation(stream, s, before) {
  assert.deepEqual(s.W, before);
  const { from, lane } = s.column, original = { ...s, column: null };
  assert.ok(from >= 1 && from + 5 < s.n && lane <= 13 && lane >= 10.53);
  let shifted = 0;
  for (let i = from - 1; i <= from + 5; i++) {
    let ahead = 0;
    for (let k = 0; k < s.who; k++) {
      const a = stream.place(original, k, i, [0, 0]), b = stream.place(s, k, i, [0, 0]);
      if (i < from || i >= from + 5) assert.deepEqual(b, a);
      if (a[0] === b[0] && a[1] === b[1]) continue;
      const u = (b[0] - x0) * ux + (b[1] - z0) * uz, v = -(b[0] - x0) * uz + (b[1] - z0) * ux;
      assert.ok(v >= 10.53 && v <= 13 && Math.abs(s.Y[i] - road(u) - .25) < .08);
      if (i < from + 4) assert.ok(Math.abs(v - lane) < .00001);
      ahead += (b[0] - a[0]) * ux + (b[1] - a[1]) * uz;
      shifted++;
    }
    assert.ok(Math.abs(ahead) < .00001);
  }
  assert.ok(shifted >= s.who);
}

// Two people in a straight stretch, with a third walking beside them.
// A passer coming from either direction can occupy the outside line.
function guards() {
  const y = road(60) + .25, w = [-6, 0, 6, 12, 18, 24, 30, 36];
  const [x, z] = at(60, 11.2), [endX, endZ] = at(64.8, 11.2);
  const q = { x, z, x1: endX, z1: endZ, y, y1: y, until: 4, move: M.walk };
  const s = { i: [1, 1], n: w.length, who: 2, rank: [0, 1], H: w.map(() => .95),
    W: [w.slice(), w.slice()], Y: w.map(() => y), C: w.map(() => 2), wait: [] };
  const walk = (a, b, side, dt = 3.4) => [...at(a, side), 0, ...at(b, side), dt, {}, { y }];
  const lead = walk(60, 64.8, 11.2, 4), empty = () => [];
  for (const d of [0, -1, NaN, Infinity]) {
    const bad = walk(60, 64.8, 11.2, d);
    assert.equal(inFile(s, { ...q, until: d }, 0, [lead], empty), false);
    assert.equal(inFile(s, q, 0, [bad], empty), false);
    assert.equal(inFile(s, q, 0, [lead], () => [bad]), false);
  }
  for (const other of [walk(65, 60, 11.84), walk(56, 65, 11.84), walk(62, 62, 11.84)]) {
    assert.equal(inFile(s, q, 0, [lead], () => [other]), false);
  }
  // The first piece ends before a faster walker catches up. Only
  // the same walker's next piece at the very same knot counts.
  const sooner = walk(59.1, 59.94, 11.2, .6);
  const continuation = [...at(59.94, 11.2), .6, ...at(63.86, 11.2), 3.4, sooner[6], sooner[7]];
  const test = next => inFile({ ...s }, q, 0, [sooner], () => [sooner, next]);
  assert.equal(test(continuation), true);
  for (const [i, value] of [[7, { y }], [6, {}], [2, .7], [0, x], [5, Infinity], [5, .5]]) {
    const changed = continuation.slice();
    changed[i] = value;
    assert.equal(test(changed), false);
  }
  assert.ok(!s.column);
  const stream = new Stream(), g = { it: { walk: true }, sheet: { name: 'E2' }, t0: -2, segs: [s] };
  const a = { k: 0, q: 0, slot: 3, sent: -1, party: g }, b = { ...a, k: 1, slot: -1 };
  g.who = [a, b];
  stream.around = () => assert.fail('must leave the existing party alone');
  for (const other of [{ slot: 2 }, { sent: 1 }, { trail: [[x, z, 1, x, z, 2]] }]) {
    g.who[1] = { ...b, ...other };
    assert.equal(stream.joinWalk(g, a, q, s, 0), undefined);
    assert.ok(!s.column);
  }
  g.who[1] = b;
  assert.equal(inFile(s, q, 0, [lead], empty), true);
  assert.equal(stream.joinWalk(g, a, q, s, 0), undefined);
  s.i[0] = 6;
  column(s, 0, 6, at(90, 11.2));
  assert.ok(s.column);
  s.i[1] = 6;
  column(s, 1, 6, at(90, 11.2));
  assert.ok(!s.column);
  s.i = [1, 1];
  assert.equal(inFile(s, q, 0, [lead], empty), true);
  const point = [x, z];
  s.i = [1, 1];
  column(s, 0, 1, point);
  assert.deepEqual(point, [x, z]);
  assert.ok(!s.column);
}
guards();

// Two oncoming groups on opposite sides of a bin boundary. They
// may step to their right together only on the first unseen tick.
function approaching() {
  function pair(u, dir) {
    const w = [-5, 0, 5, 10, 15, 20, 25, 30], points = w.map(t => at(u + t * dir, 11.4));
    const s = { i: [1, 1], n: w.length, who: 2, rank: [0, 1], H: w.map(() => .95),
      W: [w.slice(), w.slice()], Y: w.map(t => road(u + t * dir) + .25), wait: [], C: w.map(() => 2),
      X: points.map(a => a[0]), Z: points.map(a => a[1]), L: w.map(() => .25),
      NX: w.map(() => -uz * dir), NZ: w.map(() => ux * dir) };
    const g = { it: { walk: true }, sheet: { name: 'E2' }, t0: -5, segs: [s] };
    g.who = [0, 1].map(k => ({ k, party: g, sent: -1, slot: -1, q: 0 }));
    return g;
  }
  // Guard the first ordinary point after the blend as well.
  for (const change of [
    s => { s.n = 2; },
    s => { s.X[6] = s.X[5]; s.Z[6] = s.Z[5]; },
    s => { s.X[3] = s.X[1]; s.Z[3] = s.Z[1]; },
    s => { s.W[0][2] = s.W[0][1]; },
    s => { s.W[1][4] = s.W[1][3] - 1; }
  ]) {
    const path = pair(62, 1).segs[0];
    change(path);
    assert.equal(keepRight(path, 0, []), false);
    assert.ok(path.L.every(v => v === .25));
  }
  const a = pair(62, 1), b = pair(66, -1), bins = new Map(), s = a.segs[0];
  const bad = pair(65, -1), shown = pair(65, -1);
  bad.segs[0].W[0][2] = Infinity;
  shown.who[1].slot = 1;
  for (const c of [a, pair(60, 1), pair(59, -1), pair(75, -1), bad, shown]) meeting(bins, c, 0, LEAD);
  assert.equal(a.passAt, undefined);
  meeting(bins, b, 0, LEAD);
  assert.equal(a.passAt, 0);
  assert.equal(b.passAt, 0);
  assert.equal(keepRight(s, 0, [[...at(62, 12.15), 0, ...at(62, 12.15), 10]]), false);
  s.wait[3] = true;
  assert.equal(keepRight(s, 0, []), false);
  s.wait[3] = false;
  const q = { x: s.X[1], z: s.Z[1], y: s.Y[1], x1: s.X[2], z1: s.Z[2], y1: s.Y[2], until: 5 };
  const stream = new Stream(), start = s.L.slice(), times = s.W.map(w => w.slice());
  stream.around = () => [];
  stream.mine = () => q;
  const enter = t => stream.joinWalk(a, a.who[0], q, s, t);
  a.who[0].slot = 0;
  a.who[1].slot = 1;
  assert.equal(enter(0), undefined);
  a.who[1].slot = -1;
  stream.priorTick = .02;
  assert.equal(enter(.04), undefined);
  stream.priorTick = 0;
  assert.equal(enter(.251), undefined);
  assert.deepEqual(s.L, start);
  assert.equal(enter(.1), q);
  assert.equal(enter(0), undefined);
  assert.deepEqual(s.W, times);
  assert.deepEqual(s.L, [.25, .5, .5, .5, .5, .375, .25, .25]);
  assert.equal(keepRight(b.segs[0], 0, []), true);
  for (const g of [a, b]) for (let i = 1; i <= 5; i++) for (let k = 0; k < 2; k++) {
    const [x, z] = stream.place(g.segs[0], k, i, [0, 0]), v = -(x - x0) * uz + (z - z0) * ux;
    assert.ok(v >= 10.53 && v <= 13);
    if (i < 5) assert.ok(g === a ? v >= 11.56 : v <= 11.24);
  }
}
approaching();

// Two pairs can pass beside either tower. A third companion
// follows. Keep the old line if there is no one coming the other way.
function towerTurns() {
  const s = new Stream({ reach: 120 });
  function group(centre, side, dir, count) {
    const route = [[10.4, 11.9], [9.2, 13.6], [9, 17.4], [8.2, 19.1]];
    const line = route.map(([d, t]) => at(centre + side * d, t));
    if (dir < 0) line.reverse();
    const w = s.lanes({ X: line.map(p => p[0]), Z: line.map(p => p[1]), T: [0, 2, 5, 7],
      Y: line.map(() => 74.75), H: line.map(() => .95), wait: [] }, Array(count).fill(0), 41);
    s.pace(w, count);
    w.i[0] = 1;
    const g = { segs: [w], t0: 0 };
    g.who = Array.from({ length: count }, () => ({ slot: -1, sent: -1, party: g }));
    return g;
  }
  for (const centre of [0, LG]) for (const side of [-1, 1]) for (const dir of [-1, 1]) {
    for (const count of [1, 2, 3, 4]) {
      const g = group(centre, side, dir, count), w = g.segs[0], bins = new Map();
      const before = w.L.slice(), times = w.W.map(q => q.slice());
      const enter = p => meeting(bins, p, 3.5, LEAD);
      enter(g);
      enter(group(centre, -side, -dir, 2));
      enter(group(LG - centre, side, -dir, 2));
      enter(group(centre, side, dir, 2));
      assert.equal(g.passAt, undefined);
      enter(group(centre, side, -dir, 2));
      if (count === 1) { assert.equal(g.passAt, undefined); continue; }
      assert.equal(g.passAt, 3.5);
      assert.ok(keepRight(w, 3.5, []));
      assert.deepEqual(w.W, times);
      for (const j of [0, 3]) assert.equal(w.L[j], before[j]);
      for (const j of [1, 2]) for (let k = 0; k < count; k++) {
        const [x, z] = s.place(w, k, j, [0, 0]);
        assert.ok((x - w.X[j]) * w.NX[j] + (z - w.Z[j]) * w.NZ[j] > .18);
        assert.equal(fit(x, z, w.Y[j]), undefined);
      }
      w.L.set(before);
      const stop = w.W.map(r => r.slice());
      stop[1][2] = stop[1][1];
      for (const change of [{ wait: [0, 1] }, { hold: [0, 0, 2] }, { W: stop },
        { X: w.X.with(2, w.X[1]), Z: w.Z.with(2, w.Z[1]) }]) {
        assert.equal(keepRight({ ...w, ...change }, 3.5, []), false);
        assert.deepEqual(w.L, before);
      }
    }
  }
}
towerTurns();

function observe(folk, sheet, net, hour, h, shift, [x, z, reach], late, adjust) {
  const time = (h - 4) * 3600, t0 = time - shift;
  const s = new Stream({ reach: reach + 30, most: 6000 });
  let columns = 0, changed = 0, samples = 0, close = 0, fast = 0, peak = 0;
  const enter = s.joinWalk;
  assert.equal(typeof enter, 'function');
  s.joinWalk = function (g, p, q, segment, t) {
    if (!adjust) return;
    const before = sheet === 'E2' && !p.k && segment.W?.map(w => w.slice());
    const end = g.until, next = enter.call(this, g, p, q, segment, t);
    if (!next) return;
    assert.ok(late && p.sent < 0 && g.it.walk && !segment.approach && !q.belt);
    assert.equal(next.move, M.walk);
    assert.ok(g.until - end >= -0.001 && g.until - end <= 0.851);
    if (segment.column) {
      assert.equal(sheet, 'E2');
      assert.equal(g.until, end);
      formation(this, segment, before);
      columns++;
    }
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
  return { poses, columns, samples, close, changed, fast, peak };
}

for (const day of days) {
  assert.ok(day === 179 || day === 190);
  const folk = await read('folk', day + '.bin');
  let columns = 0, close = 0, after = 0, samples = 0, changed = 0, late = 0, held = 0;
  async function pair(sheet, h, view, shifts, warm = false, control = false) {
    const n = await read(sheet, 'net.bin'), hour = await read(sheet, String(day), Math.floor(h - 4) + '.bin');
    for (const shift of shifts) {
      const test = adjust => observe(folk, sheet, n, hour, h, shift, view, !warm, adjust);
      const a = test(false), b = test(true);
      if (warm || control || !b.changed) assert.deepEqual(b.poses, a.poses, sheet + ' should keep the same positions');
      assert.ok(b.fast <= a.fast, sheet + ' must not add jumps');
      if (warm || control) held += b.poses.length / 5;
      else {
        columns += b.columns;
        samples += b.samples;
        changed += b.changed;
        close += a.close;
        after += b.close;
        late = Math.max(late, b.peak);
      }
    }
  }
  const busiest = day === 179 ? 13.5 : 14.5;
  for (const h of args.sample ? [busiest] : [8.5, 10.5, 12.5, 13.5, 14.5, 16.5, 18.5, 20.5]) await pair('E2', h, bridge, [0, 0.55, 1.32]);
  await pair('E2', args.sample ? busiest : 13.5, bridge, [1.32], true);
  if (!args.sample) for (const [sheet, h, ...view] of controls) await pair(sheet, h, view, [1.32], false, true);
  assert.ok(samples && held && columns);
  assert.ok(after <= close, 'more pairs under 32 cm on the bridge');
  console.log(day, 'bridge walker samples', samples, 'under 32 cm', close, 'to', after,
    'single-file groups', columns, 'entries adjusted', changed, 'longest wait', late.toFixed(2), 's, unchanged controls', held);
}
