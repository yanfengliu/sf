// node tools/life/stroll.mjs
// Two standing places on opposite sides of a visitor in a plaza.
import assert from 'node:assert/strict';
import { Stream, PIECE } from '../../src/world/life/stream.js';
import { END, Net } from '../../src/world/life/net.js';
import { M } from '../../src/world/life/styles.js';
import { WAY } from '../../src/life/way.js';
import { act } from '../../src/life/acts.js';

const gx = -19, gz = 81;
function scene(at = 2.4) {
  const s = new Stream(), cxz = [];
  for (let x = 0; x < 4; x++) for (const z of [-.6, .6]) cxz.push(.6 + 1.2 * x, z);
  const net = { name: 'plaza', tarea: 1, cxz, afirst: [0, 8], blocked: Net.prototype.blocked };
  const point = x => ({ x, z: 0, at: [{ x: gx + x, z: gz, move: M.look, dir: 0 }] });
  const old = point(.3), next = point(4.5);
  const p = { id: 7, k: 0, slot: 0, x: gx + old.x, z: gz, sent: 10, q: 1 };
  const it = { walk: false, i: 0, f: { S: { sw: [0], sk: [END.area], sp: [0] }, sf: [0, 0] } };
  const g = p.party = { who: [p], sheet: { name: 'K4', x: gx, z: gz, net }, at: old, base: old,
    segs: [{ stand: true, t1: 10, at: old.at }], it, t0: 0, end: 120, hop: 0, style: ['mind', 30, 0, 0, 1] };
  s.spot = () => next;
  s.shop = () => null;
  s.span = () => 30;
  assert(s.hopOn(g, 10));
  const seg = g.segs[p.q];
  assert.equal(seg.n, 2);
  s.take(gx + at, gz, 5, 20);
  const q = s.mine(g, p, 10);
  const near = s.around(q.x, q.z, q.x1, q.z1, 10, q.until, g, p);
  const via = () => s.pass(g, p, q, seg, 10, near);
  return { s, g, p, seg, net, q, via, near };
}
{
  const { s, g, p, seg, net, q, via, near } = scene();
  const before = { ...q }, [x, z, t] = via();
  assert.deepEqual(q, before);
  assert(t > 10 && t < q.until && Math.abs(z - gz) > .55);
  assert(Math.abs(x - gx - 2.4) < .001);
  net.barriers = [2.4, .6, 1, 0, .15, .1];
  assert(via()[1] < gz);
  net.barriers.push(2.4, -.6, 1, 0, .15, .1);
  assert.equal(via(), undefined);
  net.barriers = null;
  net.unsuitable = (a, b) => a > .5 && a < 1.6 && Math.abs(b) > .03;
  assert.equal(via(), undefined);
  net.unsuitable = null;
  net.lakes = [{}];
  net.wet = (a, b, c, d) => Math.abs(b) + Math.abs(d) > .2;
  assert.equal(via(), undefined);
  net.lakes = null;
  assert.equal(s.pass(g, p, q, seg, 10, []), undefined);
  assert.equal(s.pass(g, p, q, { ...seg, rail: [1] }, 10, near), undefined);
  const moving = [gx + 2.4, gz - 2, 10, gx + 2.4, gz + 2, 14.2, {}, {}];
  assert.equal(s.pass(g, p, q, seg, 10, [moving]), undefined);
  s.cellsOf(net, 0).clear();
  assert.equal(via(), undefined);
}

// A person at the end of a group can stand right on the through
// path even though the party's centre and the other people are clear.
{
  const s = new Stream(), net = Object.assign(Object.create(Net.prototype), scene().net, {
    m: 1, kind: [WAY.PATH], len: [4.8], first: [0, 2], xz: [0, 0, 4.8, 0], half: [55, 55]
  });
  const sheet = { name: 'K4', x: gx, z: gz, net };
  function place(z = .1, d = 1) {
    const visitor = { x: gx + 1.8, z: gz + z }, friend = { x: gx + 1.8 + d, z: gz + .9 };
    s.clearLane(sheet, 0, [visitor, friend], 10, 20);
    assert.deepEqual(friend, { x: gx + 1.8 + d, z: gz + .9 });
    assert.equal(visitor.x, gx + 1.8);
    return +(visitor.z - gz).toFixed(4);
  }
  assert.equal(place(), .72);
  assert.equal(place(-.1), -.72);
  assert.equal(place(0), .62);
  assert.equal(place(.46), .46);
  net.half.fill(12);
  assert.equal(place(.25), .25, 'already outside the walking lane');
  net.half.fill(55);
  const guest = { x: gx + 1.8, z: gz + .6 };
  s.clearLane({ ...sheet, z: gz + .5 }, 0, [guest], 10, 20);
  assert.equal(guest.z, gz + .6, 'leave the ground cell unchanged');
  assert.equal(place(.1, 0), .1); // do not lean into a companion
  s.take(gx + 1.8, gz + .9, 19, 21);
  assert.equal(place(), .1);
  s.busyAt.clear();
  net.unsuitable = (x, z) => z > .4;
  assert.equal(place(), .1);
  net.unsuitable = null;
  net.lakes = [{}];
  net.wet = () => true;
  assert.equal(place(), .1);
  net.lakes = null;
  net.barriers = [1.8, .4, 1, 0, .25, .02];
  assert.equal(place(), .1);
  net.barriers = null;
  net.kind[0] = WAY.SIGNAL;
  assert.equal(place(), .1);
  net.kind[0] = WAY.WALK;
  assert.equal(place(), .72);
  net.de = new Uint16Array([0]);
  assert.equal(place(), .1, 'leave clearance by entrances');
  net.de = null;
  Object.assign(net, { aview: [0], aat: [2.4, .4], cside: Array(8).fill(150) });
  const S = { sx: [act.stop], sk: [END.area], sp: [0], st: [25], sw: [0], sq: [1, 2, 3] };
  const it = { i: 0, f: { S, sf: [0, 3], P: { id: [1, 2, 3, 4] } } };
  net.raised = new Set([0]);
  const raised = s.spot(sheet, it, 0, null, 10, 20, 4);
  net.raised = null;
  const next = s.spot(sheet, it, 0, null, 10, 20, 4);
  assert.equal(next.x, raised.x);
  assert.equal(next.z, raised.z);
  assert.deepEqual(next.at.slice(1), raised.at.slice(1));
  assert(raised.at[0].z - gz < .1 && Math.abs(next.at[0].z - raised.at[0].z - .62) < 1e-6);
  s.T = 11;
  assert.deepEqual(s.spot(sheet, it, 0, null, 10, 20, 4), raised, 'do not move a row already standing here');
  s.play = { over: () => true };
  assert.equal(place(), .1);
  s.play = null;
  Object.assign(net, { m: 2, kind: [WAY.WALK, WAY.PATH], len: [4.8, 4.8], first: [0, 2, 4],
    grid: null, xz: [0, 0, 4.8, 0, 0, .9, 4.8, .9], half: [55, 55, 55, 55] });
  assert.equal(place(), .1, 'avoid stepping into another through path');
}

// An oncoming walker between two people waiting at the curb. A full
// step to either side puts the walker straight into the waiting line.
{
  const { s, g, p, seg, net, q } = scene();
  const lane = { ...seg, plaza: undefined, H: [.9, .9] };
  s.goes(q.x1, gz - .035, 10, q.x, gz - .035, q.until, {}, {});
  const waiting = gap => {
    s.busyAt.clear();
    for (const side of [-1, 1]) s.take(gx + 2.4, gz + side * gap, 5, 20);
  };
  const via = () => s.pass(g, p, q, lane, 10, s.around(q.x, q.z, q.x1, q.z1, 10, q.until, g, p));
  waiting(.63);
  const before = { ...q }, detour = via();
  assert(detour, 'take a short step between the oncoming walker and the curb');
  assert.deepEqual(q, before);
  const [x, z, when] = detour;
  assert(Math.abs(x - gx - 2.4) < 1e-6 && Math.abs(when - (10 + q.until) / 2) < 1e-6);
  for (const hz of [60, 120, 240]) {
    const frames = Math.round((q.until - 10) * hz);
    for (let i = 0; i <= frames; i++) {
      const u = i / frames;
      const a = q.x + (q.x1 - q.x) * u, b = (z - gz) * 2 * Math.min(u, 1 - u);
      const other = q.x1 + (q.x - q.x1) * u;
      assert(Math.hypot(a - other, b + .035) > .30);
      for (const side of [-1, 1]) assert(Math.hypot(a - gx - 2.4, b - side * .63) > .30);
    }
  }
  net.barriers = [2.4, 0, 1, 0, .2, .8];
  assert.equal(via(), undefined);
  net.barriers = null;
  waiting(.55);
  assert.equal(via(), undefined, 'no room for two moving walkers');
  s.moving.clear();
  s.take(gx + 2.4, gz - .035, 5, 20);
  assert(via(), 'one walker can still pass between stationary visitors');
}

// The visitor stands closer to the start this time. Aiming for an
// empty midpoint still leads through the visitor on the first stride.
// Sample the emitted pieces at all three rates, using the packed world coordinates.
function follow(hz) {
  const { s, g, p, seg } = scene(1.3);
  s.x = gx;
  s.z = gz;
  s.zero = 10;
  s.out = { pieces: new Float32Array(16 * PIECE), n: 0, come: [], go: [] };
  s.emit(g, 10, 14.19);
  assert.equal(p.sent, seg.W[0][1]);
  assert(Math.abs(p.sent - 14.2) < 1e-6);
  const points = [];
  let min = Infinity, max = 0;
  const { pieces, n } = s.out;
  assert(n >= 2 && Math.abs(pieces[(n - 1) * PIECE + 9] - 4.2) < 1e-5);
  for (let i = 0, j = 0, prev; i <= 4.2 * hz; i++) {
    const t = i / hz;
    while (j + PIECE < n * PIECE && t > pieces[j + 9]) j += PIECE;
    const u = Math.min(1, (t - pieces[j + 5]) / (pieces[j + 9] - pieces[j + 5]));
    const q = {
      x: pieces[j + 2] + u * (pieces[j + 6] - pieces[j + 2]),
      z: pieces[j + 3] + u * (pieces[j + 7] - pieces[j + 3]),
    };
    min = Math.min(min, Math.hypot(q.x - gx - 1.3, q.z - gz));
    if (prev) max = Math.max(max, Math.hypot(q.x - prev.x, q.z - prev.z) * hz);
    if (i % (hz / 60) === 0) points.push(q);
    prev = q;
  }
  assert(min > .55 && max < 1.2);
  assert(Math.abs(points.at(-1).x - gx - 4.5) < 1e-6 && points.at(-1).z === gz);
  return points;
}
const common = follow(60);
for (const hz of [120, 240]) assert.deepEqual(follow(hz), common);

// A late arrival in Union Square reveals three strangers nearing
// the far curb together. Give the last two room and keep their
// original crossing times. Test the landing and the first step off it.
{
  const s = new Stream(), net = {};
  s.place = () => [-6.5706, -66.189];
  const first = {}, second = {};
  const a = [-4.5137, -59.9223, 0, -5.014, -61.8375, 1.355, {}, first];
  const b = [-4.716, -59.8616, 0, -5.1745, -61.8035, 1.3343, {}, second];
  const c = [-4.9288, -59.7248, 0, -5.5936, -62.1578, 1.5777, {}, {}];
  function join(p, near, { wait = 0, seen, hold, linked, party } = {}) {
    const who = { k: 0, sent: -1, trail: seen ? [a] : [] };
    const group = { who: [who], it: { walk: true }, sheet: { name: 'K4', net, x: 0, z: 0 } };
    const row = { n: 3, i: [0], W: [[-7, p[5]]], wait: [1, wait], land: { 0: 4 },
      H: [1.1, p === c ? 1.1 : .62], X: [-1.86, p === c ? -5.63 : -5.38],
      Z: [-48.5, p === c ? -61.72 : -61.76] };
    if (hold) row.hold = [0, 1];
    if (linked) row.land[1] = 7;
    if (party) group.who.push({});
    const q = { x: p[0], z: p[1], y: NaN, x1: p[3], z1: p[4], y1: NaN, until: p[5] };
    s.around = () => near;
    s.joinWalk(group, who, q, row, 0);
    assert.equal(q.until, p[5]);
    assert(Math.hypot(q.x1 - p[3], q.z1 - p[4]) <= .041);
    if (q.x !== p[0]) {
      assert.equal(q.dir, Math.atan2(q.x1 - q.x, q.z1 - q.z));
      const length = Math.hypot(p[3] - p[0], p[4] - p[1]);
      assert(Math.abs(length - Math.hypot(q.x1 - q.x, q.z1 - q.z)) < 1e-6, 'preserve the stride');
    }
    return [q.x, q.z, 0, q.x1, q.z1, q.until, ...p.slice(6)];
  }
  const next = (p, x, z, t) => [...p.slice(3, 6), x, z, t, p[6], p[7]];
  const middle = join(b, [a]);
  const exitA = next(a, -5.6536, -65.8558, 4.2882);
  const exitB = next(middle, -6.5706, -66.189, 4.2004);
  const left = join(c, [a, exitA, middle, exitB]);
  for (const hz of [60, 120, 240]) {
    let close = 0, deep = 0;
    for (let i = 0; i <= c[5] * hz; i++) {
      const t = i / hz, person = t < b[5] ? middle : exitB;
      const coord = (p, k) => p[k] + (p[k + 3] - p[k]) * (t - p[2]) / (p[5] - p[2]);
      for (const other of [t < a[5] ? a : exitA, left]) {
        const d = Math.hypot(coord(person, 0) - coord(other, 0), coord(person, 1) - coord(other, 1));
        if (d < .42) close++;
        if (d < .2) deep++;
      }
    }
    assert(close / hz < 1.4 && deep === 0);
  }
  for (const p of [middle, left]) assert(Math.hypot(p[3] - p[0], p[4] - p[1]) / p[5] < 1.7);
  assert.deepEqual(join(b, [a], { wait: 1 }), b, 'keep the wait at the curb');
  assert.deepEqual(join(b, [a], { seen: true }), b, 'do not move an already visible person');
  assert.deepEqual(join(b, [a], { party: true }), b, 'do not separate companions');
  for (const opt of [{ hold: true }, { linked: true }]) {
    assert.deepEqual(join(b, [a], opt).slice(3), b.slice(3), 'preserve linked landings');
  }
  net.barriers = [1]; net.blocked = () => true;
  assert.deepEqual(join(b, [a]), b);
  net.blocked = (x0, z0, x1, z1) => z1 < -64;
  assert.deepEqual(join(b, [a]), b, 'check the next corner too'); net.barriers = null;
  net.lakes = [1]; net.wet = () => true;
  assert.deepEqual(join(b, [a]), b); net.lakes = null;
  assert.deepEqual(join(b, [a, [-5.26, -59.72, 0, -5.26, -59.72, 2]]), b);
}
console.log(common.length, 'shared times at 60, 120 and 240 Hz, with a visitor beside the path. Checked a late crossing arrival.');
