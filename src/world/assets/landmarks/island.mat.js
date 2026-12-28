import * as THREE from 'three';
import { movingSteps } from '../../../../regions/soma/entrances/steps.js';
import { gMaterial, FLAG } from '../../../engine/materials.js';
import { LMSUN, sunU } from './material.js';
import { ISLAND } from './data.js';
import { whole } from '../../flat.js';

// Surfaces of Alcatraz: an adaptive mesh over the 1 m survey, shaded with a 1 m normal map, the aerial photograph on level ground and procedural rock on the cliffs; lumpy crowns for scrub and trees.
// island.js works out the numbers, mostly in a helper; Context.special() brings them here.
const { n: N, x0: X0, z0: Z0, cx: CX, cz: CZ, cw: CW, ch: CH } = ISLAND;
const VERT = /* glsl */`in vec3 position; void main() { emit(position, position, vec3(0.0, 1.0, 0.0)); }`;
const FRAG = /* glsl */`
uniform sampler2D tCol, tNrm; uniform vec4 uGrid, uPic; uniform float uTile; ${LMSUN}
vec3 lin(vec3 c) { return c * (c * (c * 0.305306011 + 0.682171111) + 0.012522878); }
float ridge(float n) { return 1.0 - abs(2.0 * n - 1.0); }
// Relief of broken sandstone, in metres: steep joints, blocks, chips. w fades each scale as it falls below a pixel.
float rockH(vec3 p, vec3 w) { p.y += p.x * 0.16 - p.z * 0.09; return -1.5 * w.x * pow(ridge(vnoise3(p * vec3(0.15, 0.085, 0.15))), 4.0) - 0.9 * w.y * pow(ridge(vnoise3(p * vec3(0.46, 0.38, 0.46) + 4.0)), 2.5) + 0.7 * w.y * vnoise3(p * vec3(0.6, 0.85, 0.6) + 17.0) + 0.36 * w.z * vnoise3(p * vec3(1.6, 1.9, 1.6) + 9.0); }
vec3 slopeOf(vec3 p, float s) { const vec2 k = vec2(1.0, -1.0); return k.xyy * vnoise3(p * s + k.xyy * 0.35) + k.yyx * vnoise3(p * s + k.yyx * 0.35) + k.yxy * vnoise3(p * s + k.yxy * 0.35) + k.xxx * vnoise3(p * s + k.xxx * 0.35); }
void main() {
  vec4 t = texture(tNrm, (vWorld.xz - uGrid.xy + 0.5) / uGrid.z, uMipBias); vec2 g = t.xy * 2.0 - 1.0; vec3 N = normalize(vec3(g.x, sqrt(max(0.02, 1.0 - dot(g, g))), g.y)); float ao = t.z, px = max(length(dFdx(vWorld)), length(dFdy(vWorld))) * 0.7, h = vWorld.y, steep = 1.0 - N.y;
  vec3 a = texture(tCol, (vWorld.xz - uPic.xy) / uPic.zw, uMipBias).rgb, q = vWorld; float la = lum(a), green = smoothstep(-0.002, 0.022, a.g - max(a.r, a.b)) * smoothstep(0.36, 0.2, la); vec3 w = vec3(sat(2.0 - px * 0.25), sat(1.6 - px * 0.55), sat(1.4 - px * 1.2));
  float n1 = vnoise3(q * 0.10), n2 = vnoise3(q * 0.33 + 7.0), n3 = mix(0.5, vnoise3(q * vec3(1.05, 0.7, 1.05) + 3.0), w.z), run = vnoise3(q * vec3(0.5, 0.045, 0.5) + 11.0), cl = smoothstep(0.12, 0.34, steep + (n3 - 0.5) * 0.10), rh = 0.0; vec3 rock = vec3(0.0), b = vec3(0.0);
  if (cl > 0.001) { // Franciscan sandstone: brown and fractured, whitened by birds on the exposed side, black where the tide reaches
    rh = rockH(q, w); const vec2 k = vec2(1.0, -1.0); const float e = 0.28; b = (k.xyy * rockH(q + k.xyy * e, w) + k.yyx * rockH(q + k.yyx * e, w) + k.yxy * rockH(q + k.yxy * e, w) + k.xxx * rockH(q + k.xxx * e, w)) / (4.0 * e);
    float deep = smoothstep(0.05, -1.15, rh); rock = mix(lin(vec3(0.335, 0.275, 0.21)), lin(vec3(0.56, 0.485, 0.385)), sat(n1 * 0.7 + n3 * 0.55 - 0.18)); rock = mix(rock, lin(vec3(0.46, 0.33, 0.21)), 0.5 * smoothstep(0.55, 0.8, n2)); 
    float lime = sat((la - 0.23) * 2.2 + (run - 0.52) * 2.0 + (n2 - 0.5) * 0.9 + (n3 - 0.5) * 0.6) * smoothstep(4.0, 10.0, h + (n1 - 0.5) * 7.0) * (1.0 - 0.75 * deep); rock = mix(rock, lin(vec3(0.72, 0.69, 0.63)) * (0.75 + 0.4 * n3), lime * 0.86); rock = mix(rock, lin(vec3(0.27, 0.29, 0.18)) * (0.6 + 0.8 * n3), green * 0.9); rock *= mix(1.0, 0.34, deep); ao *= mix(1.0, 0.45, deep); }
  float v2 = mix(0.5, vnoise3(q * 0.85 + 21.0), sat(1.5 - px * 0.7)), rough = smoothstep(0.34, 0.15, la) * smoothstep(0.30, 0.62, vnoise3(q * 0.27 + 31.0) * 0.6 + v2 * 0.45); green = max(green, rough * 0.8); vec3 soil = a * vec3(0.70, 0.725, 0.655) * (1.0 + (n3 - 0.5) * 0.3 + (n2 - 0.5) * 0.2); soil = mix(soil, mix(a * 0.62, lin(vec3(0.235, 0.265, 0.155)), 0.55) * (0.5 + 1.0 * v2), green); vec3 c = mix(soil, rock, cl);
  float wet = smoothstep(3.2, 1.4, h + (n2 - 0.5) * 2.4 + (n1 - 0.5) * 1.6); c = mix(c, lin(vec3(0.15, 0.135, 0.105)) * (0.6 + 0.8 * n3), wet * 0.93);
  vec3 d = slopeOf(q, 0.8) * 0.5 * sat(1.5 - px * 0.6) * green + slopeOf(q + 9.0, 3.1) * 0.16 * sat(1.3 - px * 2.6); b = b * 0.85 * cl + d; N = normalize(N - (b - N * dot(b, N)));
  writeG(c, N, mix(0.94, 0.45, wet), 0.0, ${FLAG.GLASS}.0, lmSun(int(uTile + 0.5), vWorld, N, uSunDir), ao);
}`;
// The ground: the helper's mesh over the survey, its picture of normals and the aerial photograph.
function ground(ctx, name, { mesh, px, img }, { tile }) {
  const g = whole(mesh);
  const tn = new THREE.DataTexture(px, N, N, THREE.RGBAFormat); tn.generateMipmaps = true; tn.minFilter = THREE.LinearMipmapLinearFilter; tn.magFilter = THREE.LinearFilter; tn.anisotropy = 8; tn.needsUpdate = true; const tc = new THREE.Texture(img); tc.colorSpace = THREE.SRGBColorSpace; tc.flipY = false; tc.generateMipmaps = true; tc.minFilter = THREE.LinearMipmapLinearFilter; tc.anisotropy = 16; tc.needsUpdate = true;
  const mat = gMaterial({ name: 'landmark-island', vert: VERT, frag: FRAG, uniforms: { tCol: { value: tc }, tNrm: { value: tn }, uGrid: { value: new THREE.Vector4(X0, Z0, N, 0) }, uPic: { value: new THREE.Vector4(CX, CZ, CW, CH) }, uTile: { value: tile }, ...sunU }, shadowSide: THREE.DoubleSide }); ctx.put(name, g, { tile, mat });
}

// ---- scrub and trees: lumpy crowns, one instance each ----
const LEAF_V = /* glsl */`
in vec3 position; in vec4 iP, iQ, iC;
#ifndef SHADOW
out vec3 vL; flat out vec4 vC; flat out vec3 vQ;
#endif
void main() {
  float s = iQ.y * 61.0; vec3 n = normalize(position); float d = 1.0 + (vnoise3(n * 1.7 + s) - 0.5) * 0.75 + (vnoise3(n * 4.1 + s) - 0.5) * 0.42; vec3 l = n * d; float c = cos(s), k = sin(s); vec3 w = iP.xyz + vec3(l.x * c + l.z * k, l.y * iQ.x, l.z * c - l.x * k) * iP.w; vec3 m = normalize(vec3(n.x * c + n.z * k, n.y / max(iQ.x, 0.35), n.z * c - n.x * k));
#ifndef SHADOW
  vL = l; vC = iC; vQ = vec3(iP.w, iQ.z, s);
#endif
  emit(w, w, m); }`;
const LEAF_F = /* glsl */`
in vec3 vL; flat in vec4 vC; flat in vec3 vQ; uniform float uTile; ${LMSUN}
vec3 lin(vec3 c) { return c * (c * (c * 0.305306011 + 0.682171111) + 0.012522878); }
void main() {
  vec3 N = normalize(vN), V = normalize(uCam - vWorld); float px = max(length(dFdx(vWorld)), length(dFdy(vWorld))), f1 = sat(1.5 - px * 0.9), f2 = sat(1.4 - px * 2.4), a = vnoise3(vWorld * 1.15 + vQ.z), b = vnoise3(vWorld * 3.3 + vQ.z), e = vnoise3(vWorld * 8.0);
  if (dot(N, V) < (0.16 + 0.5 * b * f2) * f1 * 0.62 * step(0.35, e + (1.0 - f2))) discard;
  const vec2 k = vec2(1.0, -1.0); vec3 g = (k.xyy * vnoise3(vWorld * 1.15 + vQ.z + k.xyy * 0.4) + k.yyx * vnoise3(vWorld * 1.15 + vQ.z + k.yyx * 0.4) + k.yxy * vnoise3(vWorld * 1.15 + vQ.z + k.yxy * 0.4) + k.xxx * vnoise3(vWorld * 1.15 + vQ.z + k.xxx * 0.4)) * f1 + (k.xyy * vnoise3(vWorld * 3.3 + vQ.z + k.xyy * 0.4) + k.yyx * vnoise3(vWorld * 3.3 + vQ.z + k.yyx * 0.4) + k.yxy * vnoise3(vWorld * 3.3 + vQ.z + k.yxy * 0.4) + k.xxx * vnoise3(vWorld * 3.3 + vQ.z + k.xxx * 0.4)) * f2; N = normalize(N - g * 0.55);
  float deep = mix(0.62, (0.35 + 0.95 * smoothstep(0.25, 0.72, a * 0.55 + b * 0.45)), f1) * (0.62 + 0.38 * smoothstep(-0.5, 0.7, vL.y)); vec3 c = lin(vC.rgb) * (0.72 + 0.7 * mix(0.5, b, f2)) * vec3(1.0 + 0.12 * (a - 0.5), 1.0, 1.0 - 0.2 * (a - 0.5)); writeG(max(c, vec3(0.008)) * mix(1.0, deep, 0.55), N, 0.86, 0.0, ${FLAG.GLASS}.0, lmSun(int(uTile + 0.5), vWorld, N, uSunDir) * mix(1.0, deep, 0.6), deep);
}`;
function scrub(ctx, name, { base, P, Q, C, ball }, { tile, ...opt }) {
  const g = new THREE.InstancedBufferGeometry(), n = P.length / 4; g.setIndex(new THREE.BufferAttribute(base.I, 1)); g.setAttribute('position', new THREE.BufferAttribute(base.P, 3)); g.setAttribute('iP', new THREE.InstancedBufferAttribute(P, 4)); g.setAttribute('iQ', new THREE.InstancedBufferAttribute(Q, 4)); g.setAttribute('iC', new THREE.InstancedBufferAttribute(C, 4, true)); g.instanceCount = n; g.boundingSphere = new THREE.Sphere(new THREE.Vector3(...ball.slice(0, 3)), ball[3]);
  const mat = gMaterial({ name: 'landmark-scrub', vert: LEAF_V, frag: LEAF_F, uniforms: { uTile: { value: tile }, ...sunU }, shadowSide: THREE.DoubleSide }); return ctx.put(name, g, { tile, mat, ...opt }); }
export const SPECIAL = { island: ground, scrub, movingSteps };
