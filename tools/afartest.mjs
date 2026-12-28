// Survey a changing canopy and two sets of new buildings. Only the tree buffer is temporary.
import assert from 'node:assert/strict';
import * as THREE from 'three';
import { Afar } from '../src/engine/afar.js';
const draws = [], disposed = new Set(), seen = new Set();
let target;
const r = {
  autoClear: true, setRenderTarget(t) { target = t; }, clear() {},
  render(scene) {
    for (const o of scene.children) {
      const { geometry: g, material: m } = o;
      if (!m.uniforms.uB) continue;
      for (const q of [g, m]) if (!seen.has(q)) {
        seen.add(q); q.addEventListener('dispose', () => disposed.add(q));
      }
      draws.push({ m, g, target, box: m.uniforms.uB.value.toArray(), x: g.attributes.position.getX(0) });
    }
  }
};
const survey = new Afar({ r, sets: [], casters: new THREE.Scene() });
const trees = { n: 1, C: [12, 3, 14, 2], D: [0, 1] };
survey.measure(() => false, trees, () => true); trees.C[0] = 18;
survey.again(); while (survey.redo) survey.advance();
const geo = x => new THREE.BufferGeometry().setAttribute('position', new THREE.Float32BufferAttribute([x, 0, 0, x, 1, 0, x, 0, 1], 3)).setIndex([0, 1, 2]);
const first = geo(27), second = geo(31);
survey.more([[first, [0], [3]]]); survey.more([[second, [0], [3]]]);
assert.equal(target, null); assert.equal(r.autoClear, true);
const n = survey.levels.length;
assert.equal(draws.length, 4 * n);
assert.deepEqual(draws.map(q => q.x), [12, 18, 27, 31].flatMap(x => Array(n).fill(x)));
for (const [i, q] of draws.entries()) {
  const l = survey.levels[i % n];
  assert.equal(q.target, l.h); assert.deepEqual(q.box, [l.x, l.z, l.s, l.tx]);
  assert.equal(q.m, draws[i < 2 * n ? 0 : 2 * n].m);
}
assert.notEqual(draws[0].m, draws[2 * n].m);
assert.notEqual(draws[0].g, draws[n].g);
assert.deepEqual(disposed, new Set([draws[0].g, draws[n].g]));
const other = new Afar({ r: { ...r }, sets: [], casters: new THREE.Scene() });
other.measure(() => false, trees, () => true); other.more([[second, [0], [3]]]);
assert.notEqual(draws[4 * n].m, draws[0].m); assert.notEqual(draws[5 * n].m, draws[2 * n].m);
console.log('Both surveys reused their materials and released the temporary tree buffers');
