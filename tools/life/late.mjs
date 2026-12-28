// Fast regressions for the gaps between the plan and the journey that follows.
//   node tools/life/late.mjs
import assert from 'node:assert/strict';
import { Sim } from '../../src/life/sim.js';
import { Games } from '../../src/life/games.js';
import { Crews } from '../../src/life/crew.js';
import { Planner } from '../../src/life/plan.js';
import { AT } from '../../src/life/world.js';
import { act, F } from '../../src/life/acts.js';
const H = 3600, M = 60, home = AT.HOME, away = AT.AWAY;
const sim = state => Object.assign(Object.create(Sim.prototype), state);

// An outside cab takes several minutes to get here. Cross the beginning and
// the end of rush hour. The quoted journey starts once the cab arrives.
for (const change of [30, 105, -105]) {
  const log = [], start = 32200;
  const s = sim({
    size: [1], W: { byCar: (a, b, t) => t < 32400 ? 1800 : 1800 + change },
    u: () => 0.5, ways: { fare: d => d }, stats: {}, money: { spend() {} },
    write(p, t, what) { log.push({ t, what }); }, at(p, t) { this.arrive = t; }
  });
  s.cab(0, start, AT.FAR, 678, 4);
  assert.equal(log[0].what, act.hail); assert.equal(log[1].what, act.cab);
  assert.equal(log[1].t, start + 390);
  assert.equal(s.arrive - log[1].t, 1800 + change);
}

// A train that first runs tomorrow cannot stand in for a cab today.
// Still take the bus if it really can get the rider to work this morning.
for (const span of [45 * M, 21 * H]) {
  const start = H, leg = { ride: 1, i: 0, j: 1 };
  const s = sim({
    W: { byCar: () => 900, transit: { kind: [0], place: () => 0, soonest: g => ({ n: 0, g }), time: () => start + span, lineOf: () => ({ type: 'train' }) } },
    size: [1], legs: [1], cur: [0], stats: {}, money: { spend() {} }, u: () => 0.5, write() {},
    failed: new Map(), fleet: { call() {} }, ways: { exact: () => ({ mode: 'bus', arrive: start + span }), fare: d => d },
    ride() { this.rideChosen = true; }, at(p, t) { this.until = t; }
  });
  s.cab(0, start, AT.STOP, away, 0);
  assert.equal(!!s.rideChosen, span < H);
  if (span > H) {
    assert(s.until < start + H); s.until = null;
    s.lines = new Map([[17, 1]]);
    s.way = new Map([[0, { legs: [leg], i: 0, tries: 2, key: 17, b: away }]]);
    s.stop(0, start + M);
    assert(s.until > start && s.until < start + H);
    assert(!s.way.has(0)); assert.equal(s.lines.get(17), 0);

    // The last vehicle is full. Free the rider's place in both queues.
    Object.assign(s.W.transit, { type: () => ({ room: 10 }), load: [10], rfirst: [0, 17], rline: [0, 0] });
    Object.assign(s, {
      crowd: new Map(), jam: new Set(), lines: new Map([[17, 1]]), log: { note() {} },
      pace: () => 1, flee: () => false, vain: () => false, throng(key, delta) { this.change = [key, delta]; }
    });
    s.way.set(0, { legs: [leg], i: 0, trip: 0, key: 17, q: 17, since: start, b: away });
    s.until = null; assert.equal(s.enter(0, start + M), false);
    assert(!s.way.has(0)); assert.equal(s.lines.get(17), 0); assert.deepEqual(s.change, [17, -1]);
    assert(s.until > start && s.until < start + H);
  }
}

// A family visit outside town after a train ride. The car is still at home.
// An arriving visitor can bring a car from their own town.
for (const visitor of [true, false]) {
  const p = +visitor;
  const s = sim({
    W: { nPeople: 1 }, cur: [0, 0], loc: [away, away], home: [home, home],
    tour: [0, 0], carAt: new Map(), f: () => F.CAR, op: () => 0, l: () => 41, go() {}
  });
  s.leave(p, H); assert.equal(s.tour[p], visitor ? 2 : 0);
  assert.equal(s.carAt.get(p), visitor ? away : undefined);
}

// A guardian who waits at home for a bus checks again before leaving.
// The person catching the bus can also be the visiting sitter.
for (const visitor of [false, true]) for (const covered of [false, true]) {
  const p = visitor ? 3 : 0, loc = [home, home, home, home], now = 5 * H;
  const s = sim({
    W: { first: [0, 3], inHomes: 3, nPeople: 4, isResident: () => true, age: q => [32, 6, 28, 48][q] },
    loc, cur: [0, 0, 0, 0], home: [home, home, home, home + 1], small: new Set([home]), ph: [1, 1, 1, 1],
    size: [1, 1, 1, 1], tour: [0, 0, 0, 0], w: () => act.work, f: () => 0,
    ways: { exact: () => ({ mode: 'bus', leave: now + 600, arrive: now + 900 }) },
    stuck: new Map(), along: new Map(), guestsAt: new Map(visitor ? [[home, new Set()]] : []),
    stats: { blocked: 0 }, l: () => 521,
    idle(p, t) { this.idled = t; }, at(p, t, ph) { this.ph[p] = ph; this.until = t; },
    guest(l, p, n) { const set = this.guestsAt.get(l); if (n > 0) set.add(p); else set.delete(p); },
    go(p, t) { this.loc[p] = -1; this.left = t; }
  });
  if (visitor) loc[0] = -1;
  Sim.prototype.go.call(s, p, now, home, 521, 0);
  assert.equal(s.until, now + 600); assert.equal(s.loc[p], home);
  assert(!s.leavesAlone(p, home, now));
  if (!covered) loc[2] = -1;
  s.event(p, now + 600);
  if (covered) assert.equal(s.left, now + 600);
  else {
    assert.equal(s.left, undefined); assert.equal(s.idled, now + 600);
    assert.deepEqual(s.stuck.get(home), [p]); assert.equal(s.until, now + 1200); assert.equal(s.stats.blocked, 1);
  }
  if (visitor) assert.equal(s.guestsAt.get(home).has(p), !covered);
}

// A teen can watch a sibling until the evening. Include the time needed
// to get to a late errand and back before relying on that help.
for (const age of [13, 15]) {
  const s = sim({
    W: { first: [0, 3], inHomes: 3, isResident: () => true, age: q => [32, 1, age][q] },
    small: new Set([home]), loc: [home, home, home], ph: [0, 0, 0], along: new Map(), guestsAt: new Map(),
    f: () => 0, w: () => act.drinks, op: () => 0, t: () => 16 * H, dur: () => 75 * M, l: () => 5,
    ways: { rough: () => 15 * M }, offAgain: () => false
  });
  assert.equal(s.minded(0, home, 16 * H + 20 * M, 0), age === 15);
  assert(s.minded(0, home, 15 * H, 0));
}

// The first and last shifts matter on a day off in a dorm too.
{
  const last = { how: 'post', to: 25 * H }, next = { how: 'post', from: 3 * H };
  const planner = Object.assign(Object.create(Planner.prototype), {
    day: 1, W: { inHomes: 0, hallKind: () => 'dorm', age: () => 24, blockOf: () => 0 },
    K: { leftDorm: () => false, duty: (p, d) => [last, null, next][d] },
    group() {}, night(c, x) { assert.equal(x.last, last); assert.equal(x.duty, null); assert.equal(x.next, next); },
    habits() {}, wishes() {}, dinner() {}, finish() {}
  });
  planner.hall(0);
  const x = { age: 36, duty: { from: 0, to: 8 * H }, wake: 0, bed: 16 * H };
  planner.staysOut(x, 20 * H); assert.equal(x.bed, 16 * H);
  planner.staysOut(x, 17 * H); assert.equal(x.bed, 17 * H);
}

// Members of the morning shift still play after work, while there is
// enough time to get home, eat and sleep before the next early shift.
for (const tomorrow of [false, true]) {
  const n = 48, indices = Array.from({ length: n + 1 }, (_, i) => i);
  const W = {
    inHomes: n, homeOf: indices, first: indices, seed: 1, age: () => 66,
    courts: [{ sport: 0, place: 1, n }], crow: () => 200
  };
  const job = { how: 'post', from: -H, to: 7.5 * H };
  const games = new Games(W, { sport: () => ({ kind: 'court', days: 127 }) }, {
    date: () => ({ wd: 2 }), duty: (p, d) => d === 1 || tomorrow && d === 2 ? job : null, trip: () => false, ill: () => false
  });
  games.plays = () => 0;
  const list = games.matches(1); assert(list.length > 0);
  assert(list.every(g => g.t > job.to && g.who.every(p => games.of(p, 1).t === g.t)));
  assert.equal(list.some(g => g.t + g.dur * M > 24 * H + job.from - 9 * H), !tomorrow);
}

// One driver on duty and two who could cover the late run. The usual
// evening driver takes that run and the early starter keeps their rest.
{
  const duties = [2, 16].map((h, i) => ({ yard: 'a', t0: h * H, t1: (h + 8) * H, crew: 1, pieces: [{ trips: [i] }] }));
  const crew = new Crews({ nPlaces: 0, transit: { duties: () => duties } }, { date: () => ({ wd: 1 }), absent: () => false });
  crew.staff.set('a', { l: [0, 1, 2], off: new Map([[0, 0], [1, 4], [2, 1]]) });
  const today = crew.day(1);
  assert.equal(today.open, 0); assert.equal(today.trips.get(0)[0], 1); assert.equal(today.trips.get(1)[0], 2);
  assert(today.by.get(2).overtime); assert(!today.by.has(0));
}
console.log('Cab pickup, late trains, family cars, guardians, days off, early starts and overtime checked.');
