// node tools/bouncetest.mjs — check the temporary roof targets and the precision of the tree pass.
import assert from 'node:assert/strict';
import * as THREE from 'three';
import { Bounce } from '../src/engine/bounce.js';

const opaque = new THREE.Scene(), tree = new THREE.Mesh(), house = new THREE.Mesh();
opaque.add(house, tree);
let target;
const draws = [], r = {
  setRenderTarget(t) { target = t; }, setClearColor() {}, clear() {},
  render(scene) { draws.push([scene, target, house.visible, tree.visible]); },
};
const engine = { r, opaque, skyU: { uSun: {} }, sets: [], settle() {}, afar: { levels: [{ h: {} }, { h: {} }] } };
const b = new Bounce(engine, { box: [0, 0, 1040, 1320] });
b.relight = () => {};
b.photograph(new Set([tree]));
const [[, gb], [, tmp]] = draws;
assert.deepEqual(draws.map(d => d[0]), [opaque, b.pTop.scene, b.pTopC.scene, opaque, b.pTop.scene]);
assert.deepEqual(draws.map(d => d[1]), [gb, tmp, b.topC, gb, b.top]);
assert.deepEqual([draws[0].slice(2), draws[3].slice(2)], [[true, false], [false, true]]);
assert(house.visible && tree.visible && !target);
assert.equal(b.pTopC.uniforms.tG.value, gb.texture);
assert.equal(b.pTop.uniforms.tOld.value, tmp.texture);
assert.equal(gb.texture.internalFormat, 'R32UI');
assert.equal(gb.texture.format, THREE.RedIntegerFormat);
assert.equal(tmp.texture.format, THREE.RedFormat);
assert.equal(tmp.texture.type, THREE.HalfFloatType);
assert.equal(b.top.texture.type, THREE.HalfFloatType);
assert.equal(b.top.texture.format, THREE.RGBAFormat);

// The old pass kept both unclamped height and max(height, 0.95) at full precision.
// Cross the clamp and half-precision boundaries with roofs and crowns on either side.
const half = Math.f16round, max = Math.max, sea = Math.fround(0.95);
let pairs = 0;
for (const y of [-1e4, -50, 0, 0.94999, sea, 0.95001, ...Array.from({ length: 8193 }, (_, i) => 280 * i / 8192 - 50)]) {
  const raw = Math.fround(y), roof = max(raw, sea), stored = half(raw), clamped = max(stored, sea);
  assert.equal(half(clamped), half(roof));
  assert.equal(half(stored), half(raw));
  for (const crown of [-1e4, sea, raw, stored, raw - 0.01, raw + 0.01, 230]) {
    assert.equal(half(max(Math.fround(crown), clamped)), half(max(Math.fround(crown), roof)));
    pairs++;
  }
}
console.log('Roof and tree passes checked', b.size, pairs, 'height pairs');
