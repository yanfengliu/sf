// Draws bees. Those near the lens with shell, fur and wings (./look.js), every one posed by its bones (./rig.js) for the second it is asked for (./act.js).
//   const B = await openBees(engine, blooms)
//   const b = B.add({ kind, seed, load, path, sit })     one more bee, see ./act.js; or an act that is ready
//   b.set(clock)                                         the second of the city's clock at which it is drawn from now on; without it the clock of the picture
//   b.known, b.last = { t, q }                           for whoever has asked b.act for its posture q at second t already, of this picture and of the last
//   b.at(clock)                                          where it is then: { at, ahead, up }
//   b.remove()
// Its corners are metres from a point inside the bee, worked out in full precision, so nothing steps however near the lens comes.
import * as THREE from 'three';
import { gMaterial, frame } from '../../../../../engine/materials.js';
import { COMMON, SHLIGHT, compiled } from '../../../../../engine/common.js';
import { VIEW } from '../../../../../engine/renderer.js';
import { SKY_SAMPLE } from '../../../../../engine/sky.js';
import { SHADOW } from '../../../../../engine/shadows.js';
import { FINE } from '../../../../../engine/macro.js';
import { trickle } from '../../../../../engine/trickle.js';
import { Act } from './act.js';
import { KINDS, LOAD_AT, WPIC } from './shape.js';
import { BEAT, wing } from './rig.js';
import { drop, stand } from '../part.js';
import { BODY_FRAG, BODY_VERT, HAIR_FRAG, HAIR_SHADE, HAIR_VERT, VEIN_FRAG, VEIN_VERT, WING_FRAG, WING_VERT, WING_SHADE } from './look.js';

const { abs, max, min, sin, tanh, ceil, PI } = Math, TAU = 2 * PI, MM = 0.001;
export const LEVELS = [1, 0.35, 0.12], TILL = [0.35, 1.5, 6]; // how fine, and up to how many metres from a normal lens
const MOST = 6, COPIES = 48, WIDE = COPIES * 16, ROWS = 3; // bees drawn like this at once; places of a wing in one picture; numbers of a bee: its bones now, its bones one picture ago, its wings

export class Bees {
  constructor(engine, blooms) { this.engine = engine; this.blooms = blooms; this.all = new Set(); this.shown = []; this.on = false; this.moves = true; }
  add(o) { const act = o instanceof Act ? o : new Act(this.blooms, o), it = { act, clock: null, big: o.kind === 'bumble', set: t => { it.clock = t; }, at: t => { const q = act.at(t); return q && { at: q.C, ahead: [-q.A[6], -q.A[7], -q.A[8]], up: [q.A[3], q.A[4], q.A[5]] }; }, remove: () => { act.leave(); this.all.delete(it); } }; this.all.add(it); return it; }

  async open(got) {
    const e = this.engine, T = trickle(e), wait = [], ball = new THREE.Sphere(new THREE.Vector3(), 1), mesh = (parts, I) => { const g = new THREE.BufferGeometry(); for (const [name, array, size, normalized] of parts) { const [b, p] = T.buffer(array, { size, normalized }); g.setAttribute(name, b); wait.push(p); } const [ix, p] = T.buffer(I, { index: true }); wait.push(p); g.setIndex(ix); g.setDrawRange(0, I.length); g.boundingSphere = ball; g.triangles = I.length / 3; return g; };
    this.geo = {}; for (const kind in got.kinds) this.geo[kind] = got.kinds[kind].map(({ body: b, hair: h }) => ({ body: mesh([['aP', b.P, 4, true], ['aN', b.N, 4, true], ['aU', b.U, 4, true], ['aS', b.S, 4, false]], b.I), hair: mesh([['aR', h.R, 4, true], ['aD', h.D, 4, true], ['aS', h.S, 4, false], ['aC', h.C, 4, true]], h.I) }));
    this.wing = {}; for (const kind in got.wings) { const w = got.wings[kind], g = new THREE.InstancedBufferGeometry(); for (const [name, array, size] of [['aV', w.V, 4]]) { const [b, p] = T.buffer(array, { size }); g.setAttribute(name, b); wait.push(p); } const [ix, p] = T.buffer(w.I, { index: true }); wait.push(p); g.setIndex(ix); g.setDrawRange(0, w.I.length); g.boundingSphere = ball; this.wing[kind] = g; }
    const pic = new THREE.DataTexture(got.pic, WPIC.w, WPIC.h * 2, THREE.RGFormat, THREE.UnsignedByteType); pic.minFilter = pic.magFilter = THREE.LinearFilter; pic.unpackAlignment = 1; pic.needsUpdate = true;
    this.data = new Float32Array(WIDE * ROWS * MOST * 4); const t = this.table = new THREE.DataTexture(this.data, WIDE, ROWS * MOST, THREE.RGBAFormat, THREE.FloatType); t.needsUpdate = true;
    const u = this.u = { tBone: { value: t }, tWing: { value: pic }, uRow: { value: 0 }, uClip: { value: new THREE.Matrix4() }, uNow: { value: new THREE.Matrix4() }, uWas: { value: new THREE.Matrix4() }, uAt: { value: new THREE.Vector3() }, uEye: { value: new THREE.Vector3() }, uPix: { value: 0 }, uFade: { value: 1 }, uBig: { value: 0 }, uLoad: { value: new THREE.Vector4() }, uWings: { value: new THREE.Vector2(1, 0) }, uTone: { value: new THREE.Vector4(1, 1, 1, 1) }, uThin: { value: 1 } };
    const D = THREE.DoubleSide, m = this.mat = { body: gMaterial({ name: 'bee', vert: BODY_VERT, frag: BODY_FRAG, uniforms: u }), hair: gMaterial({ name: 'bee-fur', vert: HAIR_VERT, frag: HAIR_FRAG, shadowFrag: HAIR_SHADE, uniforms: u, side: D }), vein: gMaterial({ name: 'bee-vein', vert: VEIN_VERT, frag: VEIN_FRAG, shadowFrag: WING_SHADE, uniforms: u, side: D }) };
    m.wing = new THREE.RawShaderMaterial({ glslVersion: THREE.GLSL3, name: 'bee-wing', side: D, transparent: true, depthWrite: false, depthTest: false, blending: THREE.CustomBlending, blendSrc: THREE.OneFactor, blendDst: THREE.SrcAlphaFactor, blendEquation: THREE.AddEquation, uniforms: { ...e.view, ...e.skyU, ...e.ambient, ...e.shadows.uniforms, ...e.nearby, ...u, tEnv: { value: e.sky.env.texture }, tNoise: m.body.main.uniforms.tNoise }, defines: { NOISE: 1 }, vertexShader: COMMON + WING_VERT, fragmentShader: COMMON + VIEW + SKY_SAMPLE + SHLIGHT + (e.nearby ? FINE : SHADOW) + WING_FRAG });
    wait.push(compiled(e.r, m.body.main, m.body.shadow, m.hair.main, m.hair.shadow, m.vein.main, m.vein.shadow, m.wing));
    const make = (mat, scene, part) => { const g = part === 'wing' ? this.wing.honey : this.geo.honey[0][part], o = new THREE.Mesh(g, mat); o.name = mat.name; o.matrixAutoUpdate = false; o.frustumCulled = false; o.visible = false; o.moves = true; o.part = part; o.onBeforeRender = (r, __, cam) => this.set(o, cam); scene.add(o); return o; };
    this.slots = Array.from({ length: MOST }, () => ({ see: [make(m.body.main, e.opaque, 'body'), make(m.hair.main, e.opaque, 'hair')], vein: make(m.vein.main, e.opaque, 'wing'), air: make(m.wing, e.forward, 'wing'), cast: [make(m.body.shadow, e.casters, 'body'), make(m.hair.shadow, e.casters, 'hair'), make(m.vein.shadow, e.casters, 'wing')] }));
    let there = false; const all = Promise.all(wait).then(() => { there = true; }); while (!there) { T.flush(); await Promise.race([all, new Promise(ok => setTimeout(ok, 8))]); } (e.sets ??= []).push(this); this.on = true; return this;
  }
  // The bones of a bee as rows of numbers: metres from the point O
  put(row, q, O) {
    const D = this.data, A = q.A; let o = row * WIDE * 4; const at = [q.C[0] - O[0], q.C[1] - O[1], q.C[2] - O[2]];
    for (const m of q.M) { for (let j = 0; j < 3; j++) { const x = m[j * 3], y = m[j * 3 + 1], z = m[j * 3 + 2]; for (let i = 0; i < 3; i++) D[o + j * 4 + i] = (A[i] * x + A[3 + i] * y + A[6 + i] * z) * MM; D[o + j * 4 + 3] = at[j] + (A[j] * m[9] + A[3 + j] * m[10] + A[6 + j] * m[11]) * MM; } o += 12; }
  }
  // Its wings in n places between two seconds: they are fast, the body is not
  wings(row, b, q, O, from, to, n) {
    const D = this.data, A = q.A, B = KINDS[b.act.kind], at = [q.C[0] - O[0], q.C[1] - O[1], q.C[2] - O[2]]; let o = row * WIDE * 4;
    for (let c = 0; c < n; c++) { const w = n > 1 ? b.act.wings(from + (to - from) * (c + 0.5) / n, q.wings.more) : q.wings, a = TAU * w.beat, S = tanh(2.6 * sin(a + 0.10)) / tanh(2.6) * w.k * w.open; for (let i = 0; i < 4; i++) { const m = wing(B, i, w.beat, w.k, w.open, w.more, w.low); for (let j = 0; j < 3; j++) { const x = m[j * 3], y = m[j * 3 + 1], z = m[j * 3 + 2]; for (let k = 0; k < 3; k++) D[o + j * 4 + k] = (A[k] * x + A[3 + k] * y + A[6 + k] * z) * MM; D[o + j * 4 + 3] = at[j] + (A[j] * m[9] + A[3 + j] * m[10] + A[6 + j] * m[11]) * MM; } D[o + 12] = (i & 1 ? -1 : 1) * -0.30 * S; D[o + 13] = 0.16 * sin(a * 1 + 0.5) * w.k; D[o + 14] = 1 / n; D[o + 15] = B.wing[i >> 1]; o += 16; } }
  }
  set(o, cam) {
    const { u } = this, s = o.now; if (!s) return; const O = s.O, el = _lift.makeTranslation(O[0], O[1], O[2]); u.uClip.value.multiplyMatrices(cam.projectionMatrix, cam.matrixWorldInverse).multiply(el); u.uRow.value = s.row; u.uBig.value = s.b.big ? 1 : 0; u.uFade.value = 1; const kind = s.b.act.kind, L = LOAD_AT(kind); u.uLoad.value.set(L[0], L[1], L[2], max(0.02, s.q.load) ** (1 / 3)); u.uWings.value.set(s.n, s.row * ROWS + 2); u.uTone.value.set(...(s.b.big ? [0.75, 0.62, 0.50] : [1, 1, 1]), KINDS[kind].wing[0] / 9.3); u.uAt.value.set(O[0], O[1], O[2]);
    const e = cam.matrixWorld.elements; u.uEye.value.set(e[12] - O[0], e[13] - O[1], e[14] - O[2]); u.uPix.value = cam.isPerspectiveCamera ? 2 * Math.tan(cam.fov * PI / 360) / this.engine.h : (cam.top - cam.bottom) / 2048; if (cam === this.engine.camera) { u.uNow.value.copy(frame.uCurVP.value).multiply(el); u.uWas.value.copy(frame.uPrevVP.value).multiply(el); }
    if (o.part === 'wing') o.geometry.instanceCount = o === s.slot.air ? s.n : 1; o.material.uniformsNeedUpdate = true;
  }
  // At the start of every picture: who is near enough, and in which posture now and one picture ago
  flush() {
    if (!this.on) return; const e = this.engine, cam = e.camera, c = cam.position, k = Math.tan(cam.fov * PI / 360) / Math.tan(25 * PI / 180), T = frame.uTime.value, gap = T - frame.uPrevTime.value, L = [], raw = e.shutter?.raw;
    for (const b of this.all) { const t = b.clock ?? T, q = b.known?.t === t ? b.known.q : b.act.at(t); if (!q) continue; const d = Math.hypot(q.C[0] - c.x, q.C[1] - c.y, q.C[2] - c.z) * k; if (d < TILL[2]) L.push({ b, t, q, d }); }
    L.sort((x, y) => x.d - y.d); this.shown = L.slice(0, MOST); this.slots.forEach((s, i) => {
      const x = this.shown[i]; for (const o of [...s.see, s.vein, s.air]) o.visible = !!x; if (!x) return; const b = x.b, old = gap > 0 && gap < 1 ? b.last && abs(b.last.t - x.t + gap) < 1e-7 ? b.last.q : b.act.at(x.t - gap) : null, was = old && Math.hypot(old.C[0] - x.q.C[0], old.C[1] - x.q.C[1], old.C[2] - x.q.C[2]) < 1 ? old : x.q, turn = abs(gap) * BEAT * 360 * x.q.wings.k; x.O = x.q.C; x.row = i; x.level = TILL.findIndex(r => x.d < r); x.n = raw || gap <= 0 || gap > 1 ? 1 : max(1, min(COPIES, ceil(turn / 10)));
      b.last = x; /* the next picture asks for this second again */ this.put(i * ROWS, x.q, x.O); this.put(i * ROWS + 1, was, x.O); this.wings(i * ROWS + 2, x.b, x.q, x.O, x.t - gap, x.t, x.n); const kind = x.b.act.kind, g = this.geo[kind][x.level]; s.see[0].geometry = g.body; s.see[1].geometry = g.hair; s.air.geometry = s.vein.geometry = this.wing[kind]; s.vein.visible = x.n === 1; x.slot = s; for (const o of [...s.see, s.vein, s.air]) o.now = x;
    }); if (this.shown.length) this.table.needsUpdate = true;
  }
  main() {}
  shadow(cam) { if (!this.on) return; void cam; const fine = this.engine.shadows.fine; this.slots.forEach((s, i) => { const x = this.shown[i]; s.cast.forEach((o, j) => { o.visible = !!x && (j === 0 || !!fine && (j === 1 || x.n === 1)); if (!o.visible) return; o.now = x; const kind = x.b.act.kind, g = this.geo[kind][fine ? x.level : 2]; o.geometry = j === 2 ? this.wing[kind] : j ? g.hair : g.body; }); }); }
  movers(f) { for (const { q } of this.shown) f(q.C[0], q.C[1], q.C[2], 0.02); }
  leave() { this.shown = []; drop(this.engine, this, { meshes: (this.slots ?? []).flatMap(s => [...s.see, s.vein, s.air, ...s.cast]), geos: [...Object.values(this.geo ?? {}).flat().flatMap(l => [l.body, l.hair]), ...Object.values(this.wing ?? {})], maps: [this.table, this.u?.tWing.value] }); }
}
const _lift = new THREE.Matrix4();
export const openBees = (engine, blooms) => stand(new Bees(engine, blooms), new Worker(new URL('../build.worker.js', import.meta.url), { type: 'module' }), 'bees', 'bees');
