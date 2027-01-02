// Mooring lines and shore power leads. Like the rigging (waterfront/lines.js) they are ribbons turned to the eye that keep
// their share of a pixel however thin; unlike it each end has its own hold: the end on the boat moves with her, the end on the
// dock stays. Drawn over the lit picture, one call a harbour.
import * as THREE from 'three';
import { frame } from '../../../src/engine/materials.js';
import { COMMON } from '../../../src/engine/common.js';
import { VIEW } from '../../../src/engine/renderer.js';
import { SKY_SAMPLE, AERIAL } from '../../../src/engine/sky.js';
import { SHADOW } from '../../../src/engine/shadows.js';
import { SWAY } from '../../../src/world/assets/waterfront/material.js';
import { SEA } from './layout.js';

const VERT = /* glsl */`precision highp float; uniform mat4 projectionMatrix, viewMatrix; uniform vec3 uCam; uniform float uTime; uniform vec4 uProj; uniform vec2 uRes;
in vec3 position; in vec4 iA, iB, iC, iO; in vec2 iW; ${SWAY}
flat out vec4 vC; out vec3 vL, vW, vSide, vFace;
vec3 place(vec3 p, float k) { if (k <= 0.0) return p; float s = sin(iO.z), c = cos(iO.z); return mix(p, swayed(p, vec3(iO.x, ${SEA.toFixed(2)}, iO.y), vec3(c, 0, -s), vec3(s, 0, c), uTime), k); }
void main() {
  vec3 a = place(iA.xyz, iW.x), b = place(iB.xyz, iW.y), p = mix(a, b, position.y), D = normalize(b - a), F = uCam - p; vec3 f = -vec3(viewMatrix[0][2], viewMatrix[1][2], viewMatrix[2][2]);
  float k = 0.5 * uRes.y * uProj.y / max(dot(p - uCam, f), 0.05), r = iA.w * k, h = r + 1.1; vec3 S = normalize(cross(D, F)); vW = p; vC = iC; vSide = S; vFace = normalize(F - D * dot(F, D));
  gl_Position = projectionMatrix * viewMatrix * vec4(p + S * position.x * h / k, 1.0); vL = vec3(position.x * h, r, 1.0) * gl_Position.w;
}`;
const FRAG = COMMON + VIEW + SKY_SAMPLE + AERIAL + SHADOW + /* glsl */`
flat in vec4 vC; in vec3 vL, vW, vSide, vFace; out vec4 o; uniform vec3 uSH[9];
vec3 lin(vec3 c) { return c * (c * (c * 0.305306011 + 0.682171111) + 0.012522878); }
vec3 skyIrr(vec3 n) { vec3 e = uSH[0] * 0.282095 * 3.141593 + (uSH[1] * n.y + uSH[2] * n.z + uSH[3] * n.x) * 0.488603 * 2.094395 + (uSH[4] * n.x * n.y + uSH[5] * n.y * n.z + uSH[7] * n.x * n.z) * 1.092548 * 0.785398 + uSH[6] * 0.315392 * (3.0 * n.z * n.z - 1.0) * 0.785398 + uSH[8] * 0.546274 * (n.x * n.x - n.y * n.y) * 0.785398; return max(e, vec3(0.0)) / PI; }
void main() {
  if (vW.y < ${SEA.toFixed(2)}) discard; float d = texelFetch(tDepth, ivec2(gl_FragCoord.xy), 0).r; if (d > gl_FragCoord.z * 1.00012) discard;
  float x = vL.x / vL.z, r = vL.y / vL.z; const float H = 0.62; float cov = max(min(x + H, r) - max(x - H, -r), 0.0) / (2.0 * H); if (cov < 0.004) discard;
  vec3 S = normalize(vSide), F = normalize(vFace), sum = vec3(0.0); float w = sat(r - 0.6), dist = length(vW - uCam), sh = dist < 160.0 ? sunShadow(vW, F, uSun, ign(gl_FragCoord.xy, uFrame)) : 1.0;
  float a = clamp(x / max(r, 0.01), -0.95, 0.95), lay = 1.0 + 0.22 * w * sin((dot(vW, vec3(1.0, 1.0, 1.0)) * 34.0 + a * 2.4) * 6.2832); vec3 alb = lin(vC.rgb) * lay; // the twist of the rope from close by
  for (int i = 0; i < 3; i++) { float s = mix(float(i - 1) * 0.68, a, w); vec3 N = S * s + F * sqrt(1.0 - s * s); sum += alb * (uSunCol * sh * sat(dot(N, uSun)) / PI + skyIrr(N) * 0.9); }
  vec3 c = sum / 3.0, ins, tr; aerial(uCam, (vW - uCam) / dist, dist, ins, tr); o = vec4((c * tr + ins) * cov, cov);
}`;
// list: [{ a: [x, y, z] on the boat, b: [x, y, z] on the dock, sag, r, color: '#rrggbb', o: [x, z, yaw] of the boat }]
export function moorLines(engine, list, parts = 4) {
  const n = list.length * parts, iA = new Float32Array(n * 4), iB = new Float32Array(n * 4), iC = new Uint8Array(n * 4), iO = new Float32Array(n * 4), iW = new Float32Array(n * 2), box = new THREE.Box3(), v = new THREE.Vector3();
  let i = 0; for (const l of list) {
    const P = t => [l.a[0] + (l.b[0] - l.a[0]) * t, l.a[1] + (l.b[1] - l.a[1]) * t - l.sag * 4 * t * (1 - t), l.a[2] + (l.b[2] - l.a[2]) * t], c = parseInt(l.color.slice(1), 16);
    for (let k = 0; k < parts; k++, i++) { const a = P(k / parts), b = P((k + 1) / parts); iA.set([...a, l.r], i * 4); iB.set([...b, l.r], i * 4); iC.set([c >> 16, (c >> 8) & 255, c & 255, 255], i * 4); iO.set([l.o[0], l.o[1], l.o[2], 0], i * 4); iW.set([1 - k / parts, 1 - (k + 1) / parts], i * 2); box.expandByPoint(v.set(...a)); box.expandByPoint(v.set(...b)); }
  }
  const g = new THREE.InstancedBufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(new Float32Array([-1, 0, 0, 1, 0, 0, 1, 1, 0, -1, 1, 0]), 3)); g.setIndex([0, 1, 2, 0, 2, 3]);
  for (const [k, a, s, norm] of [['iA', iA, 4], ['iB', iB, 4], ['iC', iC, 4, true], ['iO', iO, 4], ['iW', iW, 2]]) g.setAttribute(k, new THREE.InstancedBufferAttribute(a, s, !!norm)); g.instanceCount = n; g.boundingBox = box; g.boundingSphere = box.getBoundingSphere(new THREE.Sphere()); g.boundingSphere.radius += 1;
  const m = new THREE.RawShaderMaterial({ glslVersion: THREE.GLSL3, name: 'mooring', side: THREE.DoubleSide, transparent: true, depthTest: false, depthWrite: false, blending: THREE.CustomBlending, blendEquation: THREE.AddEquation, blendSrc: THREE.OneFactor, blendDst: THREE.OneMinusSrcAlphaFactor, vertexShader: VERT, fragmentShader: FRAG, uniforms: { ...engine.view, ...engine.skyU, ...engine.sky.haze, ...engine.shadows.uniforms, uSH: engine.ambient.uSH, uTime: frame.uTime } });
  const mesh = new THREE.Mesh(g, m); mesh.matrixAutoUpdate = false; mesh.renderOrder = 1; engine.forward.add(mesh); return mesh;
}
