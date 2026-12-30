// node tools/grounddrawtest.mjs — first visit, ordinary return and shader recording.
import assert from 'node:assert/strict';
import * as THREE from 'three';
import { Engine } from '../src/engine/renderer.js';
import { softened, spend } from '../src/engine/batch.js';
import { drafts } from '../src/engine/drafts.js';
import { openFar, terrainMaterial } from '../src/world/city.js';
import { buildStreets, groundMaterial } from '../src/world/streets.js';

// The compiler finishes when its fence fires. Count actual extra draws,
// including the mesh, part and fade table the renderer received.
const gl = { fenceSync() {}, flush() {}, getSyncParameter() { return this.SIGNALED; }, SIGNALED: 1, deleteSync() {} };
const extra = [], r = { domElement: new EventTarget(), getContext: () => gl, compile: () => [], setRenderTarget() {}, render() {}, renderBufferDirect(...args) { extra.push(args); } };
const engine = { r, sets: [] };
const plain = m => {
  assert.equal(m.defines.LITE, undefined);
  assert.equal(Object.hasOwn(m, 'onBeforeRender'), false);
  assert.equal(m.userData.other, undefined);
};
const passages = m => [m.vertexShader, m.fragmentShader];
let final;
for (const visit of ['first', 'return', 'record']) {
  if (visit !== 'return') drafts.begin();
  const ground = groundMaterial(engine, {}), turn = softened(ground);
  const programs = [ground.main, turn.main], shadows = [ground.shadow, turn.shadow];
  shadows.forEach(plain);
  if (visit === 'return') {
    programs.forEach(plain);
    assert.deepEqual(programs.map(passages), final);
    assert.equal(ground.early?.size ?? 0, 0);
    continue;
  }
  assert(ground.early.has(turn.main));
  assert.deepEqual(passages(ground.main), passages(turn.main));
  const shown = ground.main.uniforms.tTurn.value;
  assert.notEqual(ground.main.uniforms.tTurn, turn.main.uniforms.tTurn);
  assert.equal(shown.image.data.length, 4096);
  assert(shown.image.data.every(b => b === 255));
  let freed = 0;
  shown.addEventListener('dispose', () => freed++);
  const seen = new Set(), released = [];
  for (const m of programs) {
    assert.equal(m.defines.LITE, 2);
    for (let i = 0; i < 2; i++) {
      const scene = {}, camera = {}, geometry = {}, mesh = {}, group = {};
      if (m === turn.main) m.uniforms.tTurn.value = { i };
      m.onBeforeRender(r, scene, camera, geometry, mesh, group);
      assert.equal(extra.length, 1);
      const [a, b, c, road, d, e] = extra.pop();
      assert(a === camera && b === scene && c === geometry && d === mesh && e === group);
      assert.equal(road.defines.LITE, 1);
      assert.equal(road.uniforms, m.uniforms);
      assert(road.uniformsNeedUpdate && ground.early.has(road));
      road.uniformsNeedUpdate = false;
      if (!seen.has(road)) road.addEventListener('dispose', () => released.push(road));
      seen.add(road);
    }
  }
  assert.equal(seen.size, 2);
  const full = drafts.finish(engine, visit === 'record');
  assert.equal(released.length, 0);
  assert.equal(freed, 0);
  const lost = visit === 'first';
  if (lost) r.domElement.dispatchEvent(new Event('webglcontextlost'));
  assert.equal(freed, lost ? 1 : 0);
  await full;
  r.domElement.dispatchEvent(new Event('webglcontextlost'));
  assert.equal(freed, lost ? 2 : 1);
  assert.equal(ground.main.uniforms.tTurn, undefined);
  assert.notDeepEqual(passages(ground.main), passages(turn.main));
  final ??= programs.map(passages);
  assert.deepEqual(programs.map(passages), final);
  assert.deepEqual(programs.map(m => passages(m.userData.whole)), final);
  assert.equal(ground.main.uniforms.uFull.value, visit === 'record' ? 1 : 0);
  assert.equal(ground.early.size, 0);
  assert.equal(released.length, 2);
  assert.equal(new Set(released).size, 2);
  [...programs, ...shadows].forEach(plain);
}
await Promise.all(engine.baking);
console.log('Road and pavement share each visible mesh and fade table. One shadow. Both temporary programs released.');

// Ground jobs can let go of the worker result before the renderer visits it.
// The attributes and the texture still need their own bytes until each upload.
// On the second visit the road field turns up after the meshes were sent.
const triangle = x => ({
  position: Float32Array.of(x, 0, 0, 1, 0, 0, 0, 0, 1), normal: new Int8Array(12),
  aG: new Float32Array(12), aT: new Uint8Array(12), index: Uint16Array.of(0, 1, 2),
  start: Uint32Array.of(0), count: Uint32Array.of(3), ball: Float32Array.of(0, 0, 0, 4),
});
for (const late of [false, true]) {
  const opaque = new THREE.Scene(), casters = new THREE.Scene(), received = [];
  let uploads = 0;
  const e = { r: { ...r, getRenderTarget: () => null }, sets: [], opaque, casters, scenes: [opaque, casters] };
  // One marked crossing in the first cell. The southern road rows can still
  // be needed after the tone pixels in the same buffer have been uploaded.
  const bytes = Uint8Array.of(101, 7, 9), south = bytes.subarray(1);
  openFar({ tone: { W: 1, H: 1, x0: 0, z0: 0 }, data: {
    tone: { array: bytes.subarray(0, 1) }, south: { array: south },
    cq: { array: [8, 8] }, ca: { array: [0, 1024] }, cr: { array: [2, 2] }, ch: { array: [50] }, ck: { array: [1] },
  } });
  const surface = terrainMaterial(e, { vert: '', hole: '', uniforms: {} }).main;
  const { tRoads: roads, tTones, tCell } = surface.uniforms;
  opaque.add(new THREE.Mesh(new THREE.PlaneGeometry(), surface));
  buildStreets(e, { ...triangle(2), up: triangle(3) }, { median: [[0, 0, 0], [2, 0, 2]] }, { data: { tone: { array: Uint8Array.of(127) } }, W: 1, H: 1 });
  const road = spend(new THREE.DataTexture(new Uint8Array(2), 1, 1, THREE.RGFormat));
  if (!late) road.image.data.set(south);
  road.needsUpdate = true;
  roads.value = late ? null : road;
  e.r.initTexture = t => {
    if (t === road) assert.deepEqual([...t.image.data], [7, 9]);
    else if (t === tTones.value) assert.deepEqual([...t.image.data], [101]);
    else if (t === tCell.value) assert.equal(new Uint16Array(t.image.data.buffer)[0], 1);
    else return;
    t.onUpdate(t);
    assert.equal(t.image.data, null);
  };
  e.r.render = scene => {
    for (const { name, geometry: g } of scene.children) if (name === 'ground' || name === 'ground walls') {
      received.push(g.attributes.position.array[0]);
      for (const a of [g.index, ...Object.values(g.attributes)]) {
        uploads++;
        const size = a.array.BYTES_PER_ELEMENT;
        a.onUploadCallback();
        assert.equal(a.elementSize, size);
        assert.equal(a.array, null);
      }
    }
  };
  Engine.prototype.send.call(e);
  assert.equal(road.image.data !== null, late);
  assert.equal(tTones.value.image.data, null);
  assert.equal(tCell.value.image.data, null);
  if (late) road.image.data.set(south);
  roads.value = road;
  Engine.prototype.send.call(e);
  Engine.prototype.send.call(e);
  assert.equal(road.image.data, null);
  assert.deepEqual(received.sort(), [2, 3]);
  assert.equal(uploads, 10);
  roads.value = tTones.value = tCell.value = null;
}
console.log('Ground and walls upload once. Late road fields still reach previously drawn surfaces.');
