import * as THREE from 'three';
// Big tables and buffers that come while somebody is already looking around. They go to the graphics card a little with every frame, so that no single frame has to wait for tens of megabytes.
const STEP = 3e6; // bytes a frame
const KIND = { Int8Array: 5120, Uint8Array: 5121, Int16Array: 5122, Uint16Array: 5123, Uint32Array: 5125, Float32Array: 5126 };
class Trickle {
  constructor(engine) { this.r = engine.r; this.jobs = []; (engine.sets ??= []).push(this); }
  // n pieces of so many bytes; put(from, to) sends some of them. Resolves when all are there.
  add(n, bytes, put) { return new Promise(ok => { if (n) this.jobs.push({ n, bytes, put, at: 0, ok }); else ok(); }); }
  flush() { let room = STEP; while (room > 0 && this.jobs.length) { const j = this.jobs[0], k = Math.min(j.n - j.at, Math.max(1, Math.floor(room / j.bytes))); j.put(j.at, j.at + k); j.at += k; room -= k * j.bytes; if (j.at === j.n) { this.jobs.shift(); j.ok(); } } }
  main() {} shadow() {}
  // A table of four numbers per texel, row by row. Its copy in main memory is dropped at the end.
  texture(t) { const { data, width, height } = t.image, line = width * 4; return this.add(height, data.byteLength / height, (a, b) => { for (let y = a; y < b; y++) t.addUpdateRange(y * line, line); t.needsUpdate = true; this.r.initTexture(t); if (b === height) t.image.data = null; }); }
  // An array for the corners of a mesh (size: numbers per corner), or for its index. -> [attribute, promise]
  buffer(array, { size = 1, normalized = false, index = false } = {}) {
    const gl = this.r.getContext(), target = index ? gl.ELEMENT_ARRAY_BUFFER : gl.ARRAY_BUFFER, b = gl.createBuffer(), B = array.BYTES_PER_ELEMENT, raw = f => { const was = gl.getParameter(gl.VERTEX_ARRAY_BINDING); gl.bindVertexArray(null); gl.bindBuffer(target, b); f(); gl.bindBuffer(target, null); gl.bindVertexArray(was); }; // the list of buffers that three.js has in force is put aside meanwhile
    raw(() => gl.bufferData(target, array.byteLength, gl.STATIC_DRAW)); return [new THREE.GLBufferAttribute(b, KIND[array.constructor.name], size, B, array.length / size, normalized), this.add(array.length, B, (i, j) => raw(() => gl.bufferSubData(target, i * B, array, i, j - i)))];
  }
}
const all = new WeakMap(); export const trickle = engine => { let t = all.get(engine); if (!t) all.set(engine, t = new Trickle(engine)); return t; };
