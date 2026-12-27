// The detailed models of the things around the camera: a small pool of copies for each kind, handed to whatever stands nearest and handed on as the camera moves.
// The distant version (index.js) reads from the same table how far each kind is detailed, so the two always dissolve into each other at the same place.
import * as THREE from 'three';
import { LodSet } from '../assets.js'; import { furnitureFor } from '../assets/furniture.js';
import { KINDS } from './kinds.js';

export const BAND = 0.12, nearOf = k => k.near ?? (k.h > 4.2 ? 78 : k.h > 1.7 ? 58 : 44); // metres at a field of view of 50 degrees
const TINTS = KINDS.map(k => k.tints?.map(c => [1, 3, 5].map(i => parseInt(c.slice(i, i + 2), 16) / 255))), ROOM = k => k.room ?? 72, WHITE = [1, 1, 1], NONE = new THREE.Matrix4().makeScale(0, 0, 0), M = new THREE.Matrix4(), MARGIN = 5, RISE = 1.1; // MARGIN: how far the camera may move before the copies are handed out again. RISE: seconds in which the first copies appear

export class Near {
  constructor(things) { this.T = things; this.pools = null; this.at = new THREE.Vector3(1e9, 0, 0); this.zoom = 0; this.up = 0; }
  // Built by the helpers once the first picture stands. gently: one part after the other, with frames in between.
  async build(gently = true) {
    const names = KINDS.map(k => k.name), signs = { stop_sign: { code: ['STOP'], clear: 2.1 } }, plain = names.filter(n => !signs[n] && !KINDS.find(k => k.name === n).flat), F = await furnitureFor({ things: plain, signs }); this.pools = KINDS.map(() => null); this.used = KINDS.map(() => 0); const e = this.T.engine;
    for (let i = 0; i < KINDS.length; i++) { const k = KINDS[i], it = F.signs[k.name] ?? F.things[k.name]; if (!it) continue; const g = it.lods[0].geo; if (!g.boundingSphere) g.computeBoundingSphere(); const c = [0, k.h / 2, 0], b = g.boundingSphere, r = b.radius + b.center.distanceTo(new THREE.Vector3(...c)), R = nearOf(k), n = it.lods.length; it.lods.forEach((l, j) => { l.far = (k.steps ?? [0.28, 0.6, 1])[j + 3 - n] * R; });
      const s = this.pools[i] = new LodSet(e, it.lods, Array.from({ length: ROOM(k) }, () => ({ m: NONE, tint: WHITE })), { radius: r, center: c, fade: BAND, loose: true, far: R, shadowFar: R }); s.steps = s.F.slice(); s.reach = R; if (gently && i % 9 === 8) await new Promise(q => setTimeout(q, 30)); }
    this.at.x = 1e9; this.up = gently ? 0 : 1; this.last = performance.now();
  }
  // Before anything is drawn.
  flush() {
    if (!this.pools) return; const T = this.T, cam = T.engine.camera, eye = cam.position, zoom = T.zoomOf(cam); if (this.up < 1) { const now = performance.now(); this.up = Math.min(1, this.up + Math.min(0.05, (now - this.last) / 1000) / RISE); this.last = now; this.scale(); }
    if (this.at.distanceTo(eye) < MARGIN && Math.abs(zoom / this.zoom - 1) < 0.03) return; this.at.copy(eye); this.zoom = zoom; const n = KINDS.map(() => 0), D = T.D, most = Math.max(...KINDS.map(nearOf)) / zoom + MARGIN, full = KINDS.map(nearOf);
    for (const [d, i] of T.around(eye.x, eye.y, eye.z, most)) { const k = D[i * 8 + 4], p = this.pools[k]; if (!p || d * zoom > nearOf(KINDS[k]) + MARGIN) continue; if (n[k] >= p.n) { full[k] = Math.min(full[k], Math.max(6, d * zoom - MARGIN)); continue; } const o = i * 8, a = D[o + 3], c = Math.cos(a), s = Math.sin(a); M.set(c, 0, s, D[o], 0, 1, 0, D[o + 1], -s, 0, c, D[o + 2], 0, 0, 0, 1); p.set(n[k]++, M, TINTS[k]?.[D[o + 5] % TINTS[k].length]); }
    this.pools.forEach((p, k) => { if (!p) return; for (let q = n[k]; q < this.used[k]; q++) p.set(q, NONE); this.used[k] = n[k]; p.reach = full[k]; }); this.scale();
  }
  // How far each kind is detailed at the moment.
  scale() { const R = this.T.R, u = this.up * this.up * (3 - 2 * this.up); this.pools.forEach((p, k) => { if (!p) return; const far = Math.max(0.01, p.reach * u), f = far / nearOf(KINDS[k]); for (let j = 0; j < p.F.length; j++) p.F[j] = p.steps[j] * f; p.far = p.shadowFar = far; R[k * 4] = far; }); this.T.reach.needsUpdate = true; }
}
