// Masts, spars, rigging, rails and poles. A line is a ribbon turned to the eye. While it is wider than about two pixels it goes into the G-buffer
// like any solid; below that it is blended over the lit picture with exactly the share of each pixel it covers, so a 10 mm stay a kilometre
// away becomes a faint steady line instead of a dotted one. Lines with a negative radius only do the second half: they stand in for slivers of
// solid geometry (see `edge` in geo.js).
import * as THREE from 'three';
import { gMaterial, frame } from '../../../engine/materials.js';
import { COMMON } from '../../../engine/common.js';
import { VIEW } from '../../../engine/renderer.js';
import { SKY_SAMPLE, AERIAL } from '../../../engine/sky.js';
import { SHADOW } from '../../../engine/shadows.js';
import { SWAY, TIDE } from './material.js'; import { SEA } from './geo.js';
const PLACE = /* glsl */`
in vec3 position; in vec4 iA, iB, iC, iO; uniform mat4 uModel, uPrevModel; uniform vec4 uProj; uniform vec2 uRes; ${SWAY}
vec3 place(vec3 p, mat4 M, float t) { vec3 w = (M * vec4(p, 1.0)).xyz; if (iO.w > 0.0) { float s = sin(iO.z), c = cos(iO.z); w = swayed(w, vec3(iO.x, ${SEA.toFixed(2)}, iO.y), vec3(c, 0, -s), vec3(s, 0, c), t); } return w; }
// Pixels per metre at the middle of the line decides which pass draws it, so exactly one of them does.
float perMetre(vec3 p) { vec3 f = -vec3(viewMatrix[0][2], viewMatrix[1][2], viewMatrix[2][2]); return 0.5 * uRes.y * uProj.y / max(dot(p - uCam, f), 0.05); }
const float SOLID = 2.2;
`;
const GV = PLACE + /* glsl */`
#ifndef SHADOW
flat out vec4 vC; out float vS; out vec3 vSide, vFace;
#endif
void main() {
  vec3 a = place(iA.xyz, uModel, uTime), b = place(iB.xyz, uModel, uTime), p = mix(a, b, position.y), D = normalize(b - a); float r = mix(iA.w, iB.w, position.y);
#ifdef SHADOW
  vec3 F = normalize(vec3(viewMatrix[0][2], viewMatrix[1][2], viewMatrix[2][2])), S = cross(D, F); float l = length(S); p += S / max(l, 1e-3) * r * position.x; emit(p, p, F); if (max(iA.w, iB.w) < 0.05 || l < 0.02) gl_Position = vec4(2.0, 2.0, 2.0, 1.0);
#else
  vec3 F = normalize(uCam - p), S = normalize(cross(D, F)), o = S * r * position.x; vec3 pp = mix(place(iA.xyz, uPrevModel, uPrevTime), place(iB.xyz, uPrevModel, uPrevTime), position.y); F = normalize(cross(S, D)); if (dot(F, uCam - p) < 0.0) F = -F;
  emit(p + o, pp + o, F); vC = iC; vS = position.x; vSide = S; vFace = F; if ((iA.w + iB.w) * perMetre(mix(a, b, 0.5)) < SOLID) gl_Position = vec4(2.0, 2.0, 2.0, 1.0);
#endif
}`;
const GF = /* glsl */`${TIDE} flat in vec4 vC; in float vS; in vec3 vSide, vFace; vec3 lin(vec3 c) { return c * (c * (c * 0.305306011 + 0.682171111) + 0.012522878); }
void main() { float n = vnoise3(vWorld * vec3(3.0, 0.9, 3.0)); vec3 c = lin(vC.rgb) * (0.86 + 0.26 * n); float ro = mix(0.85, 0.3, vC.a); if (vC.a == 0.0) tide(c, ro, vWorld.y, n); writeG(c, normalize(vSide * vS + vFace * sqrt(max(1.0 - vS * vS, 0.0))), ro, 0.0, 0.0, 0.0, 1.0); }`;
const FV = /* glsl */`precision highp float; uniform mat4 projectionMatrix, viewMatrix; uniform vec3 uCam; uniform float uTime; ${PLACE}
flat out vec4 vC; out vec3 vL; out vec3 vW; out vec3 vSide, vFace;
void main() { vec3 a = place(iA.xyz, uModel, uTime), b = place(iB.xyz, uModel, uTime), p = mix(a, b, position.y), D = normalize(b - a); vec3 F = uCam - p; float k = perMetre(p), r = abs(mix(iA.w, iB.w, position.y)) * k, h = r + 1.1; vec3 S = normalize(cross(D, F)); vW = p; vC = iC; vSide = S; vFace = normalize(F - D * dot(F, D));
  gl_Position = projectionMatrix * viewMatrix * vec4(p + S * position.x * h / k, 1.0); vL = vec3(position.x * h, r, 1.0) * gl_Position.w; if (abs(iA.w + iB.w) * perMetre(mix(a, b, 0.5)) >= SOLID) gl_Position = vec4(2.0, 2.0, 2.0, 1.0); }`;
const FF = COMMON + VIEW + SKY_SAMPLE + AERIAL + SHADOW + TIDE + /* glsl */`
flat in vec4 vC; in vec3 vL; in vec3 vW; in vec3 vSide, vFace; out vec4 o; uniform vec3 uSH[9];
vec3 lin(vec3 c) { return c * (c * (c * 0.305306011 + 0.682171111) + 0.012522878); }
vec3 skyIrr(vec3 n) { vec3 e = uSH[0] * 0.282095 * 3.141593 + (uSH[1] * n.y + uSH[2] * n.z + uSH[3] * n.x) * 0.488603 * 2.094395 + (uSH[4] * n.x * n.y + uSH[5] * n.y * n.z + uSH[7] * n.x * n.z) * 1.092548 * 0.785398 + uSH[6] * 0.315392 * (3.0 * n.z * n.z - 1.0) * 0.785398 + uSH[8] * 0.546274 * (n.x * n.x - n.y * n.y) * 0.785398; return max(e, vec3(0.0)) / PI; }
void main() {
  if (vW.y < ${SEA.toFixed(2)}) discard; float d = texelFetch(tDepth, ivec2(gl_FragCoord.xy), 0).r; if (d > gl_FragCoord.z * 1.0004) discard;
  float x = vL.x / vL.z, r = vL.y / vL.z; const float H = 0.62; float cov = max(min(x + H, r) - max(x - H, -r), 0.0) / (2.0 * H); if (cov < 0.004) discard;
  // Light the round bar: the part of it inside this pixel when it is wide, the average of its near side when it is not.
  vec3 S = normalize(vSide), F = normalize(vFace), sum = vec3(0.0); float w = sat(r - 0.6), dist = length(vW - uCam), sh = dist < 160.0 ? sunShadow(vW, F, uSun, ign(gl_FragCoord.xy, uFrame)) : 1.0; vec3 alb = lin(vC.rgb); if (vC.a == 0.0) { float ro = 1.0; tide(alb, ro, vW.y, 0.5); }
  for (int i = 0; i < 3; i++) { float s = mix(float(i - 1) * 0.68, clamp(x / max(r, 0.01), -0.95, 0.95), w); vec3 N = S * s + F * sqrt(1.0 - s * s); vec3 Hh = normalize(uSun + F); sum += alb * (uSunCol * sh * sat(dot(N, uSun)) / PI + skyIrr(N) * 0.9) + uSunCol * sh * 0.05 * vC.a * pow(sat(dot(N, Hh)), 24.0); }
  vec3 c = sum / 3.0, ins, tr; aerial(uCam, (vW - uCam) / dist, dist, ins, tr); o = vec4((c * tr + ins) * cov, cov);
}`;
const quad = (() => { const p = new THREE.BufferAttribute(new Float32Array([-1, 0, 0, 1, 0, 0, 1, 1, 0, -1, 1, 0]), 3), i = new THREE.BufferAttribute(new Uint16Array([0, 1, 2, 0, 2, 3]), 1); return { p, i }; })();
let gm = null, fm = null;
export class LineSet {
  constructor(engine, lines, { model = null, shadow = true } = {}) {
    const n = lines.n, g = new THREE.InstancedBufferGeometry(); g.setAttribute('position', quad.p); g.setIndex(quad.i); const ab = new THREE.InstancedInterleavedBuffer(lines.d.slice(0, n * 8), 8); g.setAttribute('iA', new THREE.InterleavedBufferAttribute(ab, 4, 0)); g.setAttribute('iB', new THREE.InterleavedBufferAttribute(ab, 4, 4)); g.setAttribute('iC', new THREE.InstancedBufferAttribute(lines.c.slice(0, n * 4), 4, true)); g.setAttribute('iO', new THREE.InstancedBufferAttribute(lines.o.slice(0, n * 4), 4)); g.instanceCount = n;
    const bb = new THREE.Box3(), v = new THREE.Vector3(); for (let i = 0; i < n * 8; i += 4) bb.expandByPoint(v.set(lines.d[i], lines.d[i + 1], lines.d[i + 2])); g.boundingBox = bb; g.boundingSphere = bb.getBoundingSphere(new THREE.Sphere()); g.boundingSphere.radius += 1;
    const v0 = engine.view, one = { uModel: { value: new THREE.Matrix4() }, uPrevModel: { value: new THREE.Matrix4() } };
    gm ??= gMaterial({ name: 'spars', vert: GV, frag: GF, side: THREE.DoubleSide, uniforms: { uProj: v0.uProj, uRes: v0.uRes, ...one } });
    fm ??= Object.assign(new THREE.RawShaderMaterial({ glslVersion: THREE.GLSL3, side: THREE.DoubleSide, transparent: true, depthTest: false, depthWrite: false, blending: THREE.CustomBlending, blendEquation: THREE.AddEquation, blendSrc: THREE.OneFactor, blendDst: THREE.OneMinusSrcAlphaFactor, vertexShader: FV, fragmentShader: FF, uniforms: { ...v0, ...engine.skyU, ...engine.sky.haze, ...engine.shadows.uniforms, uSH: engine.ambient.uSH, uTime: frame.uTime, uModel: { value: new THREE.Matrix4() }, uPrevModel: { value: new THREE.Matrix4() } } }), { name: 'rigging' });
    this.M = new THREE.Matrix4(); this.P = new THREE.Matrix4(); this.n = n; this.meshes = []; if (model) { this.M.copy(model); this.P.copy(model); }
    for (const [scene, mat] of [[engine.opaque, gm.main], [engine.forward, fm], [engine.casters, gm.shadow]]) { if (scene === engine.casters && !shadow) continue; const o = new THREE.Mesh(g, mat); o.matrixAutoUpdate = false; o.matrix.copy(this.M); o.matrixWorld.copy(this.M); o.onBeforeRender = () => { mat.uniforms.uModel.value = this.M; mat.uniforms.uPrevModel.value = this.P; mat.uniformsNeedUpdate = true; }; o.renderOrder = 1; scene.add(o); this.meshes.push(o); }
  }
  setMatrix(m, first) { if (first) this.P.copy(m); else this.P.copy(this.M); this.M.copy(m); for (const o of this.meshes) { o.matrix.copy(m); o.matrixWorld.copy(m); } }
  set visible(v) { for (const o of this.meshes) o.visible = v; }
}
