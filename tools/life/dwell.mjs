// Waiting for a scheduled departure must not count towards the timer
// that removes an unseen vehicle after a long standstill in traffic.
//   node tools/life/dwell.mjs
import assert from 'node:assert/strict';
import { Driving, TICK } from '../../src/world/life/driving.js';

function exercise({ plan, hold = -1, riders = 0, near = false, prior = 0 }) {
  const D = new Driving(), L = D.lines;
  D.R = { lanes: () => 1, at(p, s, o) { o.v = 10; } };
  D.out = { go: [] };
  D.place = D.tell = () => {}; // keep the test bus at the same camera distance
  L.time = () => plan;
  L.runs = { d: { rx: [riders] }, first: [0] };
  const stop = { s: new Map([[0, 50]]), lane: 0, pull: 0, k: 0, i: 0 };
  const e = { way: { stops: [stop] }, r: 0, j: 0 };
  const p = { link: 1, lane: 0, len: 140, q: [], keep: [] };
  const c = {
    e, bus: L.board(e, 'bus40', 0), piece: p, links: [1, 2], k: 0, n: 2, key: 1,
    x: near ? 10 : 300, z: 0, v: 0, run: 0, stuck: prior, s: 50, L: 12,
    plan: [], locks: [], a: 0, go: 1.3, pace: 1, lean: 1, ahead: Infinity,
    changed: 0, slot: 0, gap: 2, T: 1, nud: 0, goal: 0, blind: Infinity
  };
  c.bus.hold = hold;
  p.q.push(c);
  e.car = c;
  const tick = () => {
    D.t = ++D.beat * TICK;
    D.think(c, D.t, TICK);
    D.move(c, D.t, TICK);
  };
  do {
    tick();
    assert.ok(!c.gone, 'bus removed during service at ' + D.t);
    assert.ok(D.t < 245, 'failed to depart');
    if (c.bus.since >= 0) assert.equal(L.standing.get(0), c);
  } while (c.bus.since >= 0);
  assert.equal(L.stats.stops, 1);
  assert.equal(L.standing.size, 0);
  assert.equal(c.bus.door, 0);
  assert.ok(D.t >= plan - .6);
  assert.ok(D.t >= Math.min(40, riders * 1.7) + 8);
  if (hold > 75) assert.ok(D.t >= 76);
  assert.ok(c.stuck < .5);
  const departure = D.t;
  // Now hold the bus in the traffic queue just beyond the stop.
  c.v = c.a = 0;
  while (D.t - departure < 78 && !c.gone) {
    D.t = ++D.beat * TICK;
    D.move(c, D.t, TICK);
  }
  assert.equal(!!c.gone, !near);
  assert.equal(D.stats.lost, near ? 0 : 1);
  assert.ok(D.t - departure > 74);
  return departure;
}

for (const near of [false, true]) {
  exercise({ plan: 240, near });
  exercise({ plan: 0, hold: 90, near });
  exercise({ plan: 40, riders: 30, prior: 74.9, near });
  exercise({ plan: 0, riders: 1, near });
}
console.log('Eight scheduled stops, door cycles and subsequent queues passed.');
