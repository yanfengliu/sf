// node tools/bake/interiors/check-way.mjs
// The way of a film through a house (way.js, along() and there() in index.js), without a browser: a house of 30 rooms, a way through three of them, and room for ten in the table of light, all ten taken by the house next door. What the lens sees has to come first and be enough; what cannot come must not keep a film waiting.
import assert from 'node:assert/strict';
import { Interiors } from '../../../src/world/interiors/index.js';
import { Light, LIT } from '../../../src/world/interiors/light.js';
import { TABLE } from '../../../src/world/interiors/cell.js';

const PLACES = 10, ROOMS = 30, DOORS = [[1, 5, 1], [5, 9, 1], [5, 6, 1], [6, 7, 1], [9, 10, 0], [9, 13, 1], [13, 17, 0], [2, 6, 0]]; // rooms of 4 m side by side, four in a row; [room, room, does the door stand open]
const square = (n, x0) => { const x = x0 + n % 4 * 4, z = Math.floor(n / 4) * 4; return [[x, z], [x + 4, z], [x + 4, z + 4], [x, z + 4]]; };
// side: which wall its window is in, or none
const room = (id, x0, side) => { const p = square(id, x0), c = [p[0][0] + 2, 1.5, p[0][1] + 2], wins = side === undefined ? [] : [[c[0], 1.5, side ? c[2] + 2 : c[2] - 2, 0, side ? 1 : -1, side]]; return { id, name: `room${id}`, use: 'room', y: 0, h: 3, loops: [p], wins, parts: [[...c, 3]], home: 0 }; };
const HOUSES = [Array.from({ length: ROOMS }, (_, i) => room(i, 0, i < 4 ? 0 : undefined)), Array.from({ length: 10 }, (_, i) => room(i, 100, 0))], BALLS = [[8, 1.5, 15, 18], [108, 1.5, 6, 9]], BOXES = [[0, 0, 16, 32], [100, 0, 116, 12]];
const pause = ms => new Promise(ok => setTimeout(ok, ms)), saved = globalThis.Worker, warn = console.warn, error = console.error;

// How the helpers answer. dumb: rooms they never answer for; broken: rooms they cannot build
function city({ dumb = [], broken = [], stuck = false, sun = false } = {}) {
  const order = []; globalThis.Worker = class {
    postMessage(m) {
      if (m.drop || m.air || dumb.includes(m.i + ':' + m.id)) return; const at = m.id, own = m.i ? [] : DOORS.map((d, i) => [...d, i]).filter(d => d.includes(at) && (d[0] === at || d[1] === at)), id = m.i + ':' + at;
      setTimeout(() => this.onmessage({ data: m.r ? { i: m.i, rooms: HOUSES[m.i].map(r => ({ ...r })) } : broken.includes(id) ? { i: m.i, id: at, lod: m.lod, part: 0, error: 'cannot be built' } : { i: m.i, id: at, lod: m.lod, part: 0, c: { lod: m.lod, n: 100, sets: [], ball: BALLS[m.i], table: new Float32Array(TABLE.W * 4), doors: own.map((d, light) => ({ light, to: d[0] === at ? d[1] : d[0] })), ways: own.map((d, light) => ({ light, door: d[3], rest: d[2], street: false })), shuts: [], lamps: 0, screen: false, hung: [], air: '', glass: [], lampSeen: [], opaque: [] } } }), 1);
    }
  };
  const light = Object.assign(Object.create(Light.prototype), { data: new Float32Array(TABLE.W * PLACES * 4), goal: new Map(), free: Array.from({ length: PLACES }, (_, i) => i), age: new Uint16Array(PLACES), rounds: new Uint16Array(PLACES), lit: new Uint8Array(PLACES), seen: new Uint8Array(PLACES), stirred: new Uint16Array(PLACES), peek() { for (const s of this.live) this.seen[s] = 1; }, live: [], ahead: new Set(), first: -1, at: 0, rows: 0 });
  for (const k of ['line', 'wipe', 'link', 'stack', 'way', 'lamp', 'glass', 'stir']) light[k] = () => {}; light.update = () => { for (const s of light.next()) { light.age[s] = sun ? Math.min(light.age[s], 3) + 1 : light.age[s] + 1; if (++light.rounds[s] >= LIT) light.lit[s] = 1; } };
  const take = light.take; light.take = t => { const s = take.call(light, t); assert.ok(light.live.length <= PLACES); return s; };
  const I = Object.assign(Object.create(Interiors.prototype), { engine: { camera: { position: { x: 106, y: 1.6, z: -9 } }, sky: { sun: { x: 0.3, y: 0.5, z: 0.2 } } }, range: [9, 25, 56], zoom: 1, most: 3, time: 0, tick: 0, jobs: 0, lack: 0, pages: [], fresh: new Set(), queue: [], houses: new Map(), asks: new Map(), aim: null, here: null, force: null, path: null, ready: Promise.resolve(), dug: { k: '', x: 0, z: 0 }, light, openings: { tell() {} }, close: { whole: () => true, there: () => true, join() {}, leave() {}, nets: { set() {} } }, hinges: { open: (i, d) => DOORS[d][2] }, stock: { loading: 0, near: () => [0, 1], known: () => null, rec: () => ({ y: 0, area: 100, h: 3 }), ball: i => BALLS[i], at: (x, z, far) => BOXES.findIndex(([a, b, c, d]) => Math.hypot(Math.max(a - x, 0, x - c), Math.max(b - z, 0, z - d)) < far), whole: () => true, panes: (i, k, away) => away || !stuck } });
  I.gloomy = r => !r.wins.length; I.burn = () => {}; const put = I.put; I.put = function (p, c) { const new_ = p.r.slot < 0, done = put.call(this, p, c); if (done && new_) order.push(p.r.i + ':' + p.r.id); return done; };
  I.helpers = [I.hire(), I.hire()]; const step = async (n = 1) => { for (let i = 0; i < n; i++) { I.time += 0.1; I.plan(I.engine.camera.position); I.take(I.engine.camera.position, 1e9); I.ripen(); light.update(); await pause(1.5); } }; return { I, light, order, step };
}
const WAY = [[6, 1.5, -6], [6, 1.5, 2], [6, 1.5, 6], [6, 1.5, 10]], said = []; console.warn = (...a) => said.push(a.join(' '));
try {
  for (const sun of [false, true]) {
    const { I, light, order, step } = city({ sun }); await step(60); assert.equal(light.free.length, 0, 'the house next door has taken every place'); assert.ok(order.every(o => o[0] === '1')); order.length = 0;
    assert.equal(await I.along(WAY, { most: 8000 }), true); assert.equal(said.length, 0, said[0]); const h = I.houses.get(0), film = [...h.rooms.values()].filter(r => r.film).map(r => r.id);
    // through three rooms; what one sees from there through one open door, and through a second one that is close; what lies behind the windows the lens passes outside
    assert.deepEqual(film, [0, 1, 2, 3, 5, 6, 7, 9, 13]); for (const id of film) { const r = h.rooms.get(id); assert.ok(r.live && light.lit[r.slot] && r.parts[0].lod === 0, `room ${id}`); } assert.ok(h.sides[0].open && !h.sides[2].open);
    assert.deepEqual(order.filter(o => o[0] === '0').map(o => +o.slice(2)).sort((a, b) => a - b), film, 'nothing the lens does not see has taken a place'); assert.ok(I.path.shy.has(1) && !I.houses.get(1)?.sides.some(s => s.open)); assert.ok(I.there());
    // Lamps of the dim rooms of a home the film goes through burn before the lens comes in, while it is there and after it has gone out again, none goes on or out because of it; the house next door has nothing to do with it.
    const burning = at => { I.guest({ x: at[0], y: at[1], z: at[2] }); return [0, 1].map(i => [...I.houses.get(i)?.rooms?.values() ?? []].filter(r => r.guest).map(r => r.id).join()); }, out = burning([6, 1.5, -6]), lit = [...h.rooms.values()].filter(r => !r.wins.length).map(r => r.id).join(); assert.deepEqual(out, [lit, '']); assert.equal(I.here, null); for (const at of [[6, 1.5, 2], [6, 1.5, 6], [6, 1.5, -9]]) assert.deepEqual(burning(at), out, 'a lamp goes on or out with the lens');
    // The film is over: the neighbour comes back.
    await I.along(null); assert.deepEqual(burning([6, 1.5, -6]), ['', ''], 'lamps go on burning for a film that is over'); I.engine.camera.position = { x: 106, y: 1.6, z: -9 }; await step(80); assert.ok(I.houses.get(1).sides[0].open);
  }
  { // A room that cannot be built is no reason to wait.
    const { I, step } = city({ broken: ['0:6'] }); console.error = () => {}; await step(20); assert.equal(await I.along(WAY, { most: 8000 }), true); console.error = error; assert.equal(said.length, 0); assert.ok(I.houses.get(0).rooms.get(6).dead); }
  { // The house next door keeps its places: nothing gets on, and after two seconds the film goes on, with one line in the console.
    const { I, step } = city({ stuck: true }); await step(60); const t0 = performance.now(); assert.equal(await I.along(WAY, { most: 20000 }), true); const t = performance.now() - t0; assert.ok(t > 1900 && t < 9000, `${t} ms`); assert.equal(said.length, 1); assert.match(said[0], /room 1 \(room1\) of house 0: /); assert.ok(I.there()); await step(5); assert.ok(I.there()); assert.equal(said.length, 1); said.length = 0; }
  { // A helper that never answers: it is said to be under way, so the wait is longer, but not for ever.
    const { I, step } = city({ dumb: ['0:5'] }); I.path = null; const done = I.along(WAY, { most: 1500 }); assert.equal(await done, false); let now = performance.now(); assert.equal(I.there(now), false); assert.equal(I.there(now += 5000), false); assert.equal(I.there(now += 16000), true); assert.equal(said.length, 1); assert.match(said[0], /room 5/); await step(1); }
  { // A lens that comes down a front one metre outside and never goes in: the house belongs to its way, with the rooms behind the windows it passes. One that passes 8 m away has nothing to wait for.
    const { I, step } = city(); await step(5); const done = I.along([[102, 4, -1], [102, 1.5, -1]], { most: 8000 }); assert.deepEqual([...I.path.houses], [1], 'a way outside a window has no house'); assert.equal(I.there(), false); assert.equal(await done, true); const h = I.houses.get(1), film = [...h.rooms.values()].filter(r => r.film); assert.ok(film.length >= 4 && film.every(r => r.live) && [0, 1, 2].every(k => h.rooms.get(k).parts[0].lod === 0)); assert.ok(h.sides[0].open); I.along([[102, 4, -8], [102, 1.5, -8]]); assert.equal(I.path.houses.size, 0); I.along(null); }
  { // The rooms stand already, but as for somebody 34 m away: that is not enough for a lens in the middle of them, and the first answer has to say so.
    const { I, step } = city(); I.engine.camera.position = { x: 106, y: 1.5, z: -34 }; await step(60); const h = I.houses.get(1), r = h.rooms.get(1); assert.ok(r.live && [...h.rooms.values()].every(o => o.parts[0].lod === 2), 'they stand coarse'); const done = I.along([[106, 1.5, 1], [106, 1.5, 3]], { most: 8000 }); assert.equal(I.there(), false, 'coarse rooms pass for finished ones'); assert.equal(await done, true); assert.equal(r.parts[0].lod, 0, 'the way was ready with a coarse room'); assert.ok(I.there());
    // One of them is to be drawn anew, because a window has been opened. As long as the old one stands it is not ready: not while the new one is awaited, not while it lies in the queue.
    r.aired = '18:1:1:0'; assert.equal(I.there(), false); I.plan(I.engine.camera.position); assert.equal(I.there(), false); await pause(30); assert.ok(I.queue.some(q => q[0] === r.parts[0])); assert.equal(I.there(), false, 'a drawing in the queue passes for the room'); I.take(I.engine.camera.position, 1e9); assert.ok(I.there()); }
  console.log('The way of a film: its rooms first, places given up for it, no waiting in vain: passed.');
} finally { console.warn = warn; console.error = error; if (saved === undefined) delete globalThis.Worker; else globalThis.Worker = saved; }
