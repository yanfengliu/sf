// Compare the dog positions and strides actually supplied to the renderer.
// Use one resident and a moving camera, without building any textures.
//   node tools/life/dogpace.mjs
import assert from 'node:assert/strict';
import { PerspectiveCamera } from 'three';
import { DOGS } from '../../src/world/assets/dogs.js';
import { Pack } from '../../src/world/play/dogs.js';

const noop = () => {};
function trip(hz, slot, cameraMove) {
  const camera = new PerspectiveCamera(50, 1.78, .05, 2000), data = new Float32Array(128);
  const F = { x: [], y: [], z: [], on: [], yaw: [], a0: [], a1: [], n: 1, who: [slot] };
  const draws = { begin() { this.row = null; }, put(o) { this.row = o; }, end: noop };
  const p = Object.assign(Object.create(Pack.prototype), {
    engine: { camera, size: [1280, 720] }, D: draws, lines: { begin: noop, put: noop, end: noop },
    mat: { main: { uniforms: { uPixel: {}, tAt: { value: {} } } } },
    data, bits: new Uint32Array(data.buffer), frame: 0, n: 0, clock: 0, foot: () => 0,
    dogs: new Map(), spots: new Map(), folk: F, kinds: [[1, DOGS.findIndex(d => d.id === 'labrador')]], all: 1
  });
  p.take([slot, 12, 0], []);
  F.on[slot] = 1; F.a0[slot] = -9; F.a1[slot] = Infinity;
  const rows = [];
  let last, top = 0, steps = 0;
  const leash = p.leash;
  p.leash = function (...a) { steps++; return leash.apply(this, a); };
  // Walk across the camera, turn, then stop the clock.
  for (let i = 0; i <= 8 * hz + 1; i++) {
    const t = Math.min(i / hz, 8);
    const x = Math.max(0, t - 4) * 1.5, z = Math.min(t, 4) * 1.5;
    const far = cameraMove ? Math.floor(t * 1.5) % 2 ? 24 : 175 : 175;
    camera.position.set(x, 1, z + far);
    camera.lookAt(x, .4, z); camera.updateMatrixWorld();
    F.clock = 100 + t; F.dt = i && i <= hz * 8 ? 1 / hz : 0;
    F.x[slot] = x; F.y[slot] = 0; F.z[slot] = z; F.yaw[slot] = t < 4 ? 0 : Math.PI / 2;
    p.flush();
    const q = draws.row;
    assert.ok(q && Number.isFinite(q.x + q.z + q.dir + q.phase));
    assert.equal(p.at(q.x, q.z, .001)?.slot, slot);
    if (last) {
      const delta = Math.hypot(q.x - last.x, q.z - last.z);
      top = Math.max(top, delta * hz);
      if (!F.dt) assert.equal(delta, 0);
    }
    if (i <= 8 * hz && !(i % (hz / 60))) rows.push(q);
    last = q;
  }
  assert.ok(top < 4.5, 'jump at a steering or camera change');
  if (!cameraMove) assert.equal(steps, 240, '30 steering decisions per second');
  return rows;
}

for (const slot of [0, 1]) {
  const a = trip(60, slot, false);
  for (const hz of [60, 120, 240]) {
    trip(hz, slot, true);
    if (hz === 60) continue;
    const b = trip(hz, slot, false);
    for (let i = 0; i < a.length; i++) {
      const p = a[i], q = b[i];
      assert.ok(Math.hypot(p.x - q.x, p.z - q.z) < .00001, 'different positions at shared time');
      assert.ok(Math.abs(p.phase - q.phase) < .00001, 'different strides at shared time');
    }
  }
}
console.log('Both steering offsets, 60/120/240 Hz, near returns, paused clock and selection passed.');
