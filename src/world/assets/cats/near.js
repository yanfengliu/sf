// One cat as grown (grow.js): its meshes, its bones for every moment, and the light of the room it lies in. Shaders: look.js. A cat that moves is grown standing and carried along by its bones (skel.js, moves.js).
import * as THREE from 'three';
import { aim, dataTexture, outside } from '../../../engine/batch.js';
import { Pass, compiled, rt } from '../../../engine/common.js';
import { frame, gMaterial } from '../../../engine/materials.js';
import { B, BONES, EYE, REST, ofHead, turn } from './bones.js';
import * as LOOK from './look.js';
import { ACROSS, BUNDLE, CORNERS } from './pack.js';
import { Frame, bring, solve } from './skel.js';
import { carry, lids, stir } from './stir.js';

const FRAME = new Frame(), FAR = 30, ROUND = 0.7 /* metres about the middle of a cat that hold all of it, its hair and its raised tail too */, DROP = 6 /* metres below it, at most, that its shadow falls on */, RINGS = 6 /* corners along a hair */, val = v => ({ value: v }), M4 = () => new THREE.Matrix4(), M3 = () => new THREE.Matrix3(), V3 = () => new THREE.Vector3(), { min, max, abs, hypot, sin, cos, ceil, tan, PI } = Math;
const eyeSpot = m => ofHead(m * EYE[0], EYE[1], EYE[2] + 11), SPOTS = { 'eye-left': ['eyeL', eyeSpot(1)], 'eye-right': ['eyeR', eyeSpot(-1)], face: ['head', ofHead(0, 0, 8)], nose: ['head', ofHead(0, -12, 33)], chest: ['ribF', [0, 180, 90]], tail: ['tail9', [REST[B.tail9 * 3], REST[B.tail9 * 3 + 1] - 8, REST[B.tail9 * 3 + 2] - 21]] }, PINNED = new Set(['eyeL', 'eyeR']);
// The corners of a bundle of hairs come from their numbers alone; only the order of the triangles is a buffer.
const bundles = {}; const bundle = rings => bundles[rings] ??= (() => { const I = []; for (let h = 0; h < BUNDLE; h++) for (let r = 0; r + 1 < rings; r++) { const a = (h * rings + r) * 2; I.push(a, a + 1, a + 2, a + 1, a + 3, a + 2); } return new THREE.BufferAttribute(new Uint16Array(I), 1); })();
const strands = (rings, n) => { const g = new THREE.InstancedBufferGeometry(); g.setIndex(bundle(rings)); g.instanceCount = ceil(n / BUNDLE); g.boundingSphere = new THREE.Sphere(V3(), 1e6); return g; };
const hairs = h => dataTexture(h.a, ACROSS * 3, h.h, THREE.RGBAIntegerFormat, THREE.UnsignedIntType, 'RGBA32UI');

// Two ways to grow a cat of the city and how each is drawn: far off without single hairs, near by with few and wide ones over a skin that shows the coat
export const FAR_OFF = { grown: { thick: 0, fine: 5, grid: 12 }, drawn: { coat: 2.4, bare: 1 } }, NEAR_BY = { grown: { thick: 0.05, fine: 2, grid: 9 }, drawn: { coat: 1.6, bare: 0.85 } };
export class Near {
  // d: a cat from the worker. light: the light of the rooms (interiors/light.js) for a cat in a house, null outdoors. state: clock -> how it holds itself (stir.js, with pupil: half its width in mm, third: [left, right] how far the third lid has come; row: where its body is, if that is not as it was grown (moves.js), floor: how high the ground is there)
  // reach: how far away it is still drawn (m). coat: how far the skin is lifted into the coat, bare: how much it shows the colour of the coat, for cats with few hairs or none
  constructor(engine, d, { light = null, room = () => null, at = [0, 0, 0], dir = 0, up = null, size = 1, state = () => ({}), reach = FAR, coat = 1, bare = 0, pane = null } = {}) {
    Object.assign(this, { engine, d, light, room, state, size, reach, coatUp: coat, bare, show: 1, on: false, gone: false, wait: [] /* meshes that are not in the scene yet */, own: [] /* its materials */, moves: true, clock: null, seen: -1, list: [], now: new Float32Array(BONES * 8), was: new Float32Array(BONES * 8), bones: new Float32Array(BONES * 16), calm: false /* so far away that nobody sees it breathe: its bones stay as they are and cost nothing */, held: null, pane: [new THREE.Vector4(), new THREE.Vector4()] }); if (pane) { const { at: [x, y, z], along: [a, c], wide, high, light = 0.5, times = 2.4 } = pane, l = hypot(a, c); this.pane[0].set(x, y, z, wide / 2 * times); this.pane[1].set(a / l, c / l, high / 2 * times, light); } this.lay(at, dir, up);
  }
  // up: the way out of what it lies on, null: straight up
  lay(at, dir = 0, up = null) { this.at = at.slice(); this.dir = dir; const s = sin(dir), c = cos(dir), k = this.size; if (!up) this.turn = [c * k, 0, s * k, 0, k, 0, -s * k, 0, c * k]; else { const l = hypot(...up), [x, y, z] = up.map(v => v / l), f = 1 / (1 + y), R = [1 - x * x * f, x, -x * z * f, -x, y, -z, -x * z * f, z, 1 - z * z * f]; this.turn = [0, 1, 2].flatMap(i => [(R[i * 3] * c - R[i * 3 + 2] * s) * k, R[i * 3 + 1] * k, (R[i * 3] * s + R[i * 3 + 2] * c) * k]); } this.spot = [at[0], at[1] + 0.1, at[2]]; this.seen = -1; return this; }
  // Where every bone is at a clock
  bonesAt(t, out) { const s = this.state(t), d = this.d; if (s.row) { solve(s.row, FRAME, s.floor ?? -1e9); bring(d, FRAME, s, out); } else stir(d.P, d.Q, s, out); return s; }
  // Everything gets into the scene only once its shaders are ready. When that fails, or it is no longer wanted by then, nothing of it stays behind
  async open() { try { await this.make(); } catch (e) { this.remove(); throw e; } if (this.gone) { this.remove(); return this; } for (const [scene, o] of this.wait.splice(0)) scene.add(o); (this.engine.sets ??= []).push(this); this.on = true; return this; }
  async make() {
    const e = this.engine, d = this.d, L = this.light, u = this.u = { uNow: val(M4()), uWas: val(M4()), uTurn: val(M3()), uTurnWas: val(M3()), uFrom: val(V3()), uFromWas: val(V3()), tBones: val(dataTexture(this.bones, BONES * 2, 2, THREE.RGBAFormat, THREE.FloatType, 'RGBA32F')), uPix: val(0.001), uMore: val(1), uCoat: val(this.coatUp), uBare: val(this.bare), uShow: val(1), uSlot: val(0), tLight: val(null), ...(L ? L.u : {}) };
    const inside = !!L, def = inside ? { INSIDE: 1 } : {}, D = THREE.DoubleSide, hu = h => ({ ...u, tHair: val(hairs(h)), uHairs: val(h.n) }), coat = hu(d.hair), whisk = hu(d.whisk);
    const skin = gMaterial({ name: 'cat-skin', vert: LOOK.SKIN_VERT, frag: inside ? LOOK.SKIN_FRAG : LOOK.SKIN_OUT, uniforms: u, defines: def }), hair = gMaterial({ name: 'cat-hair', vert: LOOK.HAIR_VERT, frag: inside ? LOOK.HAIR_FRAG : LOOK.HAIR_OUT, uniforms: coat, defines: { ...def, RINGS }, side: D }), long = gMaterial({ name: 'cat-whiskers', vert: LOOK.HAIR_VERT, frag: inside ? LOOK.HAIR_FRAG : LOOK.HAIR_OUT, uniforms: whisk, defines: { ...def, RINGS: 13 }, side: D });
    const iris = val(d.iris.map(c => new THREE.Vector3(...c))), eye = d.eyes.map(q => { const x = { uEye: val(M3()), uEyeWas: val(M3()), uHome: val(M3()) /* the same eye looking straight ahead: its lids stay with the head while the ball turns */, uEyeAt: val(V3()), uEyeAtWas: val(V3()), uLids: val(new THREE.Vector4()), uIris: iris, uSkin: val(new THREE.Vector3(...d.round)), uP: val(new THREE.Vector3(q.vis[0], q.vis[2], q.vis[4])), uM: val(new THREE.Vector3(q.vis[1], q.vis[3], q.vis[5])), uSide: val(q.m), uPane: val(this.pane) }; return { q, u: x, mat: gMaterial({ name: 'cat-eye', vert: LOOK.EYE_VERT, frag: inside ? LOOK.EYE_FRAG : LOOK.EYE_OUT, uniforms: { ...u, ...x }, defines: { NOISE: 1 } }) }; }); this.eyes = eye;
    if (inside) { this.tiny = rt(18, 2, { filter: THREE.NearestFilter }); u.tLight.value = this.tiny.texture; this.pass = new Pass(LOOK.LIGHT, { ...L.u, uSlot: u.uSlot, uTurn: u.uTurn, uEnd: val([V3(), V3()]) }, { name: 'cat-light' }); }
    const g = new THREE.BufferGeometry(); for (const k in CORNERS) { const [name, size, norm] = CORNERS[k], a = new THREE.BufferAttribute(d.corners[name], size, norm); if (k === 'aB') a.gpuType = THREE.IntType; g.setAttribute(k, a); } g.setIndex(new THREE.BufferAttribute(d.i, 1)); g.boundingSphere = new THREE.Sphere(V3(), 1e6);
    const put = (scene, geo, mat, more = {}) => { const o = new THREE.Mesh(geo, mat); o.name = mat.name; o.matrixAutoUpdate = false; o.frustumCulled = false; o.visible = false; o.moves = true; Object.assign(o, more); this.wait.push([scene, o]); this.list.push(o); return o; }, casts = { cast: true };
    put(e.opaque, g, skin.main); put(e.casters, g, skin.shadow, { cast: true, body: true }); const furry = d.hair.n > 0; if (furry) { this.coat = put(e.opaque, strands(RINGS, d.hair.n), hair.main); if ((d.thick ?? 1) > 0.2) this.shade = put(e.casters, strands(RINGS, d.hair.n), hair.shadow, casts); /* few hairs are drawn wide, and wide ones would blacken each other */ put(e.opaque, strands(13, d.whisk.n), long.main); if (this.shade) put(e.casters, strands(13, d.whisk.n), long.shadow, casts); }
    for (const q of eye) { const b = new THREE.BufferGeometry(); b.setAttribute('position', new THREE.BufferAttribute(q.q.p, 3)); b.setIndex(new THREE.BufferAttribute(q.q.i, 1)); b.boundingSphere = new THREE.Sphere(V3(), 1e6); put(e.opaque, b, q.mat.main); }
    this.own.push(skin, hair, long, ...eye.map(q => q.mat)); await compiled(e.r, skin.main, skin.shadow, ...(furry ? [hair.main, long.main] : []), ...(this.shade ? [hair.shadow, long.shadow] : []), eye[0].mat.main, ...(this.pass ? [this.pass] : []));
  }
  set(clock) { this.clock = clock; return this; }
  // At the start of every moment: where every bone is and where it was a moment ago
  flush() {
    if (!this.on) return; const { u, d } = this, c = this.engine.camera.position, T = frame.uTime.value, dt = max(0, min(0.1, T - frame.uPrevTime.value)), t = this.clock ?? T; this.shaded = !!this.show && this.shades(); this.idle = !this.show || !this.shaded && !this.within(this.engine.camera); if (this.idle) { this.seen = -1; return; } const still = this.calm && this.held; if (!still) { if (dt > 0 && abs(this.seen - t + dt) < 1e-6) this.was.set(this.now); else this.bonesAt(t - dt, this.was); this.held = this.bonesAt(t, this.now); if (this.calm) this.was.set(this.now); this.seen = t; this.bones.set(this.now); this.bones.set(this.was, BONES * 8); u.tBones.value.needsUpdate = true; } const now = this.held;
    u.uTurn.value.set(...this.turn); u.uTurnWas.value.copy(u.uTurn.value); u.uFrom.value.set(this.at[0] - c.x, this.at[1] - c.y, this.at[2] - c.z); u.uFromWas.value.copy(u.uFrom.value);
    for (const [to, from] of [['uNow', 'uCurVP'], ['uWas', 'uPrevVP']]) { const m = u[to].value.elements, v = frame[from].value.elements; for (let i = 0; i < 12; i++) m[i] = v[i]; for (let i = 0; i < 4; i++) m[12 + i] = v[i] * c.x + v[4 + i] * c.y + v[8 + i] * c.z + v[12 + i]; }
    if (still) return; const h = B.head, Q = [0, 1, 2, 3].map(i => d.Q[h * 4 + i]); this.eyes.forEach(({ q, u: x }, i) => { const b = B[q.m > 0 ? 'eyeL' : 'eyeR'], A = q.axes.map(a => turn(Q, a)), C = turn(Q, [0, 1, 2].map(k => q.c[k] - REST[h * 3 + k])).map((v, k) => v + d.P[h * 3 + k]); for (const [o, m, at] of [[this.now, x.uEye.value, x.uEyeAt.value], [this.was, x.uEyeWas.value, x.uEyeAtWas.value]]) { const r = [0, 1, 2, 3].map(k => o[b * 8 + k]), [X, Y, Z] = A.map(a => turn(r, a)); m.set(X[0], Y[0], Z[0], X[1], Y[1], Z[1], X[2], Y[2], Z[2]); at.set(...carry(o, b, C)); } const rh = [0, 1, 2, 3].map(k => this.now[h * 8 + k]), [X, Y, Z] = A.map(a => turn(rh, a)), l = lids(now, i); x.uHome.value.set(X[0], Y[0], Z[0], X[1], Y[1], Z[1], X[2], Y[2], Z[2]); x.uLids.value.set(l.up, l.low, now.pupil ?? 1.6, now.third?.[i] ?? 0); });
  }
  // Where a part of it is in the city at a clock: 'eye-left', 'eye-right', 'face' (between the eyes), 'nose', 'chest', 'tail'
  place(what = 'face', clock = this.clock ?? frame.uTime.value) {
    const [bone, p] = SPOTS[what], b = B[bone], h = PINNED.has(bone) ? B.head : b, Q = [0, 1, 2, 3].map(i => this.d.Q[h * 4 + i]), g = turn(Q, [0, 1, 2].map(k => p[k] - REST[h * 3 + k])).map((v, k) => v + this.d.P[h * 3 + k]), o = new Float32Array(BONES * 8), q = (this.bonesAt(clock, o), carry(o, b, g)), T = this.turn; return [0, 1, 2].map(k => this.at[k] + (T[k * 3] * q[0] + T[k * 3 + 1] * q[1] + T[k * 3 + 2] * q[2]) * 0.001); }
  far(p) { const q = this.spot; return hypot(p.x - q[0], p.y - q[1], p.z - q[2]); }
  // Its room, as long as that is there
  home() { if (!this.light) return null; if (!this.r || this.r.slot < 0 || this.r.leaving) this.r = this.room(this.at); return this.r && this.r.slot >= 0 ? this.r : null; }
  // Is any of it in the picture of this camera? What is not is not handed to the card
  within(cam) { const q = this.spot; aim(cam); return !outside(q[0], q[1], q[2], ROUND * this.size); }
  // The same for its shadow, which lies somewhere on the way from it away from the sun
  shades() { const { camera, sky } = this.engine, L = sky?.light; if (!L) return true; aim(camera); const q = this.spot, l = hypot(L.x, L.y, L.z), far = min(30, DROP / max(0.05, L.y / l)); for (let s = 0; ; s += ROUND * 1.7) { const t = min(s, far) / l; if (!outside(q[0] - L.x * t, q[1] - L.y * t, q[2] - L.z * t, ROUND)) return true; if (s >= far) return false; } }
  main(cam) {
    if (!this.on) return; const e = this.engine, r = this.home(), far = this.far(cam.position), yes = !this.idle && (!this.light || !!r) && far < this.reach && this.within(cam), px = 2 * tan(cam.fov * PI / 360) / e.h; for (const o of this.list) o.visible = yes && !o.cast; if (!yes) return;
    // Farther away a dot covers many hairs: then fewer of them are drawn, each as much wider
    const u = this.u, d = this.d, thick = d.thick ?? 1, all = d.hair.n / thick, n = ceil(min(d.hair.n, all * min(1, max(0.012, 0.26e-3 / (px * max(0.05, far - 0.15))))) / BUNDLE); u.uPix.value = px; u.uShow.value = this.show; if (this.coat) { u.uMore.value = min(6.5, max(1, all / (n * BUNDLE))); this.coat.geometry.instanceCount = n; }
    if (r) { u.uSlot.value = r.slot; const E = this.pass.uniforms.uEnd.value, T = this.turn; [[0, 90, 190], [0, 70, -140]].forEach((p, i) => E[i].set(...[0, 1, 2].map(k => this.at[k] + (T[k * 3] * p[0] + T[k * 3 + 1] * p[1] + T[k * 3 + 2] * p[2]) * 0.001))); this.pass.render(e.r, this.tiny); e.r.setRenderTarget(null); }
  }
  shadow(cam, eye) { if (!this.on) return; const wide = cam.isOrthographicCamera ? cam.right - cam.left : 99, far = this.far(eye ?? cam.position), yes = this.shaded && abs(this.show) > 0.5 && far < this.reach && (!this.light || !!this.home()) && (wide < 4 || wide < 30 && far < 14 || wide < 90 && far < 46) && this.within(cam); for (const o of this.list) if (o.cast) o.visible = yes && (o.body || wide < 30); }
  movers() {} // street lamps draw no shadow of it, so they need no new pictures for it
  remove() {
    this.on = false; this.gone = true; this.wait.length = 0; const s = this.engine.sets ?? [], i = s.indexOf(this); if (i >= 0) s.splice(i, 1); for (const o of this.list.splice(0)) { o.parent?.remove(o); o.geometry.dispose(); }
    for (const { main, shadow } of this.own.splice(0)) for (const m of [main, shadow]) { m?.uniforms.tHair?.value.dispose(); m?.dispose(); } this.u?.tBones.value.dispose(); this.tiny?.dispose(); if (this.pass) { this.pass.material.dispose(); Pass.all.delete(this.pass); } this.pass = this.tiny = this.d = null;
  }
}
