// The sky alone, in six directions at once, developed like the real picture. Used by tools/skylab.mjs to judge clouds and haze without loading the city.
import * as THREE from 'three'; import { Pass, COMMON, rt } from '/src/engine/common.js'; import { Sky, SKY_SAMPLE } from '/src/engine/sky.js'; import { sunAt } from '/src/app/runtime.js';
const canvas = document.getElementById('c'), r = new THREE.WebGLRenderer({ canvas, preserveDrawingBuffer: true }); r.outputColorSpace = THREE.LinearSRGBColorSpace; r.toneMapping = THREE.NoToneMapping; r.autoClear = false; void COMMON; void rt;
const S = window.sky = new Sky(r);
const pass = new Pass(SKY_SAMPLE + S.CLOUDS + /* glsl */`
  in vec2 vUv; out vec4 o; uniform vec2 uGrid; uniform float uFov, uPitch, uAsp, uAz0, uEV; uniform vec3 uCurve, uWB; uniform vec4 uGrade;
  vec3 bend(vec3 x) { vec3 y = pow(max(x, vec3(1e-7)), vec3(uGrade.x)); return y / (pow(max(x, vec3(1e-7)), vec3(uCurve.x)) * uCurve.y + uCurve.z); }
  vec3 develop(vec3 c) { float l = lum(c); c = max(mix(vec3(l), c, uGrade.y), vec3(0)); float m = max(max(c.r, max(c.g, c.b)), 1e-5); vec3 k = bend(vec3(m)); return clamp(mix(bend(c), c / m * k, 0.35), 0.0, 1.0); }
  void main() {
    vec2 g = vUv * uGrid, id = floor(g), q = (g - id) * 2.0 - 1.0; float az = radians(uAz0 + 360.0 / (uGrid.x * uGrid.y) * (id.x + (uGrid.y - 1.0 - id.y) * uGrid.x)), t = tan(radians(uFov) * 0.5), p = radians(uPitch);
    vec3 f = vec3(sin(az) * cos(p), sin(p), -cos(az) * cos(p)), rg = vec3(cos(az), 0.0, sin(az)), up = cross(rg, f), d = normalize(f + rg * q.x * t * uAsp + up * q.y * t);
    vec3 c = skyRadiance(vec3(d.x, max(d.y, -0.004), d.z)); c = clouds(c, d); c += aureole(d) + uSunCol * 900.0 * smoothstep(0.999985, 0.9999915, dot(d, uSun)); if (d.y < -0.004) c = vec3(0.02, 0.03, 0.045);
    c = develop(c * uWB * exp2(uEV) * 1.35); c = mix(c * 12.92, 1.055 * pow(c, vec3(1.0 / 2.4)) - 0.055, step(0.0031308, c)); if (abs(g.x - id.x) < 0.003 || abs(g.y - id.y) < 0.003) c = vec3(0); o = vec4(c, 1.0); }`,
  { ...S.u, uGrid: { value: new THREE.Vector2(3, 2) }, uFov: { value: 60 }, uPitch: { value: 20 }, uAsp: { value: 1.6 }, uAz0: { value: 0 }, uEV: { value: -0.32 }, uCurve: { value: new THREE.Vector3() }, uWB: { value: new THREE.Vector3(1, 1, 1) }, uGrade: { value: new THREE.Vector4(1.65, 1.14, 1, 0) } }, { name: 'lab' });
window.draw = ({ hour = 16.2, w = 1800, h = 750, grid = [3, 2], fov = 60, pitch = 20, az = 0, ev = -0.32, wb = 0.62, cloud, at, ...v } = {}) => {
  r.setPixelRatio(1); r.setSize(w, h); Object.assign(S, v); if (cloud !== undefined) S.u.uCloud.value = cloud; if (at) S.u.uCloudAt.value.set(...at); S.sun.set(9, 9, 9); S.setSun(sunAt(hour)); S.update(); const u = pass.uniforms; u.uGrid.value.set(...grid); u.uAsp.value = w / grid[0] / (h / grid[1]); u.uFov.value = fov; u.uPitch.value = pitch; u.uAz0.value = az; u.uEV.value = ev;
  const a = 1.65, p = a * 0.95, m = 0.18 * 1.35, W = 20, grey = 0.205, k = W ** p - m ** p; u.uCurve.value.set(p, (W ** a * grey - m ** a) / (k * grey), (W ** p * m ** a - W ** a * m ** p * grey) / (k * grey));
  const E = [0, 1, 2].map(i => S.sunCol.getComponent(i) * Math.max(S.sun.y, 0) + S.irrUp.getComponent(i)), l = 0.2126 * E[0] + 0.7152 * E[1] + 0.0722 * E[2]; u.uWB.value.set(...E.map(x => (l / Math.max(x, 1e-6)) ** wb)); pass.render(r, null);
  const f = v => v.toArray().map(x => +x.toFixed(2)); return { sun: f(S.sunCol), dir: f(S.sun), up: f(S.irrUp), sh0: f(S.sh[0]), wb: f(u.uWB.value) };
};
window.ready = true;
