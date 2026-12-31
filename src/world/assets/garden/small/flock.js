// A few small things that move by themselves, all of one mesh: bees from afar, butterflies. The page writes where each of them is now and where it was one picture ago; their corners are worked out from a point near the eye in full precision, so that nothing trembles far from the middle of the city.
//   const f = await new Flock(engine, { name, most, rows, mat, uniforms }).open({ attributes: { aP: [array, 4, true] }, index })
//   f.draw(list, (D, i, thing, O) => …)     writes the numbers of a thing from D[i] on, measured from the place O; an empty list hides all
// rows: names of the vertex attributes of one thing, four numbers each. A shader gets uClip, uNow, uWas, uAt (the place O), uEye and uPix (how much a pixel covers a metre away).
import * as THREE from 'three';
import { frame } from '../../../../engine/materials.js';
import { trickle } from '../../../../engine/trickle.js';

const lift = new THREE.Matrix4();
export const placed = () => ({ uClip: { value: new THREE.Matrix4() }, uNow: { value: new THREE.Matrix4() }, uWas: { value: new THREE.Matrix4() }, uAt: { value: new THREE.Vector3() }, uEye: { value: new THREE.Vector3() }, uPix: { value: 0 } });
// Waits for what trickles to the card, also when no pictures are drawn meanwhile
export async function arrived(engine, wait) { const T = trickle(engine); let there = false; const all = Promise.all(wait).then(() => { there = true; }); while (!there) { T.flush(); await Promise.race([all, new Promise(ok => setTimeout(ok, 8))]); } }
export class Flock {
  constructor(engine, { name, most, rows, mat, uniforms, before = null }) { this.engine = engine; this.most = most; this.row = rows.length * 4; this.u = uniforms; this.before = before; const g = this.geo = new THREE.InstancedBufferGeometry(); g.boundingSphere = new THREE.Sphere(new THREE.Vector3(), 1e6); this.rows = new THREE.InstancedInterleavedBuffer(new Float32Array(most * this.row), this.row, 1).setUsage(THREE.DynamicDrawUsage); rows.forEach((n, i) => g.setAttribute(n, new THREE.InterleavedBufferAttribute(this.rows, 4, i * 4))); const o = this.o = new THREE.Mesh(g, mat); o.name = name; o.matrixAutoUpdate = false; o.frustumCulled = false; o.visible = false; o.moves = true; o.onBeforeRender = (_, __, cam) => this.set(cam); this.n = 0; }
  async open({ attributes, index }) { const T = trickle(this.engine), wait = [], g = this.geo; for (const [k, [array, size, normalized]] of Object.entries(attributes)) { const [b, p] = T.buffer(array, { size, normalized }); g.setAttribute(k, b); wait.push(p); } const [ix, p] = T.buffer(index, { index: true }); wait.push(p); g.setIndex(ix); g.setDrawRange(0, index.length); this.tris = index.length / 3; await arrived(this.engine, wait); this.engine.opaque.add(this.o); return this; }
  set(cam) { const { u, O } = this, el = lift.makeTranslation(O[0], O[1], O[2]); u.uClip.value.multiplyMatrices(cam.projectionMatrix, cam.matrixWorldInverse).multiply(el); u.uNow.value.copy(frame.uCurVP.value).multiply(el); u.uWas.value.copy(frame.uPrevVP.value).multiply(el); u.uAt.value.set(...O); const m = cam.matrixWorld.elements; u.uEye.value.set(m[12] - O[0], m[13] - O[1], m[14] - O[2]); u.uPix.value = 2 * Math.tan(cam.fov * Math.PI / 360) / this.engine.h; this.before?.(u); this.o.material.uniformsNeedUpdate = true; }
  draw(list, put) { const c = this.engine.camera.position, O = this.O = [Math.round(c.x), Math.round(c.y), Math.round(c.z)], n = this.n = Math.min(list.length, this.most); this.o.visible = n > 0; if (!n) return; for (let i = 0; i < n; i++) put(this.rows.array, i * this.row, list[i], O); this.geo.instanceCount = n; this.rows.clearUpdateRanges(); this.rows.addUpdateRange(0, n * this.row); this.rows.needsUpdate = true; }
  hide() { this.o.visible = false; this.n = 0; }
}
// The first numbers of a thing: where it is, and what is above and behind it; a, b, c go into the fourth places
export function body(D, i, { C, A }, O, a, b, c) { D[i] = C[0] - O[0]; D[i + 1] = C[1] - O[1]; D[i + 2] = C[2] - O[2]; D[i + 3] = a; D[i + 4] = A[3]; D[i + 5] = A[4]; D[i + 6] = A[5]; D[i + 7] = b; D[i + 8] = A[6]; D[i + 9] = A[7]; D[i + 10] = A[8]; D[i + 11] = c; }
