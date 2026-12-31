// The tower of wooden toy bricks in the living room that falls over, lies there for a while and is built up again, once in 40 seconds of the city's clock. Where every brick is: topple.js, worked out beside the page; here it is looked up and drawn.
//   sf.inside.bricks(77, 1012.4)   somebody knocks against the tower at this second of the city's clock, and again every 40 s; it takes 0.2 s until it leans, at 0.25 to 0.4 s most of the bricks are in the air, after 1.5 s everything lies still
//   sf.inside.bricks(77, null)     that is over: the tower stands again. So it does as long as nobody asks, and before that second
//   sf.inside.bricks(77)           -> { at: [x, y, z] of the foot of the tower, n: [x, z] the side it shows to the camera (it falls to the right of it), from, high }; null: there are none
import * as THREE from 'three';
import { compiled } from '../../../engine/common.js';
import { frame, gMaterial } from '../../../engine/materials.js';
import { trickle } from '../../../engine/trickle.js';
import { GIVE, NEAR } from './near.js';
import { pictured } from './pictured.js';
import { SHAPE } from './shape.js';
import { BRICKS, COLOURS, Heap, LONG, PERIOD, REBUILD, ROOM, rodsOf } from './topple.js';

const N = BRICKS.length, GONE = 16, FADE = 0.4, val = v => ({ value: v }), M4 = () => new THREE.Matrix4(), list = (n, T) => Array.from({ length: n }, () => new T()), lin = h => new THREE.Vector3(...[1, 3, 5].map(i => (parseInt(h.slice(i, i + 2), 16) / 255) ** 2.2));

const VERT = /* glsl */`
in vec3 position; in vec4 aN, aK; uniform mat4 uClip, uNow, uWas; uniform mat3 uTurn; uniform vec3 uAt; uniform vec4 uB[${N}], uQ[${N}], uBw[${N}], uQw[${N}]; flat out ivec3 vKind; out vec3 vP, vM, vL;
vec3 spin(vec4 q, vec3 v) { return v + 2.0 * cross(q.xyz, cross(q.xyz, v) + q.w * v); }
void main() {
  int i = int(aK.x + 0.5); vec3 p = spin(uQ[i], position) + uB[i].xyz; gl_Position = uClip * vec4(p, 1.0); vKind = ivec3(i, int(aK.y + 0.5), int(aK.z + 0.5));
#ifndef SHADOW
  vec3 was = spin(uQw[i], position) + uBw[i].xyz; vP = p; vL = position; vM = spin(uQ[i], aN.xyz); vWorld = uTurn * p + uAt; vN = uTurn * vM; vCur = uNow * vec4(p, 1.0); vPrv = uWas * vec4(was, 1.0);
#endif
}`;
const SHADE = /* glsl */`uniform float uFade; void main() { if (hash12(gl_FragCoord.xy) < 1.0 - uFade) discard; }`;
const FRAG = NEAR + /* glsl */`
flat in ivec3 vKind; in vec3 vP, vM, vL; uniform float uFade; uniform int uOne; uniform vec4 uB[${N}]; uniform vec3 uHalf[${N}], uTone[${COLOURS.length}];
${GIVE}
void main() {
  float nz = ign(gl_FragCoord.xy, uFrameNo); if (nz > uFade) discard; int i = vKind.x; vec3 p = vP, G = normalize(vM), V = normalize(uEye - p), h = uHalf[i]; float px = max(length(dFdx(p)), length(dFdy(p))), id = float(i);
  #define SEEN(size) sat(1.6 - 2.0 * px / (size))
  // Beech: rings about an axis that lies outside the brick, short dark flecks along the grain; on the ends one looks at them from above.
  vec3 q = vKind.z == 0 ? vL.yzx : vKind.z == 1 ? vL.zxy : vL; vec2 c = vec2(0.055 + 0.05 * hash12(vec2(id, 1.3)), 0.04 * hash12(vec2(id, 7.7)) - 0.02); float r = length(q.xy + c) + 0.0016 * (vnoise(vec2(q.z * 14.0 + id * 3.1, dot(q.xy, vec2(31.0, 47.0)))) - 0.5), ring = r / 0.0031, late = smoothstep(0.35, 0.95, fract(ring)) * (1.0 - smoothstep(0.95, 1.0, fract(ring)));
  float fleck = smoothstep(0.66, 0.80, vnoise(vec2(dot(q.xy, vec2(620.0, 710.0)) + id * 9.0, q.z * 210.0))) * SEEN(0.0016), cloud = vnoise(vec2(q.z * 26.0 + id, dot(q.xy, vec2(60.0, 83.0)))) - 0.5; vec3 wood = mix(vec3(0.60, 0.405, 0.225), vec3(0.47, 0.285, 0.14), mix(0.35, late, SEEN(0.0031))) * (1.0 + 0.22 * cloud) * (1.0 - 0.35 * fleck);
  // The stain lets the grain show through; small hands have rubbed it off the edges and knocked dents into them.
  vec3 e = h - abs(vL); float d = max(min(e.x, e.y), min(max(e.x, e.y), e.z)), rub = vnoise(vec2(dot(vL, vec3(190.0, 170.0, 230.0)) + id * 5.0, dot(vL, vec3(-160.0, 210.0, 140.0)))), bare = vKind.y == 4 ? 1.0 : (1.0 - smoothstep(0.0004, 0.0008 + 0.0034 * rub * rub, d)) * 0.85; vec3 tone = uTone[vKind.y], alb = mix(tone * (0.80 + 0.55 * dot(wood, vec3(0.8, 0.7, 0.4))), wood, bare); alb *= 1.0 - 0.16 * smoothstep(0.45, 0.8, vnoise(vL.xy * 41.0 + vL.z * 37.0 + id * 2.0));
  vec3 N = G; float dent = smoothstep(0.62, 0.75, rub) * (1.0 - smoothstep(0.0015, 0.0045, d)) * SEEN(0.003); N = normalize(N + dent * 0.35 * (vec3(vnoise(vL.xy * 700.0), vnoise(vL.yz * 700.0 + 9.0), vnoise(vL.zx * 700.0 + 5.0)) - 0.5)); if (dot(N, V) < 0.02) N = normalize(N + V * (0.03 - dot(N, V)));
  // The other bricks stand in the light as balls of the same size, and the floor under the brick lies in its shade.
  float ao = 1.0; for (int j = 0; j < ${N} * uOne; j++) if (j != i) ao *= past(p, N, uB[j]); float low = 0.5 - 0.5 * N.y; ao *= 1.0 - 0.7 * low * exp(-max(p.y, 0.0) / 0.05); vec3 E = vec3(0.0); for (int j = 0; j < uOne; j++) E = lightAt(p, N); E *= ao;
  float nv = sat(dot(N, V)), F = 0.035 + 0.55 * pow(1.0 - nv, 5.0); vec3 R = reflect(-V, N), seen = vec3(0.0); if (dot(R, G) < 0.0) R = normalize(R - G * dot(R, G) * 1.05); for (int j = 0; j < uOne; j++) seen = seen1(uSlot, roomAt(p + G * 1e-3), planOf(R), mix(0.17, 0.32, bare), 1.0, vec4(1.0));
  vec3 D = alb * E * (1.0 - F); give(D + seen * F * ao * mix(1.0, 0.5, bare), D, E, N, nz);
}`;

export const LOOK = { vert: VERT, frag: FRAG, shadowFrag: SHADE };

export class Bricks {
  constructor(engine, light) { Object.assign(this, { engine, light, on: false, room: null, from: null, moves: true, list: [], now: new Float32Array(N * 7), was: new Float32Array(N * 7) }); }
  async open() {
    const e = this.engine, T = trickle(e), got = await new Promise((ok, no) => { const w = new Worker(new URL('./build.worker.js', import.meta.url), { type: 'module' }); w.onerror = q => no(new Error('bricks: ' + q.message)); w.onmessage = ({ data }) => { w.terminate(); console.log('[sf] toy bricks: worked out in', Math.round(data.ms), 'ms'); ok(data); }; w.postMessage('bricks'); }), m = got.out;
    this.heap = new Heap(got.fall); const v4 = () => val(list(N, THREE.Vector4)), sun = { ...e.shadows.uniforms, ...e.nearby, uLightDir: frame.uLightDir, uSunCol: e.plain.uSunCol };
    const u = this.u = { ...this.light.u, ...sun, uSlot: val(0), uTurn: val(new THREE.Matrix3()), uAt: val(new THREE.Vector3()), uEye: val(new THREE.Vector3()), uSunL: val(new THREE.Vector3()), uPot: val(new THREE.Vector4()), uPool: val(new THREE.Vector4()), uTop: val(new THREE.Vector4()), uHit: val(new THREE.Vector2()), uOne: val(1), uClip: val(M4()), uNow: val(M4()), uWas: val(M4()), uFade: val(1), uB: v4(), uQ: v4(), uBw: v4(), uQw: v4(), uHalf: val(BRICKS.map(b => new THREE.Vector3(b[0], b[1], b[2]))), uTone: val(COLOURS.map(lin)) };
    BRICKS.forEach((b, i) => { u.uB.value[i].w = u.uBw.value[i].w = Math.cbrt(b[0] * b[1] * b[2]) * 1.12; }); const mat = gMaterial({ name: 'bricks', ...LOOK, uniforms: u }), wait = [compiled(e.r, mat.main, mat.shadow)], ball = new THREE.Sphere(new THREE.Vector3(0.28, 0.32, 0.1), 1.05), O = this.O = M4(), g = new THREE.BufferGeometry();
    for (const k in SHAPE) if (k !== 'aUv') { const [b, p] = T.buffer(m[k], { size: SHAPE[k][1], normalized: SHAPE[k][2] }); g.setAttribute(k, b); wait.push(p); } const [I, p] = T.buffer(m.index, { index: true }); wait.push(p); g.setIndex(I); g.setDrawRange(0, m.m); g.boundingSphere = ball;
    for (const [scene, material, cast] of [[e.opaque, mat.main, false], [e.casters, mat.shadow, true]]) { const o = new THREE.Mesh(g, material); Object.assign(o, { name: material.name, matrixAutoUpdate: false, matrix: O, matrixWorld: O, visible: false, moves: true, cast }); o.onBeforeRender = (_, __, cam) => { u.uClip.value.multiplyMatrices(cam.projectionMatrix, cam.matrixWorldInverse).multiply(this.O); material.uniformsNeedUpdate = true; }; scene.add(o); this.list.push(o); }
    let there = false; const all = Promise.all(wait).then(() => { there = true; }); while (!there) { T.flush(); await Promise.race([all, new Promise(ok => setTimeout(ok, 8))]); } this.on = true; if (!e.sets.includes(this)) e.sets.push(this); return this;
  }
  place(r, q) { this.room = r; const l = Math.hypot(...q.n), x = q.n[0] / l, z = q.n[1] / l, O = this.O; O.makeBasis(new THREE.Vector3(z, 0, -x), new THREE.Vector3(0, 1, 0), new THREE.Vector3(x, 0, z)).setPosition(...q.at); this.back = O.clone().invert(); this.u.uTurn.value.setFromMatrix4(O); this.u.uAt.value.set(...q.at); this.fresh = true; this.told = false; }
  // Seconds since somebody knocked against it. Nobody has yet: as at the end of a round, when all of it is built up again.
  time(clock) { if (this.from === null || clock < this.from) return PERIOD - 1e-3; const t = clock - this.from; return t - PERIOD * Math.floor(t / PERIOD); }
  flush() {
    if (!this.on || !this.room) return; const u = this.u, now = frame.uTime.value, dt = Math.max(0, Math.min(now - frame.uPrevTime.value, 0.1)), t = this.time(now), stands = this.from === null || now < this.from; this.heap.at(t, this.now); this.still = stands || t - dt > LONG && t < REBUILD; if (this.still) this.was.set(this.now); else this.heap.at(this.time(now - dt), this.was);
    for (const [s, B, Q] of [[this.now, u.uB, u.uQ], [this.was, u.uBw, u.uQw]]) for (let i = 0; i < N; i++) { const o = i * 7, b = B.value[i]; b.x = s[o]; b.y = s[o + 1]; b.z = s[o + 2]; Q.value[i].set(s[o + 3], s[o + 4], s[o + 5], s[o + 6]); }
    if (!this.still || !this.told) { rodsOf(this.now, this.rods ??= new Float32Array(N * 8)); const l = this.told8 ??= new Float32Array(N * 8), v = this.v ??= new THREE.Vector3(); for (let i = 0; i < N * 8; i += 4) { v.fromArray(this.rods, i).applyMatrix4(this.O).toArray(l, i); l[i + 3] = this.rods[i + 3]; } this.light.bodies?.set(this.room.slot, this, l); } this.told = this.still && this.room.slot >= 0; u.uSlot.value = Math.max(0, this.room.slot); u.uNow.value.copy(frame.uCurVP.value).multiply(this.O); u.uWas.value.copy(frame.uPrevVP.value).multiply(this.O); u.uEye.value.copy(this.engine.camera.position).applyMatrix4(this.back); u.uSunL.value.copy(this.engine.sky.light).normalize().transformDirection(this.back);
  }
  far(p) { return this.room ? Math.hypot(p.x - this.u.uAt.value.x, p.y - this.u.uAt.value.y, p.z - this.u.uAt.value.z) : 1e9; }
  shown() { return this.on && this.room && this.room.slot >= 0 && this.room.parts.every(p => p.lod >= 0); }
  main(cam) { if (!this.on) return; const zoom = Math.tan(cam.fov * Math.PI / 360) / Math.tan(25 * Math.PI / 180), yes = this.shown() && this.far(cam.position) * zoom < GONE; if (yes) { this.fade = this.fresh ? (this.engine.first ? 1 : 0) : Math.min(1, (this.fade ?? 0) + Math.min(0.1, this.engine.dt || 0.016) / FADE); this.fresh = false; this.u.uFade.value = this.fade; } for (const o of this.list) o.visible = yes && !o.cast && pictured(cam, this.O, ROOM); }
  shadow(cam, eye) { if (!this.on) return; const wide = cam.isOrthographicCamera ? cam.right - cam.left : 99, yes = this.shown() && (wide < 4 || wide < 30 && this.far(eye ?? cam.position) < 10); for (const o of this.list) if (o.cast) o.visible = yes; }
  gone() { this.light.bodies?.set(this.room?.slot, this, null); this.room = null; for (const o of this.list) o.visible = false; }
}
