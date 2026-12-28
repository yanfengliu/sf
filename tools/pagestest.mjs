// node tools/pagestest.mjs
// Reuse real page slots without a graphics card. Both cameras must get the
// same ranges as when visiting every slot, including those hidden temporarily.
import assert from 'node:assert/strict';
import * as THREE from 'three';
import { Pages, aim } from '../src/engine/batch.js';

const mat = () => new THREE.RawShaderMaterial({ vertexShader: 'void main() {}', fragmentShader: 'void main() {}' });
const gl = { getParameter() {}, createBuffer() { return {}; }, bindVertexArray() {}, bindBuffer() {}, bufferData() {}, copyBufferSubData() {}, deleteBuffer() {} };
const ball = [0, 0, -4, 1], cameras = [new THREE.PerspectiveCamera(50, 1, 0.1, 20), new THREE.OrthographicCamera(-6, 6, 6, -6, 0.1, 20)];
for (const blend of [false, true]) {
  const e = { r: { getContext: () => gl }, opaque: new THREE.Scene(), casters: new THREE.Scene(), sets: [], frameNo: 0 };
  const pool = new Pages(e, { main: mat(), shadow: mat() }, { position: [Float32Array, 3, false] }, { verts: 256, slots: 4096, blend });
  const page = pool.page(), tiles = page.tiles; tiles.soft?.open();
  const put = () => pool.put({ position: new Float32Array(9), index: Uint32Array.of(0, 1, 2) }, 3, ball);
  const check = (limit, dt = .5) => {
    e.dt = dt; e.frameNo++; for (const s of e.sets) s.flush?.();
    assert.equal(tiles.limit, limit);
    for (const [i, camera] of cameras.entries()) {
      aim(camera); const o = tiles.meshes[i];
      const ranges = () => { tiles.cull(o, 4); const n = o._multiDrawCount; return [n, o._multiDrawStarts.slice(0, n), o._multiDrawCounts.slice(0, n)]; };
      const got = ranges(); tiles.limit = tiles.n; const full = ranges(); tiles.limit = limit;
      assert.deepEqual(got, full);
    }
  };
  const list = Array.from({ length: 47 }, put); check(47);
  pool.show(list[45], 0, false); pool.drop(list.pop());
  if (blend) check(47, .05); // the last piece still has to dissolve
  check(blend ? 46 : 45); pool.show(list[45], 0, true); check(46);
  for (const i of [2, 9, 4, 5, 12, 14, 23, 36, 44]) { pool.drop(list[i]); list[i] = null; }
  check(46);
  const h = pool.hold(9, 9, [...ball, ...ball, ...ball], { start: [0, 3, 6], count: [3, 3, 3] });
  pool.fill(h, 'position', 0, new Float32Array(27)); pool.fill(h, 'index', 0, Uint32Array.of(0, 1, 2, 3, 4, 5, 6, 7, 8));
  if (blend) pool.open(h); check(46);
  for (const q of list) if (q) pool.drop(q);
  check(Math.max(...h.s) + 1); pool.drop(h); check(0);
  const more = Array.from({ length: 73 }, put); check(73);
  for (const q of more) pool.drop(q);
  check(0);
}
console.log('Page ranges match for hidden, fading, streamed and reused pieces');
