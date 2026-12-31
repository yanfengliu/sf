// Something worn on the head by one of the people in a vehicle: a part that lies on the bone of their head, picture by picture.
//   const h = new Hat(engine, geo, { mat, crowd, person });  h.set(matrix, dt)  once a picture (only dt counts), h.fade(a), h.remove()
// It is put there in flush(): by then everybody has their pose for this picture, and shadows come after it.
import * as THREE from 'three';
import { Part } from './part.js';

const HEAD = 5; // the bone of the head in folk/rig.js
export class Hat extends Part {
  constructor(engine, geo, { mat, crowd, person }) { super(engine, geo, { mat }); Object.assign(this, { crowd, person, dt: 0, bone: new THREE.Matrix4(), shown: 1 }); this.fade(0); this.entry.flush = () => this.follow(); }
  set(M, dt) { if (!this.there) this.enter(); this.dt = dt; }
  show(a) { this.shown = a; }
  follow() { const { M, o } = this.crowd.draw.pose(this.person), k = o + HEAD * 12, there = Math.abs(M[k]) + Math.abs(M[k + 1]) + Math.abs(M[k + 2]) > 0.5; this.fade(there ? this.shown : 0); if (!there) return; this.bone.set(M[k], M[k + 1], M[k + 2], M[k + 3], M[k + 4], M[k + 5], M[k + 6], M[k + 7], M[k + 8], M[k + 9], M[k + 10], M[k + 11], 0, 0, 0, 1); super.set(this.bone, this.dt); }
}
