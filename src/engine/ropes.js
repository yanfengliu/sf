// Strings of small lamps hung on ropes: the Bay Lights on the cables of the Bay Bridge. Each rope is a ribbon that faces the eye and keeps its candelas per metre however thin it gets; from close by its single lamps show.
// Every rope: { a: [x, y, z] its foot, b: [x, y, z], at: metres along the work it belongs to, cd: candelas per metre at full light, every: metres from lamp to lamp, size: length of a lamp, still: burns steadily }.
import * as THREE from 'three';
import { COMMON, GAIN, compiled } from './common.js';
import { VIEW } from './renderer.js';
import { AERIAL, LUX, SKY_SAMPLE } from './sky.js';
import { frame } from './materials.js';

const VERT = /* glsl */`precision highp float; precision highp int; uniform mat4 projectionMatrix, viewMatrix; uniform float uPxW; in vec2 position; in vec4 aA, aB; in vec3 aC; out vec3 vW; out vec2 vQ, vR; flat out vec3 vC, vD;
void main() {
  vec4 a = viewMatrix * vec4(aA.xyz, 1.0), b = viewMatrix * vec4(aB.xyz, 1.0); float za = -a.z, zb = -b.z, s = 0.0, e = 1.0; gl_Position = vec4(2, 2, 2, 1); if (za < 0.3 && zb < 0.3) return; if (za < 0.3) s = (0.3 - za) / (zb - za); if (zb < 0.3) e = (0.3 - za) / (zb - za);
  float t = mix(s, e, position.y); vec4 p = mix(a, b, t), q = mix(a, b, s), r = mix(a, b, e); vec2 d = r.xy / -r.z - q.xy / -q.z; float l = length(d); d = l > 1e-7 ? d / l : vec2(0.0, 1.0); float px = -p.z * uPxW, w = max(0.035, 0.85 * px);
  vW = mix(aA.xyz, aB.xyz, t); vQ = vec2(position.x * (w + px), t * distance(aA.xyz, aB.xyz)); vR = vec2(w, px); vC = vec3(aA.w, aB.w, aA.y); vD = aC; p.xy += vec2(-d.y, d.x) * vQ.x; gl_Position = projectionMatrix * p;
}`;
const FRAG = /* glsl */`in vec3 vW; in vec2 vQ, vR; flat in vec3 vC, vD; uniform float uTime, uOn; uniform vec3 uTint; out vec4 o;
float comb(float x, float w, float a, float b) { float p = x + 0.5 * w, q = x - 0.5 * w, k = b - a; return ((floor(p) * k + clamp(fract(p), a, b) - a) - (floor(q) * k + clamp(fract(q), a, b) - a)) / w; }
// The moving picture: x along the bridge, y above the road, in metres. Four ways of moving that melt into one another, none of them the same twice.
float play(vec2 p, float t) {
  float a = smoothstep(0.42, 0.78, vnoise(vec2(p.x / 85.0 - t * 0.055, p.y / 34.0 + t * 0.02)) * 0.65 + vnoise(vec2(p.x / 31.0 + t * 0.09, p.y / 15.0 - t * 0.06)) * 0.35); // patches of light that drift
  float h = hash12(vec2(floor(p.x / 4.6), 3.0)), f = fract(h * 7.0 - t * (0.045 + 0.05 * h)), y = p.y / 78.0, b = exp(-max(f * 1.25 - 0.1 - y, 0.0) * 60.0) * exp(-max(y - (f * 1.25 - 0.1), 0.0) * 9.0); // drops that fall, each with a tail
  float c = 0.5 + 0.5 * sin(p.x / 46.0 - t * 0.42 + 1.7 * sin(p.y / 26.0 + t * 0.21) + 1.1 * sin(p.x / 173.0 + t * 0.11)); c *= c; // slow swell
  vec2 m = vec2(sin(t * 0.031) * 900.0, 34.0); float r = length((p - m) * vec2(1.0, 1.6)), g = pow(0.5 + 0.5 * sin(r / 13.0 - t * 0.9), 3.0) * exp(-r / 420.0); // rings that widen
  float u = fract(t / 200.0) * 4.0; vec4 w = max(vec4(1.0) - abs(vec4(u) - vec4(0.5, 1.5, 2.5, 3.5)) * 1.0, 0.0); w.x += max(u - 3.5, 0.0); w.w += max(0.5 - u, 0.0); w /= dot(w, vec4(1.0)); return 0.05 + 0.95 * dot(w, vec4(a, b, c, g));
}
void main() {
  if (texelFetch(tDepth, ivec2(gl_FragCoord.xy), 0).r > gl_FragCoord.z * 1.0002) discard; float cov = clamp((vR.x - abs(vQ.x)) / vR.y + 0.5, 0.0, 1.0); if (cov <= 0.0) discard;
  float k = vR.y / vD.x, w = vD.y / vD.x, dots = mix(comb(vQ.y / vD.x, k, 0.5 - 0.5 * w, 0.5 + 0.5 * w) / w, 1.0, smoothstep(0.35, 0.8, k)); vec3 v = vW - uCam, ins, tr; float d = length(v); aerial(uCam, v / d, d, ins, tr);
  float l = vC.x * (vD.z > 0.5 ? 1.0 : play(vec2(vC.y, vW.y - vC.z), uTime)) * dots / (2.0 * vR.x); o = vec4(min(uTint * l * uOn * uGain, vec3(6000.0)) * tr * cov, 0.0); o.a = lum(o.rgb) * gl_FragCoord.w;
}`;

export class Ropes {
  constructor(engine, ropes, tone) {
    this.engine = engine; const n = this.n = ropes.length, A = new Float32Array(n * 4), B = new Float32Array(n * 4), C = new Float32Array(n * 3); ropes.forEach(({ a, b, at, cd, every, size, still }, i) => { A.set([...a, cd * LUX], i * 4); B.set([...b, at], i * 4); C.set([every, size, still ? 1 : 0], i * 3); });
    const g = new THREE.InstancedBufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute([-1, 0, 1, 0, 1, 1, -1, 1], 2)); g.setAttribute('aA', new THREE.InstancedBufferAttribute(A, 4)); g.setAttribute('aB', new THREE.InstancedBufferAttribute(B, 4)); g.setAttribute('aC', new THREE.InstancedBufferAttribute(C, 3)); g.setIndex([0, 1, 2, 0, 2, 3]); g.instanceCount = n; g.boundingSphere = new THREE.Sphere(new THREE.Vector3(), 1e5);
    const m = this.mesh = new THREE.Mesh(g, new THREE.RawShaderMaterial({ glslVersion: THREE.GLSL3, name: 'ropes', side: THREE.DoubleSide, transparent: true, depthWrite: false, depthTest: false, blending: THREE.CustomBlending, blendSrc: THREE.OneFactor, blendDst: THREE.OneFactor, blendEquation: THREE.AddEquation, uniforms: { ...engine.view, ...engine.skyU, ...engine.sky.haze, uGain: frame.uGain, uTime: frame.uTime, uPxW: this.uPxW = { value: 0.001 }, uOn: this.uOn = { value: 0 }, uTint: { value: new THREE.Vector3(...tone) } }, vertexShader: VERT, fragmentShader: COMMON + VIEW + SKY_SAMPLE + AERIAL + GAIN + FRAG }));
    m.name = 'ropes'; m.frustumCulled = false; m.renderOrder = 6; m.matrixAutoUpdate = false; m.visible = false; engine.forward.add(m); this.ready = false;
  }
  async build() { await compiled(this.engine.r, this.mesh.material); this.ready = true; return this; }
  prepare() { const e = this.engine, k = Math.max(0, Math.min(1, (-0.6 - frame.uDusk.value) / 0.6)), on = k * k * (3 - 2 * k); if (this.mesh.visible = this.ready && on > 0) { this.uOn.value = on; this.uPxW.value = 2 / (e.camera.projectionMatrix.elements[5] * e.h); } }
}
