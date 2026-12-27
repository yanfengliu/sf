// The shaders of the dogs: bones and turning heads in the vertex stage, coat and hair in the other.
// Hair is drawn as a stack of thin layers over the skin (shells). In each layer only the hairs that are long enough are left, so the outline of a dog is soft; farther away the skin is moved out to where most of the hair ends.
import { FLAG } from '../../../engine/materials.js';
import { DRAW_ID } from '../../../engine/batch.js';
import { B, FUR_MAX, GAZE, OPEN, PART } from './shape.js';
export const TEXELS = 9, COAT = 11;
export const VERT = /* glsl */`precision highp int; precision highp usampler2D;
in vec3 position; in vec4 aN; in uvec4 aB; in vec4 aW, aM, aC, aE, aD; uniform highp sampler2D tDog, tPose, tBind;${DRAW_ID}
flat out ivec4 vK; flat out float vFade; out vec4 vM;
#ifndef SHADOW
out vec3 vP, vT, vB, vTw; out vec4 vC, vE; out vec2 vD;
#endif
bool FAR = false; // a dog of a few pixels: two bones are enough for a point, and that it moves its legs counts for nothing in the motion vectors
vec3 turn(vec4 q, vec3 v) { return v + 2.0 * cross(q.xyz, cross(q.xyz, v) + q.w * v); }
void bone(int b, vec4 a, vec4 s, out vec4 q, out vec3 J) {
  int c = b * 2; q = texelFetch(tPose, ivec2(c, int(a.x)), 0); J = texelFetch(tPose, ivec2(c + 1, int(a.x)), 0).xyz; if (a.z > 0.0) { vec4 r = texelFetch(tPose, ivec2(c, int(a.y)), 0); q = mix(q, dot(q, r) < 0.0 ? -r : r, a.z); J = mix(J, texelFetch(tPose, ivec2(c + 1, int(a.y)), 0).xyz, a.z); }
  if (s.w > 0.0) { vec4 r = texelFetch(tPose, ivec2(c, int(s.x)), 0), r1 = texelFetch(tPose, ivec2(c, int(s.y)), 0); r = mix(r, dot(r, r1) < 0.0 ? -r1 : r1, s.z); q = mix(q, dot(q, r) < 0.0 ? -r : r, s.w); J = mix(J, mix(texelFetch(tPose, ivec2(c + 1, int(s.x)), 0).xyz, texelFetch(tPose, ivec2(c + 1, int(s.y)), 0).xyz, s.z), s.w); }
  q = normalize(q); }
void about(inout vec3 p, inout vec3 n, inout vec3 t, vec3 c, float a) { float s = sin(a), k = cos(a); p -= c; p = vec3(k * p.x + s * p.z, p.y, k * p.z - s * p.x) + c; n = vec3(k * n.x + s * n.z, n.y, k * n.z - s * n.x); t = vec3(k * t.x + s * t.z, t.y, k * t.z - s * t.x); }
// A point of the body at one moment. a, s: the pictures of the movement and of the one it comes from; look, wag, time: head, tail, clock.
void body(int kind, vec3 p, vec3 n, vec3 t, vec4 a, vec4 s, float look, float wag, float time, float pant, float seed, out vec3 P, out vec3 N, out vec3 T) {
  P = N = T = vec3(0.0); float air = 0.0, w[3]; w[0] = aW.x; w[1] = aW.y; w[2] = 1.0 - aW.x - aW.y; vec4 q; vec3 J; if (FAR) { float sum = 0.0; for (int i = 0; i < 3; i++) { if (w[i] < 0.2) w[i] = 0.0; sum += w[i]; } for (int i = 0; i < 3; i++) w[i] /= sum; }
  for (int i = 0; i < 3; i++) { if (w[i] < 0.004) continue; int b = int(aB[i]); bone(b, a, s, q, J); P += w[i] * (J + turn(q, p - texelFetch(tBind, ivec2(b, kind), 0).xyz)); N += w[i] * turn(q, n); T += w[i] * turn(q, t); if (b == ${B.loin} || b == ${B.chest}) air += w[i]; }
  N = normalize(N); T = normalize(T + vec3(0.0, -0.9 * smoothstep(0.018, 0.05, aM.x * ${FUR_MAX}) * (1.0 - aD.w), 0.0)); /* long hair hangs down */ if (air > 0.0) P += N * air * texelFetch(tBind, ivec2(33, kind), 0).w * (0.012 * sin(time * 2.1 + seed * 40.0) * (1.0 - pant) + 0.008 * pant * sin(time * 17.0 + seed * 40.0));
  if (aD.x > 0.0 && look != 0.0) { bone(${B.head}, a, s, q, J); about(P, N, T, J, look * 0.62 * aD.y); bone(${B.neck1}, a, s, q, J); about(P, N, T, J, look * 0.55 * aD.x); }
  if (aD.w > 0.0 && wag != 0.0) { bone(${B.tail}, a, s, q, J); about(P, N, T, J, wag * 0.75 * sin(time * 14.0 + seed * 40.0 - aD.w * 1.3) * (0.35 + 0.65 * aD.w)); } }
void main() {
  uint e = listed(); int id = int(e & 0x3FFu), sh = int(e >> 10 & 31u), all0 = int(e >> 15 & 31u), all = all0 >= 30 ? 0 : all0;  vec4 d0 = texelFetch(tDog, ivec2(0, id), 0), d1 = texelFetch(tDog, ivec2(1, id), 0), d2 = texelFetch(tDog, ivec2(2, id), 0), d3 = texelFetch(tDog, ivec2(3, id), 0), d4 = texelFetch(tDog, ivec2(4, id), 0), d6 = texelFetch(tDog, ivec2(6, id), 0), d7 = texelFetch(tDog, ivec2(7, id), 0), d8 = texelFetch(tDog, ivec2(8, id), 0);
  int kind = int(d8.x), part = int(aW.w * 255.0 + 0.5), wear = int(d8.z); float size = d2.w, h = all == 0 ? 0.55 : float(sh) / float(all); vK = ivec4(id, part, sh | all << 8, kind); vFade = fadeOf(e); vM = vec4(aM.xy, aM.w, h);
  if (part > 0 && sh > 0 || (part == ${PART.BAND} || part == ${PART.TAG}) && (wear < 0 || wear > 7) || part == ${PART.HARNESS} && wear < 8) { gl_Position = vec4(2.0, 2.0, 2.0, 0.0); return; }
  if (all0 >= 30) FAR = true; if (all0 == 30) d2.z = d3.z = 0.0; // the farthest go from picture to picture
  vec3 p = position, n = octDec(aN.xy), t = part == ${PART.TONGUE} ? vec3(0.0, 0.0, 1.0) : octDec(aN.zw), c = texelFetch(tBind, ivec2(30, kind), 0).xyz, bp = p; float pant = d6.z, jaw = part > 0 && part != ${PART.TONGUE} && part != ${PART.TOOTH} ? 0.0 : aM.z;
  if (part == ${PART.TONGUE}) p += (aC.xyz * 2.0 - 1.0) * 0.25 * pant * (0.94 + 0.06 * sin(uTime * 17.0 + d7.w * 40.0)) * texelFetch(tBind, ivec2(34, kind), 0).y;
  if (jaw > 0.0) { float a = -${OPEN} * jaw * (1.0 - pant * (0.85 + 0.15 * sin(uTime * 17.0 + d7.w * 40.0))), s = sin(a), k = cos(a); p.yz -= c.yz; p.yz = vec2(k * p.y - s * p.z, s * p.y + k * p.z) + c.yz; n.yz = vec2(k * n.y - s * n.z, s * n.y + k * n.z); }
  vec3 P, N, T, P0, N0, T0; body(kind, p, n, t, d2, d3, d6.x, d7.x, uTime, pant, d7.w, P, N, T);
#ifndef SHADOW
  if (FAR) { P0 = P; N0 = N; T0 = T; } else { vec4 a0 = texelFetch(tDog, ivec2(4, id), 0), s0 = texelFetch(tDog, ivec2(5, id), 0); body(kind, p, n, t, vec4(a0.xyz, 0.0), s0, d6.y, d7.y, uPrevTime, pant, d7.w, P0, N0, T0); }
#endif
  float len = part == 0 ? aM.x * ${FUR_MAX} * h : 0.0; if (len > 0.0 && wear >= 0 && wear < 8 && aD.y < 0.9) { float c = abs(dot(position - texelFetch(tBind, ivec2(35, kind), 0).xyz, texelFetch(tBind, ivec2(36, kind), 0).xyz)); len *= mix(0.30, 1.0, smoothstep(0.012, 0.045, c)); } /* a collar presses the hair down */ vec3 off = normalize(N + T * (0.55 + 0.9 * h)) * len; P = (P + off) * size;
  float cp = cos(d4.w), sp = sin(d4.w), cy = cos(d0.w), sy = sin(d0.w); P.yz = vec2(P.y * cp + P.z * sp, P.z * cp - P.y * sp); N.yz = vec2(N.y * cp + N.z * sp, N.z * cp - N.y * sp); T.yz = vec2(T.y * cp + T.z * sp, T.z * cp - T.y * sp); mat3 Y = mat3(cy, 0.0, -sy, 0.0, 1.0, 0.0, sy, 0.0, cy); vec3 w1 = d0.xyz + Y * P, w0 = w1;
#ifndef SHADOW
  P0 = (P0 + normalize(N0 + T0 * (0.55 + 0.9 * h)) * len) * size; cp = cos(d7.z); sp = sin(d7.z); P0.yz = vec2(P0.y * cp + P0.z * sp, P0.z * cp - P0.y * sp); cy = cos(d1.w); sy = sin(d1.w); w0 = d1.xyz + mat3(cy, 0.0, -sy, 0.0, 1.0, 0.0, sy, 0.0, cy) * P0;
  vP = bp; vT = t; vB = cross(octDec(aN.xy), t); vTw = Y * T; vC = aC; vE = aE; vD = aD.zw;
#endif
  emit(w1, w0, Y * N); }`;

export const SHADE = /* glsl */`precision highp int; flat in ivec4 vK; flat in float vFade; in vec4 vM; out vec4 o; void main() { if (vFade < 0.999 && fract(52.9829189 * fract(dot(floor(gl_FragCoord.xy), vec2(0.06711056, 0.00583715)))) > vFade) discard; o = vec4(1.0); }`;

export const FRAG = /* glsl */`precision highp int; flat in ivec4 vK; flat in float vFade; in vec4 vM, vC, vE; in vec3 vP, vT, vB, vTw; in vec2 vD; uniform highp sampler2D tDog, tBind, tCoat; uniform highp sampler3D tFur;
vec4 coat(int i, int row) { return texelFetch(tCoat, ivec2(i, row), 0); }
vec3 hue(int i) { return mod(float(i), 8.0) < 0.5 ? vec3(0.42, 0.020, 0.022) : i == 1 ? vec3(0.020, 0.055, 0.26) : i == 2 ? vec3(0.018, 0.018, 0.020) : i == 3 ? vec3(0.16, 0.070, 0.028) : i == 4 ? vec3(0.010, 0.17, 0.16) : i == 5 ? vec3(0.62, 0.17, 0.012) : i == 6 ? vec3(0.34, 0.03, 0.15) : vec3(0.05, 0.14, 0.035); }
float grain(vec3 p, float lod) { return textureLod(tFur, p, lod).r; }
// Hair along its direction: the noise is smeared five times along the way it lies.
float hairs(vec3 p, vec3 t, float f, float lod) { p *= f; t *= 0.030; return 0.5 + 2.3 * ((grain(p - 2.0 * t, lod) + grain(p - t, lod) + grain(p, lod) + grain(p + t, lod) + grain(p + 2.0 * t, lod)) * 0.2 - 0.5); }
float cover(vec4 a, vec4 b, vec4 c, float rough_, float soft) { return smoothstep(0.5 - soft, 0.5 + soft, dot(a, vC) + dot(b, vE) + c.x * smoothstep(0.6, 0.85, vD.y) + c.y * vD.x + c.z + rough_); }
void fur(vec3 c, vec3 N, vec3 T, float rough, float thin, float lift, float sf, float ao, vec2 r) {
  vec3 X = normalize(abs(N.y) < 0.9 ? vec3(N.z, 0.0, -N.x) : vec3(0.0, -N.z, N.y)), Y = cross(N, X); T -= N * dot(N, T); float an = atan(dot(T, Y), dot(T, X)) / (2.0 * PI);
  writeX(c, N, rough, ${FLAG.HAIR}.0, uint(floor(fract(an + 1.0) * 255.0 + r.x)) & 255u | uint(thin * 15.0 + 0.5) << 8 | uint(clamp(sat(lift * 0.5) * 15.0 + r.y, 0.0, 15.0)) << 12 | uint(sat(sf) * 255.0) << 16, ao); }
void main() {
  float nz = fract(ign(gl_FragCoord.xy, 0.0) + 0.618034 * uFrameNo * uFrameNo), n2 = fract(nz * 7.31 + 0.37); if (abs(vFade) < 0.999) { float n = fract(52.9829189 * fract(dot(gl_FragCoord.xy + 5.588238 * uFrameNo, vec2(0.06711056, 0.00583715)))); if (vFade > 0.0 ? n > vFade : n < -vFade) discard; }
  vec2 rn = vec2(nz, n2); int part = vK.y, sh = vK.z & 255, all = vK.z >> 8, kind = vK.w; vec4 d7 = texelFetch(tDog, ivec2(7, vK.x), 0), d8 = texelFetch(tDog, ivec2(8, vK.x), 0); int row = int(d8.y), wear = int(d8.z); vec3 N = normalize(vN), T = normalize(vTw); vec4 eye = texelFetch(tBind, ivec2(31, kind), 0), nose = texelFetch(tBind, ivec2(32, kind), 0), hd = texelFetch(tBind, ivec2(33, kind), 0); vec3 q = vec3(abs(vP.x), vP.yz);
  float px = max(length(dFdx(vP)), length(dFdy(vP)));
  if (part == ${PART.EYE}) { vec3 d = normalize(q - eye.xyz), g = normalize(vec3(${GAZE.join()})); float a = acos(clamp(dot(d, g), -1.0, 1.0)), w = max(fwidth(a), 0.02); vec3 iris = coat(10, row).rgb; float ray = grain(vec3(atan(d.y, d.x) * 0.10, a * 0.02, 0.3), 0.0); vec3 c = mix(iris * (0.9 + 1.4 * ray) * mix(1.3, 0.6, smoothstep(0.60, 1.05, a)), vec3(0.006), smoothstep(0.42 + w, 0.42 - w, a)); c = mix(c, vec3(0.012, 0.009, 0.008), smoothstep(1.02 - w, 1.16 + w, a)); vec3 v = N; uvec2 en = uvec2(clamp(octEnc(v) * 0.5 + 0.5, 0.0, 1.0) * 255.0 + 0.5); writeX(c, N, 0.07, ${FLAG.EYE}.0, en.x | en.y << 8 | 13u << 16 | 11u << 20, 0.85); return; }
  if (part == ${PART.TONGUE}) { writeX(vec3(0.46, 0.13, 0.13) * (0.8 + 0.4 * grain(vP * 40.0, 0.0)), N, 0.36, ${FLAG.SKIN}.0, pack8(N, rn) | 5u << 16 | 6u << 20, 0.8); return; }
  if (part == ${PART.TOOTH}) { writeG(vec3(0.66, 0.60, 0.48), N, 0.3, 0.0, 0.0, 0.0, 0.7); return; }
  if (part == ${PART.NAIL}) { vec3 c = coat(9, row).rgb; writeG(mix(vec3(0.035, 0.030, 0.027), vec3(0.30, 0.24, 0.19), step(0.05, lum(c))), N, 0.42, 0.0, 0.0, 0.0, 0.9); return; }
  if (part == ${PART.TAG}) { writeG(vec3(0.72, 0.66, 0.52), N, 0.30, 1.0, 0.0, 0.0, 1.0); return; }
  if (part >= ${PART.BAND}) { vec3 c = hue(wear & 7); bool hide = wear == 3; float v = vC.x, u = vP.x * 1.0 + vP.z * 0.7, w = hide ? 0.0 : 0.5 + 0.5 * sin(u * 3200.0) * sin(v * 60.0), near = sat(1.0 - px / 0.0007), hem = smoothstep(0.13, 0.10, abs(abs(v - 0.5) - 0.36)); c *= 1.0 - 0.35 * w * near - 0.25 * hem * near; if (part == ${PART.BAND} && !hide && abs(vP.x + 0.35 * eye.w * 6.0) < eye.w * 0.9 && vP.y > 0.0 && N.y > 0.2) { writeG(vec3(0.03), N, 0.35, 0.0, 0.0, 0.0, 1.0); return; } writeG(c, N, hide ? 0.42 : 0.78, 0.0, hide ? 0.0 : ${FLAG.CLOTH}.0, 0.0, 0.9); return; }
  // ---- hair
  vec4 k0 = coat(0, row), k1 = coat(1, row), k2 = coat(2, row), k9 = coat(9, row); float len = vM.x * ${FUR_MAX}, h = sh > 0 ? vM.w : 0.0, curl = hd.z, longish = smoothstep(0.008, 0.03, len), seed = d7.w * 13.7; vec3 t = normalize(vT), b = normalize(vB), ps = vP + vec3(seed);
  float width = mix(0.00055, 0.0011, longish), f = 1.0 / (64.0 * width), lod = max(0.0, log2(px / width) + 0.3), seen = sat(1.6 - lod * 0.62), f2 = f * 0.21, lod2 = max(0.0, lod - 2.25), seen2 = sat(1.6 - lod2 * 0.62); // two sizes: single hairs, and the locks they gather in
  float knot = 0.5; vec2 kg = vec2(0.0); if (curl > 0.0) { vec3 u = vP * 1.6 + 0.37; knot = grain(u, 0.0); kg = vec2(grain(u + t * 0.008, 0.0), grain(u + b * 0.008, 0.0)) - knot; } // curls: knobs of one to two centimetres
  if (curl > 0.0) { vec3 u = vP * 38.0; vec3 wv = vec3(grain(u * 0.05, 0.0), grain(u * 0.05 + 0.31, 0.0), grain(u * 0.05 + 0.67, 0.0)) - 0.5; t = normalize(t + curl * 3.4 * (wv - t * dot(wv, t))); b = normalize(cross(cross(b, t), t) + 1e-4); }
  vec3 pt = vP - t * h * len * 0.9; float fine = hairs(pt, t, f, lod), lock = hairs(pt + 0.137, t, f2, lod2);
  if (sh > 0) { if (len < 0.0012) discard; float tuft = 0.5; if (longish > 0.0) { vec3 u = pt * f * 0.055 + 0.61, d = t * 0.05; tuft = 0.5 + 1.9 * ((grain(u - d, 0.0) + grain(u, 0.0) + grain(u + d, 0.0)) / 3.0 - 0.5); tuft = mix(tuft, 0.5 + 1.5 * (knot - 0.5), sat(curl)); }
    float v = 0.5 + (fine - 0.5) * 0.60 * sat(1.3 - lod * 0.9) + (lock - 0.5) * (0.30 + 0.35 * longish) * seen2 + (tuft - 0.5) * 0.55 * longish + (nz - 0.5) * (0.14 + 0.40 * sat(lod * 0.9 - 0.3) * (1.0 - 0.75 * longish * seen2)); if (v < 0.10 + 0.86 * h) discard; } /* the farther out, the fewer hairs reach that far. They end in tufts, which are seen when single hairs are too thin for it */
  float torn = grain(ps * 0.75, 0.0) - 0.5, big = grain(ps * 0.16 + 0.4, 0.0) - 0.5, mid = grain(ps * 0.36 + 0.2, 0.0) - 0.5, edge = (0.55 * torn + 0.35 * (lock - 0.5) * seen2) * 0.8; vec3 c = k0.rgb; float how = k0.w, m2 = 0.0;
  if (coat(5, row).w > 0.5) { if (how == 1.0) { float s = grain(vec3(vP.x * 0.9 + vP.y * 0.7, vP.y * 0.5, vP.z * 4.6 + vP.y * 1.6 + mid * 0.35) + seed, 0.0); m2 = cover(coat(3, row), coat(4, row), coat(5, row), (s - 0.5) * 2.2 + edge * 0.5, 0.14); } else if (how == 2.0) m2 = cover(coat(3, row), coat(4, row), coat(5, row), (big * 1.6 + mid * 1.5 + torn * 0.9), 0.05); else if (how == 3.0) m2 = cover(coat(3, row), coat(4, row), coat(5, row), big * 1.5 + mid * 0.5 + edge * 0.4, 0.07); else m2 = cover(coat(3, row), coat(4, row), coat(5, row), edge, 0.22); c = mix(c, k1.rgb, m2); }
  if (how == 4.0) { float tip = sat(0.5 + (lock - 0.5) * 1.1 * seen2 + (fine - 0.5) * 0.5 * seen + 0.25 * (h - 0.4)); c = mix(c, min(c, k0.rgb * 0.75), sat(k1.w * smoothstep(0.35, 0.95, tip) * vE.w * 1.2)); }
  float pale = 0.0; if (coat(8, row).w > 0.5) { pale = cover(coat(6, row), coat(7, row), coat(8, row), edge * 0.8 + mid * 0.35, 0.10); c = mix(c, k2.rgb, pale); }
  // skin that shows: nose, rims of the eyes, lips, the inside of the mouth and of the ears, pads
  vec3 nq = q - nose.xyz; nq.yz = vec2(nq.y * hd.x + nq.z * hd.y, nq.z * hd.x - nq.y * hd.y); float R = nose.w, wide = length(nq / vec3(R * 1.15, R * 0.86, R * 1.15)), er = distance(q, eye.xyz) / eye.w, isNose = smoothstep(1.12, 0.98, wide), rim = 0.0, bare = vM.y; if (er < 1.7) { vec3 d = (q - eye.xyz) / eye.w, g = normalize(vec3(${GAZE.join()})), s = normalize(vec3(g.z, 0.0, -g.x)), u = cross(g, s); float a = dot(d, s), b1 = dot(d, u) + a * 0.16; rim = step(0.0, dot(d, g)) * smoothstep(1.24, 1.08, length(vec2(a / 0.98, b1 / 0.60))); } float shade = mix(1.0, vM.z, 0.9);
  if (isNose > 0.02 || rim > 0.02 || bare > 0.02) { float skin = max(max(isNose, rim), smoothstep(0.25, 0.6, bare)); if (skin > 0.5 || nz < skin * 2.0) { if (sh > 0 && h > 0.2) discard; vec2 no = nq.xy / R; float hole = isNose * step(-0.35 * R, nq.z) * max(max(smoothstep(1.15, 0.80, length((no - vec2(0.50, -0.08)) / vec2(0.27, 0.30))), smoothstep(1.2, 0.7, length((no - vec2(0.80, -0.26 + 0.25 * (no.x - 0.8))) / vec2(0.32, 0.10)))), smoothstep(0.075, 0.025, no.x) * step(no.y, 0.0) * 0.8); vec3 s = k9.rgb * mix(1.0, 2.4, isNose); float inside = smoothstep(0.55, 0.9, bare) * (1.0 - isNose) * (1.0 - rim) * smoothstep(1.35, 1.8, wide), ear = vD.x * (1.0 - isNose) * (1.0 - rim); s = mix(s, vec3(0.20, 0.060, 0.055), inside * (1.0 - vD.x) * step(0.2, vC.z)); s = mix(s, mix(c, vec3(0.34, 0.19, 0.155), 0.50), ear); float bump = grain(vP * 26.0, max(0.0, log2(px / 0.0006))); vec3 Nn = normalize(N + (bump - 0.5) * 0.7 * isNose * normalize(cross(N, T))); s *= 1.0 - 0.92 * hole; writeG(s * (0.85 + 0.3 * bump), Nn, mix(ear > 0.3 ? 0.75 : 0.48, 0.40, isNose) + 0.5 * hole, 0.0, 0.0, 0.0, shade * (1.0 - 0.8 * hole)); return; } }
  float deep = all > 0 ? mix(0.50, 1.0, sat(h * 1.25 + 0.1)) : 0.90, lift = mix(1.0, 0.55 + 0.9 * sat(fine), seen * 0.6) * mix(1.0, 0.6 + 0.8 * sat(lock), seen2 * (0.35 + 0.4 * longish)); if (all > 0) lift *= mix(0.72, 1.08, h); c *= mix(0.86, 1.14, sat(lift * 0.5)) * (1.0 + 0.16 * mid) * (1.0 - 0.24 * vD.x) * mix(1.0, 0.66 + 0.60 * knot, sat(curl));
  float g1 = hairs(pt + b * width * 1.2, t, f, lod) - fine, g2 = hairs(pt + 0.137 + b * width * 5.0, t, f2, lod2) - lock; vec3 Bw = normalize(cross(N, T)); vec3 Nf = normalize(N - Bw * (g1 * 0.45 * seen + g2 * (0.35 + 0.45 * longish) * seen2) - (normalize(T - N * dot(N, T)) * kg.x + Bw * kg.y) * 4.0 * curl); if (dot(Nf, uCam - vWorld) < 0.0) Nf = normalize(Nf + normalize(uCam - vWorld) * 0.3);
  fur(c, Nf, T + Bw * (g2 * 0.5), mix(0.42, 0.62, longish), sh > 0 ? 0.35 + 0.5 * h : 0.25, lift, 0.5 + (fine - 0.5) * 0.4 * seen, shade * deep, rn); }`;
