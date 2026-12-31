import * as THREE from 'three';
import { frame } from '../../../../engine/materials.js';
import { compiled } from '../../../../engine/common.js';
import { trickle } from '../../../../engine/trickle.js';
import { drop } from '../../garden/small/part.js';

// What the two branches one can look at from a hand's breadth have in common (../perch.js, ../roost.js): three levels of detail that take over from each other, the upload beside the page, and corners measured from a place of their own, so that nothing trembles.
//   class X extends Levels { far(p) metres from the camera to the nearest wood; tell(i, t) fills the uniforms of the movement, i 0: now, 1: one picture ago }
//   await x.stand(got, [['wood', material], …], uniforms)      got: what build.worker.js has packed
const NAME = { P: ['position', 3], N: ['normal', 4], S: ['aS', 4], W: ['aW', 4], K: ['aK', 4], L: ['aL', 2], A: ['aA', 4], V: ['aV', 4] };
export class Levels {
  // origin: from where the corners are measured. ball: [middle from there, radius]. near, mid, gone: metres at a normal lens where the levels end. mesh: how coarse each level is, in millimetres
  constructor(engine, { origin, ball, near = 3, mid = 45, gone = 280, mesh = [4, 6, 1.6] }) { this.engine = engine; this.origin = origin; this.ball = ball; this.ends = [near, mid, gone]; this.mesh = mesh; this.on = false; this.shown = [0, 0, 0]; }
  async stand(got, parts, own) {
    const e = this.engine, T = trickle(e), ball = new THREE.Sphere(new THREE.Vector3(...this.ball[0]), this.ball[1]), O = this.O = new THREE.Matrix4().makeTranslation(...this.origin), M = () => ({ value: new THREE.Matrix4() }), wait = [];
    const mats = parts.map(([k, make]) => [k, make]); Object.assign(own, { uClip: M(), uNow: M(), uWas: M(), uFade: { value: 1 }, uMesh: { value: 1 } }); this.u = own; const built = mats.map(([k, make]) => [k, make(own)]); wait.push(compiled(e.r, ...built.flatMap(([, m]) => [m.main, m.shadow]))); this.views = [[], [], []]; this.casts = [[], [], []];
    for (const [k, m] of built) {
      const { at, index, start, count } = got[k], A = {}; for (const q in at) { const [b, p] = T.buffer(at[q], { size: NAME[q][1], normalized: q === 'N' }); A[NAME[q][0]] = b; wait.push(p); } const [I, p] = T.buffer(index, { index: true }); wait.push(p);
      for (let l = 0; l < 3; l++) { const g = new THREE.BufferGeometry(); for (const q in A) g.setAttribute(q, A[q]); g.setIndex(I); g.setDrawRange(start[l], count[l]); g.boundingSphere = ball; for (const [scene, mat, list] of [[e.opaque, m.main, this.views], [e.casters, m.shadow, this.casts]]) { const o = new THREE.Mesh(g, mat); o.name = mat.name + l; o.matrixAutoUpdate = false; o.matrix.copy(O); o.matrixWorld.copy(O); o.visible = false; o.moves = true; o.level = l; o.fade = 1; o.onBeforeRender = (_, __, cam) => this.set(o, cam); list[l].push(o); scene.add(o); } }
    }
    let there = false; const all = Promise.all(wait).then(() => { there = true; }); while (!there) { T.flush(); await Promise.race([all, new Promise(ok => setTimeout(ok, 8))]); } /* also where no pictures are being drawn meanwhile */ (e.sets ??= []).push(this); this.moves = true; this.on = true; return this;
  }
  set(o, cam) { const u = this.u; u.uClip.value.multiplyMatrices(cam.projectionMatrix, cam.matrixWorldInverse).multiply(this.O); u.uFade.value = o.fade; u.uMesh.value = this.mesh[o.level]; o.material.uniformsNeedUpdate = true; }
  // At the start of every picture: where everything is now and where it was one picture ago.
  flush() { if (!this.on) return; [frame.uTime.value, frame.uPrevTime.value].forEach((t, i) => this.tell(i, t)); this.u.uNow.value.copy(frame.uCurVP.value).multiply(this.O); this.u.uWas.value.copy(frame.uPrevVP.value).multiply(this.O); }
  main(cam) {
    if (!this.on) return; const [near, mid, gone] = this.ends, d = this.far(cam.position) * Math.min(1.5, Math.tan(cam.fov * Math.PI / 360) / Math.tan(25 * Math.PI / 180)), F = [0, 0, 0], step = (far, band) => Math.max(0, Math.min(1, (far - d) / (far * band)));
    const a = step(near, 0.2), b = step(mid, 0.2), c = step(gone, 0.25); if (a > 0) F[2] = a; if (a < 1 && b > 0) F[1] = a > 0 ? -a : b; if (b < 1 && c > 0) F[0] = b > 0 ? -b : c;
    for (let l = 0; l < 3; l++) for (const o of this.views[l]) { o.visible = F[l] !== 0; o.fade = F[l]; } this.shown = F;
  }
  shadow(cam, eye) {
    if (!this.on) return; const wide = cam.isOrthographicCamera ? cam.right - cam.left : 0, d = this.far(eye ?? cam.position), l = this.engine.shadows.fine || (wide && wide < 4) ? 2 : wide ? (wide < 60 && d < 30 ? 1 : wide < 700 && d < this.ends[2] ? 0 : -1) : d < 40 ? 1 : -1; for (let k = 0; k < 3; k++) for (const o of this.casts[k]) o.visible = k === l;
  }
  movers(f) { if (this.on) f(...this.origin.map((x, i) => x + this.ball[0][i]), this.ball[1]); }
  // Out of the city again. Where a bird would sit can still be asked
  leave() { drop(this.engine, this, { meshes: [...this.views ?? [], ...this.casts ?? []].flat() }); }
}
