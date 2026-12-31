import * as THREE from 'three';
import { compiled } from '../../../../engine/common.js';
import { whole } from '../../../flat.js';
import { styleId } from '../styles.js';
import { retag } from '../tags.js';
import { GG, LG } from './plan.js';
import { Rods, rodMaterial } from './rods.js';
import { steel, steelU } from './steel.js';

// Everything that is added to the Golden Gate Bridge close by, once it has been built (close.worker.js): index.js asks for it and calls main() for every picture.
//   the towers    keep their corners, their paint becomes the finer one (steel.js)
//   their tops    platforms, saddles, rails (head.js) in place of the plain 'golden gate heads', and what only one of them has: dishes, lamp, the painters' platforms
//   the cables    skin, bands, loops and clamps are set in place one by one where the camera sees them larger than SMALL
const TOP = 3.2, STEEL = 2, SMALL = 5; // pixels per metre from which on each of them is there
const helper = stop => new Promise((ok, no) => { stop?.throwIfAborted(); const w = new Worker(new URL('./close.worker.js', import.meta.url), { type: 'module' }); stop?.addEventListener('abort', () => { w.terminate(); no(stop.reason); }, { once: true }); w.onerror = e => { w.terminate(); no(new Error('bridge: ' + (e.message ?? 'its helper does not start'))); }; w.onmessage = ({ data }) => { w.terminate(); ok(data); }; });
const still = o => { o.matrixAutoUpdate = false; return o; }, ball = new THREE.Sphere(), cone = new THREE.Frustum(), turnM = new THREE.Matrix4();
export class Close {
  // stop: a signal that nobody waits for it any longer. Then its helper ends, and nothing is put into the city.
  static async make(e, stop) { const D = await helper(stop); stop?.throwIfAborted(); const c = new Close(e, D); await compiled(e.r, ...c.shaders); stop?.throwIfAborted(); c.stand(); return c; }
  constructor(e, D) {
    this.e = e; this.D = D; const S = D.styles.map(styleId); for (const g of [D.top, ...D.own.map(o => o.geo), ...D.units.map(u => u.geo)]) retag(g.parts.find(p => p[0] === 'aTag')[1], S, null);
    // The plain bridge: which of its bodies belong to which tower, and the number of each tower's map of the sun.
    const at = o => { const c = o.geometry.boundingSphere.center; return Math.round(((c.x - GG.x) * GG.ux + (c.z - GG.z) * GG.uz) / LG); }, named = (scene, n) => scene.children.filter(o => o.name === n), T = this.towers = [0, 1].map(i => ({ i, s: i * LG, show: 0, body: named(e.opaque, 'golden gate towers').find(o => at(o) === i && o.geometry.index.count > 3000), plain: named(e.opaque, 'golden gate heads').find(o => at(o) === i), plainCast: named(e.casters, 'golden gate heads').find(o => at(o) === i) }));
    this.paint = steel(''); this.piece = steel('MANY'); for (const t of T) { const a = t.body.geometry.getAttribute('aTag').array, b = a[1], c = a[2]; t.tile = (b >> 2) + (c >> 6) * 64; t.was = t.body.material; t.mat = steel('PLACED'); t.mat.main.uniforms.uIn = t.mat.shadow.uniforms.uIn = t.in = { value: 0 }; t.mat.main.uniforms.uTile = { value: t.tile }; }
    this.shaders = [this.paint.main, this.piece.main, this.piece.shadow, T[0].mat.main, T[0].mat.shadow, rodMaterial(e)];
  }
  stand() {
    const { e, D } = this, top = whole(D.top); for (const t of this.towers) { const put = (mat, scene, name, geo = top) => { const o = still(new THREE.Mesh(geo, mat)); o.name = name; o.matrix.makeRotationY(GG.rot + t.i * Math.PI).setPosition(GG.X(t.s, 0), 0, GG.Z(t.s, 0)); o.matrixWorld.copy(o.matrix); o.matrixWorldAutoUpdate = false; o.visible = false; scene.add(o); return o; }; t.main = put(t.mat.main, e.opaque, 'bridge top'); t.cast = put(t.mat.shadow, e.casters, 'bridge top'); t.rods = new Rods(e, 'bridge rods', D.rods[t.i], t.tile); const g = whole(D.own[t.i].geo); t.more = [put(t.mat.main, e.opaque, 'bridge crown', g), put(t.mat.shadow, e.casters, 'bridge crown', g)]; t.hung = new Rods(e, 'bridge crown rods', D.own[t.i].rods, t.tile); }
    this.hands = new Rods(e, 'bridge hand ropes', D.hands, 0); this.kinds = D.units.map(({ name, geo }) => {
      const L = D.places[name] ?? [], n = L.length, all = new Float32Array(n * 12), g = new THREE.InstancedBufferGeometry(), b = whole(geo); g.index = b.index; for (const k in b.attributes) g.setAttribute(k, b.attributes[k]); g.boundingSphere = b.boundingSphere;
      L.forEach(({ at, a, long, high, seed }, i) => { const l = Math.hypot(a[0], a[2]); all.set([...at, long, ...a, seed, -a[2] / l, 0, a[0] / l, high], i * 12); }); const buf = new THREE.InstancedInterleavedBuffer(new Float32Array(n * 12), 12); buf.setUsage(THREE.DynamicDrawUsage); ['iO', 'iA', 'iB'].forEach((k, i) => g.setAttribute(k, new THREE.InterleavedBufferAttribute(buf, 4, i * 4))); g.instanceCount = 0;
      const mk = (mat, scene) => { const o = still(new THREE.Mesh(g, mat)); o.name = 'bridge ' + name; o.frustumCulled = false; o.visible = false; scene.add(o); return o; }; return { name, L, n, all, buf, g, key: -1, r: name === 'skin' ? 8 : 1, main: mk(this.piece.main, e.opaque), cast: mk(this.piece.shadow, e.casters) }; });
    this.D = null;
  }
  // dt: seconds since the last picture; at once: nothing fades in, the picture stands for itself.
  main(cam, dt, once) {
    const { e } = this, k = cam.projectionMatrix.elements[5] * 0.5 * e.h, p = cam.position, s = (p.x - GG.x) * GG.ux + (p.z - GG.z) * GG.uz, t = (p.x - GG.x) * -GG.uz + (p.z - GG.z) * GG.ux, far = (ds, dt_, dy) => Math.max(1, Math.hypot(Math.max(0, ds), Math.max(0, dt_), Math.max(0, dy)));
    this.age = once ? 1 : Math.min(1, (this.age ?? 0) + dt / 0.6); steelU.uIn.value = this.age;
    for (const T of this.towers) { const ds = Math.abs(s - T.s), a = Math.abs(t), body = k / far(ds - 8, a - 19, Math.max(p.y - 224, 0)), top = k / far(ds - 8, a - 17, Math.max(p.y - 233, 162 - p.y)), want = top > (T.show ? TOP * 0.85 : TOP);
      T.body.material = body > STEEL ? this.paint.main : T.was; T.show = once ? +want : Math.max(0, Math.min(1, T.show + (want ? dt : -dt) / 0.5)); T.in.value = T.show; T.main.visible = T.show > 0; T.plain.visible = T.show < 1; const cast = T.show > 0.5 && (k / top < 700 || !!e.macro); T.cast.visible = cast; T.plainCast.visible = !cast; T.rods.show = T.show; T.rods.update(p, k); T.more[0].visible = T.main.visible; T.more[1].visible = cast; T.hung.show = T.show; T.hung.update(p, k); }
    this.hands.show = this.age; this.hands.update(p, k);
    cone.setFromProjectionMatrix(turnM.multiplyMatrices(cam.projectionMatrix, cam.matrixWorldInverse), cam.coordinateSystem, cam.reversedDepth); for (const q of this.kinds) { let n = 0, key = 7; const need = SMALL / k, A = q.all, O = q.buf.array; for (let i = 0; i < q.n; i++) { const j = i * 12, long = q.name === 'skin' ? A[j + 3] / 2 : 0, x = A[j] + A[j + 4] * long, y = A[j + 1] + A[j + 5] * long, z = A[j + 2] + A[j + 6] * long, d = Math.hypot(x - p.x, y - p.y, z - p.z) - long; if (d * need > 1) continue; ball.center.set(x, y, z); ball.radius = long + 1.4; if (d > 40 && !cone.intersectsSphere(ball)) continue; key = key * 31 + i | 0; q.pick ??= new Uint16Array(q.n); q.pick[n++] = i; }
      if (key !== q.key || n !== q.g.instanceCount) { q.key = key; for (let i = 0; i < n; i++) O.set(A.subarray(q.pick[i] * 12, q.pick[i] * 12 + 12), i * 12); q.buf.needsUpdate = true; q.g.instanceCount = n; } q.main.visible = q.cast.visible = n > 0; }
  }
  // Nobody looks closely any more: everything as it was.
  rest() { if (!this.towers) return; for (const T of this.towers) { T.show = T.in.value = 0; T.body.material = T.was; T.plain.visible = T.plainCast.visible = true; T.main.visible = T.cast.visible = false; for (const r of [T.rods, T.hung]) { r.show = 0; r.update(this.e.camera.position, 1); } for (const o of T.more) o.visible = false; } this.hands.show = 0; this.hands.update(this.e.camera.position, 1); for (const q of this.kinds) q.main.visible = q.cast.visible = false; }
}
