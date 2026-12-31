import * as THREE from 'three';
import { MAPS, sunU, structure } from './material.js';
import { aim, sees } from '../../../engine/batch.js';
import { depthSheet } from '../../../engine/common.js';

// Self-shadowing for structures beyond the engine's cascades, which stop at 520 m. Each landmark has a map of its own, drawn once from the sun and again only when the sun has moved.
// The maps share one atlas. Its fields go to the landmarks that are largest in the picture; a map that comes or goes fades, so nobody sees it happen.
const SIZE = 4096, CELL = SIZE / 10 | 0, FADE = 0.35, WITHIN = 430; // cells of 409 texels; closer than WITHIN metres the cascades show the same
const FIELDS = [...[[0, 0], [4, 0]].map(p => [...p, 4]), ...[[8, 0], [8, 2], [0, 4], [2, 4], [4, 4], [6, 4], [8, 4], [0, 6], [2, 6], [4, 6], [6, 6], [8, 6]].map(p => [...p, 2]), ...Array.from({ length: 20 }, (_, i) => [i % 10, 8 + (i / 10 | 0), 1])].map(([x, y, w]) => ({ x: x * CELL, y: y * CELL, w: w * CELL, size: w === 4 ? 0 : w === 2 ? 1 : 2, tile: null }));
export const LATE = 32; // first number of the landmarks that come and go
const FROM = [650, 200, 24]; // from how many pixels across a landmark deserves a field of each size

export class SunMap {
  constructor(engine) {
    this.e = engine; this.tiles = [null]; this.last = new THREE.Vector3(); this.cam = new THREE.OrthographicCamera(); this.queue = new Set(); this.count = 0; this.next = 1; this.late = LATE; // numbers up to 31 are all that Geo can write (tags.js), they belong to the sets; the landmarks that come and go get theirs above, on the way to the graphics card
    this.rt = new THREE.WebGLRenderTarget(SIZE, SIZE, { depthBuffer: true, format: THREE.RedFormat, type: THREE.UnsignedByteType, minFilter: THREE.NearestFilter, magFilter: THREE.NearestFilter }); const d = this.rt.depthTexture = new THREE.DepthTexture(SIZE, SIZE, THREE.FloatType); d.minFilter = d.magFilter = THREE.LinearFilter; d.compareFunction = THREE.GreaterEqualCompare; sunU.tLm.value = d;
    this.T = new Float32Array(MAPS * 16); for (let i = 0; i < MAPS; i++) this.T[i * 16 + 14] = 1; const t = this.table = new THREE.DataTexture(this.T, 4, MAPS, THREE.RGBAFormat, THREE.FloatType); t.minFilter = t.magFilter = THREE.NearestFilter; t.needsUpdate = true; sunU.tLmM.value = t;
  }
  number(t, late) { t.id = late ? this.late++ : this.next++; if (t.id >= MAPS || !late && t.id >= LATE) throw new Error('no more numbers for the sunlight maps of landmarks'); this.tiles[t.id] = t; return t.id; }
  // The ball a landmark fits into -> the number for Geo.setTile. weight: how much finer than others of its size it should be.
  reserve(sphere, weight = 1, late = false) { return this.number({ sphere, weight, scene: new THREE.Scene(), twins: [], field: null, on: 0, px: 0 }, late); }
  // A second structure of the same shape and orientation, moved by d, reads the same map.
  alias(ref, dx, dy, dz) { const id = this.number({ ref, d: [dx, dy, dz] }); this.tiles[ref].twins.push(this.tiles[id]); return id; }
  // What throws the shade: a geometry of its own or a mesh made elsewhere.
  cast(id, geo, mat = structure().shadow) { const t = this.tiles[id], m = geo.isMesh ? geo : new THREE.Mesh(geo, mat); m.matrixAutoUpdate = false; m.frustumCulled = false; t.scene.add(m); if (t.field) this.queue.add(t); }
  // Which landmarks get a field, and of what size.
  plan(cam, H) {
    const k = cam.projectionMatrix.elements[5] * 0.5 * H, p = cam.position, L = []; aim(cam);
    for (const t of this.tiles) if (t && !t.ref && t.scene.children.length) { const { center: c, radius: r } = t.sphere, see = (x, y, z) => { const d = Math.hypot(x - p.x, y - p.y, z - p.z); return d + r < WITHIN ? 0 : 2 * r * k / Math.max(d, r) * t.weight * (sees(x, y, z, r) < 0 ? 0.4 : 1); }; t.px = see(c.x, c.y, c.z); for (const q of t.twins) t.px = Math.max(t.px, see(c.x + q.d[0], c.y + q.d[1], c.z + q.d[2])); t.want = 3; if (t.px > FROM[2] * (t.field ? 0.8 : 1)) L.push(t); }
    L.sort((a, b) => b.px * (b.field ? 1.2 : 1) - a.px * (a.field ? 1.2 : 1)); const left = [2, 12, 20]; for (const t of L) { let s = t.px > FROM[0] ? 0 : t.px > FROM[1] ? 1 : 2; if (t.field?.size < s && left[t.field.size] > 0 && t.px > FROM[t.field.size] * 0.7) s = t.field.size; while (s < 3 && !left[s]) s++; if (s < 3) left[s]--; t.want = s; }
    let moved = false; for (const t of this.tiles) if (t && !t.ref && t.field && t.want === 3) t.off = true;
    for (const t of L) if (t.want < 3) { t.off = false; if (t.field?.size === t.want) continue; const f = FIELDS.find(q => q.size === t.want && !q.tile); if (!f) continue; if (t.field) t.field.tile = null; t.field = f; f.tile = t; t.drawn = false; this.queue.add(t); moved = true; } return moved;
  }
  update(cam, H, dt = 1 / 60) {
    const L = this.e.sky.sun, now = this.e.first; depthSheet(this.e.r, this.rt); // a page opened at night never draws into it, and a picture nobody has made cannot be read
    if (L.y < 0.01) { if (this.lit !== false) { this.lit = false; for (let i = 0; i < MAPS; i++) this.T[i * 16 + 15] = 0; this.table.needsUpdate = true; } this.last.set(0, 0, 0); return; }
    this.lit = true; if (this.last.distanceToSquared(L) > 1.6e-5) { this.last.copy(L); for (const t of this.tiles) if (t?.field) this.queue.add(t); }
    if (now) for (let n = 0; n < 6; n++) { for (const t of this.tiles) if (t?.off && t.field) this.free(t); if (!this.plan(cam, H)) break; } else if (this.count++ % 8 === 0) this.plan(cam, H);
    let n = now ? 1e9 : 6; for (const t of this.queue) { if (n-- <= 0) break; this.queue.delete(t); if (t.field) this.draw(t); }
    for (const t of this.tiles) if (t && !t.ref && t.field && t.drawn) { const on = t.off ? Math.max(0, now ? 0 : t.on - dt / FADE) : Math.min(1, now ? 1 : t.on + dt / FADE); if (on !== t.on) { t.on = on; this.write(t); } if (t.off && on === 0) this.free(t); }
  }
  free(t) { t.field.tile = null; t.field = null; t.on = 0; t.off = t.drawn = false; this.write(t); }
  write(t) { this.T[t.id * 16 + 15] = t.on; for (const q of t.twins) this.T[q.id * 16 + 15] = t.on; this.table.needsUpdate = true; }
  draw(t) {
    const r = this.e.r, ac = r.autoClear; r.autoClear = false; const s = this.last.clone().normalize(), X = new THREE.Vector3().crossVectors(new THREE.Vector3(0, 1, 0), s).normalize(), Y = new THREE.Vector3().crossVectors(s, X);
    const { radius: R, center: c } = t.sphere, f = t.field, px = f.w, m = 3, tx = 2 * R / (px - 2 * m), cam = this.cam; cam.left = -R - m * tx; cam.right = R + m * tx; cam.top = R + m * tx; cam.bottom = -R - m * tx; cam.near = 0; cam.far = 2 * R + 20; cam.position.copy(c).addScaledVector(s, R + 10); cam.quaternion.setFromRotationMatrix(new THREE.Matrix4().makeBasis(X, Y, s)); cam.updateMatrixWorld(true); cam.matrixWorldInverse.copy(cam.matrixWorld).invert(); cam.updateProjectionMatrix();
    this.rt.viewport.set(f.x, f.y, px, px); this.rt.scissor.set(f.x, f.y, px, px); this.rt.scissorTest = true; r.setRenderTarget(this.rt); r.clear(true, true, false); r.render(t.scene, cam); r.autoClear = ac; r.setRenderTarget(null);
    const o = cam.position, F = cam.far, k = px / SIZE / (2 * R + 2 * m * tx), u0 = (f.x + px / 2) / SIZE, v0 = (f.y + px / 2) / SIZE, A = [X.x * k, X.y * k, X.z * k, u0 - X.dot(o) * k, Y.x * k, Y.y * k, Y.z * k, v0 - Y.dot(o) * k, s.x / F, s.y / F, s.z / F, 1 - s.dot(o) / F, tx, 1 / SIZE, F, t.on];
    this.T.set(A, t.id * 16); for (const q of t.twins) { const B = A.slice(); for (let i = 0; i < 3; i++) B[i * 4 + 3] -= A[i * 4] * q.d[0] + A[i * 4 + 1] * q.d[1] + A[i * 4 + 2] * q.d[2]; this.T.set(B, q.id * 16); } t.drawn = true; this.table.needsUpdate = true;
  }
}
