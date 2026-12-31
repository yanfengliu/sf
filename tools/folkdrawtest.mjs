// node tools/folkdrawtest.mjs — the playable person uses one row until a cast joins in, and everybody brings the light of the room they are in.
import assert from 'node:assert/strict';
import * as THREE from 'three';
import { FolkDraw, DRAW } from '../src/world/assets/folk/draw.js';
import { Crowd } from '../src/world/assets/folk/crowd.js';
import { Kit } from '../src/world/assets/folk/act/kit.js';
import { ROW } from '../src/world/assets/folk/pose.js';

const gl = { fenceSync() {}, flush() {}, getSyncParameter: () => 1, SIGNALED: 1, deleteSync() {} };
const camera = new THREE.PerspectiveCamera(58, 1.6, .1, 100);
const light = new THREE.OrthographicCamera(-11, 11, 11, -11, .1, 100);
const engine = {
  frameNo: 1, camera, opaque: new THREE.Scene(), casters: new THREE.Scene(),
  r: { domElement: new EventTarget(), compile: () => [], getContext: () => gl, extensions: { has: () => false } }
};
const draw = new FolkDraw(engine, { geo: new THREE.BufferGeometry(), small: {}, big: { groups: [] } });
const v = { k: 7, lods: [0, 1, 2, 3, 4].map(i => ({ start: i * 12, count: 6 })) };
const thing = { ...v, k: 8 };
const check = () => {
  draw.main(camera);
  draw.shadow(light, camera.position);
  for (const [pass, per] of [['main', 3], ['shadow', 2]]) {
    const o = draw.mesh[pass], u = o.material.uniforms;
    assert.equal(o._multiDrawCount, draw.list.length * per);
    assert.equal(o.visible, !!draw.list.length);
    assert.equal(u.tDraw.value.image.data, o.draws);
    assert.equal(u.tPose.value.image.data, draw.out);
    for (let i = 0; i < o._multiDrawCount; i++) {
      assert.equal(o.draws[i * DRAW], Math.floor(i / per));
      assert.equal(o.draws[i * DRAW + 2], i % per ? v.k : thing.k);
      assert.equal(o._multiDrawCounts[i], 6);
    }
  }
  assert.equal(draw.mat.main.uniforms.tPrev.value.image.data, draw.buf[draw.k ^ 1]);
};
const join = row => {
  draw.room(row + 1);
  draw.list.push({ row, v, thing, thingMode: 1, x: 0, y: 0, z: -5, H: 1.7, far: row ? 12.5 : 5.3, slot: row ? -1 : 0 });
  draw.out.fill(row + 1, row * ROW, (row + 1) * ROW);
  draw.fresh(row);
};

// A held object and both sides of a detail fade fit the single-person draw.
draw.begin();
join(0);
assert.equal(draw.out.length, ROW);
assert.equal(draw.tex[draw.k].image.height, 1);
assert.equal(draw.mesh.main.draws.length, 3 * DRAW);
check();
let lost = 0;
for (const t of [...draw.tex, draw.mesh.main.tex, draw.mesh.shadow.tex]) {
  t.addEventListener('dispose', () => lost++);
}
engine.r.domElement.dispatchEvent(new Event('webglcontextlost'));
assert.equal(lost, 4);
check();
draw.begin(); draw.out.fill(2);
check();
assert.equal(draw.mat.main.uniforms.tPrev.value.image.data[0], 1);

// A new actor joins between posing and drawing. Both pose buffers must
// follow the new textures. The player is already moving at this point.
for (const count of [2, 63, 64, 65, 129]) {
  const old = [...draw.tex, draw.mesh.main.tex, draw.mesh.shadow.tex];
  const capacity = draw.cap;
  let disposed = 0;
  for (const tex of old) tex.addEventListener('dispose', () => disposed++);
  while (draw.list.length < count) join(draw.list.length);
  assert.equal(disposed, count > capacity ? 4 : 0);
  check();
  assert.equal(draw.out[ROW - 1], 2);
  assert.equal(draw.buf[draw.k ^ 1][ROW - 1], 1);
  for (const a of draw.buf) assert.equal(a[count * ROW - 1], count);
}

// Walking out and coming back must never reuse the previous occupant's motion.
draw.list.length = 0;
draw.begin(); check();
join(0); check();
assert.equal(draw.buf[draw.k ^ 1][0], draw.out[0]);
console.log('Player pose, hand object, fade and shadow rows preserved through cast growth and re-entry.');

// Thirty people in thirty lit rooms, two outdoors and one who walks through a house with the camera.
const lit = Crowd.prototype.lit, near = (a, b) => a.forEach((v, i) => assert(Math.abs(v - b[i]) < 1e-6, `${a} is not ${b}`));
draw.list.length = 0; draw.begin();
for (let i = 0; i < 33; i++) join(i);
const room = i => [.01 * (i + 1), .02 * (i + 1), .5 / (i + 1)];
draw.list.slice(0, 30).forEach((p, i) => lit(p, i % 3 ? room(i) : new THREE.Vector3(...room(i))));
const told = () => { // light of every draw by the row it belongs to; null: outdoors
  draw.main(camera); const o = draw.mesh.main, by = new Map();
  for (let i = 0; i < o._multiDrawCount; i++) { const d = o.draws.subarray(i * DRAW, (i + 1) * DRAW), l = d[3] >= 2 ? [...d.subarray(8, 11)] : null; if (by.has(d[0])) assert.deepEqual(by.get(d[0]), l); else by.set(d[0], l); assert(Math.abs(d[3] % 2 - d[0] * .137 % 1) < 1e-5); }
  assert.equal(by.size, 33); return by;
};
let by = told(); for (let i = 0; i < 30; i++) near(by.get(i), room(i)); assert.equal(by.get(30), null); assert.equal(by.get(32), null);
draw.visitor.set(3, 2, 1, 32); by = told(); near(by.get(32), [3, 2, 1]); near(by.get(29), room(29));
lit(draw.list[4], null); lit(draw.list[5], [7, 8, 9]); draw.visitor.w = -1; by = told(); assert.equal(by.get(4), null); near(by.get(5), [7, 8, 9]); assert.equal(by.get(32), null);
for (const l of [[1, 2], [1, NaN, 1], [-1, 0, 0]]) assert.throws(() => lit(draw.list[0], l));
draw.shadow(light, camera.position); for (let i = 0; i < draw.mesh.shadow._multiDrawCount; i++) assert(draw.mesh.shadow.draws[i * DRAW + 3] < 2);

// What they hold stands in the same light.
const kit = new Kit(Object.assign(engine, { shadows: { cams: [light] } }), { draw }), thing2 = () => ({ id: 'cane', bone: -1, m: new Float32Array([1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1, 0]), was: new Float32Array(12), tint: [.2, .3, .4] });
for (const p of draw.list) Object.assign(p, { items: [thing2(), thing2()], count: 2, place: [p.x, 1, p.z, 1, 0], seed: 1 });
kit.flush(); assert.equal(kit.n, 66); for (let i = 0; i < 66; i++) { const o = i * 32, a = kit.data.a, l = draw.light(draw.list[i >> 1]); near([a[o + 12] % 2, a[o + 13], a[o + 14]], [.2, .3, .4]); assert.equal(a[o + 12] >= 2, !!l); if (l) near([...a.subarray(o + 28, o + 31)], l); }
console.log('Everybody and what they hold in the light of their own room, nobody outdoors in any.');
