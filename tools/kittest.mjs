// node tools/kittest.mjs — growing a crowd's prop buffers during a frame.
import assert from 'node:assert/strict';
import * as THREE from 'three';
import { Kit } from '../src/world/assets/folk/act/kit.js';

const camera = new THREE.PerspectiveCamera(70, 1, .1, 80);
const light = new THREE.OrthographicCamera(-10, 10, 10, -10, .1, 80);
for (const c of [camera, light]) c.updateMatrixWorld();
const engine = {
  camera, shadows: { cams: [light] }, opaque: new THREE.Scene(), casters: new THREE.Scene(),
  r: { extensions: { has: () => false }, getContext: () => ({}) },
};
const draw = { out: new Float32Array(12), list: [] }, kit = new Kit(engine, { draw });
const ids = Object.keys(kit.num).slice(1, 3);
const people = Array.from({ length: 260 }, (_, i) => ({
  far: 6, place: [(i % 20 - 10) / 8, 0, -5 - Math.floor(i / 20) / 8, 1, 0],
  count: 2, items: ids.map((id, j) => ({
    id, bone: -1, tint: [j, .5, 1], was: new Float32Array(12), seen: -9,
    m: Float32Array.of(1, 0, 0, 0, 0, 1, 0, j, 0, 0, 1, 0),
  })),
}));

// The first people in the list have already moved when a late arrival
// makes the table grow. Their current and previous positions both matter.
for (const count of [120, 128, 129, 256, 260, 25, 260]) {
  draw.list = people.slice(0, count);
  for (const p of draw.list) p.place[0] += 1 / 64;
  const prior = kit.data.uniform.value, capacity = kit.room;
  let released = 0;
  prior.addEventListener('dispose', () => released++);
  kit.flush();
  kit.main();
  kit.shadow(light, camera.position);
  assert.equal(kit.n, 2 * count);
  for (const g of [kit.view, ...kit.casts]) {
    assert.equal(g.k, kit.n);
    assert.equal(g.own.tCopy.value, kit.data.uniform.value);
  }
  assert.equal(released, Number(kit.n > capacity));
  assert.equal(prior !== kit.data.uniform.value, kit.n > capacity);
  const a = kit.data.a;
  for (let i = 0; i < kit.n; i++) {
    const person = draw.list[i >> 1], j = i % 2, o = i * 32;
    assert.equal(kit.part[i], kit.num[ids[j]]);
    assert(kit.far[i] > 0 && kit.see[i]);
    assert.equal(a[o + 3], person.place[0]);
    assert.equal(a[o + 7], j);
    assert.equal(a[o + 12], j);
    assert.equal(a[o + 13], .5);
    assert.equal(a[o + 19], person.previous ?? person.place[0]);
    if (j) person.previous = person.place[0];
  }
  for (let i = count; i < people.length; i++) delete people[i].previous;
}
console.log('Hand props retain both poses, colours and visibility as the main and shadow draws grow.');
