// Water in drops: the shape a drop takes, and what one sees in it. Nothing of that is painted: a pixel follows its ray to the skin of the water, into it, to what the drop stands on or out again on the other side, and looks at what is there.
//   const { body, look, patch } = water(engine, { name, root, ground, uniforms, noise })     the materials of one sort of drops: ./dew.js on petals, ./leafdew.js on leaves
//   pool(engine, glow)      the uniforms they need besides their own; round(u, list, at) fills in what stands around, balls { at, r, c }
// Three passes: the shape as a black surface with the right depth and movement, so that shade, blur and whatever is in front of it are right (body); then, on top, what the drop shows (look). The light it throws on what it stands on is added there before that (patch).
// root: GLSL that says where the drops are. Besides its vertex attributes it has
//   vec3 corner()                     a corner of the box round the drop: -1 to 1, -1 to 1, 0 to 1
//   bool drop()                       puts up one drop with sits() and writes dSpot and dSkin; false: there is none
//   vec3 before()                     where its foot was one picture ago, from uAt
// ground: GLSL that says what a drop stands on, spots q in radii of the drop from its foot
//   vec3 ground(vec2 q, float px)     its colour there; px: millimetres to a pixel
//   bool covers(vec2 q)               whether it reaches that far
//   vec3 behind(vec3 c)               the share of the sun's light that comes through it from the other side
//   vec3 beside()                     colour of what stands around in a narrow corner
//   float daylight(float ao, float corner)   how much of the daylight arrives there; ao: of the place itself, corner: what the picture knows of things standing round it
//   vec3 passed(vec3 c)               the share of the daylight of its far side that comes through it
//   float soft()                      how a surface that is not quite even takes light from a low sun
import * as THREE from 'three';
import { frame, gMaterial } from '../../../../engine/materials.js';
import { COMMON, SHLIGHT } from '../../../../engine/common.js';
import { VIEW } from '../../../../engine/renderer.js';
import { SKY_SAMPLE } from '../../../../engine/sky.js';
import { FINE } from '../../../../engine/macro.js';
import { GLOW } from './drops.js';

const F = x => x.toFixed(5);
export const BALLS = 6; // so many things that stand around are seen in a drop

const SHAPE = /* glsl */`
flat IO vec3 dO; flat IO mat3 dAx; flat IO vec4 dFoot, dShape, dForm, dSpot, dSkin; IO vec3 dL; // eye in the frame of the drop, in its radii; its axes in the city; its place from uAt and its radius; height of its middle, half its height, how far its top leans; how its outline differs from a circle; dSpot, dSkin: what ground() wants to know of the place it stands on, but dSkin.z is its daylight and dSkin.w 1 when it hangs; a place on the box round it
`;
// The frame of a drop of radius a on P. N: away from what it stands on, Y: a way along that, ch: chance number, low: how much flatter it lies than on a petal, or how much deeper what it hangs from reaches into it, hang: above 0 it hangs from a tip that points to Y, turned downwards by that share
export const SITS = /* glsl */`
uniform mat4 uView; uniform vec3 uEye, uAt; uniform vec4 uWet; // uWet: square metres lost, metres to a pixel at one metre, pixels below which a drop is left out
void sits(vec3 P, vec3 N, vec3 Y, float a, float ch, float low, float hang) {
  vec3 down = vec3(0.0, -1.0, 0.0); if (hang > 0.0) { vec3 M = normalize(mix(Y, down, hang)); Y = N; N = M; } Y = normalize(Y - N * dot(Y, N)); vec3 X = cross(Y, N); dAx = mat3(X, Y, N);
  float bond = a * a / 7.3e-6, w = 6.2832 * fract(ch * 13.7), c = 0.97 - 0.45 * bond, z = c * (0.30 - low - 0.35 * bond + 0.12 * (fract(ch * 5.9) - 0.5)); vec2 g = vec2(dot(X, down), dot(Y, down)); float steep = length(g); if (hang > 0.0) { z = 0.86 - low; c = 1.06; g *= 0.2; }
  vec2 e = vec2(g.x * g.x - g.y * g.y, 2.0 * g.x * g.y) / max(steep, 1e-3) * -0.22 * bond + 0.05 * fract(ch * 3.1) * vec2(cos(w), sin(w)); dForm = vec4(e, (0.010 + 0.030 * fract(ch * 17.3)) * vec2(cos(w * 3.7), sin(w * 3.7))); dShape = vec4(z, c, g * (0.10 + 1.1 * bond)); dFoot = vec4(P, a); dO = (uEye - P) * dAx / a; }
`;
const BOX = /* glsl */`vec3 boxed() { vec3 k = corner(); float top = (dShape.x + dShape.y) * 1.04, z = mix(dSkin.w > 0.5 ? min(-0.35, (dShape.x - dShape.y) * 1.04) : -0.35, top, k.z); dL = vec3(k.xy * 1.14 + dShape.zw * z, z); return dFoot.xyz + dAx * dL * dFoot.w; }`;
const TRACE = /* glsl */`
// The skin of the drop: 0 on it, below 0 in the water. g: the way it rises. A ball, flattened, leaning, its outline a little oval and a little three-cornered.
float skinAt(vec3 p, out vec3 g) {
  vec2 q = p.xy - dShape.zw * p.z, m = vec2(q.x * (1.0 + dForm.x) + q.y * dForm.y, q.x * dForm.y + q.y * (1.0 - dForm.x)), k = dForm.zw, h = vec2(m.x * m.x - m.y * m.y, -2.0 * m.x * m.y), w = m + vec2(k.x * h.x - k.y * h.y, k.y * h.x + k.x * h.y), u = vec2(k.x * w.x + k.y * w.y, k.x * w.y - k.y * w.x); float z = (p.z - dShape.x) / dShape.y;
  vec2 gm = 2.0 * (w + 2.0 * vec2(m.x * u.x - m.y * u.y, -m.y * u.x - m.x * u.y)), gq = vec2(gm.x * (1.0 + dForm.x) + gm.y * dForm.y, gm.x * dForm.y + gm.y * (1.0 - dForm.x)); g = vec3(gq, 2.0 * z / dShape.y - dot(dShape.zw, gq)); return dot(w, w) + z * z - 1.0; }
vec3 balled(vec3 p, float at) { vec2 q = p.xy - dShape.zw * p.z; return vec3(q.x * (1.0 + dForm.x) + q.y * dForm.y, q.x * dForm.y + q.y * (1.0 - dForm.x), (p.z - at) / dShape.y); }
// Where a ray from p meets it: side -1 where it goes in, 1 where it comes out. The plain ball first, then closer and closer to the true shape.
bool meet(inout vec3 p, vec3 d, float side, out vec3 n) {
  vec3 s = balled(p, dShape.x), e = balled(d, 0.0), g; float a = dot(e, e), b = dot(s, e), h = b * b - a * (dot(s, s) - (side < 0.0 ? 1.12 : 1.0)); if (h < 0.0) return false; float t = (-b + side * sqrt(h)) / a, f; for (int i = 0; i < 4; i++) { f = skinAt(p + d * t, g); float q = dot(g, d); if (abs(q) < 1e-3) break; t -= clamp(f / q, -0.4, 0.4); } p += d * t; f = skinAt(p, g); n = normalize(g); return abs(f) < 0.02; }
`;
const VERT = root => SHAPE.replaceAll('IO', 'out') + root + /* glsl */`
#ifndef SHADOW
uniform mat4 uViewNow, uViewWas;
#endif
${BOX}
void main() {
  if (!drop()) { gl_Position = vec4(2.0, 2.0, 2.0, 1.0); return; } vec3 rel = boxed(); gl_Position = uView * vec4(rel, 1.0);
#ifndef SHADOW
  vWorld = uAt + rel; vN = dAx[2]; vCur = uViewNow * vec4(rel, 1.0); vPrv = uViewWas * vec4(rel + before() - dFoot.xyz, 1.0);
#endif
}`;
const LOOK_V = root => 'precision highp float; precision highp int; ' + SHAPE.replaceAll('IO', 'out') + root + /* glsl */`${BOX} uniform highp sampler2D tCorner; flat out float vCorner; // shade in corners, as the light pass found it round the drop
void main() { if (!drop()) { gl_Position = vec4(2.0, 2.0, 2.0, 1.0); return; } gl_Position = uView * vec4(boxed(), 1.0);
  vCorner = 0.0; for (int i = 0; i < 4; i++) { float s = i < 2 ? 1.8 : -1.8; vec4 c = uView * vec4(dFoot.xyz + (i % 2 == 0 ? dAx[0] : dAx[1]) * s * dFoot.w, 1.0); vCorner += 0.25 * textureLod(tCorner, clamp(c.xy / c.w * 0.5 + 0.5, 0.0, 1.0), 0.0).r; } }`;
const HIT = /* glsl */`
uniform mat4 uView;
// Depth of a place of the drop, in the numbers of this camera
float deep(vec3 p) { vec4 a = uView * vec4(dFoot.xyz + dAx * p * dFoot.w, 1.0), b = uView * vec4(dFoot.xyz + dAx * dL * dFoot.w, 1.0); float z = a.z / a.w, w = b.z / b.w, g = gl_FragCoord.z; return abs(w - g) < abs(w * 0.5 + 0.5 - g) ? z : z * 0.5 + 0.5; }
`;
const FRAG = /* glsl */`${SHAPE.replaceAll('IO', 'in')}${HIT}${TRACE}
void main() { vec3 p = dL, n; if (!meet(p, normalize(dL - dO), -1.0, n)) discard; gl_FragDepth = deep(p); writeG(vec3(0.0), normalize(dAx * n), 0.6, 0.0, 0.0, 0.0, 1.0); }`;
const SHADE = /* glsl */`${SHAPE.replaceAll('IO', 'in')}${HIT}${TRACE}
out vec4 o; void main() { vec3 p = dL, n; if (!meet(p, normalize(dL - dO), -1.0, n)) discard; gl_FragDepth = deep(p); o = vec4(1.0); }`;

// ---- What it shows
const LIGHT = ground => /* glsl */`
uniform highp sampler2DArray tGlow; uniform sampler2D tEnv, tTown; uniform vec4 uTown, uBall[${BALLS}], uPix; uniform vec3 uBallC[${BALLS}], uAt; // uTown: west, north, size, cell of the height map. uPix: metres to a pixel at one metre, how strongly to shade where no fine map of the shade is, how far away the town begins (0: at 2.2 metres), 0
vec3 sunL; float sunHere, dCorner = 1.0; // way to the sun in the frame of the drop, how much of it arrives, shade in the corner where the drop lies
// Sunlight that the drop throws on spot q of what it stands on, 1: as on a face turned to the sun
float glowAt(vec2 q) { if (sunL.z < 0.02) return 0.0; float k = acos(min(sunL.z, 1.0)) / ${F(GLOW.low)} * ${F(GLOW.n - 1)}; vec2 e = -sunL.xy / max(length(sunL.xy), 1e-4), uv = (vec2(dot(q, e), dot(q, vec2(-e.y, e.x))) - vec2(${F(GLOW.x0)}, ${F(-GLOW.y)})) / vec2(${F(GLOW.x1 - GLOW.x0)}, ${F(2 * GLOW.y)}); if (min(uv.x, uv.y) < 0.0 || max(uv.x, uv.y) > 1.0) return 0.0; k = min(k, ${F(GLOW.n - 1)}); float i = floor(k), a = textureLod(tGlow, vec3(uv, i), 0.0).r, b = textureLod(tGlow, vec3(uv, min(i + 1.0, ${F(GLOW.n - 1)})), 0.0).r; a = mix(a, b, k - i); return a * a * ${F(GLOW.most)}; }
// Does spot q lie in the shade of the drop?
float shaded(vec2 q) { vec3 s = balled(vec3(q, 0.0), dShape.x), e = balled(sunL, 0.0); float a = dot(e, e), b = dot(s, e), h = b * b - a * (dot(s, s) - 1.0); return b < 0.0 ? smoothstep(-0.06, 0.06, h / a) : 0.0; }
float fresnel(float c, float from, float to) { float s = from / to; s = s * s * (1.0 - c * c); if (s >= 1.0) return 1.0; float q = sqrt(1.0 - s), a = (from * c - to * q) / (from * c + to * q), b = (from * q - to * c) / (from * q + to * c); return 0.5 * (a * a + b * b); }
${ground}
// Light from everywhere but the sun on what the drop stands on: the sky, walls and ground around, and what neighbouring petals throw back in their own colour, as in the light pass
vec3 allRound(vec3 N, vec3 c, float ao) {
  vec3 g = vec3(1.0, 0.97, 0.90) * uSunCol * max(uSun.y, 0.0) / PI, w = vec3(1.0, 0.96, 0.88), b = w * (uSunCol * length(uSun.xz) * sat(uSun.y * 1.9) * 0.127 + uSH[0] * 0.21) / PI * 0.35 * sat(N.y) + (g * 0.073 + w * uSH[0] * 0.112 / PI) * (1.0 - abs(N.y)) + (g * 0.098 + uSH[0] * 0.073 / PI) * sat(-N.y);
  return (skyIrr(N) * 0.72 + b) * max(vec3(ao), ((ao * (2.0404 * c - 0.3324) + (-4.7951 * c + 0.6417)) * ao + (2.7552 * c + 0.6903)) * ao); }
// What the drop stands on, at spot q, under the water or beside it
vec3 groundAt(vec2 q, bool under, float px) {
  vec3 c = ground(q, px); float ao = daylight(dSkin.z, dCorner); vec3 sky = c * allRound(dAx[2], c, ao) + passed(c) * skyIrr(-dAx[2]) * ao; if (sunL.z <= 0.0) return behind(c) * uSunCol * sunHere / PI + sky;
  float e = glowAt(q); if (!under) e += sunL.z * (1.0 - shaded(q)); return c * uSunCol * sunHere * e * soft() / PI + sky; }
// The town along a ray: roofs and crowns against the sky from the height map, walls by their lots
vec2 roof(vec2 p) { return textureLod(tTown, vec2(p.x - uTown.x, uTown.y + uTown.z - p.y) / uTown.z, 0.0).rg; }
float grain(vec2 p) { return vnoise(p); }
vec3 around(vec3 rel, vec3 d, float wide) {
  float near = 1e9; int who = -1; for (int i = 0; i < ${BALLS}; i++) { vec3 m = uBall[i].xyz - rel; float R = uBall[i].w, b = dot(m, d), h = b * b - dot(m, m) + R * R; if (R > 0.0 && b > 0.0 && h > 0.0 && b - sqrt(h) < near && b - sqrt(h) > 0.0) { near = b - sqrt(h); who = i; } }
  if (who >= 0) { vec3 n = (rel + d * near - uBall[who].xyz) / uBall[who].w; float f = grain(n.xz * 5.0 + n.y * 3.0), g = grain(n.xy * 11.0 + 7.0); return uBallC[who] * (0.45 + 0.8 * f * (0.6 + 0.8 * g)) * (uSunCol * sat(dot(n, uSun) * 0.9 + 0.1) / PI + skyIrr(n) * 0.8); }
  vec3 W = uAt + rel; if (d.y > -0.35) { float t = max(2.2, uPix.z); vec2 q; for (int i = 0; i < 14; i++) { q = W.xz + d.xz * t; vec2 H = roof(q); float h = H.r, y = W.y + d.y * t; if (y < h) { if (h < W.y + 0.9) break; vec2 m = -normalize(d.xz + 1e-5); float lot = hash12(floor(q / 7.6)), up = sat((h - y) / 3.0), leafy = step(h - 0.5, H.g); vec3 M = normalize(vec3(m.x, 0.15, m.y)), c = mix(mix(vec3(0.33, 0.29, 0.25), vec3(0.78, 0.75, 0.70), sqrt(lot)), vec3(0.055, 0.085, 0.025), leafy); vec2 w = abs(fract(vec2(dot(q, vec2(-m.y, m.x)) / 2.5, y / 3.1)) - 0.5); c *= 1.0 - (1.0 - leafy) * 0.55 * smoothstep(0.26, 0.20, w.x) * smoothstep(0.32, 0.26, w.y); return c * (uSunCol * sat(dot(M, uSun)) * 0.7 / PI + skyIrr(M) * 0.75); } t *= 1.38; } }
  if (d.y > -0.02) return textureLod(tEnv, vec2(atan(d.z, d.x) / (2.0 * PI), asin(clamp(d.y, 0.004, 1.0)) / PI + 0.5), 1.0).rgb;
  // below: leaves, some in the sun, dark gaps between them
  vec2 a = d.xz / max(-d.y, 0.12); float big = grain(a * 2.3 + rel.xz * 9.0 + 5.0), gap = smoothstep(0.30, 0.55, grain(a * 3.7 + 21.0)); return mix(vec3(0.012, 0.016, 0.008), vec3(0.080, 0.165, 0.036), 0.25 + 0.75 * gap) * (uSunCol * 0.30 * smoothstep(0.52, 0.70, big) + skyIrr(vec3(0.0, 1.0, 0.0)) * (0.25 + 0.6 * gap)); }
// The sun itself as an eye sees it along d, spread over two or three pixels as every lens does. wide: over how large an angle one pixel looks
vec3 sunAt(vec3 d, float wide) { float c = dot(d, sunL), w = 5.0 * wide * wide + 2.2e-5; return c > 0.7 ? uSunCol * sunHere * exp((c - 1.0) * 2.0 / w) / (PI * w) : vec3(0.0); }
// What a ray that leaves the drop at p sees
vec3 beyond(vec3 p, vec3 d, float wide, float px) {
  if (d.z < -0.015 && dSkin.w < 0.5) { vec2 q = p.xy - d.xy * p.z / d.z; if (covers(q)) return groundAt(q, false, px * 3.0); }
  float free = smoothstep(0.15, 0.75, dCorner); vec3 near = vec3(0.0); if (free < 1.0) { near = beside(); near *= allRound(dAx * d, near, 0.4); } return mix(near, around(dFoot.xyz + dAx * p * dFoot.w, dAx * d, wide), free) + sunAt(d, wide); } // in a corner it is petals or leaves that stand around, not the street
`;
const LOOK = ground => /* glsl */`${SHAPE.replaceAll('IO', 'in')}${HIT}${TRACE}${LIGHT(ground)} flat in float vCorner; out vec4 o;
void main() {
  dCorner = vCorner; vec3 d = normalize(dL - dO), p = dL, n; if (!meet(p, d, -1.0, n)) discard; if (texelFetch(tDepth, ivec2(gl_FragCoord.xy), 0).r > deep(p) * 1.0002) discard; sunL = uSun * dAx; float noise = ign(gl_FragCoord.xy, uFrame), a = dFoot.w, px = length(dO) * a * uPix.x; bool lit = sunL.z > 0.0 || dSkin.w > 0.5;
  { vec3 q = lit ? vec3(dShape.zw * dShape.x, dShape.x + dShape.y * 1.25) : vec3(0.0, 0.0, -0.4); if (dSkin.w > 0.5) q = vec3(0.0, 0.0, dShape.x) + sunL * 1.35; sunHere = sunShadow(uAt + dFoot.xyz + dAx * q * a, lit ? dAx[2] : -dAx[2], uSun, noise); }
  float wide = px / a, mm = px * 1000.0, c = sat(-dot(d, n)), f = fresnel(c, 1.0, 1.333), keep = 1.0 - f; vec3 L = beyond(p, reflect(d, n), wide * 1.7, mm) * f, r = refract(d, n, 1.0 / 1.333), x = p;
  for (int i = 0; i < 3; i++) { // low: where it comes down on what the drop stands on; one that hangs free or falls stands on nothing
    vec3 y = x, m; if (!meet(y, r, 1.0, m)) break; float low = r.z < 0.0 && (dSkin.w < 0.5 || dShape.x > 0.7) ? -x.z / r.z : 1e9; if (low < dot(y - x, r)) { L += keep * groundAt(x.xy + r.xy * low, true, mm); keep = 0.0; break; }
    x = y; float f2 = fresnel(sat(dot(r, m)), 1.333, 1.0); vec3 e = refract(r, -m, 1.333); if (f2 < 1.0) L += keep * (1.0 - f2) * beyond(x, e, wide * 1.3, mm); keep *= f2; if (keep < 0.02) break; r = reflect(r, m); }
  L += keep * allRound(dAx[2], vec3(0.6), dSkin.z) * 0.4; o = vec4(min(L, vec3(3000.0)), 0.0); }`;
// The light a drop throws on what is behind it. A flat piece over that carries it; where the petal or the leaf really lies is read from the depth of the picture.
const PATCH_V = root => 'precision highp float; precision highp int; ' + SHAPE.replaceAll('IO', 'out') + root + /* glsl */`uniform vec3 uSun;
void main() {
  if (!drop()) { gl_Position = vec4(2.0, 2.0, 2.0, 1.0); return; } vec3 s = uSun * dAx; if (s.z < 0.03 || dSkin.w > 0.5) { gl_Position = vec4(2.0, 2.0, 2.0, 1.0); return; }
  float flat1 = length(s.xy), far = min(1.5 + 1.6 * flat1 / s.z, 4.6); vec2 e = -s.xy / max(flat1, 1e-4), c = corner().xy, q = vec2(mix(-1.4, far, c.x * 0.5 + 0.5), c.y * 1.5); dL = vec3(e * q.x + vec2(-e.y, e.x) * q.y, 0.05); gl_Position = uView * vec4(dFoot.xyz + dAx * dL * dFoot.w, 1.0); }`;
const PATCH_F = ground => /* glsl */`${SHAPE.replaceAll('IO', 'in')}${TRACE}${LIGHT(ground)} out vec4 o;
void main() {
  float z = texelFetch(tDepth, ivec2(gl_FragCoord.xy), 0).r; if (z <= 0.0) discard; vec3 v = uCamRot * viewAt(gl_FragCoord.xy / uRes, linZ(z)), p = dO + v * dAx / dFoot.w; if (abs(p.z) > 0.55) discard; sunL = uSun * dAx; float e = glowAt(p.xy), r = length(p.xy), dark = uPix.y * shaded(p.xy) * smoothstep(0.9, 1.0, r); if (e < 0.004 && dark < 0.01) discard;
  sunHere = sunShadow(uAt + dFoot.xyz + dAx * vec3(dShape.zw * dShape.x, dShape.x + dShape.y * 1.25) * dFoot.w, dAx[2], uSun, ign(gl_FragCoord.xy, uFrame)); vec3 c = ground(p.xy, length(v) * uPix.x * 1000.0);
  o = vec4(c * uSunCol * sunHere * e / PI * (1.0 - smoothstep(0.35, 0.55, abs(p.z))), 1.0 - dark * sunHere); }`;

const AIR = 'uniform float uTime, uPrevTime; uniform vec4 uWind; uniform vec3 uCam;\n'; // what ../../../../engine/materials.js declares for the body
const four = n => ({ value: Array.from({ length: n }, () => new THREE.Vector4()) }), M = () => ({ value: new THREE.Matrix4() });
export const pool = (e, glow) => ({ uView: M(), uViewNow: M(), uViewWas: M(), uAt: { value: new THREE.Vector3() }, uEye: { value: new THREE.Vector3() }, uWet: { value: new THREE.Vector4() }, tGlow: { value: glow }, tEnv: { value: e.sky.env.texture }, tCorner: { value: null }, tTown: { value: e.afar.levels[0].h.texture }, uTown: e.afar.u.uFar0, uBall: four(BALLS), uBallC: { value: Array.from({ length: BALLS }, () => new THREE.Vector3()) }, uPix: { value: new THREE.Vector4() } });
export const round = (u, list, at) => { for (let i = 0; i < BALLS; i++) { const b = list[i]; u.uBall.value[i].set(...(b ? [b.at[0] - at[0], b.at[1] - at[1], b.at[2] - at[2], b.r] : [0, 0, 0, 0])); if (b) u.uBallC.value[i].set(...b.c); } };
export function water(e, { name, root, ground, uniforms, noise }) {
  const forward = (what, vert, frag, side) => new THREE.RawShaderMaterial({ glslVersion: THREE.GLSL3, name: `${name}-${what}`, side, transparent: true, depthWrite: false, depthTest: false, blending: THREE.CustomBlending, blendSrc: THREE.OneFactor, blendDst: THREE.SrcAlphaFactor, blendEquation: THREE.AddEquation, uniforms: { ...frame, ...e.view, ...e.skyU, ...e.ambient, ...e.shadows.uniforms, ...e.nearby, ...uniforms, tNoise: noise }, defines: { NOISE: 1 }, vertexShader: COMMON + AIR + vert, fragmentShader: COMMON + VIEW + SKY_SAMPLE + SHLIGHT + FINE + frag });
  return { body: gMaterial({ name, vert: VERT(root), frag: FRAG, shadowFrag: SHADE, uniforms }), look: forward('look', LOOK_V(root), LOOK(ground), THREE.FrontSide), patch: forward('glow', PATCH_V(root), PATCH_F(ground), THREE.DoubleSide) };
}
