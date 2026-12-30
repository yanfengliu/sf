// Loose copies can be assigned and removed in any order. Keep the same
// visible copies and fades as a scan of every reserved slot.
import assert from 'node:assert/strict';
import * as THREE from 'three';
import { LodSet } from '../src/world/assets.js';
import { WIDE } from '../src/engine/batch.js';

const camera = new THREE.PerspectiveCamera(50, 16 / 9, .02, 5000);
const shadow = new THREE.OrthographicCamera(-60, 60, 60, -60, .02, 1500);
const engine = {
  r: { extensions: { get: () => null, has: () => false }, getContext: () => ({}) },
  opaque: new THREE.Scene(), casters: new THREE.Scene(), shadows: { cams: [shadow, camera], size: 2048 }
};
const mat = { main: new THREE.MeshBasicMaterial(), shadow: new THREE.MeshBasicMaterial() };
const geo = new THREE.BoxGeometry(1, 1, 1), lods = [24, 96].map(far => ({ mat, geo, far }));
const none = new THREE.Matrix4().makeScale(0, 0, 0);
const pool = () => new LodSet(engine, lods, Array.from({ length: 512 }, () => ({ m: none })), { loose: true });
const a = pool(), b = pool(), live = new THREE.Matrix4().makeTranslation(2, 0, -22);
const sets = [a, b, new LodSet(engine, lods, [{ m: live }])];
const shelves = engine.sets[0];
shelves.flush();
const shelf = a.shelf;
assert.equal(shelf, b.shelf);
const describe = g => {
  const count = g._multiDrawCount, { width, data } = g.own.tList.value.image;
  assert(width >= Math.min(g.k, WIDE) && width <= WIDE);
  assert(data.length >= width + g.k);
  return [g.visible, g.num.slice(0, count), data.slice(0, count), data.slice(width, width + g.k)];
};
function check(limit, other) {
  const caps = sets.map(s => s.limit);
  assert.deepEqual(caps, [limit, other, 1]);
  for (const cam of [camera, shadow]) cam.updateMatrixWorld();
  for (const pass of [null, shadow, camera]) {
    const draw = () => {
      if (!pass) { shelves.main(camera); return describe(shelf.view); }
      shelves.shadow(pass, camera.position); return shelf.casts.map(describe);
    };
    const got = draw();
    for (const s of sets) s.limit = s.n;
    assert.deepEqual(draw(), got);
    sets.forEach((s, i) => s.limit = caps[i]);
  }
}
check(0, 0);
a.set(12, live); b.set(4, live); check(13, 5);
a.set(511, live); a.set(35, live); check(512, 5);
a.set(35, none); b.set(4, none); check(512, 0);
a.set(511, none); check(13, 0);
a.set(12, none); check(0, 0);
a.set(40, live); check(41, 0);
// A second shelf arrives later. A reused camera must refresh both lists every pass.
const late = new LodSet(engine, lods, [{ m: live }], { moving: true });
shelves.flush();
assert.notEqual(late.shelf, shelf);
for (const visible of [true, false, true]) {
  camera.rotation.y = visible ? 0 : Math.PI;
  camera.updateMatrixWorld();
  shelves.main(camera);
  for (const s of [shelf, late.shelf]) assert.equal(s.view.visible, visible);
  shelves.shadow(shadow, camera.position, 'moving');
  assert.equal(late.shelf.casts[0].visible, true);
  shelves.shadow(camera, camera.position);
  for (const s of [shelf, late.shelf]) assert.deepEqual(s.casts.map(g => g.visible), [false, visible]);
  shelves.shadow(new THREE.OrthographicCamera(), camera.position);
  for (const s of [shelf, late.shelf]) assert(s.casts.every(g => !g.visible));
}
console.log('Loose copies match a full scan for holes, reuse, fades and shadows');
