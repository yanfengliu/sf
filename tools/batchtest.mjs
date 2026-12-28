// node tools/batchtest.mjs — grouped ground, buildings and shadows in changing views.
import assert from 'node:assert/strict';
import * as THREE from 'three';
import { Tiles } from '../src/engine/batch.js';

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
console.log('Grouped draws match for main and shadow cameras, empty views, dissolves and uploads');
