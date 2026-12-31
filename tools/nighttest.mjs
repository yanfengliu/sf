// node tools/nighttest.mjs
// The lights of the city after dark, without a browser: how street lamps share out their light, the cars from afar, the lamps of the cars that drive, and what gives light by day: nothing.
import assert from 'node:assert/strict'; import fs from 'node:fs'; import * as THREE from 'three';
import { unpack } from './bake/pack.mjs'; import { sampler } from '../src/world/town/record.js';
import { REACH, cellOf, isOld, spread } from '../src/engine/lamps.table.js'; import { SPREAD } from '../src/engine/lamps.near.js'; import { lamps } from '../src/world/things/lamps.job.js';
import { frame } from '../src/engine/materials.js';
const read = async f => unpack(fs.readFileSync(new URL('../public/world/' + f, import.meta.url))), same = (a, b) => a.length === b.length && a.every((v, i) => v === b[i]), said = [];

// ---- street lamps: page and helper share out the light alike, and a lamp is seen from a hill
{
  const S = (a, b, x) => { const t = Math.max(0, Math.min(1, (x - a) / (b - a))); return t * t * (3 - 2 * t); }, shader = new Function('smoothstep', 'mix', 'max', SPREAD.split('\n')[0].replace(/float spread\(int cls, float c, float q\)/, 'return (cls, c, q) =>'))(S, (a, b, t) => a + (b - a) * t, Math.max);
  for (let k = 0; k < 4; k++) for (let c = -1; c <= 1; c += 0.05) for (let q = -1; q <= 1; q += 0.25) assert(Math.abs(shader(k, c, q) - spread(k, c, q)) < 1e-9, `lamp manner ${k} differs between page and helper`);
  const LUX = 5.72 / 33400, one = await lamps({ kinds: ['lamp_concrete', 'lamp_globes'], posts: new Float32Array([100, 20, 100, 0, 0, 130, 20, 100, 0, 1]), houses: { n: 0, x0: 0, z0: 0 }, rings: new Float32Array(), ends: new Uint32Array() }), cd = c => one.head[4] / LUX * spread(0, c, 1);
  assert.equal(one.n, 4); assert(cd(0.7) > 1200 && cd(0.7) < 4000, 'an LED lamp lights its street'); assert(cd(0) > 60 && cd(0) < 260, 'and is seen from its own height'); assert(cd(-0.34) < cd(0) / 2, 'but hardly from above'); let sum = 0; for (let i = 0; i < 400; i++) for (let j = 0; j < 40; j++) sum += cd(1 - (i + 0.5) / 200) / spread(0, 1 - (i + 0.5) / 200, 1) * spread(0, 1 - (i + 0.5) / 200, Math.cos((j + 0.5) / 20 * Math.PI)); sum *= 4 * Math.PI / 16000; assert(Math.abs(sum / 9500 - 1) < 0.1, 'it gives the lumens it is said to have');
  let old = 0, first = 0, last = -9; for (let i = 0; i < 5000; i++) { const x = i * 7.3 - 9000, z = i * 3.1 - 3000, on = cellOf(x, z); first = Math.min(first, on); last = Math.max(last, on); old += isOld(x, z); } assert(first >= -4.4 && last <= -2.4 && last - first > 1.9, 'every lamp has its own moment, 2.4 to 4.4 degrees after sunset'); assert(old > 150 && old < 350, 'one in twenty is still orange'); assert(REACH < 64);
  said.push(`LED lamp: ${cd(0.7).toFixed(0)} cd onto the street, ${cd(0).toFixed(0)} level`);
}

// ---- cars from afar
{
  const { ROW, STEP, streamsOf } = await import('../src/world/things/night/streams.job.js'), { Streams, busy, split } = await import('../src/world/things/night/streams.js'), roads = await read('life/roads.bin'), [l] = await read('land.bin'), ground = sampler({ x0: l.x0, z0: l.z0, res: l.res, W: l.W, H: l.H, k: l.k, b: l.b, a: l.data.city.array }), A = streamsOf(roads, ground), B = streamsOf(roads, ground);
  assert(same(A.cars, B.cars) && same(A.way, B.way) && same(A.lanes, B.lanes), 'twice the same'); const n = A.lanes.length / 5; assert(A.n > 20000 && A.n < 60000, `${A.n} cars`); assert(n < 65536 && A.way.length % (ROW * 4) === 0);
  for (let i = 0; i < n; i++) { const [from, steps, L, laps, swing] = A.lanes.subarray(i * 5, i * 5 + 5); assert(from + steps < A.points && Math.abs(L / steps - STEP) < STEP / 2 && laps >= 1 && laps < 2 ** 20 && swing < L / 7, `lane ${i}`); } for (let i = 1; i < A.n; i++) assert(A.cars[i * 4 + 2] >= A.cars[i * 4 - 2], 'sorted by rank'); for (let i = 0; i < A.n; i++) assert(A.cars[i * 4] < n);
  for (const s of [0, 1, 43200.5, 86399.99]) { const [a, b] = split(s); assert(Number.isInteger(a) && a < 4096 && b >= 0 && b < 1 / 4096 && Math.abs((a / 4096 + b) * 86400 - s) < 1e-6); } let low = 9, top = 0, was = busy(0); for (let h = 0; h < 24; h += 0.05) { const b = busy(h); assert(Math.abs(b - was) < 0.05); was = b; low = Math.min(low, b); top = Math.max(top, b); } assert(low < 0.1 && top > 0.95);
  const mesh = { visible: true, geometry: { setDrawRange(a, m) { mesh.drawn = m; } } }, dusk = frame.uDusk.value, stub = { mesh, ready: true, n: A.n, u: Object.fromEntries('uPxW uShare uFrom uDayA uDayB'.split(' ').map(k => [k, { value: 0 }])), engine: { h: 1440, camera: new THREE.PerspectiveCamera(50, 16 / 9, 0.1, 30000) }, moment: () => 75600, from: () => 1000 };
  frame.uDusk.value = 5; Streams.prototype.prepare.call(stub); assert.equal(mesh.visible, false, 'no headlamps from afar by day'); frame.uDusk.value = -5; Streams.prototype.prepare.call(stub); assert(mesh.visible && mesh.drawn > 20000 && mesh.drawn <= A.n * 2); frame.uDusk.value = dusk; said.push(`${A.n} cars from afar on ${n} lanes, ${mesh.drawn / 2} of them at nine in the evening`);
}

// ---- cars that drive: nothing by day, the lamps of the end that is seen by night, and a soft hand-over to those from afar
{
  const { carLights, handAt, HAND } = await import('../src/world/things/headlights.js'), camera = new THREE.PerspectiveCamera(50, 16 / 9, 0.1, 30000); camera.updateMatrixWorld(); const engine = { camera }, cars = []; for (let i = 0; i < 800; i++) { const z = -20 - i * 1.5, back = i % 2 ? -1 : 1; cars.push([Float32Array.of(back, 0, 0, i % 7 * 3 - 9, 0, 1, 0, -2, 0, 0, back, z), i % 256 / 255, i % 5 ? 0 : 1]); }
  let beams = 0, discs = 0, out = 0; const B = { beam(...a) { beams++; assert(a.every(v => typeof v !== 'number' || Number.isFinite(v))); }, disc(...a) { discs++; if (Math.hypot(a[0], a[2]) > HAND[1]) out++; assert(a.slice(0, 9).every(Number.isFinite)); } }, shine = carLights(engine, f => { for (const [M, seed, brake] of cars) f('car', M, seed, brake); }, () => ({ front: [[0.66, 0.7, -2.1, 0.09], [0.5, 0.7, -2.1, 0.06]], rear: [[0.7, 0.85, 2.2, 0.08], [0.6, 0.85, 2.2, 0.05]] }));
  shine(B, 5); assert.equal(beams + discs, 0, 'no headlamps by day'); shine(B, -5); assert(discs > 1000 && discs < 4096, `${discs} discs`); assert(beams > 20 && beams < 384, `${beams} beams`); assert.equal(out, 0); said.push(`${cars.length} cars near: ${discs} discs, ${beams} beams`);
  for (const edge of [300, 700, 1100]) { const [a, b] = handAt(edge); assert(b <= edge && a < b); }
}
console.log('night:', said.join('; '));
