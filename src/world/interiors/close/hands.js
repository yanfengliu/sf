// The hands of a clock on a wall. They show what time it is in the city, and the thin one steps on with every second of its clock, so nobody finds a clock that has stopped. The clock itself is furniture (kitchenClock in ../hutch.js with hands: false); L.close says where the middle of its dial is, which way it faces and how wide the dial is (r, metres).
import * as THREE from 'three';
import { compiled } from '../../../engine/common.js';
import { frame, gMaterial } from '../../../engine/materials.js';
import { GIVE, NEAR } from './near.js';
import { pictured } from './pictured.js';

const val = v => ({ value: v }), M4 = () => new THREE.Matrix4(), V3 = () => new THREE.Vector3(), TAU = Math.PI * 2, FAR = 30, TICK = 0.13;
// Angles of the three hands, clockwise from twelve. hour: of the city, 0 to 24; clock: its seconds
export function handsAt(hour, clock) { const s = Math.floor(clock), f = Math.min(1, (clock - s) / TICK), sec = ((s - 1 + f * f * (3 - 2 * f)) % 60 + 60) % 60, m = Math.floor(hour * 60 + 1e-3) % 60 + sec / 60; return [((Math.floor(hour + 1e-5) % 12) + m / 60) / 12 * TAU, m / 60 * TAU, sec / 60 * TAU]; }
const VERT = /* glsl */`
in vec3 position, aN; in float aK; uniform mat4 uClip, uNow, uWas; uniform mat3 uTurn; uniform vec3 uAt, uHand, uHandWas; flat out int vKind; out vec3 vP, vM;
vec3 spun(vec3 v, float a) { float c = cos(a), s = sin(a); return vec3(c * v.x + s * v.y, c * v.y - s * v.x, v.z); }
void main() { int i = int(aK + 0.5); vec3 p = spun(position, uHand[i]); vKind = i; gl_Position = uClip * vec4(p, 1.0); vP = p; vM = spun(aN, uHand[i]); vWorld = uTurn * p + uAt; vN = uTurn * vM; vCur = uNow * vec4(p, 1.0); vPrv = uWas * vec4(spun(position, uHandWas[i]), 1.0); }`;
const FRAG = NEAR + /* glsl */`
flat in int vKind; in vec3 vP, vM; ${GIVE}
void main() { float nz = ign(gl_FragCoord.xy, uFrameNo); vec3 N = normalize(vM), V = normalize(uEye - vP), E = lightAt(vP, N), D = (vKind == 2 ? vec3(0.43, 0.035, 0.022) : vec3(0.014, 0.013, 0.012)) * E; float F = 0.04 + 0.5 * pow(1.0 - sat(dot(N, V)), 5.0); give(D + F * 0.5 * E, D, E, N, nz); }`;
// Three flat bars with a point, each a little nearer to the glass than the last, and the pin that holds them
function shape(r) {
  const P = [], N = [], K = [], I = [], v = (p, n, k) => { P.push(...p); N.push(...n); K.push(k); return P.length / 3 - 1; }, bar = (k, l, t, back, z, h) => { const O = [[-t * 0.8, -back], [-t, 0], [-t * 0.9, l * 0.80], [-t * 0.2, l], [t * 0.2, l], [t * 0.9, l * 0.80], [t, 0], [t * 0.8, -back]], top = O.map(([x, y]) => v([x, y, z + h], [0, 0, 1], k)); for (let i = 1; i + 1 < O.length; i++) I.push(top[0], top[i + 1], top[i]); O.forEach(([x, y], i) => { const [a, b] = O[(i + 1) % O.length], n = [y - b, a - x, 0], q = [v([x, y, z], n, k), v([a, b, z], n, k), v([a, b, z + h], n, k), v([x, y, z + h], n, k)]; I.push(q[0], q[2], q[1], q[0], q[3], q[2]); }); };
  bar(0, r * 0.56, r * 0.036, r * 0.12, 0.0026, 0.0008); bar(1, r * 0.86, r * 0.025, r * 0.14, 0.0042, 0.0008); bar(2, r * 0.90, r * 0.0075, r * 0.24, 0.0058, 0.0006); const n = 20, c = v([0, 0, 0.0078], [0, 0, 1], 2), e = Array.from({ length: n }, (_, i) => v([Math.cos(i / n * TAU) * r * 0.045, Math.sin(i / n * TAU) * r * 0.045, 0.0068], [Math.cos(i / n * TAU), Math.sin(i / n * TAU), 1.5], 2)); e.forEach((a, i) => I.push(c, a, e[(i + 1) % n]));
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(new Float32Array(P), 3)); g.setAttribute('aN', new THREE.BufferAttribute(new Float32Array(N), 3)); g.setAttribute('aK', new THREE.BufferAttribute(new Float32Array(K), 1)); g.setIndex(I); g.boundingSphere = new THREE.Sphere(new THREE.Vector3(), r); return g;
}
export class Hands {
  constructor(engine, light) { Object.assign(this, { engine, light, on: false, room: null, O: M4(), back: M4() }); }
  async open() {
    const e = this.engine, u = this.u = { ...this.light.u, ...e.shadows.uniforms, ...e.nearby, uLightDir: frame.uLightDir, uSunCol: e.plain.uSunCol, uSlot: val(0), uTurn: val(new THREE.Matrix3()), uAt: val(V3()), uEye: val(V3()), uSunL: val(V3()), uPot: val(new THREE.Vector4()), uPool: val(new THREE.Vector4()), uTop: val(new THREE.Vector4()), uHit: val(new THREE.Vector2()), uClip: val(M4()), uNow: val(M4()), uWas: val(M4()), uHand: val(V3()), uHandWas: val(V3()) };
    const mat = gMaterial({ name: 'clock hands', vert: VERT, frag: FRAG, uniforms: u, side: THREE.DoubleSide }); await compiled(e.r, mat.main); const o = this.mesh = new THREE.Mesh(new THREE.BufferGeometry(), mat.main); Object.assign(o, { name: 'clock hands', matrixAutoUpdate: false, matrix: this.O, matrixWorld: this.O, visible: false, moves: true, frustumCulled: false }); o.onBeforeRender = (_, __, cam) => { u.uClip.value.multiplyMatrices(cam.projectionMatrix, cam.matrixWorldInverse).multiply(this.O); mat.main.uniformsNeedUpdate = true; }; e.opaque.add(o); this.on = true; if (!e.sets.includes(this)) e.sets.push(this); return this;
  }
  place(r, q) { this.room = r; const l = Math.hypot(...q.n), x = q.n[0] / l, z = q.n[1] / l, u = this.u; this.O.makeBasis(new THREE.Vector3(z, 0, -x), new THREE.Vector3(0, 1, 0), new THREE.Vector3(x, 0, z)).setPosition(...q.at); this.back.copy(this.O).invert(); u.uTurn.value.setFromMatrix4(this.O); u.uAt.value.set(...q.at); if (this.r !== q.r) { this.mesh.geometry.dispose(); this.mesh.geometry = shape(this.r = q.r); } this.box = [-q.r, -q.r, 0, q.r, q.r, 0.01]; }
  flush() {
    if (!this.on || !this.room) return; const u = this.u, now = frame.uTime.value, hour = globalThis.sf?.time ?? 10.4; u.uHandWas.value.set(...handsAt(hour, frame.uPrevTime.value)); u.uHand.value.set(...handsAt(hour, now)); for (const k of ['x', 'y', 'z']) { const d = u.uHand.value[k] - u.uHandWas.value[k]; if (Math.abs(d) > 1) u.uHandWas.value[k] = u.uHand.value[k]; }
    u.uSlot.value = Math.max(0, this.room.slot); u.uNow.value.copy(frame.uCurVP.value).multiply(this.O); u.uWas.value.copy(frame.uPrevVP.value).multiply(this.O); u.uEye.value.copy(this.engine.camera.position).applyMatrix4(this.back); u.uSunL.value.copy(this.engine.sky.light).normalize().transformDirection(this.back);
  }
  main(cam) { if (!this.on) return; const u = this.u, zoom = Math.tan(cam.fov * Math.PI / 360) / Math.tan(25 * Math.PI / 180); this.mesh.visible = !!this.room && this.room.slot >= 0 && this.room.parts.every(p => p.lod >= 0) && cam.position.distanceTo(u.uAt.value) * zoom < FAR && pictured(cam, this.O, this.box); }
  shadow() {} // it throws none
  gone() { this.room = null; if (this.mesh) this.mesh.visible = false; }
}
