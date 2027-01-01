// People close to the camera go through this step on the graphics card before they are drawn: face shapes, muscles, skin over bones, soft tissue, then their clothes.
// Clothes: every loose point has a place where the tailor put it (its target, which follows the bones). It hangs there like a weight on a string, is blown about, keeps its distance
// to its neighbours in the weave, rests on the layer below, and skirts are pushed about by the legs. Twelve rounds of small corrections settle all that in every step.
// A step: how cloth hangs depends on how much time passes between two times twelve rounds. So the clothes have a clock of their own: at 60 pictures a second they take a step in each, at 144 in every second one, and a picture of a film, which the lens sees at 32 moments a fraction of a millisecond apart, is one step at its first moment. In between they go along with the body as they are. A step at every moment, tiny ones and then a long one over the time while the shutter is closed, threw them to and fro by six millimetres in every picture of a film, and the stripes of a shirt ran into each other.
// Newcomers hang before anybody sees them: REST steps are worked out at once in the pose they have, for everybody in a film and for whoever turns up within HERE metres.
// Everything here is counted from an anchor of its own for each person: a place of whole metres close to them, so that a point is known to less than a thousandth of a millimetre wherever in the city they are. uAnchor holds it for this picture and, SLOTS further on, for the one before.
import * as THREE from 'three';
import { COMMON, built } from '../../../engine/common.js';
import { UniformRows } from '../../../engine/rows.js';
import { frame } from '../../../engine/materials.js';
import { B, COUNT } from './rig.js';
import { ROW, exact } from './pose.js';
import { data2 } from './cast.js';
import { flesh, FACES, MUSCLES, SOFT, SIT, SCALE, LEGS, FRESH, JOINTS, BIND, CALM, NUMBERS } from './body.js';
export const SLOTS = 24, WIDE = 256, TALL = 20, ROUNDS = 12; // near people at once; texels each has in the deform textures
export const STEP = 1 / 60, SHORT = 1 / 110, LONG = .04, REST = 24, HERE = 6; // seconds: a step of the clothes, the shortest and the longest there is
export const POINTS = /* glsl */`
uniform highp sampler2D tPt; uniform highp usampler2D tBw;
vec3 unoct(float f) { float y = floor(f / 4096.0), x = f - y * 4096.0; return octDec(vec2(x, y) / 4095.0 * 2.0 - 1.0); }
ivec2 spot(int q) { return ivec2(q & 1023, q >> 10); }
void skin(highp sampler2D t, int row, uvec4 b, out vec4 r0, out vec4 r1, out vec4 r2) { r0 = r1 = r2 = vec4(0.0); for (int i = 0; i < 4; i++) { float w = float(b.y >> (i * 8) & 255u) / 255.0; if (w == 0.0) break; int k = int(b.x >> (i * 8) & 255u) * 3; r0 += w * texelFetch(t, ivec2(k, row), 0); r1 += w * texelFetch(t, ivec2(k + 1, row), 0); r2 += w * texelFetch(t, ivec2(k + 2, row), 0); } }
void across(vec3 n, out vec3 X, out vec3 Y) { X = normalize(abs(n.y) < 0.9 ? vec3(n.z, 0.0, -n.x) : vec3(0.0, -n.z, n.y)); Y = cross(n, X); }
`;
const QUAD = /* glsl */`
precision highp float; precision highp int; uniform vec4 uSlot[${SLOTS}]; flat out ivec4 vS; void main() { vec4 s = uSlot[gl_InstanceID]; vec2 c = vec2(gl_VertexID & 1, gl_VertexID >> 1), y = (vec2(0.0, ceil(s.y / ${WIDE}.0)) + s.w * ${TALL}.0) / ${SLOTS * TALL}.0; vS = ivec4(s + 0.5); gl_Position = vec4(c.x * 2.0 - 1.0, mix(y.x, y.y, c.y) * 2.0 - 1.0, 0.0, 1.0); }`; // uSlot: first point, points, pose row, slot
const HEAD = `${COMMON}\nprecision highp int; precision highp usampler2D; precision highp isampler2D; flat in ivec4 vS;${POINTS}
uniform highp sampler2D tFace, tPose; uniform highp usampler2D tMu, tRg; uniform vec4 uStep, uWind, uAnchor[${SLOTS * 2}]; // uStep: seconds this step of the clothes lasts (0: they go along with the body as they are), clock, seconds since the last frame, 1 while newcomers come to rest. tPose: the poses of those who are near, one row for each slot
int point() { ivec2 p = ivec2(gl_FragCoord.xy); return (p.y - vS.w * ${TALL}) * ${WIDE} + p.x; }
ivec2 cell(int i) { return ivec2(i & ${WIDE - 1}, vS.w * ${TALL} + (i >> 8)); }
float num(int k) { return texelFetch(tFace, ivec2(k, vS.w), 0).r; }
vec3 num3(int k) { return vec3(num(k), num(k + 1), num(k + 2)); }
bool lost(vec3 v) { uvec3 b = floatBitsToUint(v) & 0x7f800000u; return any(equal(b, uvec3(0x7f800000u))); } // not a number, or endless. Compared bit by bit: compilers optimise the usual tests away
int next(uvec4 r, int k) { return int(r[k >> 1] >> ((k & 1) * 16) & 65535u); }
// The bones point i hangs on. Skirts hang from the hips, not from the legs, unless their wearer sits.
void hung(int i, int type, out vec4 r0, out vec4 r1, out vec4 r2) { skin(tPose, vS.w, texelFetch(tBw, spot(vS.x + i), 0), r0, r1, r2); if (type == 4) { float k = num(${SIT}); ivec2 c = ivec2(${B.pelvis * 3}, vS.w); r0 = mix(texelFetch(tPose, c, 0), r0, k); r1 = mix(texelFetch(tPose, c + ivec2(1, 0), 0), r1, k); r2 = mix(texelFetch(tPose, c + ivec2(2, 0), 0), r2, k); } }
vec3 here() { return uAnchor[vS.w].xyz; } vec3 moved() { return uAnchor[vS.w + ${SLOTS}].xyz - uAnchor[vS.w].xyz; } // where the anchor is; what a place of the picture before has to be shifted by to be counted from it
struct Weave { int type, mate; float loose, back, omega, air; };
Weave weave(uvec4 m) { vec4 c = vec4(uvec4(m.z, m.z >> 8, m.z >> 16, m.z >> 24) & 255u) / 255.0; return Weave(int(m.w & 255u), int(m.w >> 16), 0.25 * c.x * c.x, 0.25 * c.y * c.y, c.z * 42.0, c.w); }
`;
// 1. Where every point would be if nothing were loose.
const MOVE = HEAD + /* glsl */`uniform highp isampler2D tSh; layout(location = 0) out vec4 o; layout(location = 1) out vec4 oN;
void main() { int i = point(); if (i >= vS.y) discard; ivec2 a = spot(vS.x + i); vec4 P = texelFetch(tPt, a, 0); uvec4 b = texelFetch(tBw, a, 0), m = texelFetch(tMu, a, 0); vec3 x = P.xyz, n = unoct(P.w); int c = int(b.z & 63u), s = int(b.z >> 6), ty = int(m.w & 255u);
  for (int k = 0; k < c; k++) { ivec4 d = texelFetch(tSh, spot(s + k), 0); x += num(d.w) * vec3(d.xyz); }
  vec2 mw = vec2(m.x >> 8 & 255u, m.x >> 24) / 255.0; if (mw.x > 0.0) x += n * (mw.x * num(${MUSCLES} + int(m.x & 255u)) + mw.y * num(${MUSCLES} + int(m.x >> 16 & 255u)));
  if (ty == 4) n = normalize(vec3(n.x, 0.1 * n.y, n.z)); // the edge of a hem still faces outwards
  if (ty == 2) { i = int(m.w >> 16); ty = int(texelFetch(tMu, spot(vS.x + i), 0).w & 255u); } vec4 r0, r1, r2; hung(i, ty, r0, r1, r2);
  vec4 p = vec4(x, 1.0); vec3 w = vec3(dot(r0, p), dot(r1, p), dot(r2, p)); vec2 sw = vec2(m.y >> 8 & 255u, m.y >> 24) / 255.0; ivec2 sk = ivec2(m.y & 255u, m.y >> 16 & 255u); if (sw.x > 0.0) { if (sk.x == 11) sw.x *= sqrt(sw.x); w += sw.x * num3(${SOFT} + 3 * sk.x); if (sw.y > 0.0) w += sw.y * num3(${SOFT} + 3 * sk.y); }
  o = vec4(w, 1.0); oN = vec4(normalize(vec3(dot(r0.xyz, n), dot(r1.xyz, n), dot(r2.xyz, n))), 0.0); }`;
// Newcomers begin at rest.
const START = HEAD + /* glsl */`uniform highp sampler2D tTgt; layout(location = 0) out vec4 o; layout(location = 1) out vec4 oV; void main() { if (point() >= vS.y) discard; o = texelFetch(tTgt, ivec2(gl_FragCoord.xy), 0); oV = vec4(0.0); }`;
// 2. Where each loose point would go by itself in this frame: pulled back like a pendulum, slowed by the air, blown by the wind, dragged by its weight when the body leans over.
const GUESS = HEAD + /* glsl */`uniform highp sampler2D tTgt, tTgt0, tTN, tOld, tVel; out vec4 o;
void main() { int i = point(); if (i >= vS.y) discard; ivec2 q = ivec2(gl_FragCoord.xy), a = spot(vS.x + i); vec3 T = texelFetch(tTgt, q, 0).xyz, T0 = texelFetch(tTgt0, q, 0).xyz + moved(); uvec4 m = texelFetch(tMu, a, 0); Weave c = weave(m); float dt = uStep.x; if (c.type == 0 || c.type == 2 || c.loose < 0.003) { o = vec4(T, 0.0); return; }
  vec3 x = texelFetch(tOld, q, 0).xyz + moved(), v = texelFetch(tVel, q, 0).xyz, V = uStep.z > 0.0 ? (T - T0) / uStep.z : vec3(0.0), N = texelFetch(tTN, q, 0).xyz; float fresh = uStep.w > 0.5 ? 0.0 : num(${FRESH}); if (fresh > 0.5) { if (fresh < 1.5) x = T0; v = V; } if (lost(x) || lost(v)) { x = T0; v = vec3(0.0); } if (lost(T0) || lost(N)) { o = vec4(T, 0.0); return; } if (distance(T, T0) > 0.5) { x = T0; V = v = vec3(0.0); } if (!(dt > 0.0) || distance(T, T0) > 0.5) { o = vec4(x + T - T0, 1.0); return; }
  x += T - T0 - dt * V; // where it was when this step began: since then it has gone along with the body, all but the last moment
  vec3 Tc = T + here(); vec2 g = Tc.xz * 0.021 - uWind.xy * uStep.y * 0.16; vec3 dir = vec3(uWind.x, 0.0, uWind.y), e = Tc * 1.7 - dir * uStep.y * 1.6, W = (dir * uWind.z * 1.5 * (0.35 + 0.9 * vnoise(g) + 0.35 * vnoise(g * 2.7 + 9.1)) + (vec3(vnoise3(e), vnoise3(e + 17.3), vnoise3(e + 41.9)) - 0.5) * 1.5 * uWind.z) * (1.0 - num(${CALM})) - v; float k = dot(W, N); // the side turned away from the wind only feels its suction
  vec4 r0, r1, r2; hung(i, c.type, r0, r1, r2); vec3 f = c.air * (N * k * abs(k) * (k > 0.0 ? 5.0 : 13.0) + W * 0.8) + 9.81 * (vec3(r0.y, r1.y, r2.y) / num(${SCALE}) - vec3(0.0, 1.0, 0.0));
  float w = c.omega, z = 2.0 * (c.type == 4 ? 0.22 : 0.28) * w; o = vec4(x + dt * (v + dt * (w * w * (T - x) + z * V + f)) / (1.0 + dt * z + dt * dt * w * w), 1.0); }`;
// 3. One round of corrections, repeated.
const SOLVE = HEAD + /* glsl */`uniform highp sampler2D tX, tTgt, tTN; out vec4 o;
void main() { int i = point(); if (i >= vS.y) discard; ivec2 q = ivec2(gl_FragCoord.xy), a = spot(vS.x + i); vec4 X = texelFetch(tX, q, 0); if (X.w == 0.0) { o = X; return; }
  vec3 x = X.xyz, T = texelFetch(tTgt, q, 0).xyz, N = texelFetch(tTN, q, 0).xyz, P = texelFetch(tPt, a, 0).xyz, c = vec3(0.0), su = vec3(0.0); Weave m = weave(texelFetch(tMu, a, 0)); bool skirt = m.type == 4; float k = num(${SCALE}), n = 0.0; uvec4 r = texelFetch(tRg, a, 0);
  for (int h = 0; h < 8; h++) { int j = next(r, h); if (j == 65535) break; ivec2 aj = spot(vS.x + j), cj = cell(j); uint tj = texelFetch(tMu, aj, 0).w & 255u; if (tj == 2u || (skirt && tj == 0u)) continue; vec4 Y = texelFetch(tX, cj, 0); vec3 Tj = texelFetch(tTgt, cj, 0).xyz, e = Y.xyz - x; float l = length(e), L = k * distance(texelFetch(tPt, aj, 0).xyz, P); if (!skirt) L = max(L, distance(Tj, T)); c += e * ((l - L) / max(l, 1e-5) * (l > L ? 1.0 : skirt ? 0.6 : 0.12) * (Y.w > 0.0 ? 0.5 : 1.0)); su += Y.xyz - Tj; n += 1.0; }
  if (n > 0.0) { x += c / n * 1.6; x = mix(x, T + su / n, skirt ? 0.10 : 0.14); } // neighbours keep their distance, and cloth does not like to be bent sharply
  vec3 u = x - T; float l = length(u), far = m.loose * k; if (l > far) u *= far / l; float h = dot(u, N); if (h < -m.back) u -= N * (h + m.back); x = T + u;
  if (!skirt && m.mate != 65535 && (texelFetch(tMu, spot(vS.x + m.mate), 0).w & 255u) != 4u) { ivec2 cu = cell(m.mate); vec4 Pu = texelFetch(tPt, spot(vS.x + m.mate), 0); vec3 nu = texelFetch(tTN, cu, 0).xyz; float gap = clamp(dot(P - Pu.xyz, unoct(Pu.w)) * k * 0.85, 0.006, 0.045) - dot(x - texelFetch(tX, cu, 0).xyz, nu); if (gap > 0.0) x += nu * min(gap, 0.02); }
  // Legs under a skirt: rounded bars from hip to knee to ankle, thicker behind the thigh and calf. The cloth is pushed out along its own front, never sideways or through. The weave is coarse, so a leg counts as wider than it is; whatever clearance the tailor left is enough.
  if (skirt) { float fat = num(${LEGS}), front = smoothstep(-0.3, 0.3, unoct(texelFetch(tPt, a, 0).w).z); vec3 nb = unoct(texelFetch(tPt, a, 0).w); nb = normalize(vec3(nb.x, 0.1 * nb.y, nb.z)); for (int g = 0; g < 4; g++) { int A = (g >> 1) * 9 + (g & 1) * 3; vec3 p0 = num3(${JOINTS} + A), d = num3(${JOINTS + 3} + A) - p0, b0 = num3(${BIND} + A), d0 = num3(${BIND + 3} + A) - b0; float t = sat(dot(x - p0, d) / dot(d, d)), t0 = sat(dot(P - b0, d0) / dot(d0, d0));
      vec2 R = (g & 1) == 0 ? mix(vec2(0.112, 0.068), vec2(0.084, 0.083), front) : mix(vec2(0.076, 0.070), vec2(0.075, 0.056), front); vec3 e0 = P - b0 - d0 * t0, e = x - p0 - d * t; float s0 = max(dot(e0, nb), 0.0), l0 = max(sqrt(max(dot(e0, e0) - s0 * s0, 0.0)) - 0.03, 0.0), rad = min(mix(R.x, R.y, t) * fat, k * length(vec2(s0, l0)) - 0.003); if (rad <= 0.0) continue;
      float s = dot(e, N), side = max(sqrt(max(dot(e, e) - s * s, 0.0)) - 0.03 * k, 0.0); if (side < rad) x += N * max(0.0, sqrt(rad * rad - side * side) - s); } }
  o = vec4(x, 1.0); }`;
// 4. The result, and how fast everything moved.
const KEEP = HEAD + /* glsl */`uniform highp sampler2D tX, tTgt, tTgt0, tOld, tVel; layout(location = 0) out vec4 o; layout(location = 1) out vec4 oV;
void main() { int i = point(); if (i >= vS.y) discard; ivec2 q = ivec2(gl_FragCoord.xy); vec3 T = texelFetch(tTgt, q, 0).xyz; vec4 X = texelFetch(tX, q, 0); uvec4 m = texelFetch(tMu, spot(vS.x + i), 0); if ((m.w & 255u) == 2u) { // The underside of a hem lies a few millimetres behind the cloth in front of it, however that is turned, stretched or folded just there.
    int g = int(m.w >> 16), tg; ivec2 ag = spot(vS.x + g); tg = int(texelFetch(tMu, ag, 0).w & 255u); vec4 G = texelFetch(tPt, ag, 0), r0, r1, r2; hung(g, tg, r0, r1, r2); vec3 nb = unoct(G.w), d = texelFetch(tPt, spot(vS.x + i), 0).xyz - G.xyz, x = texelFetch(tX, cell(g), 0).xyz, n = vec3(0.0), p = vec3(0.0); if (tg == 4) nb = normalize(vec3(nb.x, 0.1 * nb.y, nb.z)); d -= nb * max(0.0, dot(d, nb) + 0.004);
    mat3 R = transpose(mat3(r0.xyz, r1.xyz, r2.xyz)), A = mat3(1e-5), C = R * 1e-5; uvec4 r = texelFetch(tRg, ag, 0); for (int h = 0; h < 8; h++) { int j = next(r, h); if (j == 65535) break; ivec2 aj = spot(vS.x + j); uint tj = texelFetch(tMu, aj, 0).w & 255u; if (tj == 2u || (tg == 4 && tj == 0u)) { p = vec3(0.0); continue; } vec3 e = texelFetch(tPt, aj, 0).xyz - G.xyz, f = texelFetch(tX, cell(j), 0).xyz - x; e -= nb * dot(e, nb); A += outerProduct(e, e); C += outerProduct(f, e); n += cross(p, f); p = f; }
    float s = num(${SCALE}); n = dot(n, n) > 1e-12 && dot(n, R * nb) > 0.0 ? normalize(n) * s : R * nb; float w = 2e-3; A += outerProduct(nb, nb) * w; C += outerProduct(n, nb) * w; float l = length(d), c = min(1.0, 0.07 / max(l, 1e-4)); X.xyz = x + C * (inverse(A) * (d * c)) + R * (d * (1.0 - c)); }
  if ((m.w & 255u) < 2u && (m.w >> 16) != 65535u && (texelFetch(tMu, spot(vS.x + int(m.w >> 16)), 0).w & 255u) == 4u) { // Skin or trousers under a skirt give way to it: find the bit of skirt nearest to it now, and stay a few millimetres behind that. Below the hem it is free.
    int g = int(m.w >> 16), from; vec3 c = texelFetch(tX, cell(g), 0).xyz, a = vec3(0.0), n = a, p = a, e; float best = distance(c, X.xyz), w = 0.0; for (int it = 0; it < 5; it++) { from = g; uvec4 r = texelFetch(tRg, spot(vS.x + from), 0); a = n = p = vec3(0.0); w = 0.0; for (int h = 0; h < 8; h++) { int j = next(r, h); if (j == 65535) break; if ((texelFetch(tMu, spot(vS.x + j), 0).w & 255u) != 4u) { p = vec3(0.0); continue; } e = texelFetch(tX, cell(j), 0).xyz; float d = distance(e, X.xyz); if (d < best) { best = d; g = j; } e -= c; n += cross(p, e); p = e; a += e; w += 1.0; } if (g == from) break; c = texelFetch(tX, cell(g), 0).xyz; }
    if (w > 1.5 && dot(n, n) > 1e-14) { n = normalize(n); a = -a / w; float l = length(a), free = smoothstep(0.012, 0.025, l) * smoothstep(-0.005, 0.02, dot(X.xyz - c, a / max(l, 1e-4))); X.xyz -= n * clamp(dot(X.xyz - c, n) + 0.007, 0.0, 0.06) * (1.0 - free); } }
  if (lost(X.xyz)) X = vec4(T, 0.0); // whatever went wrong, clothes stay on
  o = vec4(X.xyz, 1.0); if (X.w == 0.0) { oV = vec4(0.0); return; } if (!(uStep.x > 0.0)) { oV = texelFetch(tVel, q, 0); return; } float fresh = uStep.w > 0.5 ? 0.0 : num(${FRESH}); vec3 T0 = texelFetch(tTgt0, q, 0).xyz + moved(), V = (T - T0) / uStep.z, x0 = fresh > 0.5 && fresh < 1.5 ? T0 : texelFetch(tOld, q, 0).xyz + moved(), r = (X.xyz - T - x0 + T0) / uStep.x; oV = distance(T, T0) > 0.5 ? vec4(0.0) : vec4(V + r * min(1.0, 5.0 / max(length(r), 1e-4)), 0.0); if (lost(oV.xyz)) oV = vec4(0.0); }`;
// 5. Which way every point faces, how sharply it curves, and how far the cloth around it is squeezed or stretched (along two directions across its normal in the bind pose). The edge of a hem is lit like its outside.
const TURN = HEAD + /* glsl */`uniform highp sampler2D tPos, tTN; layout(location = 0) out vec4 o; layout(location = 1) out vec4 oE; vec3 at(int i) { return texelFetch(tPos, cell(i), 0).xyz; }
void main() { int i = point(); if (i >= vS.y) discard; ivec2 a = spot(vS.x + i); vec4 P = texelFetch(tPt, a, 0); uvec4 b = texelFetch(tBw, a, 0), r = texelFetch(tRg, a, 0), m = texelFetch(tMu, a, 0); vec3 n = vec3(0.0), bend = vec3(0.0), nb = unoct(P.w), S = vec3(0.0), X, Y; float c = 0.0, k1 = num(${SCALE}); across(nb, X, Y); bool cloth = (m.w & 255u) == 1u || (m.w & 255u) == 4u; vec3 nt = texelFetch(tTN, ivec2(gl_FragCoord.xy), 0).xyz; if ((b.w & 2u) == 0u && (r.x >> 16) != 65535u) { vec3 p = at(i), e0 = vec3(0.0), f; int k = 0; for (; k < 8; k++) { int j = next(r, k); if (j == 65535) break; vec3 e = at(j) - p; bend -= e / max(dot(e, e), 1e-8); c += 1.0; if (k > 0) { vec3 g = cross(e0, e); if (!cloth || dot(g, nt) > 0.12 * length(g)) n += g; } else f = e; e0 = e; if (cloth) { vec3 g = texelFetch(tPt, spot(vS.x + j), 0).xyz - P.xyz; vec2 d = vec2(dot(g, X), dot(g, Y)); d /= max(length(d), 1e-5); S += clamp(length(e) / max(k1 * length(g), 1e-4) - 1.0, -0.6, 0.6) * vec3(d * d, d.x * d.y); } } if ((b.w & 1u) == 1u) { vec3 g = cross(e0, f); if (!cloth || dot(g, nt) > 0.12 * length(g)) n += g; } }
  if (dot(n, n) < 1e-16) { vec4 r0, r1, r2; skin(tPose, vS.w, b, r0, r1, r2); n = vec3(dot(r0.xyz, nb), dot(r1.xyz, nb), dot(r2.xyz, nb)); } n = normalize(n); o = vec4(n, c > 0.0 ? clamp(2.0 * dot(n, bend) / c, 0.0, 400.0) : 20.0); S /= max(c, 1.0); oE = vec4(4.0 * S - vec3(S.x + S.y, S.x + S.y, 0.0), sqrt(weave(m).loose)); }`; // o.w: per metre

// The quad shader addresses fixed strips of TALL rows. Keep the same
// viewport when only slot zero has storage, so its texels land unchanged.
const target = (type, second, slots = 1) => {
  const o = { type, format: THREE.RGBAFormat, minFilter: THREE.NearestFilter, magFilter: THREE.NearestFilter, depthBuffer: false, generateMipmaps: false };
  const t = new THREE.WebGLRenderTarget(WIDE, slots * TALL, second ? { ...o, count: 2 } : o);
  t.viewport.w = SLOTS * TALL;
  if (second) t.textures[1].type = second;
  return t;
};
const F = THREE.FloatType, H = THREE.HalfFloatType;
export class Deform {
  constructor(engine, L) {
    this.engine = engine; this.k = 0; this.owed = 0; /* seconds the clothes have not stepped through yet */ this.then = NaN; const u = v => ({ value: v }); this.aim = [target(F, H), target(F, H)]; this.state = [target(F, H), target(F, H)]; this.work = [target(F), target(F)]; this.nrm = target(H, H); this.faceT = data2(this.faces = new Float32Array(NUMBERS), NUMBERS, 1, THREE.RedFormat, THREE.FloatType, 'R32F'); this.slots = new UniformRows(SLOTS, 4); this.uStep = u(new THREE.Vector4()); this.anchor = new Float32Array(SLOTS * 8); this.rows = [0, 1].map(() => new Float32Array(ROW)); this.rowT = this.rows.map(a => data2(a, COUNT * 3, 1, THREE.RGBAFormat, THREE.FloatType));
    const all = this.all = { uSlot: this.slots.uniform, uStep: this.uStep, uWind: frame.uWind, uAnchor: u(this.anchor), tPt: u(L.tPt), tBw: u(L.tBw), tMu: u(L.tMu), tRg: u(L.tRg), tSh: u(L.tSh), tFace: u(this.faceT), tPose: u(null), tTgt: u(null), tTgt0: u(null), tTN: u(null), tOld: u(null), tVel: u(null), tX: u(null), tPos: u(null) }; this.cam = new THREE.OrthographicCamera();
    const step = (name, frag) => { const m = new THREE.RawShaderMaterial({ name: 'folk-' + name, glslVersion: THREE.GLSL3, vertexShader: QUAD, fragmentShader: frag, uniforms: all, depthTest: false, depthWrite: false, side: THREE.DoubleSide }), g = new THREE.InstancedBufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(new Uint8Array(4), 1)); g.setIndex([0, 1, 2, 1, 3, 2]); g.instanceCount = 0; const o = new THREE.Mesh(g, m), s = new THREE.Scene(); o.frustumCulled = false; s.add(o); s.matrixWorldAutoUpdate = false; return { s, g }; };
    this.steps = Object.fromEntries(Object.entries({ move: MOVE, start: START, guess: GUESS, solve: SOLVE, keep: KEEP, turn: TURN }).map(([k, f]) => [k, step(k, f)]));
    engine.r.domElement?.addEventListener('webglcontextlost', () => {
      for (const t of [...this.aim, ...this.state, ...this.work, this.nrm, this.faceT, ...this.rowT]) t.dispose();
      this.restart = true;
    });
    // The close passes are outside the main scene. Link them with the
    // other shaders and let the driver see each output format once.
    const mats = [];
    for (const { s } of Object.values(this.steps)) for (const m of engine.r.compile(s, this.cam)) mats.push(m);
    built(engine.r, mats).then(() => this.prepare(mats));
  }
  prepare(mats) {
    const r = this.engine.r;
    // A slow compiler may finish after the first frame. Leave the active
    // view alone in that case and use the regular first draw.
    if (this.started || this.engine.frameNo || r.getContext().isContextLost()) return;
    // Ask for program information before any draw. Asking after each
    // one would wait for the previous one on the graphics card.
    for (const m of mats) {
      const p = r.properties.get(m).currentProgram;
      if (!p) return;
      p.getUniforms(); p.getAttributes();
    }
    const one = target(F), two = target(F, H), normals = target(H, H);
    for (const t of [one, two, normals]) t.setSize(1, 1);
    const a = data2(new Uint32Array(4), 1, 1, THREE.RGBAIntegerFormat, THREE.UnsignedIntType, 'RGBA32UI');
    const b = data2(new Int8Array(4), 1, 1, THREE.RGBAIntegerFormat, THREE.ByteType, 'RGBA8I');
    const old = { ...this.all }, rt = r.getRenderTarget(), layer = r.getActiveCubeFace(), mip = r.getActiveMipmapLevel();
    try {
      // Zero points make an empty strip. No body or pose data is needed.
      const u = value => ({ value });
      Object.assign(this.all, { tPt: u(null), tFace: u(null), tBw: u(a), tMu: u(a), tRg: u(a), tSh: u(b) });
      for (const [name, { s, g }] of Object.entries(this.steps)) {
        r.setRenderTarget(name === 'turn' ? normals : name === 'guess' || name === 'solve' ? one : two);
        g.instanceCount = 1; r.render(s, this.cam);
      }
    } finally {
      Object.assign(this.all, old);
      for (const { g } of Object.values(this.steps)) g.instanceCount = 0;
      r.setRenderTarget(rt, layer, mip);
      for (const t of [a, b, one, two, normals]) t.dispose();
    }
  }
  // Pay for a full cast once, when another actor joins. Preserve
  // the previous targets, positions and velocities of an actor already
  // moving. The other surfaces are completely overwritten by this frame.
  expand(previous, keep) {
    const r = this.engine.r, full = t => t.setSize(WIDE, SLOTS * TALL);
    full(this.nrm);
    for (const t of this.work) full(t);
    for (const pair of [this.aim, this.state]) {
      full(pair[previous ^ 1]);
      const old = pair[previous];
      if (!keep) { full(old); continue; }
      const next = pair[previous] = target(F, H, SLOTS);
      r.initRenderTarget(next);
      r.copyTextureToTexture(old.texture, next.texture);
      if (pair === this.state) r.copyTextureToTexture(old.textures[1], next.textures[1]);
      old.dispose();
    }
    const faces = new Float32Array(NUMBERS * SLOTS);
    faces.set(this.faces);
    this.faceT.dispose();
    this.faceT.image = { data: this.faces = faces, width: NUMBERS, height: SLOTS };
    this.rowT.forEach((t, i) => { const a = new Float32Array(ROW * SLOTS); a.set(this.rows[i]); t.dispose(); t.image = { data: this.rows[i] = a, width: COUNT * 3, height: SLOTS }; t.needsUpdate = true; });
  }
  // Each group starts with move. All following passes index the same
  // rows, and successive solve draws even share one program.
  group(list) {
    const S = this.slots.data;
    this.slots.use(list.length);
    for (let i = 0; i < list.length; i++) {
      const p = list[i], k = i * 4;
      S[k] = p.v.base; S[k + 1] = p.v.n; S[k + 2] = p.row; S[k + 3] = p.slot;
    }
  }
  run(name, rt, L, repeat = false) {
    const r = this.engine.r, step = this.steps[name];
    this.slots.uniform.needsUpdate = !repeat;
    step.g.instanceCount = L.length;
    r.setRenderTarget(rt); r.render(step.s, this.cam);
  }
  // An anchor stays where it is until its person is eight metres away from it. Newcomers (w is 0) get one at once, for both pictures.
  hang(a, M, o) {
    const A = this.anchor, b = a + SLOTS * 4, fresh = !A[a + 3]; let far = fresh; for (let c = 0; c < 3; c++) { A[b + c] = A[a + c]; if (!(Math.abs(M[o + c * 4 + 3] - A[a + c]) < 8)) far = true; }
    if (far) for (let c = 0; c < 3; c++) { const x = Math.round(M[o + c * 4 + 3]); A[a + c] = x - x === 0 ? x : 0; if (fresh) A[b + c] = A[a + c]; } A[a + 3] = 1;
  }
  // A pose counted from that anchor.
  close(R, r, M, o, a) { const A = this.anchor, x = A[a], y = A[a + 1], z = A[a + 2]; R.set(M.length === ROW ? M : M.subarray(o, o + ROW), r); for (let i = 3; i < ROW; i += 12) { R[r + i] = M[o + i] - x; R[r + i + 4] = M[o + i + 4] - y; R[r + i + 8] = M[o + i + 8] - z; } }
  // near: people with a slot; young: those who just got one; out: matrices of everybody; before: their texture a frame ago.
  frame(near, young, out, now, before, dt, time) {
    const r = this.engine.r, U = this.all, auto = r.autoClear;
    this.k ^= 1;
    if (!near.length) return;
    const k = this.k, j = k ^ 1, aim = this.aim, st = this.state;
    if (this.restart) {
      if (r.getContext().isContextLost()) return;
      this.restart = false;
      young = near;
    }
    // A film's cast can start off camera. Size for the cast on its first
    // draw, so walking up to the group never causes another allocation.
    if (this.faces.length === NUMBERS && out.length > ROW) this.expand(j, this.started && near.length > young.length);
    this.started = true; r.autoClear = false;
    const film = this.engine.shutter, since = dt, jump = !!film && Math.abs(time - this.then - since) > .1; this.then = time; if (jump) young = near; // a film that was moved on: everybody is where they are now, and not on a way from where they were
    this.owed += since; const h = since > 0 && this.owed > SHORT && !film?.i ? Math.min(this.owed, LONG) : 0, falls = young.length > 0 && (!!film || young.some(p => p.far < HERE)); if (h) this.owed = 0; dt = Math.min(dt, LONG);
    for (const p of young) { p.flesh = null; p.begins = falls ? 2 : 1; this.anchor[p.slot * 4 + 3] = 0; }
    for (const p of near) { const q = p.slot * NUMBERS, a = p.slot * 4, E = exact(p, out), M = E ?? out, o = E ? 0 : p.row * ROW; this.hang(a, M, o); this.close(this.rows[k], p.slot * ROW, M, o, a); if (p.face) this.faces.set(p.face, q); else this.faces.fill(0, q, q + FACES); flesh(p, M, o, dt, time, this.faces, q, this.anchor, a); this.faces[q + CALM] = p.light ? 1 : 0; if (!p.flesh || this.faces[q + FRESH] && !p.begins) p.begins = 1; if (p.begins) { this.faces[q + FRESH] = p.begins; if (h && p.flesh) p.begins = 0; } /* until the first step of their clothes */ }
    for (const p of young) if (jump) this.rows[j].set(this.rows[k].subarray(p.slot * ROW, (p.slot + 1) * ROW), p.slot * ROW); else this.close(this.rows[j], p.slot * ROW, before?.image?.data ?? out, p.row * ROW, p.slot * 4);
    this.faceT.needsUpdate = this.rowT[k].needsUpdate = true;
    if (young.length) { this.rowT[j].needsUpdate = true; this.group(young); U.tPose.value = this.rowT[j]; this.run('move', aim[j], young); U.tTgt.value = aim[j].textures[0]; this.run('start', st[j], young); if (falls) this.rest(young, film ? Math.min(film.dt, LONG) : STEP, j, time); }
    this.uStep.value.set(h, time, since, 0);
    this.group(near);
    U.tPose.value = this.rowT[k]; this.run('move', aim[k], near); U.tTgt.value = aim[k].textures[0]; U.tTN.value = aim[k].textures[1]; U.tTgt0.value = aim[j].textures[0]; U.tOld.value = st[j].textures[0]; U.tVel.value = st[j].textures[1]; this.settle(near, st[k], h ? ROUNDS : 0);
    U.tPos.value = st[k].textures[0]; this.run('turn', this.nrm, near); r.autoClear = auto; r.setRenderTarget(null);
  }
  settle(list, to, rounds) { const U = this.all; this.run('guess', this.work[0], list); let w = 0; for (let i = 0; i < rounds; i++, w ^= 1) { U.tX.value = this.work[w].texture; this.run('solve', this.work[w ^ 1], list, i > 0); } U.tX.value = this.work[w].texture; this.run('keep', to, list); }
  // The clothes of newcomers fall into place in the pose they had a picture ago, in steps of h seconds from one of the two states to the other and back; the last one ends in the older, from which this picture goes on.
  rest(list, h, j, time) { const U = this.all, { aim, state: st } = this; U.tTgt0.value = aim[j].textures[0]; U.tTN.value = aim[j].textures[1]; for (let i = REST; i > 0; i--) { const a = i & 1 ? j ^ 1 : j; this.uStep.value.set(h, time - i * h, h, 1); U.tOld.value = st[a].textures[0]; U.tVel.value = st[a].textures[1]; this.settle(list, st[a ^ 1], ROUNDS); } }
  get now() { return this.state[this.k].textures[0]; } get old() { return this.state[this.k ^ 1].textures[0]; } // all points of those who are near
  get row() { return this.rowT[this.k]; } get rowOld() { return this.rowT[this.k ^ 1]; } // and their poses
}
