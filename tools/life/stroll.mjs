// node tools/life/stroll.mjs
// Two standing places on opposite sides of a visitor in a plaza.
import assert from 'node:assert/strict';
import { Stream, PIECE } from '../../src/world/life/stream.js';
import { END, Net } from '../../src/world/life/net.js';
import { M } from '../../src/world/life/styles.js';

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
console.log(common.length, 'shared times at 60, 120 and 240 Hz, with a visitor beside the path.');
