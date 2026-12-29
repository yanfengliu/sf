// A group can share a material with a casting group without casting itself.
import assert from 'node:assert/strict';
import * as THREE from 'three';
import { gMaterial } from '../src/engine/materials.js';
import { Tiles, turns } from '../src/engine/batch.js';

const geo = new THREE.PlaneGeometry(1, 1);
const group = { geo, start: [0], count: [6] };
for (const cast of [false, true]) {
  const mat = gMaterial({ name: 'deck', vert: 'void main() { gl_Position = vec4(0.); }', frag: 'void main() {}' });
  const calls = [], checks = [], gl = { fenceSync: () => ({}), flush() {}, getSyncParameter: () => 1, SIGNALED: 1, deleteSync() {} };
  const r = {
    getContext: () => gl, properties: new Map(),
    compile(scene) {
      const [mesh] = scene.children, m = mesh.material;
      calls.push(m);
      this.properties.set(m, { currentProgram: { isReady() { checks.push(m); return true; } } });
      return [m];
    },
  };
  const engine = { r, opaque: new THREE.Scene(), casters: new THREE.Scene() };
  const makeTiles = shadow => new Tiles(engine, mat, group, [0, 0, 0, 1], { blend: true, shadow }).soft;
  const a = makeTiles(cast), b = makeTiles(!cast), t = turns(engine);
  // A dissolving caster uses the same depth-only shadow sheet as a solid one.
  for (const m of [mat, mat.soft]) {
    assert(m.main.colorWrite);
    assert(!m.shadow.colorWrite);
    assert(!/\bout\s+vec4\s+\w+\s*;/.test(m.shadow.fragmentShader));
  }
  const expect = async (soft, shadow, open) => {
    calls.length = checks.length = 0;
    await open();
    await soft.opened;
    const want = shadow ? [mat.soft.main, mat.soft.shadow] : [mat.soft.main];
    assert.deepEqual(calls, want);
    assert.deepEqual([...checks].sort((a, b) => a.id - b.id), want);
    assert.deepEqual(soft.meshes.map(o => o.material), want);
    assert(soft.ready);
    for (const o of soft.meshes) assert.equal(o.parent, o.material === mat.soft.main ? engine.opaque : engine.casters);
  };
  await expect(a, cast, () => Promise.all([t.hurry(a), t.hurry(a)]));
  assert(!b.ready);
  await expect(b, !cast, () => t.open());
  // Once the global wait is over, additions start their own checks.
  for (const shadow of [cast, !cast]) {
    calls.length = checks.length = 0;
    const late = makeTiles(shadow);
    await t.hurry(late);
    assert.deepEqual(calls, shadow ? [mat.soft.main, mat.soft.shadow] : [mat.soft.main]);
    assert.equal(checks.length, calls.length);
  }
  for (const m of [mat.main, mat.shadow, mat.soft.main, mat.soft.shadow]) m.dispose();
}
geo.dispose();
console.log('Only actual fade programs linked for queued, rushed and late tiles, in both casting orders.');
