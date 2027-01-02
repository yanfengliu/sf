// What floats on the lagoon: narrow leaves of eucalyptus and willow, a few broad ones, bits of twig. They lie in loose lines where the breeze has left them, curl up at the ends and go a hand's breadth back and forth.
import * as THREE from 'three';
import { gMaterial } from '../../../src/engine/materials.js';
import { compiled, tNoise } from '../../../src/engine/common.js';

const VERT = /* glsl */`
in vec3 position; in vec4 aA, aB; out vec4 vL; out vec3 vC; out vec2 vU; // position: along, across, 0; aA: place (x, z), how it lies, length; aB: width, curl, kind, chance
uniform float uWater;
void main() {
  float l = aA.w, w = aB.x, s = position.x, q = position.y, t = uTime, h = aB.w * 6.283, bend = aB.z < 0.5 ? 0.20 * (aB.w - 0.5) * 2.0 : 0.0, shape = aB.z > 1.5 ? 1.0 : aB.z > 0.5 ? pow(max(1.0 - s * s, 0.0), 0.55) * (1.0 - 0.25 * s) : pow(max(1.0 - s * s, 0.0), 0.72);
  float a = aA.z + 0.10 * sin(t * 0.11 + h) + 0.03 * sin(t * 0.7 + h * 3.0); vec2 u = vec2(cos(a), sin(a)), v = vec2(-u.y, u.x); vec2 o = u * (s * l * 0.5) + v * (q * w * 0.5 * shape + bend * l * (s * s - 0.4) * 0.5);
  float curl = aB.y, y = 0.0022 + l * curl * (pow(abs(s), 2.4) * 0.16) + w * curl * q * q * 0.35 * shape + 0.0012 * sin(t * 1.9 + h); vec2 c = aA.xy + vec2(sin(t * 0.053 + h), cos(t * 0.047 + h * 1.7)) * 0.12;
  vec3 p = vec3(c.x + o.x, uWater + y, c.y + o.y), n = normalize(vec3(-u.x * curl * s * 0.55 - v.x * curl * q * 0.9, 1.0, -u.y * curl * s * 0.55 - v.y * curl * q * 0.9)); vU = vec2(s, q); vL = vec4(aB.z, aB.w, l, w); emit(p, p, n); }`;
const FRAG = /* glsl */`
in vec4 vL; in vec2 vU; void main() {
  float k = vL.y, n = vnoise(vec2(vU.x * 9.0 + k * 90.0, vU.y * 2.0 + k * 40.0)), rib = smoothstep(0.16, 0.02, abs(vU.y)), edge = smoothstep(0.55, 1.0, abs(vU.y)), wet = smoothstep(0.75, 0.2, abs(vU.x));
  vec3 a = vec3(0.145, 0.082, 0.034), b = vec3(0.205, 0.150, 0.052), c = vec3(0.088, 0.105, 0.036), d = vec3(0.170, 0.060, 0.030), col = k < 0.38 ? mix(a, b, fract(k * 13.0)) : k < 0.72 ? mix(b, c, fract(k * 17.0)) : mix(a, d, fract(k * 11.0)); if (vL.x > 1.5) col = vec3(0.075, 0.058, 0.040); col *= 0.62 + 0.62 * n; col = mix(col, col * 1.5 + 0.02, 0.45 * rib); col *= 1.0 - 0.35 * edge; col *= mix(1.0, 0.62, wet);
  vec3 N = normalize(vN); if (!gl_FrontFacing) N = -N; writeG(col, N, mix(0.85, 0.45, wet * 0.6), 0.0, 0.0, 0.0, 1.0); }`;
const lot = (s => () => (s = Math.imul(s ^ s >>> 15, 2246822519) + 0x9e3779b9 >>> 0, ((s ^ s >>> 13) >>> 0) / 4294967296));

// spots: [[x, z, how many, how wide the patch is], ...]; water: its level; free(x, z): is there open water
export async function drift(engine, spots, water, free = () => true, seed = 5) {
  const r = lot(seed), A = [], B = []; for (const [x, z, many, wide] of spots) { const a = r() * 3.14, c = Math.cos(a), s = Math.sin(a); for (let i = 0; i < many; i++) { const u = (r() + r() + r() - 1.5) * 1.3 * wide, v = (r() + r() - 1) * 0.35 * wide, X = x + c * u - s * v, Z = z + s * u + c * v; if (!free(X, Z)) continue; const k = r(), kind = k < 0.74 ? 0 : k < 0.90 ? 1 : 2, l = kind === 0 ? 0.060 + 0.105 * r() : kind === 1 ? 0.035 + 0.04 * r() : 0.05 + 0.16 * r() * r(); A.push(X, Z, r() * 6.283, l); B.push(kind === 0 ? l * (0.11 + 0.07 * r()) : kind === 1 ? l * (0.6 + 0.2 * r()) : 0.0035 + 0.004 * r(), kind === 2 ? 0.1 * r() : 0.15 + 0.85 * r() * r(), kind, r()); } }
  const P = [], I = [], U = 12, W = 4; for (let i = 0; i <= U; i++) for (let j = 0; j <= W; j++) { P.push(i / U * 2 - 1, j / W * 2 - 1, 0); if (i && j) { const q = i * (W + 1) + j; I.push(q - W - 2, q - 1, q, q - W - 2, q, q - W - 1); } }
  const g = new THREE.InstancedBufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(new Float32Array(P), 3)); g.setIndex(I); g.setAttribute('aA', new THREE.InstancedBufferAttribute(new Float32Array(A), 4)); g.setAttribute('aB', new THREE.InstancedBufferAttribute(new Float32Array(B), 4)); g.instanceCount = A.length / 4;
  const m = gMaterial({ name: 'lagoon-leaves', vert: VERT, frag: FRAG, side: THREE.DoubleSide, uniforms: { tNoise, uWater: { value: water } }, defines: { NOISE: 1 } }).main; await compiled(engine.r, m); const o = new THREE.Mesh(g, m); o.name = 'lagoon-leaves'; o.frustumCulled = false; o.matrixAutoUpdate = false; o.visible = false; engine.opaque.add(o); return o;
}
