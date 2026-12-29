// Input advances by elapsed seconds even when only every second screen
// refresh gets drawn. Compare at all the instants these rates share.
import assert from 'node:assert/strict';
import { PerspectiveCamera } from 'three';
import { Controls } from '../src/app/controls.js';

globalThis.innerWidth = 1440;
globalThis.innerHeight = 900;
class Replay extends Controls { listen() {} }
const route = [
  [1, 'KeyW'], [1, 'KeyW', 'ShiftLeft'], [1, 'KeyW', 'ArrowLeft', 'ShiftLeft'],
  [.5, 'KeyA'], [.5, 'KeyS'], [1], [1, 'KeyW', 'ArrowRight'], [1]
];
function travel(hz, wall) {
  const camera = new PerspectiveCamera(55, 1.6); camera.position.set(0, 1.68, 0);
  const sf = { engine: { camera }, groundAt: () => 0 };
  if (wall) sf.solids = { push(p) { if (p.z < -1.5) { p.z = -1.5; return [0, 1]; } } };
  const c = new Replay(sf), trail = [];
  c.mode = 'walk';
  for (const [seconds, ...keys] of route) {
    c.keys = new Set(keys);
    for (let i = 0; i < seconds * 60; i++) {
      // Move between screens during turns, acceleration and braking.
      const rate = hz || [60, 240, 120, 240, 60, 120][Math.floor(trail.length / 17) % 6];
      for (let j = 0; j < rate / 60; j++) c.update(1 / rate);
      trail.push([...camera.position.toArray(), c.yaw, c.vel.length()]);
    }
  }
  return trail;
}
for (const wall of [false, true]) {
  const ref = travel(240, wall);
  assert.equal(ref.length, 420);
  assert.ok(ref.every(p => Math.abs(p[1] - 1.68) < 1e-6));
  if (wall) assert.equal(Math.min(...ref.map(p => p[2])), -1.5);
  else {
    assert.ok(ref[59][4] > 2 && ref[119][4] > 5.4);
    assert.ok(ref[179][3] > 1 && ref.at(-1)[4] < .001);
  }
  for (const hz of [60, 120, 0]) {
    const trail = travel(hz, wall);
    assert.equal(trail.length, ref.length);
    const gap = Math.max(...trail.map((pose, i) => Math.hypot(pose[0] - ref[i][0], pose[2] - ref[i][2])));
    assert.ok(gap < 1e-7);
    for (let i = 0; i < trail.length; i++) {
      assert.ok(Math.abs(trail[i][3] - ref[i][3]) < 1e-7);
      if (!wall) assert.ok(Math.abs(trail[i][4] - ref[i][4]) < 1e-7);
    }
    console.log(wall ? 'Wall' : 'Open', hz || 'mixed', 'vs 240 Hz, largest distance', (1000 * gap).toFixed(3), 'mm');
  }
}
