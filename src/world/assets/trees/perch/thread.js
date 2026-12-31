// A spider's thread with two drops of dew on it, spun from the upright twig behind the birds to the outer part of the branch by Coit Tower (../perch.js). Both ends go where the wood goes; between them it hangs through a little and bellies in the wind.
//   const t = await openThread(engine, perch, sf)      sf.time, the hour of the day, says whether there is dew
// A thread is ten thousand times longer than it is thick. It is drawn a pixel wide and as bright as the share of the pixel that it covers. Like every round fibre it sends the sun's light on in a narrow cone round itself, most of it forwards: from most places it cannot be seen, and against the light a stretch of it shines.
// The drops are water as on the flowers (../../garden/small/water.js), with nothing behind them but the town.
import * as THREE from 'three';
import { frame } from '../../../../engine/materials.js';
import { COMMON, SHLIGHT, compiled, tNoise } from '../../../../engine/common.js';
import { VIEW } from '../../../../engine/renderer.js';
import { SKY_SAMPLE } from '../../../../engine/sky.js';
import { FINE } from '../../../../engine/macro.js';
import { drop } from '../../garden/small/part.js';
import { lost } from '../../garden/small/dew.js';
import { SITS, pool, round, water } from '../../garden/small/water.js';

const { sin, tan, hypot, PI } = Math, SAG = 0.013, STEPS = 60, FAR = 5; // metres it hangs through; pieces it is drawn in; metres from a normal lens at which nothing of it is left
export const BEADS = [[0.36, 0.00118, 0.31], [0.63, 0.00086, 0.74]]; // the two drops: share of the way, radius in metres, chance number

// uEnds: both ends now, both ends a picture ago; uBelly: how far its middle is out of the straight line, now and before; all from the origin of the branch
const HUNG = /* glsl */`uniform vec3 uEnds[4], uBelly[2];
vec3 hung(float t, int i) { return mix(uEnds[i * 2], uEnds[i * 2 + 1], t) + uBelly[i] * 4.0 * t * (1.0 - t); }
`;
const ROOT = /* glsl */`in vec3 position; in vec3 aBead; ${SITS}${HUNG}
vec3 corner() { return position; } vec3 before() { return hung(aBead.x, 1); }
bool drop() { float a = sqrt(max(aBead.y * aBead.y - uWet.x * (0.55 + 0.9 * aBead.z), 0.0)); vec3 P = hung(aBead.x, 0); if (a < 1e-5 || a < uWet.y * uWet.z * distance(P, uEye)) return false; sits(P, normalize(cross(uEnds[1] - uEnds[0], vec3(0.0, 1.0, 0.0))), vec3(0.0, -1.0, 0.0), a, aBead.z, 0.62, 1.0); dSpot = vec4(0.0); dSkin = vec4(0.0, 0.0, 1.0, 1.0); return true; }
`;
const AIR = 'vec3 ground(vec2 q, float px) { return vec3(0.0); } bool covers(vec2 q) { return false; } vec3 behind(vec3 c) { return c; } vec3 beside() { return vec3(0.1); } float daylight(float ao, float corner) { return ao * corner; } vec3 passed(vec3 c) { return vec3(0.0); } float soft() { return 1.0; }\n';
const LINE_V = /* glsl */`precision highp float; in vec2 aLine; uniform mat4 uView; uniform vec3 uEye; uniform vec2 uSize; ${HUNG} out vec3 vAt, vWay; out float vPart; // uSize: pixels of the picture
void main() { vec3 p = hung(aLine.x, 0), q = hung(min(aLine.x + 0.01, 1.0), 0), o = hung(max(aLine.x - 0.01, 0.0), 0); vec4 a = uView * vec4(p, 1.0), b = uView * vec4(q, 1.0), c = uView * vec4(o, 1.0); vec2 d = b.xy / b.w * uSize - c.xy / c.w * uSize; d = normalize(vec2(-d.y, d.x) + 1e-6); vAt = p; vWay = q - o; vPart = aLine.y; gl_Position = a + vec4(d * aLine.y * 1.5 * 2.0 / uSize * a.w, 0.0, 0.0); }`;
const LINE_F = /* glsl */`in vec3 vAt, vWay; in float vPart; uniform vec3 uEye, uAt; uniform float uPixel; out vec4 o;
void main() {
  if (texelFetch(tDepth, ivec2(gl_FragCoord.xy), 0).r > gl_FragCoord.z * 1.0002) discard; vec3 see = vAt - uEye, T = normalize(vWay), V = normalize(see); float m = dot(vAt, T) * 1000.0; T = normalize(T + 0.05 * (vec3(vnoise(vec2(m * 0.31, 3.0)), vnoise(vec2(m * 0.31, 17.0)), vnoise(vec2(m * 0.31, 41.0))) - 0.5)); // it is never quite straight
  float thick = 1.1e-5 / (length(see) * uPixel) * max(1.0 - vPart * vPart, 0.0) * 0.5, a = dot(T, uSun) - dot(T, V), across = dot(normalize(uSun - T * dot(uSun, T)), normalize(V - T * dot(V, T))); // both ways along the thread: light leaves it at the angle at which it came
  float sun = sunShadow(uAt + vAt, normalize(uSun - T * dot(uSun, T)), uSun, ign(gl_FragCoord.xy, uFrame)), cone = exp(-a * a / 0.012) / 0.19, round = 0.06 + 0.33 * pow(sat(across * 0.5 + 0.5), 6.0); vec3 L = uSunCol * sun * (cone * round + 0.03) + skyIrr(vec3(0.0, 1.0, 0.0)) * 0.35; o = vec4(L * min(thick, 1.0), 1.0 - min(thick, 1.0) * 0.5); }`;

export class Thread {
  constructor(engine, perch, sf) { this.engine = engine; this.perch = perch; this.sf = sf; this.on = false; this.moves = true; this.all = []; }
  // Its two ends and how far its middle hangs out of the straight line between them, at a second, from the origin of the branch
  at(t) { const P = this.perch, S = P.state(t), w = frame.uWind.value, k = S.g * 0.0045 * (0.8 + 0.5 * sin(t * 3.3) + 0.3 * sin(t * 7.9 + 1.2)); return { a: P.carried(P.tied[0], t, S), b: P.carried(P.tied[1], t, S), belly: [w.x * k, -SAG + 0.0012 * S.g * sin(t * 5.7), w.y * k] }; }
  async open() {
    const e = this.engine, v = n => ({ value: Array.from({ length: n }, () => new THREE.Vector3()) }), u = this.u = { ...pool(e, null), uEnds: v(4), uBelly: v(2), uSize: { value: new THREE.Vector2() }, uPixel: { value: 0 } }, { body, look } = water(e, { name: 'thread-dew', root: ROOT, ground: AIR, uniforms: u, noise: tNoise });
    const line = new THREE.RawShaderMaterial({ glslVersion: THREE.GLSL3, name: 'thread', side: THREE.DoubleSide, transparent: true, depthWrite: false, depthTest: false, blending: THREE.CustomBlending, blendSrc: THREE.OneFactor, blendDst: THREE.SrcAlphaFactor, blendEquation: THREE.AddEquation, uniforms: { ...e.view, ...e.skyU, ...e.ambient, ...e.shadows.uniforms, ...e.nearby, ...u, tNoise }, defines: { NOISE: 1 }, vertexShader: COMMON + LINE_V, fragmentShader: COMMON + VIEW + SKY_SAMPLE + SHLIGHT + FINE + LINE_F });
    await compiled(e.r, body.main, body.shadow, look, line); const ball = new THREE.Sphere(new THREE.Vector3(), 1e6), box = new THREE.InstancedBufferGeometry(), C = [], I = []; for (const z of [0, 1]) for (const y of [-1, 1]) for (const x of [-1, 1]) C.push(x, y, z); for (const [a, b, c, d] of [[0, 1, 3, 2], [4, 6, 7, 5], [0, 4, 5, 1], [2, 3, 7, 6], [0, 2, 6, 4], [1, 5, 7, 3]]) I.push(a, c, b, a, d, c);
    box.setAttribute('position', new THREE.Float32BufferAttribute(C, 3)); box.setAttribute('aBead', new THREE.InstancedBufferAttribute(Float32Array.from(BEADS.flat()), 3)); box.setIndex(I); box.instanceCount = BEADS.length; const long = new THREE.BufferGeometry(), L = [], J = []; for (let i = 0; i <= STEPS; i++) { L.push(i / STEPS, -1, i / STEPS, 1); if (i) J.push(i * 2 - 2, i * 2 - 1, i * 2, i * 2, i * 2 - 1, i * 2 + 1); } long.setAttribute('aLine', new THREE.Float32BufferAttribute(L, 2)); long.setIndex(J);
    for (const [g, mat, scene, order] of [[box, body.main, e.opaque, 0], [box, body.shadow, e.casters, 0], [box, look, e.forward, -10], [long, line, e.forward, -11]]) { g.boundingSphere = ball; const o = new THREE.Mesh(g, mat); Object.assign(o, { name: mat.name, matrixAutoUpdate: false, frustumCulled: false, visible: false, moves: true, renderOrder: order, onBeforeRender: (_, __, cam) => this.set(o, cam) }); o.wet = g === box; o.casts = scene === e.casters; scene.add(o); this.all.push(o); }
    (e.sets ??= []).push(this); this.on = true; return this;
  }
  set(o, cam) {
    const { u, engine: e } = this, O = this.perch.O, m = cam.matrixWorld.elements, at = this.perch.origin; u.uView.value.multiplyMatrices(cam.projectionMatrix, cam.matrixWorldInverse).multiply(O); u.uViewNow.value.multiplyMatrices(frame.uCurVP.value, O); u.uViewWas.value.multiplyMatrices(frame.uPrevVP.value, O); u.uAt.value.set(...at);
    if (cam.isPerspectiveCamera) u.uEye.value.set(m[12] - at[0], m[13] - at[1], m[14] - at[2]); else u.uEye.value.set(m[8] * 40, m[9] * 40, m[10] * 40); // the sun looks from very far away
    u.uWet.value.set(this.gone, o.casts ? 0 : this.pix, 0.45, 0); u.uPix.value.set(this.pix, 0, 7, 0); /* past the crown they hang in, which in the map of the heights is a solid thing */ u.uPixel.value = this.pix; u.uSize.value.set(e.h * cam.aspect, e.h); if (o.wet && !o.casts) { u.tCorner.value = e.aoB.texture; round(u, [], at); } o.material.uniformsNeedUpdate = true;
  }
  flush() {
    for (const o of this.all) o.visible = false; if (!this.on || !this.perch.on) return; const c = this.engine.camera, [x, y, z] = this.perch.origin, k = tan(c.fov * PI / 360), d = hypot(c.position.x - x + 0.22, c.position.y - y - 0.18, c.position.z - z + 0.99) * k / 0.466; if (d > FAR) return;
    this.gone = lost(this.sf?.time ?? 12) * 1e-6; this.pix = 2 * k / this.engine.h; [frame.uTime.value, frame.uPrevTime.value].forEach((t, i) => { const q = this.at(t); this.u.uEnds.value[i * 2].set(...q.a); this.u.uEnds.value[i * 2 + 1].set(...q.b); this.u.uBelly.value[i].set(...q.belly); }); for (const o of this.all) o.visible = !o.casts && (!o.wet || this.gone < 2.1e-6);
  }
  main() {}
  shadow() { for (const o of this.all) if (o.casts) o.visible = this.on && !!this.engine.shadows.fine && this.all[0].visible; }
  leave() { drop(this.engine, this, { meshes: this.all }); this.all = []; }
}
export async function openThread(engine, perch, sf) { const t = new Thread(engine, perch, sf); try { return await t.open(); } catch (err) { t.leave(); throw err; } }
