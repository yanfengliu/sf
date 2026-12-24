import * as THREE from 'three';
import { TILES, sunU, structure } from './material.js';

// Self-shadowing for structures beyond the engine's cascades. Each landmark is drawn once from the sun into a tile of one depth atlas,
// and only again when the sun has moved, so it costs nothing per frame.
export class SunMap {
  constructor(engine, { size = 4096, grid = 5 } = {}) {
    this.e = engine; this.size = size; this.grid = grid; this.tiles = []; this.last = new THREE.Vector3(); this.cam = new THREE.OrthographicCamera(); this.queue = [];
    this.rt = new THREE.WebGLRenderTarget(size, size, { depthBuffer: true, format: THREE.RedFormat, type: THREE.UnsignedByteType, minFilter: THREE.NearestFilter, magFilter: THREE.NearestFilter }); const d = this.rt.depthTexture = new THREE.DepthTexture(size, size, THREE.FloatType); d.minFilter = d.magFilter = THREE.LinearFilter; d.compareFunction = THREE.GreaterEqualCompare; sunU.tLm.value = d;
  }
  // span: tiles across (1 or 2). Returns the tile number for Geo.setTile.
  reserve(sphere, span = 1) { const id = this.tiles.length + 1; if (id >= TILES) throw new Error('landmark sun tiles used up'); this.used ??= new Set(); let slot = null; for (let j = 0; j + span <= this.grid && !slot; j++) for (let i = 0; i + span <= this.grid; i++) { let ok = true; for (let a = 0; a < span; a++) for (let b = 0; b < span; b++) if (this.used.has((j + b) * this.grid + i + a)) ok = false; if (ok) { slot = [i, j]; break; } } if (!slot) throw new Error('landmark sun atlas full'); for (let a = 0; a < span; a++) for (let b = 0; b < span; b++) this.used.add((slot[1] + b) * this.grid + slot[0] + a); this.tiles.push({ id, sphere, slot, span, scene: new THREE.Scene() }); return id; }
  // A second structure of the same shape and orientation, moved by d, reads the same map.
  alias(ref, dx, dy, dz) { const id = this.tiles.length + 1; if (id >= TILES) throw new Error('landmark sun tiles used up'); this.tiles.push({ id, ref, d: new THREE.Vector3(dx, dy, dz) }); this.last.set(0, 0, 0); return id; }
  cast(id, geo, mat = structure().shadow) { const m = new THREE.Mesh(geo, mat); m.matrixAutoUpdate = false; m.frustumCulled = false; this.tiles[id - 1].scene.add(m); this.last.set(0, 0, 0); }
  update() {
    const L = this.e.sky.sun; if (!this.made) { this.made = true; this.e.r.initRenderTarget(this.rt); } /* a page opened at night never draws into it, and a picture nobody has made cannot be read */ if (L.y < 0.01) { for (const t of this.tiles) sunU.uLmP.value[t.id].w = 0; this.last.set(0, 0, 0); return; } if (this.last.distanceToSquared(L) > 1.6e-5) { this.last.copy(L); this.queue = this.tiles.slice(); } if (!this.queue.length) return;
    const r = this.e.r, ac = r.autoClear; r.autoClear = false; const s = L.clone().normalize(), X = new THREE.Vector3().crossVectors(new THREE.Vector3(0, 1, 0), s).normalize(), Y = new THREE.Vector3().crossVectors(s, X), cell = Math.floor(this.size / this.grid);
    for (const t of this.queue) {
      if (t.ref) { const a = sunU.uLm.value[t.ref], b = sunU.uLm.value[t.id].copy(a), e = b.elements, d = t.d; for (let r = 0; r < 3; r++) e[12 + r] -= e[r] * d.x + e[4 + r] * d.y + e[8 + r] * d.z; sunU.uLmP.value[t.id].copy(sunU.uLmP.value[t.ref]); continue; }
      const R = t.sphere.radius, c = t.sphere.center, px = cell * t.span, m = 3, W = px - 2 * m, tx = 2 * R / W, cam = this.cam; cam.left = -R - m * tx; cam.right = R + m * tx; cam.top = R + m * tx; cam.bottom = -R - m * tx; cam.near = 0; cam.far = 2 * R + 20; cam.position.copy(c).addScaledVector(s, R + 10); cam.quaternion.setFromRotationMatrix(new THREE.Matrix4().makeBasis(X, Y, s)); cam.updateMatrixWorld(true); cam.matrixWorldInverse.copy(cam.matrixWorld).invert(); cam.updateProjectionMatrix();
      const x = t.slot[0] * cell, y = t.slot[1] * cell; this.rt.viewport.set(x, y, px, px); this.rt.scissor.set(x, y, px, px); this.rt.scissorTest = true; r.setRenderTarget(this.rt); r.clear(true, true, false); r.render(t.scene, cam);
      const o = cam.position, F = cam.far, k = px / this.size / (2 * R + 2 * m * tx), u0 = (x + px / 2) / this.size, v0 = (y + px / 2) / this.size; sunU.uLm.value[t.id].set(X.x * k, X.y * k, X.z * k, u0 - X.dot(o) * k, Y.x * k, Y.y * k, Y.z * k, v0 - Y.dot(o) * k, s.x / F, s.y / F, s.z / F, 1 - s.dot(o) / F, 0, 0, 0, 1); sunU.uLmP.value[t.id].set(tx, 1 / this.size, F, 1);
    } this.queue = []; r.autoClear = ac;
  }
}
