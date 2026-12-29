// node tools/batchtest.mjs — grouped ground, buildings and shadows in changing views.
import assert from 'node:assert/strict';
import * as THREE from 'three';
import { Tiles, aim, outside, sees } from '../src/engine/batch.js';

const eye = new THREE.PerspectiveCamera(60, 1, 0.1, 150), light = new THREE.OrthographicCamera(-6, 6, 6, -6, 0.1, 150);
const material = () => new THREE.RawShaderMaterial({ vertexShader: 'void main() {}', fragmentShader: 'void main() {}' });
for (const Type of [Uint16Array, Uint32Array]) {
  const engine = { opaque: new THREE.Scene(), casters: new THREE.Scene() }, geo = new THREE.BufferGeometry();
  geo.setIndex(new THREE.BufferAttribute(new Type(21), 1));
  const start = Uint32Array.of(0, 3, 6, 9, 12, 15, 18), count = Uint32Array.of(3, 3, 3, 3, 3, 3, 0);
  const ball = Float32Array.from([0, 1, 2, 32, 4, 5, 6].flatMap(x => [x, 0, -10, 0.5]));
  const tiles = new Tiles(engine, { main: material(), shadow: material() }, { geo, start, count }, ball, { blend: true });
  tiles.soft.open();
  tiles.show[2] = 0;
  tiles.turn(4, false);
  tiles.show[5] = 0;
  tiles.turn(5, true);
  tiles.soft.advance(0.1);

  for (const [k, camera] of [eye, light].entries()) {
    assert(tiles.meshes[k].frustumCulled && tiles.soft.meshes[k].frustumCulled);
    const draw = (mesh, ranges, mode) => {
      const f = new THREE.Frustum().setFromProjectionMatrix(new THREE.Matrix4().multiplyMatrices(camera.projectionMatrix, camera.matrixWorldInverse), camera.coordinateSystem, camera.reversedDepth);
      mesh.frustumCulled = mode !== 'upload';
      const visible = !mesh.frustumCulled || mesh.intersectsFrustum(mode === 'array' ? {} : f);
      assert.equal(visible, mode !== 'normal' || ranges.length > 0);
      if (visible) mesh.onBeforeRender(null, null, camera);
      assert.equal(mesh._multiDrawCount, ranges.length);
      for (const [i, [first, n]] of ranges.entries()) {
        assert.equal(mesh._multiDrawStarts[i], first * Type.BYTES_PER_ELEMENT);
        assert.equal(mesh._multiDrawCounts[i], n);
      }
    };
    // Move the same camera, including a view with no pieces. The upload pass bypasses the renderer's frustum test.
    for (const mode of ['normal', 'array', 'upload', 'normal']) for (const x of [0, 32, -100, 0]) {
      camera.position.x = x;
      camera.updateMatrixWorld(true);
      draw(tiles.meshes[k], x === 0 ? [[0, 6]] : x === 32 ? [[9, 3]] : [], mode);
      draw(tiles.soft.meshes[k], x === 0 ? [[12, 3], [15, 3]] : [], mode);
      if (!x) assert.deepEqual([...tiles.soft.table.image.data.subarray(0, 2)], [0.75, -0.75]);
    }
  }
}
// Immutable spheres may share a rejection test. Compare every surviving range
// including a partial final group, holes, wide radii and a changing show mask.
{
  const n = 67, start = Uint32Array.from({ length: n }, (_, k) => k * 3), count = new Uint32Array(n).fill(3);
  const ball = Float32Array.from(Array.from(start, (_, k) => [k * 4 - 100, k % 4, -12, k === 31 ? 35 : 1]).flat());
  const geo = new THREE.BufferGeometry().setIndex(new THREE.BufferAttribute(new Uint32Array(n * 3), 1));
  const engine = { opaque: new THREE.Scene(), casters: new THREE.Scene() };
  const tiles = new Tiles(engine, { main: material(), shadow: material() }, { geo, start, count }, ball, { fixedBounds: true, show: new Uint8Array(n).fill(1) });
  for (const [k, cam] of [eye, light].entries()) for (const reverse of [false, true]) for (const x of [0, 26, 142, -82, 400]) {
    cam._reversedDepth = reverse; cam.updateProjectionMatrix(); cam.position.x = x; cam.updateMatrixWorld(true); aim(cam);
    for (const limit of [n, 0, 33, n]) {
      tiles.limit = limit; tiles.show[16] ^= 1; count[32] = count[32] ? 0 : 3;
      const expected = [];
      for (let i = 0; i < limit; i++) {
        const args = ball.subarray(i * 4, i * 4 + 4), visible = sees(...args) >= 0;
        assert.equal(outside(...args), !visible);
        if (visible && tiles.show[i] && count[i]) expected.push(start[i]);
      }
      const mesh = tiles.meshes[k], drawn = [];
      tiles.cull(mesh, 4);
      for (let i = 0; i < mesh._multiDrawCount; i++)
        for (let j = 0; j < mesh._multiDrawCounts[i]; j += 3) drawn.push(mesh._multiDrawStarts[i] / 4 + j);
      assert.deepEqual(drawn, expected);
    }
  }
}
// A second camera can see a different set at the same phase. Emulate
// versioned texture uploads and check the actual words a shader would read.
{
  const n = 1031, last = n - 1;
  const engine = { opaque: new THREE.Scene(), casters: new THREE.Scene() }, mat = { main: material(), shadow: material() };
  const geo = new THREE.BufferGeometry().setIndex(new THREE.BufferAttribute(new Uint16Array(n * 3), 1));
  const start = Uint32Array.from({ length: n }, (_, i) => i * 3), count = new Uint32Array(n).fill(3);
  const ball = Float32Array.from(Array.from(start, (_, i) => [i === last ? 64 : 0, 0, -10, 0.5]).flat());
  const tiles = new Tiles(engine, mat, { geo, start, count }, ball, { blend: true, show: new Uint8Array(n) });
  const soft = tiles.soft, texture = soft.table;
  soft.open();
  for (let i = 0; i < n; i++) tiles.turn(i, true);
  soft.advance(0.1);
  let uploads = 0, version, words;
  const draw = (cam, x, num, value) => {
    cam.position.x = x; cam.updateMatrixWorld(true); aim(cam);
    const mesh = soft.meshes[cam === eye ? 0 : 1]; soft.cull(mesh, 2);
    assert.equal(mesh._multiDrawCount, num);
    if (!num) return;
    if (version !== texture.version) { uploads++; version = texture.version; words = texture.image.data.slice(); }
    for (let k = 0; k < num; k++) assert.equal(words[(k >> 10) * texture.image.width + (k & 1023)], Math.fround(value));
  };
  draw(eye, 0, last, -0.75); draw(light, 64, 1, -0.75); assert.equal(uploads, 1);
  tiles.turn(last, false); soft.advance(0.1);
  draw(light, 64, 0); draw(eye, 0, last, -0.5);
  tiles.turn(last, true); soft.advance(0.05);
  draw(light, 64, 1, -0.875); draw(eye, 0, last, -0.375);
  draw(eye, 0, last, -0.375); assert.equal(uploads, 4);
  soft.advance(1); assert.equal(soft.turning.size, 0); draw(eye, 0, 0);
}
console.log('Grouped draws match for main and shadow cameras, empty views, dissolves and uploads');
