import * as THREE from 'three';
// Big tables and buffers that come while somebody is already looking around. They go to the graphics card a little with every frame, so that no single frame has to wait for tens of megabytes.
const STEP = 3e6; // bytes a frame
const KIND = { Int8Array: 5120, Uint8Array: 5121, Int16Array: 5122, Uint16Array: 5123, Uint32Array: 5125, Float32Array: 5126 };
class Trickle {
  constructor(engine) { this.r = engine.r; this.jobs = []; (engine.sets ??= []).push(this); }
  // n pieces of so many bytes; put(from, to) sends some of them. Resolves when all are there.
  add(n, bytes, put) { return new Promise(ok => { if (n) this.jobs.push({ n, bytes, put, at: 0, ok }); else ok(); }); }
  // The final piece can cross the budget. Include it in the same submission.
  flush() { let room = STEP; while (room > 0 && this.jobs.length) { const j = this.jobs[0], k = Math.min(j.n - j.at, Math.ceil(room / j.bytes)); if (j.put(j.at, j.at + k) === false) { j.at = 0; return; } j.at += k; room -= k * j.bytes; if (j.at === j.n) { this.jobs.shift(); j.ok(); } } }
  main() {} shadow() {}
  // A table of four numbers per texel, row by row. Its copy in main memory is dropped at the end.
  texture(t) {
    const { data, width, height } = t.image, r = this.r, gl = r.getContext();
    // Three sends each update range as a single row. Use a CPU view of the
    // same array to send all the rows that fit in a single rectangle.
    const src = new THREE.DataTexture(null, width, 1, t.format, t.type), at = new THREE.Vector2(), line = width * 4;
    const unpack = [gl.UNPACK_FLIP_Y_WEBGL, gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL, gl.UNPACK_ALIGNMENT, gl.UNPACK_COLORSPACE_CONVERSION_WEBGL, gl.UNPACK_ROW_LENGTH, gl.UNPACK_IMAGE_HEIGHT, gl.UNPACK_SKIP_PIXELS, gl.UNPACK_SKIP_ROWS, gl.UNPACK_SKIP_IMAGES];
    // If a context is lost partway, start with the first row again. The
    // source bytes remain available until the last row reaches the GPU.
    let restart = false;
    const lost = () => { t.dispose(); restart = true; };
    return this.add(height, data.byteLength / height, (a, b) => {
      if (gl.isContextLost() || a && restart) return false;
      const state = r.state, prior = unpack.map(k => state.getParameter(k)), slot = gl.getParameter(gl.ACTIVE_TEXTURE), ready = t.source.dataReady;
      state.activeTexture(gl.TEXTURE0);
      const bound = gl.getParameter(gl.TEXTURE_BINDING_2D);
      try {
        if (!a) { restart = false; r.domElement.addEventListener('webglcontextlost', lost); t.needsUpdate = true; }
        t.source.dataReady = false; // allocate without also sending the whole table
        src.image.data = data.subarray(a * line, b * line); src.image.height = b - a;
        r.copyTextureToTexture(src, t, null, at.set(0, a));
      } finally {
        t.source.dataReady = ready;
        unpack.forEach((k, i) => state.pixelStorei(k, prior[i]));
        if (bound) state.bindTexture(gl.TEXTURE_2D, bound, gl.TEXTURE0); else state.unbindTexture();
        state.activeTexture(slot);
      }
      if (gl.isContextLost()) return false;
      if (b === height) { r.domElement.removeEventListener('webglcontextlost', lost); t.image.data = null; }
    });
  }
  // An array for the corners of a mesh (size: numbers per corner), or for its index. -> [attribute, promise]
  buffer(array, { size = 1, normalized = false, index = false } = {}) {
    const gl = this.r.getContext(), target = index ? gl.ELEMENT_ARRAY_BUFFER : gl.ARRAY_BUFFER, b = gl.createBuffer(), B = array.BYTES_PER_ELEMENT, raw = f => { const was = gl.getParameter(gl.VERTEX_ARRAY_BINDING); gl.bindVertexArray(null); gl.bindBuffer(target, b); f(); gl.bindBuffer(target, null); gl.bindVertexArray(was); }; // the list of buffers that three.js has in force is put aside meanwhile
    raw(() => gl.bufferData(target, array.byteLength, gl.STATIC_DRAW)); return [new THREE.GLBufferAttribute(b, KIND[array.constructor.name], size, B, array.length / size, normalized), this.add(array.length, B, (i, j) => raw(() => gl.bufferSubData(target, i * B, array, i, j - i)))];
  }
}
const all = new WeakMap(); export const trickle = engine => { let t = all.get(engine); if (!t) all.set(engine, t = new Trickle(engine)); return t; };
