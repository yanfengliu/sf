// node tools/bake/interiors/check-airing.mjs
// Windows that are opened and shut while the camera comes and goes (airing.js, plan(), got() and take() in index.js), without a browser. The helper here answers only when it is told to, so that every order of events can be tried: whatever happens in between, in the end the room has to stand as was said last.
import assert from 'node:assert/strict';
import { Airing } from '../../../src/world/interiors/airing.js';
import { TABLE } from '../../../src/world/interiors/cell.js';
import { Interiors } from '../../../src/world/interiors/index.js';
import { Light } from '../../../src/world/interiors/light.js';

const saved = globalThis.Worker, BALL = [2, 1.5, 2, 3];
// One house with one room of 4 x 4 m and two windows in its north wall, numbers 18 and 19.
const ROOM = { id: 0, name: 'kitchen', use: 'room', y: 0, h: 3, loops: [[[0, 0], [4, 0], [4, 4], [0, 4]]], wins: [18, 19].map((no, i) => [1 + i * 2, 1.5, 0, 0, -1, 0, no, 1.2, 200, 1]), parts: [[...BALL]], home: 0 };
function city() {
  const mail = []; let air = []; globalThis.Worker = class { postMessage(m) { if (m.air) { air = m.air; return; } if (!m.drop) mail.push([this, m, air]); } };
  // A helper draws a room with the windows it knew to be open when its turn came: that is when it was asked, because messages come in order.
  const answer = () => { const [w, m, open] = mail.shift(); w.onmessage({ data: m.r ? { i: 0, rooms: [structuredClone(ROOM)] } : { i: 0, id: 0, lod: m.lod, part: 0, c: { lod: m.lod, n: 1, sets: [], ball: BALL, table: new Float32Array(TABLE.W * 4), doors: [], ways: [], shuts: [], lamps: 0, screen: false, hung: [], air: open.map(a => a.join(':')).join(' '), glass: [], lampSeen: [], opaque: [], nets: [] } } }); };
  const n = 4, light = Object.assign(Object.create(Light.prototype), { data: new Float32Array(TABLE.W * n * 4), goal: new Map(), free: [0, 1, 2, 3], age: new Uint16Array(n), rounds: new Uint16Array(n), lit: new Uint8Array(n), seen: new Uint8Array(n), stirred: new Uint16Array(n), live: [], ahead: new Set(), first: -1, at: 0, rows: 0 }); for (const k of ['line', 'wipe', 'link', 'stack', 'way', 'lamp', 'glass', 'stir']) light[k] = () => {};
  const eye = { x: 2, y: 1.5, z: -3 }, I = Object.assign(Object.create(Interiors.prototype), { engine: { camera: { position: eye }, sky: { sun: { x: 0.3, y: 0.5, z: 0.2 } } }, range: [9, 25, 56], zoom: 1, most: 3, time: 0, tick: 0, jobs: 0, lack: 0, pages: [], fresh: new Set(), queue: [], houses: new Map(), asks: new Map(), aim: null, here: null, force: null, path: null, ready: Promise.resolve(), dug: { k: '', x: 0, z: 0 }, light, close: { whole: () => true, there: () => true, join() {}, leave() {}, nets: { set() {} } }, hinges: { open: () => 0 }, stock: { loading: 0, near: () => [0], known: () => null, rec: () => ({ y: 0, area: 100, h: 3 }), ball: () => BALL, at: () => 0, whole: () => true, panes: () => true } });
  I.openings = new Airing(I); I.helpers = [I.hire()]; const step = (z = eye.z) => { eye.z = z; I.time += 0.1; I.plan(eye); I.take(eye, 1e9); I.ripen(); }, rest = () => { for (let k = 0; k < 12; k++) { step(); while (mail.length) answer(); } };
  step(); answer(); rest(); const h = I.houses.get(0), r = h.rooms.get(0), p = r.parts[0]; assert.equal(p.lod, 0); assert.equal(r.air, ''); return { I, r, p, mail, answer, step, rest };
}
try {
  { // Shut from afar, back before the drawing for that distance has come: it is thrown away, and must not be the last word.
    const { I, r, p, mail, answer, step, rest } = city(); I.openings.set(0, 18); rest(); assert.equal(r.air, '18:1:1:0'); assert.equal(p.lod, 0);
    I.openings.clear(0); step(-15); assert.equal(mail.length, 1); assert.equal(mail[0][1].lod, 1); eyeBack(step); answer(); rest(); assert.equal(r.air, '', 'the window that was shut stands open'); assert.equal(p.lod, 0); assert.ok(!I.old(p)); assert.equal(I.queue.length + mail.length, 0); }
  { // Shut while the drawing with the open window is still being made.
    const { I, r, mail, answer, step, rest } = city(); I.openings.set(0, 18); step(); assert.equal(mail.length, 1); I.openings.clear(0); answer(); step(); assert.equal(r.air, ''); rest(); assert.equal(r.air, ''); assert.equal(I.queue.length + mail.length, 0); }
  { // Shut while the finished drawing waits in the queue.
    const { I, r, mail, answer, step, rest } = city(); I.openings.set(0, 18); step(); answer(); assert.equal(I.queue.length, 1); I.openings.clear(0); assert.equal(I.queue.length, 0); rest(); assert.equal(r.air, ''); }
  { // Asked for in every picture, as by a film: made once. When somebody else shuts it meanwhile, it stands open again.
    const { I, r, mail, answer, step, rest } = city(), say = () => I.openings.set(0, 18, 1, { lift: 0.5, up: 1003 }); say(); step(); assert.equal(mail.length, 1); answer(); for (let k = 0; k < 12; k++) { say(); step(); } assert.equal(r.air, '18:1:0.5:11'); assert.equal(mail.length, 0, 'a room is made anew though nothing has changed');
    I.openings.clear(0); for (let k = 0; k < 12; k++) { say(); step(); while (mail.length) answer(); } assert.equal(r.air, '18:1:0.5:11', 'the window stays shut that a film asks for in every picture'); I.openings.clear(0); rest(); assert.equal(r.air, ''); }
  { // Opened and shut before anybody has moved: nothing to do.
    const { I, mail, step } = city(); I.openings.set(0, 18).clear(0); step(); assert.equal(mail.length, 0, 'a room is made anew for nothing'); }
  { // A second window is opened while the first is on its way.
    const { I, r, answer, step, rest } = city(); I.openings.set(0, 18); step(); I.openings.set(0, 19, 0.5); answer(); rest(); assert.equal(r.air, '18:1:1:0 19:0.5:1:0'); }
  { // A window named by a place: shut again under the same place, whether it is written as an object or as a list.
    const { I, r, rest } = city(), p = { x: 3, y: 1.5, z: 0 }; I.openings.set(0, p); rest(); assert.equal(r.air, '19:1:1:0'); I.openings.clear(0, p); rest(); assert.equal(r.air, '', 'a window named by a place cannot be shut'); I.openings.set(0, [3, 1.5, 0]).clear(0, p); assert.equal(I.openings.wishes.get(0).size, 0); }
  console.log('Windows opened and shut in every order: passed.');
} finally { if (saved === undefined) delete globalThis.Worker; else globalThis.Worker = saved; }
function eyeBack(step) { step(-3); }
