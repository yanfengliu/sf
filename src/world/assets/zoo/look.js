// How an animal of the zoo is drawn: its skin with the coat on it, single hairs, wet eyes. Shaders only; beast.js feeds them. No three.js.
// Places are metres in the frame of the animal as it was grown, standing: x to its left, y up, z ahead. uTurn carries them into the city, uFrom says where the animal lies from the lens: so nothing trembles however near the lens is.
import { FLAG } from '../../../engine/materials.js';
import { HAIR, ROWS } from './grow.js';

const PLACE = /* glsl */`
uniform mat4 uNow, uWas; uniform mat3 uTurn, uTurnWas; uniform vec3 uFrom, uFromWas; uniform highp sampler2D tBones;
// Every bone is a turn and a way in one (a dual quaternion): skin between two of them goes round the joint and does not cave in
mat2x4 bone(uint b, int row) { return mat2x4(texelFetch(tBones, ivec2(int(b) * 2, row), 0), texelFetch(tBones, ivec2(int(b) * 2 + 1, row), 0)); }
mat2x4 hold(uvec4 b, vec4 w, int row) { mat2x4 a = bone(b.x, row), m = a * w.x, c; if (w.y > 0.0) { c = bone(b.y, row); m += c * (dot(a[0], c[0]) < 0.0 ? -w.y : w.y); } if (w.z > 0.0) { c = bone(b.z, row); m += c * (dot(a[0], c[0]) < 0.0 ? -w.z : w.z); } if (w.w > 0.0) { c = bone(b.w, row); m += c * (dot(a[0], c[0]) < 0.0 ? -w.w : w.w); } return m * (1.0 / length(m[0])); }
vec3 rot(mat2x4 m, vec3 v) { return v + 2.0 * cross(m[0].xyz, cross(m[0].xyz, v) + m[0].w * v); }
vec3 carry(mat2x4 m, vec3 p) { return rot(m, p) + 2.0 * (m[0].w * m[1].xyz - m[1].w * m[0].xyz + cross(m[0].xyz, m[1].xyz)); }
#ifndef SHADOW
out vec3 vRel;
void send(vec3 r, vec3 was, vec3 n) { vRel = r; vWorld = r + uCam; vN = n; vCur = uNow * vec4(r, 1.0); vPrv = uWas * vec4(was, 1.0); gl_Position = projectionMatrix * vec4(mat3(viewMatrix) * r, 1.0); }
#else
void send(vec3 r, vec3 was, vec3 n) { if (uMacro.w > 0.5) gl_Position = projectionMatrix * vec4(mat3(viewMatrix) * r + uMacro.xyz, 1.0); else gl_Position = projectionMatrix * viewMatrix * vec4(r + uCam, 1.0); }
#endif
`;
// uBreath: how far the flanks stand out now and a moment ago (m)
export const SKIN_VERT = PLACE + /* glsl */`
in vec3 position; in vec4 aN, aW, aV, aC, aZ; in uvec4 aB; in uvec2 aS; uniform vec2 uBreath;
#ifndef SHADOW
out vec3 vP, vNr, vTr, vT; out vec4 vV, vC, vDeep; flat out uint vS;
#endif
void main() {
  mat2x4 m = hold(aB, aW, 0), o = hold(aB, aW, 1); vec3 n = octDec(aN.xy), t = octDec(aN.zw), q = carry(m, position), w = carry(o, position), N = rot(m, n); float side = smoothstep(0.12, 0.34, abs(position.x)) * smoothstep(-1.05, -0.6, position.z) * smoothstep(0.15, -0.25, position.z) * smoothstep(1.5, 1.8, position.y); q += N * uBreath.x * side; w += N * uBreath.y * side;
#ifndef SHADOW
  vP = position; vNr = n; vTr = t; vT = uTurn * rot(m, t); vV = aV; vC = aC; vDeep = vec4(aZ.xy, (float(aS.y) - 32768.0) / 256.0, aZ.z); vS = aS.x;
#endif
  send(uTurn * q + uFrom, uTurnWas * w + uFromWas, normalize(uTurn * N));
}`;
// The way a strand lies, as the light pass wants it: its angle round the way out of the skin
const LIE = /* glsl */`
uint lie(vec3 N, vec3 T, float r) { vec3 X = normalize(abs(N.y) < 0.9 ? vec3(N.z, 0.0, -N.x) : vec3(0.0, -N.z, N.y)), Y = cross(N, X); T -= N * dot(N, T); return uint(floor(fract(atan(dot(T, Y), dot(T, X)) / (2.0 * PI) + 1.0) * 255.0 + r)) & 255u; }
void fur(vec3 col, vec3 N, vec3 T, float rough, float thin, float lift, float shift, float ao) { float r1 = hash12(gl_FragCoord.xy + 17.0 * uFrameNo), r2 = hash12(gl_FragCoord.yx + 31.0 * uFrameNo + 5.0); writeX(col, N, rough, ${FLAG.HAIR}.0, lie(N, T, r1) | uint(clamp(thin, 0.0, 1.0) * 15.0 + 0.5) << 8 | uint(clamp(lift * 7.5 + r2, 0.0, 15.0)) << 12 | uint(clamp(shift, 0.0, 1.0) * 255.0) << 16, clamp(ao, 0.0, 1.0)); }
`;
// A seed of a patch: [place, how far it may grow], [way out of the skin, half the line], [shade, hue, chance, size], then its neighbours.
// uCoat: darkest and lightest share of the patches, how much darker their middle is, how torn their edge. uPatch: their colour
export const SKIN_FRAG = LIE + /* glsl */`
in vec3 vRel, vP, vNr, vTr, vT; in vec4 vV, vC, vDeep; flat in uint vS; uniform highp sampler2D tSeeds; uniform mat3 uTurn; uniform vec3 uPatch; uniform vec4 uCoat; uniform float uHere;
vec4 S(int k, int i) { return texelFetch(tSeeds, ivec2(i, k), 0); }
// How deep inside its patch a place lies (m), less than nought on the lines. mine: shade, hue, chance, size of the patch; home: where it grew from
float patchAt(vec3 p, vec3 n, int k, out vec4 mine, out vec3 home) {
  // of the seeds all around only those are asked for more that can be the nearest (first loop) or whose line can be felt here (second): the picture is the same, for half the reading
  vec4 P[17]; float D[17], L[17]; int id[17], near = 0, count = 1; id[0] = k; vec4 next[4]; for (int i = 0; i < 4; i++) next[i] = S(k, 3 + i);
  for (int i = 0; i < 17; i++) { int j = i == 0 ? k : int(next[(i - 1) >> 2][(i - 1) & 3]); if (j < 0) break; vec4 a = S(j, 0); vec3 d = p - a.xyz; P[i] = a; D[i] = dot(d, d); L[i] = -1.0; id[i] = j; count = i + 1; if (i == 0 || D[i] < D[near]) { vec4 b = S(j, 1); float t = (1.0 - dot(n, b.xyz)) * a.w * 0.6; L[i] = b.w; D[i] += t * t; if (D[i] < D[near]) near = i; } }
  mine = S(id[near], 2); home = P[near].xyz; float size = mine.w, K = 1.0 / (0.050 * size), sum = 0.0;
  for (int i = 0; i < count; i++) { if (i == near) continue; float l = distance(P[i].xyz, home); if ((D[i] - D[near]) / (2.0 * l) > 0.017 + 9.0 / K) continue; if (L[i] < 0.0) { vec4 b = S(id[i], 1); float t = (1.0 - dot(n, b.xyz)) * P[i].w * 0.6; L[i] = b.w; D[i] += t * t; }
    float pair = hash12(vec2(id[i] + id[near], id[i] * id[near] % 4093)), w = 0.5 * (L[i] + L[near]) * (0.56 + 0.72 * pair); if (pair > 0.93) w *= mix(0.25, 1.0, smoothstep(-0.9, 0.5, sin(dot(p, vec3(13.0, 19.0, 16.0)) + pair * 60.0))); /* some lines run out */ sum += exp(-K * ((D[i] - D[near]) / (2.0 * l) - w)); }
  return -log(max(sum, 1e-20)) / K;
}
void main() {
  if (uHere < 1.0 && fract(hash12(gl_FragCoord.xy) + 0.618034 * uFrameNo) > uHere) discard; // has just grown: comes into view dot by dot
  vec3 N = normalize(vN), n = normalize(vNr), t = normalize(vTr - n * dot(vTr, n)), b = cross(n, t), T = normalize(vT); float px = 0.5 * (length(dFdx(vP)) + length(dFdy(vP))), bare = vV.w, wet = vV.z, ao = vV.x, r1 = hash12(gl_FragCoord.xy + 17.0 * uFrameNo), r2 = hash12(gl_FragCoord.yx + 31.0 * uFrameNo + 5.0);
  // strands: a fine grain along the way the coat lies, measured from the middle of a small cube of space so that it bends with the skin; where two cubes meet their strands stand mixed, so that no seam shows
  float pick = vnoise3(vP * 800.0); vec3 cube = floor(vP * 13.0 + (fract(pick * vec3(3.0, 17.3, 41.7)) - 0.5) * 0.62), from = vP - (cube + 0.5) / 13.0; vec2 g = vec2(dot(from, b), dot(from, t)) + 3.7 * vec2(hash12(cube.xy + cube.z * 7.0), hash12(cube.yz + cube.x * 5.0 + 3.0)); float see1 = 1.0 - smoothstep(0.35, 1.0, px * 900.0), see2 = 1.0 - smoothstep(0.35, 1.0, px * 330.0), see3 = 1.0 - smoothstep(0.35, 1.0, px * 110.0), see4 = 1.0 - smoothstep(0.35, 1.1, px * 190.0);
  float s1 = see1 > 0.0 ? (vnoise(g * vec2(1500.0, 95.0)) - 0.5) * see1 : 0.0, s2 = see2 > 0.0 ? (vnoise(g * vec2(520.0, 42.0) + 7.0) - 0.5) * see2 : 0.0, s3 = see3 > 0.0 ? (vnoise(g * vec2(160.0, 24.0) + 19.0) - 0.5) * see3 : 0.0, s4 = see4 > 0.0 ? (vnoise(g * vec2(300.0, 34.0) + 41.0) - 0.5) * see4 : 0.0, grain = s1 * 0.42 + s2 * 0.48 + s4 * mix(0.62, 0.40, see1) + s3 * mix(0.34, 0.18, see2); // close by the single hairs carry it, farther away the tufts
  // the patch: a hair has the colour of the place it grows from, so edges are torn along the coat; and no edge is straight
  vec3 p = vP - t * (0.0045 + uCoat.w * (s1 * 0.8 + s2 * 1.1 + s3)); p += 0.0050 * sin(vP.yzx * 43.0 + 2.6 * sin(vP.zxy * 19.0)) + 0.0021 * sin(vP.zxy * 127.0 + 2.0 * sin(vP.yzx * 61.0)); 
#ifdef STRIPES
  // stripes: dark where the slow measure vDeep.z of the body is near the middle between two whole numbers; vDeep.y: the dark share. Edges torn along the coat as above, each stripe a little wider or narrower than the next
  // The fore leg (vDeep.w) has a measure of its own: over its top they stand like roofs, farther down level. And one line along the back
  float tear = s2 * 1.1 + s3 * 0.9 + s1 * 0.5, leg = smoothstep(0.46, 0.54, vDeep.w + 0.06 * tear), deep = 0.03, head = 1.0 - vDeep.x; vec3 all = vec3(vDeep.z, (vP.y + 5.5 * max(0.0, vP.y - 0.66) * abs(vP.z - 0.02)) / mix(0.040, 0.058, smoothstep(0.3, 0.8, vP.y)), -19.5257 + 9.82093 * (vP.y + vP.z) - 0.10 * sin(vP.x * 20.0)), fw = fwidth(all);
  // Where head and neck meet (head: 0 neck .. 1 head) the corners carry the measure of the head, and the one of the neck is reckoned here (measure() of zebra.js), so that the stripes of the one end at those of the other and do not run into each other
  bool nape = head > 0.00002; if (nape) leg = 1.0 - smoothstep(0.46, 0.54, head + 0.06 * tear); vec2 ph = nape ? all.xz : all.xy, aw = max(vec2(0.02), (nape ? fw.xz : fw.xy) * 0.75); ph += 0.05 * sin(vP.y * 23.0 + 3.0 * sin(vP.z * 17.0)) + 0.035 * sin(vP.y * 61.0 + vP.z * 47.0);
  vec2 id = floor(ph), wide = vDeep.y * (0.84 + 0.32 * vec2(hash12(vec2(id.x, 7.0)), hash12(vec2(id.y, nape ? 7.0 : 11.0)))), away = abs(fract(ph) - 0.5) + 0.10 * tear, two = mix((1.0 - smoothstep(0.5 * wide - aw, 0.5 * wide + aw, away)) * smoothstep(0.0, 0.06, wide), wide, smoothstep(0.35, 0.8, aw));
  float on = vDeep.y < 0.01 ? 0.0 : mix(two.x, two.y, leg); on = max(on, (1.0 - smoothstep(0.009, 0.015, abs(vP.x) + 0.006 * tear)) * smoothstep(-0.12, -0.17, vP.z) * smoothstep(-0.98, -0.94, vP.z) * smoothstep(1.02, 1.08, vP.y)); vec4 mine = vec4(hash12(vec2(nape && leg > 0.5 ? id.y : id.x, 3.0)), 0.5, 0.0, 0.1);
  #define DARKER 1.0
#else
  #define DARKER vDeep.x
  vec4 mine; vec3 home; float deep = patchAt(p, n, int(vS), mine, home), aa = max(0.0011, px * 0.75), much = vC.a * 1.3, on = smoothstep(-aa, aa, deep) * smoothstep(mine.z * 0.75, mine.z * 0.75 + 0.45, much);
#endif
  vec3 base = vC.rgb * vC.rgb, dark = uPatch * mix(uCoat.x, uCoat.y, mine.x) * vec3(1.0, mix(0.90, 1.12, mine.y), mix(0.86, 1.14, mine.y)) * DARKER; dark *= mix(1.08, 1.0 - uCoat.z * (0.25 + 1.3 * mine.z), smoothstep(0.0, mine.w * 0.34, deep)); float mott = vnoise(vP.yz * 21.0 + vP.x * 17.0) + 0.5 * vnoise(vP.yz * 63.0 - vP.x * 47.0) - 0.75; dark *= 1.0 + 0.22 * mott; base *= 1.0 + 0.16 * mott;
  float soil = smoothstep(0.38, 0.78, vnoise(vP.yz * 5.0 + vP.x * 4.0) * 0.6 + vnoise(vP.yz * 19.0 - vP.x * 15.0 + 9.0) * 0.4) * (0.35 + 0.65 * smoothstep(1.7, 0.3, vP.y)); base *= mix(vec3(1.0), vec3(0.84, 0.74, 0.60), soil); dark = mix(dark, vec3(0.20, 0.145, 0.095), 0.16 * soil); // dust of the meadow
  vec3 col = mix(base, dark, on * (1.0 - bare)); float hairy = 1.0 - smoothstep(0.25, 0.7, bare);
  if (hairy < 0.5) { // hoof, lips, nostrils, rims of the eyes
    vec3 q = vP * 520.0; float c = vnoise3(q) * 0.6 + vnoise3(q * 2.1) * 0.4, seen = 1.0 - smoothstep(0.2, 0.9, px * 600.0); vec3 M = normalize(N + (uTurn * (vec3(vnoise3(q + 5.0), vnoise3(q + 11.0), vnoise3(q + 23.0)) - 0.5)) * 0.35 * seen); bool hoof = wet > 0.15 && wet < 0.35;
    if (hoof) { vec3 mid = vP - S(int(vS), 0).xyz; float ring = vnoise(vec2(vP.y * 420.0, 3.0)) * 0.5 + vnoise(vec2(atan(mid.x, mid.z) * 40.0, vP.y * 30.0)) * 0.5; col *= 0.72 + 0.5 * ring; col = mix(col, vec3(0.235, 0.175, 0.115), (0.35 + 0.5 * vnoise(vP.xz * 70.0 + vP.y * 40.0)) * smoothstep(0.085, 0.0, vP.y)); writeG(col, M, 0.58, 0.0, 0.0, 0.0, ao); return; }
#ifdef STRIPES
    if (ao < 0.30) { writeG(col, N, 0.95, 0.0, ${FLAG.SHADED}.0, 0.35, max(ao, 0.15)); return; } // inside nostrils and mouth: little sun comes in and nothing is mirrored, or a low sun makes glass of them
#endif
    writeX(col * (0.8 + 0.4 * c), M, mix(0.5, 0.24, wet), ${FLAG.SKIN}.0, pack8(N, vec2(r1, r2)) | 7u << 16 | 15u << 20, ao); return; }
  vec3 B = normalize(cross(N, T)); col *= 1.0 + mix(0.72, 0.66, on) * grain; float fold = vV.y * (1.0 - smoothstep(0.25, 0.8, px * 80.0)), valley = 0.0, slope = 0.0; if (fold > 0.01) { float ph = dot(vP, vec3(0.0, 0.86, 0.51)) * 250.0 + 9.0 * vnoise(vP.zy * 6.0 + vP.x * 5.0) + 4.0 * vnoise(vP.yz * 17.0 - vP.x * 13.0), c = 0.5 + 0.5 * cos(ph); fold *= smoothstep(0.30, 0.65, vnoise(vP.yz * 7.0 + vP.x * 11.0 + 31.0)); valley = c * c * c * fold; slope = sin(ph) * c * c * 1.3 * fold; col *= 1.0 - 0.17 * valley; } T = normalize(T + B * (s2 * 0.9 + s3 * 0.7) + N * (0.10 + 0.25 * s1)); vec3 M = normalize(N + B * (s1 * 0.30 + s2 * 0.34 + s4 * 0.34 + s3 * 0.16) - normalize(vT) * (s3 * 0.10) + uTurn * vec3(0.0, 0.86, 0.51) * (slope * 0.5)); ao *= 1.0 - 0.22 * valley;
  fur(max(col, 0.0), M, T, 0.44, 0.35, 0.86 + 0.5 * grain, 0.5 + 0.45 * s2, ao * (0.93 + 0.35 * grain));
}`;

// ---- hairs: ribbons that turn towards the lens. uPix: how many metres of the picture's width one dot covers a metre away; uMore: how much wider every hair is because only some of them are drawn; uRings: corners along a hair
export const BUNDLE = 64;
export const HAIR_VERT = PLACE + /* glsl */`
uniform highp sampler2D tHair; uniform float uPix, uMore; uniform int uHairs;
#ifndef SHADOW
out vec3 vCol, vT; out vec4 vHair; out float vAo;
#endif
vec4 H(ivec2 a, int i) { return texelFetch(tHair, a + ivec2(i, 0), 0); }
void main() {
  int k = gl_VertexID / (RINGS * 2), id = gl_InstanceID * ${BUNDLE} + k, c = gl_VertexID - k * RINGS * 2; float t = float(c >> 1) / float(RINGS - 1), side = (c & 1) == 0 ? -1.0 : 1.0; if (id >= uHairs) { gl_Position = vec4(0.0, 0.0, -9.0, 1.0); return; }
  ivec2 at = ivec2((id % ${ROWS}) * ${HAIR}, id / ${ROWS}); vec4 A = H(at, 0), B = H(at, 1), C = H(at, 2), D = H(at, 3), E = H(at, 4), F = H(at, 5), G = H(at, 6);
  float u = t * 3.0, a = u - 1.0, b = u - 2.0, d = u - 3.0; vec3 p = A.xyz * (-a * b * d / 6.0) + B.xyz * (u * b * d / 2.0) + C.xyz * (-u * a * d / 2.0) + D.xyz * (u * a * b / 6.0), g = A.xyz * (-(b * d + a * d + a * b) / 6.0) + B.xyz * ((b * d + u * d + u * b) / 2.0) + C.xyz * (-(a * d + u * d + u * a) / 2.0) + D.xyz * ((a * b + u * b + u * a) / 6.0);
  uint b0 = uint(mod(A.w, 256.0) + 0.5), b1 = uint(A.w / 256.0); vec4 w = vec4(B.w, 1.0 - B.w, 0.0, 0.0); bool tail = G.w > 1.5;
  if (tail) { float s = clamp((1.17 - p.y) / 0.19, 0.0, 2.999), f = fract(s); b0 = TAIL + uint(s); b1 = min(b0 + 1u, TAIL + 2u); w = vec4(1.0 - smoothstep(0.25, 0.75, f), smoothstep(0.25, 0.75, f), 0.0, 0.0); } // the tuft hangs on joints of its own
  mat2x4 m = hold(uvec4(b0, b1, 0u, 0u), w, 0), o = hold(uvec4(b0, b1, 0u, 0u), w, 1); vec3 r = uTurn * carry(m, p) + uFrom, X = normalize(uTurn * rot(m, g)), V = -normalize(r); float taper = (0.8 + 0.4 * t) * (1.0 - 0.85 * smoothstep(0.55, 1.0, t)), full = C.w * taper * uMore * 0.5, one = length(r) * uPix, half_ = max(full, one * 0.40);
#ifdef SHADOW
  half_ = max(full, 0.0006); vec3 S = normalize(cross(X, vec3(viewMatrix[0].z, viewMatrix[1].z, viewMatrix[2].z)) + 1e-6);
#else
  vec3 S = normalize(cross(X, V) + 1e-6); vec3 c0 = E.rgb * E.rgb, c1 = F.rgb * F.rgb; float in_ = min(1.0, t * 1.6 + 0.25); vCol = mix(c0, c1, smoothstep(0.25, 0.9, t)) * mix(0.45 + 0.55 * in_, 1.0, sat(G.w)); vHair = vec4(side, full / half_, D.w, in_); vT = X; vAo = E.w * mix(0.55, 1.0, in_);
#endif
  r += S * (side * half_); vec3 N = normalize(uTurn * rot(m, G.xyz)); N = normalize(mix(N, normalize(V - X * dot(V, X)), 0.45)); send(r, uTurnWas * carry(o, p) + uFromWas + S * (side * half_), N);
}`;
export const HAIR_FRAG = LIE + /* glsl */`
in vec3 vRel, vCol, vT; in vec4 vHair; in float vAo; uniform float uHere;
void main() { float r1 = fract(hash12(gl_FragCoord.xy + vHair.z * 91.0) + 0.618034 * uFrameNo); if (r1 > vHair.y * 1.15 * uHere) discard; vec3 N = normalize(vN), T = normalize(vT); fur(vCol * (1.0 - 0.3 * vHair.x * vHair.x), N, T, 0.42, 0.6, 0.9 * vHair.w, vHair.z, vAo); }`;

// ---- the eye. vE: place on the ball in the frame of the eye: z the way it looks, y up
export const EYE_VERT = PLACE + /* glsl */`
in vec3 position; uniform vec3 uBall, uOut, uUp; uniform float uBig; uniform uint uBone; out vec3 vE, vI; uniform vec4 uLid;
void main() { vec3 Z = uOut, X = normalize(cross(uUp, Z)), Y = cross(Z, X); mat3 A = mat3(X, Y, Z); mat2x4 m = bone(uBone, 0), o = bone(uBone, 1); float bulge = 1.0 + 0.075 * smoothstep(0.72, 0.97, position.z); vec3 p = uBall + A * (position * uBig * bulge); vec3 r = uTurn * carry(m, p) + uFrom; vE = position; mat3 R = mat3(uTurn * rot(m, X), uTurn * rot(m, Y), uTurn * rot(m, Z)); vI = normalize(r) * R; send(r, uTurnWas * carry(o, p) + uFromWas, R * normalize(position)); }`;
export const EYE_FRAG = /* glsl */`
in vec3 vRel, vE, vI; uniform vec3 uIris; uniform vec4 uLid; uniform mat3 uTurn; uniform float uHere;
void main() { if (uHere < 1.0 && fract(hash12(gl_FragCoord.xy) + 0.618034 * uFrameNo) > uHere) discard; float r1 = hash12(gl_FragCoord.xy + 17.0 * uFrameNo), r2 = hash12(gl_FragCoord.yx + 31.0 * uFrameNo + 5.0); vec3 p = normalize(vE), I = normalize(vI), W = normalize(vN); float clear = smoothstep(0.66, 0.78, p.z);
  vec3 R = refract(I, normalize(mix(p, normalize(p - vec3(0.0, 0.0, 0.28)), clear)), 1.0 / 1.336); float d = (0.70 - p.z) / min(R.z, -0.05); vec2 q = p.xy + R.xy * d; float rr = length(q / vec2(0.70, 0.66)), pupil = length(q / vec2(0.40, 0.21)), a = atan(q.y, q.x), rays = vnoise(vec2(a * 15.0, rr * 2.0)) * 0.6 + vnoise(vec2(a * 41.0, rr * 4.0)) * 0.4;
  vec3 col = uIris * (0.55 + 0.9 * rays) * mix(1.5, 0.6, smoothstep(0.45, 1.0, rr)); col = mix(vec3(0.0022, 0.0020, 0.0026), col, smoothstep(0.93, 1.07, pupil)); col = mix(col, vec3(0.010, 0.007, 0.006), smoothstep(0.9, 1.04, rr)); col = mix(vec3(0.045, 0.027, 0.020), col, clear);
  float top = uLid.x - atan(p.y, max(p.z, 0.05)), low = atan(p.y, max(p.z, 0.05)) + uLid.y, shade = mix(0.14, 1.0, smoothstep(-0.05, 0.26, top)) * mix(0.5, 1.0, smoothstep(-0.05, 0.16, low)); vec2 oe = octEnc(W) * 0.5 + 0.5; uvec2 en = uvec2(clamp(oe * 255.0 + vec2(r1, r2), 0.0, 255.0));
  writeX(col * shade, W, 0.055, ${FLAG.EYE}.0, en.x | en.y << 8 | uint(shade * 14.0) << 16 | uint(mix(3.0, 15.0, smoothstep(0.1, 0.6, shade))) << 20, 0.9 * shade); }`;
