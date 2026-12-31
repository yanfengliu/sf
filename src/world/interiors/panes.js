import * as THREE from 'three';
import { COMMON, GAIN, SHLIGHT } from '../../engine/common.js';
import { frame } from '../../engine/materials.js';
import { VIEW } from '../../engine/renderer.js';
import { SKY_SAMPLE, AERIAL } from '../../engine/sky.js';
import { SHADOW } from '../../engine/shadows.js';
import { INDOORS } from './light.js';
import { HUNG, hinges } from './hinges.js';
import { PANES } from '../buildings/glass.js';
import { TABLE as T } from './cell.js';

// Glass one can see through, in front of the rooms that are really there. It takes the place of the painted panes of the houses (buildings/material.js) and mirrors the street exactly as the light pass does for those, so the change shows only behind the glass.
// Two materials over the same panes: one for whoever stands outside, one for whoever stands in the room and sees it mirrored in the dark window at night.
export const PANE = { position: [Float32Array, 3], aN: [Int8Array, 4, true], aUv: [Int16Array, 4], aSd: [Uint8Array, 4], aRoom: [Uint16Array, 2] };

// list: the panes of a room as cell.js gives them. slot: its line in the tables of light. A pane of an open window carries the places it has in the closed one, so that bars, dust and waves in the glass go with it.
export function glassOf(list, slot) {
  const n = list.length * 4, g = { position: new Float32Array(n * 3), aN: new Int8Array(n * 4), aUv: new Int16Array(n * 4), aSd: new Uint8Array(n * 4), aRoom: new Uint16Array(n * 2), index: new Uint32Array(list.length * 6) }, b = [1e9, 1e9, 1e9, -1e9, -1e9, -1e9];
  list.forEach((p, i) => {
    const w = Math.hypot(p.a[0], p.a[2]), [pu, pv] = p.at ?? [0, 0], [W, H] = p.whole ?? [w, p.h], f = -p.a[0] * p.n[2] + p.a[2] * p.n[0] < 0 ? -1 : 1; // the pane's own u runs with the outside on the right, as on the painted ones
    [[-1, -1], [1, -1], [1, 1], [-1, 1]].forEach(([s, t], j) => { const v = i * 4 + j, x = [p.c[0] + p.a[0] * s * f, p.c[1] + p.h * t, p.c[2] + p.a[2] * s * f]; for (let k = 0; k < 3; k++) { b[k] = Math.min(b[k], x[k]); b[3 + k] = Math.max(b[3 + k], x[k]); } g.position.set(x, v * 3); g.aN.set([p.n[0] * 127, 0, p.n[2] * 127, 0].map(Math.round), v * 4); g.aUv.set([s * w + pu * f, t * p.h + pv, W, H].map(k => Math.round(k * 512)), v * 4); g.aSd.set([p.seed ?? 0, p.frame ?? 1, p.side ?? 0, p.mark ?? 0], v * 4); g.aRoom[v * 2] = slot; });
    const k = i * 4, ax = p.a[0] * f, az = p.a[2] * f; g.index.set(-az * p.n[0] + ax * p.n[2] > 0 ? [k, k + 1, k + 2, k, k + 2, k + 3] : [k, k + 2, k + 1, k, k + 3, k + 2], i * 6);
  }); return { g, n, ball: [(b[0] + b[3]) / 2, (b[1] + b[4]) / 2, (b[2] + b[5]) / 2, Math.hypot(b[3] - b[0], b[4] - b[1], b[5] - b[2]) / 2 + 0.05] };
}

const VERT = /* glsl */`precision highp float; precision highp sampler2D; ${HUNG}
in vec3 position; in vec4 aN, aUv, aSd; in vec2 aRoom; uniform mat4 projectionMatrix, viewMatrix; uniform sampler2D tRoom; out vec3 vW; flat out vec3 vN; out vec4 vUv; flat out vec4 vS; flat out int vRoom; flat out float vFade; flat out vec4 vOut; // the way out of the house, and how far the leaf this glass sits in has turned into the hall
void main() { vRoom = int(aRoom.x + 0.5); vec3 p = position, was = p, n = normalize(aN.xyz), n0 = n; if (aSd.w > 0.5) hung(int(aSd.w + 0.5), p, was, n); vOut = vec4(n0, clamp(-dot(hungBy, n0.xz), 0.0, 1.0)); vW = p; vN = n; vUv = aUv / 512.0; vS = aSd; vFade = texelFetch(tRoom, ivec2(${T.STATE}, vRoom), 0)[int(aSd.z + 0.5)]; gl_Position = vFade > 0.002 ? projectionMatrix * viewMatrix * vec4(p, 1.0) : vec4(2.0, 2.0, 2.0, 1.0); }`;
const HEAD = /* glsl */`
in vec3 vW; flat in vec3 vN; in vec4 vUv; flat in vec4 vS; flat in int vRoom; flat in float vFade; flat in vec4 vOut; out vec4 o;
float bnd(float x, float a, float b, float w) { w = max(w, 1e-5); return sat((min(x + 0.5 * w, b) - max(x - 0.5 * w, a)) / w); }
float ln(float x, float at, float w, float px) { return bnd(x, at - w * 0.5, at + w * 0.5, px); }
// Share of the pixel that is frame or bar and not glass: the same numbers as bars() on the painted panes, and as the sashes in solids.js.
float bars(vec2 p, float hw, float hh, float id, vec2 px) {
  int f = int(id + 0.5), kind = f & 7; if (kind == 7) return 0.0; int nx = (f >> 3) & 7; bool ny = (f & 64) != 0; float b = max(max(1.0 - bnd(p.x, -hw + 0.05, hw - 0.05, px.x), 1.0 - bnd(p.y, -hh + 0.06, hh - 0.05, px.y)), 0.0);
  if (kind == 1) b = max(b, ln(p.y, 0.0, 0.05, px.y)); else if (kind == 2) { float n = max(1.0, floor(2.0 * hw / 0.62 + 0.5)), w = 2.0 * hw / n, x = mod(p.x + hw, w); b = max(b, min(1.0, ln(x, 0.0, 0.09, px.x) + ln(x, w, 0.09, px.x))); if (nx > 1) b = max(b, ln(x, w * 0.5, 0.024, px.x)); } else if (kind == 3) b = max(b, ln(p.x, 0.0, 0.05, px.x)); else if (kind == 5) { float a = min(0.75, hw * 0.48); b = max(b, ln(abs(p.x), hw - a, 0.13, px.x)); if (abs(p.x) > hw - a) b = max(b, ln(p.y, 0.0, 0.05, px.y)); } else { float n = max(1.0, floor(2.0 * hw / 1.4 + 0.5)), w = 2.0 * hw / n, x = mod(p.x + hw, w); if (n > 1.0) b = max(b, min(1.0, ln(x, 0.0, 0.08, px.x) + ln(x, w, 0.08, px.x))); }
  if (nx > 1 && kind != 2) { float w = 2.0 * hw / float(nx), x = mod(p.x + hw, w); if (kind != 1 || p.y > 0.0) b = max(b, min(1.0, ln(x, 0.0, 0.024, px.x) + ln(x, w, 0.024, px.x))); } if (ny) { float h = hh * 0.5, y = mod(p.y + hh, h); if (kind != 1 || p.y > 0.0) b = max(b, min(1.0, ln(y, 0.0, 0.024, px.y) + ln(y, h, 0.024, px.y))); } return b;
}
`;
const OUTSIDE = HEAD + /* glsl */`
uniform sampler2D tEnv; uniform vec3 uGroundCol;
float h1(float n) { return fract(sin(n * 91.3458) * 47453.5453); }
${PANES}vec2 envBrdf(float r, float nv) { vec4 q = r * vec4(-1.0, -0.0275, -0.572, 0.022) + vec4(1.0, 0.0425, 1.04, -0.04); float a = min(q.x * q.x, exp2(-9.28 * nv)) * q.x + q.y; return vec2(-1.04, 1.04) * a + q.zw; }
float ggx(vec3 N, vec3 V, vec3 L, float r) { vec3 H = normalize(V + L); float a = max(r * r, 0.0016), nh = sat(dot(N, H)), nl = sat(dot(N, L)), nv = abs(dot(N, V)) + 1e-4, a2 = a * a, d = nh * nh * (a2 - 1.0) + 1.0, k = 0.5 * a; return a2 / (PI * d * d) * nl * 0.25 / ((nv * (1.0 - k) + k) * (nl * (1.0 - k) + k)); }
void main() {
  if (texelFetch(tDepth, ivec2(gl_FragCoord.xy), 0).r > gl_FragCoord.z * 1.0002) discard; vec2 p = vUv.xy, h = vUv.zw, gx = dFdx(p), gy = dFdy(p), px = vec2(length(vec2(gx.x, gy.x)), length(vec2(gx.y, gy.y))); float glass = (1.0 - bars(p, h.x, h.y, vS.y, px)) * vFade; if (glass < 0.004) discard;
  vec3 wp = vW, v = vW - uCam, L = uSun; float dist = length(v), ns = ign(gl_FragCoord.xy, uFrame); vec3 dir = v / dist, V = -dir, T = vec3(-vN.z, 0.0, vN.x), B = vec3(0.0, 1.0, 0.0);
  float seed = vS.x / 255.0, du = dustOf(p, h, seed, px, vnoise(p * vec2(17.0, 1.3) + seed * 40.0)); vec2 w = leanOf(p, seed); vec3 N = normalize(vN + T * w.x + B * w.y); const float rough = 0.035; const bool leaf = false; const float f0 = 0.075;
  float vis = 1.0; vec3 bounce = vec3(0.0), E = vec3(0.0); vec4 canyon = vec4(0.0);
  @AMBIENT@
  float nl = dot(N, L), nv = sat(dot(N, V)); vec3 R = reflect(dir, N); R.y = max(R.y, -0.98); @STRENGTH@ sp *= mix(1.0, smoothstep(-0.05, 0.35, dot(R, vOut.xyz)), vOut.w); /* in the hall it mirrors the street only where the ray leaves through the doorway */ vec4 rf = mirror(wp, N, R, 170.0, ns);
  vec3 q = normalize(vec3(R.x, abs(R.y) * 0.85 + 0.02, R.z)), er = textureLod(tEnv, vec2(atan(q.z, q.x) / (2.0 * PI), asin(clamp(q.y, -1.0, 1.0)) / PI + 0.5), rough * 7.0).rgb; er = mix(er, (uGroundCol * 1.1) * (uSunCol * max(L.y, 0.0) * 0.6 + uSH[0] * 0.886) / PI, sat(0.5 - R.y * 2.2) * 0.85) * mix(vis, 1.0, 0.15);
  float opp = canyon.w > 0.0 ? smoothstep(canyon.w * 1.25 + 0.02, canyon.w * 0.55, max(R.y, 0.0) / max(length(R.xz), 1e-3)) : 0.0; er = mix(er, canyon.rgb, opp * 0.85); vec3 c = mix(er, rf.rgb, rf.a) * sp + du * 0.9 * (1.0 - 0.8 * vOut.w) * (skyIrr(vN) * vis + bounce);
  if (nl > 0.0 && L.y > -0.01) { float sh = sunShadow(wp, vN, L, ns); if (sh > 0.0) c += du * uSunCol * sh * nl / PI + min(uSunCol * sh * ggx(N, V, L, rough) * (f0 + (1.0 - f0) * pow(1.0 - sat(dot(V, normalize(V + L))), 5.0)), vec3(400.0)); }
  vec3 ins, tr; aerial(uCam, dir, dist, ins, tr); o = vec4(max(c, vec3(0.0)) * tr * glass, mix(1.0, 0.92 * (1.0 - sp), glass)); }`;
const INSIDE = HEAD + GAIN + INDOORS + /* glsl */`
void main() {
  if (texelFetch(tDepth, ivec2(gl_FragCoord.xy), 0).r > gl_FragCoord.z * 1.0002) discard; vec2 p = vUv.xy, h = vUv.zw, gx = dFdx(p), gy = dFdy(p), px = vec2(length(vec2(gx.x, gy.x)), length(vec2(gx.y, gy.y))); float glass = (1.0 - bars(p, h.x, h.y, vS.y, px)) * vFade; if (glass < 0.004) discard;
  vec4 r0 = rT(vRoom, 0), r1 = rT(vRoom, 1); vec3 w = vW - r0.xyz, d = normalize(vW - uCam), R = reflect(d, -vN), P = vec3(dot(w.xz, r1.xy), w.y, dot(w.xz, r1.zw)), Q = vec3(dot(R.xz, r1.xy), R.y, dot(R.xz, r1.zw)); float f = 0.04 + 0.96 * pow(1.0 - sat(dot(d, vN)), 5.0), F = 2.0 * f / (1.0 + f); // both faces of the glass
  o = vec4(max(seen1(vRoom, P, Q, 0.002, 1.0, vec4(1.0)), vec3(0.0)) * uGain * F * glass, mix(1.0, 0.92 * (1.0 - F), glass)); }`;

// How strongly a pane mirrors, as the light pass has it: with three faces of glass as soon as panes there follow their rays beyond the first area (mirrorFar), before that like a smooth surface.
const strength = defs => (/mirrorFar/.test(defs) ? 'float f1 = 0.04 + 0.96 * pow(1.0 - nv, 5.0), sp = 3.0 * f1 / (1.0 + 2.0 * f1);' : 'vec2 eb = envBrdf(rough, nv); float sp = f0 * eb.x + eb.y;');
let made = null;
// -> { out, within }: materials for Pages (engine/batch.js), drawn after everything solid. Glass casts no shadow.
export function paneMaterials(engine, light) {
  if (made) return made; const none = new THREE.RawShaderMaterial({ glslVersion: THREE.GLSL3, name: 'no shadow', vertexShader: 'void main() { gl_Position = vec4(2.0); }', fragmentShader: 'precision highp float; out vec4 o; void main() { o = vec4(1.0); }' }); none.visible = false;
  const one = (name, side, fragmentShader, uniforms) => ({ through: true, shadow: none, main: new THREE.RawShaderMaterial({ glslVersion: THREE.GLSL3, name, side, transparent: true, depthWrite: false, depthTest: false, blending: THREE.CustomBlending, blendSrc: THREE.OneFactor, blendDst: THREE.SrcAlphaFactor, blendEquation: THREE.AddEquation, uniforms: { ...engine.view, ...hinges, ...uniforms }, defines: /FOGGY/.test(fragmentShader) ? { FOGGY: '' } : {} /* the renderer sets it on whatever joins its see-through things; set only then, the shader would be translated a second time, with the page standing still for half a second */, vertexShader: VERT, fragmentShader }) }), H = engine.hooks;
  return made = {
    out: one('glass from outside', THREE.FrontSide, COMMON + VIEW + SKY_SAMPLE + AERIAL + SHADOW + SHLIGHT + H.lightDefs + OUTSIDE.replace('@AMBIENT@', () => H.lightAmbient).replace('@STRENGTH@', strength(H.lightDefs)), { ...engine.skyU, ...engine.sky.haze, ...engine.shadows.uniforms, ...engine.ambient, ...H.uniforms, tEnv: { value: engine.sky.env.texture }, tRoom: light.u.tRoom }),
    within: one('glass from inside', THREE.BackSide, COMMON + VIEW + INSIDE, { ...light.u, uGain: frame.uGain }),
  };
}
