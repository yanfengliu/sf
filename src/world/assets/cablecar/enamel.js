// The outside of a cable car for a lens a few metres away: enamel laid on with a brush over boards that are never quite even, frames of varnished wood, canvas under many coats of paint on the roof; dust of the road on the steps, rain marks below the sills, paint chipped where edges are knocked.
//   const { mat, coat } = enamelOf(engine, around, { seed })     for the Part of the body made by cab.js: mat goes to the G-buffer, coat is the gloss drawn over it once it is lit, with the street in it (../cars/around.js)
// Colour and gloss are two things, as in ../cars/shell.js: without pictures of the street the paint has the satin finish it has in the city; with them it is matt below and the gloss lies over it.
// How much sky and street reach a place is not in the colour here but beside it (vCol.a, see applyLight in bake.js): it dims the light of the sky and leaves the sun alone, for that has shadows of its own.
import * as THREE from 'three';
import { gMaterial, FLAG, frame } from '../../../engine/materials.js';
import { KIND } from '../../kit.js';
import { decalTexture } from '../../decals.js';
import { LIT } from '../cars/shell.js';
import { OAKEN } from '../cars/close.js';

const VERT = /* glsl */`
in vec3 position; in vec4 normal; in vec4 aCol; in vec4 aMat; in vec3 aUv; uniform mat4 uPrevModel, modelViewMatrix; uniform vec4 uTint;
#ifndef SHADOW
out vec4 vCol; flat out vec4 vMat; out vec3 vUv, vObj, vObjN;
#endif
flat out float vFade;
void main() { vFade = uTint.a; emitRel(mat3(modelMatrix) * position + relTo(modelMatrix[3].xyz), (uPrevModel * vec4(position, 1.0)).xyz, normalize(mat3(modelMatrix) * normal.xyz)); gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
#ifndef SHADOW
  vCol = aCol; vMat = aMat; vUv = aUv; vObj = position; vObjN = normal.xyz;
#endif
}`;
// What the years have done, worked out from the place on the car, in metres. Glossy is everything util.js calls enamel or deep, the black iron, the panel with the name, and the painted or frosted panes of the lantern.
const GLOSSY = `(int(m.z + 0.5) == ${KIND.PLAIN} && m.x < 132.0 || int(m.z + 0.5) == ${KIND.PAINT})`;
const YEARS = /* glsl */`uniform vec4 uAge; // how much dust, how much is chipped, a number of its own
bool glossy(vec4 m) { return ${GLOSSY}; }
bool varnished(vec3 c, vec4 m) { return int(m.z + 0.5) == ${KIND.PLAIN} && m.x < 132.0 && c.r > 1.9 * c.b && c.g > 0.42 * c.r; } // what the city paints in the colour of varnished wood
vec2 plane(vec3 o, vec3 n) { vec3 a = abs(n); return a.y > 0.72 ? o.zx : a.x > a.z ? o.zy : o.xy; } // x along the board, y up
// x: how much of the spot dust covers, y: how much of the paint is gone, z: how far rain has drawn dirt down over it. edge: 1 where the surface turns within a finger's breadth
vec3 years(vec3 o, vec3 n, float edge, float px) {
  vec2 p = plane(o, n) + uAge.z; float up = sat(n.y), a = vnoise(p * 2.1), run = 0.6 * vnoise(vec2(p.x * 41.0, p.y * 2.2)) + 0.4 * vnoise(vec2(p.x * 128.0, p.y * 5.3)), low = smoothstep(1.05, 0.36, o.y);
  float d = (0.015 + 0.17 * up * up * (0.35 + a) + low * low * (0.05 + 0.12 * a + 0.18 * low * low) * (0.7 + 0.6 * run)) * uAge.x, w = 0.03 + 9.0 * px, few = vnoise(p * 6.3 + 4.0), tooth = 0.30 * vnoise(p * 97.0) + 0.38 * vnoise(p * 270.0) + 0.32 * vnoise(p * 760.0);
  return vec3(sat(d), smoothstep(-w, w, edge * (0.10 + 1.15 * few * few) * uAge.y - tooth), smoothstep(0.48, 0.88, run) * (1.0 - up) * (0.5 + 0.8 * a)); }
`;
const FRAG = /* glsl */`
in vec4 vCol; flat in vec4 vMat; in vec3 vUv, vObj, vObjN; flat in float vFade; uniform sampler2D tDecal; uniform vec4 uRound;
bool faded(float a, float f) { float n = fract(52.9829189 * fract(dot(gl_FragCoord.xy + 5.588238 * f, vec2(0.06711056, 0.00583715)))); return a > 0.0 ? n > a : n < -a; }
vec3 lin(vec3 c) { return c * (c * (c * 0.305306011 + 0.682171111) + 0.012522878); }
${OAKEN}${YEARS}
void main() {
  if (vFade < 0.999 && faded(vFade, uFrameNo)) discard;
  int kind = int(vMat.z + 0.5); float rough = vMat.x / 255.0, metal = vMat.y / 255.0, aux = vMat.w / 255.0, oaux = 0.0, flag = 0.0, ao = vCol.a; vec3 ox = dFdx(vObj), oy = dFdy(vObj), N = normalize(vN), n = normalize(vObjN), nx = dFdx(n), ny = dFdy(n), dn = abs(nx) + abs(ny); float px = max(length(ox), length(oy)), edge = smoothstep(35.0, 120.0, max(length(nx), length(ny)) / max(px, 1e-5)); if (!gl_FrontFacing) { N = -N; n = -n; }
  vec3 c = lin(vCol.rgb); if (vUv.z > -0.5) { vec4 t = texture(tDecal, vUv.xy, uMipBias); c = mix(c, t.rgb, t.a); } vec3 o = vObj, y = years(o, n, edge, px); float n1 = vnoise3(o * 3.1 + uAge.z); vec2 p = plane(o, n);
  if (kind == ${KIND.PLAIN} && abs(vMat.x - 199.0) < 2.5) { // the roof: widths of canvas with a lap every 91 cm, thick old paint that has cracked in places, soot where nobody can wipe
    vec2 q = o.xz; float lap = abs(fract((o.z + 3.1) / 0.914 + 0.5) - 0.5) * 0.914, line = abs(vnoise(q * 23.0) - 0.5) + 0.4 * abs(vnoise(q * 61.0) - 0.5), foot = abs(abs(o.x) - 0.66);
    c *= 0.88 + 0.16 * vnoise(q * 3.7) + 0.13 * vnoise(q * 19.0) + 0.05 * vnoise(q * 210.0) * seen(0.005, px); c *= 1.0 - 0.34 * smoothstep(0.045, 0.004, lap) * (0.3 + 0.9 * vnoise(q * 9.0)); c *= 1.0 - 0.5 * seen(0.006, px) * smoothstep(0.040, 0.0, line) * smoothstep(0.42, 0.72, vnoise(q * 1.7 + 5.0)); if (o.y < 2.92) c *= 1.0 - 0.30 * smoothstep(0.10, 0.0, foot) * (0.4 + vnoise(q * 13.0));
    c = mix(c, vec3(0.20, 0.175, 0.15), 0.20 * y.z); rough = 0.84; y = vec3(0.0); }
  else if (kind == ${KIND.WOOD} || varnished(vCol.rgb, vMat)) { // boards and frames under varnish: along the car, across it at its ends, upright in the posts there and in the frames of the windows
    bool post = kind == ${KIND.WOOD} ? (abs(n.z) > 0.5 && (abs(o.x) > 0.93 || abs(abs(o.x) - 0.345) < 0.048) || abs(n.x) > 0.5 && abs(o.z) > 4.0) && o.y < 2.49 : o.y > 1.68 && o.y < 2.36; vec3 q = post ? o.yxz : abs(n.z) > 0.6 ? o.xyz : o.zxy; q.z += 0.31 * floor(q.y / 0.0965); q += vCol.rgb * 3.7; vec4 w = oak(q, px); float fib = w.z - 0.5, band = vnoise(vec2(q.x * 1.9, (q.y + 0.71 * q.z) * 44.0)) - 0.5;
    c *= (1.12 - 0.40 * w.x + 0.36 * fib + 0.24 * w.w + 0.34 * band) * (0.86 + 0.28 * n1) * (1.0 - 0.72 * w.y); c = mix(c, mix(vec3(0.42, 0.27, 0.145), vec3(0.31, 0.215, 0.13), n1) * (0.9 + 0.3 * fib), y.y); rough = mix(glossy(vMat) && uRound.x > 0.5 ? 0.98 : rough, 0.86, y.y); }
  else if (kind == ${KIND.RUBBER}) { c *= vec3(1.10, 1.0, 0.88) * (0.85 + 0.35 * n1); rough = 0.88; }
  else if (kind == ${KIND.METAL}) { c *= 0.84 + 0.28 * n1; rough = sat(rough * (0.85 + 0.5 * n1) + 0.10 * (vnoise(p * 57.0) - 0.5)); }
  else if (kind == ${KIND.GLASS}) { flag = ${FLAG.GLASS}.0; rough = 0.04; }
  else if (kind == ${KIND.LIGHT}) { oaux = aux * 24.0; rough = 0.3; }
  else if (kind == ${KIND.INTERIOR}) { ao *= n.y < -0.5 ? 0.34 : 0.26; c *= 0.86 + 0.28 * n1; } // a cabin sees the sky through its windows alone; ceilings have the light of the street from below
  else { bool g = glossy(vMat); float brush = seen(0.004, px) * (streak(p, 0.13, 0.0023) - 0.5) + 0.6 * (streak(p + 7.0, 0.21, 0.0105) - 0.5); c *= 0.95 + 0.10 * n1 + (g ? 0.07 * brush : 0.0); if (g && uRound.x > 0.5) { c *= 1.0 - metal; metal = 0.0; rough = 0.98; } else rough = sat(rough + 0.12 * (n1 - 0.5)); // under a gloss that mirrors the street the paint keeps next to no shine of its own: deep red would turn grey
    if (g) { c = mix(c, c * vec3(0.66, 0.62, 0.57), 0.34 * y.z); bool iron = lum(lin(vCol.rgb)) < 0.012 && vCol.r < vCol.b * 1.6; vec3 bare = iron ? vec3(0.10, 0.082, 0.070) : o.y < 1.0 && abs(n.x) > 0.5 ? vec3(0.17, 0.15, 0.13) : vec3(0.37, 0.275, 0.185) * (0.7 + 0.5 * streak(p, 0.02, 0.0007)); /* black iron, sheet of the apron, wood above it */ c = mix(c, bare, y.y); rough = mix(rough, 0.86, y.y); } }
  if (kind != ${KIND.INTERIOR} && kind != ${KIND.LIGHT}) { c = mix(c, vec3(0.300, 0.262, 0.212), y.x); rough = mix(rough, 0.92, y.x); }
  { float al = rough * rough; rough = sqrt(sqrt(min(1.0, al * al + 0.5 * dot(dn, dn)))); } // an edge narrower than a point of the picture, as in ../cars/shell.js
  writeG(c, N, rough, metal, flag, oaux, ao);
}`;

const OVER = /* glsl */`precision highp float; in vec3 position; in vec4 normal; in vec4 aCol; in vec4 aMat; uniform mat4 projectionMatrix, modelMatrix, modelViewMatrix; uniform vec4 uTint, uRound; out vec3 vW, vN, vObj, vObjN; out vec4 vCol; flat out vec4 vMat; flat out float vFade;
void main() { vW = (modelMatrix * vec4(position, 1.0)).xyz; vN = mat3(modelMatrix) * normal.xyz; vObj = position; vObjN = normal.xyz; vCol = aCol; vMat = aMat; vFade = uTint.a; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); if (uRound.x < 0.5) gl_Position = vec4(2.0, 2.0, 2.0, 1.0); }`; // all corners or none, as in ../cars/shell.js
const COAT = 'float seen(float size, float px) { return 1.0 - smoothstep(size * 0.3, size, px); }\nfloat streak(vec2 p, float l, float w) { return vnoise(vec2(p.x / l, p.y / w)); }\n' + YEARS + /* glsl */`uniform mat4 modelMatrix;
void main() {
  { vec4 m = vMat; if (!(${GLOSSY})) discard; } float d = texelFetch(tDepth, ivec2(gl_FragCoord.xy), 0).r; if (abs(d - gl_FragCoord.z) > gl_FragCoord.z * 5e-4 || (vFade < 0.999 && faded(vFade, uFrameNo))) discard;
  vec3 v = wayTo(), vx = dFdx(v), vy = dFdy(v), n = normalize(vObjN), nx = dFdx(n), ny = dFdy(n); float dist = length(v), px = max(length(vx), length(vy)), edge = smoothstep(35.0, 120.0, max(length(nx), length(ny)) / max(px, 1e-5)); vec3 V = -v / dist; if (!gl_FrontFacing) n = -n; vec3 y = years(vObj, n, edge, px); vec2 p = plane(vObj, n);
  vec3 b = 0.020 * bumps(vObj / 0.190 + 3.0) + 0.0060 * seen(0.03, px) * bumps(vObj / 0.034 + 7.0); b.y += 0.010 * seen(0.004, px) * (streak(p, 0.13, 0.0023) - 0.5) * (1.0 - abs(n.y)); bool glass = vMat.x < 80.0; if (glass) b *= 0.12; // boards that have moved, and the marks of the brush along them; the small panes of the lantern are even
  vec3 N = normalize(mat3(modelMatrix) * normalize(n + b)); float nv = max(dot(N, V), 0.0); if (nv <= 0.0) N = normalize(N - V * dot(N, V)); vec3 R = reflect(-V, N), Rx = dFdx(R), Ry = dFdy(R); float bend = max(dot(Rx, Rx), dot(Ry, Ry)); if (bend > 0.49) { float k = 0.7 / sqrt(bend); Rx *= k; Ry *= k; }
  float F = 0.030 + 0.970 * graze(nv, bend), clean = (1.0 - 0.92 * y.x) * (1.0 - 0.9 * y.y) * (1.0 - 0.35 * y.z), soft = (glass ? 0.002 : 0.016) + 0.05 * y.x + 0.03 * y.z + (glass ? 0.0 : 0.018 * vnoise(p * 31.0)), open = sat(vCol.a * 1.5); // what little sky reaches is dark in the mirror too
  vec3 c = mirrored(uCam + v, R, vx, vy, Rx, Ry, soft) * uGain * F * open; float sp = sunIn(N, V, sqrt(sat(2.0e-5 + 0.09 * min(bend, 4.0) + soft * soft * 0.5)), 0.05); if (sp * F > 1e-3) c += uSunCol * sunNear(v, vec3(0.0), N, 0.0, false, uCam + v, N, uSun, ign(gl_FragCoord.xy, uFrame)).b * sp * F;
  vec3 ins, tr; aerial(uCam, -V, dist, ins, tr); o = vec4(c * tr * clean, 1.0 - F * clean);
}`;
export function enamelOf(engine, around, { dust = 1, chipped = 1, seed = 1 } = {}) {
  const own = { ...around.uniforms, uAge: { value: new THREE.Vector4(dust, chipped, seed * 3.7 % 29, 0) }, uPrevModel: { value: new THREE.Matrix4() }, uTint: { value: new THREE.Vector4(1, 1, 1, 1) } };
  return { mat: gMaterial({ name: 'enamel', vert: VERT, frag: FRAG, side: THREE.DoubleSide, uniforms: { ...own, tDecal: { value: decalTexture() } } }),
    coat: new THREE.RawShaderMaterial({ glslVersion: THREE.GLSL3, name: 'enamel-coat', side: THREE.DoubleSide, transparent: true, depthWrite: false, depthTest: false, blending: THREE.CustomBlending, blendSrc: THREE.OneFactor, blendDst: THREE.SrcAlphaFactor, blendEquation: THREE.AddEquation, vertexShader: OVER, fragmentShader: LIT + COAT, uniforms: { ...engine.view, ...engine.skyU, ...engine.sky.haze, ...engine.shadows.uniforms, ...engine.nearby, uSH: engine.ambient.uSH, uGain: frame.uGain, uFrameNo: frame.uFrameNo, tEnv: { value: engine.sky.env.texture }, ...own } }) };
}
