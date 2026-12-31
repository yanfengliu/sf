// Dew on the flower heads nearest to the lens. Nothing of a drop is painted: a pixel follows its ray to the skin of the water, into it, to the petal under it or out again on the other side, and looks at what stands there.
//   const d = await openDew(engine, blooms, sf)      sf.time, the hour of the day, says how much has dried
//   d.dry(who, head, points, r)   no drops round these places of a head (metres of the city, the head at rest): a bee sits there. Without places they come back
// Where the drops sit comes from ./drops.js; they ride on the petals of ./blooms.js and sway, tremble and give way with them.
// What a drop shows: the petal under it, larger than it is, with its veins; on it the sunlight that the drop has gathered (worked out beforehand, ./drops.js, glow); through its upper part and in its skin the neighbouring heads, the leaves below, the houses and trees of the street as the height map of the city knows them, the sky and the sun, everything upside down where the light went through.
// Three passes: its shape as a black surface with the right depth and movement, so that shade, blur and whatever is in front of it are right; then, on top, what it shows. The light it throws on the petal behind it is added to the petal before that.
import * as THREE from 'three';
import { gMaterial } from '../../../../engine/materials.js';
import { COMMON, SHLIGHT, compiled } from '../../../../engine/common.js';
import { VIEW } from '../../../../engine/renderer.js';
import { SKY_SAMPLE } from '../../../../engine/sky.js';
import { FINE } from '../../../../engine/macro.js';
import { trickle } from '../../../../engine/trickle.js';
import { BLOOM } from '../veg.js';
import { LIVE, SKIN } from './blooms.js';
import { GLOW, NUMBERS } from './drops.js';
import { FOOT, HALF, LONG } from './petal.js';

const { max, min, tan, hypot, PI } = Math, F = x => x.toFixed(5), sat = x => max(0, min(1, x));
const HEADS = 5, FAR = 0.9, DRY = 6, BALLS = 6, PATCH = 3; // heads with dew at once; up to so many metres from a normal lens; places without drops; neighbouring heads that are seen in a drop; a drop smaller than so many pixels throws no light of its own

// How many square millimetres the drops have lost at an hour of the day (the area of a drop shrinks evenly). They grow from ten in the evening until five; from eight on the sun takes them, the small ones first, and at ten they are gone.
export const lost = hour => { const h = ((hour % 24) + 24) % 24; return h > 21.9 || h < 5 ? 2.2 * (1 - sat(((h + 2.1) % 24) / 7.1)) : 2.3 * sat((h - 7.8) / 2.1) ** 1.2; };

const SHAPE = /* glsl */`
flat IO vec3 dO; flat IO mat3 dAx; flat IO vec4 dFoot, dShape, dForm, dSpot, dSkin; IO vec3 dL; // eye in the frame of the drop, in its radii; its axes in the city; its place from uAt and its radius; height of its middle, half its height, how far its top leans; how its outline differs from a circle; place on the petal, lengths of the petal to a radius, millimetres to the rim; which veins, chance number of the petal, daylight, 1 hanging; a place on the box round it
`;
const ROOT = /* glsl */`
in vec3 position; in vec4 dP, dN, dY, dQ, dK, dB; uniform mat4 uView; uniform mat3 uMat, uTurn; uniform vec3 uEye; uniform float uSize; uniform vec4 uWet, uDry[${DRY}]; // uWet: square metres lost, metres to a pixel at one metre, pixels below which a drop is left out
${LIVE}
vec3 place(int i, out vec3 n) { n = dN.xyz; vec3 p = live(dP.xyz, n, dB.xyz, 1.0, dK.y, dK.x, (dQ.y - ${F(FOOT)}) / ${F(LONG)}, i); return uMat * p; }
// Puts up the frame of the drop. False: there is none
bool drop() {
  float a = sqrt(max(dP.w * dP.w - uWet.x * (0.55 + 0.9 * fract(dQ.w * 7.3)), 0.0)); vec3 n, P = place(0, n); if (a < uWet.y * uWet.z * distance(P, uEye)) return false; for (int i = 0; i < ${DRY}; i++) { vec3 q = dP.xyz - uDry[i].xyz; if (dot(q, q) < uDry[i].w) return false; }
  vec3 N = normalize(uTurn * n), Y = normalize(uMat * dY.xyz), down = vec3(0.0, -1.0, 0.0); if (dY.w > 0.5) { vec3 M = normalize(mix(Y, down, 0.8)); Y = N; N = M; } Y = normalize(Y - N * dot(Y, N)); vec3 X = cross(Y, N); dAx = mat3(X, Y, N);
  float bond = a * a / 7.3e-6, ch = dQ.w, w = 6.2832 * fract(ch * 13.7), c = 0.97 - 0.45 * bond, z = c * (0.30 - 0.35 * bond + 0.12 * (fract(ch * 5.9) - 0.5)); vec2 g = vec2(dot(X, down), dot(Y, down)); float steep = length(g); if (dY.w > 0.5) { z = 0.86; c = 1.06; g *= 0.2; }
  vec2 e = vec2(g.x * g.x - g.y * g.y, 2.0 * g.x * g.y) / max(steep, 1e-3) * -0.22 * bond + 0.05 * fract(ch * 3.1) * vec2(cos(w), sin(w)); dForm = vec4(e, (0.010 + 0.030 * fract(ch * 17.3)) * vec2(cos(w * 3.7), sin(w * 3.7))); dShape = vec4(z, c, g * (0.10 + 1.1 * bond)); dFoot = vec4(P, a);
  dO = (uEye - P) * dAx / a; dSpot = vec4(dQ.xy, a / (dB.w * uSize), dQ.z); dSkin = vec4(dK.w, min(fract(floor(dK.z * 255.0 + 0.5) / 4.0 + 0.03) * 1.3, 1.0), dN.w, dY.w); return true; }
`;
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
const VERT = SHAPE.replaceAll('IO', 'out') + ROOT + /* glsl */`
#ifndef SHADOW
uniform vec3 uAt; uniform mat4 uViewNow, uViewWas;
#endif
vec4 boxed(out vec3 rel) { float top = (dShape.x + dShape.y) * 1.04, z = mix(-0.35, top, position.z); dL = vec3(position.xy * 1.14 + dShape.zw * z, z); rel = dFoot.xyz + dAx * dL * dFoot.w; return uView * vec4(rel, 1.0); }
void main() {
  if (!drop()) { gl_Position = vec4(2.0, 2.0, 2.0, 1.0); return; } vec3 rel; gl_Position = boxed(rel);
#ifndef SHADOW
  vec3 n1; vWorld = uAt + rel; vN = dAx[2]; vCur = uViewNow * vec4(rel, 1.0); vPrv = uViewWas * vec4(rel + place(1, n1) - dFoot.xyz, 1.0);
#endif
}`;
const LOOK_V = 'precision highp float; precision highp int; ' + SHAPE.replaceAll('IO', 'out') + ROOT + /* glsl */`uniform highp sampler2D tCorner; flat out float vCorner; // shade in corners, as the light pass found it on the petal round the drop
void main() { if (!drop()) { gl_Position = vec4(2.0, 2.0, 2.0, 1.0); return; } float top = (dShape.x + dShape.y) * 1.04, z = mix(-0.35, top, position.z); dL = vec3(position.xy * 1.14 + dShape.zw * z, z); gl_Position = uView * vec4(dFoot.xyz + dAx * dL * dFoot.w, 1.0);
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
const LIGHT = /* glsl */`
uniform highp sampler2DArray tGlow; uniform sampler2D tEnv, tTown; uniform vec4 uTown, uBall[${BALLS}], uPix; uniform vec3 uBallC[${BALLS}], uAt; // uTown: west, north, size, cell of the height map. uPix: metres to a pixel at one metre, how strongly to shade where no fine map of the shade is, 0, 0
vec3 sunL; float sunHere, dCorner = 1.0; // way to the sun in the frame of the drop, how much of it arrives, shade in the corner where the drop lies
// Sunlight that the drop throws on spot q of its petal, 1: as on a face turned to the sun
float glowAt(vec2 q) { if (sunL.z < 0.02) return 0.0; float k = acos(min(sunL.z, 1.0)) / ${F(GLOW.low)} * ${F(GLOW.n - 1)}; vec2 e = -sunL.xy / max(length(sunL.xy), 1e-4), uv = (vec2(dot(q, e), dot(q, vec2(-e.y, e.x))) - vec2(${F(GLOW.x0)}, ${F(-GLOW.y)})) / vec2(${F(GLOW.x1 - GLOW.x0)}, ${F(2 * GLOW.y)}); if (min(uv.x, uv.y) < 0.0 || max(uv.x, uv.y) > 1.0) return 0.0; k = min(k, ${F(GLOW.n - 1)}); float i = floor(k), a = textureLod(tGlow, vec3(uv, i), 0.0).r, b = textureLod(tGlow, vec3(uv, min(i + 1.0, ${F(GLOW.n - 1)})), 0.0).r; a = mix(a, b, k - i); return a * a * ${F(GLOW.most)}; }
// Does spot q of the petal lie in the shade of the drop?
float shaded(vec2 q) { vec3 s = balled(vec3(q, 0.0), dShape.x), e = balled(sunL, 0.0); float a = dot(e, e), b = dot(s, e), h = b * b - a * (dot(s, s) - 1.0); return b < 0.0 ? smoothstep(-0.06, 0.06, h / a) : 0.0; }
float fresnel(float c, float from, float to) { float s = from / to; s = s * s * (1.0 - c * c); if (s >= 1.0) return 1.0; float q = sqrt(1.0 - s), a = (from * c - to * q) / (from * c + to * q), b = (from * q - to * c) / (from * q + to * c); return 0.5 * (a * a + b * b); }
// Light from everywhere but the sun on a spot of the petal: the sky, walls and ground around, and what neighbouring petals throw back in their own colour, as in the light pass
vec3 allRound(vec3 N, vec3 c, float ao) {
  vec3 g = vec3(1.0, 0.97, 0.90) * uSunCol * max(uSun.y, 0.0) / PI, w = vec3(1.0, 0.96, 0.88), b = w * (uSunCol * length(uSun.xz) * sat(uSun.y * 1.9) * 0.127 + uSH[0] * 0.21) / PI * 0.35 * sat(N.y) + (g * 0.073 + w * uSH[0] * 0.112 / PI) * (1.0 - abs(N.y)) + (g * 0.098 + uSH[0] * 0.073 / PI) * sat(-N.y);
  return (skyIrr(N) * 0.72 + b) * max(vec3(ao), ((ao * (2.0404 * c - 0.3324) + (-4.7951 * c + 0.6417)) * ao + (2.7552 * c + 0.6903)) * ao); }
float petalEdge(float v) { float f = 1.0 - min(1.0, v / 0.66); return ${F(HALF)} * pow(max(sin(PI * min(1.0, 0.05 + 0.95 * pow(max(v, 0.0), 0.87))), 0.0), 0.58) * (1.0 - 0.70 * f * f); }
// The petal at spot q (radii from the foot of the drop), under the water or beside it
vec3 petalAt(vec2 q, bool under, float px) {
  vec2 Q = dSpot.xy + q * dSpot.z; float v = clamp((Q.y - ${F(FOOT)}) / ${F(LONG)}, 0.02, 0.985); Skin s = skin(Q, dSkin.x, px); vec3 c = lamina(Q, v, max(dSpot.w - length(q) * dSpot.z * uHead.y, 0.05), dSkin.x, dSkin.y, s, sunL.z), N = dAx[2]; float ao = dSkin.z * uHead.z * dCorner; vec3 sky = allRound(N, c, ao);
  if (sunL.z > 0.0) { float e = glowAt(q); if (!under) e += sunL.z * (1.0 - shaded(q)); return c * (uSunCol * sunHere * e * min(0.86 + 0.14 / max(sunL.z, 0.05), 1.7) / PI + sky); }
  return c * sqrt(c) * 0.96 * (0.12 - 0.88 * sunL.z) * uSunCol * sunHere / PI + c * sky; }
// The town along a ray: roofs and crowns against the sky from the height map, walls by their lots
vec2 roof(vec2 p) { return textureLod(tTown, vec2(p.x - uTown.x, uTown.y + uTown.z - p.y) / uTown.z, 0.0).rg; }
float grain(vec2 p) { return vnoise(p); }
vec3 around(vec3 rel, vec3 d, float wide) {
  float near = 1e9; int who = -1; for (int i = 0; i < ${BALLS}; i++) { vec3 m = uBall[i].xyz - rel; float R = uBall[i].w, b = dot(m, d), h = b * b - dot(m, m) + R * R; if (R > 0.0 && b > 0.0 && h > 0.0 && b - sqrt(h) < near && b - sqrt(h) > 0.0) { near = b - sqrt(h); who = i; } }
  if (who >= 0) { vec3 n = (rel + d * near - uBall[who].xyz) / uBall[who].w; float f = grain(n.xz * 5.0 + n.y * 3.0), g = grain(n.xy * 11.0 + 7.0); return uBallC[who] * (0.45 + 0.8 * f * (0.6 + 0.8 * g)) * (uSunCol * sat(dot(n, uSun) * 0.9 + 0.1) / PI + skyIrr(n) * 0.8); }
  vec3 W = uAt + rel; if (d.y > -0.35) { float t = 2.2; vec2 q; for (int i = 0; i < 14; i++) { q = W.xz + d.xz * t; vec2 H = roof(q); float h = H.r, y = W.y + d.y * t; if (y < h) { if (h < W.y + 0.9) break; vec2 m = -normalize(d.xz + 1e-5); float lot = hash12(floor(q / 7.6)), up = sat((h - y) / 3.0), leafy = step(h - 0.5, H.g); vec3 M = normalize(vec3(m.x, 0.15, m.y)), c = mix(mix(vec3(0.33, 0.29, 0.25), vec3(0.78, 0.75, 0.70), sqrt(lot)), vec3(0.055, 0.085, 0.025), leafy); vec2 w = abs(fract(vec2(dot(q, vec2(-m.y, m.x)) / 2.5, y / 3.1)) - 0.5); c *= 1.0 - (1.0 - leafy) * 0.55 * smoothstep(0.26, 0.20, w.x) * smoothstep(0.32, 0.26, w.y); return c * (uSunCol * sat(dot(M, uSun)) * 0.7 / PI + skyIrr(M) * 0.75); } t *= 1.38; } }
  if (d.y > -0.02) return textureLod(tEnv, vec2(atan(d.z, d.x) / (2.0 * PI), asin(clamp(d.y, 0.004, 1.0)) / PI + 0.5), 1.0).rgb;
  // below: leaves, some in the sun, dark gaps between them
  vec2 a = d.xz / max(-d.y, 0.12); float big = grain(a * 2.3 + rel.xz * 9.0 + 5.0), gap = smoothstep(0.30, 0.55, grain(a * 3.7 + 21.0)); return mix(vec3(0.012, 0.016, 0.008), vec3(0.080, 0.165, 0.036), 0.25 + 0.75 * gap) * (uSunCol * 0.30 * smoothstep(0.52, 0.70, big) + skyIrr(vec3(0.0, 1.0, 0.0)) * (0.25 + 0.6 * gap)); }
// The sun itself as an eye sees it along d, spread over two or three pixels as every lens does. wide: over how large an angle one pixel looks
vec3 sunAt(vec3 d, float wide) { float c = dot(d, sunL), w = 5.0 * wide * wide + 2.2e-5; return c > 0.7 ? uSunCol * sunHere * exp((c - 1.0) * 2.0 / w) / (PI * w) : vec3(0.0); }
// What a ray that leaves the drop at p sees
vec3 beyond(vec3 p, vec3 d, float wide, float px) {
  if (d.z < -0.015 && dSkin.w < 0.5) { vec2 q = p.xy - d.xy * p.z / d.z; vec2 Q = dSpot.xy + q * dSpot.z; float v = (Q.y - ${F(FOOT)}) / ${F(LONG)}; if (v > 0.0 && v < 1.0 && abs(Q.x) < petalEdge(v)) return petalAt(q, false, px * 3.0); }
  float free = smoothstep(0.15, 0.75, dCorner); vec3 near = free < 1.0 ? uTint.rgb * allRound(dAx * d, uTint.rgb, 0.4) : vec3(0.0); return mix(near, around(dFoot.xyz + dAx * p * dFoot.w, dAx * d, wide), free) + sunAt(d, wide); } // in a corner it is petals that stand around, not the street
`;
const LOOK = /* glsl */`${SHAPE.replaceAll('IO', 'in')}${HIT}${TRACE}${LIGHT} flat in float vCorner; out vec4 o;
void main() {
  dCorner = vCorner; vec3 d = normalize(dL - dO), p = dL, n; if (!meet(p, d, -1.0, n)) discard; if (texelFetch(tDepth, ivec2(gl_FragCoord.xy), 0).r > deep(p) * 1.0002) discard; sunL = uSun * dAx; float noise = ign(gl_FragCoord.xy, uFrame), a = dFoot.w, px = length(dO) * a * uPix.x; bool lit = sunL.z > 0.0 || dSkin.w > 0.5;
  { vec3 q = lit ? vec3(dShape.zw * dShape.x, dShape.x + dShape.y * 1.25) : vec3(0.0, 0.0, -0.4); if (dSkin.w > 0.5) q = vec3(0.0, 0.0, dShape.x) + sunL * 1.35; sunHere = sunShadow(uAt + dFoot.xyz + dAx * q * a, lit ? dAx[2] : -dAx[2], uSun, noise); }
  float wide = px / a, mm = px * 1000.0, c = sat(-dot(d, n)), f = fresnel(c, 1.0, 1.333), keep = 1.0 - f; vec3 L = beyond(p, reflect(d, n), wide * 1.7, mm) * f, r = refract(d, n, 1.0 / 1.333), x = p;
  for (int i = 0; i < 3; i++) {
    vec3 y = x, m; if (!meet(y, r, 1.0, m)) break; float low = r.z < 0.0 ? -x.z / r.z : 1e9; if (low < dot(y - x, r)) { L += keep * petalAt(x.xy + r.xy * low, true, mm); keep = 0.0; break; }
    x = y; float f2 = fresnel(sat(dot(r, m)), 1.333, 1.0); vec3 e = refract(r, -m, 1.333); if (f2 < 1.0) L += keep * (1.0 - f2) * beyond(x, e, wide * 1.3, mm); keep *= f2; if (keep < 0.02) break; r = reflect(r, m); }
  L += keep * allRound(dAx[2], vec3(0.6), dSkin.z) * 0.4; o = vec4(min(L, vec3(3000.0)), 0.0); }`;
// The light a drop throws on the petal behind it. A flat piece over the petal carries it; where the petal really lies is read from the depth of the picture.
const PATCH_V = 'precision highp float; precision highp int; ' + SHAPE.replaceAll('IO', 'out') + ROOT + /* glsl */`uniform vec3 uSun;
void main() {
  if (!drop()) { gl_Position = vec4(2.0, 2.0, 2.0, 1.0); return; } vec3 s = uSun * dAx; if (s.z < 0.03 || dY.w > 0.5) { gl_Position = vec4(2.0, 2.0, 2.0, 1.0); return; }
  float flat1 = length(s.xy), far = min(1.5 + 1.6 * flat1 / s.z, 4.6); vec2 e = -s.xy / max(flat1, 1e-4), q = vec2(mix(-1.4, far, position.x * 0.5 + 0.5), position.y * 1.5); dL = vec3(e * q.x + vec2(-e.y, e.x) * q.y, 0.05); gl_Position = uView * vec4(dFoot.xyz + dAx * dL * dFoot.w, 1.0); }`;
const PATCH_F = /* glsl */`${SHAPE.replaceAll('IO', 'in')}${TRACE}${LIGHT} out vec4 o;
void main() {
  float z = texelFetch(tDepth, ivec2(gl_FragCoord.xy), 0).r; if (z <= 0.0) discard; vec3 v = uCamRot * viewAt(gl_FragCoord.xy / uRes, linZ(z)), p = dO + v * dAx / dFoot.w; if (abs(p.z) > 0.55) discard; sunL = uSun * dAx; float e = glowAt(p.xy), r = length(p.xy), dark = uPix.y * shaded(p.xy) * smoothstep(0.9, 1.0, r); if (e < 0.004 && dark < 0.01) discard;
  sunHere = sunShadow(uAt + dFoot.xyz + dAx * vec3(dShape.zw * dShape.x, dShape.x + dShape.y * 1.25) * dFoot.w, dAx[2], uSun, ign(gl_FragCoord.xy, uFrame)); vec2 Q = dSpot.xy + p.xy * dSpot.z; float px = length(v) * uPix.x * 1000.0; Skin s = skin(Q, dSkin.x, px); vec3 c = lamina(Q, clamp((Q.y - ${F(FOOT)}) / ${F(LONG)}, 0.02, 0.985), 1.0, dSkin.x, dSkin.y, s, sunL.z);
  o = vec4(c * uSunCol * sunHere * e / PI * (1.0 - smoothstep(0.35, 0.55, abs(p.z))), 1.0 - dark * sunHere); }`;

const _t = new THREE.Matrix4(), _v = new THREE.Matrix4(), _o = { now: null, fade: 1, material: null };
export class Dew {
  constructor(engine, blooms, sf) { this.engine = engine; this.blooms = blooms; this.sf = sf; this.on = false; this.moves = true; this.dried = new Map(); this.bare = []; this.shown = []; this.amount = 1; }
  dry(who, head = null, points = null, r = 0.004) { if (head && points) this.dried.set(who, points.map(p => ({ head, at: head.into(p), r: r / head.r }))); else this.dried.delete(who); this.bare = [...this.dried.values()].flat().slice(0, DRY); }
  async open(got) {
    const e = this.engine, B = this.blooms, T = trickle(e), wait = [], box = new THREE.BufferGeometry(), V = [], I = []; for (const z of [0, 1]) for (const y of [-1, 1]) for (const x of [-1, 1]) V.push(x, y, z); for (const [a, b, c, d] of [[0, 1, 3, 2], [4, 6, 7, 5], [0, 4, 5, 1], [2, 3, 7, 6], [0, 2, 6, 4], [1, 5, 7, 3]]) I.push(a, c, b, a, d, c); box.setAttribute('position', new THREE.BufferAttribute(Float32Array.from(V), 3)); box.setIndex(new THREE.BufferAttribute(Uint16Array.from(I), 1));
    const flat = new THREE.BufferGeometry(); flat.setAttribute('position', new THREE.BufferAttribute(new Float32Array([-1, -1, 0, 1, -1, 0, 1, 1, 0, -1, 1, 0]), 3)); flat.setIndex(new THREE.BufferAttribute(new Uint16Array([0, 1, 2, 0, 2, 3]), 1));
    this.sizes = got.beads.map(D => Float32Array.from({ length: D.length / NUMBERS }, (_, i) => D[i * NUMBERS + 3])); const names = ['dP', 'dN', 'dY', 'dQ', 'dK', 'dB'], ball = new THREE.Sphere(new THREE.Vector3(), 1e6);
    this.geo = got.beads.map(D => { const buf = new THREE.InstancedInterleavedBuffer(D, NUMBERS); return [box, flat].map(b => { const g = new THREE.InstancedBufferGeometry(); g.setAttribute('position', b.attributes.position); g.setIndex(b.index); names.forEach((k, i) => g.setAttribute(k, new THREE.InterleavedBufferAttribute(buf, 4, i * 4))); g.boundingSphere = ball; return g; }); });
    const glow = new THREE.DataArrayTexture(got.glow, GLOW.w, GLOW.h, GLOW.n); glow.format = THREE.RedFormat; glow.type = THREE.UnsignedByteType; glow.minFilter = glow.magFilter = THREE.LinearFilter; glow.unpackAlignment = 1; glow.needsUpdate = true;
    const four = n => ({ value: Array.from({ length: n }, () => new THREE.Vector4()) }), M = () => ({ value: new THREE.Matrix4() }), u = this.u = { ...B.u, uView: M(), uViewNow: M(), uViewWas: M(), uEye: { value: new THREE.Vector3() }, uWet: { value: new THREE.Vector4() }, uDry: four(DRY), uSize: { value: 0.1 }, tGlow: { value: glow }, tEnv: { value: e.sky.env.texture }, tCorner: { value: null }, tTown: { value: e.afar.levels[0].h.texture }, uTown: e.afar.u.uFar0, uBall: four(BALLS), uBallC: { value: Array.from({ length: BALLS }, () => new THREE.Vector3()) }, uPix: { value: new THREE.Vector4() } };
    const body = this.body = gMaterial({ name: 'dew', vert: VERT, frag: FRAG, shadowFrag: SHADE, uniforms: u }); const tNoise = B.mat.main.uniforms.tNoise, forward = (name, vert, frag, src, dst, side) => new THREE.RawShaderMaterial({ glslVersion: THREE.GLSL3, name, side, transparent: true, depthWrite: false, depthTest: false, blending: THREE.CustomBlending, blendSrc: src, blendDst: dst, blendEquation: THREE.AddEquation, uniforms: { ...e.view, ...e.skyU, ...e.ambient, ...e.shadows.uniforms, ...e.nearby, ...u, tNoise }, defines: { NOISE: 1 }, vertexShader: COMMON + vert, fragmentShader: COMMON + VIEW + SKY_SAMPLE + SHLIGHT + FINE + BLOOM + SKIN + frag });
    this.look = forward('dew-look', LOOK_V, LOOK, THREE.OneFactor, THREE.SrcAlphaFactor, THREE.FrontSide); this.patch = forward('dew-glow', PATCH_V, PATCH_F, THREE.OneFactor, THREE.SrcAlphaFactor, THREE.DoubleSide); wait.push(compiled(e.r, body.main, body.shadow, this.look, this.patch));
    const mesh = (mat, scene, part, order = 0) => { const o = new THREE.Mesh(this.geo[0][part], mat); o.name = mat.name; o.matrixAutoUpdate = false; o.frustumCulled = false; o.visible = false; o.moves = true; o.part = part; o.renderOrder = order; o.onBeforeRender = (_, __, cam) => this.set(o, cam); scene.add(o); return o; };
    this.slots = Array.from({ length: HEADS }, () => ({ body: mesh(body.main, e.opaque, 0), patch: mesh(this.patch, e.forward, 1, -20), look: mesh(this.look, e.forward, 0, -10), cast: mesh(body.shadow, e.casters, 0) }));
    let there = false; const all = Promise.all(wait).then(() => { there = true; }); while (!there) { T.flush(); await Promise.race([all, new Promise(ok => setTimeout(ok, 8))]); } (e.sets ??= []).push(this); this.on = true; return this;
  }
  // The heads round a head as balls, for what is seen of them in its drops
  balls(h) { return h.balls ??= this.blooms.round(h.mid, 0.75).filter(([, q]) => q !== h).slice(0, BALLS).map(([, q]) => ({ at: q.mid, r: q.r * 0.92, c: q.tint.map(x => x * 0.8) })); }
  set(o, cam) {
    const { u, engine: e } = this, s = o.now, q = s.q, h = q.h, el = cam.matrixWorld.elements; _o.now = q; _o.material = o.material; this.blooms.set(_o, cam); const at = [0, 1, 2].map(i => h.at[i] + q.sway[0][i]); u.uAt.value.set(...at); _t.makeTranslation(...at); u.uView.value.multiplyMatrices(cam.projectionMatrix, cam.matrixWorldInverse).multiply(_t); u.uSize.value = h.r;
    const lens = cam.isPerspectiveCamera; u.uEye.value.set(...(lens ? [12, 13, 14] : [8, 9, 10]).map((k, i) => lens ? el[k] - at[i] : el[k] * 40)); // a camera without perspective looks from very far away
    o.geometry.instanceCount = o.material === this.body.shadow ? s.casts : o.part ? s.big : s.n; u.uWet.value.set(s.lost, lens ? s.pix : 0, o.part ? PATCH : 0.45, 0); for (let i = 0; i < DRY; i++) { const b = s.bare[i]; u.uDry.value[i].set(...(b ? [...b.at, b.r * b.r] : [0, 0, 0, 0])); }
    if (o.material === this.look) u.tCorner.value = e.aoB.texture; if (o.part || o.material === this.look) { const L = this.balls(h); for (let i = 0; i < BALLS; i++) { const b = L[i]; u.uBall.value[i].set(...(b ? [b.at[0] - h.at[0], b.at[1] - h.at[1], b.at[2] - h.at[2], b.r] : [0, 0, 0, 0])); if (b) u.uBallC.value[i].set(...b.c); } u.uPix.value.set(s.pix, e.macro ? 0 : 0.75, 0, 0); }
    if (o.material === this.body.main) { u.uViewNow.value.multiplyMatrices(u.uNow.value, _v.copy(headFrame(h)).invert()); u.uViewWas.value.multiplyMatrices(u.uWas.value, _v); }
    o.material.uniformsNeedUpdate = true;
  }
  flush() {
    if (!this.on) return; for (const s of this.slots) for (const k of ['body', 'patch', 'look']) s[k].visible = false; const gone = lost(this.sf?.time ?? this.hour ?? 12) * 1e-6; this.shown = []; if (gone > 2.1e-6 || this.amount <= 0) return; const cam = this.engine.camera, c = cam.position, k = tan(cam.fov * PI / 360), pix = 2 * k / this.engine.h;
    for (const q of this.blooms.shown) { if (this.shown.length >= HEADS) break; const d = hypot(q.h.mid[0] - c.x, q.h.mid[1] - c.y, q.h.mid[2] - c.z) - q.h.r; if (d * k / 0.466 > FAR || q.f < 0.5) continue; const S = this.sizes[q.h.c], least = max(d, 0.01) * pix * 0.45; const count = r => { let lo = 0, hi = S.length; while (lo < hi) { const m = (lo + hi) >> 1; if (S[m] * S[m] > gone * 0.55 + r * r) lo = m + 1; else hi = m; } return lo; }; this.shown.push({ q, d, pix, lost: gone, n: count(least), big: count(max(d, 0.01) * pix * PATCH), casts: count(max(0.00012, least * 2)), bare: this.bare.filter(b => b.head === q.h) }); }
    this.shown.forEach((s, i) => { const o = this.slots[i], g = this.geo[s.q.h.c]; for (const [k, n, part] of [['body', s.n, 0], ['look', s.n, 0], ['patch', s.big, 1]]) { const m = o[k]; m.visible = n > 0; m.now = s; m.geometry = g[part]; } });
  }
  main() {}
  shadow() { if (!this.on) return; const fine = this.engine.shadows.fine; this.slots.forEach((o, i) => { const s = this.shown[i]; o.cast.visible = !!s && !!fine && i < 2 && s.casts > 0; if (o.cast.visible) { o.cast.now = s; o.cast.geometry = this.geo[s.q.h.c][0]; } }); }
  movers(f) { void f; }
}
// From metres round the head's own place back to its lengths: what stands between uNow (lengths of the head) and uViewNow (metres)
const _h = new THREE.Matrix4(), headFrame = h => { const m = h.M; return _h.set(m[0], m[3], m[6], 0, m[1], m[4], m[7], 0, m[2], m[5], m[8], 0, 0, 0, 0, 1); };
let made = null; export const openDew = (engine, blooms, sf) => made ??= new Promise((ok, no) => { const w = new Worker(new URL('./build.worker.js', import.meta.url), { type: 'module' }), d = new Dew(engine, blooms, sf); w.onerror = e => no(new Error('dew: ' + e.message)); w.onmessage = ({ data }) => { w.terminate(); console.log('[sf] dew: built in', Math.round(data.ms), 'ms'); d.open(data).then(ok, no); }; w.postMessage('dew'); });
