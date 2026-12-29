// node tools/life/playerfeet.mjs
// Sample the actual shoe matrices after the leg solver. A planner
// target can be right while the corresponding heel still slips.
import assert from 'node:assert/strict';
import { ROW } from '../../src/world/assets/folk/pose.js';
import { Driver } from '../../src/world/assets/folk/stride.js';
import { cut } from '../../src/app/shoulder.js';
import { C, sole } from './testBodies.mjs';

const panel = (bottom, top, left = -2) => cut(1, 0, 1.5, 0, 0, 0, 3, left, 1.2, 2, 1.2, bottom, top);
assert.ok(Math.abs(panel(0, 2.2) - (1.2 - .14) / 3) < 1e-6);
assert.equal(panel(0, 1), 1);
assert.equal(panel(0, 2.2, .34), 1);

// A doorpost sweeping past the shoulder should bring the camera in
// gradually. The tip must always stay on this side of the hard limit.
let length = 0;
for (let j = 0; j <= 150; j++) {
  const edge = j * .01;
  const soft = cut(1, 0, 1.5, 0, 0, 0, 3, edge, 1.2, 2, 1.2, 0, 2.2, .14, 1.2);
  assert.ok(soft <= panel(0, 2.2, edge) + 1e-6 && soft >= length - 1e-6);
  if (j) assert.ok(soft - length < .011);
  length = soft;
}
assert.equal(length, 1);

const bones = new Float32Array(ROW);
function replay(hz, tread, rise, offset) {
  const a = new Driver(C), p = a.person;
  p.far = 20;
  const floor = tread ? (x, z) => Math.floor((z + offset) / tread) * rise : (x, z) => .1 * z;
  const c = { sf: { groundAt: floor }, cam: { position: {} }, yaw: Math.PI };
  const stats = { walk: 0, run: 0, idle: 0 };
  let previous, x = 0, z = 0, lead = 0, speed = 0, worst = 0;
  try {
    const end = (tread ? 6 : 12) * 240;
    for (let tick = 0; tick < end;) {
      // A mixed trip changes display mid-stride. Keep an integer clock
      // so the walk and run transitions occur at reproducible times.
      const rate = hz || [60, 240, 120, 240, 60, 120][Math.floor(tick / 60) % 6];
      const t = tick / 240, dt = 1 / rate, blend = 1 - Math.exp(-dt / .045);
      tick += 240 / rate;
      if (tread) {
        lead += ((t < .4 || t > 5.1 ? 0 : 1.3) - lead) * blend;
        speed += (lead - speed) * blend;
      } else speed = t < .4 ? 0 : t < 2.4 ? 2.1 : t < 5 ? 5.6 : t < 6.7 ? 0 : t < 8 ? 1.2 : t < 10 ? 2.1 : 0;
      const w = t < 7.5 ? 0 : Math.min(Math.PI, (t - 7.5) * 2.3);
      x += dt * speed * Math.sin(w); z += dt * speed * Math.cos(w);
      const y = floor(x, z);
      Object.assign(c.cam.position, { x, z, y: y + 1.68 });
      a.move(c, y, dt);
      C.walk(p, a, t, bones, 0);
      assert.ok(bones.every(Number.isFinite));
      const pts = [];
      for (let j = 0; j < 6; j++) {
        const q = sole(p.b, j < 3 ? 0 : 1, j % 3, bones, 0);
        const gap = q[1] - floor(q[0], q[2]);
        assert.ok(gap > -.0001, 'shoe below floor at ' + t);
        pts.push([...q, gap]);
        if (!previous) continue;
        const b = previous[j], distance = Math.hypot(q[0] - b[0], q[1] - b[1], q[2] - b[2]);
        if (!tread && t > 5.8 && t < 6.65) assert.ok(distance < .00001);
        if (gap < .0005 && b[3] < .0005) {
          stats[speed > 3 ? 'run' : speed > .05 ? 'walk' : 'idle']++;
          worst = Math.max(worst, distance);
        }
      }
      previous = pts;
    }
  } finally { a.remove(); }
  assert.ok(!C.driver && !C.draw.list.length);
  assert.ok(stats.walk > 0 && stats.idle > 0 && (tread || stats.run > 0));
  assert.ok(worst < (tread ? .002 : .001), 'contact moved ' + worst);
  return worst * 1000;
}
for (const hz of [24, 60, 120, 240, 0]) {
  const hill = replay(hz);
  let stairs = 0;
  for (const width of [.28, .3, .32, .34, .38]) for (const start of [.01, .06, .11, .16, .21, .26])
    for (const rise of [-.168, .168]) stairs = Math.max(stairs, replay(hz, width, rise, start));
  console.log(hz || 'mixed', 'Hz, worst contact movement in mm, hill', hill.toFixed(3), 'stairs', stairs.toFixed(3));
}

// Deliver the same movement samples at shared times, including a change
// of display cadence, a short stop, and putting a foot down in a bend.
function corner(rate, sign, base) {
  const driver = new Driver(C), p = driver.person;
  const c = { sf: { groundAt: () => 0 }, cam: { position: {} }, yaw: -Math.PI };
  p.far = 20;
  const rows = [];
  let x = 0, z = 0, tick = 0, contacts = 0, worst = 0, air = 0;
  try {
    for (const [speed, turn, n] of [
      [0, 0, 24], [1.25, 0, 30], [2.1, .35, 32], [3.2, .55, 38], [4.55, .8, 37],
      [4.8, .5, 45], [4.6, 0, 34], [2.15, -.6, 32], [1.2, -.85, 35],
      [0, -.85, 5], [1.4, -.5, 34], [0, -.5, 30]
    ]) {
      const w = sign * turn;
      for (let j = 0; j < n; j++) {
        const parts = rate || [1, 4, 2, 4, 1, 2][tick % 6], dt = 1 / (60 * parts);
        for (let i = 0; i < parts; i++) {
          x += speed * dt * Math.sin(w); z += speed * dt * Math.cos(w);
          Object.assign(c.cam.position, { x, z, y: 1.68 });
          c.yaw = w - Math.PI;
          driver.move(c, 0, dt);
          C.walk(p, driver, (tick + (i + 1) / parts) / 60, bones, 0);
        }
        for (let a = 0; a < 6; a++) {
          const q = sole(p.b, a < 3 ? 0 : 1, a % 3, bones, 0);
          assert(q[1] > -.0001);
          if (!base) rows.push(q);
          else {
            const b = base[tick * 6 + a], d = Math.hypot(q[0] - b[0], q[1] - b[1], q[2] - b[2]);
            air = Math.max(air, d);
            if (q[1] < .0005 && b[1] < .0005) { contacts++; worst = Math.max(worst, d); }
          }
        }
        tick++;
      }
    }
  } finally { driver.remove(); }
  assert(!C.driver && !C.draw.list.length);
  if (!base) return rows;
  assert(contacts > 200 && worst < .001 && air < .012);
  console.log('Bend and resume', sign, rate * 60 || 'mixed', 'planted / all mm', (worst * 1000).toFixed(3), (air * 1000).toFixed(3));
}
for (const sign of [-1, 1]) {
  const base = corner(1, sign);
  for (const rate of [2, 4, 0]) corner(rate, sign, base);
}
