// One piece of a vehicle that moves on its own: a body, a wheel, a steering wheel, a lever. Like mover() of ../../assets.js, but it can be taken out of the city again, dissolve, change its colour and wear a material of its own.
//   const p = new Part(engine, geo, { glass, tint, mat, cast, coat, pane });     coat, pane: what is drawn over the lit picture on the body itself and on its glass (shell.js)
//   p.set(matrix, dt)     once a picture; dt 0: it was put there, it has not moved. It comes into the city with its first place: what is still being built, or waits for others, stands nowhere
//   p.fade(a)             1 all of it, 0 to 1 it dissolves (whatever takes its place wears -a and shows 1 - a of itself), 0 nothing. Of the two the one that shows more casts the shade and has the panes
//   p.remove()
import * as THREE from 'three';
import { assetMaterial, glassMaterial } from '../../assets.js';

export class Part {
  constructor(engine, geo, { glass = null, tint = [1, 1, 1], mat = assetMaterial(), cast = true, coat = null, pane = null } = {}) {
    Object.assign(this, { engine, prev: new THREE.Matrix4(), now: new THREE.Matrix4(), tint: new THREE.Vector4(...tint, 1), first: true }); const part = this, hook = m => function () { const u = m.uniforms; u.uPrevModel.value = part.prev; u.uTint.value = part.tint; m.uniformsNeedUpdate = true; };
    const mesh = (scene, g, m) => { const o = new THREE.Mesh(g, m); o.matrixAutoUpdate = false; if (m.uniforms.uPrevModel) o.onBeforeRender = hook(m); this.homes.push([scene, o]); return o; }; this.homes = [];
    if (!geo.boundingSphere) geo.computeBoundingSphere(); this.solid = mesh(engine.opaque, geo, mat.main); this.shade = cast ? mesh(engine.casters, geo, mat.shadow) : null; if (this.shade) this.shade.moves = true; this.pane = glass ? mesh(engine.forward, glass, pane ?? glassMaterial(engine)) : null; this.coat = coat ? mesh(engine.forward, geo, coat) : null; if (coat) this.coat.renderOrder = -1; /* before any glass in front of it */ this.all = [this.solid, this.shade, this.pane, this.coat].filter(Boolean);
    const c = new THREE.Vector3(), b = geo.boundingSphere; this.entry = { moves: true, main() {}, shadow() {}, movers: f => { if (this.shade?.visible && !this.first) { c.copy(b.center).applyMatrix4(this.now); f(c.x, c.y, c.z, b.radius); } } };
  }
  enter() { for (const [scene, o] of this.homes) scene.add(o); (this.engine.sets ??= []).push(this.entry); this.there = true; }
  set(M, dt) { if (!this.there) this.enter(); this.prev.copy(this.first || dt === 0 ? M : this.now); this.now.copy(M); this.first = false; for (const o of this.all) { o.matrix.copy(M); o.matrixWorld.copy(M); } }
  fade(a) { this.tint.w = a >= 1 ? 1 : a; this.solid.visible = a !== 0; if (this.coat) this.coat.visible = a !== 0; if (this.shade) this.shade.visible = a >= 0.5 || (a < 0 && a > -0.5); if (this.pane) this.pane.visible = this.shade ? this.shade.visible : a !== 0; }
  remove() { for (const [scene, o] of this.homes) scene.remove(o); const S = this.engine.sets ?? [], i = S.indexOf(this.entry); if (i >= 0) S.splice(i, 1); this.there = false; }
}

// Levels of detail of something of which there is only one: near ones first, each a list of parts and the distance up to which it is shown. They dissolve into each other like those of a LodSet.
export class Levels {
  constructor(list, fade = 0.12) { this.list = list; this.wide = fade; }
  // far: metres to the camera, by a lens of 50 degrees
  show(far) { const { list: L, wide } = this, A = new Map(); let l = 0; while (l < L.length && far > L[l].far) l++; for (const [i, q] of L.entries()) { let a = 0; if (i === l) { const t = (q.far - far) / (q.far * wide); a = t < 1 && i + 1 < L.length ? Math.max(0.001, t) : 1; } else if (i === l + 1) { const p = L[l], t = (p.far - far) / (p.far * wide); a = t < 1 ? -Math.max(0.001, t) : 0; } for (const p of q.parts) A.set(p, A.get(p) ? 1 : a); } for (const [p, a] of A) p.fade(a); return l; } // what belongs to both stays whole while they change
}
