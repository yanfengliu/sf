// How a grown cat (grow.js) is drawn near the lens: skin, every hair as a ribbon, whiskers, wet eyes. Shaders only; near.js feeds them. No three.js.
// Places are millimetres in the frame of the cat as it was grown: x to its left, y up, z ahead. uTurn carries them into the city (in metres), uFrom says where the cat lies from the lens: so nothing trembles however near the lens is.
import { COMMON, GAIN } from '../../../engine/common.js';
import { FLAG } from '../../../engine/materials.js';
import { VIEW } from '../../../engine/renderer.js';
import { INDOORS } from '../../interiors/light.js';
import { TABLE } from '../../interiors/cell.js';
import { BONES, EYE_BIG } from './bones.js';
import { SLIT } from './face.js';
import { ACROSS, BUNDLE } from './pack.js';

const T = 4; // rings of a hair; whiskers have more

const PLACE = /* glsl */`
uniform mat4 uNow, uWas; uniform mat3 uTurn, uTurnWas; uniform vec3 uFrom, uFromWas; uniform highp sampler2D tBones;
vec3 rot(vec4 q, vec3 v) { return v + 2.0 * cross(q.xyz, cross(q.xyz, v) + q.w * v); }
// How far a bone has moved a grown place p by now (row 0) or by a moment ago (row 1). n: way out of the skin, along which breath lifts it
vec3 moved(int b, int row, vec3 p, vec3 n) { vec4 q = texelFetch(tBones, ivec2(b * 2, row), 0), t = texelFetch(tBones, ivec2(b * 2 + 1, row), 0); return rot(q, p) + t.xyz + n * t.w - p; }
vec4 turnOf(int b) { return texelFetch(tBones, ivec2(b * 2, 0), 0); }
#ifndef SHADOW
out vec3 vRel;
void send(vec3 r, vec3 was, vec3 n) { vRel = r; vWorld = r + uCam; vN = n; vCur = uNow * vec4(r, 1.0); vPrv = uWas * vec4(was, 1.0); gl_Position = projectionMatrix * vec4(mat3(viewMatrix) * r, 1.0); }
#else
void send(vec3 r, vec3 was, vec3 n) { if (uMacro.w > 0.5) gl_Position = projectionMatrix * vec4(mat3(viewMatrix) * r + uMacro.xyz, 1.0); else gl_Position = projectionMatrix * viewMatrix * vec4(r + uCam, 1.0); }
#endif
`;
// How much of a cat is there: 1 all of it, less: that share of the dots, below 0: the dots that its other version leaves free, so that one goes over into the other
const FADE = /* glsl */`
uniform float uShow;
bool away() { if (uShow >= 1.0) return false; float n = ign(gl_FragCoord.xy, uFrameNo); return uShow >= 0.0 ? n > uShow : n < -uShow; }
`;
// ---- the light where the cat lies, found once for every moment (LIGHT below) for its head (row 0) and its rear (row 1): 0..5 what comes from six sides, 6..12 the way to each window, 13..19 its light; the seventh is one of another room, whose light comes in by open doors (uDay). Arriving light divided by pi, as in the rooms.
export const LIT = /* glsl */`
uniform sampler2D tLight;
vec3 lt(int x, float e) { return mix(texelFetch(tLight, ivec2(x, 0), 0).rgb, texelFetch(tLight, ivec2(x, 1), 0).rgb, e); }
float endOf(float z) { return clamp((200.0 - z) / 350.0, 0.0, 1.0); }
// Light from all round on a side facing n. P, M: how much of it gets through from +x, +y, +z and from -x, -y, -z
vec3 around(vec3 n, vec3 P, vec3 M, float e) { vec3 w = n * n, v = mix(M, P, step(vec3(0.0), n)) * w; return v.x * lt(n.x < 0.0 ? 1 : 0, e) + v.y * lt(n.y < 0.0 ? 3 : 2, e) + v.z * lt(n.z < 0.0 ? 5 : 4, e); }
// What a coat of colour h gives back of the sun: some of it stays in there, and light that goes through many hairs takes more and more of their colour. White fur in the sun is not white paper, and a ginger one is deeper than its single hair
vec3 sunned(vec3 h) { float m = max(h.r, max(h.g, max(h.b, 1e-3))); return h * (0.22 + 0.28 * m) * (vec3(1.0, 0.94, 0.14) + vec3(0.0, 0.06, 0.86) * h / m); }
// The same on a coat of colour h: what the coat's own bulges and folds hide of the light they give back in their colour, white fur nearly all of it and black fur nothing
vec3 given(float v, vec3 h) { return v / (1.0 - 0.92 * h * (1.0 - v)); }
vec3 aroundOf(vec3 n, vec3 P, vec3 M, float e, vec3 h) { vec3 w = n * n, v = mix(M, P, step(vec3(0.0), n)); return w.x * given(v.x, h) * lt(n.x < 0.0 ? 1 : 0, e) + w.y * given(v.y, h) * lt(n.y < 0.0 ? 3 : 2, e) + w.z * given(v.z, h) * lt(n.z < 0.0 ? 5 : 4, e); }
float through(vec3 L, vec3 P, vec3 M) { return dot(mix(M, P, step(vec3(0.0), L)), L * L); }
bool window(int i, float e, out vec3 L, out vec3 c) { c = lt(13 + i, e); L = lt(6 + i, e); if (dot(c, c) < 1e-9) return false; L = normalize(L); return true; }
`;
// Hands on what is given off as it is, like the surfaces of a room (folk/light.js says why the brightness goes into the scale). c: colour, L: what is given off, E: how much light falls there
const ROOMED = /* glsl */`
void hand(vec3 c, vec3 L, vec3 N, float E, float r) { float high = max(max(L.r, max(L.g, L.b)), max(E, 1e-4)), scale = min(1.0, max(1.0, ceil(sqrt(high / 64.0) * 4095.0)) / 4095.0), aux = scale * scale * 64.0; vec3 a = sqrt(clamp(L / aux, 0.0, 1.0)) + (vec3(r, fract(r * 7.31 + 0.31), fract(r * 13.7 + 0.73)) - 0.5) / 255.0; a = max(a, 0.0); writeG(a * a, N, 0.95, 1.0, ${FLAG.ROOM}.0, aux, 0.0); }
// The same for what may also lie in the sun. The light pass lets the sun fall on the colour that is written here: so it has to be as bright as the coat is, however little light the room gives it
void both(vec3 c, vec3 L, vec3 N, float r) { const vec3 W = vec3(0.2126, 0.7152, 0.0722); float high = max(max(L.r, max(L.g, L.b)), max(dot(L, W) / max(dot(c, W), 0.004), 1e-4)), scale = min(1.0, max(1.0, ceil(sqrt(high / 64.0) * 4095.0)) / 4095.0), aux = scale * scale * 64.0; vec3 a = sqrt(clamp(L / aux, 0.0, 1.0)) + (vec3(r, fract(r * 7.31 + 0.31), fract(r * 13.7 + 0.73)) - 0.5) / 255.0; a = max(a, 0.0); writeG(a * a, N, 0.95, 1.0, ${FLAG.ROOM}.0, aux, 0.0); }
`;

// ---- skin: under the hair, and bare on nose, pads, lids and in the ears
export const SKIN_VERT = PLACE + /* glsl */`
in vec3 position; in vec4 aN, aC, aU, aM, aV, aK, aG; in vec2 aW; in uvec4 aB; uniform float uCoat;
#ifndef SHADOW
out vec3 vP, vNc, vUnder, vMid, vLie; out vec4 vV, vK; out vec3 vWf;
#endif
void main() {
  vec3 p = position, n = normalize(aN.xyz), q = vec3(0.0), w = vec3(0.0), m = vec3(0.0); for (int i = 0; i < 4; i++) { if (aG[i] <= 0.0) continue; int b = int(aB[i]); q += aG[i] * moved(b, 0, p, n); w += aG[i] * moved(b, 1, p, n); m += aG[i] * rot(turnOf(b), n); }
  m = normalize(m); float fur = aU.w * 25.5; 
#ifdef SHADOW
  vec3 o = m * fur * 0.14 * uCoat; // the hairs in the sun must not stand in the shade of the skin they grow from
#else
  vec3 o = m * fur * 0.32 * uCoat;
#endif
  q += p + o; w += p + o;
#ifndef SHADOW
  vP = p; vNc = m; vUnder = aU.rgb * aU.rgb; vMid = aM.rgb * aM.rgb; vV = aV; vK = aK; vWf = vec3(aW, fur); vLie = uTurn * rot(turnOf(int(aB.x)), aC.xyz);
#endif
  send(uTurn * (q * 0.001) + uFrom, uTurnWas * (w * 0.001) + uFromWas, uTurn * m);
}`;
const SKIN_HEAD = /* glsl */`
in vec3 vRel, vP, vNc, vUnder, vMid, vWf, vLie; in vec4 vV, vK; uniform mat3 uTurn; uniform float uCoat, uBare; // uBare: how much the skin shows the colour of the coat over it, because few hairs or none are drawn
// Cobbles of bare leather, one every s mm: how far the way out leans in one of them
vec3 cobbles(vec3 p, float s) { p /= s; vec3 i = floor(p), f = p - i, r = vec3(0.0); float a = 9.0, b = 9.0; for (int k = 0; k < 27; k++) { vec3 g = vec3(k % 3, (k / 3) % 3, k / 9) - 1.0, d = g + 0.15 + 0.7 * hash33(i + g) - f; float l = dot(d, d); if (l < a) { b = a; a = l; r = d; } else if (l < b) b = l; } return -r * smoothstep(0.0, 0.35, sqrt(b) - sqrt(a) + 0.12); }
`;
export const SKIN_FRAG = FADE + ROOMED + LIT + INDOORS + SKIN_HEAD + /* glsl */`
uniform int uSlot; uniform vec3 uAt;
vec3 planOf(vec3 v) { vec4 a = rT(uSlot, 1); v = uTurn * v; return vec3(dot(v.xz, a.xy), v.y, dot(v.xz, a.zw)); }
vec3 roomAt(vec3 r) { vec4 a = rT(uSlot, 1); vec3 w = r + (uCam - rT(uSlot, 0).xyz); return vec3(dot(w.xz, a.xy), w.y, dot(w.xz, a.zw)); }
void main() { if (away()) discard;
  float r1 = hash12(gl_FragCoord.xy + 17.0 * uFrameNo), e = endOf(vP.z); vec3 N = normalize(vNc), V = normalize(-vRel * uTurn), P = vec3(vV.x, vV.z, vWf.x), M = vec3(vV.y, vV.w, vWf.y), L, c; float bare = max(vK.x, vK.y), wet = max(vK.x, vK.z), inner = vK.w;
  vec3 col = mix(vUnder, vMid, max(max(bare, uBare), max(vK.z, inner))), n = N; if (bare > 0.4) n = normalize(N + cobbles(vP, vK.x > vK.y ? 0.55 : 0.8) * (vK.x > vK.y ? 0.34 : 0.42) * smoothstep(0.4, 0.8, bare)); if (vK.z > 0.3) n = normalize(N + (vnoise3(vP * 2.7) - 0.5) * 0.3);
  vec3 E = aroundOf(n, P, M, e, bare > 0.4 ? vec3(0.3) : col), G = vec3(0.0); float soft = max(bare, max(vK.z, inner)) * 0.35;
  for (int i = 0; i < 7; i++) { if (!window(i, e, L, c)) continue; float nl = dot(n, L), v = through(L, P, M); E += c * v * sat((nl + soft) / (1.0 + soft)) * mix(vec3(1.0), vec3(1.0, 0.86, 0.82), soft * 2.0 * (1.0 - sat(nl)));
    // An ear is a leaf: light from behind comes through it, red, less where veins and the gristle of its foot are
    if (inner > 0.5) { float back = sat(-nl * 1.15 + 0.12), q = abs(vnoise3(vP * vec3(0.21, 0.09, 0.21)) - 0.5) * 2.0, vein = 1.0 - 0.5 * (1.0 - smoothstep(0.02, 0.2, q)), thick_ = 0.45 + 0.55 * vnoise3(vP * 0.13 + 4.0); G += c * v * back * vein * thick_ * vec3(0.4, 0.14, 0.088) * mix(0.3, 1.0, sat(vV.z * 1.4)); } }
  float fur = vWf.z, down = smoothstep(0.1, 0.6, fur) * (1.0 - 0.8 * uBare); if (down > 0.01) { vec3 l = normalize(vLie * uTurn), s = l * l; s *= s; s /= s.x + s.y + s.z; /* between two locks one looks down into the coat: it is dark there, and streaked like the hairs that stand in it */ float streak = s.x * vnoise3(vP * vec3(0.6, 4.5, 4.5)) + s.y * vnoise3(vP * vec3(4.5, 0.6, 4.5)) + s.z * vnoise3(vP * vec3(4.5, 4.5, 0.6)); col *= mix(vec3(1.0), pow(vec3(0.24 + 0.5 * streak * streak), 1.0 - 0.9 * col), down); } G += col * E;
  if (wet > 0.4) { float nv = sat(dot(n, V)), F = 0.03 + 0.97 * pow(1.0 - nv, 5.0); vec3 R = reflect(-V, n); float g = through(R, P, M) * smoothstep(-0.15, 0.25, dot(R, N)); G = G * (1.0 - F) + seen1(uSlot, roomAt(vRel), planOf(R), vK.x > vK.z ? 0.16 : 0.07, 1.0, vec4(1.0)) * F * g * smoothstep(0.4, 0.8, wet); }
  both(sunned(col) * mix(vec3(1.0), vec3(1.0, 0.86, 0.82), inner), G, normalize(uTurn * n), r1);
}`;
export const SKIN_OUT = FADE + SKIN_HEAD + /* glsl */`
void main() { if (away()) discard; vec3 N = normalize(vNc), n = N; float bare = max(vK.x, vK.y), wet = max(vK.x, vK.z), inner = vK.w, fur = vWf.z, r1 = hash12(gl_FragCoord.xy + 17.0 * uFrameNo), r2 = hash12(gl_FragCoord.yx + 31.0 * uFrameNo + 5.0); vec3 col = mix(vUnder, vMid, max(max(bare, uBare), max(vK.z, inner))); float ao = clamp((vV.x + vV.y + vV.z + vV.w + vWf.x + vWf.y) / 4.2, 0.0, 1.0);
  if (bare > 0.4) n = normalize(N + cobbles(vP, vK.x > vK.y ? 0.55 : 0.8) * 0.36 * smoothstep(0.4, 0.8, bare)); vec3 W = normalize(uTurn * n);
  if (inner > 0.5) { writeG(col * vec3(1.0, 0.86, 0.80), W, 0.6, 0.0, ${FLAG.FOLIAGE}.0, mix(0.05, 0.36, smoothstep(0.01, 0.25, dot(vUnder, vec3(0.21, 0.72, 0.07)))), ao); return; } // a thin ear against the sun, unless dark fur stands behind it
  if (max(bare, vK.z) > 0.4) { writeX(col, W, wet > 0.4 ? 0.3 : 0.55, ${FLAG.SKIN}.0, pack8(normalize(uTurn * N), vec2(r1, r2)) | 9u << 16 | 13u << 20, ao); return; }
  if (fur < 0.3 || uBare < 0.3) { writeG(col * mix(1.0, mix(0.42, 0.8, uBare), smoothstep(0.1, 0.6, fur)), W, 0.95, 0.0, 0.0, 0.0, ao); return; }
  // where the hairs are not drawn one by one the coat still shines like hair: along the way it lies, a little rough
  vec3 T = vLie + (vnoise3(vP * vec3(0.5, 0.5, 0.16)) - 0.5) * 0.5, X = normalize(abs(W.y) < 0.9 ? vec3(W.z, 0.0, -W.x) : vec3(0.0, -W.z, W.y)), Y = cross(W, X); T -= W * dot(W, T); float an = atan(dot(T, Y), dot(T, X)) / (2.0 * PI), up = 0.72 + 0.28 * vnoise(vP.xz * 0.9 + vP.y * 0.7);
  writeX(col * (0.42 + 0.5 * up * up), W, 0.5, ${FLAG.HAIR}.0, uint(floor(fract(an + 1.0) * 255.0 + r1)) & 255u | uint(clamp(up * up, 0.0, 1.0) * 15.0 + 0.5) << 8 | uint(clamp(up * 7.0 + r2, 0.0, 15.0)) << 12 | uint(clamp(exp(-(1.0 - up) * fur * 0.4), 0.0, 1.0) * 255.0) << 16, clamp(ao * (0.35 + 0.65 * up), 0.0, 1.0)); }`;

// ---- hair. uPix: how many metres of the picture's width one dot covers a metre away; uMore: how much wider every hair is because only some of them are drawn
export const HAIR_VERT = PLACE + `
#ifndef RINGS
#define RINGS ${T}
#endif
` + /* glsl */`
uniform highp usampler2D tHair; uniform float uPix, uMore; uniform int uHairs; uniform vec3 uLightDir;
#ifdef SOFT
uniform vec3 uSunOn; // what a whisker gives back of the sun that falls on the cat
#endif
#ifndef SHADOW
${LIT}
out vec3 vCol, vLit; out vec4 vHair; out vec3 vT;
#endif
int lo(uint v) { return int(v << 16) >> 16; } int hi(uint v) { return int(v) >> 16; } float b8(uint v, int s) { return float(v >> s & 255u) / 255.0; } vec3 rgb8(uint v) { vec3 c = vec3(b8(v, 0), b8(v, 8), b8(v, 16)); return c * c; }
void main() {
  int k = gl_VertexID / (RINGS * 2), id = gl_InstanceID * ${BUNDLE} + k, c = gl_VertexID - k * RINGS * 2; float t = float(c >> 1) / float(RINGS - 1), side = (c & 1) == 0 ? -1.0 : 1.0; if (id >= uHairs) { gl_Position = vec4(0.0, 0.0, -9.0, 1.0); return; }
  ivec2 at = ivec2((id % ${ACROSS}) * 3, id / ${ACROSS}); uvec4 A = texelFetch(tHair, at, 0), B = texelFetch(tHair, at + ivec2(1, 0), 0), C = texelFetch(tHair, at + ivec2(2, 0), 0);
  vec3 p0 = vec3(lo(A.x), hi(A.x), lo(A.y)) / 64.0, p1 = vec3(hi(A.y), lo(A.z), hi(A.z)) / 64.0, p2 = vec3(lo(A.w), hi(A.w), lo(B.x)) / 64.0, p3 = vec3(hi(B.x), lo(B.y), hi(B.y)) / 64.0;
  float u = t * 3.0, a = u - 1.0, b = u - 2.0, d = u - 3.0; vec3 p = p0 * (-a * b * d / 6.0) + p1 * (u * b * d / 2.0) + p2 * (-u * a * d / 2.0) + p3 * (u * a * b / 6.0), g = p0 * (-(b * d + a * d + a * b) / 6.0) + p1 * ((b * d + u * d + u * b) / 2.0) + p2 * (-(a * d + u * d + u * a) / 2.0) + p3 * ((a * b + u * b + u * a) / 6.0);
  vec3 n = octDec(vec2(b8(B.z, 0), b8(B.z, 8)) * 2.0 - 1.0); int b0 = int(B.z >> 16 & 63u), b1 = int(B.z >> 22 & 63u), kind = int(B.w >> 24); float w = float(B.z >> 28) / 15.0, wide = float(B.w & 255u) / 200.0, rnd = b8(B.w, 8), lay = b8(B.w, 16), th = float(C.w >> 24) / 10.0;
  vec3 q = p + w * moved(b0, 0, p, n) + (1.0 - w) * moved(b1, 0, p, n), o = p + w * moved(b0, 1, p, n) + (1.0 - w) * moved(b1, 1, p, n); vec4 Q = turnOf(w > 0.5 ? b0 : b1); vec3 Tc = normalize(rot(Q, g)), Nc = rot(Q, n);
  vec3 r = uTurn * (q * 0.001) + uFrom, X = uTurn * Tc, E = -normalize(r); float taper = kind == 2 ? (1.0 - 0.8 * t) * smoothstep(-0.02, 0.05, t) : kind >= 3 ? smoothstep(-0.1, 0.35, t) * (1.0 - 0.8 * smoothstep(0.5, 1.0, t)) : (0.75 + 0.5 * t) * (1.0 - 0.85 * smoothstep(0.55, 1.0, t)), full = wide * taper * (kind == 2 ? 1.0 : kind == 1 ? 0.65 + 0.35 * uMore /* the pink of an ear shows between its hairs */ : kind == 4 ? min(uMore, 2.0) * (1.0 + 4.4 * clamp(1.5 * uMore - 1.5, 0.0, 1.0)) : uMore) * 0.0005, one = length(r) * uPix /* a dot of the picture there */, half_ = max(full, one * 0.36);
#ifdef SOFT
  half_ = full + one; // room for its soft edge
#endif
#ifdef SHADOW
  half_ = max(full, 0.00012); vec3 S = normalize(cross(X, vec3(viewMatrix[0].z, viewMatrix[1].z, viewMatrix[2].z)) + 1e-6);
#else
  vec3 S = normalize(cross(X, E) + 1e-6);
#endif
  if (kind == 4) r -= normalize(r) * 0.0022 * clamp(uMore - 1.0, 0.0, 1.0); // from there nothing thinner than itself may cover it
  r += S * (side * half_); vec3 was = uTurnWas * (o * 0.001) + uFromWas + S * (side * half_);
#ifndef SHADOW
  vec3 P = vec3(b8(C.x, 24), b8(C.z, 24), b8(C.w, 8)), M = vec3(b8(C.y, 24), b8(C.w, 0), b8(C.w, 16)), h = mix(mix(rgb8(C.x), rgb8(C.y), smoothstep(0.05, 0.4, t)), rgb8(C.z), smoothstep(0.7, 1.0, t)), V = E * uTurn; float e = endOf(p.z); if (kind == 1) h *= mix(vec3(1.0), vec3(1.0, 0.82, 0.76), 0.5 * clamp(uMore - 1.0, 0.0, 1.0)); // from afar the pink of an ear comes through its hairs
  float far_ = smoothstep(1.0, 4.0, uMore); // from farther away every hair that is drawn stands for many, which are not all as dark as the deepest
  float up = kind == 2 ? 1.0 : (0.34 + 0.66 * lay) * min(1.0, t * 1.4 + 0.1), dp = kind == 1 || kind == 2 ? 1.0 : mix(0.3 + 0.7 * up * up, 0.66 + 0.34 * up, far_); vec3 deep = pow(vec3(dp), 1.0 - 0.9 * h); // light goes about in white fur and hardly in black
  vCol = h * deep; vHair = vec4(side, full / half_, lay, rnd); vT = X;
#ifdef SOFT
  vHair.xy = vec2(side * half_, full) / one;
#endif
#ifdef INSIDE
  vec3 Am = aroundOf(Nc, P, M, e, h), l = h * Am * deep, L, c1; float most = max(Am.r, max(Am.g, Am.b));
  for (int i = 0; i < 7; i++) { if (!window(i, e, L, c1)) continue; float tl = dot(Tc, L), sn = sqrt(max(0.0, 1.0 - tl * tl)), nl = dot(Nc, L), see = through(L, P, M), te = dot(Tc, V), sp = max(0.0, sn * sqrt(max(0.0, 1.0 - te * te)) - tl * te), wrap = sat(nl * 0.75 + 0.25), back = kind == 2 ? 0.8 * pow(max(0.0, -dot(V, L)), 5.0) : 3.0 * pow(max(0.0, -dot(V, L)), 3.0) * exp(-(1.0 - up) * 2.2) * smoothstep(0.7, 0.1, abs(dot(Nc, V))); /* light that comes through the hairs along the edge of the cat */ vec3 sh = pow(vec3(exp(-(1.0 - up) * mix(0.85, 0.45, far_) * sqrt(th) / max(0.12, nl + 0.2))), 1.0 - 0.75 * h); /* the light goes by the number of hairs in its way, and a long coat has hardly more of them than a short one */ if (kind == 1) l += h * c1 * see * sat(-nl * 1.15 + 0.12) * vec3(0.55, 0.38, 0.29); /* the hairs in an ear stand before its skin through which the light comes */
    l += c1 * see * (sh * (h * mix(sn, 0.9, 0.55 * far_) * wrap + pow(sp, 60.0) * 0.12 * (0.08 + 0.92 * h) * sat(nl + 0.4)) + back * sqrt(h)); most += max(c1.r, max(c1.g, c1.b)) * see * wrap; }
  vLit = l; vHair.z = most;
#ifdef SOFT
  { float tl = dot(Tc, normalize(uLightDir * uTurn)); vLit += h * uSunOn * sqrt(max(0.0, 1.0 - tl * tl)); }
#endif
  // The sun comes in the light pass, by the angle between it and the way out of the surface. A hair has no such way: it gives back light from its whole length, less the deeper it lies, and lets some through. So it is told a way out at which the pass comes to just that
  { vec3 s = normalize(uLightDir * uTurn); float tl = dot(Tc, s), nl = dot(Nc, s), sn = mix(sqrt(max(0.0, 1.0 - tl * tl)), 0.92, 0.4 + 0.45 * far_) /* light that other hairs hand on comes from all sides: a hair that points at the sun is not black */, hide = exp(-(1.0 - up) * mix(0.85, 0.4, far_) * sqrt(th) / max(0.2, nl + 0.3)), thru = kind == 2 ? 0.8 * pow(max(0.0, -dot(V, s)), 5.0) : 1.6 * pow(max(0.0, -dot(V, s)), 3.0) * exp(-(1.0 - up) * 2.2) * smoothstep(0.7, 0.1, abs(dot(Nc, V))), tip = kind == 0 ? smoothstep(0.82, 1.0, up) : 0.0, want = clamp(sn * mix(sat(nl * 0.8 + 0.2) * pow(hide, 1.0 - 0.75 * max(h.r, h.g)), 0.5 * smoothstep(-0.35, 0.3, nl), 0.7 * tip) + thru, 0.0, 0.98); /* a tip that stands over the coat has the sun on it from all round, also at the outline of the cat */ vCol = sunned(h) * mix(0.8, 1.0, up); { float m = max(vCol.r, max(vCol.g, vCol.b)); want *= kind == 4 ? 0.0 : m / (m + 0.01); } /* the light pass gives every matt thing a sheen: on dark hairs it would be several times what they give back themselves, and black fur would look like stone. And no sun gets into the fold of a closed eye */ vec3 a = Nc - s * nl; a = dot(a, a) > 1e-6 ? normalize(a) : normalize(cross(s, vec3(0.3, 0.9, 0.2))); Nc = s * want + a * sqrt(1.0 - want * want); }
#else
  vLit = vec3((P.x + P.y + P.z + M.x + M.y + M.z) / 4.2, th, up);
#endif
#endif
  send(r, was, uTurn * Nc);
}`;
const HAIR_IN = /* glsl */`in vec3 vRel, vCol, vLit, vT; in vec4 vHair;`;
export const HAIR_FRAG = FADE + HAIR_IN + ROOMED + /* glsl */`
void main() { if (away()) discard; float r1 = fract(hash12(gl_FragCoord.xy + vHair.w * 91.0) + 0.618034 * uFrameNo); /* the share of moments it is there comes out even, so that few of them make no dots */ if (r1 > vHair.y) discard; vec3 round_ = 1.0 - vHair.x * vHair.x * (0.35 - 0.25 * vCol); both(vCol * round_, vLit * round_, normalize(vN), fract(r1 * 57.3)); }`;
// Whiskers and single loose hairs in a room are laid over the lit picture, as thin as they are and as much there as that is of a dot: whole lines, also where a dot is wider than they are. vHair.x: how many dots from the middle of the hair, vHair.y: half its width in dots
export const SOFT_FRAG = COMMON + VIEW + GAIN + HAIR_IN + /* glsl */`
uniform float uShow; out vec4 o;
void main() { float w = vHair.y, a = clamp(min(w + 0.5 - abs(vHair.x), 2.0 * w), 0.0, 1.0) * sat(abs(uShow)), z = texelFetch(tDepth, ivec2(gl_FragCoord.xy), 0).r; if (z > 0.0) a *= smoothstep(-0.0008, 0.0008, linZ(z) - 1.0 / gl_FragCoord.w); /* hidden behind what stands nearer */ if (a < 0.003) discard; o = vec4(vLit * uGain * a, a); }`;
export const HAIR_OUT = FADE + HAIR_IN + /* glsl */`
void main() { if (away()) discard; float r1 = fract(hash12(gl_FragCoord.xy + vHair.w * 91.0) + 0.618034 * uFrameNo), r2 = hash12(gl_FragCoord.yx + 31.0 * uFrameNo + 5.0); if (r1 > vHair.y) discard; vec3 N = normalize(vN), T = normalize(vT), X = normalize(abs(N.y) < 0.9 ? vec3(N.z, 0.0, -N.x) : vec3(0.0, -N.z, N.y)), Y = cross(N, X); T -= N * dot(N, T); float an = atan(dot(T, Y), dot(T, X)) / (2.0 * PI), up = vLit.z;
  writeX(vCol * (1.0 - 0.35 * vHair.x * vHair.x), N, 0.5, ${FLAG.HAIR}.0, uint(floor(fract(an + 1.0) * 255.0 + r1)) & 255u | uint(clamp(up * up, 0.0, 1.0) * 15.0 + 0.5) << 8 | uint(clamp(up * 7.0 + r2, 0.0, 15.0)) << 12 | uint(clamp(exp(-(1.0 - up) * vLit.y * 0.4), 0.0, 1.0) * 255.0) << 16, clamp(vLit.x * (0.35 + 0.65 * up), 0.0, 1.0)); }`;

// ---- the eye, in its own frame: z the way it looks, y up, x away from the nose; millimetres from the middle of the ball
export const EYE_VERT = PLACE + /* glsl */`
in vec3 position; uniform mat3 uEye, uEyeWas; uniform vec3 uEyeAt, uEyeAtWas; out vec3 vE, vI;
void main() { vec3 r = uTurn * ((uEye * position + uEyeAt) * 0.001) + uFrom, w = uTurnWas * ((uEyeWas * position + uEyeAtWas) * 0.001) + uFromWas; vE = position / ${EYE_BIG}; vI = (r * uTurn) * uEye; send(r, w, uTurn * (uEye * normalize(position))); }`;
// uLids: how far the upper and the lower lid have gone up and down (angle in rad), how wide the pupil is (half, mm), how far the third lid has come over the eye (0 .. 1). uIris: its colours from the edge to the pupil.
const EYEBALL = (inside) => /* glsl */`
in vec3 vRel, vE, vI; uniform mat3 uTurn, uEye, uHome; uniform vec4 uLids; uniform vec3 uIris[3], uSkin, uP, uM; uniform float uSide;
const float DEG = PI / 180.0;
// From the frame of the ball, which turns with the look, to that of the lids, which stay with the head, and back
vec3 toLids(vec3 v) { return (uEye * v) * uHome; } vec3 toBall(vec3 v) { return (uHome * v) * uEye; }
// The line where the closed lids meet, over the angle across the eye
float slitAt(float a) { float u = clamp((a / DEG - ${SLIT[0].toFixed(1)}) / ${(SLIT[1] - SLIT[0]).toFixed(1)}, 0.0, 1.0); return (mix(-15.0, 12.0, u) - 9.0 * sin(PI * u)) * DEG; } float liftAt(float a) { float u = clamp((a / DEG - ${SLIT[0].toFixed(1)}) / ${(SLIT[1] - SLIT[0]).toFixed(1)}, 0.0, 1.0); return pow(max(sin(PI * u), 0.0), 0.62); }
vec3 iris(vec2 q, float pupil, float px, out float in_, out float edge_) {
  const float R = 7.3, H = 6.1; float ay = abs(q.y), g = ay < H ? (abs(q.x) - pupil * (1.0 - (ay * ay) / (H * H))) * mix(1.0, 0.82, sat(pupil / 4.0)) : length(vec2(q.x, ay - H)), r = length(q), o = max(R - r, 0.0), v = clamp(g / max(g + o, 0.05), 0.0, 1.0); in_ = smoothstep(-0.05 - px, 0.05 + px, g); edge_ = smoothstep(R + 0.1, R - 1.25, r);
  float y0 = clamp(q.y, -H, H) * 0.62, a = atan(q.y - y0, q.x), n1 = vnoise(vec2(a * 17.0 + 40.0, v * 2.4 + uSide * 7.0)), n2 = vnoise(vec2(a * 46.0 + 90.0, v * 4.2)), n3 = vnoise(vec2(a * 9.0 + 13.0, r * 1.3)), fine = 1.0 - smoothstep(0.25, 0.7, px * 4.0);
  vec3 c = mix(uIris[2], uIris[1], smoothstep(0.02, 0.38 + 0.2 * (n3 - 0.5), v)); c = mix(c, uIris[0], smoothstep(0.62, 1.0, v) * 0.75); c *= mix(1.0, 0.62 + 0.55 * n1 + 0.35 * (n2 - 0.5), 0.35 + 0.65 * fine); c = mix(c, c * vec3(0.55, 0.42, 0.35), smoothstep(0.62, 0.86, n3 * 0.6 + n1 * 0.4) * 0.6); c *= 1.0 - 0.5 * exp(-g * g * 14.0); /* the dark ruff round the pupil */ return c * mix(0.07, 1.0, edge_ * edge_ * (3.0 - 2.0 * edge_)); /* and the dark ring at its rim */ }
`;
export const EYE_FRAG = FADE + ROOMED + LIT + INDOORS + EYEBALL() + /* glsl */`
uniform int uSlot; uniform vec4 uPane[2]; // a window far behind the lens, seen through open doors: its middle (city, m) and half its width; the way it runs (x, z), half its height, how bright it stands in the eye (0: none)
vec3 planOf(vec3 v) { vec4 a = rT(uSlot, 1); v = uTurn * v; return vec3(dot(v.xz, a.xy), v.y, dot(v.xz, a.zw)); }
vec3 roomAt(vec3 r) { vec4 a = rT(uSlot, 1); vec3 w = r + (uCam - rT(uSlot, 0).xyz); return vec3(dot(w.xz, a.xy), w.y, dot(w.xz, a.zw)); }
void main() { if (away()) discard;
  float r1 = hash12(gl_FragCoord.xy + 17.0 * uFrameNo), px = 0.5 * (length(dFdx(vE)) + length(dFdy(vE))); vec3 p = vE, I = normalize(vI); float t = atan(length(p.xy), p.z), c = cos(t), z = 1.8, k = z * c + sqrt(max(0.0, z * z * c * c - z * z + 9.6 * 9.6)), clear = smoothstep(-0.35, 0.35, k - 10.8); vec3 N = normalize(mix(normalize(p), normalize(p - vec3(0.0, 0.0, z)), clear));
  vec3 h = toLids(p); float az = atan(h.x, h.z), el = asin(clamp(h.y / length(h), -1.0, 1.0)), s = slitAt(az), lift = liftAt(az), top = s + uLids.x * lift - el, low = el - s + uLids.y * lift; // angles to the two lids
  float tear = smoothstep(2.8 * DEG, 0.9 * DEG, low); N = normalize(N + toBall(vec3(0.0, 1.0, 0.35)) * tear * 0.9); // the tear along the lower lid
  float shade = mix(0.3, 1.0, smoothstep(-1.0 * DEG, 13.0 * DEG, top)) * mix(0.6, 1.0, smoothstep(-1.0 * DEG, 5.0 * DEG, low));
  vec3 R = refract(I, N, 1.0 / 1.336); float d = (7.0 - p.z) / min(R.z, -0.05); vec2 q = p.xy + R.xy * d; float zi = 7.55 - 0.013 * dot(q, q); d = (zi - p.z) / min(R.z, -0.05); q = p.xy + R.xy * d; float in_, edge_; vec3 col = iris(q, uLids.z, px, in_, edge_);
  vec3 F3 = uEye * vec3(0.0, 0.0, 1.0), A = around(normalize(F3 + uEye * vec3(0.0, 0.35, 0.0)), uP, uM, 0.0), E = A, L, w; for (int i = 0; i < 7; i++) { if (!window(i, 0.0, L, w)) continue; vec3 l = L * uEye; float on = sat(l.z * 0.9 + 0.12) * through(L, uP, uM); vec2 far = q + l.xy * 4.6; E += w * on * (mix(0.45, 1.7, smoothstep(-1.0, 1.0, -dot(q / 7.3, l.xy))) + 1.5 * in_ * exp(-dot(far, far) / 13.0)); /* the cornea is a lens: it gathers the light on the side of the iris that is away from the window */ }
  vec3 G = mix(vec3(0.0035), col * 1.1 /* the cornea gathers light on the iris */, in_) * E * shade * clear; G = mix(G, uSkin * vec3(0.34, 0.24, 0.22) * E * shade, 1.0 - clear);
  // the third lid, a pale skin that slides out of the inner corner of a sleepy eye
  if (uLids.w > 0.0) { float m = h.x * 0.94 + h.y * 0.34 - mix(-10.6, 1.0, uLids.w) - 0.35 * sin(h.y * 0.5), a = smoothstep(0.12, -0.12, m); vec3 fold = mix(vec3(0.56, 0.42, 0.38), vec3(0.20, 0.12, 0.10), smoothstep(-0.9, -0.15, m) * 0.7) * (0.9 + 0.2 * vnoise(p.xy * 1.7)); G = mix(G, fold * E * shade * sat(dot(N, vec3(0.2, 0.3, 0.9)) + 0.2), a); }
  float nv = sat(-dot(I, N)), F = 0.021 + 0.979 * pow(1.0 - nv, 5.0); vec3 M = reflect(I, N), Ml = toLids(M); float up = asin(clamp(Ml.y, -1.0, 1.0)), open = smoothstep(uLids.x + 58.0 * DEG, uLids.x + 26.0 * DEG, up) * smoothstep(-52.0 * DEG, -24.0 * DEG, up) * smoothstep(-0.05, 0.3, Ml.z + 0.25 * Ml.x); // what the lids, the cheek and the nose leave of the room in the mirror
  vec3 mir = mix(uSkin * E * 0.5, seen1(uSlot, roomAt(vRel), planOf(uEye * M), 0.05 + 0.2 * tear, 1.0, vec4(1.0)), open); F *= 1.0 - 3.4 * clear * (1.0 - clear); /* where the cornea goes over into the white of the eye the mirror would shrink a whole window to a thread */ G = G * (1.0 - F) + mir * F * mix(0.4, 1.0, shade); if (uPane[1].w > 0.0) { vec3 C = uPane[0].xyz - uCam - vRel, W = uTurn * (uEye * M), n = vec3(-uPane[1].y, 0.0, uPane[1].x), S = vec3(0.0); float k = dot(C, n) / dot(W, n); vec2 h = vec2(dot((W * k - C).xz, uPane[1].xy) / uPane[0].w, (W.y * k - C.y) / uPane[1].z), a = abs(h), f = max(fwidth(h), vec2(0.34)), v = clamp((1.0 - a) / f + 0.5, 0.0, 1.0); v *= v * (3.0 - 2.0 * v) * mix(vec2(0.55), vec2(1.0), smoothstep(vec2(0.0), vec2(0.22), a)); /* a moist eye has no sharp edges in its mirror */ float spark = exp(-dot(h - vec2(-0.3, 0.34), h - vec2(-0.3, 0.34)) * 11.0); /* and one round point of light */ for (int i = 0; i < ${TABLE.LIGHTS}; i++) if (rT(uSlot, ${TABLE.LIGHT} + i * 5).w < 0.5) S = max(S, wT(uSlot, i, 0).rgb); G += S * (uPane[1].w * step(0.0, k) * open * (0.13 * v.x * v.y * mix(0.5, 1.0, smoothstep(-0.9, 0.5, h.y)) + 0.4 * spark)); }
  hand(vec3(0.03), G, normalize(uTurn * (uEye * N)), max(E.r, max(E.g, E.b)) * 0.2, r1);
}`;
export const EYE_OUT = FADE + EYEBALL() + /* glsl */`
void main() { if (away()) discard; float r1 = hash12(gl_FragCoord.xy + 17.0 * uFrameNo), r2 = hash12(gl_FragCoord.yx + 31.0 * uFrameNo + 5.0), px = 0.5 * (length(dFdx(vE)) + length(dFdy(vE))); vec3 p = vE, I = normalize(vI); float t = atan(length(p.xy), p.z), c = cos(t), z = 1.8, k = z * c + sqrt(max(0.0, z * z * c * c - z * z + 9.6 * 9.6)), clear = smoothstep(-0.35, 0.35, k - 10.8); vec3 N = normalize(mix(normalize(p), normalize(p - vec3(0.0, 0.0, z)), clear));
  vec3 h = toLids(p); float az = atan(h.x, h.z), el = asin(clamp(h.y / length(h), -1.0, 1.0)), s = slitAt(az), lift = liftAt(az), top = s + uLids.x * lift - el, low = el - s + uLids.y * lift, shade = mix(0.2, 1.0, smoothstep(-1.0 * DEG, 15.0 * DEG, top)) * mix(0.45, 1.0, smoothstep(-1.0 * DEG, 6.0 * DEG, low));
  vec3 R = refract(I, N, 1.0 / 1.336); float d = (7.0 - p.z) / min(R.z, -0.05); vec2 q = p.xy + R.xy * d; float in_, edge_; vec3 col = mix(vec3(0.004), iris(q, uLids.z, px, in_, edge_), 1.0); col = mix(vec3(0.004), col, in_); col = mix(uSkin * vec3(0.2, 0.13, 0.12), col, clear); vec2 oe = octEnc(normalize(uTurn * (uEye * vec3(0.0, 0.0, 1.0)))) * 0.5 + 0.5; uvec2 en = uvec2(clamp(oe * 255.0 + vec2(r1, r2), 0.0, 255.0));
  writeX(col * shade, normalize(uTurn * (uEye * N)), 0.07, ${FLAG.EYE}.0, en.x | en.y << 8 | 13u << 16 | 11u << 20, 0.85 * shade); }`;

// ---- the light where the cat lies
export const LIGHT = INDOORS + /* glsl */`
uniform int uSlot; uniform mat3 uTurn; uniform vec3 uEnd[2]; uniform vec4 uDay; out vec4 o; // uDay: where a window of another room is (city, m) and how much of its light arrives a metre away
vec3 planOf(vec3 v) { vec4 a = rT(uSlot, 1); v = uTurn * v; return vec3(dot(v.xz, a.xy), v.y, dot(v.xz, a.zw)); }
vec3 sideOf(int i) { float s = (i & 1) == 0 ? 1.0 : -1.0; return i < 2 ? vec3(s, 0.0, 0.0) : i < 4 ? vec3(0.0, s, 0.0) : vec3(0.0, 0.0, s); }
void main() { int x = int(gl_FragCoord.x); vec4 a = rT(uSlot, 1); vec3 w = (gl_FragCoord.y < 1.0 ? uEnd[0] : uEnd[1]) - rT(uSlot, 0).xyz, P = vec3(dot(w.xz, a.xy), w.y, dot(w.xz, a.zw)); o = vec4(0.0);
  if (x < 6) { vec3 m = planOf(sideOf(x)); o.rgb = air(uSlot, P, m, rT(uSlot, 2), rT(uSlot, 0).w) + lamps(uSlot, int(rT(uSlot, 4).a + 0.5), P, m, vec2(1.0)); return; }
  int i = (x - 6) % 7, n = int(rT(uSlot, 3).a + 0.5); if (i == 6) { if (uDay.w <= 0.0) return; vec3 D = uDay.xyz - (gl_FragCoord.y < 1.0 ? uEnd[0] : uEnd[1]), S = vec3(0.0); if (x < 13) { o = vec4(normalize(D * uTurn), 1.0); return; } for (int k = 0; k < ${TABLE.LIGHTS}; k++) if (rT(uSlot, ${TABLE.LIGHT} + k * 5).w < 0.5) S = max(S, wT(uSlot, k, 0).rgb); o = vec4(S * uDay.w / dot(D, D), 1.0); return; } if (i >= n) return; vec3 V = vec3(0.0); const vec3 Y = vec3(0.2126, 0.7152, 0.0722);
  for (int k = 0; k < 6; k++) { vec3 m = planOf(sideOf(k)), e = windows(uSlot, i + 1, P, m, vec4(1.0)); if (i > 0) e -= windows(uSlot, i, P, m, vec4(1.0)); V += sideOf(k) * dot(e, Y); }
  if (dot(V, V) < 1e-10) return; V = normalize(V); if (x < 13) { o = vec4(V, 1.0); return; } vec3 m = planOf(V); o.rgb = windows(uSlot, i + 1, P, m, vec4(1.0)); if (i > 0) o.rgb -= windows(uSlot, i, P, m, vec4(1.0)); o.rgb = max(o.rgb, 0.0); }`;
export const WIDTH = BONES * 2;
