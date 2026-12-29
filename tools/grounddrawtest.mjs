// node tools/grounddrawtest.mjs — first visit, ordinary return and shader recording.
import assert from 'node:assert/strict';
import { softened } from '../src/engine/batch.js';
import { drafts } from '../src/engine/drafts.js';
import { groundMaterial } from '../src/world/streets.js';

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
