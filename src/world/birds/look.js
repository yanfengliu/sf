// How birds look: the shaders. Two materials, each with a twin for shadows: feathers (VANE_VERT, VANE_FRAG) and what is bare (SOLID_VERT, SOLID_FRAG: eyes, beak, feet, the core under the plumage, whole birds in the distance).
// A bird is one row of tBird: HEAD texels about it, then its joints now, then its joints in the picture before (rig.js, TEXELS). A feather is ROW texels of tPlume (shape.js). tKind: measurements of each kind (draw.js, `kindRow`).
// Everything is worked out as seen from the camera (small numbers), because 32 bits hold a place 1200 m from the origin only to a tenth of a millimetre, and a barb is a third of one.
import { DRAW_ID } from '../../engine/batch.js';
import { SHADOW } from '../../engine/shadows.js';
import { SHLIGHT, GAIN } from '../../engine/common.js';
import { BODY, EYES, FLEX, LEGS, REST, TEXELS, TOES, WING, WINGS } from './rig.js';
import { ROW } from './shape.js';
import { ARM, EYE, PART } from './bare.js';

export const HEAD = 4, WIDTH = HEAD + TEXELS * 2, PER = 340 /* feathers in one row of their table */, KIND = 20;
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
out vec3 vRel;
void send(vec3 r, vec3 was, vec3 n) { vRel = r; vWorld = r + uCam; vN = n; vCur = uNow * vec4(r, 1.0); vPrv = uWas * vec4(was, 1.0); gl_Position = projectionMatrix * vec4(mat3(viewMatrix) * r, 1.0); }
#else
uniform vec4 uNearMap;
// The ordinary maps are far too coarse for a bird to shade itself with: in them it stands a little behind itself. The fine map of a picture from very near (engine/macro.js) holds every feather.
void send(vec3 r, vec3 was, vec3 n) { if (uNearMap.w > 0.5) { gl_Position = projectionMatrix * vec4(mat3(viewMatrix) * r + uNearMap.xyz, 1.0); return; } vec3 w = r + uCam; if (uBeam.w < 0.5) w -= uBeam.xyz * 0.05; gl_Position = projectionMatrix * viewMatrix * vec4(w, 1.0); }
#endif
`;
// How wide a vane is at s (0 root … 1 tip), as a share of its widest. One line for each kind of vane in shape.js, VANE: where it is widest, how wide at the root, how round the tip is.
const VANES = /* glsl */`
const vec4 FORM[8] = vec4[8](vec4(0.62, 0.42, 2.2, 0.55), vec4(0.52, 0.30, 1.9, 0.75), vec4(0.66, 0.50, 2.7, 0.50), vec4(0.34, 0.50, 2.2, 0.80), vec4(0.68, 0.52, 2.8, 0.55), vec4(0.30, 0.48, 1.8, 0.80), vec4(0.55, 0.45, 1.9, 0.65), vec4(0.45, 0.30, 1.6, 0.90));
float broad(int k, float s) { vec4 g = FORM[k]; if (s < g.x) return mix(g.y, 1.0, sin(1.5708 * max(s, 0.0) / g.x)); float t = min((s - g.x) / (1.0 - g.x), 1.0); return pow(max(1.0 - pow(t, g.z), 0.0), g.w); }
`;
const DITHER = 'float dn = fract(52.9829189 * fract(dot(gl_FragCoord.xy + 5.588238 * uFrameNo, vec2(0.06711056, 0.00583715)))); if (vFade > 0.0 ? dn > vFade : dn < -vFade) discard;', DITHER_SHADE = 'float dn = fract(52.9829189 * fract(dot(gl_FragCoord.xy, vec2(0.06711056, 0.00583715)))); if (vFade > 0.0 ? dn > vFade : dn < -vFade) discard;';

// ---- feathers
export const VANE_VERT = DRAW_ID + BIRD + VANES + /* glsl */`
in uvec2 aV; uniform highp sampler2D tPlume; out vec2 vP; flat out vec4 vC, vD;
#ifndef SHADOW
out vec3 vT; flat out vec4 vA, vB;
#endif
vec4 R0, R1, R2, R3, R5; int on, vane; float L, W, chance;
// A place on the feather, s along (0 … 1) and z across (metres, above 0 on the leading side), as the bird stands at moment w; n: out of its back, t: along it
vec3 place(int w, float s, float z, out vec3 n, out vec3 t) {
  vec4 a0 = S(0, w), a1 = S(1, w); float ruffle = a0.x, lift = floor(R5.w) / 32.0, rest = R2.y, load = 0.0, wring = 0.0, pitch = 0.0, yaw = 0.0, up = 1.0, high = 0.0; vec4 q; vec3 p;
  if (on == 0) {
    int b = int(R3.x), b1 = b & 31, b2 = b >> 5 & 31; vec3 v = R0.xyz; vec4 g = R1; if (R3.z != 0.0) { if (b2 == 6 && (vane == 2 || vane == 5)) { float h = R3.z * a1.x * 0.5; g = join(vec4(0.0, sin(h), 0.0, cos(h)), g); } else { vec4 e = S(${EYES + 1}, w); v += turn(R1, vec3(0.0, 1.0, 0.0)) * R3.z * (R0.x > 0.0 ? e.y : e.z); } }
    if (vane != 5) { if (b1 == 0) v.xy *= 1.0 + 0.010 * S(${EYES}, w).z; if (b1 < 7) v = sleek(w, v, held(b1, b2, R3.y)); } skin(b1, b2, R3.y, w, v, p, q); q = join(q, g);
    if (b > 1023) { // the neck bends under it: it lies from its root to where its tip rests on the skin
      float c = max(float(b1) + R3.y - float(b >> 10) / 400.0, 0.0); int c1 = min(int(c), 3); vec2 l = vec2(L * (1.0 - rest * rest / 6.0), -L * rest * 0.5); vec3 e, d = R0.xyz + turn(R1, vec3(l, 0.0)); vec4 qe; d = sleek(w, d, held(c1, c1 + 1, c - float(c1))); skin(c1, c1 + 1, c - float(c1), w, d, e, qe); d = turn(vec4(-q.xyz, q.w), e - p); float h = clamp(atan(d.y, d.x) - atan(l.y, l.x), -0.6, 0.9); rest -= 1.5 * h; pitch += 0.25 * h; yaw -= clamp(atan(d.z, max(d.x, 1e-5)), -0.9, 0.9); }
    if (vane == 5) { rest -= 0.30 * a1.y; load = 0.02 * a1.z; } else pitch += lift * (0.80 * ruffle * (0.75 + 0.5 * chance) + 0.35 * a1.w * step(3.0, float(b >> 5)) - 0.02 * a1.z);
  } else {
    int o = ${WING} + (on - 1) * ${WINGS}; p = joint(o, w, R1); q = fan(o, w, R3.x); float l = S(o, w).w; bool quill = vane == 3 || vane == 4; if (quill) rest *= mix(1.0, ${f(REST)}, sat(S(o + (vane == 3 ? 3 : 1), w).w)); float far = L / K(4).w; load = l * ${f(FLEX)} * (quill ? far * far * (0.75 + 0.35 * R3.x) : 0.10); wring = quill ? l * 0.30 * far : 0.0; up = R0.y < 0.0 ? -1.0 : 1.0; high = R0.y; pitch = R0.x + lift * 0.7 * ruffle * (0.75 + 0.5 * chance); yaw = R0.z - R3.z * S(o + 2, w).w; if (R3.z > 0.0) pitch += 0.4 * S(o + 2, w).w; if (up < 0.0) load = -load;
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
  R0 = texelFetch(tPlume, at, 0); R1 = texelFetch(tPlume, at + ivec2(1, 0), 0); R2 = texelFetch(tPlume, at + ivec2(2, 0), 0); R3 = texelFetch(tPlume, at + ivec2(3, 0), 0); vec4 R4 = texelFetch(tPlume, at + ivec2(4, 0), 0); R5 = texelFetch(tPlume, at + ivec2(5, 0), 0);
  int c = int(R2.w + 0.5); on = c >> 4; vane = c & 15; L = R0.w; W = abs(R2.x); chance = R3.w; float s = float(aV.y & 4095u) / 4095.0, x = float(aV.y >> 12 & 4095u) / 4095.0, step_ = 0.6 / max(float(aV.y >> 24), 1.0), flip = sign(R2.x);
  float lead = vane == 3 ? mix(0.36, 0.17, sat((R3.x - 0.53) / 0.47)) : vane == 4 ? 0.36 : vane == 5 ? mix(0.5, 0.30, sat(abs(R3.z) * 1.05)) : vane == 2 ? 0.46 : 0.5; // how much of its width lies ahead of the shaft
  float g = max(max(broad(vane, s - step_), broad(vane, s)), broad(vane, min(s + step_, 1.0))) * 1.03 + 0.02, z = mix(-2.0 * (1.0 - lead), 2.0 * lead, x) * W * g; vP = vec2(s * L, z); vC = vec4(L, W, float(vane), chance); vD = vec4(lead, R4.w, float(on), 0.0);
  vec3 n, t, m, u, now = place(0, s, z * flip, n, t);
#ifndef SHADOW
  vec2 bare_ = vec2(0.0); if (on > 0 && vane < 5) { int o = ${WING} + (on - 1) * ${WINGS}; bool hand = R3.x > 0.5; vec4 q0 = fan(o, 0, R3.x), q1 = fan(o, 0, R3.x + (hand ? 0.052 : 0.041)); vec3 c = turn(q0, vec3(0.0, 0.0, 1.0)), ax = vec3(on == 1 ? 1.0 : -1.0, 0.0, 0.0), gap = (hand ? S(o + 3, 0).xyz - S(o + 2, 0).xyz : S(o + 2, 0).xyz - S(o + 1, 0).xyz) * 0.105; float a = dot(gap, c); bare_ = vec2(a, a + L * dot(turn(q1, ax) - turn(q0, ax), c)); } // the way to the next feather, at the root and at the tip
  vT = t; float worn = sat((h2.y - fract(R5.w)) / 0.30 + 0.5); if (R5.w != floor(R5.w) && fract(R5.w) > 0.98) worn = 0.0; vD.w = vane == 5 ? mix(0.12, 1.0, sat(S(1, 0).x * 1.4)) : vane == 3 || vane == 4 ? 1.0 - sat(1.15 * max(S(${WING + 1} + (on - 1) * ${WINGS}, 0).w, S(${WING + 3} + (on - 1) * ${WINGS}, 0).w)) : worn; float tint = fract(h2.x * 7.13 + chance * 3.7) - 0.5; vA = vec4(R4.rgb * (1.0 + 0.10 * tint), bare_.x); vB = vec4(R5.rgb * (1.0 - 0.08 * tint), bare_.y);
  vec3 was = h1.xyz + size * place(1, s, z * flip, m, u);
#else
  vec3 was = now;
#endif
  send(h0.xyz + size * now, was, n);
}`;

// Where a feather ends: barb by barb, with splits. x: along the shaft, z: across.
const OUTLINE = /* glsl */`
float chance2(float a, float b) { vec3 q = fract(vec3(a, b, a) * vec3(0.1031, 0.1030, 0.0973)); q += dot(q, q.yzx + 33.33); return fract((q.x + q.y) * q.z); }
// For each kind of vane: distance between barbs in millimetres, how steeply they leave the shaft, how much they bend towards the tip, how ragged they end
const vec4 BARB[8] = vec4[8](vec4(0.34, 0.62, 1.10, 0.17), vec4(0.17, 0.55, 1.30, 0.42), vec4(0.36, 0.70, 0.70, 0.09), vec4(0.42, 1.05, 0.35, 0.035), vec4(0.42, 0.95, 0.45, 0.045), vec4(0.44, 1.10, 0.45, 0.05), vec4(0.34, 0.60, 1.20, 0.34), vec4(0.5, 0.4, 1.5, 0.6));
// How far the barbs hang loose at the rim: tight on the wings, open like hair on the body
const float LOOSE[8] = float[8](0.85, 0.90, 0.12, 0.0, 0.0, 0.0, 1.0, 1.0);
`;
export const VANE_SHADE = `flat in float vFade; in vec2 vP; flat in vec4 vC, vD;\n${VANES}${OUTLINE}\nvoid main() { ${DITHER_SHADE} float hw = 2.0 * vC.y * (vP.y > 0.0 ? vD.x : 1.0 - vD.x); if (abs(vP.y) > hw * broad(int(vC.z + 0.5), vP.x / vC.x) * 0.97) discard; }`;

export const VANE_FRAG = VANES + OUTLINE + SHLIGHT + GAIN + SHADOW + /* glsl */`
flat in float vFade; in vec3 vRel, vT; in vec2 vP; flat in vec4 vA, vB, vC, vD; uniform vec3 uLightDir, uSunCol;
void main() {
  ${DITHER}
  float L = vC.x, W = vC.y, luck = vC.w, s = vP.x / L, a = abs(vP.y), side = vP.y > 0.0 ? 1.0 : 0.0, wide = 2.0 * W * (side > 0.5 ? vD.x : 1.0 - vD.x), r = a / wide; int k = int(vC.z + 0.5); vec4 B = BARB[k]; bool quill = k >= 3 && k <= 5;
  float x0 = vP.x - a * (B.y + B.z * r), run = x0 / (B.x * 0.001) + luck * 61.0, id = floor(run), w = fract(run), px = fwidth(run), fine = 1.0 - smoothstep(0.30, 0.80, px), c1 = chance2(id, luck * 91.7 + side * 7.0), c2 = chance2(id * 0.37 + 5.0, luck * 53.1 + side * 3.0);
  float form = broad(k, clamp(s + (c1 - 0.5) * B.w * 0.35 * fine, 0.0, 1.0)) * (1.0 - B.w * c1 * mix(0.5, 1.0, fine)); if (r > form) discard; float edge = 1.0 - r / max(form, 1e-3); // 0 at the rim … 1 at the shaft
  float q = r / max(form, 1e-3), loose = LOOSE[k] * max(smoothstep(0.25, 0.95, q), 0.9 * smoothstep(0.78, 1.0, s)), hold = mix(0.96, 0.36, loose), bb = abs(w - 0.5) * 2.0; if (loose > 0.0 && fract(dn + luck * 5.0) > mix(hold, smoothstep(hold + 0.12, hold - 0.12, bb), fine)) discard; // towards the rim the barbs come apart: between them lies the next feather
  float gap = 0.0; for (int i = 0; i < 3; i++) { float h = chance2(float(i) * 3.1 + 1.0, luck * 77.0), xs = L * mix(0.22, 0.96, chance2(float(i) + 9.0, luck * 31.0)), open = W * 0.16 * h * h * smoothstep(0.15, 1.0, r / max(form, 1e-3)); if (step(0.5, chance2(float(i) + 4.0, luck * 17.0)) == side) gap = max(gap, step(abs(x0 - xs), open)); } if (gap > 0.5) discard;
  vec3 g = normalize(vN), V = normalize(vRel), t = normalize(vT - g * dot(vT, g)), z = cross(t, g); bool under = dot(g, V) > 0.0; vec3 n = under ? -g : g;
  // colour: first the feather as a whole, then its barbs
  float cover = vD.y, shown = quill ? smoothstep(-0.10, 0.25, s) : smoothstep(cover - 0.55, cover - 0.20, s), shaft = quill ? mix(0.00052, 0.00012, s) : 0.00010; vec3 c;
  if (quill) { bool top = vD.z > 0.5 || k == 5 ? !under : true; float ahead = side; c = top ? vA.rgb : vB.rgb; float dusk = k == 3 ? smoothstep(0.55, 1.0, s) : k == 5 ? smoothstep(0.80, 1.0, s) * 0.6 : 0.35 * smoothstep(0.75, 1.0, s); c = mix(c, vec3(0.022, 0.034, 0.018), dusk * (top ? 0.65 : 0.45)); if (top && ahead < 0.5) c = mix(c, vec3(0.030, 0.040, 0.020), 0.75 * smoothstep(0.35, 0.95, r)); if (!top) c = mix(c, vec3(0.055, 0.050, 0.030), 0.55 * smoothstep(0.62, 1.0, 1.0 - edge)); }
  else { float worn = vD.w, m = worn <= 0.0 ? 0.0 : worn >= 1.0 ? 1.0 : smoothstep(1.0 - worn * 0.75 - 0.14, 1.0 - worn * 0.75 + 0.14, s + 0.16 * (c1 - 0.5) - 0.10 * r); c = mix(vA.rgb, vB.rgb, m); c = mix(vec3(0.040, 0.046, 0.022), c, shown); c *= mix(k == 2 ? 1.22 : 1.06, 1.0, smoothstep(0.0, 0.12, edge)) * mix(0.84, 1.06, smoothstep(cover - 0.15, 0.92, s)); if (under) c = mix(c, vec3(0.10, 0.10, 0.075), 0.5); }
  float b = abs(w - 0.5) * 2.0, deep = quill ? 0.62 : k == 1 ? 0.45 : 0.30, line = mix(1.10, deep, smoothstep(0.38, 0.86, b)), mean = 1.10 - (1.10 - deep) * 0.38; c *= mix(1.0, line / mean * (0.90 + 0.20 * c2), fine) * mean; float rib = smoothstep(shaft * 1.6, shaft * 0.7, a); vec3 stem = quill ? (under ? vec3(0.32, 0.25, 0.14) : mix(vec3(0.040, 0.032, 0.022), c, 0.45)) : c * 0.55; c = mix(c, stem, rib * (1.0 - smoothstep(0.4, 2.5, fwidth(a) / shaft)));
  // relief: each barb a ridge, the shaft a rod
  vec3 across = normalize(t - (side > 0.5 ? z : -z) * (B.y + 2.0 * B.z * r)); n = normalize(n - across * (w - 0.5) * (quill ? 0.55 : 1.0) * fine * (under ? -1.0 : 1.0));
  float strip = mix(vA.w, vB.w, s), hid = 0.0; if (vD.z > 0.5 && k < 5) { strip = clamp(abs(strip), 0.0012, 0.03); float away = under ? vP.y + 2.0 * W * (1.0 - vD.x) * form : 2.0 * W * vD.x * form - vP.y; hid = smoothstep(strip * 0.75, strip * 1.35 + 0.0006, away); if (!under || quill) c *= 1.0 + (k == 2 ? 0.10 : 0.28) * smoothstep(0.0011, 0.0002, away); } // a wing feather lies under its neighbour: only a strip along one edge is in the open
  float ao = mix(quill ? 0.8 : k == 2 ? 0.55 : 0.66, 1.0, smoothstep(cover - 0.25, min(cover + 0.42, 0.95), s)) * mix(1.0, quill ? 0.30 : 0.62, hid) * mix(1.0, 0.80 + 0.2 * smoothstep(0.86, 0.3, b), fine); if (under && !quill) ao *= 0.6;
  vec3 broadN = under ? -g : g; float rough = quill ? 0.52 : k == 2 ? 0.70 : 0.80; float n1 = hash12(gl_FragCoord.xy + 17.0 * uFrameNo), n2 = hash12(gl_FragCoord.yx + 31.0 * uFrameNo + 5.0);
  float nl = dot(broadN, uLightDir);
  if (quill && nl < 0.0) { // the sun is behind it: what comes through
    float back_ = 2.0 * W * (1.0 - vD.x) * form + vP.y, two = vD.z > 0.5 ? smoothstep(abs(strip) * 0.8, abs(strip) * 1.2 + 0.0004, back_) * 1.0 + hid : 0.8; /* how many neighbours lie over this place */ float sh = vD.w * exp2(-1.35 * two) * (uLightDir.y > -0.01 ? sunShadow(vWorld + uLightDir * 0.05, uLightDir, uLightDir, n1) : 0.0); vec3 thru = pow(vB.rgb * 1.9, vec3(0.80)) * (1.0 - 0.6 * rib) * mix(1.0, 0.45, k == 3 ? smoothstep(0.6, 1.0, s) : 0.0) * mix(0.55, 1.0, shown) * mix(1.0, line / mean, fine * 0.7); vec3 light = (uSunCol * sh * sat(-nl * 1.05 + 0.02) + skyIrr(-broadN) * 1.4 * vD.w) * thru / PI * 0.62; vec3 amb = skyIrr(broadN) * ao; vec3 sum = c * amb + light; float m = max(max(sum.r, sum.g), sum.b), aux = max(m - lum(amb) * 0.9 * max(max(c.r, c.g), c.b), 0.0); vec3 alb = sum / max(m, 1e-5); float hold = max(max(c.r, c.g), c.b); alb *= hold; writeG(alb, n, rough, 0.0, 0.0, aux / max(hold, 1e-3) / uGain, ao); return; }
  float lit = 1.0, occ = sat(ao * 1.1 - 0.1);
  writeX(c, n, rough, 8.0, pack8(broadN, vec2(n1, n2)) | uint(lit * 15.0 + n1 * 0.999) << 16 | uint(occ * 14.0 + n2) << 20, ao);
}`;

// ---- everything that is bare
export const SOLID_VERT = DRAW_ID + BIRD + /* glsl */`
in vec3 position; in vec2 aN; in uvec4 aB; in vec4 aC; in vec2 aU; flat out int vPart; out vec4 vC; out vec2 vU; out vec3 vE;
#ifndef SHADOW
out vec3 vI; flat out vec4 vL, vM; uniform vec3 uLightDir; flat out vec3 vX, vY, vZ;
#endif
float ballAt(float r) { return max(r < ${f(EYE.bulge)} ? sqrt(${f(EYE.bulge ** 2)} - r * r) - ${f(EYE.deep)} : -9.0, sqrt(${f(EYE.ball ** 2)} - min(r, 6.9) * min(r, 6.9)) - ${f(EYE.under)}); }
// A lid at (ahead, up) in the open eye, moved to where it is when the eye is closed by that share: the lower lid does most of the way, the skin behind it is drawn along.
vec3 lid(vec3 v, float shut, out float drawn) { float r = max(length(v.xy), 1e-3), ex = v.x / r * ${f(EYE.edge)}, ey = v.y / r * ${f(EYE.edge)}, meet = 1.05 - 0.045 * ex * ex, k = exp(-max(r - ${f(EYE.edge)}, 0.0) / 1.7); drawn = 0.0; if (shut <= 0.0) return v; float go = (meet - ey) * shut * smoothstep(${f(EYE.edge)}, ${f(EYE.edge * 0.88)}, abs(ex)); vec2 q = v.xy + vec2(0.0, go * k); float now = ballAt(length(q)) + 0.20; drawn = sat(abs(go) * k / 2.5); return vec3(q, max(v.z, mix(v.z, now, sat(drawn * 3.0)))); }
vec3 place(int w, out vec3 n, out vec3 e, out mat3 F) {
  int part = int(aB.w); vec3 v = position, m = octDec(aN); e = vec3(0.0); F = mat3(1.0); vec3 p; vec4 q;
  if (part == ${PART.lid} || part == ${PART.ball} || part == ${PART.bead}) {
    float mir = aB.x == 0u ? 1.0 : -1.0, shut = S(0, w).y, d; vec3 E = K(0).xyz, A = K(1).xyz, U = K(2).xyz, G = K(3).xyz; E.x *= mir; A.x *= mir; U.x *= mir; G.x *= mir; float big = K(0).w; e = v * 1000.0 / big; vec3 o = e;
    if (part == ${PART.lid}) { e = lid(e, shut, d); float R = length(e.xy) < 3.3 ? ${f(EYE.bulge)} : ${f(EYE.ball)}; m = normalize(mix(m, normalize(vec3(e.xy, sqrt(max(R * R - dot(e.xy, e.xy), 0.1)))), d)); }
    if (part == ${PART.bead}) { float a = aU.x * 6.2831853; vec3 c = vec3(cos(a), sin(a), 0.0) * ${f(EYE.beads)}; c.z = o.z * 0.0 + ballAt(${f(EYE.beads)}) + 0.40; vec3 to = lid(c, shut, d); e = o + to - c; }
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
  uint e = listed(); bird = int(e & 0xFFFFFu); vFade = fadeOf(e); vec4 h0 = H(0), h1 = H(1), h2 = H(2); size = h0.w; kind = int(h1.w); vPart = int(aB.w); vC = vec4(aC.rgb * aC.rgb, aC.a); vU = aU; vec3 n, m, x, y; mat3 F, G; vec3 now = h0.xyz + size * place(0, n, x, F); vE = x;
#ifndef SHADOW
  vec3 was = h1.xyz + size * place(1, m, y, G); vI = now * F; vL = vec4(uLightDir * F, S(0, 0).w); vM = vec4(S(0, 0).yz, h2.x, aB.x == 0u ? 1.0 : -1.0); vX = F[0]; vY = F[1]; vZ = F[2];
#else
  vec3 was = now;
#endif
  send(now, was, n);
}`;
export const SOLID_SHADE = `flat in float vFade; void main() { ${DITHER_SHADE} }`;

export const SOLID_FRAG = SHLIGHT + GAIN + SHADOW + /* glsl */`
flat in float vFade; flat in int vPart; in vec3 vRel, vE, vI; in vec4 vC; in vec2 vU; flat in vec4 vL, vM; flat in vec3 vX, vY, vZ; uniform vec3 uLightDir, uSunCol; uniform sampler2D tEnv; uniform highp samplerCube tSeen; uniform float uSeen;
vec3 sky(vec3 d, float blur) { float el = asin(clamp(d.y, -1.0, 1.0)); vec3 c = textureLod(tEnv, vec2(atan(d.z, d.x) / (2.0 * PI), el / PI + 0.5), blur).rgb; return d.y < 0.0 ? mix(c, vec3(lum(c)) * vec3(0.30, 0.29, 0.27), smoothstep(0.0, -0.12, d.y)) : c; }
vec3 seen(vec3 d, float blur) { return uSeen > 0.5 ? textureLod(tSeen, vec3(-d.x, d.y, d.z), blur).rgb : sky(d, blur); }
// Its own light, worked out here: goes into the picture as it is
void shine(vec3 light, vec3 n, float r) { light = max(light / uGain, vec3(0.0)); float m = max(max(light.r, light.g), max(light.b, 1e-5)); vec3 a = sqrt(light / m) + (r - 0.5) / 255.0; writeG(a * a, n, 0.6, 1.0, 0.0, m, 0.0); }

// ---- the eye. In its own directions (ahead, up, out), millimetres from the middle of the iris.
void eye(float n1, float n2) {
  vec3 P = vE, I = normalize(vI), A = vec3(0.0, 0.0, 1.0); float r = length(P.xy), pin = mix(0.98, 2.15, vL.w), limb = smoothstep(${f(EYE.iris - 0.10)}, ${f(EYE.iris + 0.16)}, r); vec3 N = normalize(mix(vec3(P.xy, sqrt(max(${f(EYE.bulge ** 2)} - r * r, 0.01))), vec3(P.xy, sqrt(${f(EYE.ball ** 2)} - r * r)), limb));
  vec2 q = P.xy * 2.1; N = normalize(N + vec3(vnoise(q + 3.0) - 0.5, vnoise(q.yx + 9.0) - 0.5, 0.0) * 0.010); // the film of tears is never quite even
  vec3 T = refract(I, N, 1.0 / 1.336); float zi = -0.34, d = (zi - P.z) / min(T.z, -0.05); vec3 Q = P + T * d; float h = 0.0; for (int i = 0; i < 2; i++) { float rr = length(Q.xy); h = -0.10 * smoothstep(pin + 0.5, pin, rr) + 0.16 * smoothstep(1.2, 3.3, rr); d = (zi - h - P.z) / min(T.z, -0.05); Q = P + T * d; }
  float ro = length(Q.xy), rn = ro / ${f(EYE.iris)}; vec2 dir = Q.xy / max(ro, 1e-3); float px = fwidth(ro);
  // fibres run from the pupil outwards; the noise is taken on a ring, so that it has no seam
  float wob = vnoise3(vec3(dir * 5.0, ro * 1.3)) - 0.5, ang = 0.16 * wob; vec2 dw = vec2(dir.x - dir.y * ang, dir.y + dir.x * ang); float s1 = vnoise3(vec3(dw * 17.0, ro * 0.8)), s2 = vnoise3(vec3(dw * 41.0, ro * 1.6 + 7.0)), s3 = vnoise3(vec3(dw * 90.0, ro * 2.2 + 3.0)), fibre = 1.0 - abs(s1 * 2.0 - 1.0), thread = mix(s2, s3, 0.45) * mix(1.0, 0.0, smoothstep(0.02, 0.10, px)) + 0.5 * smoothstep(0.02, 0.10, px);
  float edge = pin + 0.05 * (vnoise3(vec3(dir * 9.0, 1.0)) - 0.5) + 0.03 * (s2 - 0.5), grey = mix(0.60, 0.74, 0.35 + 0.3 * wob) * ${f(EYE.iris)} + 0.22 * (s1 - 0.5) + 0.25 * (vL.w - 0.4), out_ = smoothstep(grey - 0.34, grey + 0.30, ro);
  vec3 inner = mix(vec3(0.085, 0.085, 0.060), vec3(0.235, 0.220, 0.150), 0.25 + 0.75 * thread * fibre), outer = mix(vec3(0.300, 0.085, 0.018), vec3(0.640, 0.245, 0.055), 0.15 + 0.85 * mix(thread, fibre, 0.4)), c = mix(inner, outer, out_); c *= mix(0.62, 1.12, s1) * (0.80 + 0.4 * s3); c = mix(c, vec3(0.045, 0.020, 0.010), smoothstep(${f(EYE.iris - 0.42)}, ${f(EYE.iris + 0.02)}, ro + 0.12 * (s2 - 0.5)));
  float hole = smoothstep(edge + max(0.045, px), edge - 0.02, ro); c = mix(c * smoothstep(edge - 0.02, edge + 0.30, ro + 0.1 * s1), vec3(0.0012), hole);
  vec3 L = vL.xyz; float el = sat(L.z * 1.6 + 0.35), sh = uLightDir.y > -0.01 ? sunShadow(vWorld + uLightDir * 0.05, uLightDir, uLightDir, n1) : 0.0; vec3 Ln = normalize(L), Li = normalize(vec3(L.xy / 1.336, max(sqrt(max(1.0 - dot(L.xy, L.xy) / 1.785, 0.05)), 0.2)));
  vec3 rel = normalize(vec3(dir * (0.25 * (s1 - 0.5) - 0.12) + vec2(-dir.y, dir.x) * (s2 - s3) * 0.9, 1.0)); float pool = 1.0 + 1.1 * smoothstep(-0.3, 1.0, dot(Q.xy / ${f(EYE.iris)}, -normalize(L.xy + 1e-4))) * length(L.xy) - 0.25 * length(L.xy); // the cornea is a lens: it gathers the light on the far side of the iris
  vec3 world = vX * N.x + vY * N.y + vZ * N.z, axis = vZ; float brow = 1.0 - 0.55 * smoothstep(0.6, 3.5, Q.y + 0.4 * abs(Q.x) * 0.3); vec3 sun = uSunCol * sh * step(0.0, uLightDir.y + 0.01); vec3 light = c * (sun * el * sat(dot(rel, Li)) * pool * 0.95 / PI + skyIrr(axis) * brow * 0.95);
  if (r > ${f(EYE.iris)}) light = mix(light, vec3(0.020, 0.014, 0.012) * (sun * sat(dot(N, Ln)) / PI + skyIrr(world)), smoothstep(${f(EYE.iris - 0.04)}, ${f(EYE.iris + 0.10)}, r));
  // the inner lid sweeps across from the front: a milky film
  float third = vM.y; if (third > 0.0) { float x = mix(4.2, -4.4, third) + 0.10 * Q.y * Q.y; float on = smoothstep(x - 0.15, x + 0.10, P.x); vec3 film = vec3(0.42, 0.40, 0.37) * (sun * sat(dot(N, Ln) * 0.8 + 0.2) / PI + skyIrr(world)); light = mix(light, film, on * 0.86); }
  // what it mirrors
  float f0 = 0.0209, cosi = sat(-dot(I, N)), fr = f0 + (1.0 - f0) * pow(1.0 - cosi, 5.0); vec3 R = reflect(I, N); vec3 Rw = vX * R.x + vY * R.y + vZ * R.z; float clear_ = smoothstep(-0.05, 0.30, R.z + 0.12 * R.y - 0.10); vec3 mir = mix(vec3(0.05, 0.035, 0.03) * (skyIrr(world) + sun * 0.2), seen(Rw, 0.0), clear_);
  float g = dot(R, Ln), a2 = 0.000060; float spot = exp(-(1.0 - g) / a2) / (2.0 * PI * a2); light = light * (1.0 - fr) + mir * fr + sun * spot * fr * clear_ ; float lidShade = smoothstep(${f(EYE.edge + 0.22)}, ${f(EYE.edge - 0.35)}, r); light *= mix(0.35, 1.0, lidShade); shine(light, -uLightDir, n2);
}
float cells(vec2 p, out vec2 to) { vec2 i = floor(p), f = p - i; float d = 9.0; to = vec2(0.0); for (int y = -1; y <= 1; y++) for (int x = -1; x <= 1; x++) { vec2 c = vec2(x, y), o = c + 0.15 + 0.7 * hash22(i + c) - f; float l = dot(o, o); if (l < d) { d = l; to = o; } } return sqrt(d); }
// How high the bare skin stands at a place round the eye (millimetres), 0 … about 1
float hide(vec2 q) { vec2 w = vec2(vnoise(q * 0.8 + 11.0), vnoise(q * 0.8 + 47.0)) - 0.5, p = q + w * 1.1, to; float R = length(p); vec2 d = p / max(R, 1e-3); float a = abs(vnoise3(vec3(d * 1.9, R * 2.1)) * 2.0 - 1.0), b = abs(vnoise3(vec3(d * 5.0 + 7.0, R * 4.6)) * 2.0 - 1.0), c = 1.0 - smoothstep(0.12, 0.80, cells(q * 3.6 + w * 3.0, to)); return a * 0.50 + b * 0.28 + c * 0.30; }
void main() {
  ${DITHER}
  float n1 = hash12(gl_FragCoord.xy + 17.0 * uFrameNo), n2 = hash12(gl_FragCoord.yx + 31.0 * uFrameNo + 5.0); if (vPart == ${PART.ball}) { eye(n1, n2); return; }
  vec3 n = normalize(vN), broadN = n, c = vC.rgb; if (dot(n, vRel) > 0.0 && vPart != ${PART.lid}) { n = -n; broadN = n; } float rough = 0.6, ao = vC.a, occ = 1.0; vec3 X = dFdx(vRel), Y = dFdy(vRel); float det = 1.0 - smoothstep(0.00012, 0.0005, length(X) + length(Y));
  if (vPart == ${PART.lid}) { // bare skin: broken folds that run round the eye, and small warts
    vec2 q = vE.xy; float r = length(q), v = vU.y, e = 0.02, h = hide(q), inn = smoothstep(${f(EYE.edge + 0.45)}, ${f(EYE.edge + 0.95)}, r); vec2 g = vec2(hide(q + vec2(e, 0.0)) - h, hide(q + vec2(0.0, e)) - h) / e; float tone = vnoise(q * 0.9 + 4.0 + vM.z * 9.0);
    c = mix(vec3(0.56, 0.36, 0.17), vec3(0.80, 0.69, 0.49), smoothstep(0.05, 0.55, h)); c = mix(c, vec3(0.62, 0.38, 0.25), 0.30 * smoothstep(0.55, 0.85, tone)); c = mix(vec3(0.030, 0.026, 0.028), c, inn); ao = mix(0.62, 1.0, smoothstep(0.0, 0.5, h)) * mix(0.6, 1.0, inn) * mix(1.0, 0.45, smoothstep(0.90, 1.0, v)); rough = mix(0.34, 0.52, inn);
    n = normalize(n - (vX * g.x + vY * g.y) * 0.16 * det * inn); broadN = normalize(mix(broadN, n, 0.75)); occ = 0.6; }
  else if (vPart == ${PART.bead}) { rough = 0.22; ao = 0.8; }
  else if (vPart == ${PART.horn}) { float m = vnoise3(vRel * 0.0 + vec3(vU * vec2(26.0, 9.0), vM.z * 7.0)), g = vnoise(vU * vec2(9.0, 160.0)); c *= 0.86 + 0.28 * m; c = mix(c, vec3(0.20, 0.12, 0.075), 0.45 * smoothstep(0.62, 0.95, vnoise(vU * vec2(21.0, 17.0) + 5.0 + vM.z * 9.0))); c *= 0.95 + 0.10 * g; rough = 0.30 + 0.16 * m; occ = 0.9; }
  else if (vPart == ${PART.leg} || vPart == ${PART.toe}) { bool toe = vPart == ${PART.toe}; float up = sin(vU.y * 2.0 * PI); vec2 to; if (toe && vC.r < 0.06) { rough = 0.28; } else { float d; if (toe && up > 0.1) { float k = vU.x * 19.0, w = fract(k); d = smoothstep(0.0, 0.12, w) * smoothstep(1.0, 0.86, w); c *= mix(1.0, 0.55 + 0.55 * d, det); } else { d = 1.0 - smoothstep(0.28, 0.60, cells(vec2(vU.y * 13.0, vU.x * (toe ? 30.0 : 24.0)), to)); c *= mix(1.0, 0.62 + 0.45 * d, det); } ao *= mix(1.0, 0.6 + 0.4 * d, det); rough = 0.46; } occ = 0.7; }
  else if (vPart == ${PART.mouth}) { ao = 0.35; rough = 0.35; occ = 0.3; }
  else { rough = 0.62; occ = 0.8; }
  writeX(c, n, rough, 8.0, pack8(broadN, vec2(n1, n2)) | uint(15.0) << 16 | uint(sat(occ * ao) * 14.0 + n2) << 20, ao);
}`;
