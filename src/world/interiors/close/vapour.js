// A little steam over pots that simmer: thin veils that leave a lid, are drawn back to the hood over the range, come apart and are gone after half a metre. It goes by the city's clock and has no beginning. L.close says where: at and n as for a piece of furniture, from: up to three places [x, y, z, radius, how strongly] in metres of its frame.
import * as THREE from 'three';
import { COMMON, GAIN, compiled } from '../../../engine/common.js';
import { frame } from '../../../engine/materials.js';
import { VIEW } from '../../../engine/renderer.js';
import { NEAR } from './near.js';
import { pictured } from './pictured.js';

const val = v => ({ value: v }), M4 = () => new THREE.Matrix4(), V3 = () => new THREE.Vector3(), HIGH = 0.50, FAR = 12, STEPS = 30;
const VERT = /* glsl */`precision highp float; in vec3 position; uniform mat4 uClip; uniform vec3 uB0, uB1; out vec3 vP; void main() { vP = mix(uB0, uB1, position * 0.5 + 0.5); gl_Position = uClip * vec4(vP, 1.0); }`;
const FRAG = COMMON + GAIN + VIEW + NEAR + /* glsl */`
in vec3 vP; out vec4 o; uniform vec3 uB0, uB1; uniform vec4 uFrom[3]; uniform vec3 uBig; uniform float uClock;
float h3(vec3 p) { p = fract(p * vec3(0.1031, 0.1030, 0.0973)); p += dot(p, p.yxz + 33.33); return fract((p.x + p.y) * p.z); }
float n3(vec3 p) { vec3 i = floor(p), f = p - i; f = f * f * (3.0 - 2.0 * f); vec2 e = vec2(0.0, 1.0); return mix(mix(mix(h3(i), h3(i + e.yxx), f.x), mix(h3(i + e.xyx), h3(i + e.yyx), f.x), f.y), mix(mix(h3(i + e.xxy), h3(i + e.yxy), f.x), mix(h3(i + e.xyy), h3(i + e.yyy), f.x), f.y), f.z); }
// How thick the steam of one pot is at p. Everything in it rises at 0.3 m a second, so the veils keep their shape on the way
float plume(vec3 p, vec4 s, float k) {
  vec3 q = p - s.xyz; float h = q.y, t = uClock; if (h <= 0.0 || h >= ${HIGH.toFixed(2)}) return 0.0; float lean = h * sqrt(h); q.xz += lean * vec2(0.10, 0.50) - h * 0.55 * (vec2(n3(vec3(h * 6.0 - t * 1.8, k, t * 0.17)), n3(vec3(h * 6.0 - t * 1.8, k + 9.3, t * 0.17))) - 0.5);
  float R = s.w * (0.9 + 1.1 * smoothstep(0.0, 0.1, h)) + 0.22 * h, r = length(q.xz) / R; if (r >= 1.0) return 0.0; vec2 u = q.xz / (0.5 + 1.6 * h); float a = n3(vec3(u.x * 19.0, h * 8.0 - t * 2.4, u.y * 19.0 + k)), b = n3(vec3(u.y * 43.0 + k, h * 19.0 - t * 5.7, u.x * 43.0)), c = n3(vec3(u.x * 97.0, h * 41.0 - t * 12.3, u.y * 97.0 - k));
  float w = smoothstep(0.44, 0.80, a * 0.52 + b * 0.32 + c * 0.16); r = 1.0 - r * r; return w * r * r * smoothstep(0.0, 0.03, h) * exp(-h / 0.20) * (1.0 - smoothstep(0.30, ${HIGH.toFixed(2)}, h)); }
void main() {
  vec3 d = normalize(vP - uEye), i = 1.0 / d, a = (uB0 - uEye) * i, b = (uB1 - uEye) * i, lo = min(a, b), hi = max(a, b); vec2 s = vec2(max(max(lo.x, max(lo.y, lo.z)), 0.0), min(hi.x, min(hi.y, hi.z))), uv = gl_FragCoord.xy / uRes; float z = texelFetch(tDepth, ivec2(gl_FragCoord.xy), 0).r; if (z > 0.0) s.y = min(s.y, linZ(z) * length(rayAt(uv))); if (s.y <= s.x) discard;
  float ds = (s.y - s.x) / ${STEPS.toFixed(1)}, l = s.x + ds * ign(gl_FragCoord.xy, uFrame), m = 0.0; for (int n = 0; n < ${STEPS}; n++) { vec3 p = uEye + d * l; l += ds; for (int k = 0; k < 3; k++) if (uBig[k] > 0.0) m += uBig[k] * plume(p, uFrom[k], float(k) * 17.3 + 2.1); } if (m < 1e-4) discard;
  float T = exp(-m * ds * 15.0); vec3 at = (uB0 + uB1) * 0.5, E = lightAt(at, -d) * 0.35 + lightAt(at, d) * 0.65; o = vec4(1.15 * E * (1.0 - T) * uGain, T); }`;
export class Vapour {
  constructor(engine, light) { Object.assign(this, { engine, light, on: false, room: null, moves: true, O: M4(), back: M4() }); }
  async open() {
    const e = this.engine, u = this.u = { ...e.view, ...this.light.u, ...e.shadows.uniforms, ...e.nearby, uLightDir: frame.uLightDir, uSunCol: e.plain.uSunCol, uGain: frame.uGain, uSlot: val(0), uTurn: val(new THREE.Matrix3()), uAt: val(V3()), uEye: val(V3()), uSunL: val(V3()), uPot: val(new THREE.Vector4()), uPool: val(new THREE.Vector4()), uTop: val(new THREE.Vector4()), uHit: val(new THREE.Vector2()), uClip: val(M4()), uB0: val(V3()), uB1: val(V3()), uFrom: val([0, 1, 2].map(() => new THREE.Vector4())), uBig: val(V3()), uClock: val(0) };
    const mat = new THREE.RawShaderMaterial({ glslVersion: THREE.GLSL3, name: 'vapour', side: THREE.BackSide, transparent: true, depthWrite: false, depthTest: false, blending: THREE.CustomBlending, blendSrc: THREE.OneFactor, blendDst: THREE.SrcAlphaFactor, blendEquation: THREE.AddEquation, uniforms: u, vertexShader: VERT, fragmentShader: FRAG }); await compiled(e.r, mat); const o = this.mesh = new THREE.Mesh(new THREE.BoxGeometry(2, 2, 2), mat); Object.assign(o, { name: 'vapour', matrixAutoUpdate: false, matrix: this.O, matrixWorld: this.O, visible: false, moves: true, frustumCulled: false, order: [5, -6] }); o.onBeforeRender = (_, __, cam) => { u.uClip.value.multiplyMatrices(cam.projectionMatrix, cam.matrixWorldInverse).multiply(this.O); mat.uniformsNeedUpdate = true; }; e.forward.add(o); this.on = true; if (!e.sets.includes(this)) e.sets.push(this); return this;
  }
  place(r, q) { this.room = r; const l = Math.hypot(...q.n), x = q.n[0] / l, z = q.n[1] / l, u = this.u, lo = [9, 9, 9], hi = [-9, -9, -9]; this.O.makeBasis(new THREE.Vector3(z, 0, -x), new THREE.Vector3(0, 1, 0), new THREE.Vector3(x, 0, z)).setPosition(...q.at); this.back.copy(this.O).invert(); u.uTurn.value.setFromMatrix4(this.O); u.uAt.value.set(...q.at); q.from.forEach(([a, b, c, R, k], i) => { u.uFrom.value[i].set(a, b, c, R); u.uBig.value.setComponent(i, k); [[a - R - 0.20, b, c - R - 0.28], [a + R + 0.20, b + HIGH, c + R + 0.14]].forEach((p, j) => p.forEach((v, n) => { if (j) hi[n] = Math.max(hi[n], v); else lo[n] = Math.min(lo[n], v); })); }); u.uB0.value.set(...lo); u.uB1.value.set(...hi); this.box = [...lo, ...hi]; }
  flush() { if (!this.on || !this.room) return; const u = this.u; u.uClock.value = frame.uTime.value % 4096; u.uSlot.value = Math.max(0, this.room.slot); u.uEye.value.copy(this.engine.camera.position).applyMatrix4(this.back); u.uSunL.value.copy(this.engine.sky.light).normalize().transformDirection(this.back); }
  main(cam) { if (!this.on) return; const zoom = Math.tan(cam.fov * Math.PI / 360) / Math.tan(25 * Math.PI / 180); this.mesh.visible = !!this.room && this.room.slot >= 0 && this.room.parts.every(p => p.lod >= 0) && cam.position.distanceTo(this.u.uAt.value) * zoom < FAR && pictured(cam, this.O, this.box); }
  shadow() {} // it throws none
  gone() { this.room = null; if (this.mesh) this.mesh.visible = false; }
}
