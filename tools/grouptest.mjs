// Emulate the renderer's versioned upload of the draw list.
import assert from 'node:assert/strict';
import * as THREE from 'three';
import { Group, CopyData, COPY_BITS, WIDE, teach } from '../src/engine/batch.js';
const r = { extensions: { has: () => false, get: () => null }, getContext: () => ({}) };
const geo = new THREE.BufferGeometry().setIndex([0, 1, 2]);
const group = new Group({ r }, new THREE.Scene(), geo, new THREE.MeshBasicMaterial(), { start: [0, 3], count: [3, 3] });
const mask = (1 << COPY_BITS) - 1;
let texture, version, gpu, uploads = 0;
function sync() {
  const t = group.own.tList.value;
  if (t !== texture || t.version !== version) {
    uploads++; texture = t; version = t.version; gpu = t.image.data.slice();
  }
}
function draw(a, b, fade = 1) {
  group.begin(); group.put(0, a, fade); group.put(0, b, 1); group.end(); sync();
  const w = texture.image.width;
  return Array.from(gpu.subarray(w, w + 2), i => i & mask);
}
assert.deepEqual(draw(0, 64), [0, 64]);
assert(texture.image.width <= WIDE / 8);
assert.deepEqual(draw(1, 33), [1, 33]); // the old test gave these two lists the same total
assert.deepEqual(draw(1, 33), [1, 33]); assert.equal(uploads, 2);
draw(1, 33, -.5); assert.equal(uploads, 3);
group.begin(); group.put(1, 1, -.5); group.put(1, 33, 1); group.end(); sync();
assert.equal(gpu[0] >>> COPY_BITS, 1);
// Exercise the shader's row addressing while a small group grows. Keep
// both the first and last copies when a run needs more room in the middle.
for (const n of [125, 127, 511, WIDE - 1, WIDE + 5]) {
  group.begin(); group.put(1, 77, -.5); group.run(0, 0, n); group.put(1, 78, 1); group.end(); sync();
  const w = texture.image.width;
  assert(w >= Math.min(n + 2, WIDE) && w <= WIDE);
  const read = i => gpu[(1 + Math.floor(i / WIDE)) * w + i % WIDE] & mask;
  assert.equal(gpu[0], 0); assert.equal(gpu[1], (1 << COPY_BITS) + n);
  for (let i = 0; i < n; i++) assert.equal(read(i), i);
  assert.deepEqual([read(n), read(n + 1)], [77, 78]);
}
group.begin(); group.run(0, 0, WIDE + 30); group.end(); sync();
assert.equal(gpu[WIDE * 2 + 29] & mask, WIDE + 29);

// A camera may have no copies to draw for many frames before returning.
for (let i = 0; i < 3; i++) {
  group.begin(); group.end();
  assert.equal(group.visible, false); assert.equal(group._multiDrawCount, 0);
  assert(group.per.every(n => n === 0));
}
assert.deepEqual(draw(4, 7), [4, 7]);
assert.equal(group.num[0], 2);

function spans(n, part) {
  group.spans(true);
  for (let i = 0; i < n; i++) group.span(part, i * 2, 1);
  group.spans(false); sync();
  assert.equal(group._multiDrawCount, n);
  for (let i = 0; i < n; i++) assert.equal(gpu[i], (part << COPY_BITS) + i * 2);
}
spans(19, 1); const before = uploads;
spans(19, 1); spans(0, 0); spans(8, 1); assert.equal(uploads, before);
spans(8, 0); assert.equal(uploads, before + 1);
spans(5 * WIDE, 0); // extends the list and swaps in a new texture
// Fences have a large draw array already. The list has to grow without
// waiting for the draw array to run out, even across a full row.
const fence = new Group({ r }, new THREE.Scene(), geo, group.material, { start: [0], count: [3] }, { room: 4096 });
for (const n of [3, 127, 257, 1665, WIDE + 1, 4097]) {
  fence.spans(true);
  for (let i = 0; i < n; i++) fence.span(0, i * 2, 1);
  fence.spans(false);
  const { image } = fence.own.tList.value;
  assert(image.width >= Math.min(n, WIDE));
  for (let i = 0; i < n; i++) assert.equal(image.data[Math.floor(i / WIDE) * image.width + i % WIDE], i * 2);
}
console.log('Changed copies and ranges upload correctly, and the same list stays on the card');

// A restored context can keep the renderer but replace its extension.
let ext, plain = 0, instanced = 0;
const renderer = { extensions: { has: () => !!ext, get: () => ext } };
for (let i = 1; i <= 2; i++) {
  ext = {
    multiDrawElementsWEBGL() { plain++; },
    multiDrawElementsInstancedWEBGL(m, a, b, t, s, d, copies) { assert.equal(copies, group.num); instanced++; },
  };
  teach(renderer);
  const wrapped = ext.multiDrawElementsWEBGL;
  teach(renderer); assert.equal(ext.multiDrawElementsWEBGL, wrapped);
  ext.multiDrawElementsWEBGL(4, [], 0, 2, group._multiDrawStarts, 0, 1);
  ext.multiDrawElementsWEBGL(4, [], 0, 2, new Int32Array(1), 0, 1);
  assert.equal(plain, i); assert.equal(instanced, i);
}

// A single row may be shorter. The shader still wraps at 4096 texels,
// after 1024 static matrices or 512 moving ones with a previous frame.
for (const moving of [false, true]) {
  const across = moving ? 512 : 1024, stride = moving ? 32 : 16;
  for (const n of [0, 1, 7, 255, across - 1, across, across + 1, 3 * across + 5]) {
    const d = new CopyData(n, moving), t = d.uniform.value;
    assert.equal(t.image.width * 4, Math.min(across, Math.max(1, n)) * stride);
    assert.equal(t.image.height, Math.max(1, Math.ceil(n / across)));
    const m = new THREE.Matrix4();
    for (let i = 0; i < n; i++) {
      d.set(i, m.makeTranslation(i, 2, -1).elements, 0);
      if (moving) d.was(i, m.makeTranslation(i - 1, 3, 5).elements, 0);
      d.tint(i, [1, i, 0], 0);
    }
    const before = t.version;
    d.send();
    assert.equal(t.version, before + 1);
    for (let i = 0; i < n; i++) {
      const at = Math.floor(i / across) * 4 * t.image.width + i % across * stride;
      assert.equal(t.image.data[at + 3], i);
      assert.equal(t.image.data[at + 13], i);
      if (moving) assert.equal(t.image.data[at + 19], i - 1);
    }
  }
}
console.log('Static and moving copy tables preserve matrix, tint and previous position across row boundaries.');
