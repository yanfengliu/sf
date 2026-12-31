// The branch the wild parrots of Telegraph Hill sleep on: it grows out of the northern limb of the blue gum beside Coit Tower, eleven metres above its foot, and can be looked at from a hand's breadth.
//   const p = await openPerch(engine)     builds it beside the page, nothing is drawn before its shaders are ready
//   p.seat(s, clock)                      a place where a bird sits: { at, along, up, radius }, in the city's coordinates and in full precision; at is the top of the bark, s the distance along the branch (SEATS: from, to, best)
//   p.birds([{ s, kg, come, leave }])     who sits there from when to when: the branch gives way under the weight and swings after the leap
// Where the branch is depends on nothing but the city's clock and the birds. The limb sways as trees/shaders.js moves it, the branch follows and adds its own.
import * as THREE from 'three';
import { gMaterial, frame } from '../../../engine/materials.js';
import { compiled } from '../../../engine/common.js';
import { trickle } from '../../../engine/trickle.js';
import { treeModels } from '../trees.js';
import { BARKS } from './bark.js';
import { gust, limbAt, leanAt } from '../garden/small/air.js';
import { LIMB_WEIGHT, ORIGIN, SEATS, TREE, bend, main, seat, thick } from './perch/grow.js';
import { LEAF_F, LEAF_S, LEAF_V, WOOD_F, WOOD_S, WOOD_V } from './perch/skin.js';

export { SEATS, ORIGIN };
const NEAR = 3.0, MID = 45, GONE = 280, STIR = 0.8 /* SPECIES.eucalyptus.wind[0] */, MESH = [4, 6, 1.6]; // MESH: how coarse each level is, in millimetres
const TAU = Math.PI * 2, FOOT = ORIGIN[1] - TREE.foot[1], XZ = [TREE.foot[0], TREE.foot[2]], WL = LIMB_WEIGHT();

// ---- Weight: a held stick gives way and swings back. One table for each bird that comes or goes, worked out once from its seconds.
const HZ = 2.7, DAMP = 0.085, GIVE = 0.42, DT = 1 / 2000; // GIVE: how many metres the tip would sink for each kilogram that hangs at the tip
function swingOf(force, from, to) { // force(t): kilograms that press on the tip, t since the event
  const n = Math.ceil((to - from) / DT) + 1, Y = new Float32Array(n), w = TAU * HZ; let y = force(from) * GIVE, v = 0; for (let i = 0; i < n; i++) { Y[i] = y; const a = w * w * (force(from + i * DT) * GIVE - y) - 2 * DAMP * w * v; v += a * DT; y += v * DT; } return t => { const x = (t - from) / DT; if (x <= 0) return Y[0]; const i = Math.floor(x); return i >= n - 1 ? Y[n - 1] : Y[i] + (Y[i + 1] - Y[i]) * (x - i); };
}
const hump = x => x <= 0 || x >= 1 ? 0 : Math.sin(Math.PI * x);
// Leaping off, a bird first lets itself sink, then presses for a tenth of a second with more than twice its weight. Landing, it brakes on the branch.
const leap = swingOf(t => t > 0 ? 0 : 1 - 0.55 * hump((t + 0.24) / 0.14) + 1.7 * hump((t + 0.11) / 0.125), -0.3, 5), land = swingOf(t => t < 0 ? 0 : 1 + 1.4 * hump(t / 0.12), -0.01, 5);

export class Perch {
  constructor(engine) { this.engine = engine; this.guests = []; this.on = false; this.shown = [0, 0, 0]; }
  birds(list) { this.guests = list.map(b => ({ s: b.s ?? SEATS.best, kg: b.kg ?? 0.18, come: b.come ?? -Infinity, leave: b.leave ?? Infinity })); }
  // How far the tip is out of place at this second by the branch's own swing and its guests.
  own(t, g) {
    const w = frame.uWind.value, a = Math.sin(t * 5.2 + 1.1) * 0.6 + Math.sin(t * 8.3 + 0.4) * 0.3, b = Math.sin(t * 6.1 + 2.0) * 0.55 + Math.sin(t * 3.1) * 0.3, c = Math.sin(t * 4.5 + 0.3) * 0.6 + Math.sin(t * 9.4 + 1.9) * 0.3, k = g * 0.011; let y = c * k;
    for (const q of this.guests) { const f = q.kg * bend(q.s); if (t < q.come) continue; if (t > q.leave - 0.3) y -= f * leap(t - q.leave); else y -= f * land(t - q.come); }
    return [(w.x * (0.5 + a) - w.y * b) * k, y, (w.y * (0.5 + a) + w.x * b) * k];
  }
  state(t) { const L = limbAt(XZ, STIR, TREE.seed, TREE.phase, t, frame.uWind.value); return { ...L, own: this.own(t, L.g) }; }
  // Where a spot of the main stem is that rests at p (measured from ORIGIN), s along the branch.
  moved(p, s, S) { const l = leanAt(Math.max(0, p[1] + FOOT)), b = bend(s); return p.map((x, i) => x + S.lean[i] * l + S.mid[i] * WL + S.own[i] * b); }
  seat(s = SEATS.best, clock = frame.uTime.value) {
    const S = this.state(clock), r = seat(s), at = this.moved(r.at, s, S), h = 0.012, a = this.moved(seat(s - h).axis, s - h, S), b = this.moved(seat(s + h).axis, s + h, S), d = a.map((x, i) => b[i] - x), l = Math.hypot(...d), T = d.map(x => x / l), k = T[1], u = [-T[0] * k, 1 - k * k, -T[2] * k], m = Math.hypot(...u);
    return { at: at.map((x, i) => x + ORIGIN[i]), along: T, up: u.map(x => x / m), radius: r.radius };
  }
  // The sitting line at a second: two end points on top of the bark with the radius there.
  line(clock) { const a = this.seat(SEATS.from, clock), b = this.seat(SEATS.to, clock); return { a: a.at, b: b.at, ra: a.radius, rb: b.radius }; }

  async open(got) {
    const e = this.engine, T = trickle(e), lib = await treeModels(e), v3 = () => [new THREE.Vector3(), new THREE.Vector3()], u = this.u = { uClip: { value: new THREE.Matrix4() }, uNow: { value: new THREE.Matrix4() }, uWas: { value: new THREE.Matrix4() }, uLean: { value: v3() }, uMid: { value: v3() }, uOwn: { value: v3() }, uGusts: { value: new THREE.Vector2(1, 1) }, uFoot: { value: FOOT }, uFade: { value: 1 }, uMesh: { value: 1 }, uLimb: { value: new THREE.Vector2(BARKS.indexOf('eucalyptus'), TREE.thick) }, tBarkA: { value: lib.bark.textures[0] }, tBarkB: { value: lib.bark.textures[1] } };
    const wood = gMaterial({ name: 'perch-wood', vert: WOOD_V, frag: WOOD_F, shadowFrag: WOOD_S, uniforms: u, side: THREE.DoubleSide }), leaf = gMaterial({ name: 'perch-leaf', vert: LEAF_V, frag: LEAF_F, shadowFrag: LEAF_S, uniforms: u, side: THREE.DoubleSide });
    const wait = [compiled(e.r, wood.main, wood.shadow, leaf.main, leaf.shadow)], NAME = { P: ['position', 3], N: ['normal', 4], S: ['aS', 4], W: ['aW', 4], K: ['aK', 4], L: ['aL', 2], A: ['aA', 4], V: ['aV', 4] }, ball = new THREE.Sphere(new THREE.Vector3(-0.1, 0.15, -0.35), 2.1), O = new THREE.Matrix4().makeTranslation(...ORIGIN);
    this.O = O; this.views = [[], [], []]; this.casts = [[], [], []];
    for (const [k, m] of [['wood', wood], ['green', leaf]]) {
      const { at, index, start, count } = got[k], A = {}; for (const q in at) { const [b, p] = T.buffer(at[q], { size: NAME[q][1], normalized: q === 'N' }); A[NAME[q][0]] = b; wait.push(p); } const [I, p] = T.buffer(index, { index: true }); wait.push(p);
      for (let l = 0; l < 3; l++) { const g = new THREE.BufferGeometry(); for (const q in A) g.setAttribute(q, A[q]); g.setIndex(I); g.setDrawRange(start[l], count[l]); g.boundingSphere = ball; for (const [scene, mat, list] of [[e.opaque, m.main, this.views], [e.casters, m.shadow, this.casts]]) { const o = new THREE.Mesh(g, mat); o.name = mat.name + l; o.matrixAutoUpdate = false; o.matrix.copy(O); o.matrixWorld.copy(O); o.visible = false; o.moves = true; o.level = l; o.fade = 1; o.onBeforeRender = (_, __, cam) => this.set(o, cam); list[l].push(o); scene.add(o); } }
    }
    let there = false; const all = Promise.all(wait).then(() => { there = true; }); while (!there) { T.flush(); await Promise.race([all, new Promise(ok => setTimeout(ok, 8))]); } /* also where no pictures are being drawn meanwhile */ (e.sets ??= []).push(this); this.moves = true; this.on = true; return this;
  }
  set(o, cam) { const u = this.u; u.uClip.value.multiplyMatrices(cam.projectionMatrix, cam.matrixWorldInverse).multiply(this.O); u.uFade.value = o.fade; u.uMesh.value = MESH[o.level]; o.material.uniformsNeedUpdate = true; }
  // At the start of every picture: where everything is now and where it was one picture ago.
  flush() {
    if (!this.on) return; const u = this.u; [frame.uTime.value, frame.uPrevTime.value].forEach((t, i) => { const S = this.state(t); u.uLean.value[i].set(...S.lean); u.uMid.value[i].set(...S.mid); u.uOwn.value[i].set(...S.own); u.uGusts.value.setComponent(i, S.g); });
    u.uNow.value.copy(frame.uCurVP.value).multiply(this.O); u.uWas.value.copy(frame.uPrevVP.value).multiply(this.O);
  }
  // How far away the camera is from the nearest piece of the branch.
  far(p) { const q = [p.x - ORIGIN[0], p.y - ORIGIN[1], p.z - ORIGIN[2]]; let d = 1e9; for (const s of [0.1, 0.6, 1.1, 1.6, 2.1, 2.6, 2.95]) { const c = main.at(s).p; d = Math.min(d, Math.hypot(q[0] - c[0], q[1] - c[1], q[2] - c[2])); } return Math.max(0, d - 0.35); }
  main(cam) {
    if (!this.on) return; const d = this.far(cam.position) * Math.min(1.5, Math.tan(cam.fov * Math.PI / 360) / Math.tan(25 * Math.PI / 180)), F = [0, 0, 0], step = (l, far, band) => Math.max(0, Math.min(1, (far - d) / (far * band)));
    const a = step(2, NEAR, 0.2), b = step(1, MID, 0.2), c = step(0, GONE, 0.25); if (a > 0) F[2] = a; if (a < 1 && b > 0) F[1] = a > 0 ? -a : b; if (b < 1 && c > 0) F[0] = b > 0 ? -b : c;
    for (let l = 0; l < 3; l++) for (const o of this.views[l]) { o.visible = F[l] !== 0; o.fade = F[l]; } this.shown = F;
  }
  shadow(cam, eye) {
    if (!this.on) return; const wide = cam.isOrthographicCamera ? cam.right - cam.left : 0, d = this.far(eye ?? cam.position), l = this.engine.shadows.fine || (wide && wide < 4) ? 2 : wide ? (wide < 60 && d < 30 ? 1 : wide < 700 && d < GONE ? 0 : -1) : d < 40 ? 1 : -1; for (let k = 0; k < 3; k++) for (const o of this.casts[k]) o.visible = k === l;
  }
  movers(f) { if (this.on) f(ORIGIN[0] - 0.1, ORIGIN[1] + 0.15, ORIGIN[2] - 0.35, 2.1); }
}
let open = null;
export const openPerch = engine => open ??= new Promise((ok, no) => {
  const w = new Worker(new URL('./perch/build.worker.js', import.meta.url), { type: 'module' }), p = new Perch(engine); w.onerror = e => no(new Error('perch: ' + e.message)); w.onmessage = ({ data }) => { w.terminate(); console.log('[sf] perch: built in', Math.round(data.ms), 'ms'); p.leaves = data.leaves; p.open(data).then(ok, no); }; w.postMessage(0);
});
