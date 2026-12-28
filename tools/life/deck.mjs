// The short platform at 4th and King. Measure the train where it actually stops on the packed tracks.
// Check its doors, footways and turning place in both directions, including the trains with shorter runs.
//   node tools/life/deck.mjs [--dir folder]
import fs from 'node:fs';
import path from 'node:path';
import assert from 'node:assert/strict';
import { unpack } from '../bake/pack.mjs';
import { ROOT, args } from './open.mjs';
import { DECKS } from '../bake/life/platforms.mjs';
import { Driving } from '../../src/world/life/driving.js';
import { Stream } from '../../src/world/life/stream.js';
import { FACTS } from '../../src/world/life/models.js';
import { besidePlatform } from '../../src/world/life/rails.js';
import { Riders, room } from '../../src/world/life/riders.js';
import { CROSSING } from '../../src/life/way.js';
import { turnOf } from '../../src/world/ground/facts.js';

const dir = args.dir ? String(args.dir) : path.join(ROOT, 'public/world/life'), read = async f => unpack(fs.readFileSync(path.join(dir, f)));
const deck = DECKS.find(d => d.name === '4th and King'), D = new Driving(), T = D.tracks;
D.addRoads(await read('roads.bin')); D.lines.addLines(await read('lines.bin')); T.add(await read('rails.bin'));
const S = new Stream(), B = new Riders(S, D), Q = room('lrv', 2), F = FACTS.lrv, [a, b] = F.sections;
S.addNet('L5', await read('L5/net.bin')); S.zero = 0; S.out = { pieces: new Float32Array(120), go: [], n: 0 };
// A single trip at time zero for checking arrivals from the rider record.
D.lines.runs = { d: { rv: [0] } }; D.lines.time = () => 0; B.parts.set(0, { k: 0, run: [0], d: { na: [0], nz: [1] } });
let seats = 0, distant = 0;
const car = (w, s, side) => {
  const q = { rail: w, s, bus: { name: 'lrv', side }, fo: a.guides[0] - a.ends[0], wb: a.guides[1] - a.guides[0], hitch: (a.behind ?? 0) + (b.gap ?? 0), tl: b.guides[1] - b.guides[0] };
  T.place(q); return q;
};
const net = S.nets.get('L5').net, [x, z] = net.mid, [mx, mz] = deck.middle, { ux, uz } = deck;
const near = (u, v) => Math.hypot(u - mx, v - mz), sideOf = (u, v) => [(u - mx) * ux + (v - mz) * uz, (v - mz) * ux - (u - mx) * uz];
const crossing = [];
for (let e = 0; e < net.m; e++) if (CROSSING(net.kind[e])) {
  const i0 = net.first[e], i1 = net.first[e + 1];
  if (![i0, i1 - 1].some(i => near(x + net.xz[2 * i], z + net.xz[2 * i + 1]) < 50)) continue;
  for (let i = i0 + 1; i < i1; i++) {
    const ax = x + net.xz[2 * i - 2], az = z + net.xz[2 * i - 1], dx = x + net.xz[2 * i] - ax, dz = z + net.xz[2 * i + 1] - az;
    const count = Math.ceil(Math.hypot(dx, dz) / 0.1);
    for (let k = 0; k <= count; k++) crossing.push([...sideOf(ax + dx * k / count, az + dz * k / count), Math.max(net.half[i - 1], net.half[i]) / 100]);
  }
}
assert.ok(crossing.length, 'no crossings');
const [{ data }] = await unpack(fs.readFileSync(path.join(ROOT, 'public/world/sheets/L5/ground.bin')));
const g = Object.fromEntries(Object.entries(data).map(([k, a]) => [k, a.array ?? a]));
// Follow both painted ladders as far as the curb, including their full
// width. The signal paths also continue across the rails in the median.
const painted = [];
let ladders = 0, worst = 0;
for (let i = 0; i < g.ck.length; i++) {
  const a = g.cq[2 * i], b = g.cq[2 * i + 1];
  if (!(g.ck[i] & 15) || near(a, b) > 30) continue;
  const t = turnOf(g.ca[2 * i]), r = g.ch[i] / 50;
  const lo = -g.cr[2 * i], hi = g.cr[2 * i + 1], parts = Math.ceil((hi - lo) / 0.1);
  for (let j = 0; j <= parts; j++) {
    const h = lo + (hi - lo) * j / parts, [u, v] = sideOf(a + h * Math.cos(t), b + h * Math.sin(t));
    let d = Infinity;
    for (const [x, z] of crossing) d = Math.min(d, Math.hypot(x - u, z - v));
    assert(d < r - 0.35, 'walkers miss the painted crossing'); worst = Math.max(worst, d);
    painted.push([u, v, r]);
  }
  ladders++;
}
assert.equal(ladders, 2); crossing.push(...painted);
const waiting = [];
let dy = 0;
for (const [i, ramps] of net.ramps ?? []) {
  if (near(x + net.aat[2 * i], z + net.aat[2 * i + 1]) > 20) continue;
  assert.ok(net.ae[i] < net.m, 'platform disconnected from footways');
  for (const { foot } of ramps) assert.ok(net.near(foot[0], foot[1], 3, e => !CROSSING(net.kind[e])), 'no way to foot of ramp');
  for (let k = net.afirst[i]; k < net.afirst[i + 1]; k++) {
    const u = net.cxz[k * 2], v = net.cxz[k * 2 + 1];
    assert.ok(deck.on(x + u, z + v), 'waiting outside the platform');
    dy = Math.max(dy, Math.abs(deck.high(x + u, z + v) - net.stands(i, u, v))); waiting.push({ x: x + u, z: z + v, y: net.stands(i, u, v) });
  }
}
assert.ok(waiting.length > 0 && dy <= 0.03, 'missing or misaligned standing places');
const starts = [], ends = [];
let doors = 0, roomLeft = Infinity, margin = Infinity, pairs = 0;
function check(w, st) {
  // A train can come to rest slightly short of its mark. Check the whole
  // stopping tolerance in both directions, including the doors on the rear car.
  for (const delta of [0, -0.8, 0.8]) doorsAt(w, st.at + delta, st.side);
}
function doorsAt(w, at, side) {
  const c = car(w, at, side);
  c.rear = car(w, at - F.length, 0);
  // Move the stopped pair once through the same code used on the page.
  // It sets the rear car's open sections from the leading car's stop.
  Object.assign(c, { e: { way: w, r: 0 }, v: 0, a: 0, L: F.length, run: 0, stuck: 0 });
  Object.assign(c.bus, { since: 0, j: 0 });
  D.quiet = true; T.move(c, 1, 0.1);
  assert.equal(c.rear.bus.side, (side & ~32) | 64);
  const opened = new Set();
  for (const [i, d] of Q.doors.entries()) {
    if (d.side !== (side & 8 ? -1 : 1)) continue;
    const [u, v] = B.world(c, d.s, d.side * 2, d.z), flag = d.car ? c.rear.bus.side : c.bus.side;
    const allowed = besidePlatform(flag, d.s % Q.n);
    assert.equal(allowed, deck.on(u, v), 'door opens off the platform, or stays shut alongside it');
    if (allowed) { margin = Math.min(margin, deck.long / 2 - Math.abs(sideOf(u, v)[0])); opened.add(i); }
  }
  assert.equal(opened.size, 4, 'two doors on each car'); doors += opened.size;
  // Try the real boarding choice from every waiting place. Then step back
  // onto the deck from the very door the passenger chose.
  const used = new Set();
  for (const spot of waiting) {
    const p = { ...spot, slot: -1, id: 0, k: 0 }, visit = { i: 0, free: Q.doors.map(() => 0) };
    S.out.n = 0; S.moving.clear();
    B.enter(p, spot, c, null, Q, 0, visit);
    const d = visit.free.findIndex(t => t > 0);
    assert(opened.has(d) && deck.on(p.x, p.z) && Math.abs(p.y - deck.high(p.x, p.z)) < 0.03);
    const { x, y, z } = p;
    B.out(p, c, d, 15, false); used.add(d);
    assert.equal(p.x, x); assert.equal(p.y, y); assert.equal(p.z, z);
  }
  assert.deepEqual(used, opened);
  // A long queue at the usable doors must never send somebody to a
  // closed door. Walk from every seat and standing place back to the deck.
  c.slot = 0; c.rear.slot = 1;
  for (const [j, q] of Q.P.entries()) {
    const spot = waiting[j % waiting.length], p = { ...spot, slot: 0, id: j, k: 0 };
    const A = { c, Q, R: [{ a: 0, z: 1 }], legs: [[[0, j]]], who: new Map() };
    const visit = { i: 0, free: Q.doors.map((_, i) => opened.has(i) ? 30 : 0) };
    S.out.n = 0; S.moving.clear(); B.now = 0;
    B.enter(p, spot, c, A, Q, 0, visit);
    const enter = visit.free.findIndex(t => t > 30);
    assert(opened.has(enter) && Q.doors[enter].car === q.car);
    assert.equal(p.at, q); assert(A.who.has(0));
    B.now = 90; c.bus.visit = null;
    B.serve(c, A, 1);
    const leave = c.bus.visit.free.findIndex(t => t > 91);
    assert(opened.has(leave) && Q.doors[leave].car === q.car);
    assert(!A.who.size && B.loose.has(p)); B.loose.delete(p);
    assert(deck.on(p.x, p.z) && Math.abs(p.y - deck.high(p.x, p.z)) < 0.03);
    seats++;
  }
  // A distant train has no seats drawn. Riders still step out through
  // the same four doors when their walk from the platform starts.
  B.now = 0;
  Object.assign(c.bus, { j: 0, way: { stops: [{ i: 1 }] }, door: 1, since: 0, visit: null });
  B.on.set(0, c);
  const got = new Set();
  for (let id = 1; id <= 64; id++) {
    c.bus.visit = null; B.by.set(id, 0);
    const it = { i: 0, f: { P: { id: [id], tall: [1], body: [1] }, S: { sw: [0] }, sf: [0, 0] } };
    const when = B.holds(it, 0), p = S.people.get(id);
    assert(p && p.sent === when && deck.on(p.x, p.z));
    const d = c.bus.visit.free.findIndex(t => t > 0.9);
    assert(opened.has(d)); got.add(d); S.people.delete(id); B.loose.delete(p); B.by.delete(id);
    distant++;
  }
  assert.deepEqual(got, opened);
  for (let i = 0; i <= 500; i++) {
    const t = at - 2 * F.length * i / 500;
    const q = T.at(w, t, {}), [u, v] = sideOf(q.x, q.z);
    for (const [a, b, r] of crossing) roomLeft = Math.min(roomLeft, Math.hypot(a - u, Math.max(0, Math.abs(b - v) - F.width / 2)) - r);
  }
}
for (const p of T.row.keys()) {
  const w = T.way(p);
  for (const st of w.stops) {
    const q = T.at(w, st.at, {});
    if (near(q.x, q.z) > 55) continue;
    assert.equal(st.side & 48, 48, 'short high platform'); check(w, st);
    (st.i ? ends : starts).push(p);
  }
}
assert.ok(starts.length && ends.length, 'trains missing');
for (const p of ends) for (const q of starts) {
  const way = T.joined(p, q); assert.ok(way?.first, 'train cannot reverse'); check(way, way.stops[0]); pairs++;
}
assert.ok(roomLeft > 0.3 && margin > 1, 'too close to a crossing or to the end of the platform');
console.log(`${deck.long.toFixed(2)} m of platform, ${waiting.length} waiting places within ${dy.toFixed(3)} m of the deck, ${ends.length} arrivals, ${starts.length} departures, ${pairs} turns`);
console.log(`${doors} door positions within 80 cm either side of the mark, at least ${margin.toFixed(2)} m from the end, trains ${roomLeft.toFixed(2)} m clear of the crossings`);
console.log(`${ladders} painted crossings, footways within ${worst.toFixed(2)} m of the middle`);
console.log(`${B.stats.on} boarding and ${B.stats.off} alighting choices, including ${seats} from assigned places and ${distant} in the far view`);
