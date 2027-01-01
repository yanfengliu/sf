import * as THREE from 'three';
import { COMMON, GAIN } from '../../engine/common.js';
import { frame } from '../../engine/materials.js';
import { VIEW } from '../../engine/renderer.js';
import { INDOORS } from './light.js';
import { HUNG, hinges } from './hinges.js';

// Clear glass inside a house: before a picture, in the door of a cabinet, over the face of a clock, a jar. It is drawn after everything solid, and in every moment of a picture: what it mirrors is laid over what one sees through it.
// Before, it took a few dots of each picture for itself. In a film each dot then had its glass in one moment of 24 only, and because a dot counts more or less by where within its pixel it is taken, a fine lattice lay over every framed photograph.
// Its corners are those of the room (LAYOUT in pen.js), so it turns with the leaf of a door or cabinet it sits in. It throws no shadow.
const VERT = /* glsl */`precision highp float; precision highp sampler2D; ${HUNG}
in vec3 position; in vec4 aN, aUv, aSd, aVis; in vec2 aRoom; uniform mat4 projectionMatrix, viewMatrix; out vec3 vW, vN; out vec4 vVis; out vec2 vP; out float vAo; flat out int vRoom; flat out vec4 vS;
void main() { vS = aSd; vP = aUv.xy / 512.0; vec3 p = position, was = p, n = aN.xyz; if (aN.w < 0.0) hung(int(0.5 - aN.w * 127.0), p, was, n); vW = p; vN = n; vVis = aVis; vAo = aN.w < 0.0 ? 1.0 : aN.w; vRoom = int(aRoom.x + 0.5); gl_Position = projectionMatrix * viewMatrix * vec4(p, 1.0); }`;
const FRAG = /* glsl */`
in vec3 vW, vN; in vec4 vVis; in vec2 vP; in float vAo; flat in int vRoom; flat in vec4 vS; out vec4 o;
// Glass of a hundred years ago was blown and rolled: it stands in waves, long upwards and short across, in every pane its own. vS.z: how much (255: a slope of 1.1 degrees), vS.x: which. So windows and lamps in it sway as one goes by.
vec2 waves(vec2 p, float s) { return vec2(0.50 * sin(p.x * 43.0 + 2.1 * sin(p.y * 6.3 + s * 5.0) + s * 17.0) + 0.27 * sin(p.x * 97.0 + 3.0 * sin(p.y * 3.7 + s * 9.0) + s * 31.0), 0.33 * sin(p.y * 19.0 + 1.7 * sin(p.x * 9.0 + s * 3.0) + s * 23.0)); }
void main() {
  if (texelFetch(tDepth, ivec2(gl_FragCoord.xy), 0).r > gl_FragCoord.z * 1.0002) discard;
  vec4 r0 = rT(vRoom, 0), r1 = rT(vRoom, 1); vec3 w = vW - r0.xyz, d = normalize(vW - uCam), N = normalize(vN); if (dot(d, N) > 0.0) N = -N; if (vS.z > 0.5) { vec3 T = normalize(vec3(N.z, 0.0, -N.x)); vec2 a = waves(vP, vS.x / 255.0) * vS.z * 7.5e-5; N = normalize(N + T * a.x + cross(N, T) * a.y); } vec3 R = reflect(d, N);
  float f = 0.04 + 0.96 * pow(1.0 - sat(-dot(d, N)), 5.0), F = 2.0 * f / (1.0 + f); // both faces of the glass
  o = vec4(max(seen1(vRoom, vec3(dot(w.xz, r1.xy), w.y, dot(w.xz, r1.zw)), vec3(dot(R.xz, r1.xy), R.y, dot(R.xz, r1.zw)), 0.002, vAo, vVis), vec3(0.0)) * uGain * F, 1.0 - F); }`;
let made = null;
// none: the material that draws no shadow (panes.js).
export const clearGlass = (engine, light, none) => made ??= { through: true, shadow: none, main: new THREE.RawShaderMaterial({ glslVersion: THREE.GLSL3, name: 'rooms clear', transparent: true, depthWrite: false, depthTest: false, blending: THREE.CustomBlending, blendSrc: THREE.OneFactor, blendDst: THREE.SrcAlphaFactor, blendEquation: THREE.AddEquation, uniforms: { ...engine.view, ...hinges, ...light.u, uGain: frame.uGain }, vertexShader: VERT, fragmentShader: COMMON + VIEW + GAIN + INDOORS + FRAG }) };
