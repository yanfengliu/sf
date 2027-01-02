// The meadow of the African Savanna as a ground of its own: a surface a few centimetres over the ground of the city (rise.js), trodden earth, dry and green grass, litter, hoof prints, and the grass blade by blade. Comes when somebody is near, goes on lying there then; costs nothing where it is not in the picture.
// open(): fetches it (../live.js says when), settle(): all of it now, for still pictures.
import * as THREE from 'three';
import { Group, Tiles, aim, dataTexture, sees } from '../../../../src/engine/batch.js';
import { compiled } from '../../../../src/engine/common.js';
import { BOX, NX, NZ, STEP, asks } from './lay.js';
import { MOST, TILE, WIN, forms, looks } from './look.js';
const { ceil, floor, hypot, max, min, pow } = Math;
const gap = e => hypot(max(BOX.x0 - e.x, 0, e.x - BOX.x0 - BOX.w), max(BOX.z0 - e.z, 0, e.z - BOX.z0 - BOX.h)), nap = () => new Promise(ok => setTimeout(ok, 0));
// A helper for one errand: three of them make the pieces that repeat, side by side.
export const errand = (job, args) => new Promise((ok, no) => { const w = new Worker(new URL('./field.worker.js', import.meta.url), { type: 'module' }); w.onmessage = ({ data }) => { w.terminate(); data.error ? no(new Error(data.error)) : ok(data.out); }; w.onerror = e => { w.terminate(); no(new Error(e.message)); }; w.postMessage({ id: 1, job, args }); });

export class Field {
  constructor(sf) { this.sf = sf; this.engine = sf.engine; this.live = 0; this.u = { tList: { value: null }, tTile: { value: null }, tCover: { value: null }, tMore: { value: null }, tPrints: { value: null }, tHigh: { value: null }, uBase: { value: new THREE.Vector2() }, uPix: { value: new THREE.Vector4(0.0006, 6, 0, 0) }, uLive: { value: 0 } }; }
  settle() { this.live = 1; return this.open(false); }
  open(soft = true) { return this.coming ??= this.bring(soft).catch(e => { console.error('[sf] the meadow of the zoo', e); this.coming = Promise.resolve(); }); }
  async bring(soft) {
    const E = this.engine, n = 2048, pieces = [0, 1, 2].map(k => errand('tile', [k, n])), { at, of } = asks(), Y = new Float32Array(of.length); let t = performance.now(); for (let i = 0; i < of.length; i++) { Y[i] = this.sf.groundAt(at[i * 2], at[i * 2 + 1], 30); if (soft && !(i & 255) && performance.now() - t > 4) { await nap(); t = performance.now(); } }
    const { mesh, high, cover, more, prints, size: { W, H, GX, GZ } } = await errand('lay', [Y, of]), u = this.u, { surface, tuft } = looks(u), map = a => { const q = new THREE.DataTexture(a, W, H, THREE.RGBAFormat, THREE.UnsignedByteType); q.minFilter = q.magFilter = THREE.LinearFilter; q.needsUpdate = true; return q; };
    u.tCover.value = map(cover); u.tMore.value = map(more); u.tHigh.value = dataTexture(high, NX, NZ, THREE.RedFormat, THREE.FloatType, 'R32F'); u.tPrints.value = dataTexture(prints, prints.length / 4 / GZ, GZ, THREE.RGBAFormat, THREE.HalfFloatType, 'RGBA16F'); void GX;
    const all = new Uint8Array(n * n * 4 * 3); for (const [k, p] of pieces.entries()) all.set(await p, k * n * n * 4); const a = u.tTile.value = new THREE.DataArrayTexture(all, n, n, 3); a.format = THREE.RGBAFormat; a.type = THREE.UnsignedByteType; a.wrapS = a.wrapT = THREE.RepeatWrapping; a.minFilter = THREE.LinearMipmapLinearFilter; a.magFilter = THREE.LinearFilter; a.generateMipmaps = true; a.anisotropy = 8; a.needsUpdate = true; a.onUpdate = () => { a.image.data = null; a.onUpdate = null; };
    await compiled(E.r, surface.main, tuft.main, tuft.shadow);
    const geo = new THREE.BufferGeometry(); geo.setAttribute('position', new THREE.BufferAttribute(mesh.P, 3)); geo.setAttribute('normal', new THREE.BufferAttribute(mesh.N, 4, true)); geo.setIndex(new THREE.BufferAttribute(mesh.I, 1)); this.ground = new Tiles(E, surface, { geo, start: mesh.start, count: mesh.count }, mesh.ball, { shadow: false, name: 'zoo field', fixedBounds: true });
    const { index, start, count } = forms(), blades = new THREE.BufferGeometry(); blades.setIndex(new THREE.BufferAttribute(index, 1)); this.grass = new Group(E, E.opaque, blades, tuft.main, { start, count }, { name: 'zoo grass', room: 1024 }); this.casts = new Group(E, E.casters, blades, tuft.shadow, { start, count }, { name: 'zoo grass shadow', room: 256 });
    // where tufts can stand at all, in squares of TILE metres of the city, and how high the ground is there
    this.squares = new Map(); for (let k = 0; k < NZ; k++) for (let i = 0; i < NX; i++) { const y = high[k * NX + i]; if (y < -50) continue; const key = floor((BOX.x0 + i * STEP) / TILE) * 65536 + floor((BOX.z0 + k * STEP) / TILE), q = this.squares.get(key); if (q) { q[0] = min(q[0], y); q[1] = max(q[1], y); } else this.squares.set(key, [y, y]); }
    (E.sets ??= []).push(this); this.here = true;
  }
  update(dt) { if (this.here && this.live < 1) this.live = min(1, this.live + dt / 0.6); } // comes up softly where somebody is looking already
  tufts(G, cam, reach, most) {
    const e = cam, far = floor(e.x / TILE) - WIN / 2, top = floor(e.z / TILE) - WIN / 2, full = this.u.uPix.value.y; G.spans(true);
    for (let j = 0; j < WIN; j++) for (let l = 0; l < WIN; l++) { const x = far + l, z = top + j, q = this.squares.get(x * 65536 + z); if (!q) continue; const X = x * TILE, Z = z * TILE, d = hypot(max(X - e.x, 0, e.x - X - TILE), max(Z - e.z, 0, e.z - Z - TILE)); if (d > reach || sees(X + TILE / 2, (q[0] + q[1]) / 2 + 0.2, Z + TILE / 2, 2.0 + (q[1] - q[0]) / 2) < 0) continue;
      const n = ceil(min(MOST, most * min(1, pow(full / max(d, 0.01), 1.3)))), part = d < this.fine ? 0 : d < this.fine * 2.3 ? 1 : 2, i = (x % WIN + WIN) % WIN, k = (z % WIN + WIN) % WIN; if (n > 0) { G.next = -1; G.span(part, (k * WIN + i) * 1024, n); } } G.spans(false);
  }
  main(cam) {
    if (!this.here) return; const E = this.engine, e = cam.position, finer = E.finer ?? 1, zoom = min(4, max(1, Math.tan(25 * Math.PI / 180) / Math.tan(cam.fov * Math.PI / 360))); this.u.uLive.value = this.live; this.grass.visible = false; const on = !this.off && this.live > 0 && gap(e) < 420; this.ground.visible = on; if (!on || gap(e) > 40) return; aim(cam);
    const film = finer > 1; this.fine = (film ? 6.5 : 4.5) * zoom * finer ** 0.85; this.u.uPix.value.set(2 * Math.tan(cam.fov * Math.PI / 360) / E.h, 6 * zoom * finer, 0, 0); this.u.uBase.value.set(floor(e.x / TILE) - WIN / 2, floor(e.z / TILE) - WIN / 2); if (!this.bald) this.tufts(this.grass, e, film ? 39 : 28, film ? MOST : MOST * 0.55);
  }
  // Only what stands high casts a shade of its own, and only near by.
  shadow(cam, eye) { const G = this.casts; if (!G) return; G.visible = false; if (this.off || this.bald || this.live < 1 || gap(eye) > 20 || cam !== this.engine.shadows?.cams?.[0]) return; aim(cam); this.tufts(G, eye, this.engine.finer > 1 ? 25.6 : 7, this.engine.finer > 1 ? MOST : MOST * 0.4); }
}
