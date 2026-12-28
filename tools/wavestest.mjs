// Four tiles use one wave program and independent phase vectors. Check every tap and both whitecap targets.
import assert from 'node:assert/strict';
import * as THREE from 'three';
import { Water } from '../src/world/water.js';

const draws = [], r = {
  setRenderTarget(t) { this.target = t; },
  render(scene) { draws.push([scene.children[0].material, this.target]); }
};
const engine = { r, water: new THREE.Scene() };
const original = { Worker: globalThis.Worker, setTimeout };
let water;
try {
  // Keep the unrelated foam pattern local and retire its helper immediately.
  globalThis.Worker = class {
    postMessage({ job, args, id }) {
      assert.equal(job, 'lace');
      this.onmessage({ data: { id, out: new Uint8Array(2 * args * args) } });
    }
    terminate() {}
  };
  globalThis.setTimeout = fn => queueMicrotask(fn);
  water = new Water(engine);
  await Promise.all(engine.baking);
} finally { Object.assign(globalThis, original); }

const expected = [[80, 2, 331, 1.15], [64, 2, 47, 1.05], [56, 1, 9.7, 0.9], [48, 1, 2.3, 0.6]];
const tiles = water.pTile, vectors = tiles.map(t => t.uniforms.uWave.value);
assert.equal(tiles.length, 4);
assert.equal(new Set(tiles.map(t => t.material.fragmentShader)).size, 1);
assert.equal(new Set(vectors).size, 4);
for (const time of [0, 0.017, 96, 45]) {
  const old = water.foam[water.flip];
  draws.length = 0;
  water.update(time);
  assert.equal(draws.length, 5);
  for (const [i, tile] of tiles.entries()) {
    const u = tile.uniforms, P = u.uWave.value;
    assert.equal(draws[i][0], tile.material);
    assert.equal(draws[i][1], water.out[i]);
    assert.equal(P, vectors[i]);
    assert.deepEqual([u.uCount.value, u.uTurns.value, u.uSize.value, u.uChop.value], expected[i]);
    assert.equal(u.uCount.value, water.sets[i].length);
    assert.ok(P.length >= u.uCount.value * 4);
    const values = water.sets[i].flatMap(w => [w.kx, w.kz, w.a, (w.p - time * w.w) % (2 * Math.PI)]);
    assert.deepEqual(P.subarray(0, values.length), Float32Array.from(values));
  }
  assert.equal(draws[4][0], water.pFoam.material);
  assert.notEqual(draws[4][1], old);
  assert.equal(draws[4][1], water.foam[water.flip]);
  assert.equal(water.pFoam.uniforms.tOld.value, old.texture);
  assert.equal(water.u.tFoam.value, draws[4][1].texture);
}
console.log('One wave program, four tiles, 248 waves per frame and alternating whitecaps');
