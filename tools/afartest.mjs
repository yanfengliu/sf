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
      const texture = m.uniforms.tTree?.value, rows = m.uniforms.uRows?.value.toArray();
      const x = g.attributes.position?.getX(0) ?? new Float32Array(texture.image.data.buffer)[0];
      draws.push({ m, g, target, box: m.uniforms.uB.value.toArray(), x, texture, rows });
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

const packed = (across, base) => {
  const n = 3, stride = 2, width = across * stride, height = Math.ceil(n / across);
  const C = new Float32Array(n * 4), D = new Float32Array(n * 12), data = new Uint32Array(4 * width * height);
  const xyz = new Float32Array(data.buffer);
  for (let i = 0; i < n; i++) {
    C.set([base + i, 4 + i, 24 - i, 6 + i], i * 4);
    D[i * 12 + 1] = i - 1;
    xyz.set([C[i * 4], D[i * 12 + 1], C[i * 4 + 2]], i * 4 * stride);
  }
  const texture = new THREE.DataTexture(data, width, height, THREE.RGBAIntegerFormat, THREE.UnsignedIntType);
  return { C, D, n, positions: { texture, across, stride } };
};
const forest = packed(2, 41), changed = packed(1, 64), end = draws.length;
survey.measure(() => false, forest, () => true);
Object.assign(forest, changed);
survey.again(); while (survey.redo) survey.advance();
forest.positions.across = 3;
survey.again(); while (survey.redo) survey.advance();
const fresh = packed(2, 41);
other.measure(() => false, fresh, () => true);
const [cold, warm, fallback, independent] = [0, 1, 2, 3].map(i => draws[end + i * n]);
assert.deepEqual([cold, warm, fallback, independent].map(v => v.x), [41, 64, 64, 41]);
assert.equal(cold.m, warm.m);
assert.notEqual(cold.m, independent.m);
assert.equal(fallback.m, draws[0].m);
assert.equal(cold.texture.image.data.buffer.byteLength, 128);
assert.equal(warm.texture, changed.positions.texture);
assert.deepEqual([cold.rows, warm.rows], [[2, 2], [1, 2]]);
for (const v of draws.slice(end)) {
  assert(disposed.has(v.g)); assert(!disposed.has(v.m));
  if (v.m === fallback.m) continue;
  assert.equal(v.g.attributes.position, undefined);
  assert.deepEqual(v.g.drawRange, { start: 0, count: forest.n });
  const size = v.g.attributes.size, reference = fallback.g.attributes.size;
  assert.equal(size.array.byteLength, forest.n * 8);
  for (let i = 0; i < forest.n; i++) {
    assert.equal(size.getX(i), reference.getX(i));
    assert.equal(size.getY(i), reference.getY(i));
  }
}
console.log('Crown heights and widths match standalone surveys across rows, table changes and fallback');
