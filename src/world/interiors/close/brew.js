// Tea on a kitchen table: a kettle, the large pot it fills, the lid beside it, the stream between them and the steam over it. Numbers: tea.js; meshes: set.js; looks: near.js, skin.js, water.js, steam.js. Everything moves by the city's clock and the seconds a film names, and by nothing else.
import * as THREE from 'three';
import { Pass, compiled, rt } from '../../../engine/common.js';
import { frame, gMaterial } from '../../../engine/materials.js';
import { trickle } from '../../../engine/trickle.js';
import { POT, REST, TIMES, beads, levelAt, streamAt, streamPoint, turn, wavesAt } from './tea.js';
import { PROBE } from './near.js';
import * as SKIN from './skin.js';
import * as STEAM from './steam.js';
import * as WATER from './water.js';
import { SHAPE } from './shape.js';
import { BALL } from './set.js';
import { within } from '../light.js';
import { pictured } from './pictured.js';

const FINE = 1.7, GONE = 26, FADE = 0.4, IDLE = 240; // metres up to which the fine meshes stand and up to which anything is drawn; seconds of the dissolve; moments without steam in the picture after which its block of air is given back
const S = [POT.x, POT.rim, POT.z], v4 = n => Array.from({ length: n }, () => new THREE.Vector4(0, 0, 0, 0)), M4 = () => new THREE.Matrix4(), val = v => ({ value: v });
const ALL = [-0.40, -0.32, -0.40, 0.46, 0.56, 0.46]; // a box round everything that is drawn here

export class Brew {
  constructor(engine, light) { this.engine = engine; this.light = light; this.on = false; this.room = null; this.when = null; this.active = null; this.moves = true; this.idle = 0; this.clouds = {}; this.R = new THREE.Matrix3(); this.Rw = new THREE.Matrix3(); this.P = this.Pw = [0, 0, 0]; }
  // The stream is a tube of rings around its middle line; the shader puts them where they belong.
  static water() {
    const { RINGS: n, SIDES: m } = WATER, P = [], B = [], I = []; for (let i = 0; i <= n; i++) for (let j = 0; j < m; j++) { const a = j / m * 2 * Math.PI; P.push(Math.cos(a), Math.sin(a), i / n); B.push(1); } P.push(0, 0, 0, 0, 0, 1); B.push(0, 0); const o = (n + 1) * m;
    for (let i = 0; i < n; i++) for (let j = 0; j < m; j++) { const a = i * m + j, b = i * m + (j + 1) % m; I.push(a, b, a + m, b, b + m, a + m); } for (let j = 0; j < m; j++) I.push(o, (j + 1) % m, j, o + 1, n * m + j, n * m + (j + 1) % m);
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(new Float32Array(P), 3)); g.setAttribute('aB', new THREE.BufferAttribute(new Float32Array(B), 1)); g.setIndex(I); return g;
  }
  async open() {
    const e = this.engine, T = trickle(e), got = await new Promise((ok, no) => { const w = new Worker(new URL('./build.worker.js', import.meta.url), { type: 'module' }); w.onerror = q => no(new Error('tea set: ' + q.message)); w.onmessage = ({ data }) => { w.terminate(); console.log('[sf] tea set: built in', Math.round(data.ms), 'ms'); ok(data.out); }; w.postMessage('brew'); });
    this.tiny = rt(4, 1, { filter: THREE.NearestFilter, type: THREE.FloatType });
    const L = this.light.u, sun = { ...e.shadows.uniforms, ...e.nearby, uLightDir: frame.uLightDir, uSunCol: e.plain.uSunCol };
    this.u = { ...L, ...sun, uSlot: val(0), uTurn: val(new THREE.Matrix3()), uAt: val(new THREE.Vector3()), uEye: val(new THREE.Vector3()), uSunL: val(new THREE.Vector3()), uPot: val(new THREE.Vector4()), uPool: val(new THREE.Vector4()), uPoolWas: val(new THREE.Vector4()), uTop: val(new THREE.Vector4()), uHit: val(new THREE.Vector2()), uHitWas: val(new THREE.Vector2()), uOne: val(1), uBody: val(0), tProbe: val(this.tiny.texture), uClip: val(M4()), uNow: val(M4()), uWas: val(M4()), uIn: val(new THREE.Matrix3()), uInWas: val(new THREE.Matrix3()), uInAt: val(new THREE.Vector3()), uInAtWas: val(new THREE.Vector3()), uWaves: val(new THREE.Vector4()), uFade: val(1) };
    const own = () => ({ uTip: val(v4(3)), uDir: val([0, 1, 2].map(() => new THREE.Vector3())), uRun: val(new THREE.Vector4()), uKind: val(new THREE.Vector4()), uBeat: val(new THREE.Vector4()), uSwing: val(new THREE.Vector3()), uBead: val(v4(WATER.BEADS)), uBeadK: val(Array.from({ length: WATER.BEADS }, () => new THREE.Vector2())), uBeads: val(0), uMost: val(4), uFresh: val(0), uFrom: val(0), uDrift: val(new THREE.Vector3()), uStep: val(0), uTint: val(new THREE.Vector3(1.2, 0.4, 0.3)) }); // uTint: how much of red, green and blue a metre of hot water takes away
    this.flows = [own()]; const water = this.flows.map(f => gMaterial({ name: 'tea-stream', vert: WATER.VERT, frag: WATER.FRAG, shadowFrag: WATER.SHADE, uniforms: { ...this.u, ...f } })), skin = gMaterial({ name: 'tea-set', vert: SKIN.VERT, frag: SKIN.FRAG, shadowFrag: SKIN.SHADE, uniforms: this.u });
    this.pass = new Pass(PROBE, { ...this.u, uFrameNo: frame.uFrameNo }, { name: 'tea-light' });
    { // the block of air that holds the steam, and its picture in slices
      const s = this.air = { uCells: val(new THREE.Vector3()), uCellsS: val(new THREE.Vector3()), uSource: val(v4(2)), uHeat: val(new THREE.Vector2(1, 0.45)), uClock: val(0), tWay: val(null), tLit: val(null), uThick: val(190), uSteps: val(132) }, tNoise = skin.main.uniforms.tNoise; this.fillAir = new Pass(STEAM.FILL, { ...this.u, ...s, tNoise }, { name: 'steam-air', defines: { NOISE: 1 } }); this.litAir = new Pass(STEAM.LIT, { ...this.u, ...s, tNoise }, { name: 'steam-sun', defines: { NOISE: 1 } });
      this.fog = new THREE.RawShaderMaterial({ glslVersion: THREE.GLSL3, name: 'steam', side: THREE.BackSide, transparent: true, depthWrite: false, depthTest: false, blending: THREE.CustomBlending, blendSrc: THREE.OneFactor, blendDst: THREE.SrcAlphaFactor, blendEquation: THREE.AddEquation, uniforms: { ...e.view, ...this.u, ...s, tNoise, uGain: frame.uGain }, vertexShader: STEAM.VERT, fragmentShader: STEAM.FRAG, defines: { NOISE: 1 } }); }
    const wait = [compiled(e.r, this.fillAir, this.litAir, this.fog, skin.main, skin.shadow, ...water.flatMap(w => [w.main, w.shadow]), this.pass)], ball = new THREE.Sphere(new THREE.Vector3(0.05, 0.05, 0), 0.62), O = this.O = M4(); this.list = [];
    const put = (scene, g, mat, more) => { const o = new THREE.Mesh(g, mat); g.boundingSphere = ball; o.name = mat.name; o.matrixAutoUpdate = false; o.matrix = o.matrixWorld = O; o.visible = false; o.moves = true; Object.assign(o, more); o.onBeforeRender = (_, __, cam) => this.set(o, cam); scene.add(o); this.list.push(o); return o; };
    for (const name of ['set', 'kettle']) got[name].forEach((m, l) => {
      const g = new THREE.BufferGeometry(); for (const k in SHAPE) { const [b, p] = T.buffer(m[k], { size: SHAPE[k][1], normalized: SHAPE[k][2] }); g.setAttribute(k, b); wait.push(p); } const [I, p] = T.buffer(m.index, { index: true }); wait.push(p); g.setIndex(I); g.setDrawRange(0, m.m);
      put(e.opaque, g, skin.main, { level: l, held: name === 'kettle' }); put(e.casters, g, skin.shadow, { level: l, held: name === 'kettle', cast: true });
    });
    const wet = Brew.water(); water.forEach((w, i) => { put(e.opaque, wet, w.main, { flow: i }); put(e.casters, wet, w.shadow, { flow: i, cast: true }); });
    { const g = new THREE.BoxGeometry(2, 2, 2); put(e.forward, g, this.fog, { steam: true, order: [5, -6] }); }
    let there = false; const all = Promise.all(wait).then(() => { there = true; }); while (!there) { T.flush(); await Promise.race([all, new Promise(ok => setTimeout(ok, 8))]); } this.on = true; if (!e.sets.includes(this)) e.sets.push(this); return this;
  }
  // Where it stands. r: the room (its line in the tables of light is r.slot), q: what the plan says (cell.js, rooms())
  place(r, q) {
    this.room = r; this.q = q; const [fx, fz] = q.n, O = this.O; O.makeBasis(new THREE.Vector3(-fz, 0, fx), new THREE.Vector3(0, 1, 0), new THREE.Vector3(-fx, 0, -fz)); const at = new THREE.Vector3(...S).applyMatrix4(O).add(new THREE.Vector3(...q.at)); O.setPosition(at); this.back = O.clone().invert();
    const u = this.u; u.uTurn.value.setFromMatrix4(O); u.uAt.value.copy(at); u.uTop.value.set(q.top[0] - S[0], q.top[1] - S[0], q.top[2] - S[2], q.top[3] - S[2]); this.fresh = true; this.active = null;
  }
  // The clock by which somebody pours. Kettle and hand follow the same one, so the kettle is in the air from the very picture in which somebody stands there, also in the middle of a pour, and always where a film has said when the water runs (when).
  // When nobody is there any more it is put down first, and then it stays on the table. -> the record of where the kettle is, or null while it stands
  pose(clock) { const t = streamAt(clock, this.when).t; if (this.when || this.room.h.brewing !== false) this.active = true; else if (!this.active || t < TIMES.hold || t > TIMES.down) this.active = false; return this.active; }
  look(clock) {
    const on = this.pose(clock), s = streamAt(clock, this.when), now = on ? s.now : REST, h = now.handle, lv = levelAt(now.level), hit = streamPoint(s, s.fall), local = p => p.map((v, i) => v - S[i]); s.runs &&= on;
    return { s, now, at: local(h.at), turn: h.turn, level: lv, hit: [hit.at[0] - S[0], hit.at[2] - S[2]], strong: s.runs ? hit.flow : 0, pot: local(turn(h.turn, BALL.slice(0, 3)).map((v, i) => v + h.at[i])) };
  }
  // At the start of every moment: where everything is now and where it was one moment ago.
  flush() {
    if (!this.on || !this.room) return; const u = this.u, now = frame.uTime.value, dt = Math.min(now - frame.uPrevTime.value, 0.1), a = this.look(now), b = dt > 0 ? this.look(now - dt) : a, q = new THREE.Quaternion(), m = M4(); this.now = a;
    for (const [s, R] of [[a, this.R], [b, this.Rw]]) R.setFromMatrix4(m.makeRotationFromQuaternion(q.set(...s.turn))); this.P = a.at; this.Pw = b.at;
    for (const [s, P, H] of [[a, u.uPool, u.uHit], [b, u.uPoolWas, u.uHitWas]]) { P.value.set(s.level.y - S[1], s.level.wide + 0.0006, 0, s.strong); H.value.set(...s.hit); } u.uPot.value.set(...a.pot, BALL[3]); u.uBody.value = this.active ? 1 : 0; u.uWaves.value.set(...wavesAt(a.s)); u.uSlot.value = Math.max(0, this.room.slot);
    this.fill(this.flows[0], a.s, b.s, dt, 0.20);
    u.uNow.value.copy(frame.uCurVP.value).multiply(this.O); u.uWas.value.copy(frame.uPrevVP.value).multiply(this.O); u.uEye.value.copy(this.engine.camera.position).applyMatrix4(this.back); u.uSunL.value.copy(this.engine.sky.light).normalize().transformDirection(this.back);
  }
  // The numbers of the stream (tea.js) for its shader. oval: how strongly the mouth of the spout shows.
  fill(f, s, was, dt, oval) {
    for (let k = 0; k < 3; k++) { f.uTip.value[k].set(s.tip[0][k] - (k ? 0 : S[0]), s.tip[1][k] - (k ? 0 : S[1]), s.tip[2][k] - (k ? 0 : S[2]), s.flow[k]); f.uDir.value[k].set(s.dir[0][k], s.dir[1][k], s.dir[2][k]); } f.uRun.value.set(s.fall, s.long, s.end - S[1], s.v0); f.uKind.value.set(s.r0, s.beat, s.cut, oval); const n = Math.floor(s.count); f.uBeat.value.set(s.count - n, s.pa, s.pb, s.pc); f.uSwing.value.set(...s.swing);
    const list = beads(s).slice(0, WATER.BEADS); f.uBeads.value = list.length; f.uFresh.value = list.length ? list[0].k - n : 0; f.uFrom.value = ((n % 1024) + 1024) % 1024; list.forEach((b, i) => { f.uBead.value[i].set(b.at[0] - S[0], b.at[1] - S[1], b.at[2] - S[2], b.r); f.uBeadK.value[i].set(b.long, b.apart); }); f.runs = s.runs && this.active !== false; f.uStep.value = dt; const p = streamPoint(s, s.fall * 0.3).at, o = streamPoint(was, was.fall * 0.3).at; f.uDrift.value.set(p[0] - o[0], p[1] - o[1], p[2] - o[2]);
  }
  set(o, cam) {
    const u = this.u; u.uClip.value.multiplyMatrices(cam.projectionMatrix, cam.matrixWorldInverse).multiply(this.O); if (o.held) { u.uIn.value.copy(this.R); u.uInWas.value.copy(this.Rw); u.uInAt.value.set(...this.P); u.uInAtWas.value.set(...this.Pw); } else { u.uIn.value.identity(); u.uInWas.value.identity(); u.uInAt.value.set(0, 0, 0); u.uInAtWas.value.set(0, 0, 0); } o.material.uniformsNeedUpdate = true;
  }
  far(p) { return this.room ? Math.hypot(p.x - this.u.uAt.value.x, p.y - this.u.uAt.value.y, p.z - this.u.uAt.value.z) : 1e9; }
  shown() { return this.on && this.room && this.room.slot >= 0 && this.room.parts.every(p => p.lod >= 0); }
  main(cam) {
    if (!this.on) return; const zoom = Math.tan(cam.fov * Math.PI / 360) / Math.tan(25 * Math.PI / 180), d = this.far(cam.position) * zoom, yes = this.shown() && d < GONE, l = d < FINE ? 0 : 1; const air = yes && d < 9 && pictured(cam, this.O, STEAM.BOX); if (air) this.idle = 0; else if (++this.idle === IDLE) this.free(); if (!yes) { for (const o of this.list) o.visible = false; return; }
    const t = this.engine.dt || 0.016; this.fade = this.fresh ? (this.engine.first ? 1 : 0) : Math.min(1, (this.fade ?? 0) + Math.min(0.1, t) / FADE); this.fresh = false; this.u.uFade.value = this.fade;
    const out = !within(this.light, this.room.slot, cam.position); for (const o of this.list) if (o.order) o.renderOrder = o.order[out ? 1 : 0]; // from outside a net and a pane come after it
    for (const o of this.list) o.visible = (o.level === undefined || o.level === l) && (o.flow === undefined || this.flows[o.flow].runs) && !o.cast; this.level = l; if (pictured(cam, this.O, ALL)) this.pass.render(this.engine.r, this.tiny); if (air) this.steam(); for (const o of this.list) if (o.steam) o.visible = air; this.engine.r.setRenderTarget(null);
  }
  shadow(cam, eye) {
    if (!this.on) return; const wide = cam.isOrthographicCamera ? cam.right - cam.left : 99, d = this.far(eye ?? cam.position), yes = this.shown() && (wide < 4 || wide < 30 && d < 14), l = this.engine.shadows.fine || wide < 4 ? 0 : 1; for (const o of this.list) if (o.cast) o.visible = yes && (o.level === undefined || o.level === l) && (o.flow === undefined || this.flows[o.flow].runs);
  }
  // Fills the block of air for this moment: finely for a film, in fewer cells for whoever just walks by.
  steam() {
    const e = this.engine, fine = e.shutter || e.first || this.sharp, size = fine ? STEAM.FULL : STEAM.QUICK, a = this.now, s = this.air; this.free(fine ? 1 : 0); const [t, l] = this.clouds[fine ? 1 : 0] ??= size.map(n => rt(n[0] * STEAM.ACROSS, n[2] * Math.ceil(n[1] / STEAM.ACROSS), { type: THREE.HalfFloatType })); s.uCells.value.set(...size[0]); s.uCellsS.value.set(...size[1]); s.tWay.value = t.texture; s.tLit.value = l.texture; s.uSteps.value = fine ? 132 : 48; s.uClock.value = frame.uTime.value % 4096;
    s.uSource.value[0].set(0, -0.022, 0, 0.0445); s.uSource.value[1].set(a.now.tip[0] - S[0], a.now.tip[1] - S[1] + 0.004, a.now.tip[2] - S[2], 0.011); this.fillAir.render(e.r, t); this.litAir.render(e.r, l);
  }
  // Gives the blocks of air back to the graphics card (41 MB while a film draws, 3 otherwise), but for the one that is in use.
  free(but) { for (const k in this.clouds) if (+k !== but) { for (const t of this.clouds[k]) t.dispose(); delete this.clouds[k]; if (but === undefined) this.air.tWay.value = this.air.tLit.value = null; } }
  gone() { this.room = null; for (const o of this.list ?? []) o.visible = false; this.free(); }
}
