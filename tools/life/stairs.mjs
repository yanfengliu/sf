// Test the landmark the page receives in either load order, then the pieces
// of motion it hands a rider as they board, stand still, and walk off.
//   node tools/life/stairs.mjs --dir <folder with the packed footways>
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { args, ROOT } from './open.mjs';
import { unpack } from '../bake/pack.mjs';
import { FLIGHTS } from '../bake/life/stairs.mjs';
import { VIEWS } from '../../src/app/views.js';
import { sheetAt } from '../../src/world/sheets.js';
import { END, Net } from '../../src/world/life/net.js';
import { Stream } from '../../src/world/life/stream.js';
import { M, PIECE, TREAD } from '../../src/world/life/styles.js';
import { Works } from '../../src/world/assets/landmarks/stream.js';
import { Recorder } from '../../src/world/assets/landmarks/recorder.js';
import { SPECIAL } from '../../src/world/assets/landmarks/island.mat.js';
import stations from '../../regions/soma/entrances/entries.js';
import { ALL, round, WALL } from '../../regions/soma/entrances/plan.js';
import { WIDE, closed } from '../../regions/soma/entrances/plazas.plan.js';
import { flight, PITCH, PERIOD, treadY } from '../../regions/soma/entrances/rise.js';

const dir = args.dir ?? path.join(ROOT, 'public/world/life'), nets = new Map();
const entrances = [...ALL.filter(e => e.moving), ...WIDE], total = entrances.length;
const seen = new Set(), same = (a, b, error = 0.003) => assert(Math.abs(a - b) < error, `${a} / ${b}`);

// The station programs wait until after the first view of Hyde Street.
const first = Object.create(Works.prototype); first.ask = () => {};
first.list = stations.map(q => ({ ...q, c: [q.at[0], q.ground + q.top / 2, q.at[1]], R: Math.hypot(q.r, q.top / 2) }));
for (const ratio of [0.5, 1, 4 / 3, 16 / 9, 2.3, 3.56, 6, 10]) {
  first.begin({ ...VIEWS.hyde, wide: Math.tan(VIEWS.hyde.fov * Math.PI / 360) * ratio });
  assert.equal(first.first.length, 0);
}

// The first landmark version can be either one. Send it through the same
// recorder, upload and exchange as a page. No graphics card is needed here.
let draws = 0, positions = 0;
for (const station of stations) {
  const build = (await station.open()).default;
  const record = near => {
    const ctx = new Recorder(near); build(ctx, near);
    assert(!ctx.page);
    return ctx.single().specials ?? [];
  };
  const versions = [record(false), record(true)];
  assert.deepEqual(versions[0], versions[1]);
  if (!versions[0].length) continue;
  assert.equal(versions[0].length, 1); draws++;
  const [{ data }] = versions[0];
  for (const nearFirst of [false, true]) {
    const put = [], ctx = {
      e: { sets: [] },
      special(kind, ...args) { return SPECIAL[kind](ctx, ...args); },
      put(name, g, { mat }) { const mesh = { g, mat }; put.push(mesh); return mesh; }
    };
    const w = {}, works = { list: [w], ctx, e: ctx.e, stand() {}, show() {}, size() {}, send: Works.prototype.send, pages: { near: { drop() {} } } };
    const show = only => { works.only = only; Works.prototype.update.call(works, { projectionMatrix: { elements: [0, 0, 0, 0, 0, 1] }, position: {} }, 900); };
    for (const near of [nearFirst, !nearFirst, true]) {
      w[near ? 'near' : 'far'] = { state: 'coming', todo: [], specials: versions[+near] };
      show(near ? 'near' : 'far');
      assert.equal(put.length, 1);
      assert(put[0].visible);
      if (near && !w.far) { show('far'); assert(!put[0].visible); }
    }
    assert.equal(ctx.e.sets.length, 1);
    const [{ g, mat }] = put, [motor] = ctx.e.sets, previous = globalThis.sf;
    try {
      globalThis.sf = { clock: 18.95, dress: { people: { residents: { base: { T: 347.36, clock: 17.4 } } } } };
      for (const dt of [0, 0.15, 0, -0.02, 18.5]) {
        globalThis.sf.clock += dt; motor.flush();
        const t = (347.36 + globalThis.sf.clock - 17.4) / PERIOD, { x, y } = mat.main.uniforms.uSteps.value;
        same(x, t - Math.floor(t), 1e-9);
        same(x - y, dt < 0.25 ? dt / PERIOD : 0, 1e-9);
      }
      let offset = 0;
      for (const f of data) {
        const e = entrances.find(e => e.x === f.x && e.z === f.z);
        assert(e); seen.add(e); assert.deepEqual(f, flight(e));
        const a = f.turn * Math.PI / 180, c = Math.cos(a), s = Math.sin(a);
        for (let i = 0; i <= f.count; i++) {
          const u = f.top + i * PITCH;
          same(g.attributes.iStep.getX(offset + i), u);
          for (const v of [f.left, f.right]) {
            const p = g.boundingSphere.center.clone().set(f.x + c * u - s * v, treadY(f, u), f.z + s * u + c * v);
            assert(g.boundingSphere.containsPoint(p)); positions++;
          }
        }
        offset += f.count + 2;
      }
      assert.equal(g.instanceCount, offset);
    } finally {
      if (previous === undefined) delete globalThis.sf; else globalThis.sf = previous;
      g.dispose(); mat.main.dispose(); mat.shadow.dispose();
    }
  }
}
assert.equal(seen.size, total);
console.log(stations.length, 'stations,', total, 'moving stairs in', draws, 'draws, both load orders,', positions, 'positions inside the bounds');

// Start with a real door and its walking route. Send one person at a time,
// then a pair, a runner and a person with very little time to spare.
let minLid = Infinity, minRail = Infinity, maxDrift = 0, riders = 0, samples = 0;
for (const e of entrances) {
  const f = flight(e), a = f.turn * Math.PI / 180, c = Math.cos(a), s = Math.sin(a);
  const local = (x, z) => [(x - f.x) * c + (z - f.z) * s, (z - f.z) * c - (x - f.x) * s];
  const lid = e.lanes ? Math.min(...closed(e, WALL + 0.02).map(p => p[0])) : e.end - (round(e) ? e.half : WALL + 0.02);
  const headroom = e.y - (e.lanes ? 0.98 : 0.92) - treadY(f, lid);
  assert(headroom > 2.15); minLid = Math.min(minLid, headroom);
  const exit = FLIGHTS.find(q => q.ref === e.name && Math.abs(local(...q.end)[0] - e.end - 0.8) < 0.01 && Math.abs(local(...q.end)[1]) < 4);
  // At Montgomery A3 the landing is on a different sheet from the street.
  assert(exit); const name = sheetAt(...exit.end);
  if (!nets.has(name)) nets.set(name, new Net(await unpack(fs.readFileSync(path.join(dir, name, 'net.bin')))));
  const n = nets.get(name), [x, z] = n.mid, doors = [...n.movers.keys()].filter(i => Math.hypot(n.dxz[i * 2] + x - exit.end[0], n.dxz[i * 2 + 1] + z - exit.end[1]) < 0.1);
  assert.equal(doors.length, 1, e.station + ' ' + e.name);
  const [d] = doors, edge = n.de[d], u0 = n.dt[d] / 255, t = 25715.234, sheet = { name, net: n, x, z }, stream = new Stream();
  const group = (id, run = 0, duration = 180, count = 1) => {
    const W = { wk: [END.door * 2 + END.border * 8 + run], wa: [d], wb: [edge], wt: [t] };
    const it = { walk: true, f: { name, W }, i: 0, way: [[edge, u0, u0 > 0.5 ? 0 : 1]] };
    const who = Array.from({ length: count }, (_, k) => ({ id: id + k, slot: -1, q: 0, k, x: NaN, z: NaN, sent: -1 }));
    const g = { who, it, sheet, segs: [], end: t + duration, t0: t };
    for (const p of who) p.party = g;
    assert(stream.walk(g, t, null)); return g;
  };
  assert(!group(100, 1).segs[0].belt);
  assert(!group(101, 0, 10).segs[0].belt);
  assert(!group(102, 0, 180, 2).segs[0].belt);
  const chosen = Array.from({ length: 10 }, (_, i) => group(i + 1)).filter(g => g.segs[0].belt);
  assert(chosen.length >= 1 && chosen.length <= 2);
  if (chosen.length === 2) assert(chosen[1].segs[0].T[1] - chosen[0].segs[0].T[1] >= 2 * PERIOD);
  for (const g of chosen) {
    riders++;
    const seg = g.segs[0], [p] = g.who;
    assert.equal(seg.T[1] % PERIOD, 0); same(seg.T[4] - seg.T[1], f.count * PERIOD);
    for (let i = 0; i < 6; i++) for (let j = 0; j < 20; j++) {
      const time = seg.T[i] + (seg.T[i + 1] - seg.T[i]) * j / 20;
      const q = stream.mine(g, p, time), [u, v] = local(q.x, q.z), on = i >= 1 && i < 4;
      assert.equal(q.move, on ? M.idle : M.walk);
      const gap = Math.min(v - f.left, f.right - v); assert(gap > 0.31); minRail = Math.min(minRail, gap);
      if (!on) continue;
      const expected = f.foot - (time - seg.T[1]) * PITCH / PERIOD;
      const drift = Math.max(Math.abs(expected - u), Math.abs(treadY(f, expected) - q.y));
      assert(drift < 0.003); maxDrift = Math.max(maxDrift, drift); samples++;
    }
    // The final pieces sent to the renderer must keep moving even while the
    // standing pose is held. Check continuity of position, elevation and time.
    p.q = 0; seg.i = [];
    const out = stream.out = { n: 0, pieces: new Float32Array(512), come: [], go: [] };
    stream.x = e.x; stream.z = e.z; stream.zero = t;
    stream.emit(g, seg.T[0], seg.T[5]);
    const pieces = Array.from({ length: out.n }, (_, i) => out.pieces.subarray(PIECE * i, PIECE * (i + 1)));
    assert(pieces.length >= 5);
    assert(pieces.every(p => p[11] === TREAD));
    assert.equal(pieces[0][1], M.walk); assert.equal(pieces.at(-1)[1], M.walk);
    for (const part of pieces.slice(1, -1)) {
      assert.equal(part[1], M.idle);
      same(Math.hypot(part[6] - part[2], part[7] - part[3]), (part[9] - part[5]) * PITCH / PERIOD);
    }
    for (let i = 1; i < pieces.length; i++) for (const j of [2, 3, 4, 5]) same(pieces[i - 1][j + 4], pieces[i][j]);
  }
}
console.log(riders, 'riders,', samples, 'samples, largest drift', maxDrift.toFixed(4), 'm, rail clearance', minRail.toFixed(2), 'm, headroom', minLid.toFixed(2), 'm');
