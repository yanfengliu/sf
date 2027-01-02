// One animal of the zoo as it is drawn: what grow.js has grown, in one or several grades of detail, its bones for every moment, skin, hairs and eyes. Shaders: look.js, motion: moves.js.
import * as THREE from 'three';
import { aim, dataTexture, outside } from '../../../engine/batch.js';
import { compiled } from '../../../engine/common.js';
import { frame, gMaterial } from '../../../engine/materials.js';
import { HAIR, ROWS } from './grow.js';
import * as LOOK from './look.js';
import { matrix } from './moves.js';
import { Rig } from './rig.js';

const val = v => ({ value: v }), M4 = () => new THREE.Matrix4(), M3 = () => new THREE.Matrix3(), V3 = (...a) => new THREE.Vector3(...a), { min, max, abs, ceil, tan, PI, hypot } = Math, BALL = () => new THREE.Sphere(V3(), 1e6);
const bundles = {}, bundle = rings => bundles[rings] ??= (() => { const I = []; for (let h = 0; h < LOOK.BUNDLE; h++) for (let r = 0; r + 1 < rings; r++) { const a = (h * rings + r) * 2; I.push(a, a + 1, a + 2, a + 1, a + 3, a + 2); } return new THREE.BufferAttribute(new Uint16Array(I), 1); })();
const ball = (() => { let g; return () => g ??= (() => { const q = new THREE.SphereGeometry(1, 48, 32).rotateX(PI / 2), b = new THREE.BufferGeometry(); b.setAttribute('position', q.attributes.position); b.setIndex(q.index); b.boundingSphere = BALL(); return b; })(); })();
// The card keeps what it was given; the page need not
const geometry = d => { const g = new THREE.BufferGeometry(), put = (k, a, n, norm) => { const b = new THREE.BufferAttribute(a, n, norm); if (!norm && k !== 'position') b.gpuType = THREE.IntType; b.onUpload(function () { this.array = null; }); g.setAttribute(k, b); }; put('position', d.p, 3, false); put('aN', d.aN, 4, true); put('aB', d.aB, 4, false); put('aW', d.aW, 4, true); put('aV', d.aV, 4, true); put('aC', d.aC, 4, true); put('aZ', d.aZ, 4, true); put('aS', d.aS, 2, false); g.setIndex(new THREE.BufferAttribute(d.i, 1)); g.boundingSphere = BALL(); return g; };

export class Beast {
  // d: what grow() gave; far: as far as which each of its grades is used (m), the finest first. move: (rig, d) -> clock -> state (moves.js). look: { patch: colour, coat: [darkest, lightest, how much darker the middle, how torn] }
  constructor(engine, d, far, move, { patch = [0.232, 0.083, 0.031], coat = [0.80, 1.12, 0.34, 0.0085], reach = 400 } = {}) { this.engine = engine; this.d = d; this.grades = d.levels.map((l, i) => [l, far[i] ?? 1e9]); this.rig = new Rig(this.d); this.move = move(this.rig, this.d); this.look = { patch, coat }; this.reach = reach; this.n = this.rig.n; this.now = new Float32Array(this.n * 8); this.was = new Float32Array(this.n * 8); this.bones = new Float32Array(this.n * 16); this.show = true; this.here = 0; /* how far it has come into view since it has grown: 0 .. 1 */ this.clock = null; this.seen = -1e9; this.moves = true; this.list = []; this.state = null; this.before = null; this.big = d.kind === 'giraffe' ? 3.2 : 1.9; this.tall = d.kind === 'giraffe' ? 2.1 : 0.8; }
  async open() {
    const e = this.engine, d = this.d, L = this.look, T = THREE, one = this.one = d.levels.one ??= { uses: 0, geo: new Map() } /* animals that were grown alike share what lies on the card */; one.uses++; const u = this.u = { uNow: val(M4()), uWas: val(M4()), uTurn: val(M3()), uTurnWas: val(M3()), uFrom: val(V3()), uFromWas: val(V3()), tBones: val(dataTexture(this.bones, this.n * 2, 2, T.RGBAFormat, T.FloatType, 'RGBA32F')), tSeeds: val(one.seeds ??= dataTexture(d.seeds, d.across, d.seeds.length / d.across / 4, T.RGBAFormat, T.FloatType, 'RGBA32F')), uPatch: val(V3(...L.patch)), uCoat: val(new T.Vector4(...L.coat)), uPix: val(0.001), uMore: val(1), uBreath: val(new T.Vector2()), uHere: val(this.here) };
    const skin = this.skin = gMaterial({ name: 'zoo-skin', vert: LOOK.SKIN_VERT, frag: LOOK.SKIN_FRAG, uniforms: u, defines: d.kind === 'zebra' ? { NOISE: 1, STRIPES: 1 } : { NOISE: 1 } }), all = [skin], put = (scene, geo, mat, more) => { const o = new T.Mesh(geo, mat); o.name = mat.name; o.matrixAutoUpdate = false; o.frustumCulled = false; o.visible = false; o.moves = true; Object.assign(o, more); this.list.push(o); this.wait.push([scene, o]); return o; }; this.wait = [];
    this.put = put; for (const [g] of this.grades) this.body(g);
    if (d.hair?.n) { const tail = d.names.indexOf('tail9'), h = { ...u, tHair: val(one.hair ??= dataTexture(d.hair.a, ROWS * HAIR, d.hair.rows, T.RGBAFormat, T.FloatType, 'RGBA32F')), uHairs: val(d.hair.n) }, hair = gMaterial({ name: 'zoo-hair', vert: LOOK.HAIR_VERT, frag: LOOK.HAIR_FRAG, uniforms: h, defines: { RINGS: 7, TAIL: `${max(0, tail)}u` }, side: T.DoubleSide }); all.push(hair); const geo = this.coat = new T.InstancedBufferGeometry(); geo.setIndex(bundle(7)); geo.instanceCount = ceil(d.hair.n / LOOK.BUNDLE); geo.boundingSphere = BALL(); put(e.opaque, geo, hair.main, { hair: true }); put(e.casters, geo, hair.shadow, { hair: true, cast: true }); }
    for (const q of d.eyes) { const x = { uBall: val(V3(...q.c)), uOut: val(V3(...q.out)), uUp: val(V3(...q.up)), uBig: val(q.r), uBone: val(q.bone), uIris: val(V3(...q.iris)), uLid: val(new T.Vector4(0.62, 0.52, 0, 0)) }, m = gMaterial({ name: 'zoo-eye', vert: LOOK.EYE_VERT, frag: LOOK.EYE_FRAG, uniforms: { ...u, ...x }, defines: { NOISE: 1 } }); all.push(m); put(e.opaque, ball(), m.main, { eye: true }); }
    this.own = all; await compiled(e.r, ...all.flatMap(m => m === skin || m.main.name === 'zoo-hair' ? [m.main, m.shadow] : [m.main])); if (this.gone) return this.remove(); for (const [s, o] of this.wait.splice(0)) s.add(o); (e.sets ??= []).push(this); this.on = true; return this;
  }
  // The skin of one grade of detail
  body(l) { const { one, skin, engine: e } = this; let geo = one.geo.get(l.grade); if (!geo) one.geo.set(l.grade, geo = geometry(l)); this.put(e.opaque, geo, skin.main, { level: l }); this.put(e.casters, geo, skin.shadow, { level: l, cast: true }); }
  // One more, finer than all before, when it has grown
  more(l, far) { if (this.gone) return; this.grades.unshift([l, far]); this.body(l); for (const [s, o] of this.wait.splice(0)) s.add(o); }
  at(t, out) { const s = this.move(t); this.rig.write(out); return { at: s.at.slice(), dir: s.dir, size: s.size, breath: s.breath ?? 0 }; }
  // At the start of every moment: where every bone is and where it was a moment ago
  flush() {
    if (!this.on) return; if (this.u.uHere.value < 1) { const now = performance.now(); this.here = this.engine.first || this.here >= 1 ? 1 : min(1, this.here + min(50, now - (this.came ?? now)) / 700); this.came = now; this.u.uHere.value = this.here; }
    const { u } = this, c = this.engine.camera.position, T = frame.uTime.value, dt = max(0, min(0.1, T - frame.uPrevTime.value)), t = this.clock ?? T; if (!this.show || this.state && abs(t - this.last) < 3 && this.idle(c) /* nobody can see it: now and then it says where it is */) { this.seen = -1e9; return; } this.last = t;
    if (dt > 0 && abs(this.seen - t + dt) < 1e-6) { this.was.set(this.now); this.before = this.state; } else this.before = this.at(t - dt, this.was); this.state = this.at(t, this.now); this.seen = t; this.bones.set(this.now); this.bones.set(this.was, this.n * 8); u.tBones.value.needsUpdate = true;
    for (const [s, turn, from] of [[this.state, u.uTurn.value, u.uFrom.value], [this.before, u.uTurnWas.value, u.uFromWas.value]]) { const m = matrix(s.dir, s.size), z = -this.d.pose.mid; turn.set(...m); /* its place on the ground is the middle of the trunk, it was grown with the fore feet at nought */ from.set(s.at[0] - c.x + m[2] * z, s.at[1] - c.y, s.at[2] - c.z + m[8] * z); } u.uBreath.value.set(this.state.breath, this.before.breath);
    for (const [to, from] of [['uNow', 'uCurVP'], ['uWas', 'uPrevVP']]) { const m = u[to].value.elements, v = frame[from].value.elements; for (let i = 0; i < 12; i++) m[i] = v[i]; for (let i = 0; i < 4; i++) m[12 + i] = v[i] * c.x + v[4 + i] * c.y + v[8 + i] * c.z + v[12 + i]; }
  }
  // Too far away, or behind the lens with its shadow: 24 degrees of sun make it ten metres long
  idle(c) { const s = this.state, d = this.far(c); if (d > this.reach + 60) return true; if (d < 30) return false; const q = this.spot(); aim(this.engine.camera); return outside(q[0], q[1], q[2], this.big * s.size + 16); }
  spot() { const s = this.state; return [s.at[0], s.at[1] + this.tall * s.size, s.at[2]]; }
  within(cam) { const q = this.spot(); aim(cam); return !outside(q[0], q[1], q[2], this.big * this.state.size); }
  far(p) { const q = this.spot(); return hypot(p.x - q[0], p.y - q[1], p.z - q[2]); }
  grade(far) { const f = far / (this.engine.finer ?? 1); let i = 0; while (i + 1 < this.grades.length && f > this.grades[i][1]) i++; return i; }
  main(cam) {
    if (!this.on) return; const far = this.show && this.state ? this.far(cam.position) : 1e9, yes = far < this.reach && this.within(cam), px = 2 * tan(cam.fov * PI / 360) / this.engine.h, g = this.grades[this.grade(far)][0]; for (const o of this.list) o.visible = yes && !o.cast && (o.level === undefined || o.level === g) && (!o.hair || far < 140) && (!o.eye || far < 90); if (!yes || !this.coat) return;
    const n = this.d.hair.n, k = ceil(min(n, n * min(1, max(0.07, 0.0009 * (this.engine.finer ?? 1) / (px * far)))) / LOOK.BUNDLE); this.u.uPix.value = px; this.u.uMore.value = min(14, max(1, n / (k * LOOK.BUNDLE))); this.coat.instanceCount = k; }
  shadow(cam, eye) { if (!this.on) return; const far = this.show && this.state && this.here > 0.4 ? this.far(eye ?? cam.position) : 1e9, wide = cam.isOrthographicCamera ? cam.right - cam.left : 99, yes = far < this.reach && this.within(cam), g = this.grades[max(this.grade(far), min(this.grades.length - 1, wide < 12 ? 0 : 1))][0]; for (const o of this.list) if (o.cast) o.visible = yes && (o.hair ? far < 40 && wide < 60 : o.level === g); }
  movers() {}
  remove() { this.on = false; this.gone = true; const s = this.engine.sets ?? [], i = s.indexOf(this); if (i >= 0) s.splice(i, 1); for (const o of this.list.splice(0)) o.parent?.remove(o); this.coat?.dispose(); for (const m of this.own?.splice(0) ?? []) { m.main.dispose(); m.shadow.dispose(); } this.u?.tBones.value.dispose(); const a = this.one; if (a && !--a.uses) { for (const g of a.geo.values()) g.dispose(); a.geo.clear(); a.seeds?.dispose(); a.hair?.dispose(); } this.one = null; }
}
