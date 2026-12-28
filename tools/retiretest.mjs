// Device storage, draw order and first use of a page after a round trip.
import assert from 'node:assert/strict';
import * as THREE from 'three';
import { Pages, aim } from '../src/engine/batch.js';

// A small buffer store that refuses a write beyond the end of a buffer.
let armed = false;
const events = [], bindings = new Map(), vertex = {};
const gl = {
  ARRAY_BUFFER: 1, ELEMENT_ARRAY_BUFFER: 2, COPY_READ_BUFFER: 3, COPY_WRITE_BUFFER: 4,
  VERTEX_ARRAY_BINDING: 5, STATIC_DRAW: 6, current: vertex,
  createBuffer() { return {}; }, deleteBuffer(b) { if (b.page) events.push([b, 0]); b.deleted = true; },
  bindBuffer(target, b) { bindings.set(target, b); },
  bindVertexArray(v) { this.current = v; }, getParameter(k) { assert.equal(k, this.VERTEX_ARRAY_BINDING); return this.current; },
  bufferData(target, value, usage) {
    assert.equal(usage, this.STATIC_DRAW);
    const b = bindings.get(target); assert(b && !b.deleted);
    b.data = typeof value === 'number' ? new Uint8Array(value) : new Uint8Array(value.buffer, value.byteOffset, value.byteLength).slice();
    if (typeof value === 'number') { b.page = true; if (armed) events.push([b, value]); }
  },
  copyBufferSubData(a, b, offset, to, size) {
    const src = bindings.get(a), dest = bindings.get(b);
    assert(src && dest && !src.deleted && !dest.deleted); assert(src.data.length >= offset + size);
    dest.data.set(src.data.subarray(offset, offset + size), to);
  }
};
const mat = () => new THREE.RawShaderMaterial({ vertexShader: 'void main() {}', fragmentShader: 'void main() {}' });
const camera = new THREE.PerspectiveCamera(40, 1, .01, 30000); aim(camera);
const layout = { position: [Float32Array, 3, false], colour: [Uint8Array, 4, true] };
const parts = { start: [0], count: [3] }, ball = [0, 0, -4, 3];
const contents = i => ({ position: new Float32Array(9).fill(i + .25), colour: new Uint8Array(12).fill(i), index: Uint32Array.of(0, 2, 1) });
const buffers = p => [p.g.attributes.position.buffer, p.g.attributes.colour.buffer, p.g.index.buffer];
const sizes = p => buffers(p).map(b => b?.data.length ?? 0);
function verify(h, id) {
  const source = contents(id);
  const p = h.p;
  assert.deepEqual(sizes(p), [36, 12, 24]);
  for (const [k, b] of buffers(p).entries()) {
    const bytes = new Uint8Array(Object.values(source)[k].buffer);
    assert.deepEqual(b.data.subarray(0, bytes.length), bytes);
  }
  for (const m of p.tiles.meshes) { p.tiles.cull(m, 4); assert.equal(m._multiDrawCount, 1); assert.equal(m._multiDrawStarts[0], 0); assert.equal(m._multiDrawCounts[0], 3); }
}
for (const blend of [false, true]) {
  events.length = 0; armed = false;
  const e = { r: { getContext: () => gl }, opaque: new THREE.Scene(), casters: new THREE.Scene(), sets: [], frameNo: 0 };
  const step = (frames = 1, dt = .5) => { e.frameNo += frames; e.dt = dt; for (const set of e.sets) set.flush?.(); };
  const pool = new Pages(e, { main: mat(), shadow: mat() }, layout, { verts: 3, slots: 1, blend });
  const reserved = pool.page();
  const put = i => pool.put(contents(i), 3, ball, parts);
  const first = [1, 2, 3, 4, 5].map(put), pages = pool.list.slice(), refs = pages.map(buffers);
  for (const p of pages) p.tiles.soft?.open();
  assert.equal(first[0].p, reserved); assert.equal(pages.length, 5);
  armed = true;
  const drawOrder = e.opaque.children.map(m => m.id);
  step(); first.forEach((h, i) => verify(h, i + 1));
  for (const i of [0, 3, 4, 2, 1]) pool.drop(first[i]);
  if (blend) { step(500, .02); assert(pages.every(p => p.used)); step(); }
  const after = e.frameNo;
  assert(pages.every(p => !p.used)); step(239); assert.equal(events.length, 0);
  step(); assert.equal(events.length, 3); step(); assert.equal(events.length, 6);
  assert.equal(e.frameNo, after + 241);
  assert.deepEqual(pages.map(sizes), [[36, 12, 24], [36, 12, 24], [36, 12, 24], [0, 0, 0], [0, 0, 0]]);
  const next = [11, 12, 13, 14].map(put);
  if (blend) {
    const h = pool.hold(3, 3, ball, parts); next.push(h);
    assert.deepEqual(sizes(h.p), [36, 12, 24]); assert(!h.p.tiles.show[0]);
    for (const [k, a] of Object.entries(contents(15))) { pool.fill(h, k, 0, a.subarray(0, 2)); pool.fill(h, k, 2, a.subarray(2)); }
    pool.open(h);
  } else next.push(put(15));
  step(); assert.equal(events.length, 12);
  next.forEach((h, i) => {
    assert.equal(h.p, pages[i]); verify(h, i + 11);
    buffers(h.p).forEach((b, j) => {
      if (i < 3) assert.equal(b, refs[i][j]);
      else { assert.notEqual(b, refs[i][j]); assert(refs[i][j].deleted); }
    });
  });
  assert.deepEqual(e.opaque.children.map(m => m.id), drawOrder);
  // Empty and reclaim a page just before the grace period expires.
  for (const h of next) pool.drop(h);
  step(); step(237);
  const resumed = [21, 22, 23, 24, 25].map(put);
  step(400); assert.equal(events.length, 12);
  resumed.forEach((h, i) => verify(h, i + 21));
  assert.equal(gl.current, vertex); assert.equal(bindings.get(gl.COPY_WRITE_BUFFER), null);
}
console.log('Empty pages release their buffers gradually and return in the same draw order');
