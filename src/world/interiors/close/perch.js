// The perch for the parrot outside the open kitchen window of house 77 (branch.js, wood.js). It belongs to the wall and stands there for everybody who comes by, whether the rooms behind it are there or not; from afar in a coarse version. The dish swings a little in the wind, by the city's clock.
import * as THREE from 'three';
import { compiled } from '../../../engine/common.js';
import { frame, gMaterial } from '../../../engine/materials.js';
import { trickle } from '../../../engine/trickle.js';
import { HANG, OUT, R } from './branch.js';
import { SHAPE } from './shape.js';
import * as WOOD from './wood.js';

const FINE = 2.6, GONE = 120, val = v => ({ value: v }), M4 = () => new THREE.Matrix4(), { sin, min, max } = Math; // metres (for a lens of 50 degrees) up to which the fine meshes stand, and at which it has dissolved
export const NEAR = 150; // from here on it is made ready
export class Perch {
  constructor(engine) { this.engine = engine; this.on = false; this.moves = true; this.R = new THREE.Matrix3(); this.Rw = new THREE.Matrix3(); this.list = []; }
  // Where: at, the place on the wall (branch.js), and the way out of it, both in the city.
  async open(at, out) {
    const e = this.engine, T = trickle(e), got = await new Promise((ok, no) => { const w = new Worker(new URL('./build.worker.js', import.meta.url), { type: 'module' }); w.onerror = q => no(new Error('perch: ' + q.message)); w.onmessage = ({ data }) => { w.terminate(); ok(data.out); }; w.postMessage('perch'); });
    const n = new THREE.Vector3(...out).normalize(), up = new THREE.Vector3(0, 1, 0), O = this.O = M4().makeBasis(new THREE.Vector3().crossVectors(up, n), up, n).setPosition(...at); this.at = new THREE.Vector3(...at);
    const u = this.u = { uTurn: val(new THREE.Matrix3().setFromMatrix4(O)), uAt: val(this.at), uClip: val(M4()), uNow: val(M4()), uWas: val(M4()), uIn: val(new THREE.Matrix3()), uInWas: val(new THREE.Matrix3()), uInAt: val(new THREE.Vector3()), uInAtWas: val(new THREE.Vector3()), uFade: val(1) }, mat = gMaterial({ name: 'perch', vert: WOOD.VERT, frag: WOOD.FRAG, shadowFrag: WOOD.SHADE, uniforms: u }), wait = [compiled(e.r, mat.main, mat.shadow)], ball = new THREE.Sphere(new THREE.Vector3(-0.06, -0.03, 0.13), 0.32); this.hang = new THREE.Vector3(HANG, -R, OUT);
    const put = (scene, g, m, more) => { const o = new THREE.Mesh(g, m); g.boundingSphere = ball; o.name = m.name; o.matrixAutoUpdate = false; o.matrix = o.matrixWorld = O; o.visible = false; o.moves = true; Object.assign(o, more); o.onBeforeRender = (_, __, cam) => this.set(o, cam); scene.add(o); this.list.push(o); };
    for (const name of ['branch', 'dish']) got[name].forEach((m, level) => { const g = new THREE.BufferGeometry(), dish = name === 'dish'; for (const k in SHAPE) { const [b, p] = T.buffer(m[k], { size: SHAPE[k][1], normalized: SHAPE[k][2] }); g.setAttribute(k, b); wait.push(p); } const [I, p] = T.buffer(m.index, { index: true }); wait.push(p); g.setIndex(I); g.setDrawRange(0, m.m); put(e.opaque, g, mat.main, { level, dish }); put(e.casters, g, mat.shadow, { level, dish, cast: true }); });
    let there = false; const all = Promise.all(wait).then(() => { there = true; }); while (!there) { T.flush(); await Promise.race([all, new Promise(ok => setTimeout(ok, 8))]); } this.flush(); this.on = true; if (!e.sets.includes(this)) e.sets.push(this); return this;
  }
  // How far the dish leans: out of the wall and along it. A weight on 8 cm of twine swings about once in 0.6 s; two rates close together make the swinging grow and die down.
  lean(t) { const w = min(0.5 + frame.uWind.value.length() * 0.8, 2.2) * 0.012; return [w * (sin(t * 10.1 + 1) + 0.8 * sin(t * 11.3) + 0.5 * sin(t * 0.7)), w * (sin(t * 10.6 + 4) + 0.7 * sin(t * 9.7 + 2) + 0.6 * sin(t * 0.43 + 1))]; }
  flush() {
    if (!this.O) return; const u = this.u, now = frame.uTime.value, was = now - min(max(0, now - frame.uPrevTime.value), 0.1), E = new THREE.Euler(), m = M4(); for (const [t, M] of [[now, this.R], [was, this.Rw]]) { const [a, b] = this.lean(t % 4096); M.setFromMatrix4(m.makeRotationFromEuler(E.set(a, 0, b))); }
    u.uNow.value.copy(frame.uCurVP.value).multiply(this.O); u.uWas.value.copy(frame.uPrevVP.value).multiply(this.O);
  }
  set(o, cam) { const u = this.u; u.uClip.value.multiplyMatrices(cam.projectionMatrix, cam.matrixWorldInverse).multiply(this.O); if (o.dish) { u.uIn.value.copy(this.R); u.uInWas.value.copy(this.Rw); u.uInAt.value.copy(this.hang); u.uInAtWas.value.copy(this.hang); } else { u.uIn.value.identity(); u.uInWas.value.identity(); u.uInAt.value.set(0, 0, 0); u.uInAtWas.value.set(0, 0, 0); } o.material.uniformsNeedUpdate = true; }
  main(cam) { if (!this.on) return; const d = cam.position.distanceTo(this.at) * Math.tan(cam.fov * Math.PI / 360) / Math.tan(25 * Math.PI / 180), l = d < FINE ? 0 : 1; this.fade = this.fade === undefined && !this.engine.first && d < GONE * 0.6 ? 0 : min(1, (this.fade ?? 1) + min(0.1, this.engine.dt || 0.016) / 0.4); this.u.uFade.value = this.fade * max(0, min(1, (GONE - d) / 25)); for (const o of this.list) o.visible = !o.cast && o.level === l && d < GONE; }
  shadow(cam, eye) { if (!this.on) return; const wide = cam.isOrthographicCamera ? cam.right - cam.left : 99, d = (eye ?? cam.position).distanceTo(this.at), yes = wide < 4 || wide < 30 && d < 24, l = wide < 4 ? 0 : 1; for (const o of this.list) if (o.cast) o.visible = yes && o.level === l; }
}
