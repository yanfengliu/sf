// node tools/deformtest.mjs — one walker, an arriving cast and the motion kept between frames.
import assert from 'node:assert/strict';
import { Deform, SLOTS, WIDE, TALL, ROUNDS } from '../src/world/assets/folk/deform.js';
import { NUMBERS } from '../src/world/assets/folk/body.js';
import { ROW } from '../src/world/assets/folk/pose.js';

const it = { muscles: [], soft: Array(11).fill([0, 0, 0, 0, 0, 0, 0]), bind: new Float32Array(240) };
const people = Array.from({ length: SLOTS }, (_, i) => ({
  v: { it, base: i * 37, n: i + 3 }, seed: i, row: i, slot: i,
}));
const cast = new Float32Array(SLOTS * ROW), solo = cast.subarray(0, ROW);
for (const p of people) cast[p.row * ROW] = 1;
const targets = d => [...d.aim, ...d.state, ...d.work, d.nrm];
function check(d, capacity) {
  for (const t of targets(d)) {
    assert.equal(t.width, WIDE);
    assert.equal(t.height, capacity * TALL);
    assert.equal(t.viewport.w, SLOTS * TALL);
  }
  assert.equal(d.faces.length, capacity * NUMBERS);
  assert.equal(d.faceT.image.data, d.faces);
  assert.equal(d.faceT.image.height, capacity);
}

for (const hz of [60, 120, 240]) for (const group of [false, true]) {
  const init = new Set(), copies = new Map(), draws = [];
  let lost = false;
  const gl = { fenceSync() {}, flush() {}, getSyncParameter: () => 1, SIGNALED: 1, deleteSync() {}, isContextLost: () => lost };
  const r = {
    domElement: new EventTarget(), compile: () => [], getContext: () => gl,
    initRenderTarget(t) { for (const tex of t.textures) init.add(tex); },
    copyTextureToTexture(from, to) { assert(init.has(to)); copies.set(from, to); },
    setRenderTarget() {}, render(scene) { draws.push(scene.children[0].material.name); },
  };
  const d = new Deform({ r, frameNo: 1 }, {});
  const frame = (n, fresh, pose = cast) => {
    draws.length = 0;
    d.frame(people.slice(0, n), people.slice(n - fresh, n), pose, null, null, 1 / hz, 3);
    assert.equal(draws.length, n && !lost ? 4 + ROUNDS + (fresh ? 2 : 0) : 0);
  };
  const normals = [...d.nrm.textures];
  let disposed = 0;
  for (const t of [...targets(d), d.faceT]) t.addEventListener('dispose', () => disposed++);
  check(d, 1);
  frame(0, 0);
  check(d, 1);
  frame(1, 1, group ? cast : solo);
  frame(1, 0, group ? cast : solo);
  check(d, group ? SLOTS : 1);
  assert.equal(disposed, group ? 8 : 0);
  assert.equal(copies.size, 0);

  // A second actor arrives. Preserve the old targets, positions and
  // velocities if the first actor was already using the smaller images.
  const old = [d.aim[d.k], d.state[d.k]];
  frame(2, 1);
  const prev = d.k ^ 1;
  if (!group) {
    assert.equal(copies.get(old[0].texture), d.aim[prev].texture);
    assert.equal(copies.get(old[1].texture), d.state[prev].texture);
    assert.equal(copies.get(old[1].textures[1]), d.state[prev].textures[1]);
  }
  assert.equal(d.all.tTgt0.value, d.aim[prev].textures[0]);
  assert.equal(d.all.tOld.value, d.state[prev].textures[0]);
  assert.equal(d.all.tVel.value, d.state[prev].textures[1]);
  for (let i = 0; i < 2; i++) assert.equal(normals[i], d.nrm.textures[i]);
  check(d, SLOTS);
  for (let i = 0; i < 4; i++) {
    frame(SLOTS, SLOTS - 2); frame(1, 0); frame(0, 0); frame(2, 2);
    assert.equal(copies.size, group ? 0 : 3);
    assert.equal(disposed, 8);
  }

  lost = true;
  r.domElement.dispatchEvent(new Event('webglcontextlost'));
  frame(2, 0);
  lost = false;
  draws.length = 0;
  d.frame(people.slice(0, 2), [], cast, null, null, 1 / hz, 3);
  assert.equal(draws[1], 'folk-start');
  frame(2, 0);
  assert.equal(copies.size, group ? 0 : 3);
}
console.log('Single walker, cast growth, retained motion and context restart at 60/120/240 Hz passed.');
