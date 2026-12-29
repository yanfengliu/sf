// Emulate the renderer's versioned upload of the draw list.
import assert from 'node:assert/strict';
import * as THREE from 'three';
import { Group, COPY_BITS, WIDE, teach } from '../src/engine/batch.js';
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
  return Array.from(gpu.subarray(WIDE, WIDE + 2), i => i & mask);
}
assert.deepEqual(draw(0, 64), [0, 64]);
assert.deepEqual(draw(1, 33), [1, 33]); // the old test gave these two lists the same total
assert.deepEqual(draw(1, 33), [1, 33]); assert.equal(uploads, 2);
draw(1, 33, -.5); assert.equal(uploads, 3);
group.begin(); group.put(1, 1, -.5); group.put(1, 33, 1); group.end(); sync();
assert.equal(gpu[0] >>> COPY_BITS, 1);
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
