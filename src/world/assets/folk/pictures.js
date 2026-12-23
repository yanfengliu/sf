// Array textures filled layer by layer from a pool of workers, a few megabytes a frame, so that nobody arriving makes the picture stutter.
import * as THREE from 'three';
const BUDGET = 1.3e6; // bytes copied to the graphics card per frame
export class Pictures {
  constructor(engine) { this.gl = engine.r.getContext(); this.r = engine.r; this.bptc = this.gl.getExtension('EXT_texture_compression_bptc'); this.rgtc = this.gl.getExtension('EXT_texture_compression_rgtc'); this.aniso = this.gl.getExtension('EXT_texture_filter_anisotropic'); this.jobs = new Map(); this.next = 0; this.pool = []; this.queue = []; this.up = []; this.crew = Math.min(8, Math.max(2, (navigator.hardwareConcurrency || 4) >> 1)); }
  // kind: rgb and rgba are colours (sRGB), xy two plain numbers.
  array(size, layers, kind) {
    const gl = this.gl, block = kind === 'xy' ? this.rgtc : this.bptc, F = kind === 'xy' ? block ? block.COMPRESSED_RED_GREEN_RGTC2_EXT : gl.RGBA8 : block ? block.COMPRESSED_SRGB_ALPHA_BPTC_UNORM_EXT : gl.SRGB8_ALPHA8, t = gl.createTexture(), n = Math.log2(size) + 1, st = this.r.state; st.activeTexture(gl.TEXTURE0); st.bindTexture(gl.TEXTURE_2D_ARRAY, t); gl.texStorage3D(gl.TEXTURE_2D_ARRAY, n, F, size, size, layers); gl.texParameteri(gl.TEXTURE_2D_ARRAY, gl.TEXTURE_MIN_FILTER, gl.LINEAR_MIPMAP_LINEAR); gl.texParameteri(gl.TEXTURE_2D_ARRAY, gl.TEXTURE_MAG_FILTER, gl.LINEAR); gl.texParameteri(gl.TEXTURE_2D_ARRAY, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE); gl.texParameteri(gl.TEXTURE_2D_ARRAY, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE); if (this.aniso) gl.texParameterf(gl.TEXTURE_2D_ARRAY, this.aniso.TEXTURE_MAX_ANISOTROPY_EXT, 4);
    { const q = new Uint8Array(block ? 16 : 4); if (block) gl.compressedTexSubImage3D(gl.TEXTURE_2D_ARRAY, n - 1, 0, 0, 0, 1, 1, 1, F, q); else gl.texSubImage3D(gl.TEXTURE_2D_ARRAY, n - 1, 0, 0, 0, 1, 1, 1, gl.RGBA, gl.UNSIGNED_BYTE, q); } // makes the driver set the memory aside now, not in the middle of a walk
    st.unbindTexture();
    const o = new THREE.ExternalTexture(t); o.info = { t, size, layers, kind, format: F, block: !!block }; return o;
  }
  // Decode `bytes` into layer `z` of an array; resolves once it is on the card.
  put(array, z, bytes) { return new Promise((ok, no) => { const job = this.next++; this.jobs.set(job, { array, z, ok, no }); this.queue.push({ job, bytes, kind: array.info.kind, raw: !array.info.block }); this.feed(); }); }
  feed() { while (this.queue.length) { if (this.pool.filter(q => q.busy).length >= this.crew) return; let w = this.pool.find(q => !q.busy); if (!w) { w = new Worker(new URL('./pictures.worker.js', import.meta.url), { type: 'module' }); w.onmessage = e => { w.busy = false; const j = this.jobs.get(e.data.job); this.jobs.delete(e.data.job); if (e.data.error) j.no(new Error(e.data.error)); else this.up.push({ ...j, ...e.data, l: 0 }); this.feed(); }; w.onerror = e => console.error('[sf] picture worker', e.message); this.pool.push(w); } w.busy = true; const q = this.queue.shift(); q.bytes = q.bytes.slice(); w.postMessage(q, [q.bytes.buffer]); } } // a copy of just this picture: a view would take the whole file along
  // Copies what has arrived; call once a frame. all: no limit (loading, stills).
  flush(all = false) {
    if (!this.up.length) return; const gl = this.gl, st = this.r.state; let left = all ? 1e12 : BUDGET; st.activeTexture(gl.TEXTURE0); gl.pixelStorei(gl.UNPACK_FLIP_Y_WEBGL, false); gl.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL, false); gl.pixelStorei(gl.UNPACK_ALIGNMENT, 4); gl.pixelStorei(gl.UNPACK_COLORSPACE_CONVERSION_WEBGL, gl.NONE);
    while (this.up.length && left > 0) { const u = this.up[0], { t, format, block } = u.array.info; st.bindTexture(gl.TEXTURE_2D_ARRAY, t); while (u.l < u.levels.length && left > 0) { const d = u.levels[u.l], w = Math.max(1, u.size >> u.l), y = u.y ?? 0, step = all ? w : Math.max(4, Math.floor(left / (d.length / w)) & ~3), h = w <= 256 ? w : Math.min(w - y, step), q = d.length / w, part = h === w ? d : d.subarray(y * q, (y + h) * q); // large sizes go in bands of rows
      if (block) gl.compressedTexSubImage3D(gl.TEXTURE_2D_ARRAY, u.l, 0, y, u.z, w, h, 1, format, part); else gl.texSubImage3D(gl.TEXTURE_2D_ARRAY, u.l, 0, y, u.z, w, h, 1, gl.RGBA, gl.UNSIGNED_BYTE, part); left -= part.length; if (y + h < w) u.y = y + h; else { u.l++; u.y = 0; } } if (u.l === u.levels.length) { this.up.shift(); u.levels = null; u.ok(); } }
    st.unbindTexture();
  }
  get busy() { return this.jobs.size + this.up.length; }
}
