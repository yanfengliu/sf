// How birds look: the shaders. Two materials, each with a twin for shadows: feathers (VANE_VERT, VANE_FRAG) and what is bare (SOLID_VERT, SOLID_FRAG: eyes, beak, feet, the core under the plumage, whole birds in the distance).
// A bird is one row of tBird: HEAD texels about it, then its joints now, then its joints in the picture before (rig.js, TEXELS). A feather is ROW texels of tPlume (shape.js). tKind: measurements of each kind (draw.js, `kindRow`).
// Everything is worked out as seen from the camera (small numbers), because 32 bits hold a place 1200 m from the origin only to a tenth of a millimetre, and a barb is a third of one.
import { DRAW_ID } from '../../engine/batch.js';
import { FINE } from '../../engine/macro.js';
import { COMMON, SHLIGHT, GAIN } from '../../engine/common.js';
import { BODY, EYES, FLEX, LEGS, REST, TEXELS, TOES, WING, WINGS } from './rig.js';
import { ROW } from './shape.js';
import { ARM, EYE, PART } from './bare.js';
import { EYE_GLSL, LIDS } from './eye.js';
import { BEAKS, HORN_GLSL } from './horn.js';
import { BARB_GLSL, VANE_GLSL } from './vane.js';

export const HEAD = 4, WIDTH = HEAD + TEXELS * 2, PER = 340 /* feathers in one row of their table */, KIND = 30;
const f = v => { const s = String(+v); return /[.e]/.test(s) ? s : s + '.0'; };

// ---- shared by both: the bird's row, its joints, and the way to the screen
const BIRD = /* glsl */`
uniform highp sampler2D tBird, tKind; uniform mat4 uNow, uWas; flat out float vFade; int bird, kind; float size;
vec4 S(int i, int w) { return texelFetch(tBird, ivec2(${HEAD} + w * ${TEXELS} + i, bird), 0); }
vec4 H(int i) { return texelFetch(tBird, ivec2(i, bird), 0); }
vec4 K(int i) { return texelFetch(tKind, ivec2(i, kind), 0); }
vec3 turn(vec4 q, vec3 v) { return v + 2.0 * cross(q.xyz, cross(q.xyz, v) + q.w * v); }
vec4 join(vec4 a, vec4 b) { return vec4(a.w * b.xyz + b.w * a.xyz + cross(a.xyz, b.xyz), a.w * b.w - dot(a.xyz, b.xyz)); }
vec4 between(vec4 a, vec4 b, float t) { return normalize(mix(a, dot(a, b) < 0.0 ? -b : b, t)); }
// Along a wing (o: its first texel): how a quill lies at u, and a place given as shares of shoulder, elbow, wrist and end of the hand
vec4 fan(int o, int w, float u) { float g = clamp(u, 0.0, 1.0) * 4.0; int j = min(3, int(g)); return between(S(o + 7 + j, w), S(o + 8 + j, w), g - float(j)); }
vec3 joint(int o, int w, vec4 k) { return S(o, w).xyz * k.x + S(o + 1, w).xyz * k.y + S(o + 2, w).xyz * k.z + S(o + 3, w).xyz * k.w; }
// A shut wing is bent round the body (rig.js, sheet and round). K 13: place of the shoulder of the shut wing, how far above the widest place it hangs, how much narrower the body is in the air; 14 and 15: from, to, then pairs (value behind, how much more before): distance from the middle, tightness, height over the back; 16: from, to, how deep the front edge dives
void round_(int w, int side, inout vec3 p, inout vec3 n, inout vec3 t) {
  vec4 e = S(${EYES + 1}, w); float k = side == 0 ? e.y : e.z; if (k < 0.001) return; vec4 A = K(13), B = K(14), C = K(15), G = K(16), q = S(${BODY}, w), i = vec4(-q.xyz, q.w); vec3 at = S(${BODY + 1}, w).xyz, v = turn(i, p - at), m = turn(i, n), u = turn(i, t); float g = side == 0 ? 1.0 : -1.0; v.x *= g; m.x *= g; u.x *= g;
  float x = sat((v.z - B.x) / (B.y - B.x)), s = x * x * (3.0 - 2.0 * x), ds = 6.0 * x * (1.0 - x) / (B.y - B.x), j = sat((v.z - G.x) / (G.y - G.x)), r = C.x + C.y * s, X = B.z + B.w * s - r - G.z * j * j * (3.0 - 2.0 * j), Y0 = sqrt(max(r * r - X * X, 1e-9)), Y = C.z + C.w * s - Y0, a = A.z / r, c = k / r, h = 1.0 / c + v.x - A.x, f = k * a + c * (v.y - A.y); vec2 o = vec2(cos(f), sin(f)), z = vec2(cos(k * a), sin(k * a)), P0 = vec2(X, Y) + r * vec2(cos(a), sin(a)); v.xy = mix(A.xy, P0, k) + h * o - z / c;
  float dr = ds * C.y, dx = ds * B.w - dr - G.z * 6.0 * j * (1.0 - j) / (G.y - G.x), dy = ds * C.w - (r * dr - X * dx) / Y0, l = k * (dx * o.x + dy * o.y + dr); m.xy = vec2(m.x * o.x - m.y * o.y, m.x * o.y + m.y * o.x); u.xy = vec2(u.x * o.x - u.y * o.y, u.x * o.y + u.y * o.x) + o * u.z * l; m.z -= l * dot(m.xy, o); v.x *= g; m.x *= g; u.x *= g; p = turn(q, v) + at; n = turn(q, normalize(m)); t = turn(q, normalize(u)); }
// In the air the plumage of trunk and neck lies close. hold: 1 on the head and the tail, which keep their size
vec3 sleek(int w, vec3 v, float hold) { float k = S(1, w).z * (1.0 - hold), c = K(10).w; return vec3(v.x * mix(1.0, K(13).w, k), mix(v.y, c + (v.y - c) * K(9).w, k), v.z); }
float held(int a, int b, float f) { return a > 3 ? 1.0 : a == 3 || b == 6 ? f : 0.0; }
void skin(int a, int b, float k, int w, vec3 v, out vec3 p, out vec4 q) { vec4 qa = S(${BODY} + a * 2, w), qb = S(${BODY} + b * 2, w); p = mix(turn(qa, v) + S(${BODY + 1} + a * 2, w).xyz, turn(qb, v) + S(${BODY + 1} + b * 2, w).xyz, k); q = between(qa, qb, k); }
#ifndef SHADOW
out vec3 vRel; flat out vec3 vHome;
void send(vec3 r, vec3 was, vec3 n) { vRel = r; vHome = H(3).xyz; vWorld = r + uCam; vN = n; vCur = uNow * vec4(r, 1.0); vPrv = uWas * vec4(was, 1.0); gl_Position = projectionMatrix * vec4(mat3(viewMatrix) * r, 1.0); }
#else
uniform vec4 uNearMap;
// The ordinary maps are far too coarse for a bird to shade itself with: in them it stands a little behind itself. The fine map of a picture from very near (engine/macro.js) holds every feather.
void send(vec3 r, vec3 was, vec3 n) { if (uNearMap.w > 0.5) { gl_Position = projectionMatrix * vec4(mat3(viewMatrix) * r + uNearMap.xyz, 1.0); return; } vec3 w = r + uCam; if (uBeam.w < 0.5) w -= uBeam.xyz * 0.05; gl_Position = projectionMatrix * viewMatrix * vec4(w, 1.0); }
#endif
`;
const DITHER = 'float dn = fract(52.9829189 * fract(dot(gl_FragCoord.xy + 5.588238 * uFrameNo, vec2(0.06711056, 0.00583715)))); if (vFade > 0.0 ? dn > vFade : dn < -vFade) discard;', DITHER_SHADE = 'float dn = fract(52.9829189 * fract(dot(gl_FragCoord.xy, vec2(0.06711056, 0.00583715)))); if (vFade > 0.0 ? dn > vFade : dn < -vFade) discard;';

// The light of a house (home.js). vHome: row of tHome from 1 on, 0: under the open sky; how far it is in a room; whether a lit pane is beside it
const HOMELY = /* glsl */`
flat in vec3 vHome; uniform sampler2D tHome; uniform vec3 uGroundCol;
vec3 from6(int x, vec3 n) { ivec2 o = ivec2(x, int(vHome.x) - 1); vec3 w = n * n; return w.x * texelFetch(tHome, o + ivec2(n.x > 0.0 ? 0 : 1, 0), 0).rgb + w.y * texelFetch(tHome, o + ivec2(n.y > 0.0 ? 2 : 3, 0), 0).rgb + w.z * texelFetch(tHome, o + ivec2(n.z > 0.0 ? 4 : 5, 0), 0).rgb; }
// What the light pass would make of the light from all sides but the sun's right beside a house, whose wall takes half of the sky away
vec3 outside(vec3 n) { return skyIrr(n) * (vHome.z > 1.5 ? 1.0 : 0.55) + uGroundCol * (uSunCol * max(uLightDir.y, 0.0) + uSH[0] * 0.886) / PI * sat(0.55 - 0.45 * n.y) * 0.9; }
// How much a surface of that roughness mirrors of what lies all round, seen under that angle (its cosine): the same curve as in the light pass
float glint(float rough, float nv) { vec4 r = rough * vec4(-1.0, -0.0275, -0.572, 0.022) + vec4(1.0, 0.0425, 1.04, -0.04); float a = min(r.x * r.x, exp2(-9.28 * nv)) * r.x + r.y; return 0.04 * (r.z - 1.04 * a) + 1.04 * a + r.w; }
// Hands a surface to the light pass. broad: the way its wider surroundings look, thru: what it lets through of the light behind it, sun: what comes through it of the sun behind it, noise: 0 to 1. Under the sky it is what writeX makes of it. In a room it gives off all its light but the sun's, as walls and people do (folk/light.js). In a window both lights are added up here, each with its share: mixing them pixel by pixel, one bright and one dark, made the bird look sprinkled with sand. Only in the first tenth of the way, where both ways to draw it look alike, does one take the place of the other like that. Beside a lit pane the light of that comes on top.
void give(vec3 c, vec3 n, vec3 broad, float rough, float flag, uint extra, float ao, vec3 thru, vec3 sun, float noise) {
  if (vHome.x > 0.5) { vec3 m = flag < 5.0 ? n : normalize(broad + n * 0.5); bool pane = abs(vHome.z - 1.0) < 0.5;
    if (vHome.y * 10.0 > noise) { vec3 E = from6(0, m), V = normalize(vRel), R = reflect(V, n); float g = glint(rough, sat(-dot(V, n)) + 1e-4) * ao; vec3 L = c * E * ao + thru * from6(0, -m) + from6(0, R) * g;
      if (vHome.y < 1.0) { vec3 O = (c * outside(broad) * ao + thru * outside(-broad) + skyIrr(R) * (vHome.z > 1.5 ? 1.0 : 0.55) * g + sun) / uGain; if (pane) O += c * from6(6, m) * ao + thru * from6(6, -m); L = mix(O, L, vHome.y); }
      float high = max(max(max(L.r, L.g), L.b), max(max(E.r, E.g), E.b)), k = min(1.0, max(1.0, ceil(sqrt(high / 64.0) * 4095.0)) / 4095.0), aux = k * k * 64.0; writeG(L / aux, n, rough, 1.0, 10.0, aux, 0.0); return; }
    if (pane) { vec3 X = from6(6, m), amb = skyIrr(broad) * ao; if (lum(X) * uGain > lum(amb) * 0.05 * (0.3 + noise)) { X = (c * X * ao + thru * from6(6, -m)) * uGain; vec3 sum = c * amb + X; float hold = max(max(c.r, c.g), max(c.b, 1e-3)), most = max(max(sum.r, sum.g), max(sum.b, 1e-7)); writeG(sum / most * hold, broad, rough, 0.0, 0.0, max(most / hold - lum(amb) * 0.9, 0.0) / uGain, ao); return; } } }
  writeX(c, n, rough, flag, extra, ao); }
// Light from all sides but the sun's: the sky's, or that of the place itself
vec3 fill(vec3 n) { vec3 c = skyIrr(n); return vHome.z > 1.5 ? mix(c, from6(0, n) * uGain, vHome.y) : c; }
// By how much an eye that looks to n is darker in a room
vec3 dimmed(vec3 n) { return vHome.y <= 0.0 || vHome.z > 1.5 ? vec3(1.0) : mix(vec3(1.0), min(from6(0, n) * uGain / max(skyIrr(n), vec3(1e-6)), vec3(4.0)), vHome.y); }
`;

// ---- feathers
export const VANE_VERT = DRAW_ID + BIRD + VANE_GLSL + /* glsl */`
in uvec2 aV; uniform highp sampler2D tPlume; out vec2 vP; flat out vec4 vC, vD;
#ifndef SHADOW
out vec3 vT; flat out vec4 vA, vB; flat out vec2 vG; flat out int vKind, vPlume;
#endif
vec4 R0, R1, R2, R3, R5; int on, vane; float L, W, chance, sink;
// A place on the feather, s along (0 … 1) and z across (metres, above 0 on the leading side), as the bird stands at moment w; n: out of its back, t: along it
vec3 place(int w, float s, float z, out vec3 n, out vec3 t) {
  vec4 a0 = S(0, w), a1 = S(1, w); float ruffle = a0.x, lift = mod(floor(R5.w), 64.0) / 32.0, rest = R2.y, load = 0.0, wring = 0.0, pitch = 0.0, yaw = 0.0, up = 1.0, high = 0.0; vec4 q; vec3 p;
  if (on == 0) {
    int b = int(R3.x), b1 = b & 31, b2 = b >> 5 & 31; vec3 v = R0.xyz; vec4 g = R1; if (R3.z != 0.0) { if (b2 == 6 && (vane == 7 || vane == 5)) { float h = R3.z * a1.x * 0.5; g = join(vec4(0.0, sin(h), 0.0, cos(h)), g); } else { vec4 e = S(${EYES + 1}, w); float h = R3.z * (R0.x > 0.0 ? e.y : e.z); if (h < 0.0) v += turn(R1, vec3(0.0, 1.0, 0.0)) * h; else { v += turn(R1, vec3(0.0, 1.0, 0.0)) * h * 0.25; pitch += 1.9 * h / L; rest += 1.9 * h / L; } } }
    if (vane != 5) { if (b1 == 0) v.xy *= 1.0 + 0.010 * S(${EYES}, w).z; if (b1 < 7) v = sleek(w, v, held(b1, b2, R3.y)); } skin(b1, b2, R3.y, w, v, p, q); q = join(q, g);
    bool onTail = b2 == 6 && vane == 7; if (b > 1023 || onTail) { // the neck bends under it, or the tail: it lies from its root to where its tip rests on the skin or the tail
      float c = max(float(b1) + R3.y - float(b >> 10) / 400.0, 0.0); int c1 = onTail ? 6 : min(int(c), 3), c2 = onTail ? 6 : c1 + 1; float ck = onTail ? 0.0 : c - float(c1); vec2 l = vec2(L * (1.0 - rest * rest / 6.0), -L * rest * 0.5); vec3 e, d = R0.xyz + turn(g, vec3(l, 0.0)); vec4 qe; d = sleek(w, d, held(c1, c2, ck)); skin(c1, c2, ck, w, d, e, qe); d = turn(vec4(-q.xyz, q.w), e - p); float h = clamp(atan(d.y, d.x) - atan(l.y, l.x), -0.6, 0.9); rest -= 1.5 * h; pitch += 0.25 * h; yaw -= clamp(atan(d.z, max(d.x, 1e-5)), -0.9, 0.9); }
    if (vane == 5) { rest -= 0.30 * a1.y; load = 0.02 * a1.z; } else pitch += lift * (0.80 * ruffle * (0.75 + 0.5 * chance) + 0.35 * a1.w * step(3.0, float(b >> 5)) - 0.02 * a1.z);
  } else {
    int o = ${WING} + (on - 1) * ${WINGS}; p = joint(o, w, R1); q = fan(o, w, R3.x); float l = S(o, w).w; bool quill = vane == 3 || vane == 4; if (quill) rest *= mix(1.0, ${f(REST)}, sat(S(o + (vane == 3 ? 3 : 1), w).w)); float far = L / K(4).w; load = l * ${f(FLEX)} * (quill ? far * far * (0.75 + 0.35 * R3.x) : 0.10); wring = quill ? l * 0.30 * far : 0.0; up = R0.y < 0.0 ? -1.0 : 1.0; high = R0.y; pitch = R0.x + lift * 0.7 * ruffle * (0.75 + 0.5 * chance); yaw = R0.z - R3.z * S(o + 2, w).w; if (R3.z > 0.0) pitch += 0.4 * S(o + 2, w).w; if (!quill && up > 0.0 && R3.z == 0.0) { vec4 e = S(${EYES + 1}, w); if (e.w > 0.0) pitch += e.w * sat((0.034 - L / K(23).w) / 0.022) * (0.10 + 0.62 * pow(0.5 + 0.5 * sin(e.x * 7.85398 + R3.x * 11.0 + chance * 2.4), 2.0)); } /* the air no longer follows the wing: the small feathers on top flutter up */ if (up < 0.0) load = -load; if (sink != 0.0) high -= sink * smoothstep(0.60, 0.95, S(o + 1, w).w); /* shut, the upper arm lies along the forearm: its small feathers slip under those of the forearm, or both would come up through each other */
    if (quill) { float tremble = S(${EYES}, w)[on - 1]; load += 0.045 * tremble * sin(S(${EYES + 1}, w).x * 6.2832 + chance * 40.0) * far; }
  }
  float a = rest * s - load * s * s, ca = cos(a), sa = sin(a); vec3 v = vec3(L * s * (1.0 - a * a / 6.0), -L * (rest * s * s * 0.5 - load * s * s * s / 3.0), z); t = vec3(ca, -sa, 0.0); n = vec3(sa, ca, 0.0); v += n * (-R2.z * z * z); n = normalize(cross(normalize(vec3(n.xy * (-2.0 * R2.z * z), 1.0)), t));
  if (wring != 0.0) { float g = wring * s, c = cos(g), d = sin(g); v.yz = vec2(v.y * c - v.z * d, v.y * d + v.z * c); n.yz = vec2(n.y * c - n.z * d, n.y * d + n.z * c); t.yz = vec2(t.y * c - t.z * d, t.y * d + t.z * c); }
  if (pitch != 0.0) { float c = cos(pitch), d = sin(pitch); v.xy = vec2(v.x * c - v.y * d, v.x * d + v.y * c); n.xy = vec2(n.x * c - n.y * d, n.x * d + n.y * c); t.xy = vec2(t.x * c - t.y * d, t.x * d + t.y * c); }
  if (yaw != 0.0) { float c = cos(yaw), d = sin(yaw); v.xz = vec2(v.x * c + v.z * d, v.z * c - v.x * d); n.xz = vec2(n.x * c + n.z * d, n.z * c - n.x * d); t.xz = vec2(t.x * c + t.z * d, t.z * c - t.x * d); }
  v.y = v.y * up + high; n.y *= up; t.y *= up; if (on == 2) { v.x = -v.x; n.x = -n.x; t.x = -t.x; } n = turn(q, n); t = turn(q, t); p += turn(q, v); if (on > 0) round_(w, on - 1, p, n, t); return p;
}
void main() {
  uint e = listed(); bird = int(e & 0xFFFFFu); vFade = fadeOf(e); vec4 h0 = H(0), h1 = H(1), h2 = H(2); size = h0.w; kind = int(h1.w); int i = int(aV.x); ivec2 at = ivec2((i % ${PER}) * ${ROW}, i / ${PER});
#ifndef SHADOW
  vPlume = i;
#endif
  R0 = texelFetch(tPlume, at, 0); R1 = texelFetch(tPlume, at + ivec2(1, 0), 0); R2 = texelFetch(tPlume, at + ivec2(2, 0), 0); R3 = texelFetch(tPlume, at + ivec2(3, 0), 0); vec4 R4 = texelFetch(tPlume, at + ivec2(4, 0), 0); R5 = texelFetch(tPlume, at + ivec2(5, 0), 0);
  int c = int(R2.w + 0.5), outline = c & 15; on = c >> 4; vane = c & 7; sink = 0.0; if (on > 0 && R3.x > 1.5) { float k = floor(R3.x * 0.5); R3.x -= 2.0 * k; sink = (k - 64.0) * 0.000125 * K(23).w; } L = R0.w; W = abs(R2.x); chance = R3.w; float s = float(aV.y & 4095u) / 4095.0, x = float(aV.y >> 12 & 4095u) / 4095.0, step_ = 0.6 / max(float(aV.y >> 24), 1.0), flip = sign(R2.x);
  float lead = vane == 3 ? mix(0.36, 0.17, sat((R3.x - 0.53) / 0.47)) : vane == 4 ? 0.36 : vane == 5 ? mix(0.5, 0.30, sat(abs(R3.z) * 1.05)) : vane == 2 ? 0.46 : 0.5; // how much of its width lies ahead of the shaft
  float g = max(max(broad(outline, s - step_), broad(outline, s)), broad(outline, min(s + step_, 1.0))) * 1.03 + 0.02, z = mix(-2.0 * (1.0 - lead), 2.0 * lead, x) * W * g; vP = vec2(s * L, z); vC = vec4(L, W, float(outline), chance); vD = vec4(lead, R4.w, float(on), 0.0);
  vec3 n, t, m, u, now = place(0, s, z * flip, n, t);
#ifndef SHADOW
  vec2 bare_ = vec2(0.0); vG = vec2(1.0); if (on > 0 && vane < 5) { int o = ${WING} + (on - 1) * ${WINGS}; bool hand = R3.x > 0.5; vec4 q0 = fan(o, 0, R3.x), q1 = fan(o, 0, R3.x + (hand ? 0.052 : 0.041)); vec3 c = turn(q0, vec3(0.0, 0.0, 1.0)), ax = vec3(on == 1 ? 1.0 : -1.0, 0.0, 0.0), gap = (hand ? S(o + 3, 0).xyz - S(o + 2, 0).xyz : S(o + 2, 0).xyz - S(o + 1, 0).xyz) * 0.105; float a = dot(gap, c); bare_ = vec2(a, a + L * dot(turn(q1, ax) - turn(q0, ax), c)); float d = dot(gap, turn(q0, ax)) / L; vG = vec2(floor(R3.y) * 0.001 - d, fract(R3.y) * 4.0 + d); if (R3.z > 0.0) vG = vec2(-9.0); } // the way to the next feather, at the root and at the tip
  vT = t; float worn = sat((h2.y - fract(R5.w)) / 0.30 + 0.5); if (R5.w != floor(R5.w) && fract(R5.w) > 0.98) worn = 0.0; if ((int(R5.w) & 128) != 0) worn = 0.40; /* on every bird, but only its end */ vD.w = vane == 5 ? mix(0.12, 1.0, sat(S(1, 0).x * 1.4)) : vane == 3 || vane == 4 ? 1.0 - sat(1.15 * max(S(${WING + 1} + (on - 1) * ${WINGS}, 0).w, S(${WING + 3} + (on - 1) * ${WINGS}, 0).w)) : worn; float tint = fract(h2.x * 7.13 + chance * 3.7) - 0.5; vA = vec4(R4.rgb * (1.0 + 0.10 * tint), bare_.x); vB = vec4(R5.rgb * (1.0 - 0.08 * tint), bare_.y);
  int marks = 0; if (kind > 0 && vane >= 3 && vane <= 5) { marks = int(fract(R5.w) * 1024.0 + 0.5); vec4 Y = K(27); if (Y.w > 0.0) { float young = sat((h2.y - Y.w) / 0.30 + 0.5); vA.rgb = mix(vA.rgb, Y.rgb, young); vB.rgb = mix(vB.rgb, Y.rgb * 1.6, young); if (young > 0.5) marks = marks > 7 ? 0 : min(marks, 1); } } int gloss = int(R5.w) >> 6 & 1; float morph = H(3).w; if (morph > 0.5) { // pigeons of other colours: 1 red instead of black and ash instead of grey, 2 white, 3 white in patches
    float b_ = h2.x * 40.0; bool white = morph > 2.5 ? (on > 0 ? vane == 3 && fract(h2.x * 3.7) < 0.7 : sin(R0.x * 90.0 + b_) + sin(R0.y * 70.0 + b_ * 1.7) + sin(R0.z * 55.0 + b_ * 2.3) > 0.55) : morph > 1.5; vec3 ash = vec3(0.400, 0.345, 0.310), brick = vec3(0.150, 0.046, 0.028), pale = vec3(0.660, 0.650, 0.630) * (0.96 + 0.08 * chance);
    if (white) { vA.rgb = pale; vB.rgb = pale; marks = 0; gloss = 0; } else if (morph < 1.5) { vA.rgb = mix(brick, ash, smoothstep(0.03, 0.24, dot(vA.rgb, vec3(0.3, 0.5, 0.2)))); vB.rgb = mix(brick, ash, smoothstep(0.03, 0.24, dot(vB.rgb, vec3(0.3, 0.5, 0.2)))); if (vane == 5) marks = 0; } }
  vKind = kind | marks << 8 | gloss << 16 | int(morph + 0.5) << 17; // marks on a quill, see paint.js; young birds have none
  vec3 was = h1.xyz + size * place(1, s, z * flip, m, u);
#else
  vec3 was = now;
#endif
  send(h0.xyz + size * now, was, n);
}`;

export const VANE_SHADE = `flat in float vFade; in vec2 vP; flat in vec4 vC, vD; uniform vec4 uNearMap;\n${VANE_GLSL}${BARB_GLSL}\nvoid main() { ${DITHER_SHADE} int k = int(vC.z + 0.5); float side = vP.y > 0.0 ? 1.0 : 0.0, wide = 2.0 * vC.y * (side > 0.5 ? vD.x : 1.0 - vD.x); if (uNearMap.w > 0.5) { vec2 X = dFdx(vP), Y = dFdy(vP); if (barbs(k, vP, vC.x, wide, side, vC.w, 0.5 * (length(X) + length(Y))).held < fract(dn + vC.w * 5.0)) discard; } else if (abs(vP.y) > wide * broad(k, vP.x / vC.x) * 0.97) discard; }`; // in the fine map loose barbs let light through as they do in the picture

export const VANE_FRAG = VANE_GLSL + BARB_GLSL + SHLIGHT + GAIN + FINE + 'in vec3 vRel; uniform vec3 uLightDir, uSunCol;' + HOMELY + /* glsl */`
flat in float vFade; in vec3 vT; in vec2 vP; flat in vec4 vA, vB, vC, vD; flat in vec2 vG; flat in int vKind, vPlume; uniform highp sampler2D tKind, tPlume, tOver;
const float TIPS[8] = float[8](0.0, 4.0, 7.0, 10.0, 13.0, 17.0, 22.0, 28.0);
vec4 K(int i) { return texelFetch(tKind, ivec2(i, vKind & 255), 0); } // 17: the light that comes through a quill, how pale the shafts are; 18: tips of quills, how dark the inner vane begins; 19: inner vanes, how dark they get; 20: outer vanes; 21: inner vanes of the tail; 22: the usual colour of a quill from below, how much its own counts for the light through it; 23: dark edges on small feathers, pale edges on quills, how pale the barbs of the second colour end; 26: the pale tips of quills; 27: quills of a young bird, from which redness on it is one
// How much of the sky a place on a small feather sees past those that lie over it or beside it: seen from so far beside a rim, d (below 0: under it), that is h higher, half of it and more or less. Worked out as the bird sits; its feathers move together.
vec3 turned(vec4 q, vec3 v) { return v + 2.0 * cross(q.xyz, cross(q.xyz, v) + q.w * v); }
float shelter(vec2 P, out float deep) {
  deep = 0.0; vec4 O = texelFetch(tOver, ivec2(vPlume % ${PER}, vPlume / ${PER}), 0); if (O.x < 0.0) return -1.0; ivec2 at = ivec2((vPlume % ${PER}) * ${ROW}, vPlume / ${PER}); vec4 r0 = texelFetch(tPlume, at, 0), r1 = texelFetch(tPlume, at + ivec2(1, 0), 0), r2 = texelFetch(tPlume, at + ivec2(2, 0), 0); float s0 = P.x / r0.w, z0 = P.y * sign(r2.x), open = 1.0; vec3 p = r0.xyz + turned(r1, vec3(P.x * (1.0 - r2.y * r2.y * s0 * s0 / 6.0), -r0.w * r2.y * s0 * s0 * 0.5 - r2.z * z0 * z0, z0));
  for (int i = 0; i < 4; i++) { if (O[i] < 0.0) break; int j = int(O[i] + 0.5); ivec2 a = ivec2((j % ${PER}) * ${ROW}, j / ${PER}); vec4 a0 = texelFetch(tPlume, a, 0), a1 = texelFetch(tPlume, a + ivec2(1, 0), 0), a2 = texelFetch(tPlume, a + ivec2(2, 0), 0); vec3 v = turned(vec4(-a1.xyz, a1.w), p - a0.xyz); float l = a0.w, s = v.x / l, w = abs(a2.x); if (s < 0.01) continue; int k = int(a2.w + 0.5) & 15; float f = broad(k, min(s, 1.0)), df = (broad(k, min(s + 0.03, 1.0)) - broad(k, s - 0.03)) / 0.06 * w / l, d = (abs(v.z) - w * f) / sqrt(1.0 + df * df); if (s > 1.0) d = length(vec2(v.x - l, v.z)); float h = -l * a2.y * min(s, 1.0) * min(s, 1.0) * 0.5 - a2.z * v.z * v.z - v.y, on = smoothstep(-0.00002, 0.00006, h); h = max(h, 0.00006) * 1.25; float see = 0.5 + 0.5 * d / sqrt(d * d + h * h); open *= mix(1.0, 0.22 + 0.78 * see, on); /* light comes through between its barbs */ deep = max(deep, on * smoothstep(0.0, -0.0004, d)); }
  return open; }
void main() {
  ${DITHER}
  float L = vC.x, W = vC.y, luck = vC.w, s = vP.x / L, side = vP.y > 0.0 ? 1.0 : 0.0, wide = 2.0 * W * (side > 0.5 ? vD.x : 1.0 - vD.x), a = abs(vP.y), r = a / wide; int outline = int(vC.z + 0.5), k = outline & 7; bool quill = k >= 3 && k <= 5; vec2 X = dFdx(vP), Y = dFdy(vP);
  Barbs b = barbs(outline, vP, L, wide, side, luck, 0.5 * (length(X) + length(Y))); if (b.held < fract(dn + luck * 5.0)) discard; float form = broad(outline, clamp(s, 0.0, 1.0)), edge = b.edge; // 0 at the rim … 1 at the shaft
  if (quill || (k == 2 || k == 7) && chance2(5.0, luck * 13.0) < 0.35) { float gap = 0.0, x0 = vP.x - a * (BARB[k].y + BARB[k].z * r); for (int i = 0; i < 3; i++) { float h = chance2(float(i) * 3.1 + 1.0, luck * 77.0), xs = L * mix(0.22, 0.96, chance2(float(i) + 9.0, luck * 31.0)), open = W * 0.16 * h * h * smoothstep(0.15, 1.0, r / max(form, 1e-3)); if (step(0.5, chance2(float(i) + 4.0, luck * 17.0)) == side) gap = max(gap, step(abs(x0 - xs), open)); } if (gap > 0.5) discard; } // here and there the vane has come apart
  vec3 g = normalize(vN), V = normalize(vRel), t = normalize(vT - g * dot(vT, g)), z = cross(t, g); bool under = dot(g, V) > 0.0, thin = under && !quill; vec3 n = under && !thin ? -g : g; // thin: a small feather seen from behind, at an outline or where the plumage parts: what falls on its front shines through it, so it keeps the light of its other side
  // colour: first the feather as a whole, then its barbs
  float cover = vD.y, shown = quill ? smoothstep(-0.10, 0.25, s) : smoothstep(cover - 0.55, cover - 0.10, s); vec3 c;
  if (quill) { bool top = vD.z > 0.5 || k == 5 ? !under : true; float ahead = side; c = top ? vA.rgb : vB.rgb; float dusk = k == 3 ? smoothstep(0.55, 1.0, s) : k == 5 ? smoothstep(0.80, 1.0, s) * 0.6 : 0.35 * smoothstep(0.75, 1.0, s); vec4 K18 = K(18), K19 = K(19), K20 = K(20), K21 = K(21); c = mix(c, K18.rgb, dusk * (top ? 0.65 : 0.45)); if (top && k != 5) c = ahead < 0.5 ? mix(c, K19.rgb, mix(K18.w, K19.w, smoothstep(0.05, 0.70, r))) : mix(c, c * K20.rgb, K20.w * smoothstep(0.1, 0.8, r)); if (top && k == 5) c = mix(c, c * K21.rgb, K21.w * smoothstep(0.2, 0.9, r) * (1.0 - s)); if (!top) c = mix(c, vec3(0.055, 0.050, 0.030), 0.55 * smoothstep(0.62, 1.0, 1.0 - edge)); else c = mix(c, vec3(0.30, 0.285, 0.265), K(23).y * smoothstep(0.80, 0.97, 1.0 - edge) * (k == 3 ? 0.3 : 1.0)); }
  else { float worn = vD.w, m = worn <= 0.0 ? 0.0 : worn >= 1.0 ? 1.0 : smoothstep(1.0 - worn * 0.75 - 0.14, 1.0 - worn * 0.75 + 0.14, s + 0.16 * (b.own - 0.5) - 0.10 * r); c = mix(vA.rgb, vB.rgb, m); vec4 K23 = K(23); c *= mix(1.0, 0.30, K23.x * (1.0 - m * step(0.001, K23.z)) * smoothstep(0.35, 0.95, 1.0 - edge)); if (K23.z > 0.0 && m > 0.0) { float end_ = max(smoothstep(0.35, 1.0, 1.0 - edge), smoothstep(0.70, 1.0, s)); end_ *= end_; c = mix(c * mix(1.0, 0.80, m), min(c * 1.15 + vec3(0.12, 0.085, 0.060), vec3(0.8)), m * K23.z * end_ * (0.6 + 0.8 * b.own)); } /* a red barb is deepest at its root and ends in salmon */ bool flat_ = k == 2 || k == 7; c *= mix(k == 1 ? 0.62 : flat_ ? 0.55 : 0.66, 1.0, shown) * mix(flat_ ? 1.20 : 1.0, 1.0, smoothstep(0.0, 0.12, edge)) * mix(0.92, 1.05, smoothstep(cover - 0.15, 0.92, s)); if (under) c = mix(c, vec3(0.13, 0.13, 0.09), 0.25) * 0.8; }
  float white_ = 0.0, black_ = 0.0; int marks = vKind >> 8 & 255; if (quill && marks > 0) { float from_ = float(marks >> 3 & 15) / 16.0, tip_ = TIPS[marks & 7] * 0.001; if (from_ > 0.0) black_ = smoothstep(from_ - 0.025, from_ + 0.035, s + 0.04 * (b.own - 0.5) + (side < 0.5 ? -0.10 : 0.03) * r); if (tip_ > 0.0) white_ = smoothstep(-0.0015, 0.0015, vP.x - L + tip_ - 0.2 * a + 0.002 * (b.own - 0.5)); if ((marks & 128) != 0) white_ = max(white_, smoothstep(1.10, 0.90, (s - 0.855) * (s - 0.855) / 0.0028 + 0.55 * r * r)); c = mix(mix(c, (vKind >> 17) == 1 ? vec3(0.150, 0.046, 0.028) : K(18).rgb, black_), K(26).rgb, white_); } // the black end of a quill, its white tip, a white window in the black
  c *= b.tone; vec3 stem = quill ? (under ? vec3(0.32, 0.25, 0.14) : mix(mix(vec3(0.040, 0.032, 0.022), vec3(0.42, 0.37, 0.29), K(17).w), c, 0.45)) : c * 0.86; c = mix(c, stem, b.stem);
  if ((vKind >> 16 & 1) != 0) { float f = abs(dot(n, V)) + 0.35 * (b.own - 0.5) + 0.25 * (luck - 0.5), h = sat(dot(n, normalize(uLightDir - V))); h *= h; h *= h; h *= h; c = mix(c.grb, c, smoothstep(0.35, 0.80, f)) * (1.0 + 1.3 * h * h); } // the neck of a pigeon: green from the front, purple from the side, or the other way about, and brightest where the sun lies on it
  n = normalize(n + t * b.lean.x + z * b.lean.y); // each barb a thin rod
  float strip = mix(vA.w, vB.w, s), hid = 0.0; if (vD.z > 0.5 && k < 5) { strip = clamp(abs(strip), 0.0012, 0.03); float away = under ? vP.y + 2.0 * W * (1.0 - vD.x) * form : 2.0 * W * vD.x * form - vP.y, sn = under ? vG.y : vG.x, so = s / max(sn, 0.05), fo = so < 1.0 ? broad(outline, so) : 0.0; /* so: where on its neighbour this place lies */ strip += 2.0 * W * (under ? 1.0 - vD.x : vD.x) * max(form - fo, 0.0); hid = sn < 0.0 ? 0.0 : smoothstep(strip * 0.75, strip * 1.35 + 0.0006, away) * smoothstep(1.0, 0.97, so); if (!under || quill) c *= 1.0 + (k == 2 || k == 7 ? 0.10 : 0.28) * smoothstep(0.0011, 0.0002, away); if (under && quill) c *= mix(1.5, 1.05, hid); /* from below it is palest where only one of them lies between us and the sky */ } // a wing feather lies under its neighbour: only a strip along one edge is in the open
  float ao = mix(quill ? 0.8 : k == 2 || k == 7 ? 0.74 : 0.84, 1.0, smoothstep(cover - 0.35, min(cover + 0.32, 0.95), s)) * mix(1.0, quill ? 0.42 : 0.62, hid); if (thin) ao *= 0.9;
  float px = 0.5 * (length(X) + length(Y)), close = quill ? 0.0 : 1.0 - smoothstep(0.00012, 0.00034, px), sunny = 1.0; if (close > 0.0) { float deep, open = shelter(vP, deep); if (open >= 0.0) { ao = mix(ao, 0.13 + 0.87 * open, close); sunny = mix(1.0, 1.0 - 0.85 * deep, close); } }
  vec3 broadN = under && !thin ? -g : g; if (b.near > 0.0) broadN = normalize(mix(broadN, n, 0.70 * b.near)); /* from near each barb has a lit and a shaded side */ float rough = quill ? (vKind & 255) > 0 ? 0.78 : 0.54 /* dark quills of large birds have no gloss to speak of: with it the noon sun made them grey */ : k == 2 || k == 7 ? 0.80 : 0.86; float n1 = hash12(gl_FragCoord.xy + 17.0 * uFrameNo), n2 = hash12(gl_FragCoord.yx + 31.0 * uFrameNo + 5.0);
  float nl = dot(broadN, uLightDir), dense = 0.0; vec3 thru = vec3(0.0); if (quill && vD.w > 0.01) { float back_ = 2.0 * W * (1.0 - vD.x) * form + vP.y, two = vD.z > 0.5 ? smoothstep(abs(strip) * 0.8, abs(strip) * 1.2 + 0.0004, back_) * 1.0 + hid : 0.8; /* how many neighbours lie over this place */ dense = vD.w * exp2(-1.35 * two); vec4 K22 = K(22); thru = K(17).rgb * mix(vec3(1.0), mix(mix(vB.rgb, K(18).rgb, black_), K(26).rgb, white_) / K22.rgb, K22.w) * mix(1.90, 0.80, smoothstep(0.0, 0.75, edge)) /* thinnest at the rim */ * (1.0 - 0.7 * b.stem) * mix(1.0, 0.45, k == 3 ? smoothstep(0.6, 1.0, s) : 0.0) * mix(0.55, 1.0, shown) * mix(1.0, b.tone, 0.7); }
  vec3 behind = vec3(0.0); if (quill && nl < 0.0 && vD.w > 0.01) { // the sun is behind it: what comes through
    float open = 0.0; if (uLightDir.y > -0.01) { open = sunNear(vRel, uLightDir * 0.004, uLightDir, 0.0, false, vWorld + uLightDir * 0.05, uLightDir, uLightDir, n1).g; if (open < 0.99) open = mix(0.30 * sunNear(vRel, uLightDir * 0.055, uLightDir, 0.0, false, vWorld + uLightDir * 0.06, uLightDir, uLightDir, n1).g, 1.0, open); } /* what only other feathers shade is not black: they let light through as well */ behind = uSunCol * dense * open * sat(-nl * 1.05 + 0.02) * 0.62 / PI * thru;
    if (vHome.x < 0.5 || vHome.y * 10.0 <= n1) { vec3 light = behind + skyIrr(-broadN) * dense * 0.8 * thru; if (abs(vHome.z - 1.0) < 0.5) light += (c * from6(6, broadN) * ao + thru * dense * 0.8 * from6(6, -broadN)) * uGain; vec3 amb = skyIrr(broadN) * ao; vec3 sum = c * amb + light; float m = max(max(sum.r, sum.g), sum.b), aux = max(m - lum(amb) * 0.9 * max(max(c.r, c.g), c.b), 0.0); vec3 alb = sum / max(m, 1e-5); float hold = max(max(c.r, c.g), c.b); alb *= hold; writeG(alb, n, rough, 0.0, 0.0, aux / max(hold, 1e-3) / uGain, ao); return; } }
  if (dense > 0.0 && vHome.x < 0.5) c = min(c + thru * dense * 0.8 * min(skyIrr(-broadN) / max(skyIrr(broadN) * max(ao, 0.35), vec3(1e-6)), vec3(5.0)), vec3(0.95)); // with the sun on this side, or beside it: what comes through of the sky behind it, as if the feather were so much paler
  rough = mix(rough, 0.52, b.near); float lit = sunny, occ = sat(ao * 1.1 - 0.1), skim = smoothstep(0.62, 0.98, 1.0 - abs(dot(broadN, V))); n = normalize(n + V * 1.2 * skim); occ *= thin ? 0.15 : 1.0 - 0.7 * skim; c = min(c * (1.0 + 0.35 * skim), vec3(0.9)); // along its outline a bird has a fringe of loose barbs, and light from behind shines through them: there the surface that the lamps see is turned away from us
  give(c, n, broadN, rough, 8.0, pack8(broadN, vec2(n1, n2)) | uint(lit * 15.0 + n1 * 0.999) << 16 | uint(occ * 14.0 + n2) << 20, ao, thru * dense * 0.8, behind, n1);
}`;

// ---- everything that is bare
export const SOLID_VERT = DRAW_ID + BIRD + LIDS + /* glsl */`
in vec3 position; in vec2 aN; in uvec4 aB; in vec4 aC; in vec2 aU; flat out int vPart, vKind; out vec4 vC; out vec2 vU; out vec3 vE; vec3 rest_ = vec3(0.0); // rest_: where a piece of a lid lies in the open eye
#ifndef SHADOW
out vec3 vI; flat out vec4 vL, vM; uniform vec3 uLightDir; flat out vec3 vX, vY, vZ; flat out vec2 vNear;
#endif
vec3 place(int w, out vec3 n, out vec3 e, out mat3 F) {
  int part = int(aB.w); vec3 v = position, m = octDec(aN); e = vec3(0.0); F = mat3(1.0); vec3 p; vec4 q;
  if (part == ${PART.lid} || part == ${PART.ball}) {
    float mir = aB.x == 0u ? 1.0 : -1.0, shut = S(0, w).y; vec3 E = K(0).xyz, A = K(1).xyz, U = K(2).xyz, G = K(3).xyz; E.x *= mir; A.x *= mir; U.x *= mir; G.x *= mir; float big = K(0).w; e = v * 1000.0 / big; rest_ = e;
    if (part == ${PART.lid}) { vec3 at = lidMove(e, aU.y, shut); if (shut > 0.0 && aC.a > 0.5) { /* it lies otherwise now: its normal from two places close by */ float r = length(e.xy), far = lidFar(r, aU.y), z = -0.06 / max(m.z, 0.25); vec2 o = e.xy / max(r, 1e-3), t = vec2(-o.y, o.x); m = normalize(cross(lidMove(e + vec3(o * 0.06, dot(m.xy, o) * z), (r + 0.06 - EDGE) / max(far - EDGE, 0.1), shut) - at, lidMove(e + vec3(t * 0.06, dot(m.xy, t) * z), aU.y, shut) - at)); } e = at; }
    v = E + (G * e.x + U * e.y + A * e.z) * big * 0.001; m = G * m.x + U * m.y + A * m.z; skin(4, 4, 0.0, w, v, p, q); n = turn(q, m); F = mat3(turn(q, G), turn(q, U), turn(q, A)); return p;
  }
  if (part == ${PART.leg}) { int j = ${LEGS} + int(aB.x) * 6 + int(aB.y) * 2; float mir = aB.x == 0u ? 1.0 : -1.0; v.x *= mir; m.x *= mir; q = S(j, w); n = turn(q, m); return S(j + 1, w).xyz + turn(q, v); }
  if (part == ${PART.toe}) {
    int i = int(aB.y), o = ${LEGS} + int(aB.x) * 6 + 4; vec4 T = K(5 + i), T2 = K(9 + i), c = S(${TOES} + int(aB.x), w); float mir = aB.x == 0u ? 1.0 : -1.0, bend = max(c[i == 0 ? 0 : i == 1 ? 1 : 2], 0.5), d = v.z + abs(T.y), len = T2.x + abs(T.y), l = min(d, len), th = l * bend; vec2 g = vec2(sin(th), cos(th) - 1.0) / bend;
    if (d > l) { float cc = 1.0 / T2.z, ph = (d - l) * cc; vec2 dir = vec2(cos(th), -sin(th)); g += dir * sin(ph) / cc + vec2(dir.y, -dir.x) * (1.0 - cos(ph)) / cc; th += ph; }
    vec2 up = vec2(sin(th), cos(th)); g += vec2(0.0, T.w) + up * v.y; float a = T.z + (T.z > 1.6 ? -1.0 : 1.0) * sign(T.x) * c.w * 0.16, ca = cos(a), sa = sin(a); vec3 u = vec3(v.x, g.y, g.x), y = vec3(m.x, m.y * up.y - m.z * up.x, m.z * up.y + m.y * up.x); v = vec3((T.x + ca * u.x + sa * u.z) * mir, u.y, ca * u.z - sa * u.x); m = vec3((ca * y.x + sa * y.z) * mir, y.y, ca * y.z - sa * y.x); q = S(o, w); n = turn(q, m); return S(o + 1, w).xyz + turn(q, v);
  }
  if (part == ${PART.wing}) {
    int o = ${WING} + int(aB.x) * ${WINGS}; float t = aU.x * ${f(ARM.to - ARM.from)} + ${f(ARM.from)}, l = aU.y * ${f(ARM.ahead)}; vec4 k = t < 0.0 ? vec4(-t, 1.0 + t, 0.0, 0.0) : t < 1.0 ? vec4(l * (1.0 - t), (1.0 - l) * (1.0 - t), t, 0.0) : vec4(0.0, 0.0, 2.0 - t, t - 1.0); float u = t < 0.0 ? 0.01 : t < 1.0 ? mix(0.02, 0.47, t) : mix(0.53, 1.0, t - 1.0);
    q = fan(o, w, u); if (aB.x == 1u) { v.x = -v.x; m.x = -m.x; } n = turn(q, m); p = joint(o, w, k) + turn(q, v); vec3 z = n; round_(w, int(aB.x), p, n, z); return p;
  }
  if (aB.x == 0u) v.xy *= 1.0 + 0.010 * S(${EYES}, w).z; if (aB.x < 7u) v = sleek(w, v, held(int(aB.x), int(aB.y), float(aB.z) / 255.0)); skin(int(aB.x), int(aB.y), float(aB.z) / 255.0, w, v, p, q); n = turn(q, m); return p;
}
void main() {
  uint e = listed(); bird = int(e & 0xFFFFFu); vFade = fadeOf(e); vec4 h0 = H(0), h1 = H(1), h2 = H(2); size = h0.w; kind = vKind = int(h1.w); vPart = int(aB.w); vC = vec4(aC.rgb * aC.rgb, aC.a); if (kind > 0 && vPart == ${PART.horn}) { vec4 Y = K(27); if (Y.w > 0.0) vC.rgb = mix(vC.rgb, K(28).rgb, sat((h2.y - Y.w) / 0.30 + 0.5)); } vU = aU; vec3 n, m, x, y; mat3 F, G; vec3 now = h0.xyz + size * place(0, n, x, F); vE = x;
#ifndef SHADOW
  vec3 rest = rest_, was = h1.xyz + size * place(1, m, y, G); vI = vPart == ${PART.lid} ? rest : now * F; vL = vec4(uLightDir * F, S(0, 0).w); vM = vec4(S(0, 0).yz, h2.x, aB.x == 0u ? 1.0 : -1.0); vX = F[0]; vY = F[1]; vZ = F[2]; vNear = h2.zw;
#else
  vec3 was = now;
#endif
  send(now, was, n);
}`;
export const SOLID_SHADE = `flat in float vFade; void main() { ${DITHER_SHADE} }`;

// The picture of its surroundings stands in the cornea so much brighter than it does in truth: the cornea lies before pupil and iris alike, but over the orange of the iris the truth is hardly to be seen.
const GLASS = 2.7;
// What both drawings of an eye need. tSeen: the round picture of the surroundings as a cornea mirrors it, uSeenM: turns the city to the way it was taken (sight.js); elsewhere the sky alone is mirrored.
const SEEING = FINE + 'in vec3 vRel;' + /* glsl */`
in vec3 vE, vI; in vec4 vC; in vec2 vU; flat in vec4 vL, vM; flat in vec3 vX, vY, vZ; flat in vec2 vNear; /* x: is this eye drawn twice, y: how much of the picture of its surroundings counts */ uniform vec3 uLightDir, uSunCol; uniform sampler2D tEnv, tSeen; uniform mat3 uSeenM; float pxEye = 0.01;
vec3 sky(vec3 d, float blur) { float el = asin(clamp(d.y, -1.0, 1.0)); vec3 c = textureLod(tEnv, vec2(atan(d.z, d.x) / (2.0 * PI), el / PI + 0.5), blur).rgb; return d.y < 0.0 ? mix(c, vec3(lum(c)) * vec3(0.30, 0.29, 0.27), smoothstep(0.0, -0.12, d.y)) : c; }
vec3 seen(vec3 d, float blur) { vec3 c = sky(d, blur); if (vNear.y > 0.0) { vec2 q = normalize(uSeenM * d + vec3(0.0, 0.0, 1.0)).xy; c = mix(c, textureLod(tSeen, q * 0.5 + 0.5, log2(max(pxEye * float(textureSize(tSeen, 0).x) * ${f(0.5 / EYE.bulge)}, 1e-4))).rgb * uGain * ${f(GLASS)}, vNear.y); } return c; }
vec3 sunAt(float n1) { return uLightDir.y > -0.01 && vL.z > -0.6 ? sunNear(vRel, uLightDir * 0.0003, uLightDir, 0.0004, false, vWorld + uLightDir * 0.02, uLightDir, uLightDir, n1) : vec3(0.0); }
`;
const LOOKS = SEEING + HOMELY + EYE_GLSL + /* glsl */`
vec3 eyeball(float n1, vec2 nn) {
  pxEye = 0.5 * (length(dFdx(vE.xy)) + length(dFdy(vE.xy))); 
  return eyeLight(vE, normalize(vI), vL.w, vM.x, vM.y, vL.xyz, uSunCol * sunAt(n1), mat3(vX, vY, vZ), vM.z, pxEye, nn); }
`;
// Eyes that are very near, once more after the light, in the full range of numbers (draw.js)
export const OVER_FRAG = COMMON + SHLIGHT + GAIN + `#define writeG(a, b, c, d, e, f, g)\n#define writeX(a, b, c, d, e, f)\nflat in float vFade; flat in int vPart; in vec3 vWorld; uniform float uFrameNo; uniform sampler2D tDepth; layout(location = 0) out vec4 o;` + LOOKS + /* glsl */`
void main() { ${DITHER} if (texelFetch(tDepth, ivec2(gl_FragCoord.xy), 0).r > gl_FragCoord.z * 1.0002) discard; o = vec4(eyeball(hash12(gl_FragCoord.xy + 17.0 * uFrameNo), vec2(0.5)) * dimmed(vZ), 1.0); }`;

// Its own light, worked out in the shader: goes into the picture as it is
const SHINE = /* glsl */`
void shine(vec3 light, vec3 n, float r) { light = max(light / uGain, vec3(0.0)); float m = max(max(light.r, light.g), max(light.b, 1e-5)); vec3 a = sqrt(light / m) + (r - 0.5) / 255.0; writeG(a * a, n, 0.6, 1.0, 0.0, m, 0.0); }
`;
// What is bare, from farther than an arm's length: the right colours and forms, no pores
export const SOLID_FRAG = SHLIGHT + GAIN + `flat in float vFade; flat in int vPart, vKind; uniform highp sampler2D tKind;` + SEEING + HOMELY + LIDS + SHINE + /* glsl */`
vec3 plainEye(vec3 P, vec3 I, float wide, float lid, float third, vec3 L, vec3 sun, mat3 F) {
  float r = length(P.xy), pin = mix(0.95, 2.15, wide), gap = max(lidGap(P.xy, lid), 0.0); vec3 N = normalize(vec3(P.xy, sqrt(max(CORNEA * CORNEA - r * r, 0.5)))), c = mix(texelFetch(tKind, ivec2(25, vKind), 0).rgb, texelFetch(tKind, ivec2(24, vKind), 0).rgb, smoothstep(2.0, 2.5, r)); c = mix(c, vec3(0.018, 0.010, 0.008), smoothstep(2.95, 3.35, r)); c *= smoothstep(pin - 0.05, pin + 0.10, r); float brow = 1.0 - 0.5 * smoothstep(0.4, 3.6, P.y);
  vec3 light = c * (sun * sat(L.z * 1.6 + 0.35) * 0.8 / PI + fill(F[2]) * brow); if (third > 0.0) { float u = P.x * 0.93 - P.y * 0.37 - mix(4.4, -4.6, third); light = mix(light, vec3(0.47, 0.45, 0.43) * (sun * sat(L.z) / PI + fill(F[2])), 0.7 * smoothstep(-0.05, 0.05, u)); }
  vec3 R = reflect(I, N); float fr = 0.0209 + 0.9791 * pow(1.0 - sat(-dot(I, N)), 5.0), a2 = 0.0004, spot = exp(-(1.0 - dot(R, normalize(L))) / a2) / (2.0 * PI * a2), open = smoothstep(0.05, 0.35, asin(clamp(R.z, -1.0, 1.0))); return (light * (1.0 - fr) + seen(F * R, 0.0) * fr * open + sun * spot * fr * open) * smoothstep(-0.02, 0.35, gap); }
void main() {
  ${DITHER}
  float n1 = hash12(gl_FragCoord.xy + 17.0 * uFrameNo), n2 = hash12(gl_FragCoord.yx + 31.0 * uFrameNo + 5.0); if (vPart == ${PART.ball}) { if (vNear.x > 0.5) writeG(vec3(0.0), -uLightDir, 1.0, 0.0, 0.0, 0.0, 0.0); else { pxEye = 0.5 * (length(dFdx(vE.xy)) + length(dFdy(vE.xy))); shine(plainEye(vE, normalize(vI), vL.w, vM.x, vM.y, vL.xyz, uSunCol * sunAt(n1), mat3(vX, vY, vZ)) * dimmed(vZ), -uLightDir, n2); } return; }
  vec3 n = normalize(vN), c = vC.rgb; if (dot(n, vRel) > 0.0 && vPart != ${PART.lid}) { if (vPart == ${PART.skin} && c.g > c.r) c *= 0.5; /* where the neck of a parrot is folded: what falls on the other side comes through */ else { n = -n; if (vPart == ${PART.skin}) c *= 0.1; /* into the hollow behind the beak */ } } float rough = 0.62, ao = vC.a; bool first = vC.a > 0.5; uint round_ = 12u;
  if (vPart == ${PART.lid}) { if (vC.a > 0.5) { float r = length(vI.xy); if (r - EDGE - (r - EDGE) / max(vU.y, 0.05) + 1.1 > 0.30 + lidPull(vI.xy, lidFar(r, vU.y), vM.x)) discard; float roll = smoothstep(4.05, 4.40, r); c = mix(vec3(0.030, 0.025, 0.026), vKind > 0 ? c : mix(vec3(0.200, 0.186, 0.190), vec3(0.630, 0.598, 0.545), roll), smoothstep(EDGE + 0.10, EDGE + 0.24, r)); ao = mix(0.6, 0.90, roll) * mix(1.0, 0.45, smoothstep(0.90, 1.0, vU.y)); rough = mix(0.28, 0.45, roll); } }
  else if (vKind > 0 && (vPart == ${PART.horn} || vPart == ${PART.leg} || vPart == ${PART.toe})) { bool horn = vPart == ${PART.horn}; round_ = horn ? 6u : 9u; ao = horn ? 0.95 * mix(0.55, 1.0, smoothstep(-0.02, 0.10, vU.x)) : 0.9; rough = horn ? 0.40 : 0.52; } // other birds than the parrot: the colours their builder gave them
  else if (vPart == ${PART.horn}) { float s = vU.x; round_ = 6u; c = mix(vec3(0.465, 0.285, 0.220), vec3(0.518, 0.346, 0.261), smoothstep(0.05, 0.42, s)); c = mix(c, vec3(0.135, 0.108, 0.094), 0.78 * smoothstep(0.80, 0.97, s) * (first ? 1.0 : 0.6)); if (!first) c = mix(c, c * vec3(0.46, 0.38, 0.36), smoothstep(0.17, -0.04, s - mix(0.08, 0.56, pow(sat(sin(3.14159 * vU.y)), 0.8)))); /* where it comes out of the cheek, as in horn.js */ else c = mix(c, vec3(0.500, 0.345, 0.270), smoothstep(0.13, 0.10, s)); ao = 0.95 * mix(0.40, 1.0, smoothstep(-0.02, 0.32, s)); rough = 0.34; }
  else if (vPart == ${PART.leg} || vPart == ${PART.toe}) { round_ = 9u; if (first) { c = mix(vec3(0.166, 0.152, 0.126), vec3(0.212, 0.170, 0.136), vPart == ${PART.toe} ? smoothstep(0.05, -0.6, sin(vU.y * 2.0 * PI)) : 0.0); ao = 0.9; rough = 0.52; } else { c = mix(vec3(0.115, 0.090, 0.074), vec3(0.034, 0.028, 0.026), smoothstep(0.0, 0.60, vU.x)); ao = 1.0; rough = 0.33; } }
  else { float o = vPart == ${PART.mouth} ? 0.3 : 0.8; if (vPart == ${PART.mouth}) { ao = 0.35; rough = 0.35; } give(c, n, n, rough, 8.0, pack8(n, vec2(n1, n2)) | 15u << 16 | uint(sat(o * ao) * 14.0 + n2) << 20, ao, vec3(0.0), vec3(0.0), n1); return; }
  give(c, n, n, rough, 4.0, pack8(n, vec2(n1, n2)) | round_ << 16 | 15u << 20, ao, vec3(0.0), vec3(0.0), n1);
}`;
// The same from less than an arm's length: every wrinkle, scale and scratch (eye.js, horn.js). Its shader is built only when somebody comes that near or asks for it.
export const FINE_FRAG = SHLIGHT + GAIN + `flat in float vFade; flat in int vPart;` + LOOKS + HORN_GLSL + SHINE + /* glsl */`void main() {
  ${DITHER}
  float n1 = hash12(gl_FragCoord.xy + 17.0 * uFrameNo), n2 = hash12(gl_FragCoord.yx + 31.0 * uFrameNo + 5.0); if (vPart == ${PART.ball}) { if (vNear.x > 0.5) writeG(vec3(0.0), -uLightDir, 1.0, 0.0, 0.0, 0.0, 0.0); else shine(eyeball(n1, vec2(n1, n2)) * dimmed(vZ), -uLightDir, n2); return; }
  vec3 n = normalize(vN), broadN = n, c = vC.rgb; if (dot(n, vRel) > 0.0 && vPart != ${PART.lid}) { if (vPart == ${PART.skin} && c.g > c.r) c *= 0.5; else { n = -n; broadN = n; if (vPart == ${PART.skin}) c *= 0.1; } } float rough = 0.6, ao = vC.a, occ = 1.0; vec3 X = dFdx(vRel), Y = dFdy(vRel);
  if (vPart == ${PART.lid}) { // bare skin, see eye.js. The engine lets light go about in it as in any skin.
    if (vC.a < 0.5) { give(c, n, broadN, 0.42, 4.0, pack8(broadN, vec2(n1, n2)) | 6u << 16 | 15u << 20, 0.8, vec3(0.0), vec3(0.0), n1); return; } /* a bristle */
    float px = 0.5 * (length(dFdx(vI.xy)) + length(dFdy(vI.xy))), v = vU.y, shut = vM.x, r = length(vI.xy), far = lidFar(r, v), s = atan(vI.y, vI.x) * 0.15915494 + 0.5, over = r - far + 1.1; if (r > ROLL && over > 0.10 + (0.16 + 0.50 * smoothstep(0.2, 1.0, -vI.y / r)) * ringNoise(s, 1.0, 40.0) + 0.14 * ringNoise(s, 5.0, 150.0) + lidPull(vI.xy, far, shut)) discard; /* it ends in little lobes between the first feathers */
    Skin k = lidSkin(vI.xy, vE.xy, far, shut, vM.z, max(px, 0.0005), max(0.5 * (length(dFdx(vE.xy)) + length(dFdy(vE.xy))), 0.0005)); float g = lidGo(vI.xy, far, shut), a = (lidGo(vI.xy + vec2(0.01, 0.0), far, shut) - g) / 0.01, b = max(1.0 + (lidGo(vI.xy + vec2(0.0, 0.01), far, shut) - g) / 0.01, 0.15); vec2 l = vec2(k.slope.x - k.slope.y * a / b, k.slope.y / b) * min(b, 1.0); /* drawn out its folds are flatter, pressed together not steeper */ l = l / (1.0 + 0.6 * length(l)) + k.lean; n = normalize(n - (vX * l.x + vY * l.y)); ao = k.ao * mix(1.0, 0.45, smoothstep(0.90, 1.0, v));
    give(k.c, n, broadN, k.rough, 4.0, pack8(broadN, vec2(n1, n2)) | uint(mix(12.0, 9.0, shut)) << 16 | uint(mix(15.0, 9.0 + 2.0 * n2, shut * k.flesh)) << 20, ao, vec3(0.0), vec3(0.0), n1); return; }
  if (vPart == ${PART.horn} || vPart == ${PART.leg} || vPart == ${PART.toe}) { // horn and scales, see horn.js. Light goes about in them as in skin.
    float px = 500.0 * (length(X) + length(Y)); vec2 q; Skin k; uint round_ = 6u; bool first = vC.a > 0.5;
    if (vPart == ${PART.horn}) { q = vec2(vU.x * (first ? ${f(BEAKS.long)} : ${f(BEAKS.low[0])}), (vU.y - 0.5) * (first ? ${f(BEAKS.round)} : ${f(BEAKS.low[1])}) * mix(0.3, 1.0, smoothstep(1.0, 0.72, vU.x))); k = beak(q, vU.x, vU.y, first, vM.z, max(px, 0.0008)); }
    else { float seed = fract(vM.z * 5.7 + vM.w * 0.31); round_ = 9u; if (first) { q = vec2(vU.x * 64.0, vU.y * (vPart == ${PART.toe} ? 9.6 : 13.0)); k = foot(q, vPart == ${PART.toe} ? sin(vU.y * 2.0 * PI) : -2.0, max(px, 0.002), seed); } else { q = vec2(vU.x * 9.0, vU.y * 4.2); k = claw(q, vU.x, max(px, 0.001), seed); } }
    n = perturb(n, vRel, q, normalize(vec3(-k.slope, 1.0))); give(k.c, n, broadN, k.rough, 4.0, pack8(broadN, vec2(n1, n2)) | round_ << 16 | uint(sat(k.flesh) * 14.0 + min(n2, 0.999)) << 20, k.ao, vec3(0.0), vec3(0.0), n1); return; }
  if (vPart == ${PART.mouth}) { ao = 0.35; rough = 0.35; occ = 0.3; } else { rough = 0.62; occ = 0.8; }
  give(c, n, broadN, rough, 8.0, pack8(broadN, vec2(n1, n2)) | uint(15.0) << 16 | uint(sat(occ * ao) * 14.0 + n2) << 20, ao, vec3(0.0), vec3(0.0), n1);
}`;
