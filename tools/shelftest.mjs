// node tools/shelftest.mjs — verify each shelf range before its first draw, including shadows and fades.
import assert from 'node:assert/strict';
import * as THREE from 'three';
import { merge, Group, release } from '../src/engine/batch.js';

const initial = {}, bound = {}, raw = a => new Uint8Array(a.buffer, a.byteOffset, a.byteLength);
let vao = initial, bytes = 0;
const gl = {
  ARRAY_BUFFER: 1, ELEMENT_ARRAY_BUFFER: 2, VERTEX_ARRAY_BINDING: 3, STATIC_DRAW: 4,
  getParameter(k) { assert.equal(k, 3); return vao; }, bindVertexArray(v) { vao = v; },
  createBuffer() { return {}; },
  bindBuffer(k, b) { assert.equal(vao, null); bound[k] = b; },
  bufferData(k, n, mode) { assert.equal(mode, 4); bound[k].data = new Uint8Array(n).fill(211); },
  bufferSubData(k, offset, a, i = 0, n = a.length) { assert.equal(vao, null); const data = raw(a.subarray(i, i + n)); bound[k].data.set(data, offset); bytes += data.length; },
};
for (const T of [Uint16Array, Uint32Array]) {
  const engine = { r: { getContext: () => gl, extensions: { get: () => null, has: () => T === Uint32Array } }, opaque: new THREE.Scene(), casters: new THREE.Scene(), frameNo: 0 };
  const pieces = Array.from({ length: 12 }, (_, p) => {
    const g = new THREE.BufferGeometry(), n = p === 6 ? 0 : 5600 + p * 87;
    const make = (C, m) => C.from({ length: n * m }, (_, i) => (p * 413 + i * 193) % 797 - 191);
    for (const [name, C, size, norm] of [['position', Float32Array, 3], ['normal', Int8Array, 4, true], ['aCol', Uint8Array, 4], ['aUv', Int16Array, 2]]) {
      g.setAttribute(name, new THREE.BufferAttribute(make(C, size), size, norm));
    }
    g.attributes.aUv.gpuType = THREE.IntType;
    g.setIndex(new THREE.BufferAttribute(T.from({ length: n ? 100002 - 3 * p : 0 }, (_, i) => (i * 3 + p) % n), 1));
    return g;
  });
  const material = new THREE.RawShaderMaterial({ uniforms: { tList: { value: null } } });
  const a = merge(pieces), b = merge(pieces, engine), group = scene => new Group(engine, scene, b.geo, material, b);
  const main = group(engine.opaque), shadow = group(engine.casters);
  const start = bytes;
  assert.equal(typeof b.supply, 'function'); assert.deepEqual(b.start, a.start); assert.deepEqual(b.count, a.count);
  assert.equal(merge(pieces.slice(0, 1), engine).supply, undefined);
  const check = (x, y, first, n) => {
    assert.equal(y.itemSize, x.itemSize); assert.equal(y.normalized, x.normalized); assert.equal(y.count, x.count);
    assert.equal(y.elementSize, x.array.BYTES_PER_ELEMENT); if (x.gpuType === THREE.IntType) assert.equal(y.gpuType, x.gpuType);
    const k = y.elementSize * y.itemSize, range = a => a.subarray(first * k, (first + n) * k);
    assert.deepEqual(range(y.buffer.data), range(raw(x.array)));
  };
  const draw = (group, active, sent = true) => {
    group.begin(); active.forEach((p, i) => group.put(p, i, 1)); group.end();
    group.onBeforeRender(); group.onAfterRender();
    assert(!Object.hasOwn(gl, 'drawElements'));
    assert.equal(vao, initial); assert.equal(bound[1], null); assert.equal(bound[2], null);
    if (!sent) return;
    let v = 0;
    for (const [i, g] of pieces.entries()) {
      const n = g.attributes.position.count;
      if (group.per[i]) {
        check(a.geo.index, b.geo.index, b.start[i], b.count[i]);
        for (const k of Object.keys(g.attributes)) check(a.geo.attributes[k], b.geo.attributes[k], v, n);
      }
      v += n;
    }
  };
  // The upload view is empty. A shadow then needs a new part twice, plus one with no triangles.
  b.geo.drawRange.count = 0; draw(main, [8, 7, 5], false); assert.equal(bytes, start); b.geo.drawRange.count = Infinity;
  draw(shadow, [0, 2, 2, 10, 6]); const first = bytes;
  const size = g => Object.values(g.attributes).reduce((s, a) => s + a.array.byteLength, g.index.count * 4);
  assert.equal(first - start, [0, 2, 10, 6].reduce((s, i) => s + size(pieces[i]), 0));
  draw(main, [2, 10]); assert.equal(bytes, first);
  draw(main, [7, 3]); draw(shadow, [1, 4, 1, 5, 7]); engine.frameNo = 3;
  // With the same camera, all remaining parts should arrive once, spread across several frames.
  const before = bytes; draw(main, [7]); const one = bytes; assert(one > before);
  for (let i = 0; i < pieces.length; i++) draw(main, [7]);
  assert(bytes > one);
  const full = bytes; draw(shadow, pieces.map((_, i) => i));
  assert.equal(bytes, full); assert.equal(full - start, size(a.geo));
  // Distant houses fill every worker's range at once. A fresh geometry may use the
  // same chunks again, and must not accumulate offsets in the source indices.
  const again = merge(pieces, engine), all = new Uint8Array(pieces.length).fill(1);
  again.supply(all, false); again.supply(all, false);
  assert.equal(bytes - full, size(a.geo));
  assert.deepEqual(again.start, a.start);
  assert.deepEqual(again.count, a.count);
  check(a.geo.index, again.geo.index, 0, a.geo.index.count);
  for (const [k, attr] of Object.entries(a.geo.attributes)) check(attr, again.geo.attributes[k], 0, attr.count);
  console.log(T.name, full - start, 'bytes match for staged and complete uploads');
}

// A short index can still have a long draw list. Cross the restart
// boundary after rebasing the second mesh, then draw it after upload.
for (const n of [65535, 65536]) {
  const engine = { r: { getContext: () => gl, extensions: { get: () => null, has: () => true } } };
  const piece = (vertices, index) => new THREE.BufferGeometry()
    .setAttribute('position', new THREE.BufferAttribute(new Float32Array(vertices * 3), 3))
    .setIndex(new THREE.BufferAttribute(index, 1));
  const first = Uint32Array.from({ length: 65538 }, (_, i) => i % 3), last = Uint16Array.of(0, 1, n - 4);
  const m = merge([piece(3, first), piece(n - 3, last)], engine);
  const width = n === 65535 ? 2 : 4, index = m.geo.index;
  assert.equal(index.array.BYTES_PER_ELEMENT, width);
  assert.deepEqual([...index.array.slice(-3)], [3, 4, n - 1]);
  assert.deepEqual([...last], [0, 1, n - 4]);
  assert.equal(m.count[0], first.length);
  const draw = () => {
    const group = new Group(engine, new THREE.Scene(), m.geo, new THREE.RawShaderMaterial(), m);
    group.begin(); group.put(1, 7, 1); group.end();
    assert.equal(group._multiDrawStarts[0], first.length * width);
    assert.equal(group._multiDrawCounts[0], 3);
  };
  draw();
  release(m.geo); index.onUploadCallback(); assert.equal(index.array, null);
  draw();
}
