// Input advances by elapsed seconds even when only every second screen
// refresh gets drawn. Compare at all the instants these rates share.
import assert from 'node:assert/strict';
import { PerspectiveCamera } from 'three';
import { Shoulder } from '../src/app/shoulder.js';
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

// Descend a flight with a shoulder-height rail behind the player.
// The foot follows treads while the eye descends continuously.
function downhill(rate) {
  const camera = new PerspectiveCamera(58, 1.6);
  const groundAt = (x, z) => Math.floor(z * 2) * .16;
  const sf = { engine: { camera }, groundAt, dress: { people: { draw: { visitor: {} } } } };
  const c = new Replay(sf), arm = new Shoulder(), frames = [];
  arm.start(c);
  arm.driver = { move() {} };
  c.pitch = -.21;
  for (let i = 0; i < 4 * 60; i++) {
    const hz = rate || [60, 120, 240][Math.floor(i / 7) % 3];
    for (let k = 1; k <= hz / 60; k++) {
      const z = -1.8 * (i / 60 + k / hz);
      c.cam.position.set(0, 1.68 + z * .32, z);
      arm.place(c, 1 / hz);
    }
    const p = camera.position, angle = camera.rotation.x;
    const clearance = p.y - groundAt(p.x, p.z);
    assert.ok(clearance >= 1.24);
    assert.ok(Math.abs(angle - Math.atan2(c.cam.position.y - .56 - p.y, p.z - c.cam.position.z)) < .002);
    frames.push([p.y, angle]);
  }
  return frames;
}
const ideal = downhill(240);
for (const hz of [60, 120, 0]) {
  const delta = downhill(hz).map(([y, pitch], i) => [Math.abs(ideal[i][0] - y), Math.abs(ideal[i][1] - pitch)]);
  const height = Math.max(...delta.map(p => p[0])), angle = Math.max(...delta.map(p => p[1]));
  console.log('Stair camera', hz || 'mixed', 'vs 240 Hz, largest height and pitch errors', height, angle);
  assert(height < .008 && angle < .0025);
}

// Stand still inside a dining room while a door behind the player opens.
// A close pass by the tip of the leaf can send the lens over the shoulder.
function swing(hz, x, width, yaw) {
  const camera = new PerspectiveCamera(58, 1.6);
  const panel = { x, z: .94, y0: 0, y1: 2.08, vx: -width, vz: 0, door: 0, mark: 1 };
  const state = { list: [panel], turned: [0] };
  const hinges = { moved: new Map([['1:0', state]]) };
  const floor = { room: 1, y: 0, over: 2.7 };
  const ways = { wall: [], grid: [0, 0, 1, 1], cell: () => -1, gates: [], toPlan: (x, z) => [x, z],
    frame: [0, 0, 1, 0, 0, 1], floor: () => floor };
  const h = { i: 1, y: 0, ways, rooms: new Map([[1, { slot: 0, hung: [panel] }]]) };
  const walker = { h, room: 1, feet: 0, over: floor.over, gates: [] };
  const sf = { engine: { camera }, inside: { walker, hinges }, dress: { people: { draw: { visitor: {} } } } };
  const c = { sf, pitch: -.28, yaw }, arm = new Shoulder();
  arm.start(c);
  arm.driver = { move() {} };
  c.cam.position.set(0, 1.68, 0);
  let prev;
  for (let i = 0; i <= hz; i++) {
    const u = Math.min(1, i / hz / .62), angle = u * u * (3 - 2 * u) * 1.567;
    state.turned[0] = angle;
    arm.place(c, 1 / hz);
    const p = camera.position, a = p.x - panel.x, b = p.z - panel.z;
    const co = Math.cos(angle), sn = Math.sin(angle);
    const d = Math.max(0, Math.min(width, -a * co - b * sn));
    const gap = Math.hypot(a + d * co, b + d * sn, Math.max(0, p.y - panel.y1));
    assert(gap >= .1399, 'lens crossed the opening door');
    // Compare the same 1/60 s moves on all three displays.
    if (i % (hz / 60)) continue;
    if (prev) {
      assert(Math.hypot(p.x - prev.x, p.z - prev.z) < .15, 'arm jumped past the leaf');
      assert(Math.abs(camera.rotation.x - prev.pitch) < .1, 'tilt jumped past the leaf');
    }
    prev = { x: p.x, z: p.z, pitch: camera.rotation.x };
  }
}
for (const [x, width] of [[.39, .78], [.45, .9], [.36, .72], [.4, .84]]) {
  for (const yaw of [0, -.28, .22]) for (const hz of [60, 120, 240]) swing(hz, x, width, yaw);
}
