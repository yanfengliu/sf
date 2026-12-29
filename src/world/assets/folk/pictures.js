// Array textures filled layer by layer, a few megabytes a frame, so that nobody arriving makes the picture stutter. Decoding and packing happen in workers;
// while the city loads (rush) one of them has the graphics card do the packing, which is much faster but would show in a moving picture.
import * as THREE from 'three';
const BATCHES = 4; // ordinary jobs decoding or ready to upload
const BUDGET = 1.3e6; // bytes copied to the graphics card per frame
export class Pictures {
  constructor(engine) { this.gl = engine.r.getContext(); this.r = engine.r; this.bptc = this.gl.getExtension('EXT_texture_compression_bptc'); this.rgtc = this.gl.getExtension('EXT_texture_compression_rgtc'); this.aniso = this.gl.getExtension('EXT_texture_filter_anisotropic'); this.jobs = new Map(); this.next = 0; this.pool = []; this.queue = []; this.up = []; this.rush = false; this.crew = Math.min(8, Math.max(2, (navigator.hardwareConcurrency || 4) >> 1)); }
  // kind: rgb and rgba are colours (sRGB), xy two plain numbers.
  // A first sheet covers every layer from its size down before drawing.
  // On block textures a partial write first can make the driver stage
  // each layer separately. Leave those levels for the one complete write.
  array(size, layers, kind, sheetSize = 0, standIn = null) {
    const gl = this.gl, block = kind === 'xy' ? this.rgtc : this.bptc, F = kind === 'xy' ? block ? block.COMPRESSED_RED_GREEN_RGTC2_EXT : gl.RGBA8 : block ? block.COMPRESSED_SRGB_ALPHA_BPTC_UNORM_EXT : gl.SRGB8_ALPHA8;
    const o = new THREE.ExternalTexture(standIn?.sourceTexture ?? null);
    o.info = { size, layers, kind, format: F, block: !!block };
    if (standIn) o.info.next = 0;
    else this.warm(o, true, sheetSize);
    return o;
  }
  // Only the close-up materials use these three large arrays and only
  // after the corresponding slot is complete. Bind the small versions
  // until then. Start when a person approaches, before requesting detail.
  approach(group, hair) {
    if (group.started) return;
    group.started = true;
    if (!this.opening) this.opening = [hair];
    this.opening.push(group.C, group.N);
  }
  warm(o, all, sheetSize = 0) {
    const gl = this.gl, st = this.r.state, info = o.info;
    const { size, layers, format: F, block, next } = info, n = Math.log2(size) + 1;
    const fresh = !info.t, t = info.t ??= gl.createTexture();
    st.activeTexture(gl.TEXTURE0); st.bindTexture(gl.TEXTURE_2D_ARRAY, t);
    if (fresh) { gl.texStorage3D(gl.TEXTURE_2D_ARRAY, n, F, size, size, layers); gl.texParameteri(gl.TEXTURE_2D_ARRAY, gl.TEXTURE_MIN_FILTER, gl.LINEAR_MIPMAP_LINEAR); gl.texParameteri(gl.TEXTURE_2D_ARRAY, gl.TEXTURE_MAG_FILTER, gl.LINEAR); gl.texParameteri(gl.TEXTURE_2D_ARRAY, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE); gl.texParameteri(gl.TEXTURE_2D_ARRAY, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE); if (this.aniso) gl.texParameterf(gl.TEXTURE_2D_ARRAY, this.aniso.TEXTURE_MAX_ANISOTROPY_EXT, 4); }
    // First partial writes clear the rest of the level. Spread the large
    // levels across frames while the detailed pictures are in transit.
    if (!block) {
      gl.pixelStorei(gl.UNPACK_FLIP_Y_WEBGL, false); gl.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL, false);
      gl.pixelStorei(gl.UNPACK_ALIGNMENT, 4); gl.pixelStorei(gl.UNPACK_COLORSPACE_CONVERSION_WEBGL, gl.NONE);
    }
    const q = new Uint8Array(block ? 16 : 4), first = next ?? 0;
    const stop = all ? n : Math.min(n, first + ((size >> first) >= 512 ? 1 : 3));
    for (let i = first; i < stop; i++) {
      const l = next == null ? n - i - 1 : i;
      const w = Math.max(1, size >> l), a = Math.min(4, w);
      if (block && w <= sheetSize) continue;
      if (block) gl.compressedTexSubImage3D(gl.TEXTURE_2D_ARRAY, l, 0, 0, 0, a, a, 1, F, q);
      else gl.texSubImage3D(gl.TEXTURE_2D_ARRAY, l, 0, 0, 0, 1, 1, 1, gl.RGBA, gl.UNSIGNED_BYTE, q);
    }
    st.unbindTexture();
    if (stop === n) { o.sourceTexture = t; info.next = null; }
    else info.next = stop;
  }
  // Decode `bytes` into layer `z` of an array; resolves once it is on the card. fill(): several pictures of one size into layers that follow one another, which costs the graphics card far fewer steps.
  put(array, z, bytes, first = false) { return this.fill(array, z, [bytes], first); }
  fill(array, z, list, first = false) {
    if (!this.rush || !array.info.block) return Promise.all(list.map((bytes, i) => this.hand(array, z + i, 1, job => {
      const q = { job, bytes, kind: array.info.kind, raw: !array.info.block };
      if (first) this.queue.unshift(q); else this.queue.push(q);
      this.feed();
    }, first)));
    const parts = [];
    for (let i = 0; i < list.length; i += 24) { const some = list.slice(i, i + 24); parts.push(this.hand(array, z + i, some.length, job => this.quick({ job, list: some, kind: array.info.kind }), first)); } return Promise.all(parts);
  }
  // A first version of layers 0 to n from one sheet of small tiles. least(): the largest size the card may look at, 0 for all, until better pictures are there.
  sheet(array, bytes, n, size, across) { return this.hand(array, 0, n, job => { this.queue.push({ job, bytes, kind: array.info.kind, raw: !array.info.block, tiles: n, size, across }); this.feed(); }); }
  least(array, lod) { const gl = this.gl, st = this.r.state; st.activeTexture(gl.TEXTURE0); st.bindTexture(gl.TEXTURE_2D_ARRAY, array.info.t); gl.texParameterf(gl.TEXTURE_2D_ARRAY, gl.TEXTURE_MIN_LOD, lod); st.unbindTexture(); }
  hand(array, z, n, send, first = false) { return new Promise((ok, no) => { const job = this.next++; this.jobs.set(job, { array, z, n, ok, no, first }); send(job); }); }
  got(d) {
    const j = this.jobs.get(d.job); this.jobs.delete(d.job);
    if (d.error) { j.no(new Error(d.error)); return; }
    const u = { ...j, ...d, l: 0 };
    // A single close-up makes several requests together. Let the first
    // person pass the queue, after the current transfer. Later arrivals
    // mustn't keep the rest of the crowd waiting.
    if (u.first) {
      const k = this.up.findIndex((q, i) => i > 0 && !q.first);
      if (k >= 0) { this.up.splice(k, 0, u); return; }
    }
    this.up.push(u);
  }
  // The worker receives copies. Until it answers, keep the originals for the CPU path.
  retry(q) {
    const j = this.jobs.get(q.job); this.jobs.delete(q.job); this.rush = false;
    this.fill(j.array, j.z, q.list, j.first).then(j.ok, j.no);
  }
  quick(q) {
    const card = this.card ??= new Promise(ok => {
      let w;
      try { w = new Worker(new URL('./pictures.card.js', import.meta.url), { type: 'module' }); }
      catch { ok(null); return; }
      const sent = new Map(), pending = [];
      const rest = () => {
        clearTimeout(w.timer); w.removeEventListener('messageerror', w.fail); w.onerror = w.onmessage = null;
        this.card = null; this.resume = null; w.terminate();
      };
      w.fail = w.onerror = () => {
        rest(); ok(null);
        for (const part of sent.values()) this.retry(part);
        for (const part of pending) this.retry(part);
        sent.clear(); pending.length = 0;
      };
      w.addEventListener('messageerror', w.fail);
      // Restart the deadline with each answer. Idle workers have a shorter lease.
      w.wait = () => { clearTimeout(w.timer); w.timer = setTimeout(w.fail, 30000); };
      // Keep only a handful of tiles decoding while the rest wait as
      // compact source files. Leave room for the first person up close.
      const send = q => {
        w.wait(); sent.set(q.job, q);
        try { const list = q.list.map(b => b.slice()); w.postMessage({ ...q, list }, list.map(b => b.buffer)); }
        catch { w.fail(); }
      };
      const resume = this.resume = () => {
        while (pending.length && this.up.length + sent.size < BATCHES) send(pending.shift());
      };
      w.queue = q => {
        if (this.jobs.get(q.job).first) send(q);
        else { if (!sent.size) clearTimeout(w.timer); pending.push(q); resume(); }
      };
      w.wait();
      w.onmessage = ({ data }) => {
        if (data.ready !== undefined) { clearTimeout(w.timer); if (data.ready) ok(w); else w.fail(); return; }
        const part = sent.get(data.job); if (!part) return;
        sent.delete(data.job);
        if (data.error) this.retry(part); else this.got(data);
        resume(); if (this.card !== card) return;
        if (sent.size) w.wait(); else if (pending.length) clearTimeout(w.timer); else { clearTimeout(w.timer); w.timer = setTimeout(rest, 5000); }
      };
    });
    card.then(w => {
      if (!w || card !== this.card) { if (this.card === card) this.card = null; this.retry(q); return; }
      w.queue(q);
    });
  }
  feed() {
    while (this.queue.length) {
      const active = this.pool.filter(q => q.busy).length;
      if (active >= this.crew || (this.up.length + active >= BATCHES && !this.jobs.get(this.queue[0].job).first)) return;
      const q = this.queue.shift(); let w = this.pool.find(q => !q.busy);
      if (!w) {
        try { w = new Worker(new URL('./pictures.worker.js', import.meta.url), { type: 'module' }); }
        catch (e) { this.got({ job: q.job, error: String(e) }); continue; }
        w.onmessage = e => { w.busy = false; this.got(e.data); this.feed(); };
        w.onerror = e => {
          w.removeEventListener('messageerror', w.onerror); w.onmessage = w.onerror = null;
          this.pool.splice(this.pool.indexOf(w), 1); w.terminate();
          if (w.busy) this.got({ job: w.job, error: e.message || 'picture worker failed' });
          this.feed();
        };
        w.addEventListener('messageerror', w.onerror);
        this.pool.push(w);
      }
      w.busy = true; w.job = q.job;
      // Copy just this picture. A view would take the whole file along.
      try { q.bytes = q.bytes.slice(); w.postMessage(q, [q.bytes.buffer]); }
      catch (e) { w.busy = false; this.got({ job: q.job, error: String(e) }); }
    }
  }
  // Copies what has arrived; call once a frame. all: no limit (loading, stills).
  flush(all = false) {
    // Real pictures can finish a group before the spare frames do.
    // Once a transfer starts, never clear a level underneath it.
    if (!this.up.length && this.opening?.length) {
      do {
        const a = this.opening.shift();
        if (a.info.next != null) this.warm(a, all);
        if (a.info.next != null) this.opening.push(a);
      } while (all && this.opening.length);
    }
    if (!this.up.length) return; const gl = this.gl, st = this.r.state; let left = all ? 1e12 : BUDGET, writes = 0; st.activeTexture(gl.TEXTURE0); gl.pixelStorei(gl.UNPACK_FLIP_Y_WEBGL, false); gl.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL, false); gl.pixelStorei(gl.UNPACK_ALIGNMENT, 4); gl.pixelStorei(gl.UNPACK_COLORSPACE_CONVERSION_WEBGL, gl.NONE);
    while (this.up.length && left > 0) {
      const u = this.up[0], a = u.array, info = a.info;
      if (info.next != null) {
        if (!info.block || info.size !== u.size) this.warm(a, true);
        else if (!info.t) { this.warm(a, false); if (!all && ++writes === 4) break; }
      }
      const { t, format, block } = info, l0 = Math.log2(u.array.info.size / u.size); st.bindTexture(gl.TEXTURE_2D_ARRAY, t); const close = !all && block && u.size > 512 && u.n === 1;
      while (u.l < u.levels.length && left > 0) {
        // A tiny compressed level takes a driver call too. Send a few
        // alongside each large band while the slot is still hidden.
        const end = u.levels.length - 1, small = close && writes < 3 && u.l < end && (u.size >> end) <= 256;
        const level = small ? end : u.l, d = u.levels[level], w = Math.max(1, u.size >> level), y = small ? 0 : u.y ?? 0;
        if (u.n > 1) { const k = u.k ?? 0, q = d.length / u.n, m = all ? u.n - k : Math.min(u.n - k, Math.ceil(left / q)), part = m === u.n ? d : d.subarray(k * q, (k + m) * q); if (block) gl.compressedTexSubImage3D(gl.TEXTURE_2D_ARRAY, u.l + l0, 0, 0, u.z + k, w, w, m, format, part); else gl.texSubImage3D(gl.TEXTURE_2D_ARRAY, u.l + l0, 0, 0, u.z + k, w, w, m, gl.RGBA, gl.UNSIGNED_BYTE, part); left -= part.length; if (k + m < u.n) u.k = k + m; else { u.l++; u.k = 0; } continue; } // several people at once: a few layers at a time
        const q = d.length / w, step = all ? w : 4 * Math.ceil(left / (4 * q)), h = w <= 256 ? w : Math.min(w - y, step), part = h === w ? d : d.subarray(y * q, (y + h) * q); // large sizes go in bands of rows
        if (block) gl.compressedTexSubImage3D(gl.TEXTURE_2D_ARRAY, level + l0, 0, y, u.z, w, h, 1, format, part); else gl.texSubImage3D(gl.TEXTURE_2D_ARRAY, level + l0, 0, y, u.z, w, h, 1, gl.RGBA, gl.UNSIGNED_BYTE, part); left -= part.length;
        if (small) u.levels.pop(); else if (y + h < w) u.y = y + h; else { u.l++; u.y = 0; }
        if (close && ++writes === 4) left = 0;
      }
      if (u.l === u.levels.length) {
        if (info.next != null) { info.next = null; a.sourceTexture = t; }
        this.up.shift(); u.levels = null; u.ok();
      }
    }
    st.unbindTexture(); this.resume?.(); if (this.queue.length) this.feed();
  }
  get busy() { return this.jobs.size + this.up.length; }
}
