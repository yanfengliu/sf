// node tools/uniformtest.mjs
// Exercise the uploader from the installed Three version. The declared
// array can be larger than the span the shader will visit.
import assert from 'node:assert/strict';
import { WebGLUniforms } from 'three/src/renderers/webgl/WebGLUniforms.js';
import { UniformRows } from '../src/engine/rows.js';
import { Deform, SLOTS, ROUNDS, REST, SHORT } from '../src/world/assets/folk/deform.js';
import { ROW } from '../src/world/assets/folk/pose.js';

function upload(limit) {
  let sent;
  const gl = {
    getProgramParameter: () => 1,
    getActiveUniform: () => ({ name: 'uSlot[0]', type: 0x8b52, size: limit }),
    getUniformLocation: () => 1,
    uniform4fv: (_, data) => { assert.equal(sent, null); sent = data; },
  };
  const { seq } = new WebGLUniforms(gl, {});
  return uniform => {
    sent = null;
    WebGLUniforms.upload(gl, seq, { uSlot: uniform });
    return sent;
  };
}

for (const [limit, stride] of [[16, 8], [32, 12], [SLOTS, 4]]) {
  const rows = new UniformRows(limit, stride), send = upload(limit * stride / 4);
  const seen = new Map();
  assert.equal(send(rows.uniform), null);
  for (let j = 0; j <= 2 * limit; j++) {
    const n = Math.abs(limit - j);
    rows.data.fill(NaN);
    rows.data.fill(j - limit, 0, n * stride);
    assert.equal(rows.use(n), n);
    const v = send(rows.uniform);
    if (n === 0) assert.equal(v, null);
    else {
      assert.equal(v.length, n * stride);
      assert(v.every(x => x === j - limit));
      assert.equal(v.buffer, rows.data.buffer);
      if (seen.has(n)) assert.equal(v, seen.get(n));
      seen.set(n, v);
    }
  }
  for (const bad of [-1, 0.5, NaN, limit + 1]) assert.throws(() => rows.use(bad), RangeError);
}

// Follow the actual sequence. Separate programs retain different uniforms.
// New arrivals use a short initial group before joining the regular passes.
// The clothes keep a clock of their own: they take a step (ROUNDS passes) once more than SHORT seconds have gone by since the last one, so at 60
// pictures a second in each, at 120 in every second one, at 240 in every third. Whoever arrives close by hangs first: REST steps at once.
const send = upload(SLOTS), saved = new Map();
let passes = 0, updates = 0, near, young, first = 0; // first: passes of a frame that belong to the new arrivals alone
const r = {
  compile: () => [], getContext: () => ({ fenceSync: () => 1, SIGNALED: 1, getSyncParameter: () => 1, flush() {}, deleteSync() {} }),
  setRenderTarget() {},
  render(scene) {
    const { geometry, material } = scene.children[0];
    const list = passes < first ? young : near;
    const data = send(material.uniforms.uSlot), name = material.name;
    if (data) { saved.set(name, data.slice()); updates++; }
    assert.equal(geometry.instanceCount, list.length);
    const want = list.flatMap(p => [p.v.base, p.v.n, p.row, p.slot]);
    assert.deepEqual(saved.get(name), Float32Array.from(want), name);
    passes++;
  },
};
const d = new Deform({ r, frameNo: 1 }, {});
const it = { muscles: [], soft: Array(11).fill([0, 0, 0, 0, 0, 0, 0]), bind: new Float32Array(240) };
const people = Array.from({ length: SLOTS }, (_, i) => ({
  v: { it, base: i * 37, n: i + 3 }, seed: i, row: i, slot: SLOTS - i - 1,
}));
const pose = new Float32Array(SLOTS * ROW);
for (const p of people) pose[p.row * ROW] = 1;
let owed = 0;
for (const hz of [60, 120, 240]) for (const close of [false, true]) {
  let steps = 0, drawn = 0;
  for (const [n, fresh] of [[0, 0], [SLOTS, SLOTS], [7, 2], [4, 0], [0, 0], [1, 1], [SLOTS, 5]]) {
    near = people.slice(0, n);
    young = near.slice(n - fresh).reverse();
    for (const p of people) p.far = close ? 2 : 40;
    const rests = close && fresh > 0;
    first = fresh ? 2 + (rests ? REST * (ROUNDS + 2) : 0) : 0;
    let step = false;
    if (n) { drawn++; owed += 1 / hz; if (step = owed > SHORT) { owed = 0; steps++; } }
    passes = updates = 0;
    d.frame(near, young, pose, null, null, 1 / hz, 3);
    assert.equal(passes, n ? first + 4 + (step ? ROUNDS : 0) : 0);
    assert(updates >= (n ? 4 : 0) && updates <= passes);
    people.reverse();
  }
  assert(hz === 60 ? steps === drawn : steps < drawn && steps > 0, hz + ' pictures a second: ' + steps + ' steps in ' + drawn);
}
console.log('Three uniform upload, empty and reused door ranges, new arrivals and repeated solve passes on the clock of the clothes at 60/120/240 Hz passed');
