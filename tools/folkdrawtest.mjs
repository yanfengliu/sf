// node tools/folkdrawtest.mjs — the playable person uses one row until a cast joins in.
import assert from 'node:assert/strict';
import * as THREE from 'three';
import { FolkDraw } from '../src/world/assets/folk/draw.js';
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
      assert.equal(o.draws[i * 8], Math.floor(i / per));
      assert.equal(o.draws[i * 8 + 2], i % per ? v.k : thing.k);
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
assert.equal(draw.mesh.main.draws.length, 3 * 8);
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
