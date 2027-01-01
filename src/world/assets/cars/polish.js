// Polished brass and chrome of the close finish (close.js) in a vehicle that has pictures of its surroundings (around.js): rails, knobs and poles mirror the ceiling, the people and the street beyond them instead of the bare sky. Drawn over the lit picture; where the metal is tarnished it is left as it was lit.
//   const mat = polishOf(engine, around)   ->  the `coat` of a Part whose geometry comes from fine.js
import * as THREE from 'three';
import { frame } from '../../../engine/materials.js';
import { F } from './fine.js';
import { HAND } from './close.js';
import { LIT } from './shell.js';

const VERT = /* glsl */`precision highp float; in vec3 position; in vec4 normal; in vec3 aLoc; in vec4 aCol; in vec4 aMat; uniform mat4 projectionMatrix, modelMatrix, modelViewMatrix; uniform vec4 uTint, uRound; out vec3 vW, vN, vObj, vObjN, vLoc; out vec4 vCol; out float vWear; flat out vec4 vMat; flat out float vFade;
void main() { vW = (modelMatrix * vec4(position, 1.0)).xyz; vN = mat3(modelMatrix) * normal.xyz; vObj = position; vObjN = normal.xyz; vLoc = aLoc; vWear = normal.w; vCol = aCol; vMat = aMat; vFade = uTint.a; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); if (uRound.x < 0.5) gl_Position = vec4(2.0, 2.0, 2.0, 1.0); }`; // all corners or none, as in shell.js
const FRAG = LIT + HAND + /* glsl */`in vec3 vLoc; in float vWear; uniform mat4 modelMatrix;
void main() {
  int k = int(vMat.z + 0.5); if (k != ${F.BRASS} && k != ${F.CHROME}) discard; float d = texelFetch(tDepth, ivec2(gl_FragCoord.xy), 0).r; if (abs(d - gl_FragCoord.z) > gl_FragCoord.z * 5e-4 || (vFade < 0.999 && faded(vFade, uFrameNo))) discard;
  vec3 v = wayTo(), vx = dFdx(v), vy = dFdy(v), N = normalize(mat3(modelMatrix) * normalize(vObjN)) * (gl_FrontFacing ? 1.0 : -1.0); float dist = length(v); vec3 V = -v / dist; float nv = dot(N, V); if (nv < 0.02) { N = normalize(N + V * (0.02 - nv)); nv = 0.02; }
  float rough = vMat.x / 255.0, a = vMat.w / 255.0, wear = sat(vWear), t = 0.0; vec2 p = vLoc.xy + vLoc.z * 0.61; float big = vnoise(p * 23.0), mid = vnoise(p * 140.0), f = touch(p); vec3 tone = lin(vCol.rgb);
  if (int(vMat.z + 0.5) == ${F.BRASS}) { t = sat(a * 1.25 + 0.75 * (big - 0.5) + 0.30 * (mid - 0.5) - 1.1 * wear + 0.10); tone = mix(tone, tone * vec3(0.30, 0.24, 0.20) + vec3(0.012, 0.008, 0.004), t * 0.85); tone = mix(tone, tone * vec3(0.72, 0.62, 0.50), f * 0.5 * (1.0 - t)); rough = sat(mix(rough, 0.55, t) + 0.14 * f + 0.06 * (mid - 0.5)); } else rough = sat(rough + 0.10 * f + 0.05 * big * mid); // as in close.js
  vec3 R = reflect(-V, N), Rx = dFdx(R), Ry = dFdy(R); float bend = max(dot(Rx, Rx), dot(Ry, Ry)); if (bend > 0.09) { float k = 0.3 / sqrt(bend); Rx *= k; Ry *= k; } float wide = max(rough * rough, 0.004), w = 1.0 - smoothstep(0.30, 0.90, t); vec3 F = mix(tone, vec3(1.0), graze(nv, bend));
  vec3 c = mirrored(uCam + v, R, vx, vy, Rx, Ry, wide * 1.3) * uGain * mix(0.35, 1.0, sat(vCol.a * 1.6)) * F; float sp = sunIn(N, V, sqrt(wide * wide + 0.09 * min(bend, 2.0)), 0.02); if (sp > 1e-3) c += uSunCol * sunNear(v, vec3(0.0), N, 0.0, false, uCam + v, N, uSun, ign(gl_FragCoord.xy, uFrame)).b * sp * F;
  vec3 ins, tr; aerial(uCam, -V, dist, ins, tr); o = vec4(c * tr * w, 1.0 - w);
}`;
export const polishOf = (engine, around) => new THREE.RawShaderMaterial({ glslVersion: THREE.GLSL3, name: 'polish', side: THREE.DoubleSide, transparent: true, depthWrite: false, depthTest: false, blending: THREE.CustomBlending, blendSrc: THREE.OneFactor, blendDst: THREE.SrcAlphaFactor, blendEquation: THREE.AddEquation, vertexShader: VERT, fragmentShader: FRAG, uniforms: { ...engine.view, ...engine.skyU, ...engine.sky.haze, ...engine.shadows.uniforms, ...engine.nearby, uSH: engine.ambient.uSH, uGain: frame.uGain, uFrameNo: frame.uFrameNo, tEnv: { value: engine.sky.env.texture }, ...around.uniforms, uPrevModel: { value: new THREE.Matrix4() }, uTint: { value: new THREE.Vector4(1, 1, 1, 1) } } });
