// Can a departed car keep an entire 20-minute page of trips alive?
// node tools/heavy.mjs bake --as life --gb 1 -- node tools/life/tails.mjs
// --checks exercises just the lane and lookup boundaries, without the city.
import assert from 'node:assert/strict';
import fs from 'node:fs';
import { Driving, TICK } from '../../src/world/life/driving.js';
import { unpack } from '../bake/pack.mjs';

const straight = len => ({ q: [], lane: 0, link: 0, len });
function road() {
  const d = new Driving(), next = { ...straight(120), lane: 1 };
  d.R = {
    lanes: () => 2, lane: () => next,
    at: (p, s, o) => Object.assign(o, { x: s, z: p.lane * 3, dx: 1, dz: 0, y: 0 })
  };
  d.extend = () => {};
  d.quiet = true;
  return d;
}

function vehicle(p, L, s) {
  const c = {
    L, s, piece: p, run: s, fo: 1, wb: 3, steer: 0, v: 5, a: 0, lean: 1,
    k: 0, n: 3, locks: [], plan: [], out: 0, nud: 0, goal: 0, ahead: 0,
    changed: 0, wish: 2, rx: NaN, rz: NaN
  };
  p.q.push(c);
  return c;
}

// A 15 m road falls out of the history on the next turn. A bus may
// still cover the previous exit. A new follower may also have taken it.
for (const L of [4.5, 10.04, 18.3]) for (const replaced of [false, true]) {
  const d = road(), p = straight(15), old = straight(30), c = vehicle(p, L, 14.8);
  c.prev = { p: old };
  const last = old.tail = replaced ? { run: 4, L: 6 } : c;
  old.tailRun = 0;
  c.plan.push(straight(80));
  d.move(c, 100, TICK);
  assert.ok(p.tail === c && !c.prev.up);
  assert.ok(old.tail === (replaced || L > 15 ? last : null));
}

// Dropping the old lane must respect the same margin as enter().
for (const extra of [1.5, 2.5, 2.5001, 18]) {
  const d = road(), lane = straight(120), old = straight(32), c = vehicle(lane, 5, 5 + extra);
  c.prev = { p: old };
  old.tail = c;
  old.tailRun = 0;
  d.lanes(c, lane, 100, null);
  assert.equal(c.piece.lane, 1);
  assert.ok(old.tail === (extra > 2.5 ? null : c));
}

// A fresh owner or junction decision is still valid after a page drops.
for (const age of [0, 0.4, 0.5, 0.6, 0.7]) {
  const d = road(), c = {};
  d.t = age;
  d.in1at = 0;
  d.in1.set(1, c);
  d.turns.set(1, { c, t: 0 });
  d.drop(2);
  assert.equal(d.in1.has(1), age <= 0.45);
  assert.equal(d.turns.has(1), age < 0.6);
}

if (!process.argv.includes('--checks')) {
  const get = name => unpack(fs.readFileSync(new URL('../../public/world/life/' + name + '.bin', import.meta.url)));
  const d = new Driving({ reach: 175, most: 150 }), T = 30600, x = 865, z = -733;
  d.addRoads(await get('roads'));
  for (const part of [24, 25]) d.addTrips(part, await get('drives/190/' + part));
  d.zero = T;
  d.jump(T, x, z);
  // Travel from the Pier into the bay, without resetting the driver.
  let states = 0;
  for (let i = 0; i <= 250; i++) {
    states += d.step(T + i / 5, x, z - 20 * Math.min(100, Math.max(0, i - 130))).n;
    if (i % 10 === 0 && i < 130) {
      const c = d.cars.find(c => !c.bus && !c.own);
      if (c) assert.ok(d.carOf(d.aboard(c)[0]));
    }
  }
  assert.ok(states > 0 && !d.cars.length);
  d.drop(24);
  d.drop(25);
  // Let the off-screen trips expire, including all five admission groups.
  d.t = d.trips.reduce((t, e) => Math.max(t, e.end + 1), d.t);
  for (let i = 0; i < 12; i++) d.tick(TICK);
  assert.equal(d.trips.length + d.cars.length, 0);
  assert.equal(d.R.list.filter(p => p.tail || p.q.length || p.side?.length).length, 0);
  assert.equal(d.marks.length + d.seen1.length + d.in1.size + d.turns.size, 0);
  console.log(states, 'vehicle states, both trip pages clear of the lane and lookup tables.');
}
console.log('Rear clearance, lane changes, replacement, owner and turn limits passed.');
