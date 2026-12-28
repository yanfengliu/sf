// The printed gates are at the west end of the tunnel. Check that the
// original turns decode in the same order and each link keeps its
// scheduled time. The rest of the bridge is driven at its own
// speed before or after the gate. No additional passengers or vehicles.
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { unpack } from '../bake/pack.mjs';
import { Driving } from '../../src/world/life/driving.js';
import { Roads } from '../../src/world/life/roads.js';
import { open } from '../../src/world/life/trips.js';
import { args } from './open.mjs';
import { lights } from './lights.mjs';
import { bridge, eastDeck } from '../bake/ground/island-mesh.mjs';
import { along, across, height, locate, offset } from '../../regions/islands/tunnel.js';

const dir = path.resolve(args.dir ?? 'public/world/life');
const days = String(args.days ?? '179,190').split(',');
const road = path.resolve(args.roads ?? path.join(dir, 'roads.bin'));
const read = file => unpack(fs.readFileSync(file));
const rows = await read(road), raw = new Roads(rows), D = new Driving();
D.addRoads(rows);
const { R, bridge: B } = D;
assert.ok(B, 'Use the fitted island roads with both ramp ends in place');
const { coded, before, after } = B;
assert.ok(B.early > 0 && B.early < 420 && B.late > 0 && B.late < 420);
let turns = 0;
for (let l = 0; l < raw.m * 2; l++) {
  if (!raw.lanes(l)) continue;
  const old = raw.exits(l);
  assert.deepEqual(coded.exits(l), old);
  assert.equal(raw.len[l >> 1], R.len[l >> 1]);
  turns += old.length;
}
console.log('original roads', raw.m, 'ordered turns', turns, 'seconds in/out', B.early.toFixed(2), B.late.toFixed(2));
let lanes = 0, worst = 0;
for (const way of [[...before, 8966], [13322, ...after]]) {
  assert.ok(R.code(way));
  for (const [k, l] of way.entries()) {
    assert.equal(R.lanes(l), 5);
    for (let i = 0; i < 5; i++) {
      const a = R.lane(l, i);
      lanes++;
      assert.ok(a.len > 20);
      for (let j = 0; j < a.n; j++) assert.ok(Number.isFinite(a.x[j] + a.z[j] + a.y[j]));
      if (k === way.length - 1) continue;
      const next = way[k + 1];
      assert.equal(R.to(l), R.from(next));
      assert.equal(R.onto(l, i, next), i);
      const join = R.curve(l, i, next, i), b = R.lane(next, i);
      const dz = Math.abs(a.y.at(-1) - join.y[0]) + Math.abs(b.y[0] - join.y.at(-1));
      worst = Math.max(worst, dz);
      assert.ok(dz < .01, 'vertical join');
      for (let j = 0; j < join.n; j++) assert.ok(Number.isFinite(join.x[j] + join.z[j] + join.y[j]));
    }
  }
}
D.lines.addLines(await read(path.join(dir, 'lines.bin')));
const { d, n, turn } = D.lines.lines;
let patterns = 0;
for (let p = 0; p < n; p++) {
  if (d.pe[p] >= 2 * raw.m || !raw.lanes(d.pe[p])) continue;
  const pattern = D.lines.way(p);
  const original = new Uint16Array(d.pd[p] + 1);
  raw.read(d.pe[p], d.pc, turn[p], turn[p + 1], original, 0);
  assert.deepEqual(pattern.links, original);
  patterns++;
}
console.log('five-lane approaches', lanes, 'largest joining gap', worst, 'bus patterns', patterns);

checkDecks();

const bytes = a => Buffer.from(a.buffer, a.byteOffset, a.byteLength);
for (const day of days) {
  let trips = 0, inn = 0, out = 0, switches = 0, duration = 0, seconds = 0, moved = 0, longest = 0;
  for (let k = 0; k < 72; k++) {
    const data = await read(path.join(dir, 'drives', day, k + '.bin')), original = open(data[0], raw);
    D.addTrips(k, data);
    const P = D.parts.get(k), { first, links, d } = P;
    assert.equal(P.n, original.dn.length);
    for (const field of Object.keys(original)) assert.ok(bytes(original[field]).equals(bytes(d[field])), 'changed trip field ' + field);
    let c = 0, early = 0;
    const old = new Uint16Array(256);
    for (let i = 0; i < P.n; i++) {
      trips++;
      const turns = d.dn[i];
      raw.read(d.de[i], d.dc, c, c + turns, old, 0);
      c += turns;
      const starts = old[0] === 8966, ends = old[turns] === 13322;
      const offset = first[i] + (starts ? before.length : 0);
      const limit = first[i + 1] - (ends ? after.length : 0);
      longest = Math.max(longest, first[i + 1] - first[i]);
      assert.equal(limit - offset, turns + 1);
      for (let m = 0; m <= turns; m++) if (links[offset + m] !== old[m]) throw Error('changed street');
      if (!starts && !ends) continue;
      inn += starts;
      out += ends;
      if (starts) assert.equal(P.early[early++], i);
      assert.equal(P.gate[i], +starts + ends * 2);
      const t0 = k * 1200 + d.dt[i] / 10, t1 = t0 + d.dd[i];
      const a = t0 - (starts ? B.early : 0), b = t1 + (ends ? B.late : 0);
      D.start(P, i, a, a);
      const e = D.trips.pop(), q = { e };
      if (Math.abs(e.end - b) > 1e-6) throw Error('arrival');
      const pos = v => [raw.nx[2 * v], raw.nx[2 * v + 1]];
      const expected = [pos(raw.from(old[0])), pos(raw.to(old[turns]))], got = D.ends(q);
      if (got[0][0] !== expected[0][0] || got[0][1] !== expected[0][1] || got[1][0] !== expected[1][0] || got[1][1] !== expected[1][1]) throw Error('places changed');
      if (D.trip(q).no !== i || D.trip(q).part !== k || D.aboard(q)[0] !== d.dw[i]) throw Error('lookup changed');
      let all = 0;
      for (let j = 0; j <= turns; j++) all += raw.cost(old[j]);
      const scale = d.dd[i] / (all || 1);
      let u = t0;
      for (let j = 0; j <= turns; j++) {
        const delta = raw.cost(old[j]) * scale;
        D.go(e, u + delta * .5);
        if (links[first[i] + e.k] !== old[j]) throw Error('wrong link at printed time');
        u += delta;
        seconds = Math.max(seconds, Math.abs(e.u - u));
        switches++;
      }
      D.go(e, b - .001);
      duration = Math.max(duration, Math.abs(e.u - b));
      moved++;
    }
    assert.equal(P.early?.length ?? 0, early);
    if (k === 39) checkWake(P, k);
    D.drop(k);
  }
  assert.ok(inn > 90000 && out > 90000 && duration < .001 && seconds < .001);
  console.log(day, trips, 'trips', inn, 'early starts', out, 'late ends', moved, 'lookups', switches,
    'unchanged times, max seconds', seconds, 'end error', duration, 'longest way', longest);
}


// A part is fetched seven minutes ahead. Cross both ends of a crowded
// part one second at a time, clear the clock and require the same arrivals.
function checkWake(P, part) {
  for (let pass = 0; pass < 2; pass++) {
    D.clear();
    const seen = new Uint8Array(P.n), start = part * 1200;
    for (let t = start - 420; t <= start + 1200; t++) {
      D.wake(P, t);
      for (const e of D.trips) {
        const i = e.i, gate = P.gate[i], a = start + P.d.dt[i] / 10 - (gate & 1 ? B.early : 0);
        if (a > t || a <= t - 1 || seen[i]++) throw Error('missed or repeated departure');
      }
      D.trips.length = 0;
    }
    assert.equal(P.at, P.n);
    assert.equal(P.start, P.early.length);
    for (let i = 0; i < P.n; i++) if (!seen[i] && P.d.dd[i]) throw Error('missing departure');
  }
  // A camera crossing from town must not restart drivers who already
  // crossed the boundary. Far away, keep the printed queue order.
  D.clear();
  D.crossing = false;
  const start = part * 1200, got = new Uint8Array(P.n);
  let prior = -1;
  for (let t = start; t <= start + 1200; t++) {
    if (t === start + 600) {
      D.region(...locate(120));
      assert.ok(D.crossing);
    }
    D.wake(P, t);
    for (const e of D.trips) {
      if (!D.crossing && e.i <= prior || got[e.i]++) throw Error('changed or repeated departure');
      prior = e.i;
    }
    D.trips.length = 0;
  }
  for (let i = 0; i < P.n; i++) if (!got[i] && P.d.dd[i]) throw Error('missed a driver on camera approach');
  console.log(P.n, 'departures checked twice and on approach, including early entrances');
}

// The actual deck triangles, including two sloping gore surfaces and
// the beams overhead. Cast to both outer wheel tracks of a wide truck.
function checkDecks() {
  const island = bridge(), span = eastDeck();
  const links = new Set([7530, 8966, 13322, 17956, 33234, 36556, 37930, 37932, 12152, ...before, ...after]);
  let samples = 0, worst = 0;
  function follow(p) {
    const steps = Math.max(1, Math.ceil(p.len / .47)), place = {};
    for (let i = 0; i <= steps; i++) {
      const { x, z, y, dx, dz } = R.at(p, p.len * i / steps, place);
      if (along(x, z) < 175) continue;
      if (!Number.isFinite(x + z + y)) throw Error('missing bridge level');
      const models = x < 4850 ? [island] : x > 5140 ? [span] : [island, span];
      for (const m of models) {
        if (m.touches(x, z, 1.31, y + .25, y + 4.08)) throw Error('barrier or beam on ' + p.link);
      }
      const d = Math.hypot(dx, dz) || 1;
      for (const w of [-1.29, 0, 1.29]) {
        let error = Infinity;
        for (const m of models) for (const hit of m.cast(x - w * dz / d, z + w * dx / d)) {
          if (hit.deck) error = Math.min(error, Math.abs(hit.y - y));
        }
        if (error > .05) throw Error('wheel on ' + p.link + ' misses deck by ' + error.toFixed(3) + ' m');
        worst = Math.max(worst, error);
        samples++;
      }
    }
  }
  for (const l of links) for (let i = 0; i < R.lanes(l); i++) {
    if (l !== 7530 && l !== 33234) follow(R.lane(l, i));
    for (const m of R.exits(l)) if (links.has(m)) follow(R.curve(l, i, m, R.onto(l, i, m)));
  }
  assert.ok(samples > 230000);
  console.log(samples, 'wheel checks, largest gap', worst.toFixed(3), 'm');
}

// Replay both directions at the west opening, at mid-bore and through
// the eastern arch. Include the adjoining merge and the flyover exit.
const seconds = Number(args.seconds ?? 90);
assert.ok(seconds >= 60 && seconds <= 600);
const signals = await lights(), routes = await read(path.join(dir, 'lines.bin'));
const rails = await read(path.join(dir, 'rails.bin'));
const through = new Set([7530, 8966, 13322, 17956, 33234, ...before, ...after]);
const west = new Set([7530, 8966, ...before]);
const ramps = new Set([37930, 37932, 39300, 36556, 12152, 32570]);
for (const day of days) {
  const runs = await read(path.join(dir, 'lines', day + '.bin'));
  for (const hour of [7, 12, 17, 21]) {
    const T = (hour - 4) * 3600, [x, z] = locate(110), drive = new Driving({ reach: 1100, most: 800 });
    drive.addRoads(rows);
    drive.setLights(signals, 0);
    drive.lines.addLines(structuredClone(routes));
    drive.tracks.add(structuredClone(rails));
    drive.lines.addRuns(Number(day), structuredClone(runs));
    for (let i = T / 1200 - 2; i <= T / 1200; i++) {
      drive.addTrips(i, await read(path.join(dir, 'drives', day, i + '.bin')));
    }
    drive.zero = T;
    drive.jump(T, x, z);
    const seen = new Map(), braking = new Set();
    const crossings = [0, 90, 180], inbound = [0, 0, 0], outbound = [0, 0, 0];
    let frames = 0, high = 0, safe = Infinity;
    for (let tick = 0; tick <= seconds * 10; tick++) {
      drive.step(T + tick * .1, x, z);
      const cells = new Map();
      for (const c of drive.cars) {
        const u = along(c.x, c.z), l = c.piece.link, on = through.has(l), upper = west.has(l);
        if (u < -180 || u > 400 || !on && !ramps.has(l)) continue;
        if (!Number.isFinite(c.x + c.z + c.rx + c.rz)) throw Error('invalid axle');
        if (!Number.isFinite(c.y)) {
          if (on) throw Error('missing bridge floor on ' + l);
          continue;
        }
        const p = seen.get(c);
        if (!p) {
          if (on && tick && Math.hypot(c.x - x, c.z - z) < 160) throw Error('vehicle appears inside portal');
        } else if (on) {
          const travel = Math.hypot(c.x - p.x, c.z - p.z);
          if (travel > 1.65 + Math.max(c.v, p.speed) * (tick - p.tick) / 10) throw Error('position jump on ' + l);
          for (let i = 0; i < crossings.length; i++) {
            const a = crossings[i];
            if (upper && p.u > a && u <= a) inbound[i]++;
            if (!upper && p.u < a && u >= a) outbound[i]++;
          }
        }
        seen.set(c, { u, x: c.x, z: c.z, tick, speed: c.v });
        if (on && c.a <= -6) braking.add(c);
        if (on && u >= .01 && u < 180) {
          high = Math.max(high, Math.abs(c.y - height(u, upper)));
          const d = across(c.x, c.z) - offset(u, upper);
          safe = Math.min(safe, 10.85 - Math.abs(d) - c.W / 2);
          if (c.v < .3) throw Error('stopped inside tunnel');
          frames++;
        }
        checkNeighbours(c, cells);
      }
    }
    assert.ok(frames > 1000 && high < .05 && safe > 0);
    assert.ok([...inbound, ...outbound].every(v => v > 0));
    console.log(day, hour, 'westbound', inbound.join('/'), 'eastbound', outbound.join('/'),
      frames, 'bore samples, floor gap', high.toFixed(3), 'm, wall clearance', safe.toFixed(2), 'm, hard braking', braking.size);
  }
}

// Four separating axes of the two oriented car bodies. Measure from
// the front axle, then move to each body's midpoint along its heading.
function checkNeighbours(c, cells) {
  const dx = c.x - c.rx, dz = c.z - c.rz, d = Math.hypot(dx, dz) || 1;
  const u = dx / d, v = dz / d, L = c.L / 2, W = c.W / 2;
  const x = c.x + (c.fo - L) * u, z = c.z + (c.fo - L) * v;
  const bx = Math.floor(x / 18), bz = Math.floor(z / 18);
  for (let i = bx - 1; i <= bx + 1; i++) for (let j = bz - 1; j <= bz + 1; j++) {
    const near = cells.get(i * 4096 + j);
    if (!near) continue;
    for (const b of near) {
      const a = b.x - x, h = b.z - z;
      if (Math.abs(c.y - b.y) > 2.6 || Math.abs(a) > L + b.L + 2 || Math.abs(h) > L + b.L + 2) continue;
      const dot = Math.abs(u * b.u + v * b.v), cross = Math.abs(u * b.v - v * b.u);
      const overlap = Math.min(
        L + dot * b.L + cross * b.W - Math.abs(u * a + v * h),
        W + cross * b.L + dot * b.W - Math.abs(u * h - v * a),
        b.L + dot * L + cross * W - Math.abs(b.u * a + b.v * h),
        b.W + cross * L + dot * W - Math.abs(b.u * h - b.v * a));
      if (overlap > .005) throw Error('bodies overlap on ' + c.piece.link + ' and ' + b.link);
    }
  }
  const key = bx * 4096 + bz;
  if (!cells.has(key)) cells.set(key, []);
  cells.get(key).push({ x, z, y: c.y, u, v, L, W, link: c.piece.link });
}
