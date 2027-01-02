// The lamps of all the cars that are too far away to be driven one by one: pairs of white and red points on every street of the city, which melt into strings with the distance.
// Near the camera real cars drive (src/world/life); where those end these begin. Each of them runs on its lane as the clock of the city says, so any moment looks the same however one comes to it. Nothing moves on the processor: the graphics card works out where every car is.
// The lanes and how many cars there are: streams.job.js.
import * as THREE from 'three';
import { COMMON, GAIN, compiled } from '../../../engine/common.js';
import { LOBES } from '../../../engine/beams.js';
import { VIEW } from '../../../engine/renderer.js';
import { AERIAL, FOGGED, LUX, SKY_SAMPLE } from '../../../engine/sky.js';
import { frame } from '../../../engine/materials.js';
import { dataTexture, spend } from '../../../engine/batch.js';
import { BEAT, CORNER, FINE, HIGH, LOW, ROW, WAVE } from './streams.job.js';

// Share of the busiest hour's cars that is on the road, by the hour of the day.
export const HOURS = [0.22, 0.14, 0.09, 0.07, 0.08, 0.16, 0.40, 0.70, 0.85, 0.80, 0.78, 0.82, 0.88, 0.90, 0.93, 0.97, 1, 1, 0.92, 0.75, 0.62, 0.55, 0.45, 0.33];
export const busy = hour => { const h = ((hour - 0.5) % 24 + 24) % 24, i = Math.floor(h), t = h - i, s = t * t * (3 - 2 * t); return HOURS[i] * (1 - s) + HOURS[(i + 1) % 24] * s; };
// The time of day as two numbers, 4096ths of a day and the rest: one alone would not be fine enough to say where a car is to the centimetre.
export const split = seconds => { const d = ((seconds / 86400) % 1 + 1) % 1, a = Math.floor(d * 4096); return [a, d - a / 4096]; };

const LOW_BEAM = 19000 /* candelas of a dipped headlamp */, g = v => Number.isInteger(v) ? v + '.0' : String(v);
const VERT = /* glsl */`precision highp float; precision highp int; precision highp sampler2D;
#undef FOGGY
uniform mat4 projectionMatrix, viewMatrix; uniform float uPxW, uDusk, uShare, uFrom; uniform highp usampler2D tWay; uniform sampler2D tLane; uniform uint uDayA; uniform float uDayB;
in vec4 aCar; flat out vec3 vC; flat out vec4 vP; ${COMMON} ${VIEW} ${SKY_SAMPLE} ${AERIAL} ${GAIN} ${LOBES}
vec3 point(int i) { uvec3 w = texelFetch(tWay, ivec2(i & ${ROW - 1}, i >> ${Math.log2(ROW)}), 0).xyz; return vec3(float(w.x) * ${g(FINE)} + ${g(CORNER[0])}, float(w.z) * ${g(HIGH)} + ${g(LOW)}, float(w.y) * ${g(FINE)} + ${g(CORNER[1])}); }
float turned(uint laps) { return fract(float((laps * uDayA) & 4095u) / 4096.0 + float(laps) * uDayB); } // which part of its lap: exact, however late it is
void main() {
  gl_Position = vec4(2, 2, 2, 1); gl_PointSize = 1.0; vec4 q = aCar / 65536.0; float on = smoothstep(0.0, 0.35, 1.8 - 3.6 * q.w - uDusk) * smoothstep(uShare, uShare - 0.02, q.z); if (on <= 0.0) return;
  int l = int(aCar.x) * 2; vec4 A = texelFetch(tLane, ivec2(l & 1023, l >> 10), 0), B = texelFetch(tLane, ivec2((l + 1) & 1023, l >> 10), 0); float L = A.z, wave = 6.2832 * (turned(${86400 / BEAT}u) - fract(q.y * L / ${WAVE}.0)), s = fract(q.y + turned(uint(A.w)) + B.x * sin(wave) / L) * L, brake = B.x > 0.0 ? smoothstep(-0.60, -0.92, cos(wave)) : 0.0; on *= smoothstep(0.0, 25.0, min(s, L - s)); if (on <= 0.0) return;
  float t = s / L * A.y; int i = min(int(t), int(A.y) - 1); vec3 a = point(int(A.x) + i), b = point(int(A.x) + i + 1), p = mix(a, b, t - float(i)), dir = normalize(b - a), right = normalize(vec3(-dir.z, 0.0, dir.x)); on *= smoothstep(uFrom - 60.0, uFrom + 60.0, distance(p.xz, uCam.xz)); if (on <= 0.0) return;
  bool front = dot(uCam - p, dir) > 0.0; p += right * ((gl_VertexID & 1) == 0 ? -0.66 : 0.66) + vec3(0.0, front ? 0.80 : 1.0, 0.0) + dir * (front ? 2.1 : -2.2); vec3 e = uCam - p; float d = length(e); e /= d; vec4 w = viewMatrix * vec4(p, 1.0); if (w.z > -1.0) return;
  float I = front ? headLobe(e, dir) * ${LOW_BEAM}.0 : tailLobe(e, -dir) * (7.0 + 70.0 * brake), px = -w.z * uPxW, r = max(0.08, 0.85 * px); vec3 tone = front ? (fract(q.w * 7.31) < 0.58 ? vec3(1.07, 0.99, 0.92) : vec3(1.62, 0.88, 0.36)) : vec3(4.35, 0.10, 0.015), ins, tr; aerial(uCam, -e, d, ins, tr);
  vC = tone * (I * on * ${LUX.toExponential(5)} / (3.14159 * r * r)) * tr * uGain; vec4 c = projectionMatrix * viewMatrix * vec4(p + e * min(3.0, d * 0.004), 1.0); gl_Position = projectionMatrix * w; vP = vec4((gl_Position.xy / gl_Position.w * 0.5 + 0.5) * uRes, c.z / c.w, r / px); gl_PointSize = 2.0 * (r / px + 1.0);
}`;
const FRAG = /* glsl */`
#ifdef FOGGY
${FOGGED}
#endif
flat in vec3 vC; flat in vec4 vP; out vec4 o;
void main() { float cov = clamp(vP.w - length(gl_FragCoord.xy - vP.xy) + 0.5, 0.0, 1.0); if (cov <= 0.0 || texelFetch(tDepth, ivec2(gl_FragCoord.xy), 0).r > vP.z) discard; vec3 c = vC * cov;
#ifdef FOGGY
  if (uFogLayer.x > 0.5) c *= fogFront(length(rayAt(gl_FragCoord.xy / uRes)) / gl_FragCoord.w).a; // the bank is measured along the line of sight, not along the axis of the lens
#endif
  o = vec4(c, lum(c) * gl_FragCoord.w); }`;

export class Streams {
  // data: what streams.job.js made. moment(): seconds of the day in the city. from(): metres from the camera on which there are no more cars that really drive.
  constructor(engine, { way, lanes, cars, n }, { moment, from = () => 1000 }) {
    Object.assign(this, { engine, n, moment, from, ready: false, data: { way, lanes, cars } /* for the fog of a film, in which these lamps make clouds of light (engine/fog/cars.js) */ }); const m = lanes.length / 5, wide = 1024, table = new Float32Array(wide * Math.ceil(m * 2 / wide) * 4); for (let i = 0; i < m; i++) { table.set(lanes.subarray(i * 5, i * 5 + 4), i * 8); table[i * 8 + 4] = lanes[i * 5 + 4]; }
    const two = new Uint16Array(n * 8); for (let i = 0; i < n; i++) for (let k = 0; k < 8; k++) two[i * 8 + k] = cars[i * 4 + (k & 3)]; const geo = new THREE.BufferGeometry(); geo.setAttribute('aCar', new THREE.BufferAttribute(two, 4)); geo.boundingSphere = new THREE.Sphere(new THREE.Vector3(), 1e5); geo.setDrawRange(0, 0);
    const u = this.u = { uPxW: { value: 0.001 }, uShare: { value: 0 }, uFrom: { value: 1000 }, uDayA: { value: 0 }, uDayB: { value: 0 }, uDusk: frame.uDusk, uGain: frame.uGain, tWay: { value: spend(dataTexture(way, ROW, way.length / 4 / ROW, THREE.RGBAIntegerFormat, THREE.UnsignedShortType, 'RGBA16UI')) }, tLane: { value: spend(dataTexture(table, wide, table.length / 4 / wide, THREE.RGBAFormat, THREE.FloatType)) } };
    const p = this.mesh = new THREE.Points(geo, new THREE.RawShaderMaterial({ glslVersion: THREE.GLSL3, name: 'far-traffic', transparent: true, depthWrite: false, depthTest: false, blending: THREE.CustomBlending, blendSrc: THREE.OneFactor, blendDst: THREE.OneFactor, blendEquation: THREE.AddEquation, uniforms: { ...engine.view, ...engine.skyU, ...engine.sky.haze, ...u }, vertexShader: VERT, fragmentShader: COMMON + VIEW + FRAG })); Object.assign(p, { name: 'far-traffic', frustumCulled: false, renderOrder: 6, matrixAutoUpdate: false, visible: false }); engine.forward.add(p);
  }
  async build() { await compiled(this.engine.r, this.mesh.material); this.ready = true; return this; }
  // Before the picture is drawn.
  prepare() {
    const { engine: e, u, mesh } = this; if (!(mesh.visible = this.ready && frame.uDusk.value < 1.8)) return; const s = this.moment(), share = busy(s / 3600); [u.uDayA.value, u.uDayB.value] = split(s); u.uShare.value = share; u.uFrom.value = this.from(); u.uPxW.value = 2 / (e.camera.projectionMatrix.elements[5] * e.h); mesh.geometry.setDrawRange(0, Math.ceil(this.n * share) * 2);
  }
}
