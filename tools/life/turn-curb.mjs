// Two signal crossings share a corner. The second curb is ahead of
// the mapped endpoint. No city pages or traffic data are needed.
import assert from 'node:assert/strict';
import { WAY } from '../../src/life/way.js';
import { END } from '../../src/world/life/net.js';
import { Stream } from '../../src/world/life/stream.js';

const prev = [0, 2, 1, 12, WAY.SIGNAL, 0];
const light = { no: 0, street: 0 }, turn = { no: 0, street: 1 };
const lip = [0, 1.75, 0, 1, .5, .7, 3.5, 1, 5];
function reject(reason, { a = light, b = turn, first = prev, width = 1.1, patch } = {}) {
  const s = new Stream(), r = Object.assign(lip.slice(), patch), before = r.slice();
  s.light = (_, e) => e ? b : a;
  assert.equal(s.turnCurb(null, first, 1, [0, 0, width], r), false, reason);
  assert.deepEqual(r, before, reason);
}
reject('first crossing', { first: null });
reject('unsignalled approach', { first: [0, 2, 1, 2, WAY.MARKED, 0] });
reject('missing first light', { a: null });
reject('missing second light', { b: null });
reject('same phase', { b: light });
reject('different controller', { b: { ...turn, no: 1 } });
reject('narrow crossing', { width: .8 });
reject('short landing', { patch: { 8: 3 } });
reject('no broad side', { patch: { 6: .9 } });
reject('blocked rear row', { patch: { 7: .2 } });
reject('backward', { patch: { 1: -1.75 } });
reject('off axis', { patch: { 0: .15 } });

// Exercise the walk builder, real signal phases, queue and departure.
// A bare median would bypass the second red and omit its reservation.
function check(n, depth, side) {
  const s = new Stream(), taken = [];
  s.setLights({ round: [60], a: [30], b: [30], from: [0], at: [0, 0], d: [1, 0] });
  s.way = () => [[0, 0, 1], [1, 0, 1]];
  s.t0 = () => 3;
  s.take = (x, z) => taken.push([x, z]);
  const net = {
    kind: [WAY.SIGNAL, WAY.SIGNAL], len: [9, 9], time: () => 19,
    at(e, u) { return [...(e ? [0, 9 * u] : [9 * u - 9, 0]), 1.1, 0, 0, 0]; },
    each(e, a, b, add) { add(...this.at(e, b)); },
    rim(e) { return e ? [...lip.slice(0, 6), ...(side > 0 ? [3.5, 1] : [1, 3.5]), depth] : null; }
  };
  const W = { wk: [(END.border << 1) | (END.border << 3)], wa: [0], wb: [1] };
  const who = Array.from({ length: n }, (_, id) => ({ id, x: NaN }));
  const sheet = { x: 0, z: 0, net, lights: new Map() };
  const g = { it: { f: { W }, i: 0 }, sheet, who, segs: [], end: 41 };
  assert(s.walk(g, 3));
  const w = g.segs[0], i = w.wait.lastIndexOf(1);
  assert.equal(taken.length, n);
  assert.equal(w.Q[i], depth >= 5 ? 1 : Math.min(n, 3));
  assert.deepEqual(w.sig[i][0], turn);
  for (const t of w.W) {
    assert(t[i - 1] < 30 && t[i] >= 30);
    assert.equal(s.red(turn, t[i], w.sig[i][1]), 0);
  }
  for (const [j, [x, z]] of taken.entries()) {
    assert(Math.abs(x) <= 1.10001 && z <= .25001 && lip[1] - z <= depth + .00001);
    if (depth >= 5) assert(x * side > 0);
    for (let k = 0; k < j; k++) assert(Math.hypot(x - taken[k][0], z - taken[k][1]) > .61);
  }
}
for (const depth of [4.25, 5, 6]) for (const side of [-1, 1]) for (let n = 1; n <= 5; n++) check(n, depth, side);
// Strangers who come to the same curb one after the other keep an arm's
// length while there is room. On a full corner they still find a place.
function strangers(count, depth, side) {
  const s = new Stream(), at = [], room = side > 0 ? [3.5, 1] : [1, 3.5]; let low = 9;
  for (let id = 0; id < count; id++) {
    const seg = { n: 3, who: 1, rank: [0], X: [0, 0, 0], Z: [-6, 0, 9], NX: [1, 1, 1], NZ: [0, 0, 0], D: [0, 6, 15], H: [1.1, 1.1, 1.1], C: [1, 1, 1], L: [0, 0, 0], B: [0, 0, 0], rim: { 1: [...lip.slice(0, 6), ...room, depth] } }, o = [0, 0];
    s.g = null; s.curb(seg, 1, 1, 0, 100, id * 7919 + 13, 0); s.place(seg, 0, 1, o);
    for (const q of at) low = Math.min(low, Math.hypot(o[0] - q[0], o[1] - q[1]));
    at.push(o);
  }
  return low;
}
for (const depth of [4.25, 5, 6]) for (const side of [-1, 1]) {
  const few = strangers(9, depth, side), many = strangers(24, depth, side);
  assert(few >= .7, `nine strangers at a curb: ${few.toFixed(2)} m between two of them`);
  assert(many > .5, `a full corner: ${many.toFixed(2)} m between two of them`);
}
console.log('Turn curb passed 12 exclusions, 30 walks, 90 queue positions and 12 queues of strangers.');
