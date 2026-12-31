// Draws the surface of the roofs near the eye: the covering that skin.js has chosen (on slopes slopes.js), with its laps, patches and stains, the strip turned up along the walls and the sheet metal on the parapets. It lies a few millimetres over the roof that the house itself has, in the same tone, and dissolves into it farther away.
// Seen from a hill it is the stains and the laps that make a roof; from a few metres its granules, cracks and seams. All of it follows from the place on the roof, so nothing has to be stored but one coarse map a house (skin.js).
import * as THREE from 'three';
import { gMaterial } from '../../../engine/materials.js';
import { EXT, Group } from '../../../engine/batch.js';
import { COVER, EDGE0, EDGE1, QUAD, STRIP } from './skin.js'; import { DITHER, DRAWN, Room, Rows, Sheet } from './table.js'; import { quads } from './far.js';

export const SKIN = 400; const FINE = 130, ATLAS = 2048, WQ = 256, WC = 64; // metres to which the surface and what stands up along the edges are drawn; the map of all roofs near the eye; entries in a row of the two tables
const VERT = /* glsl */`${DRAWN} uniform highp sampler2D tQuad, tCover, tNew; uniform float uZoom, uFar; uniform vec2 uFine;
#ifndef SHADOW
flat out vec4 vT, vM, vD, vE, vG; flat out vec3 vAx; out vec4 vP; flat out vec4 vK;
void main() {
  int k = int(drawn() & 0xFFFFFu) + gl_InstanceID, c = gl_VertexID & 3; ivec2 q = ivec2((k & ${WQ - 1}) * 3, k >> ${Math.log2(WQ)}); vec4 A = texelFetch(tQuad, q, 0), B = texelFetch(tQuad, q + ivec2(1, 0), 0), C = texelFetch(tQuad, q + ivec2(2, 0), 0);
  int n = int(A.w); ivec2 o = ivec2((n & ${WC - 1}) * 6, n >> ${Math.log2(WC)}); vec4 O = texelFetch(tCover, o, 0); vT = texelFetch(tCover, o + ivec2(1, 0), 0); vM = texelFetch(tCover, o + ivec2(2, 0), 0); vD = texelFetch(tCover, o + ivec2(3, 0), 0); vE = texelFetch(tCover, o + ivec2(4, 0), 0); vG = texelFetch(tCover, o + ivec2(5, 0), 0);
  float s = c == 1 || c == 2 ? 1.0 : 0.0, t = c > 1 ? 1.0 : 0.0, part = C.y; vec2 p = A.xy + B.xy * s + B.zw * t; float y = O.z + A.z + C.x * t, co = cos(O.w), si = sin(O.w), L = max(C.z, 1e-3); vec2 al = B.xy / L, nn = vec2(-al.y, al.x);
  vec3 w = vec3(O.x + p.x * co + p.y * si, y, O.y - p.x * si + p.y * co), N = part == 1.0 || part == 4.0 ? vec3(nn.x * co + nn.y * si, 0.0, -nn.x * si + nn.y * co) : part == 2.0 ? normalize(vec3(nn.x * co + nn.y * si, 1.0, -nn.x * si + nn.y * co)) : vec3(0, 1, 0);
  vec2 along = vec2(s * C.z, part == 3.0 ? t : C.x * t);
  if (part > 4.5) { // a piece of a slope rises along both of its sides and may have three corners
    vec3 S = vec3(B.xy, C.z), T = vec3(B.zw, C.x); vec2 k2 = c == 2 && C.w > 0.5 ? vec2(0, 1) : vec2(s, t); vec3 q = vec3(A.xyz) + S * k2.x + T * k2.y; p = q.xy; y = O.z + q.z; float g = sqrt(max(vE.z * vE.z - 1.0, 0.0)), sl = max(length(S.xy), 1e-4); vec3 nb = part > 7.5 ? vec3(S.y, 0.0, -S.x) / sl : part > 6.5 ? vec3(0, 1, 0) : vec3(cos(vE.y) * g, 1.0, sin(vE.y) * g) / vE.z;
    w = vec3(O.x + p.x * co + p.y * si, y, O.y - p.x * si + p.y * co); N = vec3(nb.x * co + nb.z * si, nb.y, -nb.x * si + nb.z * co); along = k2 * vec2(length(S), length(T)); }
  float d = distance(w, uCam); vec3 e = (uCam - w) / d; float up = (part == 0.0 || part == 5.0 ? 0.0035 : 0.005) + d * 0.00012; w += N * min(up, 0.03) + e * d * 0.00006;
  // what is still coming into view, and what is about to end
  vK = vec4(part, texelFetch(tNew, ivec2(q.y, 0), 0).r, C.x, 0.0); vAx = vec3(co, si, C.w); vP = vec4(p, along); vec3 mid = vec3(O.x, y, O.y); float g = distance(mid, uCam) * uZoom; vK.y *= part == 0.0 || part == 5.0 ? smoothstep(uFar, uFar * 0.72, g) : smoothstep(uFine.x, uFine.x * 0.72, g); if (vK.y <= 0.0) { gl_Position = vec4(2, 2, 2, 1); return; }
  emit(w, w, N);
}
#endif`;
const FRAG = /* glsl */`uniform sampler2D tWear; uniform highp sampler2D tQuad;
flat in vec4 vT, vM, vD, vE, vG; flat in vec3 vAx; in vec4 vP; flat in vec4 vK;
float h1(float n) { return fract(sin(n * 12.9898) * 43758.5453); }
// A line of half width h at distance d, w: metres a pixel. Thinner than a pixel it grows faint and not ragged.
float ln(float d, float h, float w) { return clamp((h - abs(d)) / w + 0.5, 0.0, 1.0) * min(1.0, 2.0 * h / w); }
float fine(float size, float w) { return clamp(1.7 - 1.1 * w / size, 0.0, 1.0); } // grain of this size, as long as pixels are smaller
// One leaf in each square a little broader than itself, pointed at both ends, lying as it fell. -> how much of the pixel it covers, id: its number
float leaf(vec2 p, float size, float px, out float id) { vec2 g = p / (size * 1.15), i = floor(g), f = g - i - 0.5; id = h1(i.x * 7.3 + i.y * 13.9 + size * 900.0); float a = id * 43.0; f = vec2(f.x * cos(a) + f.y * sin(a), f.y * cos(a) - f.x * sin(a)) * 1.15; float t = clamp(f.x + 0.5, 0.0, 1.0), b = 0.21 * sin(PI * pow(t, 0.75)); return clamp((b - abs(f.y + 0.06 * sin(t * 5.0 + a))) * size / px + 0.5, 0.0, 1.0) * step(abs(f.x), 0.5); }
// What a gull has left: a white blot with a ragged rim and a dark heart.
vec3 splash(vec2 p, float r, float id, float px, vec3 c) { float d = length(p), a = atan(p.y, p.x), rag = 1.0 + 0.30 * sin(a * 5.0 + id * 40.0) + 0.16 * sin(a * 11.0 + id * 90.0); c = mix(c, vec3(0.50, 0.50, 0.465), clamp((r * rag - d) / px + 0.5, 0.0, 1.0) * min(1.0, 2.0 * r / px) * 0.88); return mix(c, vec3(0.095, 0.088, 0.055), clamp((r * 0.36 - length(p - r * 0.25)) / px + 0.5, 0.0, 1.0) * min(1.0, r / px) * 0.7); }
// Shingles, slates, split cedar, tiles, their caps and the gutter below them. x runs along the rows, y up the slope, both in metres on the slope; rows and pieces lie where the house itself draws them farther away.
void slope(int part, int laid) {
  float co = vAx.x, si = vAx.y, l = vE.z, g = sqrt(max(l * l - 1.0, 0.0)), old = vE.x, s = vD.w, hs = vG.w, north = max(vG.z, 0.0); vec2 p = vP.xy, fall = vec2(cos(vE.y), sin(vE.y)); float x = dot(p, vec2(fall.y, -fall.x)), y = -dot(p, fall) * l, top = vG.y - y;
  vec3 D = vec3(fall.x * co + fall.y * si, -g, -fall.x * si + fall.y * co) / l, A = vec3(fall.y * co - fall.x * si, 0.0, -fall.y * si - fall.x * co), N = normalize(vN), tone = vT.rgb, c = tone; float fx = max(fwidth(x), 2e-4), fy = max(fwidth(y), 2e-4), px = max(fx, fy), rough = 0.93, metal = 0.0, ao = 1.0; if (dot(N, vWorld - uCam) > 0.0 && part > 7) N = -N;
  vec2 z = vec2(x, y) + vec2(47.0, 23.0) * (s + hs * 3.0); float n1 = vnoise(z * 0.61), n2 = vnoise(z * 2.3 + 9.0), n3 = mix(0.5, vnoise(z * 10.3 + 31.0), fine(0.08, px)), n5 = mix(0.5, vnoise(z * 190.0), fine(0.006, px));
  if (part < 7) {
    float e = laid == 10 ? 0.19 : laid == 11 ? 0.235 : laid == 12 ? 0.37 : 0.143, w = laid == 8 ? 0.305 : laid == 9 ? 0.24 : laid == 10 ? 0.27 : laid == 11 ? 0.165 : 0.235, a = vP.z; bool cap = part == 6; if (cap) { y = a; x = vP.w; fy = max(fwidth(y), 2e-4); fx = max(fwidth(x), 2e-4); }
    float Y = y / e, r = floor(Y), f = (Y - r) * e, sh = laid == 12 ? 0.0 : laid == 8 ? h1(r + s * 7.0) * 9.0 : h1(r * 1.7 + s * 31.0) * 9.0, irr = laid == 8 || laid == 12 ? 0.0 : laid == 10 ? 0.25 : 0.62, X = x / w + sh, i = floor(X), j0 = (h1(i * 3.1 + r * 17.0) - 0.5) * irr; if (X < i + j0) { i -= 1.0; j0 = (h1(i * 3.1 + r * 17.0) - 0.5) * irr; } float j1 = 1.0 + (h1((i + 1.0) * 3.1 + r * 17.0) - 0.5) * irr, from = (X - i - j0) * w, to = (i + j1 - X) * w, gap = min(from, to); if (cap) { i = 0.0; gap = 1.0; from = to = 0.5; }
    float id = h1(i * 5.3 + r * 11.0 + s * 77.0), id2 = h1(i * 13.7 + r * 3.1 + s * 19.0), rows = fine(e * 0.55, fy), cells = fine(w * 0.5, fx) * rows, butt = ln(f - 0.004, 0.005, fy), under = ln(f - e + 0.009, 0.009, fy); // the lower end of a piece, and its shadow on the row below
    // Pieces that were put in later, in rows and in another tone; a few that are gone
    vec2 q = floor(vec2(X * w / 1.9, r / 6.0)), in_ = vec2(X * w - q.x * 1.9, r - q.y * 6.0); float m1 = h1(q.x * 9.1 + q.y * 5.7 + s * 41.0), m2 = h1(q.x * 3.3 + q.y * 7.9 + 2.0); bool mend = !cap && m1 < 0.05 + 0.13 * old * old && in_.x > 0.25 + 0.5 * m2 && in_.x < 1.0 + 0.8 * m2 && in_.y >= floor(m2 * 3.0) && in_.y < 2.0 + floor(m1 * 40.0); float gone = !cap && laid != 12 && id2 < 0.006 * old * old * 2.0 ? 1.0 : 0.0;
    if (laid == 12) { // tiles: rows of covers over rows of pans, each a half pipe
      float F = fract(X) - 0.5; bool over = abs(F) < 0.31; float t = cap ? 0.0 : over ? F / 0.31 * 0.95 : -(F - sign(F) * 0.5) / 0.19 * 0.7, near = fine(w * 0.4, fx); id = h1((i + (over ? 0.0 : 0.5)) * 5.1 + r * 7.3 + s * 60.0); N = normalize(N + A * t * near + D * butt * 0.5); c = mix(c, vec3(lum(c)), 0.30 * id2); c = mix(c, c * vec3(1.18, 0.98, 0.80), step(0.8, id2) * 0.6); c *= (0.72 + 0.44 * id) * (1.0 - 0.5 * under) * (cap ? 1.0 : over ? 1.0 : mix(0.86, 0.60, near)); ao = over || cap ? 1.0 : mix(1.0, 0.75, near); rough = 0.84; c = mix(c, vec3(0.42, 0.40, 0.36), cap ? ln(x - 0.118, 0.012, fx) * 0.8 : 0.0); // a bead of mortar under the caps
      c *= 1.0 + 0.12 * (n5 - 0.5); }
    else {
      float cut = (laid == 8 ? ln(gap, 0.0035, fx) : ln(gap, laid == 11 ? 0.0035 : 0.0016, fx)) * rows;
      if (laid == 9 && !cap) { float low = step(0.52, id2), band = low * smoothstep(0.25 * e, 0.8 * e, f); c *= (0.86 + 0.26 * id) * (1.0 - 0.20 * band * rows) * (1.0 - 0.07 * low * cells); cut *= 0.55 * abs(low - step(0.52, h1((i + 1.0) * 13.7 + r * 3.1 + s * 19.0))) + 0.15; } // the lower layer shows between the teeth of the upper one
      else if (laid == 10) { vec3 hue = id2 < 0.22 ? vec3(0.94, 1.02, 0.98) : id2 > 0.84 ? vec3(1.05, 0.98, 1.03) : vec3(1.0); c *= hue * (0.80 + 0.35 * id); c = mix(c, c * vec3(1.3, 1.02, 0.78), step(0.975, id) * 0.6); // grey, a few greener, a few towards violet, now and then one with iron in it
         rough = 0.56 + 0.2 * n2; c *= 0.94 + 0.12 * vnoise(z * vec2(60.0, 9.0)) * fine(0.02, px); }
      else if (laid == 11) { float grain = mix(0.5, vnoise(vec2(x * 210.0 + id * 90.0, y * 5.0)), fine(0.006, fx)); c = mix(c, vec3(lum(c)) * vec3(1.05, 1.0, 0.94), 0.55 * id2); c *= (0.68 + 0.52 * id) * (0.86 + 0.28 * grain); }
      else c *= 0.86 + 0.22 * id;
      c *= 1.0 - (laid == 11 ? 0.62 : 0.5) * under * (0.7 + 0.6 * id2); c = mix(c, vec3(0.022), cut * (laid == 11 ? 0.85 : 0.62)); N = normalize(N + D * butt * (laid == 10 ? 0.35 : 0.6) * rows + A * (id - 0.5) * 0.05 * cells); c *= 1.0 + 0.30 * (n5 - 0.5) * (laid < 10 ? 1.0 : 0.4);
      if (mend) c *= m2 > 0.5 ? 1.34 : 0.70; c = mix(c, vec3(0.028, 0.026, 0.025), gone * 0.85 * cells);
      if (laid < 10) c = mix(c, vec3(0.050, 0.048, 0.046), smoothstep(0.60, 0.78, n1 * 0.45 + n2 * 0.33 + n3 * 0.22 + 0.10 * old) * 0.42 * old); // the crushed stone has washed off
      if (cap) { c *= 1.05 + 0.10 * smoothstep(0.03, 0.0, x); c *= 1.0 - 0.45 * ln(x - 0.147, 0.004, fx); } }
    // ---- what years of rain leave: dark runs that begin at the ridge, clean stripes below metal, moss where the sun does not come, soot below chimneys
    if (!cap) { x = dot(p, vec2(fall.y, -fall.x)); y = -dot(p, fall) * l; } float run = vnoise(vec2(x * 1.9 + s * 40.0, y * 0.13)) * 0.55 + vnoise(vec2(x * 6.7 + 9.0, y * 0.42)) * 0.45, al = smoothstep(0.42, 0.78, run + 0.10 * north) * (0.30 + 0.70 * smoothstep(-0.1, 0.5, vG.z)) * smoothstep(0.05, 1.5, top) * (0.25 + 0.75 * old); c = mix(c, c * vec3(0.52, 0.53, 0.50), al * (laid == 12 ? 0.55 : 0.75));
    float mo = smoothstep(0.50, 0.80, n2 * 0.5 + n3 * 0.3 + n1 * 0.2 + 0.28 * north + 0.10 * under) * north * (0.2 + 0.8 * old); c = mix(c, mix(vec3(0.050, 0.055, 0.035), vec3(0.085, 0.105, 0.030), n3), mo * 0.7);
    vec4 M = texture(tWear, (vM.xy + clamp((p - vD.yz) / vD.x + 1.0, vec2(0.5), vM.zw - 0.5)) / ${ATLAS}.0); float soil = clamp(M.b * 1.5 * (0.6 + 0.9 * n2), 0.0, 1.0); c = mix(c, c * vec3(0.50, 0.47, 0.43), soil * 0.8);
  } else {
    // ---- the gutter: a trough of painted sheet metal with what the wind has carried into it, straps across, a joint every three metres
    float m = vG.x, a = vP.z, b = vP.w, d = abs(fract(a / 3.05) - 0.5) * 3.05, fa = max(fwidth(a), 2e-4), fb = max(fwidth(b), 2e-4); vec3 col = vec3(floor(m / 65536.0), mod(floor(m / 256.0), 256.0), mod(m, 256.0)) / 255.0; float n4 = vnoise(vec2(a * 3.1, hs * 40.0)), n6 = vnoise(vec2(a * 23.0, b * 60.0)); rough = 0.5; c = col * (0.88 + 0.16 * n4);
    if (part == 7) { float lip = smoothstep(0.100, 0.104, b), strap = ln(abs(fract(a / 0.61) - 0.5) * 0.61, 0.011, fa); vec3 mud = mix(vec3(0.050, 0.042, 0.032), vec3(0.150, 0.105, 0.055), smoothstep(0.45, 0.8, n6)); mud = mix(mud, vec3(0.05, 0.085, 0.022), smoothstep(0.66, 0.74, n4 * 0.6 + n6 * 0.4) * old); vec3 in_ = mix(col * 0.42, mud, smoothstep(0.25, 0.6, n4 * 0.6 + 0.5 * old)); float hid = max(lip, strap); c = mix(in_, c, hid); ao = mix(0.42, 1.0, hid); rough = mix(0.95, 0.5, hid); }
    else { float up = part == 8 ? b / 0.108 : 0.5; N = normalize(N + vec3(0, 1, 0) * (part == 8 ? (up < 0.55 ? -0.55 : up < 0.8 ? 0.35 : 0.0) : 0.0)); float drip = vnoise(vec2(a * 8.0, up * 0.6)); c *= 1.0 - 0.30 * smoothstep(0.5, 0.85, drip) * (0.3 + 0.7 * old); c *= 1.0 - 0.4 * ln(1.525 - d, 0.004, fa); c *= 1.0 - 0.35 * ln(b - 0.100, 0.003, fb) * float(part == 8); }
  }
  writeG(clamp(c, 0.0, 0.64), N, clamp(rough, 0.05, 1.0), metal, 0.0, 0.0, ao);
}
void main() {
  if (vK.y < 1.0 && ${DITHER} > vK.y) discard;
  if (vK.x > 4.5) { slope(int(vK.x + 0.5), int(vT.a + 0.5)); return; }
  vec2 p = vP.xy, fp = max(fwidth(p), vec2(2e-4)); float px = max(fp.x, fp.y), fs = max(fwidth(vP.z), 2e-4), fh = max(fwidth(vP.w), 2e-4);
  int part = int(vK.x + 0.5), coat = int(vT.a + 0.5); vec4 M = texture(tWear, (vM.xy + clamp((p - vD.yz) / vD.x + 1.0, vec2(0.5), vM.zw - 0.5)) / ${ATLAS}.0); float e = M.r * ${(EDGE0 + EDGE1).toFixed(2)} - ${EDGE0.toFixed(2)}; if (part == 0 && e < -0.09) discard;
  float s = vD.w, old = vE.x, hs = vG.w; bool turn = vE.z >= 0.99; vec2 z = p + vec2(61.0, 37.0) * (s + hs * 3.0), q = turn ? p.yx : p, fq = turn ? fp.yx : fp; vec3 tone = vT.rgb, c = tone, N = normalize(vN);
  float n1 = vnoise(z * 0.83), n2 = vnoise(z * 2.7 + 9.0), n3 = vnoise(z * 9.1 + 31.0), n4 = vnoise(z * 41.0 + 5.0), n5 = fine(0.006, px) > 0.0 ? vnoise(z * 170.0) : 0.5, k4 = fine(0.03, px), k5 = fine(0.006, px), rough = 0.9, metal = 0.0, ao = 1.0, H = 0.0, edge = 0.0; n4 = mix(0.5, n4, k4); n5 = mix(0.5, n5, k5); float speck = k5 > 0.0 ? smoothstep(0.80, 0.88, vnoise(z * 113.0 + 7.0)) * k5 : 0.0; bool white = coat == 2 || coat == 4;
  if (part < 3) {
    // ---- the sheets: how broad, where one laps over the next
    float W = coat == 4 ? 1.86 : coat == 5 ? 3.05 : 0.93, x = q.x + 0.022 * (vnoise(vec2(q.y * 0.31, s * 91.0)) - 0.5), i = floor(x / W), dx = x - i * W, dc = dx < W * 0.5 ? dx : dx - W, len = coat == 5 ? 15.0 : 9.6, y = q.y + len * h1(i * 3.1 + s * 90.0), k = floor(y / len), dy = y - k * len; dy = dy < len * 0.5 ? dy : dy - len;
    float id = h1(i * 5.3 + k * 11.7 + s * 200.0), rag = vnoise(vec2(q.y * 5.3, i * 7.7 + s * 50.0)), rag2 = vnoise(vec2(q.y * 0.9 + 40.0, i * 3.3 + s * 70.0));
    // ---- where water stands: the deeper, the darker, with a rim for every time it has dried up
    float P = M.g + 0.075 * (n1 - 0.5) + 0.04 * (n2 - 0.5) + 0.014 * (n3 - 0.5), T0 = 0.625 - 0.055 * old, slope = max(length(vec2(dFdx(P), dFdy(P))) / px, 0.012), pond = smoothstep(T0, T0 + 0.045, P), deep = smoothstep(T0 + 0.05, T0 + 0.18, P); vec3 rim = vec3(ln((P - T0) / slope, 0.010 + 0.022 * n3, px), ln((P - T0 - 0.034) / slope, 0.007 + 0.016 * n2, px), ln((P - T0 - 0.075) / slope, 0.006 + 0.014 * n1, px)) * smoothstep(0.22, 0.5, vec3(n2, n1, n3)); float rims = max(rim.x, max(rim.y * 0.75, rim.z * 0.6));
    // ---- dirt that things leave around them, dust along the walls, and what runs down towards the drain
    vec2 dv = p - vG.yz; float dd = length(dv), run = dd < 4.0 ? vnoise(vec2(atan(dv.y, dv.x) * 7.0 + 40.0, dd * 0.8)) * exp(-dd / 1.3) * smoothstep(0.10, 0.2, dd) : 0.0, D = M.b * 1.5 * (white ? 1.35 : 1.0), soil = clamp(D * (0.65 + 0.9 * n2) + (n3 - 0.5) * 0.5 * min(D * 3.0, 1.0) + 0.8 * run, 0.0, 1.0), foot = exp(-max(e, 0.0) / (0.10 + 0.32 * n1)) * (0.25 + 0.75 * n2), age = smoothstep(0.42, 0.85, n1 * 0.55 + n2 * 0.3 + n3 * 0.15) * (0.35 + 0.65 * old);
    // ---- patches: a piece laid over a leak, its edges pressed into tar; round ones around old holes
    vec2 g = floor(z / 3.3), a = z - (g + 0.5) * 3.3; float r1 = h1(g.x * 11.0 + g.y * 19.0 + s * 70.0), r2 = h1(g.x * 7.0 + g.y * 13.0 + 3.0), r3 = h1(g.x * 17.0 + g.y * 5.0 + 9.0); a += (vec2(r2, r3) - 0.5) * 1.5; bool disc_ = r2 > 0.86; vec2 hw = vec2(0.20 + 0.55 * r3, 0.16 + 0.34 * r2); float pd = disc_ ? length(a) - 0.12 - 0.16 * r3 : max(abs(a.x) - hw.x, abs(a.y) - hw.y); pd += 0.02 * (n3 - 0.5); float has = step(r1, 0.10 + 0.20 * old), mend = has * clamp(0.5 - pd / px, 0.0, 1.0), hem = has * ln(pd, 0.010 + 0.022 * n3, px) * (0.35 + 0.65 * n2), piece = h1(r1 * 91.0);
    float own = 0.35 + 0.65 * smoothstep(0.2, 0.75, rag2 * 0.6 + h1(i * 2.3 + s * 33.0) * 0.4), seam = max(ln(dc, 0.004 + 0.012 * rag * rag + 0.004 * old, fq.x), ln(dy, 0.005 + 0.012 * rag, fq.y)) * own, side = dx < W * 0.5 ? exp(-dx / (0.02 + 0.07 * rag2)) : 0.0, side2 = dy > 0.0 ? exp(-dy / 0.04) : 0.0; edge = ln(dc - 0.003, 0.004, fq.x) * own * step(float(coat == 4), 0.5) * fine(0.02, px);
    if (white) {
      // A coat of paint or a foil. New it is as white as the pictures from the air allow; dust, water and feet take the rest
      vec3 fresh = min(tone * 1.24 + 0.012, vec3(0.61, 0.605, 0.585)), dust = vec3(0.70, 0.66, 0.58), mud = vec3(0.165, 0.150, 0.126); c = fresh * (0.965 + 0.07 * n3) * (0.985 + 0.03 * n4);
      float thin = coat == 2 ? smoothstep(0.34, 0.86, n1 * 0.45 + rag2 * 0.55) * (0.25 + 0.75 * old) : 0.0; c *= 1.0 - 0.13 * thin; c = mix(c, c * dust, 0.55 * age); // the sheets below begin to show
      vec2 fall = vec2(cos(vE.y), sin(vE.y)); float lie = smoothstep(0.30, 0.68, M.g + 0.30 * (n1 - 0.5) + 0.10 * (n2 - 0.5)), wash = vnoise(vec2(dot(p, vec2(-fall.y, fall.x)) * 2.6 + s * 17.0, dot(p, fall) * 0.17)); c = mix(c, c * vec3(0.66, 0.64, 0.60), lie * (0.34 + 0.40 * old)); c *= 1.0 - (0.10 + 0.14 * old) * smoothstep(0.48, 0.85, wash) - 0.05 * n2; // greyer towards the drain, streaked the way the rain runs
      if (coat == 2) { c *= 0.985 + 0.03 * vnoise(vec2(q.x * 7.0, q.y * 0.55)); c *= 1.0 - (0.20 + 0.30 * old) * own * side - 0.14 * own * side2 - (0.10 + 0.34 * old) * seam; float crack = ln(dc + 0.010 * (rag - 0.5), 0.0022, fq.x) * smoothstep(0.56, 0.64, rag2) * step(0.3, old); c = mix(c, vec3(0.06), crack * (0.3 + 0.6 * old)); H += 0.0015 * n3 * fine(0.1, px) + 0.0014 * n4 + 0.0006 * n5; c *= 1.0 - 0.16 * speck * (0.4 + 0.6 * n2) - 0.05 * (n5 - 0.5); }
      else { float weld = ln(dc - 0.02, 0.02, fq.x); c *= 1.0 - 0.07 * weld - 0.35 * ln(dc, 0.003, fq.x) - 0.3 * ln(dy, 0.003, fq.y); c *= 0.985 + 0.03 * id; rough = 0.55; }
      c = mix(c, c * dust, pond * (0.45 + 0.4 * old)); c = mix(c, mud * (0.8 + 0.5 * n3), deep * (0.42 + 0.33 * old) * (0.6 + 0.4 * n2)); c = mix(c, vec3(0.21, 0.19, 0.155), rims * (0.38 + 0.3 * old)); c = mix(c, mud, soil * 0.88); c = mix(c, c * vec3(0.50, 0.47, 0.41), foot * (0.55 + 0.35 * old));
      // The coat has come off in flakes, most of them along the laps and where water stands; below lies the old grey sheet. A few old roofs show it, the others hardly
      float clump = smoothstep(0.50, 0.80, vnoise(z * 0.47 + 70.0)), fl = n2 * 0.40 + n3 * 0.36 + n4 * 0.24 + 0.13 * clump + 0.07 * deep + 0.06 * own * exp(-abs(dc) / 0.10), T1 = 0.905 - 0.135 * smoothstep(0.35, 0.95, old), off = coat == 2 ? smoothstep(T1, T1 + 0.012, fl) : 0.0, lip = coat == 2 ? smoothstep(T1 - 0.03, T1, fl) * (1.0 - off) : 0.0; c = mix(c, vec3(0.150, 0.144, 0.134) * (0.72 + 0.5 * n4) * (1.0 + 0.3 * (n5 - 0.5)), off * 0.9); c *= 1.0 - 0.10 * lip; H += 0.0012 * (1.0 - off) * fine(0.03, px);
      c = mix(c, (piece > 0.45 ? fresh * 1.03 : vec3(0.14, 0.135, 0.128)) * (0.95 + 0.1 * n3), mend * 0.88); c *= 1.0 - (piece > 0.45 ? 0.22 : 0.5) * hem; rough = mix((coat == 2 ? 0.58 : 0.50) + 0.10 * n2 + 0.28 * max(soil, 0.7 * age), 0.92, off); // paint and foil still shine a little against a low sun and the last light in the west
    } else if (coat == 3) {
      // Aluminium paint: a dull metal, rolled on in swaths, thin over the laps, crazed like the skin of a lizard when it is old
      float swath = vnoise(vec2(q.x * 4.3, q.y * 0.6 + s * 40.0)), wear = smoothstep(0.50, 0.84, n1 * 0.42 + n2 * 0.30 + rag2 * 0.28 + 0.16 * old), craze = (1.0 - smoothstep(0.0, 0.055, abs(vnoise(z * 8.3) - 0.5))) * fine(0.05, px); c = min(tone * 1.14, vec3(0.55)) * (0.91 + 0.13 * swath) * (0.95 + 0.10 * id) * (0.97 + 0.06 * n4); metal = 0.36; rough = 0.48 + 0.14 * n2; c = mix(c, vec3(0.130, 0.125, 0.117), 0.60 * wear * (0.3 + 0.7 * old)); c *= 1.0 - 0.34 * craze * (0.25 + 0.75 * wear) * old; c = mix(c, vec3(0.045), seam * 0.85); c *= 1.0 - 0.42 * side * own - 0.18 * side2 * own; c = mix(c, vec3(0.18, 0.165, 0.14), pond * 0.35 + deep * 0.3); c = mix(c, vec3(0.13, 0.12, 0.10), rims * 0.5); c = mix(c, vec3(0.05, 0.047, 0.043), max(soil * 0.85, foot * 0.6)); c = mix(c, vec3(0.08), mend * 0.7); c *= 1.0 - 0.5 * hem;
      metal *= 1.0 - max(max(wear * old, soil), max(pond * 0.7, foot)); rough = mix(0.85, rough, metal / 0.42);
    } else if (coat == 1) {
      // Rolled sheets with crushed slate on them: every sheet a little different, tar has bled out along the laps
      c *= (0.87 + 0.26 * id) * (0.93 + 0.14 * n2) * (1.0 + 0.16 * (n5 - 0.5)) * (0.97 + 0.06 * n4); float light = smoothstep(0.08, 0.3, lum(tone)); c = mix(c, c * 0.70, max(side, side2 * 0.6) * own * 0.8); c = mix(c, vec3(0.026, 0.025, 0.024), seam * mix(0.55, 0.85, light)); c *= 1.0 - 0.20 * age; c *= 1.0 - 0.24 * pond - 0.16 * deep; c = mix(c, c * 1.35 + vec3(0.022, 0.020, 0.016), rims * 0.75);
      float tar = smoothstep(0.60, 0.66, M.b * 1.12 + (n3 - 0.5) * 0.17 + (n4 - 0.5) * 0.07), band = smoothstep(0.02, -0.02, e - 0.07 - 0.20 * n1 * n2 - 0.05 * n3) * step(0.35, fract(hs * 7.3)); c = mix(c, c * vec3(0.66, 0.64, 0.60), soil * 0.7); c = mix(c, vec3(0.030, 0.029, 0.028) * (0.8 + 0.5 * n4), max(tar * 0.8, band * 0.85)); rough = mix(0.87, 0.52, max(tar, band) * 0.7); c = mix(c, c * 0.78 + 0.02, foot * 0.5);
      c = mix(c, (piece > 0.5 ? tone * 1.35 + 0.015 : vec3(0.05)) * (0.92 + 0.16 * n4), mend * 0.85); c = mix(c, vec3(0.028), hem * 0.85); H += 0.0011 * n5 + 0.0008 * n4;
    } else if (coat == 5) {
      // Smooth and black; dust dries on it paler than it is
      c = min(tone, vec3(0.07)) * (0.9 + 0.2 * id) + 0.004; rough = 0.54 + 0.2 * n2; c = mix(c, vec3(0.165, 0.150, 0.125), 0.30 * age + 0.34 * pond + 0.16 * deep + 0.22 * rims); c = mix(c, vec3(0.10, 0.094, 0.082), foot * 0.6); c *= 1.0 - 0.4 * ln(dc, 0.004, fq.x) - 0.12 * ln(dc - 0.05, 0.05, fq.x) - 0.35 * ln(dy, 0.004, fq.y); c = mix(c, vec3(0.05), mend * 0.6); c *= 1.0 + 0.3 * hem; H += 0.004 * n1 * fine(0.3, px);
    } else {
      // Gravel in tar: pebbles near, clouds of them farther off, bare where the wind has swept
      vec2 cg = z * 62.0, ci = floor(cg), cf = cg - ci - 0.5; float kg = fine(0.017, px), st = h1(ci.x * 3.7 + ci.y * 17.3), dome = 1.0 - dot(cf, cf) * 3.2; c *= (0.86 + 0.28 * n2) * (0.92 + 0.16 * n3); c *= mix(1.0, (0.62 + 0.76 * st) * (0.55 + 0.6 * clamp(dome, 0.0, 1.0)) * 1.06, kg); H += 0.005 * clamp(dome, 0.0, 1.0) * kg; float bare = smoothstep(0.60, 0.70, n1 * 0.45 + n3 * 0.35 + n2 * 0.20 + 0.10 * old + 0.24 * soil + 0.3 * smoothstep(0.35, 0.05, e)); c = mix(c, vec3(0.040, 0.038, 0.036) * (0.7 + 0.8 * n4), bare * 0.8); c *= 1.0 - 0.18 * pond - 0.12 * deep; c = mix(c, c * 1.25 + 0.012, rims * 0.4); c *= 1.0 - 0.35 * soil; rough = mix(0.96, 0.6, bare * 0.5);
    }
    // ---- moss and black algae where the sun does not come
    float mo = smoothstep(0.42, 0.75, M.a * 1.1 + (n2 - 0.5) * 0.7 + (n3 - 0.5) * 0.4 + 0.25 * pond) * M.a * smoothstep(1.3, 0.1, e); c = mix(c, mix(vec3(0.055, 0.060, 0.045), vec3(0.075, 0.100, 0.030), n3) * (0.7 + 0.6 * n4), mo * (white ? 0.7 : 0.8)); H += 0.004 * mo * n4;
    // ---- from close by: the leaves that the rain has carried to the drain, and what the gulls have left
    if (part == 0 && px < 0.02) {
      float in_ = fine(0.012, px); if (dd < 1.3 && h1(hs * 61.0) > 0.35) for (int k = 0; k < 3; k++) { float size = 0.074 - 0.014 * float(k), id_; vec2 w = dv + 0.03 * vec2(n4 - 0.5, n3 - 0.5); float l = leaf(w + float(k) * 0.313, size, px, id_) * step(h1(id_ * 57.0 + float(k)), 1.15 * exp(-max(dd - 0.12, 0.0) / (0.20 + 0.16 * n2))); c = mix(c, id_ > 0.84 ? vec3(0.070, 0.082, 0.030) : mix(vec3(0.070, 0.042, 0.022), vec3(0.205, 0.135, 0.062), h1(id_ * 23.0)) * (0.85 + 0.3 * n4), l * 0.94); H += 0.003 * l * in_; rough = mix(rough, 0.8, l); }
      vec2 g5 = z / 0.62, i5 = floor(g5), f5 = g5 - i5 - 0.5; float u1 = h1(i5.x * 3.1 + i5.y * 11.3 + s * 20.0), u2 = h1(u1 * 77.0 + 1.0), u3 = h1(u1 * 131.0 + 2.0), birds = step(0.42, fract(hs * 13.1)) * step(u1, 0.035 + 0.16 * smoothstep(1.0, 0.25, e)); if (birds > 0.0) c = splash((f5 - 0.55 * (vec2(u2, u3) - 0.5)) * 0.62, 0.006 + 0.013 * u3, u1, px, c);
    }
    if (part == 1) { // turned up along the wall: streaks from above, a bead of tar along its upper edge
      float up = vP.w, al = vP.z + vAx.z, drip = vnoise(vec2(al * 6.5, up * 0.9 + s * 20.0)), v = al / (white ? 3.0 : 0.93), vi = abs(fract(v) - 0.5) - 0.5; if (!white && fract(hs * 3.7) < 0.35) { c = vec3(0.36, 0.365, 0.36) * (0.8 + 0.4 * drip); metal = 0.35; rough = 0.5; } else if (!white && fract(hs * 3.7) > 0.72) c = vec3(0.045, 0.043, 0.041) * (0.8 + 0.5 * n3);
      float weeps = smoothstep(0.55, 1.0, fract(hs * 8.7)) * step(0.35, old), low = vK.z - up, tear = smoothstep(0.56, 0.78, vnoise(vec2(al * 10.0, 3.0 + s * 9.0)) + 0.16 * (vnoise(vec2(al * 47.0, low * 3.0)) - 0.5)) * smoothstep(0.04 + 0.6 * vnoise(vec2(al * 3.0, 9.0)), 0.0, low) * weeps; c = mix(c, c * vec3(0.70, 0.40, 0.22) + vec3(0.022, 0.007, 0.001), tear * 0.8); // rust that the rain has washed down from the cap
      c *= 1.0 - 0.34 * smoothstep(0.45, 0.8, drip) * (0.4 + 0.6 * old) - 0.30 * exp(-up / 0.05); c *= 1.0 - 0.4 * ln(vi * (white ? 3.0 : 0.93), 0.004, fs); c = mix(c, vec3(0.035), (white ? 0.35 : 0.8) * smoothstep(0.012, -0.008, vK.z - up - 0.012 - 0.03 * n3)); H = 0.0; ao = 0.80 + 0.2 * smoothstep(0.0, 0.2, up); }
    else if (part == 2) { c *= 0.96; H = 0.0; } else ao = 0.86 + 0.14 * smoothstep(0.02, 0.28, e);
  } else {
    // ---- sheet metal on the parapet: pieces of three metres, bent at the edges, a flat seam with solder or a bead of putty between them
    float al = vP.z + vAx.z + hs * 3.0, P = 3.05, i = floor(al / P), d = al - i * P; d = d < P * 0.5 ? d : d - P; float m = vG.x; vec3 col = vec3(floor(m / 65536.0), mod(floor(m / 256.0), 256.0), mod(m, 256.0)) / 255.0; float id = h1(i * 3.7 + s * 60.0), kind = fract(hs * 5.1), across = part == 3 ? vP.w * 0.21 : 0.0, near = fine(0.02, px);
    float w1 = vnoise(vec2(al * 1.7, across * 9.0 + 3.0)), w2 = vnoise(vec2(al * 14.0, across * 30.0)), w3 = mix(0.5, vnoise(vec2(al * 90.0, across * 160.0)), fine(0.012, px)); bool bareM = kind < 0.42; c = bareM ? mix(vec3(0.33, 0.335, 0.33), col, 0.3) : col; c *= 0.90 + 0.20 * id; metal = bareM ? 0.45 : 0.0; rough = bareM ? 0.44 + 0.2 * w1 : 0.52 + 0.2 * w1;
    float stain = smoothstep(0.40, 0.85, w1 * 0.6 + w2 * 0.4) * (0.3 + 0.7 * old); c = mix(c, c * vec3(0.60, 0.57, 0.51), stain * 0.8); // dust that rain has left
    float rusty = smoothstep(0.62, 1.0, fract(hs * 8.7)) * step(0.4, old), rust = part == 3 ? smoothstep(0.80, 0.90, w1 * 0.36 + w2 * 0.36 + w3 * 0.28 + 0.16 * exp(-abs(d) / 0.07) + 0.12 * rusty) * rusty : 0.0; c = mix(c, mix(vec3(0.17, 0.080, 0.038), vec3(0.09, 0.050, 0.032), w3), rust * 0.75); metal *= 1.0 - max(rust, stain * 0.6); rough = mix(rough, 0.92, rust);
    float lap = ln(d, 0.021, fs), putty = ln(d + 0.004 * (w2 - 0.5), 0.034 + 0.012 * w2, fs) * step(0.45, h1(i * 9.1 + hs * 40.0)); c = mix(c, vec3(0.30, 0.295, 0.28) * (0.8 + 0.3 * w3), putty * 0.75); c *= 1.0 - 0.45 * ln(d - 0.022, 0.0025, fs) - 0.35 * ln(d + 0.022, 0.0025, fs); c *= 1.0 + 0.06 * lap; H = (0.003 * lap + 0.0014 * w1) * near;
    if (part == 3 && px < 0.02) { float g5 = al / 0.41, i5 = floor(g5), u1 = h1(i5 * 7.7 + s * 31.0), u2 = h1(u1 * 77.0 + 1.0), u3 = h1(u1 * 131.0 + 2.0); if (u1 < 0.17 * step(0.42, fract(hs * 13.1))) c = splash(vec2((g5 - i5 - 0.5 - 0.6 * (u2 - 0.5)) * 0.41, (vP.w - 0.25 - 0.5 * u3) * 0.21), 0.006 + 0.011 * u3, u1, px, c); } // where the gulls like to sit
    if (part == 3) { float ed = min(vP.w, 1.0 - vP.w) * 0.21; c *= 1.0 - 0.22 * smoothstep(0.016, 0.002, ed) * near; c *= 1.0 - 0.5 * ln(abs(fract((al - 0.3) / 0.61) - 0.5) * 0.61, 0.004, fs) * ln(ed - 0.03, 0.004, max(fh * 0.21, 1e-4)); } // screws near both edges
    else { c *= 0.92; ao = 0.9; }
  }
  // Small slopes from the heights: steps of the sheets, stones, blisters. Only while they are larger than a pixel
  if (part == 0) N = normalize(N - (turn ? vec3(vAx.y, 0.0, vAx.x) : vec3(vAx.x, 0.0, -vAx.y)) * edge * 0.55); // the edge of the upper sheet at a lap
  if (part < 4 && px < 0.03) { vec3 a = dFdx(fromCam()), b = dFdy(fromCam()), r1 = cross(b, N), r2 = cross(N, a); float det = dot(a, r1); vec3 gr = sign(det) * (dFdx(H) * r1 + dFdy(H) * r2); N = normalize(abs(det) * N - clamp(gr, -abs(det) * 0.6, abs(det) * 0.6)); }
  writeG(clamp(c, 0.0, 0.64), N, clamp(rough, 0.05, 1.0), metal, 0.0, 0.0, ao);
}`;

// The surfaces of all blocks near the eye: two tables of numbers and one picture that holds their maps, in strips of its height.
export class Cover {
  constructor(engine, table) {
    this.engine = engine; this.quads = new Rows(engine, QUAD, WQ, 384); this.covers = new Rows(engine, COVER, WC, 256); const w = this.wear = new Sheet(engine, ATLAS, ATLAS, THREE.UnsignedByteType); w.tex.minFilter = w.tex.magFilter = THREE.LinearFilter; this.columns = Array.from({ length: ATLAS / STRIP }, () => new Room(ATLAS)); this.young = new Map(); this.born = new Float32Array(384); this.bornTex = Sheet.row(this.born);
    this.u = { tQuad: { value: this.quads.tex }, tCover: { value: this.covers.tex }, tWear: { value: w.tex }, tNew: { value: this.bornTex }, uZoom: table.own.uZoom, uFar: { value: SKIN }, uFine: { value: new THREE.Vector2(FINE, 0) } };
    const m = gMaterial({ name: 'house-roofs', side: THREE.DoubleSide, vert: VERT, frag: FRAG, uniforms: { tList: { value: null }, ...this.u } }).main; m.vertexShader = EXT + m.vertexShader; this.view = new Group(engine, engine.opaque, quads(1), m, { start: [0], count: [6] }, { name: 'house-roofs', room: 256 });
    // It is drawn before the houses, so that what it covers is not reckoned twice.
    const L = engine.opaque.children; L.splice(L.indexOf(this.view), 1); L.unshift(this.view); this.view.renderOrder = -1;
  }
  get shaders() { return [this.view.material]; }
  // b: a block of roofs from skinsOf(). -> what drop() needs, or null when there is no room
  put(b) {
    const s = { nq: b.nq, nc: b.nc, floors: b.floors, rows: b.rows, col: -1, y: 0, q: this.quads.take(b.nq), c: -1 }; if (s.q >= 0) s.c = this.covers.take(b.nc); if (s.c >= 0) for (let i = 0; i < this.columns.length && s.col < 0; i++) { const y = this.columns[i].take(b.rows); if (y >= 0) { s.col = i; s.y = y; } }
    if (s.col < 0) { if (s.c >= 0) this.covers.give(s.c, b.nc); if (s.q >= 0) this.quads.give(s.q, b.nq); return null; }
    for (let i = 0; i < b.nc; i++) { b.covers[i * COVER + 8] += s.col * STRIP; b.covers[i * COVER + 9] += s.y; } for (let i = 0; i < b.nq; i++) b.quads[i * QUAD + 3] += s.c * WC; this.quads.send(s.q, b.quads); this.covers.send(s.c, b.covers); this.wear.send(s.col * STRIP, s.y, STRIP, b.rows, b.map); for (let i = s.q; i < s.q + Math.ceil(b.nq / WQ); i++) { this.born[i] = 0; this.young.set(i, 0); } this.bornTex.needsUpdate = true; return s;
  }
  drop(s) { this.quads.give(s.q, s.nq); this.covers.give(s.c, s.nc); this.columns[s.col].give(s.y, s.rows); for (let i = s.q; i < s.q + Math.ceil(s.nq / WQ); i++) this.young.delete(i); }
  grow(dt) { if (!this.young.size) return; for (const [i, v] of this.young) { const w = Math.min(1, v + dt / 0.9); this.born[i] = w; if (w < 1) this.young.set(i, w); else this.young.delete(i); } this.bornTex.needsUpdate = true; }
  // list: blocks in view, nearest first here, so that what lies behind is hidden by what lies in front
  draw(list, zoom) { const G = this.view, far = SKIN / zoom, near = FINE / zoom; G.spans(true); for (let i = list.length - 1; i >= 0; i--) { const b = list[i], s = b.skin; if (!s || b.gap > far) continue; const a = s.q * WQ; G.span(0, a, b.gap > near ? s.floors : s.nq); } G.spans(false); }
}
