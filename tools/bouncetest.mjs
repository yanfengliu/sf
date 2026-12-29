// node tools/bouncetest.mjs — check the temporary roof targets and the precision of the tree pass.
import assert from 'node:assert/strict';
import * as THREE from 'three';
import { Water } from '../src/world/water.js';
import { Bounce } from '../src/engine/bounce.js';

const opaque = new THREE.Scene(), tree = new THREE.Mesh(), house = new THREE.Mesh();
opaque.add(house, tree);
let target;
const draws = [], r = {
  domElement: new EventTarget(),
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

// An 8 m strip of harbour. Read the northern rows, keeping the dry pier,
// shoal and deep water distinct even though the latter two have the same roof.
const harbour = { ready: true, box: [0, 0, 8, 510], size: [8, 510], top: b.top };
const water = Object.create(Water.prototype); water.e = engine;
water.shelter = (box, res, ...rest) => Water.prototype.shelter.call(water, res === 10 ? [-9000, -3590, -8940, -3530] : box, res, ...rest);
let fill = false;
r.readRenderTargetPixels = (top, x, y, w, h, a) => {
  assert.equal(top, harbour.top);
  assert.deepEqual([x, y, w, h], [0, 30, 8, 480]);
  assert(a instanceof Uint16Array);
  if (!fill) return;
  for (let j = 0; j < h; j++) for (let i = 0; i < w; i++) {
    const raw = (j > 400 ? [-9, 0.25, 1.75, -1e4] : [2.75, -1, 0.5, -1e4])[i >> 1];
    a.set([max(0.95, raw), 12, raw, 1].map(THREE.DataUtils.toHalfFloat), 4 * (j * w + i));
  }
};
const ground = x => x < -8965 ? 8 : -1;
assert.deepEqual(water.survey(ground, harbour), water.survey(ground, null));
fill = true;
const [, fine] = water.survey(ground, harbour), a = fine.data.a.array, south = 4 * fine.W * (fine.H - 1);
assert.deepEqual([fine.W, fine.H], [4, 235]);
assert.deepEqual([a[2], a[6], a[10], a[14]], [255, 89, 0, 255]);
assert.deepEqual([a[south + 2], a[south + 6], a[south + 10]], [0, 248, 57]);
assert(a[8] === 0 && a[south] === 0 && a[4] && a[south + 8]);
console.log('Harbour depths, shelter and missing picture checked');

// Probe slices still see the previous completed lighting. Only the last pass
// writes that volume, after reading the three separate working textures.
engine.plain = { uSun: { value: new THREE.Vector3(0, 1, 0) }, uSunCol: { value: new THREE.Vector3(1, 1, 1) }, uSH: { value: [new THREE.Vector3()] } };
b.job = { step: 0 };
for (let step = 0; b.job; step++) {
  assert(step < 100);
  b.advance();
  if (draws.at(-1)[0] !== b.pDone.scene) continue;
  assert.deepEqual([b.u.tP0.value, b.u.tP1.value, b.u.tP2.value], b.vol.textures);
  const d = b.pDone.uniforms;
  assert.deepEqual([d.tA.value, d.tB.value, d.tC.value], b.work.textures);
}
const writes = scene => draws.filter(d => d[0] === scene).map(d => d[1]);
assert.notEqual(b.vol, b.work);
assert.equal(writes(b.pDone.scene).length, 3);
assert(writes(b.pDone.scene).every(v => v === b.vol));
assert(writes(b.pProbe.scene).every(v => v === b.work));
console.log('All three lighting passes reuse one completed volume');

// The same map check protects the prepared maps and the decoded file.
const maps = water.survey(ground, harbour);
assert.equal(water.shelterIssue(maps), null);
const saved = maps.map((m, i) => ({ ...m, name: i ? 'harbour' : 'shore' }));
assert.equal(water.shelterIssue(saved), null);
for (const m of [null, [maps[0]], saved.slice().reverse(), [maps[0], { ...fine, H: 1 }], [maps[0], { ...fine, res: 0 }], [maps[0], { ...fine, data: {} }]]) assert(water.shelterIssue(m));
const flat = structuredClone(maps);
for (let i = 2; i < a.length; i += 4) flat[1].data.a.array[i] = 121;
assert.match(water.shelterIssue(flat), /depth/);
let disposed = 0;
b.top.addEventListener('dispose', () => disposed++);
for (const [sheltered, changes] of [[true, 1], [true, 1], [false, 2], [false, 2]]) {
  b.photograph(new Set([tree]), undefined, false, undefined, sheltered);
  assert.equal(b.top.texture.format, sheltered ? THREE.RGFormat : THREE.RGBAFormat);
  assert.equal(b.u.tTop.value, b.top.texture);
  assert.equal(disposed, changes);
  assert.equal(water.survey(ground, harbour).length, sheltered ? 1 : 2);
}
r.domElement.dispatchEvent(new Event('webglcontextlost'));
assert.equal(disposed, 3);
console.log('Compact and survey height pictures, map validation and repeated use checked');
