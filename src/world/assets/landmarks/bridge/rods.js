import * as THREE from 'three';
import { COMMON, GAIN } from '../../../../engine/common.js';
import { ON_BAR, lampU } from '../../../../engine/lamps.near.js';
import { FINE } from '../../../../engine/macro.js';
import { frame } from '../../../../engine/materials.js';
import { VIEW } from '../../../../engine/renderer.js';
import { AERIAL, SKY_SAMPLE } from '../../../../engine/sky.js';
import { Strand } from '../lines.js';
import { LMSUN, sunU } from '../material.js';

// Rails, ladders, ropes and thin rods of the bridge. Like the thin members of all landmarks (../lines.js) they are ribbons that keep their width in light and shade even when they are far thinner than a pixel. Two things are added for whoever looks closely: they stand in the shade of what is before the sun, and round paint shines, so that a rail before a low sun has its bright edge.
const VERT = /* glsl */`precision highp float; precision highp int;
in vec3 position; in vec4 iA, iB, iC; uniform mat4 projectionMatrix, viewMatrix; uniform vec3 uCam; uniform vec2 uRes; uniform float uPx; ${ON_BAR}
out vec3 vW, vL; out float vD; flat out float vS, vR; flat out vec4 vC; flat out vec3 vT;
float awayFrom(vec3 a, vec3 b) { vec3 d = b - a; float t = clamp(dot(uCam - a, d) / max(dot(d, d), 1e-6), 0.0, 1.0); return max(distance(uCam, a + d * t), 0.5); }
void main() {
  float r = iA.w, away = awayFrom(iA.xyz, iB.xyz); vC = iC; vR = r; vT = normalize(iB.xyz - iA.xyz); vL = vec3(0.0); vS = 1.0; vD = 0.0; vW = iA.xyz; gl_Position = vec4(2.0, 2.0, 2.0, 1.0); if (2.0 * r * uPx / away > 3.0 || (iB.w > 0.0 && iB.w * uPx / away < 0.8)) return;
  vec4 a = viewMatrix * vec4(iA.xyz, 1.0), b = viewMatrix * vec4(iB.xyz, 1.0); if (a.z > -0.5 && b.z > -0.5) return; if (a.z > -0.5) a = mix(a, b, (-0.5 - a.z) / (b.z - a.z)); if (b.z > -0.5) b = mix(b, a, (-0.5 - b.z) / (a.z - b.z));
  vec4 ca = projectionMatrix * a, cb = projectionMatrix * b; vec2 sa = ca.xy / ca.w * uRes * 0.5, sb = cb.xy / cb.w * uRes * 0.5, d = sb - sa; float l = length(d); d = l > 1e-4 ? d / l : vec2(1.0, 0.0); vec2 n = vec2(-d.y, d.x);
  vec4 c = position.x < 0.5 ? ca : cb; float hw = r * uPx / c.w + 1.2; vec3 w = mix(iA.xyz, iB.xyz, position.x), sdw = cross(vT, normalize(uCam - w)), sv = mat3(viewMatrix) * sdw; vS = dot(sv.xy, n) < 0.0 ? -1.0 : 1.0; vW = w; vL = lampsOnBar(w, vT, normalize(uCam - w)); vD = position.y * hw * c.w; c.xy += (n * position.y * hw + d * (position.x - 0.5) * 0.5) * 2.0 / uRes * c.w; gl_Position = c; }`;
const FRAG = COMMON + VIEW + SKY_SAMPLE + AERIAL + FINE + GAIN + /* glsl */`
in vec3 vW, vL; in float vD; flat in float vS, vR; flat in vec4 vC; flat in vec3 vT; out vec4 o; uniform float uPx, uShow, uTile, uFrameNo; uniform vec3 uSH[9], uGroundCol; uniform vec4 uMacro, uFineAt; ${LMSUN}
vec3 lin(vec3 c) { return c * (c * (c * 0.305306011 + 0.682171111) + 0.012522878); }
vec3 skyIrr(vec3 n) { vec3 e = uSH[0] * 0.282095 * 3.141593 + (uSH[1] * n.y + uSH[2] * n.z + uSH[3] * n.x) * 0.488603 * 2.094395 + (uSH[4] * n.x * n.y + uSH[5] * n.y * n.z + uSH[7] * n.x * n.z) * 1.092548 * 0.785398 + uSH[6] * 0.315392 * (3.0 * n.z * n.z - 1.0) * 0.785398 + uSH[8] * 0.546274 * (n.x * n.x - n.y * n.y) * 0.785398; return max(e, vec3(0.0)) / PI; }
// What gloss of the paint (roughness 0.4) sends on, times the cosine to the sun.
float gloss(vec3 m, vec3 V, vec3 L) { float nl = dot(m, L), nv = max(dot(m, V), 0.02); if (nl <= 0.0) return 0.0; vec3 H = normalize(V + L); float nh = sat(dot(m, H)), vh = sat(dot(V, H)), a2 = 0.0256, q = nh * nh * (a2 - 1.0) + 1.0, F = 0.045 + 0.955 * pow(1.0 - vh, 5.0), k = 0.08; return a2 / (PI * q * q) * F * nl / (4.0 * (nl * (1.0 - k) + k) * (nv * (1.0 - k) + k)); }
void main() {
  float d = texelFetch(tDepth, ivec2(gl_FragCoord.xy), 0).r; if (d > gl_FragCoord.z * 1.0002) discard;
  float w = 2.0 * vR * uPx * gl_FragCoord.w, F = 1.35, a = clamp((0.5 * (w + F) - abs(vD * gl_FragCoord.w)) / F, 0.0, min(w / F, 1.0)) * uShow; if (a <= 0.002) discard;
  vec3 v = vW - uCam; float dist = length(v); vec3 V = -v / dist, T = vT, L = uSun, alb = lin(vC.rgb); float tv = dot(T, V), tl = dot(T, L); vec3 vp = V - T * tv, lp = L - T * tl; float lv = max(length(vp), 1e-3), ll = max(length(lp), 1e-3), ph = acos(clamp(dot(vp, lp) / (lv * ll), -1.0, 1.0));
  vec3 n = vp / lv, up = lp - n * dot(lp, n); up = length(up) > 1e-4 ? normalize(up) : cross(T, n); // from the middle of the ribbon towards the side the sun is on
  float sun = ll * 0.25 * ((PI - ph) * cos(ph) + sin(ph)), shine = 0.0, near = smoothstep(1.4, 3.0, w), lit = vC.a;
  // Averaged over the width of the rod: only a strip of it, from ph - 90 to 90 degrees off the line of sight, is seen and lit.
  for (int i = 0; i < 4; i++) { float t = ph - 0.5 * PI + (PI - ph) * (float(i) + 0.5) / 4.0; shine += gloss(n * cos(t) + up * sin(t), V, L) * cos(t) * (PI - ph) / 8.0; }
  if (near > 0.0) { float x = clamp(vD * gl_FragCoord.w / (0.5 * w), -0.96, 0.96); vec3 sd = cross(T, n), m = n * sqrt(1.0 - x * x) + sd * x * vS; sun = mix(sun, max(dot(m, L), 0.0), near); shine = mix(shine, gloss(m, V, L), near); n = normalize(mix(n, m, near)); }
  if (L.y > -0.02 && sun + shine > 0.0) { vec3 q = lp / ll; float fine = uMacro.w > 1.0 ? (uMacro.w - 1.0) * (1.0 - smoothstep(0.7, 0.8, distance(vW, uFineAt.xyz) / uFineAt.w)) : 0.0; lit *= sunNear(v + q * vR * 1.5, vec3(0.0), q, 0.0, false, vW + q * vR * 1.5, q, L, ign(gl_FragCoord.xy, uFrame)).b * mix(lmSun(int(uTile + 0.5), vW, q, L), 1.0, fine); }
  vec3 amb = skyIrr(normalize(n + vec3(0.0, 0.25, 0.0))) + uGroundCol * (uSunCol * max(L.y, 0.0) + uSH[0] * 0.886) / PI * 0.35; vec3 c = uSunCol * step(0.0, L.y) * lit * (alb * sun / PI + shine) + alb * (amb * mix(0.55, 1.0, vC.a) + vL * uGain);
  vec3 ins, tr; aerial(uCam, -V, dist, ins, tr); o = vec4((c * tr + ins) * a, 1.0 - a); }`;
let made = null;
export const rodMaterial = e => made ??= new THREE.RawShaderMaterial({ glslVersion: THREE.GLSL3, name: 'gg-rods', defines: { FOGGY: '' } /* drawn after the bank of fog, they fade in it by themselves */, side: THREE.DoubleSide, transparent: true, depthTest: false, depthWrite: false, blending: THREE.CustomBlending, blendSrc: THREE.OneFactor, blendDst: THREE.SrcAlphaFactor, blendEquation: THREE.AddEquation, uniforms: { ...e.view, ...e.skyU, ...e.sky.haze, ...e.ambient, ...lampU, ...e.shadows.uniforms, ...e.nearby, ...sunU, uFrameNo: frame.uFrameNo, uFineAt: frame.uFineAt, uGain: frame.uGain, uPx: { value: 1000 }, uShow: { value: 1 }, uTile: { value: 0 } }, vertexShader: VERT, fragmentShader: FRAG });
// lines: { A, B, K, n } in metres of the city, see ../members.js. Thicker than three pixels they are bars like those of all landmarks.
export class Rods extends Strand {
  constructor(e, name, lines, tile) { super(e, lines, name); const m = this.rib.material = rodMaterial(e), u = m.uniforms; this.rib.onBeforeRender = () => { u.uShow.value = this.show; u.uTile.value = tile; u.uPx.value = this.k; m.uniformsNeedUpdate = true; }; this.rib.onAfterRender = () => {}; this.rib.renderOrder = 1; }
  update(p, k) { this.k = k; super.update(p, k); }
}
