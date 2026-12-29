// The ground seen from above. The city opens with small pictures, a sixteenth of the pixels; once it is on screen the sharp ones follow in the graphics card's own block format,
// a quarter of the memory of plain pixels, one tile per frame, so that nobody notices them arrive.
import * as THREE from 'three';
import { load, picture } from './load.js';
import { naip } from './city.js';
import { PHOTOS } from './places.js';
const OF = { hero: 'tHero', near: 'tNear', city: 'tCity', angel: 'tAngel', bay: 'tBay', ybi: 'tYbi' }; // they get sharp in this order
const touch = (gl, format, level) => gl.compressedTexSubImage2D(gl.TEXTURE_2D, level, 0, 0, 4, 4, format, new Uint8Array(16));
export class Photos {
  // plain: makes an ordinary texture of an ImageBitmap
  constructor(engine, plain) {
    this.r = engine.r; this.gl = engine.r.getContext(); this.plain = plain; this.queue = []; const flat = new THREE.DataTexture(new Uint8Array([128, 124, 112, 255]), 1, 1); flat.colorSpace = THREE.SRGBColorSpace; flat.needsUpdate = true; for (const k in OF) naip[OF[k]].value = flat; // until anything arrives the ground has its average colour
    this.F = this.gl.getExtension('EXT_texture_compression_bptc')?.COMPRESSED_SRGB_ALPHA_BPTC_UNORM_EXT; this.room = {};
    // Prime the largest city map before drawing. Start the others one at
    // a time alongside their own files, while their small copies still show.
    if (this.F) {
      try { this.room.city = this.make(...PHOTOS.city, true); }
      catch { this.F = null; }
    }
    this.opened = load('photos.bin', 'photos').then(small => { for (const k in OF) naip[OF[k]].value = plain(small[k]); });
  }
  // Only the two largest levels receive partial writes. The rest arrive
  // together as one complete transfer at the end of the map.
  make(w, h, both = false) {
    const { gl, r, F } = this, st = r.state, t = gl.createTexture(), n = Math.floor(Math.log2(Math.max(w, h))) + 1, T = gl.TEXTURE_2D;
    if (!t) throw new Error('No map texture');
    try {
      st.activeTexture(gl.TEXTURE0); st.bindTexture(T, t);
      gl.texStorage2D(T, n, F, w, h); gl.texParameteri(T, gl.TEXTURE_MIN_FILTER, gl.LINEAR_MIPMAP_LINEAR); gl.texParameteri(T, gl.TEXTURE_MAG_FILTER, gl.LINEAR); gl.texParameteri(T, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE); gl.texParameteri(T, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
      const a = gl.getExtension('EXT_texture_filter_anisotropic'); if (a) gl.texParameterf(T, a.TEXTURE_MAX_ANISOTROPY_EXT, r.capabilities.getMaxAnisotropy());
      touch(gl, F, 0); if (both) touch(gl, F, 1);
      return t;
    } catch (e) { gl.deleteTexture(t); throw e; }
    finally { st.unbindTexture(); }
  }
  // The sharp ones. now: nothing is being drawn that would move them along (stills).
  sharpen(now = false) { this.sharp ??= this.opened.then(() => this.all()); if (!now) return this.sharp; const pump = setInterval(() => this.flush(8), 4); return this.sharp.finally(() => clearInterval(pump)); }
  async all() {
    const t0 = performance.now(); let w = this.F && await card();
    const unused = () => {
      for (const k in this.room) {
        // Keep maps already on screen. Drop the compressed reservations before loading plain pixels.
        if (naip[OF[k]].value.sourceTexture === this.room[k]) continue;
        this.gl.deleteTexture(this.room[k]); delete this.room[k];
      }
    };
    if (!w) unused();
    try {
      for (const k in OF) {
        // Separate the two clears by the time it takes to decode the map.
        if (w && !w.dead && !this.room[k]) {
          try { this.room[k] = this.make(...PHOTOS[k]); }
          catch (e) { w.fail(e); }
        }
        const name = `naip_${k}.avif`; let b = await picture(name); if (!b) continue;
        const u = naip[OF[k]], old = u.value;
        if (w?.dead) { w = null; unused(); }
        if (w) {
          try {
            if (k !== 'city') {
              const { gl, F, r } = this, st = r.state, T = gl.TEXTURE_2D;
              st.activeTexture(gl.TEXTURE0); st.bindTexture(T, this.room[k]);
              try { touch(gl, F, 1); } finally { st.unbindTexture(); }
            }
            await this.fill(w, this.room[k], b); u.value = new THREE.ExternalTexture(this.room[k]);
          }
          catch {
            this.queue = this.queue.filter(q => q.w !== w);
            if (!w.dead) w.terminate(); w = null; unused();
            // The worker may already own the bitmap. Read a fresh one for the plain texture.
            if (!b.width) { b = await picture(name); if (!b) continue; }
          }
        }
        if (!w) u.value = this.plain(b);
        old.dispose();
      }
    } finally { if (w && !w.dead) w.terminate(); unused(); }
    console.log(`[sf] pictures from above sharp after ${(performance.now() - t0).toFixed(0)} ms${w ? '' : ', as plain pixels'}`);
  }
  fill(w, t, bitmap) {
    return new Promise((ok, no) => {
      w.reject = no;
      w.onmessage = ({ data: d }) => { clearTimeout(w.timer); if (d.error) no(new Error(d.error)); else this.queue.push({ ...d, t, w, ok }); };
      w.wait(); w.postMessage({ bitmap }, [bitmap]);
    }).finally(() => { clearTimeout(w.timer); w.reject = null; });
  }
  // Copies what has arrived, one tile; call once a frame.
  flush(most = 1) {
    const { gl, r, F } = this, st = r.state; for (let k = 0; k < most && this.queue.length; k++) { const { parts, last, t, w, ok } = this.queue.shift(); st.activeTexture(gl.TEXTURE0); st.bindTexture(gl.TEXTURE_2D, t); for (const p of parts) gl.compressedTexSubImage2D(gl.TEXTURE_2D, p.l, p.x, p.y, p.w, p.h, F, p.data); st.unbindTexture(); if (last) ok(); else try { w.wait(); w.postMessage({ next: true }); } catch (e) { w.fail(e); } }
  }
}

// A failed graphics worker releases both the startup wait and any tile in flight.
function card() {
  return new Promise(ok => {
    let w;
    try { w = new Worker(new URL('./photos.card.js', import.meta.url), { type: 'module' }); }
    catch { ok(null); return; }
    w.fail = w.onerror = e => {
      if (w.dead) return;
      clearTimeout(w.timer); w.dead = true; w.onmessage = w.onerror = null; w.terminate(); w.reject?.(new Error(e?.message || 'picture worker failed')); ok(null);
    };
    w.addEventListener('messageerror', w.fail);
    // A lost context can stop reporting altogether. Time only requests, never a queued tile.
    w.wait = () => { w.timer = setTimeout(w.fail, 30000); };
    w.wait();
    w.onmessage = ({ data }) => { clearTimeout(w.timer); if (data.ready) ok(w); else w.fail(data); };
  });
}
