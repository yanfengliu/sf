// Exercise both the simulated net and the landmark worker's actual output.
// node tools/flagtest.mjs
import assert from 'node:assert/strict';
import * as THREE from 'three';
import { frame } from '../src/engine/materials.js';
import { ACROSS, DOWN, COLS, POINTS, Cloth, RATE } from '../src/world/assets/landmarks/cloth.js';
import { Flags, gust } from '../src/world/assets/landmarks/wind.js';
import { Recorder } from '../src/world/assets/landmarks/recorder.js';
import { flag } from '../src/world/assets/landmarks/kit.js';
import plaza from '../regions/civic-center/plaza.js';

const span = (p, i, q, j) => Math.hypot(p[i] - q[j], p[i + 1] - q[j + 1], p[i + 2] - q[j + 2]);
let stretch = 0, jump = 0, checks = 0;
function pinned(c) {
  const p = c.shown;
  for (let j = 0; j <= DOWN; j++) for (let k = 0; k < 3; k++) {
    assert(Math.abs(p[j * 3 * COLS + k] - c.axis[k] * c.height * j / DOWN) < 1e-6, 'loose hoist');
  }
}
function crosswind(width, height, axis) {
  const nets = [60, 120, 240].map(() => new Cloth(width, height, .73, 1, 0, 0, axis));
  const c = nets[0], fly = ACROSS * 3;
  const before = c.shown.slice();
  let calm, lifted, reversed, max = -Infinity, min = Infinity;
  for (let i = 0; i <= 12 * 240; i++) {
    const t = i / 240;
    for (let n = 0; n < nets.length; n++) {
      if (i % (4 >> n)) continue;
      const p = nets[n].advance(t, t > 8 ? -1 : 1, 0, t > 4 ? 1.1 : 0, gust, 224, 2478);
      pinned(nets[n]);
      if (!(i % 4) && n) { assert.deepEqual(p, c.shown); checks++; }
    }
    if (i % 4) continue;
    const p = c.shown;
    if (t === 4) calm = p[fly + 1] / width;
    if (t === 8) lifted = p[fly] / width;
    if (t === 12) reversed = p[fly] / width;
    if (t > 6 && t < 8) { max = Math.max(max, p[fly + 2]); min = Math.min(min, p[fly + 2]); }
    for (let k = 0; k < POINTS; k++) {
      const j = k * 3;
      if (k % COLS) stretch = Math.max(stretch, span(p, j, p, j - 3) * ACROSS / width - 1);
      if (k >= COLS) stretch = Math.max(stretch, span(p, j, p, j - COLS * 3) * DOWN / height - 1);
      jump = Math.max(jump, span(p, j, before, j) * RATE);
    }
    before.set(p);
  }
  assert(calm < -.65, 'hung like a board in still air');
  assert(lifted > .6 && reversed < -.6, 'failed to turn downwind');
  assert(max - min > .11 * width, 'no movement at fly');
  assert(stretch < .035 && jump < 16, 'overstretched mesh or sudden jump');
}
crosswind(2.75, 1.68);
crosswind(1.5, .9);
crosswind(8.6, 4.6);
crosswind(1.3, 1, [0, -.8, -.6]);

function square(near) {
  const r = new Recorder(near);
  plaza(r, near);
  const pack = r.single();
  assert(!pack.names.includes('square, flags'));
  assert.equal(pack.flags.length, 35);
  assert(pack.flags.every(f => f.lines && f.design.bars.length > 0));
  return pack.flags;
}
const far = square(false), near = square(true);
assert.deepEqual(far, near);
const scene = new THREE.Scene(), casters = new THREE.Scene();
const group = new Flags({ opaque: scene, casters });
group.layer = () => 0; // No DOM canvas here. The browser check compiles and paints.
assert(group.shadow.moves && group.main.geometry === group.shadow.geometry);
assert.equal(group.main.material.side, THREE.DoubleSide);
const eye = new THREE.PerspectiveCamera(60, 16 / 9, .05, 1800);
eye.position.set(246, 23.79, 2492);
eye.lookAt(224, 19, 2478);
eye.updateMatrixWorld(true);
const site = { far: { lines: { show: 0 } }, flags: far };
group.update(eye, 780, [], [site]);
assert(!group.main.visible && !group.shadow.visible && !group.live.size, 'flags without masts');
site.far.lines.show = 1;
group.update(eye, 780, [], [site]);
assert(group.live.size > 0 && group.main.visible && group.shadow.visible);
const first = new Map(group.live);
site.flags = near;
frame.uTime.value += 1 / RATE;
group.update(eye, 780, [], [site]);
assert.equal(first.size, group.live.size);
for (const [k, c] of first) {
  assert.equal(group.live.get(k), c, 'pose reset on detail change');
  pinned(c);
}
const g = group.main.geometry, data = g.attributes.position.data;
assert.equal(data.updateRanges[0].count, g.drawRange.count / (6 * ACROSS * DOWN) * POINTS * data.stride);
assert(data.array.every(Number.isFinite));

const r = new Recorder(), mesh = r.geo();
mesh.at(1, 10, 5, Math.PI / 2);
flag(mesh, 2, 4, 0, 3, 1.5, 'us');
r.put('test', mesh);
const raw = r.out();
assert.equal(raw.meshes.length, 0);
assert.deepEqual(raw.flags[0].a, [1, 14, 3]);
assert.deepEqual(raw.flags[0].b, [1, 12.5, 3]);
frame.uTime.value += 2;
group.update(eye, 780, [], []);
assert.equal(group.live.size, 0);
assert(!group.main.visible && !group.shadow.visible);
// A diagonal staff, completely behind the eye. Its shadow reaches the
// ground in front of the eye only for the second lighting direction.
const tilted = { ...raw.flags[0], b: [1, 12.8, 2.1] };
eye.position.set(1, 2, -8); eye.lookAt(1, 2, -9); eye.updateMatrixWorld(true);
frame.uLightDir.value.set(0, 1, 0);
group.update(eye, 780, [tilted], []);
assert(!group.main.visible);
frame.uLightDir.value.set(0, 1, 2).normalize();
group.update(eye, 780, [tilted], []);
assert(group.shadow.visible);
const cloth = [...group.live.values()][0];
pinned(cloth);
assert(Math.abs(cloth.axis[1] + .8) < 1e-6 && Math.abs(cloth.axis[2] + .6) < 1e-6);

// Crossing the subdivision range keeps the same pose at each knot.
// The corners of neighbouring patches touch, including their normals.
eye.position.set(1, 14, 6); eye.lookAt(1, 14, 3); eye.updateMatrixWorld(true);
group.update(eye, 780, [tilted, tilted], []);
assert.equal(group.main.geometry.drawRange.count, 4 * ACROSS * DOWN * 6);
assert.equal(group.live.size, 1);
const buf = group.main.geometry.attributes.position.data;
const point = j => buf.array.slice(j * buf.stride, (j + 1) * buf.stride);
for (let j = 0; j <= DOWN; j++) assert.deepEqual(point(j * COLS + ACROSS), point(POINTS + j * COLS));
for (let i = 0; i <= ACROSS; i++) assert.deepEqual(point(DOWN * COLS + i), point(2 * POINTS + i));
assert.deepEqual(point(0).slice(0, 3), Float32Array.from(tilted.a));
assert.deepEqual(point(2 * POINTS + DOWN * COLS).slice(0, 3), Float32Array.from(tilted.b));
assert.equal([...group.live.values()][0], cloth);
console.log('Flag positions', { checks, stretch, jump, masts: near.length, inView: first.size });
