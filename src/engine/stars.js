// The night sky that really stands over San Francisco: the 1,010 stars down to magnitude 4.6 and the bright planets, turned to where they are at this minute of 2026.
// Each is a point with its true light, so the camera decides how many of them show: over the lit streets of the city only the brightest, as in life.
import * as THREE from 'three';
import { COMMON, GAIN, compiled } from './common.js';
import { VIEW } from './renderer.js';
import { FOGGED, LUX } from './sky.js';
import { frame } from './materials.js';
import { STARS } from './stars.table.js';

const D = Math.PI / 180, LAT = 37.802 * D;
// Orbits of 2000 and what a century changes (NASA/JPL, "Approximate positions of the planets"): half axis, eccentricity, inclination, mean longitude, perihelion, node. Then brightness at 1 au and what each degree of phase takes away, and the colour index.
const ORBIT = {
  earth: [1.00000261, 0.01671123, -0.00001531, 100.46457166, 102.93768193, 0, 0.00000562, -0.00004392, -0.01294668, 35999.37244981, 0.32327364, 0],
  venus: [0.72333566, 0.00677672, 3.39467605, 181.9790995, 131.60246718, 76.67984255, 0.0000039, -0.00004107, -0.0007889, 58517.81538729, 0.00268329, -0.27769418, i => -4.40 + 0.0009 * i + 2.39e-4 * i * i - 6.5e-7 * i ** 3, 0.82],
  mars: [1.52371034, 0.0933941, 1.84969142, -4.55343205, -23.94362959, 49.55953891, 0.00001847, 0.00007882, -0.00813131, 19140.30268499, 0.44441088, -0.29257343, i => -1.52 + 0.016 * i, 1.36],
  jupiter: [5.202887, 0.04838624, 1.30439695, 34.39644051, 14.72847983, 100.47390909, -0.00011607, -0.00013253, -0.00183714, 3034.74612775, 0.21252668, 0.20469106, i => -9.40 + 0.005 * i, 0.83],
  saturn: [9.53667594, 0.05386179, 2.48599187, 49.95424423, 92.59887831, 113.66242448, -0.0012506, -0.00050991, 0.00193609, 1222.49362201, -0.41897216, -0.28867794, i => -8.88 + 0.044 * i, 1.04],
};
const place = (o, T) => { // seen from the sun, in the plane of the earth's orbit
  const [a, e, i, l, w, n] = [0, 1, 2, 3, 4, 5].map(k => o[k] + o[k + 6] * T), M = (l - w) * D; let E = M; for (let k = 0; k < 6; k++) E -= (E - e * Math.sin(E) - M) / (1 - e * Math.cos(E)); const x = a * (Math.cos(E) - e), y = a * Math.sqrt(1 - e * e) * Math.sin(E), W = (w - n) * D, cw = Math.cos(W), sw = Math.sin(W), cn = Math.cos(n * D), sn = Math.sin(n * D), ci = Math.cos(i * D), si = Math.sin(i * D);
  return [(cw * cn - sw * sn * ci) * x + (-sw * cn - cw * sn * ci) * y, (cw * sn + sw * cn * ci) * x + (-sw * sn + cw * cn * ci) * y, sw * si * x + cw * si * y];
};
// The planets d days after noon of 1 January 2000: direction in the frame of the stars, magnitude, colour index.
export const planets = d => { const T = d / 36525, S = place(ORBIT.earth, T), len = v => Math.hypot(...v); return ['venus', 'mars', 'jupiter', 'saturn'].map(k => { const o = ORBIT[k], P = place(o, T), g = P.map((v, i) => v - S[i]), r = len(P), q = len(g), i = Math.acos(Math.max(-1, Math.min(1, (r * r + q * q - len(S) ** 2) / (2 * r * q)))) / D, u = g.map(v => v / q); return [u[0], u[1] * 0.9174821 - u[2] * 0.3977772, u[1] * 0.3977772 + u[2] * 0.9174821, o[12](i) + 5 * Math.log10(r * q), o[13], k]; }); };
// Colour of a star of this index, all equally bright.
const TONES = [[-0.4, 0.66, 0.88, 1.75], [0, 0.82, 0.98, 1.38], [0.4, 1.0, 1.0, 1.0], [0.8, 1.2, 0.97, 0.70], [1.2, 1.42, 0.92, 0.42], [1.8, 1.75, 0.82, 0.18]], toneOf = v => { let i = 0; while (i < TONES.length - 2 && v > TONES[i + 1][0]) i++; const a = TONES[i], b = TONES[i + 1], t = Math.max(0, Math.min(1, (v - a[0]) / (b[0] - a[0]))); return [1, 2, 3].map(k => a[k] + (b[k] - a[k]) * t); };

const VERT = /* glsl */`precision highp float; uniform mat4 projectionMatrix, viewMatrix; uniform mat3 uSkyTurn; uniform vec2 uRes; uniform float uTime; in vec2 position; in vec4 aStar; in vec3 aTone; out vec2 vQ; flat out vec3 vC;
void main() {
  vec3 d = uSkyTurn * aStar.xyz; if (d.y < 0.004) { gl_Position = vec4(2.0, 2.0, 2.0, 1.0); return; } vec4 p = projectionMatrix * vec4(mat3(viewMatrix) * d * 900.0, 1.0);
  float h = degrees(asin(d.y)), air = 1.0 / (d.y + 0.50572 * pow(h + 6.07995, -1.6364)), px = 2.0 / (projectionMatrix[1][1] * uRes.y), s = dot(aStar.xy, vec2(127.1, 311.7)); // air: how much of it lies in the way, 1 overhead
  float shake = 1.0 + min(0.045 * air, 0.40) * (sin(uTime * 17.3 + s) * 0.6 + sin(uTime * 29.1 + s * 1.7) * 0.4); // stars twinkle, the more the lower they stand
  vQ = position * 3.0; vC = aTone * aStar.w * shake * pow(vec3(10.0), -0.4 * vec3(0.18, 0.24, 0.40) * air) / (px * px * 6.2832 * 0.42); p.xy += position * 3.0 * 2.0 / uRes * p.w; gl_Position = p;
}`;
const FRAG = /* glsl */`
#ifdef FOGGY
uniform vec4 uFogLayer; ${FOGGED}
#endif
in vec2 vQ; flat in vec3 vC; out vec4 o; void main() { if (texelFetch(tDepth, ivec2(gl_FragCoord.xy), 0).r > 0.0) discard; o = vec4(vC * uGain * exp(-dot(vQ, vQ) / 0.84), 0.0);
#ifdef FOGGY
  if (uFogLayer.x > 0.5) o *= fogFront(1e6).a;
#endif
}`;

export class Stars {
  constructor(engine) {
    this.engine = engine; const b = Uint8Array.from(atob(STARS), c => c.charCodeAt(0)), n = this.n = b.length / 6, star = this.star = new Float32Array((n + 4) * 4), tone = new Float32Array((n + 4) * 3), v = new DataView(b.buffer);
    for (let i = 0; i < n; i++) { const a = v.getUint16(i * 6, true) / 65536 * 2 * Math.PI, d = (v.getUint16(i * 6 + 2, true) / 65535 - 0.5) * Math.PI; star.set([Math.cos(d) * Math.cos(a), Math.cos(d) * Math.sin(a), Math.sin(d), this.light(b[i * 6 + 4] / 40 - 1.5)], i * 4); tone.set(toneOf(b[i * 6 + 5] / 100 - 0.4), i * 3); } planets(9675).forEach((p, i) => tone.set(toneOf(p[4]), (n + i) * 3));
    const g = new THREE.InstancedBufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute([-1, -1, 1, -1, 1, 1, -1, 1], 2)); g.setIndex([0, 1, 2, 0, 2, 3]); this.at = new THREE.InstancedBufferAttribute(star, 4); g.setAttribute('aStar', this.at); g.setAttribute('aTone', new THREE.InstancedBufferAttribute(tone, 3)); g.instanceCount = n + 4; g.boundingSphere = new THREE.Sphere(new THREE.Vector3(), 1e5);
    const m = this.mesh = new THREE.Mesh(g, new THREE.RawShaderMaterial({ glslVersion: THREE.GLSL3, name: 'stars', side: THREE.DoubleSide, transparent: true, depthWrite: false, depthTest: false, blending: THREE.CustomBlending, blendSrc: THREE.OneFactor, blendDst: THREE.OneFactor, blendEquation: THREE.AddEquation, uniforms: { ...engine.view, ...engine.sky.haze, uGain: frame.uGain, uTime: frame.uTime, uSkyTurn: { value: new THREE.Matrix3() } }, vertexShader: VERT, fragmentShader: COMMON + VIEW + GAIN + FRAG })); m.name = 'stars'; m.frustumCulled = false; m.renderOrder = -1; m.matrixAutoUpdate = false; m.visible = false; engine.forward.add(m); this.ready = false;
  }
  light(mag) { return 2.54e-6 * 10 ** (-0.4 * mag) * LUX; } // lux at the top of the air
  async build() { await compiled(this.engine.r, this.mesh.material); this.ready = true; return this; }
  // Once a frame. moon: { days: since noon of 1 January 2000, turn: which part of the sky stands in the south, in degrees }.
  prepare() {
    const moon = this.engine.sky.moon; if (!(this.mesh.visible = this.ready && frame.uDusk.value < -3 && moon.turn !== undefined) || moon.turn === this.turn) return; this.turn = moon.turn;
    const c = Math.cos(moon.turn * D), s = Math.sin(moon.turn * D), a = Math.sin(LAT), b = Math.cos(LAT); this.mesh.material.uniforms.uSkyTurn.value.set(-s, c, 0, c * b, s * b, a, c * a, s * a, -b);
    if (Math.abs(moon.days - (this.days ?? 0)) > 0.02) { this.days = moon.days; planets(moon.days).forEach((p, i) => this.star.set([p[0], p[1], p[2], this.light(p[3])], (this.n + i) * 4)); this.at.needsUpdate = true; }
  }
}
