// Survey a changing canopy and two sets of new buildings. Only the tree buffer is temporary.
import assert from 'node:assert/strict';
import * as THREE from 'three';
import { Afar } from '../src/engine/afar.js';
import { Engine } from '../src/engine/renderer.js';
import { TreeLib } from '../src/world/assets/trees/draw.js';
const draws = [], disposed = new Set(), seen = new Set();
const uploaded = new WeakMap();
let target;
const r = {
  properties: { get: () => ({ __webglFramebuffer: {} }) },
  autoClear: true, setRenderTarget(t) { target = t; }, clear() {},
  render(scene) {
    for (const o of scene.children) {
      const { geometry: g, material: m } = o;
      if (!m.uniforms.uB) continue;
      for (const q of [g, m]) if (!seen.has(q)) {
        seen.add(q); q.addEventListener('dispose', () => disposed.add(q));
      }
      const texture = m.uniforms.tTree?.value, rows = m.uniforms.uRows?.value.toArray();
      const x = g.attributes.position?.getX(0) ?? new Float32Array((texture.image.data ?? uploaded.get(texture)).buffer)[0];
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

// The woods arrive in two batches. Send both scenes, then survey again
// using only what reached the card and the separate columns for culling.
const opaque = new THREE.Scene(), casters = new THREE.Scene(), cams = [12, 60, 240, 650].map(s => new THREE.OrthographicCamera(-s, s, s, -s));
const engine = { opaque, casters, scenes: [opaque, casters], shadows: { cams }, r: {
  extensions: { has: () => false }, getContext: () => ({}), getRenderTarget: () => null, setRenderTarget() {}, render() {},
  initTexture(t) {
    if (t.internalFormat !== 'RGBA32UI') return;
    assert(!uploaded.has(t));
    uploaded.set(t, t.image.data.slice());
    t.onUpdate(t);
  },
} };
const lib = new TreeLib(engine), part = { geo: geo(0), start: [0, 0, 0], count: [3, 3, 3] };
lib.models = [{ id: 'plane', k: 0, H: 8, R: 3, i: 0, S: {} }];
lib.shared = () => ({ bark: part, leaf: part, quad: part });
lib.kind = [0, 2, 3];
lib.barkMat = lib.leafMat = lib.farMat = lib.impMat = { main: new THREE.RawShaderMaterial(), shadow: new THREE.RawShaderMaterial() };
for (const x of [2, 4]) {
  const wood = lib.forest([{ id: 'plane', x, z: -10 }, { id: 'plane', x: x + 1, z: -12, y: 1, H: 5 }]), { texture, across, stride } = wood.positions;
  assert(texture.image.data instanceof Uint32Array);
  Engine.prototype.send.call(engine);
  Engine.prototype.send.call(engine);
  assert.equal(texture.image.data, null);
  const cam = new THREE.PerspectiveCamera(60, 1, 0.1, 200);
  wood.main(cam);
  assert.equal(wood.stats.main.trees, 2);
  for (const c of cams) wood.shadow(c, cam.position);
  for (const group of [wood.view, ...wood.casts]) for (const mesh of Object.values(group)) assert.equal(mesh.own.tTree.value, texture);
  survey.measure(() => false, wood, () => true);
  survey.again(); while (survey.redo) survey.advance();
  for (const q of draws.slice(-2 * n)) {
    assert.equal(q.texture, texture); assert.equal(q.x, x); assert.deepEqual(q.rows, [across, stride]);
    assert.equal(q.g.attributes.size.getX(0), 8); assert.equal(q.g.attributes.size.getX(1), 5);
  }
}
console.log('Each forest uploaded once. Main, shadows and repeated crown surveys retain the texture without its source rows.');

// Match capture draw ranges with the leaf groups used later for the street and shadows.
// Folded cards have five vertices, plain ones four. Neither range uses a base vertex.
for (const [bent, flat, Type] of [[2, 3, Uint16Array], [0, 4, Uint16Array], [13107, 16383, Uint16Array], [13108, 3, Uint32Array], [1, 16384, Uint32Array], [34000, 34000, Uint32Array]]) {
  const library = new TreeLib(engine), bark = geo(0);
  library.wood = { geo: bark, start: [0, 0, 0], count: [3, 3, 3] };
  const model = { id: 'plane', k: 0, H: 8, R: 3, i: 0, S: {}, at: 0, lods: [bent, flat, 1].map((quads, row) => ({ row, quads, kind: row, count: quads * (row ? 6 : 12) })) };
  library.models = [model];
  const photo = library.geometry(model, 1, false), { leaf } = library.shared();
  assert.equal(photo.index, leaf.geo.index);
  assert(photo.index.array instanceof Type);
  assert.equal(photo.index.count, bent * 12 + flat * 6);
  assert.deepEqual(photo.drawRange, { start: bent * 12, count: flat * 6 });
  assert.equal(library.geometry(model, 0, true).index, bark.index);
  library.barkMat = library.leafMat = library.farMat = library.impMat = lib.barkMat;
  const forest = library.forest([{ id: 'plane', x: 2, z: -10 }]);
  for (const { near } of [forest.view, ...forest.casts]) {
    near.begin(); near.put(1, 0, 1); near.end();
    assert.equal(near.geometry.index, photo.index);
    assert.equal(near._multiDrawStarts[0], photo.drawRange.start * Type.BYTES_PER_ELEMENT);
    assert.equal(near._multiDrawCounts[0], photo.drawRange.count);
  }
  forest.dispose();
  for (const l of model.lods) {
    const g = library.geometry(model, l.row, false), vertices = l.row ? 4 : 5;
    const faces = l.row ? [0, 1, 2, 0, 2, 3] : [0, 1, 4, 1, 2, 4, 2, 3, 4, 3, 0, 4];
    assert.deepEqual(g.drawRange, { start: leaf.start[l.row], count: leaf.count[l.row] });
    for (const i of l.quads ? [0, l.quads - 1] : []) {
      const offset = g.drawRange.start + i * faces.length;
      assert.deepEqual([...g.index.array.subarray(offset, offset + faces.length)], faces.map(f => i * vertices + f));
    }
  }
}
console.log('Tree capture and street draws share folded and flat indices across both widths.');
