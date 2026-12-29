// node tools/shadowtest.mjs
// The depth representation must stay anchored in the world as a camera
// moves. A finer time step must not make a static shadow breathe.
import assert from 'node:assert/strict';
import { PerspectiveCamera, Vector3, UnsignedShortType } from 'three';
import { Shadows } from '../src/engine/shadows.js';

const size = 3072;
let target, copies = 0, near = 0, moving = 0;
const gl = {
  READ_FRAMEBUFFER: 1, DEPTH_BUFFER_BIT: 256, NEAREST: 9728,
  blitFramebuffer(x, y, u, v, a, b, m, n, mask, filter) {
    assert.equal(target, sh.rt);
    assert.equal(source, sh.kept);
    assert.deepEqual([u - x, v - y, m - a, n - b, mask, filter], [size, size, size, size, 256, 9728]);
    copies++;
  }
};
let source;
const r = {
  getContext: () => gl, properties: { get: t => ({ __webglFramebuffer: t }) },
  state: { bindFramebuffer(type, f) { assert.equal(type, gl.READ_FRAMEBUFFER); source = f; } },
  setRenderTarget(t) { target = t; },
  clear() {},
  render(scene, cam) {
    if (cam === sh.cams[0]) near++;
    if (scene.children === sh.movers) moving++;
  }
};
const sh = new Shadows(r, size), scene = { children: [{}, { moves: true }] };
for (const sheet of [sh.rt, sh.kept]) assert.equal(sheet.depthTexture.type, UnsignedShortType);
assert.equal(sh.rt.width * sh.rt.height + sh.kept.width * sh.kept.height, size * size * 7);
const cam = new PerspectiveCamera(), sun = new Vector3(4, 6, -2).normalize();
const sample = new Vector3(24.217, 4.18, -3.129), p = new Vector3();
let frames = 0;
for (const hz of [60, 120, 240]) {
  const first = [];
  for (let i = 0; i < hz; i++) {
    const t = i / hz;
    cam.position.set(2.1 * t, 1.68, -t);
    cam.rotation.y = t * .3;
    cam.updateMatrixWorld();
    sh.update(scene, cam, sun, i === 0, 2 * Math.log2(hz / 60) + t);
    frames++;
    for (const [c, v] of sh.uniforms.uShP.value.entries()) {
      const { near, far } = sh.cams[c];
      assert.equal(near, 0);
      assert.equal(far, v.y);
      // A fixed point can gain or lose whole depth steps only.
      const depth = p.copy(sample).applyMatrix4(sh.uniforms.uShM.value[c]).z;
      const steps = depth / v.y * 65535;
      first[c] ??= steps;
      const delta = steps - first[c];
      assert(Math.abs(delta - Math.round(delta)) < 1e-7);
    }
  }
}
assert.equal(near, frames);
assert.equal(copies, frames * 3);
assert.equal(moving, copies);
console.log(frames, 'frames,', copies, 'moving layers, stable depth at all four distances');
