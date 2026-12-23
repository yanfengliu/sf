// The ground seen from above. The city opens with small pictures, a sixteenth of the pixels; once it is on screen the sharp ones follow in the graphics card's own block format,
// a quarter of the memory of plain pixels, one tile per frame, so that nobody notices them arrive.
import * as THREE from 'three';
import { load, picture } from './load.js';
import { naip } from './city.js';
import { PHOTOS } from './places.js';
const OF = { hero: 'tHero', near: 'tNear', city: 'tCity', angel: 'tAngel', bay: 'tBay', ybi: 'tYbi' }; // they get sharp in this order
export class Photos {
  // plain: makes an ordinary texture of an ImageBitmap
  constructor(engine, plain) {
    this.r = engine.r; this.gl = engine.r.getContext(); this.plain = plain; this.queue = []; const flat = new THREE.DataTexture(new Uint8Array([128, 124, 112, 255]), 1, 1); flat.colorSpace = THREE.SRGBColorSpace; flat.needsUpdate = true; for (const k in OF) naip[OF[k]].value = flat; // until anything arrives the ground has its average colour
    this.F = this.gl.getExtension('EXT_texture_compression_bptc')?.COMPRESSED_SRGB_ALPHA_BPTC_UNORM_EXT; this.room = {}; if (this.F) for (const k in OF) this.room[k] = this.make(...PHOTOS[k]);
    this.opened = load('photos.bin', 'photos').then(small => { for (const k in OF) naip[OF[k]].value = plain(small[k]); });
  }
  // Room for a picture and all its smaller sizes. The browser blanks every size the first time it is touched, a good thirty megabytes for the largest: better now, while nothing is on screen yet.
  make(w, h) {
    const { gl, r, F } = this, st = r.state, t = gl.createTexture(), n = Math.floor(Math.log2(Math.max(w, h))) + 1, T = gl.TEXTURE_2D; st.activeTexture(gl.TEXTURE0); st.bindTexture(T, t); gl.texStorage2D(T, n, F, w, h); gl.texParameteri(T, gl.TEXTURE_MIN_FILTER, gl.LINEAR_MIPMAP_LINEAR); gl.texParameteri(T, gl.TEXTURE_MAG_FILTER, gl.LINEAR); gl.texParameteri(T, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE); gl.texParameteri(T, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
    const a = gl.getExtension('EXT_texture_filter_anisotropic'); if (a) gl.texParameterf(T, a.TEXTURE_MAX_ANISOTROPY_EXT, r.capabilities.getMaxAnisotropy()); const q = new Uint8Array(16); for (let l = 0; l < n; l++) gl.compressedTexSubImage2D(T, l, 0, 0, Math.min(4, Math.max(1, w >> l)), Math.min(4, Math.max(1, h >> l)), F, q); st.unbindTexture(); return t;
  }
  // The sharp ones. now: nothing is being drawn that would move them along (stills).
  sharpen(now = false) { this.sharp ??= this.opened.then(() => this.all()); if (!now) return this.sharp; const pump = setInterval(() => this.flush(8), 4); return this.sharp.finally(() => clearInterval(pump)); }
  async all() {
    const t0 = performance.now(), w = this.F && await new Promise(ok => { const w = new Worker(new URL('./photos.card.js', import.meta.url), { type: 'module' }); w.onerror = () => ok(null); w.onmessage = ({ data }) => ok(data.ready ? w : null); });
    for (const k in OF) { const b = await picture(`naip_${k}.avif`); if (!b) continue; const u = naip[OF[k]], old = u.value; if (!w) u.value = this.plain(b); else try { await this.fill(w, this.room[k], b); u.value = new THREE.ExternalTexture(this.room[k]); } catch (e) { console.error('[sf] picture from above', k, e); continue; } old.dispose(); }
    w?.terminate(); console.log(`[sf] pictures from above sharp after ${(performance.now() - t0).toFixed(0)} ms${w ? '' : ', as plain pixels'}`);
  }
  fill(w, t, bitmap) { return new Promise((ok, no) => { w.onmessage = ({ data: d }) => { if (d.error) no(new Error(d.error)); else this.queue.push({ ...d, t, w, ok }); }; w.postMessage({ bitmap }, [bitmap]); }); }
  // Copies what has arrived, one tile; call once a frame.
  flush(most = 1) {
    const { gl, r, F } = this, st = r.state; for (let k = 0; k < most && this.queue.length; k++) { const { parts, last, t, w, ok } = this.queue.shift(); st.activeTexture(gl.TEXTURE0); st.bindTexture(gl.TEXTURE_2D, t); for (const p of parts) gl.compressedTexSubImage2D(gl.TEXTURE_2D, p.l, p.x, p.y, p.w, p.h, F, p.data); st.unbindTexture(); if (last) ok(); else w.postMessage({ next: true }); }
  }
}
