// CPU-only wheel positions, motion history and car lookups.
//   node tools/life/rolling.mjs
import assert from 'node:assert/strict';
import { Matrix4, PerspectiveCamera } from 'three';
import { carNames, wheelMatrix } from '../../src/world/assets/cars.js';
import { rolled } from '../../src/app/panel.js';
import { Rolling } from '../../src/world/life/rolling.js';

// No mesh or shader uploads. Model one vehicle with four independently
// posed wheels, at the last of two slots so a stride error reaches the end.
const camera = new PerspectiveCamera(50, 1, .05, 900);
camera.position.set(0, 4, 12);
camera.lookAt(0, 0, 0);
camera.updateMatrixWorld();
const front = -1.23, rear = 1.44, R = .334;
const wheels = [front, rear].flatMap(z => [1, -1].map(side => ({ x: .8 * side, y: R, z, side, front: z < 0 })));
const car = { H: 1.5, W: 1.8, L: 4.6, R, front, rear, wheels, body: [0, 1, 2, 3], pane: [4, -1, 5, 6], wheel: [7, 8] };
function batch() { return { rows: [], begin() { this.rows.length = 0; }, put(...args) { this.rows.push(args); }, end() {} }; }
const D = new Float32Array(10 * 32), s = 1, row = () => new Uint8Array(2);
const C = Object.assign(Object.create(Rolling.prototype), {
  engine: { camera }, ground: (x, z) => .07 * x + .09 * z,
  models: [car], bodies: batch(), panes: batch(), frame: 1, half: 0, live: [], all: [], queue: [],
  data: { a: D, uniform: { value: { clearUpdateRanges() {}, addUpdateRange() {} } } },
  Q: new Float32Array(2 * 20 * 10), t: new Float64Array(2 * 20),
  a0: new Float64Array(2), a1: new Float64Array(2), on: row(), head: row(), many: row(), kind: row(),
  item: [], M: new Float32Array(24), P: new Float32Array(24), last: new Int32Array(2),
  was: new Float32Array(4), speed: new Float32Array(8),
  d: { s: row(), copy: row(), see: row(), near: row(), alpha: [], dist: [], far: [] }
});
function check(b, run, steer) {
  const body = new Matrix4().set(...D.subarray(b, b + 12), 0, 0, 0, 1);
  for (const [i, w] of wheels.entries()) {
    const expected = wheelMatrix(body, w, R, run, steer).elements;
    for (let j = 0; j < 12; j++) {
      const x = D[b + 32 * (i + 1) + j], y = expected[4 * (j % 4) + (j >> 2)];
      assert.ok(Math.abs(x - y) < 1e-6, 'wheel pose changed');
    }
  }
}

for (const hz of [60, 120, 240]) {
  C.come(s, carNames[0], 0, 7, -2);
  const target = rolled(C, C.get(s));
  for (let i = 0; i < 80; i++) {
    const t = i / hz, dt = i % 29 ? 1 / hz : 0, a = Math.sin(i) * 3, y = i % 7 ? NaN : 0;
    const run = i % 5 === 0 ? -0 : Math.fround(Math.cos(i) * 13000), steer = i % 4 ? Math.fround(Math.sin(i) * .5) : 0;
    const x = Math.fround(Math.sin(t) * 5), z = Math.fround(-Math.cos(t) * 4);
    C.state(0, [s, t, x, z, x + (rear - front) * Math.sin(a), z + (rear - front) * Math.cos(a), y, y, run, -steer, i & 7], 0, 0);
    const last = C.was[2], angle = C.was[3];
    C.update(dt, t);
    C.flush();
    assert.equal(C.n, 1);
    assert.equal(C.Q[10 * (20 + C.head[s])], x);
    assert.equal(C.get(s).blink, (i & 7) >> 1);
    const point = {};
    assert.ok(target(point));
    assert.ok(Math.hypot(point.x - C.get(s).x, point.z - C.get(s).z) < .1);
    check(0, run, steer);
    check(16, dt ? last : run, dt ? angle : steer);
  }
}
// Match opposing layer fades, at glass and wheel transitions and while
// a new car itself is fading in. The pane is absent at the second level.
for (const [f, a, body, glass] of [
  [12, 1, [0, 7, 7, 7, 7], [4]],
  [22, 1, [0, 7, 7, 7, 7, 1, 8, 8, 8, 8], [4]],
  [65, 1, [1, 8, 8, 8, 8, 2], [5]],
  [65, .75, [1, 8, 8, 8, 8], []],
  [69, 0, [], []],
  [70, 1, [1, 2], [5]],
  [235, 1, [2, 3], [5, 6]],
  [1150, 1, [3], [6]]
]) {
  Object.assign(C.d, { far: [f], near: [f < 70], see: [1], alpha: [a] });
  C.main();
  assert.deepEqual(C.bodies.rows.map(r => r[0]), body);
  assert.deepEqual(C.panes.rows.map(r => r[0]), glass);
  if (f === 235) {
    assert.deepEqual(C.bodies.rows, [[2, 0, .5], [3, 0, -.5]]);
    assert.deepEqual(C.panes.rows, [[5, 0, .5], [6, 0, .5]]);
  }
}
// Seven rows hold one close car and one distant car. While the second
// one comes nearer, keep the first one's transform from the prior frame.
let retired = 0;
const small = C.data;
small.a = D.subarray(0, 7 * 32);
small.uniform.value.dispose = () => retired++;
C.own = { tCopy: small.uniform };
const seen = C.own.tCopy;
function approach(t, z) {
  C.state(0, [1, t, t, -8, t + 1, -5, 0, 0, t, .3, 0], 0, 0);
  C.state(0, [0, t, 0, z, 0, z + 3, 0, 0, 4, 0, 0], 0, 0);
  C.update(.05, t);
  const frame = C.frame;
  C.flush();
  assert.equal(C.frame, frame + 1);
}
C.come(0, carNames[0], 0, 13, -1);
try {
  approach(1, -160);
  assert.equal(C.data, small);
  const previous = C.get(1).M.slice();
  approach(1.05, -14);
  assert.equal(retired, 1);
  assert.equal(seen.value, C.data.uniform.value);
  assert.deepEqual(C.data.a.slice(16, 28), previous);
  const room = C.data;
  C.a1[0] = 1.05;
  approach(1.5, -16);
  assert.equal(C.get(0), null);
  C.come(0, carNames[0], 0, 23, 1.54);
  approach(1.55, -12);
  assert.equal(C.data, room);
  assert.deepEqual(C.get(0).M, C.get(0).before);
} finally {
  C.data.uniform.value.dispose();
}
console.log('Rolling wheel, fade, lookup, growth and history checks passed');
