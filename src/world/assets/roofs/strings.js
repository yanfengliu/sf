// The strings of small lamps over some terraces, once it is dark: every lamp an opal globe close by, from afar a point that keeps its candelas, as the bare bulbs of the city are drawn (../../../engine/lamps.small.js). Where they hang comes with each block (bulbsOf in block.js), the cable between them is one of the cables of the roof (lines.js).
// Which of them burn follows from the hour and from the terrace, by the same rule by which things on the terrace are lit (under() in far.js).
import * as THREE from 'three';
import { COMMON, GAIN, compiled } from '../../../engine/common.js';
import { frame } from '../../../engine/materials.js';
import { VIEW } from '../../../engine/renderer.js';
import { AERIAL, LUX, SKY_SAMPLE } from '../../../engine/sky.js';
import { homesLit, nightHour } from '../../buildings/lights.js';

const ROOM = 8192, REACH = 1500, STEP = 120, CD = 1.7, SIZE = 0.027, TONE = [1.72, 0.86, 0.24]; // lamps there is room for; metres to which they are drawn; metres the camera goes before they are picked anew; candelas of one; its radius; warm white
export const decksLit = sun => Math.floor(Math.min(1, homesLit(nightHour(sun)) * 2) * 50 + 0.5) / 50;

const VERT = /* glsl */`precision highp float; precision highp int; precision highp sampler2D;
uniform mat4 projectionMatrix, viewMatrix; uniform float uPxW, uOn, uShare; in vec4 aP; flat out vec3 vC; flat out vec4 vP; ${COMMON} ${VIEW} ${SKY_SAMPLE} ${AERIAL} ${GAIN}
void main() {
  gl_Position = vec4(2, 2, 2, 1); gl_PointSize = 1.0; if (aP.w > uShare) return; vec3 e = uCam - aP.xyz; vec4 w = viewMatrix * vec4(aP.xyz, 1.0); float d = length(e), on = uOn * (1.0 - smoothstep(${REACH - 500}.0, ${REACH}.0, d)); if (w.z > -0.15 || on <= 0.0) return; e /= d;
  float px = -w.z * uPxW, r = max(${SIZE}, 0.85 * px); vec3 ins, tr; aerial(uCam, -e, d, ins, tr); vC = vec3(${TONE.join(', ')}) * (${(CD * LUX).toExponential(5)} * on / (3.14159 * r * r)) * tr * uGain; vec4 c = projectionMatrix * viewMatrix * vec4(aP.xyz + e * min(0.09, d * 0.05), 1.0); gl_Position = projectionMatrix * w; vP = vec4((gl_Position.xy / gl_Position.w * 0.5 + 0.5) * uRes, c.z / c.w, r / px); gl_PointSize = 2.0 * (r / px + 1.0);
}`;
const FRAG = /* glsl */`flat in vec3 vC; flat in vec4 vP; out vec4 o;
void main() { float cov = clamp(vP.w - length(gl_FragCoord.xy - vP.xy) + 0.5, 0.0, 1.0); if (cov <= 0.0 || texelFetch(tDepth, ivec2(gl_FragCoord.xy), 0).r > vP.z) discard; vec3 c = vC * cov; o = vec4(c, lum(c) * gl_FragCoord.w); }`;

export class Strings {
  constructor(engine, blocks) {
    Object.assign(this, { engine, blocks, ready: false, due: true }); const g = this.geo = new THREE.BufferGeometry(); this.P = new THREE.BufferAttribute(new Float32Array(ROOM * 4), 4); g.setAttribute('aP', this.P); g.boundingSphere = new THREE.Sphere(new THREE.Vector3(), 1e5); g.setDrawRange(0, 0); this.u = { uPxW: { value: 0.001 }, uOn: { value: 0 }, uShare: { value: 0 } };
    const p = this.points = new THREE.Points(g, new THREE.RawShaderMaterial({ glslVersion: THREE.GLSL3, name: 'asset-roofs-strings', transparent: true, depthWrite: false, depthTest: false, blending: THREE.CustomBlending, blendSrc: THREE.OneFactor, blendDst: THREE.OneFactor, blendEquation: THREE.AddEquation, uniforms: { ...engine.view, ...engine.skyU, ...engine.sky.haze, uGain: frame.uGain, ...this.u }, vertexShader: VERT, fragmentShader: COMMON + VIEW + FRAG })); Object.assign(p, { name: 'asset-roofs-strings', frustumCulled: false, renderOrder: 6, matrixAutoUpdate: false, visible: false }); engine.forward.add(p);
  }
  async build() { await compiled(this.engine.r, this.points.material); this.ready = true; this.engine.glows.push(this); }
  // Puts the lamps of all blocks within reach one behind the other; if there is no room for all, the farthest go without.
  gather() {
    this.due = false; const e = this.engine.camera.position, l = [...this.blocks.values()].filter(b => b.bulbs?.length && Math.hypot(b.ball[0] - e.x, b.ball[2] - e.z) - b.ball[3] < REACH + STEP); this.at = { x: e.x, z: e.z }; let n = l.reduce((s, b) => s + b.bulbs.length / 4, 0); if (n > ROOM) l.sort((a, b) => Math.hypot(a.ball[0] - e.x, a.ball[2] - e.z) - Math.hypot(b.ball[0] - e.x, b.ball[2] - e.z));
    n = 0; for (const b of l) { if (n + b.bulbs.length / 4 > ROOM) break; this.P.array.set(b.bulbs, n * 4); n += b.bulbs.length / 4; } this.geo.setDrawRange(0, n); this.P.clearUpdateRanges(); this.P.addUpdateRange(0, n * 4); this.P.needsUpdate = true;
  }
  prepare() {
    const e = this.engine, k = Math.max(0, Math.min(1, (-0.6 - frame.uDusk.value) / 0.6)), on = k * k * (3 - 2 * k); if (!(this.points.visible = this.ready && on > 0)) return; if (this.due || !this.at || Math.hypot(this.at.x - e.camera.position.x, this.at.z - e.camera.position.z) > STEP) this.gather();
    this.u.uOn.value = on; this.u.uShare.value = decksLit(frame.uSunDir.value); this.u.uPxW.value = 2 / (e.camera.projectionMatrix.elements[5] * e.h); if (!this.geo.drawRange.count) this.points.visible = false;
  }
}
