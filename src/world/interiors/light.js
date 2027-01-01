import * as THREE from 'three';
import { Pass, rt, SHLIGHT } from '../../engine/common.js';
import { HEIGHTS, PROBES } from '../../engine/bounce.js';
import { TURN } from '../../engine/batch.js';
import { TABLE } from './cell.js';

// Light inside. Three tables on the graphics card, one line or tile for each room that is loaded:
//   tRoom  what the room is: outline, colours, windows, doors, lamps (cell.js writes it)
//   tWin   what each window looks out on right now: sky, the houses opposite, the ground, and how much light falls on it from outside. For an open door: how bright the room behind it is
//   tAir   light that has bounced at least once, in 6 x 6 x 3 places of the room and six directions. A few rooms a frame shoot rays from there and keep a running average
// A point in the room then adds up the windows it sees (exactly, as rectangles), the lamps and the bounced light. See INDOORS.
// Units are those of the engine: radiance relative to a solar irradiance of 1. Light arriving is always given divided by pi, so that it multiplies a colour directly.
export const SLOTS = 1024, LIT = 30, AFTER = 12; // LIT: rounds after which the light in a new room has settled, AFTER: and in an old one after a change
const T = TABLE, NX = 6, NY = 3, TW = NX * 6, TH = NX * NY, ACROSS = 32, AW = TW * ACROSS, AH = TH * SLOTS / ACROSS, PER = 4, WW = T.LIGHTS * PER;

export const INDOORS = /* glsl */`
uniform highp sampler2D tRoom; uniform sampler2D tWin, tAir; uniform float uLampOn;
vec4 rT(int s, int x) { return texelFetch(tRoom, ivec2(x, s), 0); }
vec4 wT(int s, int i, int k) { return texelFetch(tWin, ivec2(i * ${PER} + k, s), 0); }
// Bounced light at p on a surface facing n. All places are in the plan of the house.
vec3 air(int s, vec3 p, vec3 n, vec4 bx, float H) {
  vec2 g = clamp((p.xz - bx.xy) / bx.zw * ${NX}.0, 0.5, ${NX - 0.5}); float y = clamp(p.y / H * ${NY}.0 - 0.5, 0.0, ${NY - 1}.0), y0 = min(floor(y), ${NY - 2}.0), f = y - y0; vec2 o = vec2(float(s & ${ACROSS - 1}) * ${TW}.0, float(s >> ${Math.log2(ACROSS)}) * ${TH}.0) + g; vec3 w = n * n; vec4 a = vec4(0.0);
  for (int k = 0; k < 3; k++) { vec2 u = o + vec2(float(k * 2 + (n[k] < 0.0 ? 1 : 0)), y0) * ${NX}.0; const vec2 A = vec2(${AW}.0, ${AH}.0); a += w[k] * mix(textureLod(tAir, u / A, 0.0), textureLod(tAir, (u + vec2(0.0, ${NX}.0)) / A, 0.0), f); }
  return a.rgb / max(a.a, 1e-3); }
// One side of a polygon as seen from a point: its share of the light it sheds there, with the 1 / 2 pi already in it. Fit from Heitz, "Real-time polygonal-light shading".
vec3 edge(vec3 a, vec3 b) { float x = dot(a, b), y = abs(x), v = (0.8543985 + (0.4965155 + 0.0145206 * y) * y) / (3.4175940 + (4.1616724 + y) * y); return cross(a, b) * (x > 0.0 ? v : 0.5 * inversesqrt(max(1.0 - x * x, 1e-7)) - v); }
// Share of the light of a patch F that falls on a surface facing n, without the part that lies behind the surface.
float share(vec3 F, vec3 n) { float l = length(F); return max((l * l + dot(F, n)) / (l + 1.0), 0.0); }
// What a window shows in a direction whose steepness is el: ground, houses opposite, sky.
vec3 outside(int s, int i, float el, float soft) { vec4 S = wT(s, i, 0), W = wT(s, i, 1); vec3 G = wT(s, i, 2).rgb; return mix(mix(G, W.rgb, smoothstep(-soft, soft, el)), S.rgb, smoothstep(W.a - soft, W.a + soft, el)); }
// Light from the windows and open doors, each a rectangle cut in three: ground, houses, sky. vis: share of the first four that is not hidden behind furniture.
vec3 windows(int s, int n, vec3 p, vec3 nn, vec4 vis) {
  vec3 E = vec3(0.0); for (int i = 0; i < ${T.LIGHTS}; i++) { if (i >= n) break; float see = i < 4 ? vis[i] : 1.0; if (see < 0.004) continue; int q = ${T.LIGHT} + i * 5; vec4 a = rT(s, q), b = rT(s, q + 1), c = rT(s, q + 2); vec3 m = vec3(c.x, 0.0, c.y), C = a.xyz - p, A = vec3(b.x, 0.0, b.y); float off = -dot(C, m); see *= smoothstep(-0.45, -0.25, off); if (see < 0.004) continue; if (off < 0.03) C -= m * (0.03 - off);
    if (dot(C, nn) + abs(dot(A, nn)) + b.z * abs(nn.y) < 0.0) continue; vec3 l = C - A, r = C + A; float y0 = C.y - b.z, y3 = C.y + b.z, sg = cross(A, vec3(0.0, 1.0, 0.0)).x * m.x + cross(A, vec3(0.0, 1.0, 0.0)).z * m.z > 0.0 ? -1.0 : 1.0;
    vec3 L0 = normalize(vec3(l.x, y0, l.z)), R0 = normalize(vec3(r.x, y0, r.z)), L3 = normalize(vec3(l.x, y3, l.z)), R3 = normalize(vec3(r.x, y3, r.z)), e0 = edge(L0, R0), e3 = edge(L3, R3);
    if (a.w > 0.5 && a.w < 1.5) { E += wT(s, i, 0).rgb * (c.z * see * share((e0 + edge(R0, R3) - e3 + edge(L3, L0)) * sg, nn)); continue; }
    vec4 S = wT(s, i, 0), W = wT(s, i, 1); float y1 = clamp(0.0, y0, y3), y2 = clamp(W.a * length(C.xz), y1, y3); vec3 L1 = normalize(vec3(l.x, y1, l.z)), R1 = normalize(vec3(r.x, y1, r.z)), L2 = normalize(vec3(l.x, y2, l.z)), R2 = normalize(vec3(r.x, y2, r.z)), e1 = edge(L1, R1), e2 = edge(L2, R2);
    vec3 F0 = (e0 + edge(R0, R1) - e1 + edge(L1, L0)) * sg, F1 = (e1 + edge(R1, R2) - e2 + edge(L2, L1)) * sg, F2 = (e2 + edge(R2, R3) - e3 + edge(L3, L2)) * sg;
    vec3 v = c.z * (wT(s, i, 2).rgb * share(F0, nn) + W.rgb * share(F1, nn) + S.rgb * share(F2, nn)); if (c.w > 0.0) { vec4 d = rT(s, q + 3), e = rT(s, q + 4); v += c.w * d.rgb * wT(s, i, 3).rgb * share(F0 + F1 + F2, nn) * min(e.x * e.y, 4.0); } E += v * see; }
  return E; }
// What a lamp's shade lets out in a direction. w: its radius out of the table, where the tenths of a millimetre say what kind of shade it has: 0 none, 1 a cap that hangs low over a table, 2 cloth round a floor or table lamp, open above and below. down: cosine between straight down and the way from the lamp. On average each kind gives as much as a bare ball.
float shadeOf(float w, float down) { float k = floor(fract(w * 1000.0 + 0.05) * 10.0); return k < 0.5 ? 1.0 : k < 1.5 ? 0.10 + 2.70 * smoothstep(0.24, 0.50, down) + 0.70 * smoothstep(0.80, 0.95, -down) : 0.34 + 1.70 * smoothstep(0.45, 0.72, down) + 1.80 * smoothstep(0.50, 0.78, -down); }
// Lamps as glowing balls. seen: share of the first two that is not hidden.
vec3 lamps(int s, int n, vec3 p, vec3 nn, vec2 seen) { vec3 E = vec3(0.0); for (int i = 0; i < ${T.LAMPS}; i++) { if (i >= n) break; vec4 b = rT(s, ${T.LAMP + 1} + i * 2); if (b.w <= 0.0) continue; vec4 a = rT(s, ${T.LAMP} + i * 2); vec3 d = a.xyz - p; float d2 = dot(d, d), l = sqrt(d2) + 1e-4, k = min(1.0, a.w / l); E += b.rgb * (b.w * uLampOn * shadeOf(a.w, d.y / l) * a.w * a.w / (d2 + a.w * a.w * 0.5) * sat((dot(d, nn) / l + k * 0.6) / (1.0 + k * 0.6)) * (i < 2 ? seen[i] : 1.0)); } return E; }
// A quicker version for light that is about to bounce: every window a small disc.
vec3 rough1(int s, int n, vec3 p, vec3 nn) { vec3 E = vec3(0.0); for (int i = 0; i < ${T.LIGHTS}; i++) { if (i >= n) break; int q = ${T.LIGHT} + i * 5; vec4 a = rT(s, q), b = rT(s, q + 1), c = rT(s, q + 2); vec3 v = a.xyz - p; float d2 = dot(v, v), d = sqrt(d2) + 1e-4, c1 = dot(v, nn) / d, c2 = -dot(v, vec3(c.x, 0.0, c.y)) / d; if (c1 <= 0.0 || c2 <= 0.0) continue; float A = 4.0 * length(b.xy) * b.z, f = A * c1 * c2 / (PI * d2 + A); vec3 L = a.w > 0.5 && a.w < 1.5 ? wT(s, i, 0).rgb * c.z : outside(s, i, v.y / max(length(v.xz), 0.05), 0.35) * c.z; if (c.w > 0.0) { vec4 e = rT(s, q + 4); L += c.w * rT(s, q + 3).rgb * wT(s, i, 3).rgb * min(e.x * e.y, 4.0); } E += L * f; } return E; }
// Share of a cone of half width e around u that lies within -w..w: a mirrored window gets wider and dimmer the rougher the surface is.
float within1(float u, float w, float e) { return sat(smoothstep(-1.0, 1.0, (w - u) / e) + smoothstep(-1.0, 1.0, (w + u) / e) - 1.0); }
// Along a ray: what a polished surface mirrors; a rough one only gathers the light from about there. blur: width of the cone. vis: share of the first four windows that is not hidden from here.
vec3 seen1(int s, vec3 p, vec3 r, float blur, float ao, vec4 vis) {
  vec4 o = rT(s, 0), bx = rT(s, 2), fl = rT(s, 3), wl = rT(s, 4), ce = rT(s, 5); int nw = int(fl.a + 0.5), nl = int(wl.a + 0.5); vec3 iv = 1.0 / (abs(r) + 1e-4); float tx = (r.x > 0.0 ? bx.x + bx.z - p.x : p.x - bx.x) * iv.x, tz = (r.z > 0.0 ? bx.y + bx.w - p.z : p.z - bx.y) * iv.z, ty = (r.y > 0.0 ? o.w - p.y : p.y) * iv.y, t = max(min(ty, min(tx, tz)), 0.0); vec3 q = p + r * t, nn = t == ty ? vec3(0.0, -sign(r.y), 0.0) : t == tx ? vec3(-sign(r.x), 0.0, 0.0) : vec3(0.0, 0.0, -sign(r.z));
  vec3 c = vec3(0.0); float soft = smoothstep(0.06, 0.25, blur); if (soft < 1.0) c = (t == ty ? (r.y > 0.0 ? ce.rgb : fl.rgb) : wl.rgb) * (air(s, q, nn, bx, o.w) + rough1(s, nw, q, nn) + lamps(s, nl, q, nn, vec2(1.0))); if (soft > 0.0) c = mix(c, air(s, p, r, bx, o.w), soft); c *= mix(0.55, 1.0, ao); float el = r.y / max(length(r.xz), 1e-3);
  for (int i = 0; i < ${T.LIGHTS}; i++) { if (i >= nw) break; int k = ${T.LIGHT} + i * 5; vec4 a = rT(s, k), b = rT(s, k + 1), d = rT(s, k + 2); vec3 m = vec3(d.x, 0.0, d.y), C = a.xyz - p; float rn = dot(r, m); if (rn > -0.01) continue; float tt = dot(C, m) / rn; if (tt < 0.0) continue; float past = 1.0 - smoothstep(0.3, 0.9 + 2.0 * blur * tt, tt - t); if (past <= 0.0) continue; vec3 h = r * tt - C; float w = length(b.xy), u = abs(dot(h.xz, b.xy)) / w, e = blur * tt + 0.004, cv = within1(u, w, e) * within1(abs(h.y), b.z, e) * past * (i < 4 ? mix(1.0, vis[i], sat(blur * 8.0)) : 1.0); if (cv <= 0.001) continue; vec3 L; if (a.w > 0.5 && a.w < 1.5) L = wT(s, i, 0).rgb; else { L = outside(s, i, el, 0.03 + blur) * d.z; if (d.w > 0.0) L += d.w * rT(s, k + 3).rgb * wT(s, i, 3).rgb; } c = mix(c, L, cv); }
  for (int i = 0; i < ${T.LAMPS}; i++) { if (i >= nl) break; vec4 b = rT(s, ${T.LAMP + 1} + i * 2); if (b.w <= 0.0) continue; vec4 a = rT(s, ${T.LAMP} + i * 2); vec3 d = a.xyz - p; float g = dot(d, r); if (g <= 0.0) continue; float far = length(d - r * g), e = a.w + blur * g; c += b.rgb * b.w * uLampOn * shadeOf(a.w, d.y / max(length(d), 1e-3)) * smoothstep(e, e * 0.6, far) * a.w * a.w / (e * e); }
  return c; }
`;

// What a window looks out on. Texel 0: sky, share of the window in the sun. 1: houses opposite, how high they stand (tangent). 2: ground. 3: all the light that falls on the pane from outside, sun included.
const VIEW_OUT = /* glsl */`
in vec2 vUv; out vec4 o; uniform vec3 uSun, uSunCol;
#ifdef CITY
${HEIGHTS}
${PROBES}
#endif
${SHLIGHT}
void main() {
  ivec2 c = ivec2(gl_FragCoord.xy); int s = c.y, i = c.x / ${PER}, k = c.x % ${PER}; o = vec4(0.0); vec4 r0 = rT(s, 0), fl = rT(s, 3); if (r0.w <= 0.0 || i >= int(fl.a + 0.5)) return; int q = ${T.LIGHT} + i * 5; vec4 a = rT(s, q), b = rT(s, q + 1), n = rT(s, q + 2), ax = rT(s, 1);
  if (a.w > 0.5 && a.w < 1.5) { // an open door: the light at its middle, as seen looking into the other room
    if (k > 0) return; vec3 m = vec3(n.x, 0.0, n.y); int j = int(b.w); if (j < 0) { o = vec4(0.7 * air(s, a.xyz + m * 0.2, m, rT(s, 2), r0.w), 0.0); return; } vec4 r1 = rT(j, 0); if (r1.w <= 0.0) return; vec3 p = a.xyz - m * 0.12; p.y += r0.y - r1.y; p.y = clamp(p.y, 0.05, r1.w - 0.05); vec4 bx = rT(j, 2);
    vec3 E = windows(j, int(rT(j, 3).a + 0.5), p, -m, vec4(0.8)) + lamps(j, int(rT(j, 4).a + 0.5), p, -m, vec2(0.8)) + air(j, p, -m, bx, r1.w); o = vec4(min(E, vec3(4.0)), 0.0); return; }
  if (a.w > 2.5) { vec3 L = skyIrr(vec3(0.0, 1.0, 0.0)) * 0.08 + uSunCol * vec3(0.80, 0.76, 0.66) * max(uSun.y, 0.0) / PI * 0.035; o = vec4(L, k == 1 ? 0.6 : 0.0); return; } // a light shaft: a little sky that came down between walls
  vec3 out3 = -vec3(ax.x * n.x + ax.z * n.y, 0.0, ax.y * n.x + ax.w * n.y), w = r0.xyz + vec3(ax.x * a.x + ax.z * a.z, a.y, ax.y * a.x + ax.w * a.z) + out3 * 0.4; vec3 S, W, G; float sinb, lit = 1.0;
#ifdef CITY
  float sky, open, ok, s2, o2, k2; vec3 li, lg; probeLight(w + out3 * 1.3, out3, sky, li, open, ok); probeLight(w + out3 * 1.3, vec3(0.0, -1.0, 0.0), s2, lg, o2, k2); sinb = clamp(1.0 - 2.0 * open, 0.02, 0.96); lit = sunAtPoint(w + out3 * 0.3);
  G = lg; float bt = asin(sinb), sh = 0.5 - (bt + sinb * cos(bt)) / PI, wh = 0.5 - sh; S = skyIrr(out3) * sky / max(sh * 2.0, 0.06) * 2.0 * 0.5; S = min(S, skyIrr(out3) * 3.0); W = max(li - G * 0.5, vec3(0.0)) / max(wh, 0.08); vec3 gd = (uSunCol * max(uSun.y, 0.0) * 0.5 + uSH[0] * 0.886) / PI; if (ok < 1.0) { G = mix(gd * 0.16, G, ok); W = mix(gd * 0.42, W, ok); sinb = mix(0.35, sinb, ok); S = mix(skyIrr(out3), S, ok); }
#else
  vec3 gd = (uSunCol * max(uSun.y, 0.0) + uSH[0] * 0.886) / PI; sinb = 0.32; G = gd * 0.15; vec2 sh2 = uSun.xz / max(length(uSun.xz), 1e-4); float face = max(-dot(sh2, out3.xz), 0.0); W = vec3(0.50, 0.47, 0.42) * (uSunCol * length(uSun.xz) * face * 0.8 / PI + uSH[0] * 0.886 * 0.4 / PI + gd * 0.08); S = skyIrr(out3) * 1.05;
#endif
  // By day the houses and trees across the way colour what comes in, but less than one would reckon: rooms look out on far more than the one spot that has been asked, and an eye that has got used to a room takes the cast off.
  { vec3 day = gd / max(lum(gd), 1e-6); float keep = mix(1.0, 0.4, smoothstep(1e-4, 1e-3, lum(gd))); W = mix(day * lum(W), W, keep); G = mix(day * lum(G), G, keep); }
  if (k == 0) { o = vec4(S, lit); return; } if (k == 1) { o = vec4(W, sinb / sqrt(1.0 - sinb * sinb)); return; } if (k == 2) { o = vec4(G, 0.0); return; }
  float bt2 = asin(sinb), up = 0.5 - (bt2 + sinb * sqrt(1.0 - sinb * sinb)) / PI; o = vec4(S * up + W * (0.5 - up) + G * 0.5 + uSunCol * max(dot(uSun, out3), 0.0) * lit / PI, 1.0); }`;

// One round for a handful of rooms: from every place and direction a few rays to the walls, floor and ceiling, whose light is known from the windows, the lamps and the round before.
const JOBS = 12, RAYS = 28, BOUNCE = /* glsl */`
in vec2 vUv; out vec4 o; uniform float uJob[${JOBS}], uKeep[${JOBS}], uTurn; uniform vec3 uSun, uSunCol; uniform highp sampler2D tDim;
// Nearest thing a ray meets. Gives the distance, the normal and the colour.
float trace(int s, vec3 p, vec3 d, vec4 r0, vec4 fl, vec4 wl, vec4 ce, out vec3 nn, out vec3 al) {
  float t = d.y > 1e-4 ? (r0.w - p.y) / d.y : d.y < -1e-4 ? -p.y / d.y : 1e6; nn = vec3(0.0, d.y > 0.0 ? -1.0 : 1.0, 0.0); al = d.y > 0.0 ? ce.rgb : fl.rgb; int n = int(ce.a + 0.5);
  for (int i = 0; i < ${T.EDGES}; i++) { if (i >= n) break; vec4 e = rT(s, ${T.EDGE} + i); vec2 g = e.zw - e.xy, w = e.xy - p.xz; float k = d.x * g.y - d.z * g.x; if (abs(k) < 1e-6) continue; float a = (w.x * g.y - w.y * g.x) / k, u = (w.x * d.z - w.y * d.x) / k; if (a > 0.004 && a < t && u >= 0.0 && u <= 1.0) { t = a; vec2 m = normalize(vec2(g.y, -g.x)); if (dot(m, d.xz) > 0.0) m = -m; nn = vec3(m.x, 0.0, m.y); al = wl.rgb; } }
  return t; }
void main() {
  ivec2 c = ivec2(gl_FragCoord.xy); int job = c.y / ${TH}, s = int(uJob[job] + 0.5); if (uJob[job] < 0.0) discard; c.y -= job * ${TH}; int dir = c.x / ${NX}, ix = c.x % ${NX}, iy = c.y / ${NX}, iz = c.y % ${NX}; vec4 r0 = rT(s, 0), bx = rT(s, 2), fl = rT(s, 3), wl = rT(s, 4), ce = rT(s, 5), ax = rT(s, 1); o = vec4(0.0); if (r0.w <= 0.0) return;
  vec3 p = vec3(bx.x + (float(ix) + 0.5) / ${NX}.0 * bx.z, (float(iy) + 0.5) / ${NY}.0 * r0.w, bx.y + (float(iz) + 0.5) / ${NX}.0 * bx.w), n = vec3(0.0); n[dir >> 1] = (dir & 1) == 0 ? 1.0 : -1.0; int ne = int(ce.a + 0.5), nw = int(fl.a + 0.5), nl = int(wl.a + 0.5);
  bool in0 = false; float near = 1e9; vec2 to = p.xz; for (int i = 0; i < ${T.EDGES}; i++) { if (i >= ne) break; vec4 e = rT(s, ${T.EDGE} + i); if ((e.y > p.z) != (e.w > p.z) && p.x < (e.z - e.x) * (p.z - e.y) / (e.w - e.y) + e.x) in0 = !in0; vec2 g = e.zw - e.xy; float l = dot(g, g); if (l < 1e-5) continue; vec2 h = e.xy + g * clamp(dot(p.xz - e.xy, g) / l, min(0.5, 0.15 / sqrt(l)), max(0.5, 1.0 - 0.15 / sqrt(l))); float d2 = distance(h, p.xz); if (d2 < near) { near = d2; to = h; } }
  float weight = in0 ? 1.0 : 0.03; if (!in0) { if (near > bx.z + bx.w || near < 1e-4) return; p.xz = to + (to - p.xz) / near * 0.15; } // a place outside a room of odd shape stands for the nearest one inside, and counts only where nothing better is near
  vec3 t1 = abs(n.y) > 0.5 ? vec3(1.0, 0.0, 0.0) : vec3(0.0, 1.0, 0.0), t2 = cross(n, t1), sum = vec3(0.0); float rot = hash12(vec2(c) + vec2(uTurn * 7.13, float(s) * 3.7)) * 6.2832, jit = hash12(vec2(c.yx) + vec2(uTurn * 3.77 + 5.0, float(s) * 1.3));
  for (int i = 0; i < ${RAYS}; i++) { float u = (float(i) + jit) / ${RAYS}.0, r = sqrt(u), a = float(i) * 2.399963 + rot; vec3 d = t1 * (cos(a) * r) + t2 * (sin(a) * r) + n * sqrt(max(1.0 - u, 0.0)), nn, al; float t = trace(s, p, d, r0, fl, wl, ce, nn, al); if (t > 60.0) continue; vec3 q = p + d * t;
    if (nn.y == 0.0) for (int k = 0; k < ${T.LIGHTS}; k++) { if (k >= nw) break; int w = ${T.LIGHT} + k * 5; vec4 A = rT(s, w), B = rT(s, w + 1), C = rT(s, w + 2); vec3 h = q - A.xyz; float L = length(B.xy); if (abs(dot(h.xz, C.xy)) < 0.6 && abs(dot(h.xz, B.xy)) < L * L && abs(h.y) < B.z) { al = A.w > 0.5 && A.w < 1.5 ? vec3(0.0) : rT(s, w + 3).rgb * C.w * 0.8 + 0.05; break; } }
    q += nn * 0.02; sum += al * (rough1(s, nw, q, nn) + lamps(s, nl, q, nn, vec2(1.0)) + air(s, q, nn, bx, r0.w)); }
  sum /= ${RAYS}.0; vec3 L = vec3(dot(uSun.xz, ax.xy), uSun.y, dot(uSun.xz, ax.zw)); // the sun in the plan of the house
  for (int k = 0; k < ${T.LIGHTS}; k++) { if (k >= nw || L.y < 0.01) break; int w = ${T.LIGHT} + k * 5; vec4 A = rT(s, w), B = rT(s, w + 1), C = rT(s, w + 2); if (A.w > 0.5) continue; vec3 m = vec3(C.x, 0.0, C.y); float cs = -dot(L, m), lit = wT(s, k, 0).a; if (cs < 0.02 || lit < 0.01) continue; vec3 flux = uSunCol * (cs * lit * C.z * 4.0 * length(B.xy) * B.z / 6.0);
    for (int j = 0; j < 6; j++) { vec3 f = A.xyz + vec3(B.x, 0.0, B.y) * (float(j % 3) - 1.0) * 0.66 + vec3(0.0, B.z * (j < 3 ? -0.5 : 0.5), 0.0) + m * 0.35, nn, al; float t = trace(s, f, -L, r0, fl, wl, ce, nn, al); if (t > 60.0) continue; vec3 v = f - L * t - p; float d2 = dot(v, v), c1 = dot(v, n), c2 = -dot(v, nn); if (c1 > 0.0 && c2 > 0.0) sum += al * flux * (c1 * c2 / ((d2 + 1e-3) * PI * PI * (d2 + 0.12))); } }
  vec2 at = vec2(float(s & ${ACROSS - 1}) * ${TW}.0, float(s >> ${Math.log2(ACROSS)}) * ${TH}.0) + vec2(c) + 0.5; vec4 was = textureLod(tAir, at / vec2(${AW}.0, ${AH}.0), 0.0); o = vec4(mix(was.rgb, min(sum, vec3(8.0)) * weight, was.a > 0.01 && texelFetch(tDim, ivec2(s, 0), 0).b < 0.5 ? uKeep[job] : 1.0), weight); }`;

// How much light a room gets by its windows, open doors and lamps (tDim, one texel a room). r: the amount its bounced light stands for, an average like that one; g: by how much more or less it gets now; b: 1 if nothing useful is stored; a: the amount now.
const GETS = /* glsl */`
in vec2 vUv; out vec4 o; uniform highp sampler2D tDim; uniform float uAll, uDay, uJob[${JOBS}], uKeep[${JOBS}];
void main() {
  int s = int(gl_FragCoord.x); vec4 was = texelFetch(tDim, ivec2(s, 0), 0); o = vec4(0.0, 1.0, 0.0, 0.0); if (rT(s, 0).w <= 0.0) return; float f = 0.002 * uDay; int nw = int(rT(s, 3).a + 0.5), nl = int(rT(s, 4).a + 0.5);
  for (int k = 0; k < ${JOBS}; k++) if (uJob[k] > -0.5 && int(uJob[k] + 0.5) == s) { was.r = mix(was.r, was.a, was.b > 0.5 ? 1.0 : uKeep[k]); was.b = 0.0; } // the round before this one
  for (int i = 0; i < ${T.LIGHTS}; i++) { if (i >= nw) break; int q = ${T.LIGHT} + i * 5; vec4 b = rT(s, q + 1), c = rT(s, q + 2); float A = 4.0 * length(b.xy) * b.z; if (abs(rT(s, q).w - 1.0) < 0.5) f += lum(wT(s, i, 0).rgb) * c.z * A; else f += lum(wT(s, i, 3).rgb) * (c.z + c.w * lum(rT(s, q + 3).rgb)) * A; }
  for (int i = 0; i < ${T.LAMPS}; i++) { if (i >= nl) break; vec4 b = rT(s, ${T.LAMP + 1} + i * 2); f += 4.0 * PI * lum(b.rgb) * b.w * uLampOn * pow(rT(s, ${T.LAMP} + i * 2).w, 2.0); }
  float k = uAll > 0.5 && was.r > 0.0 ? f / was.r : 1.0; o = vec4(uAll > 0.5 || was.r <= 0.0 ? f : was.r, min(k, 64.0), was.r <= 0.0 || k > 64.0 ? 1.0 : was.b, f); }`;
const ALONG = `uniform highp sampler2D tDim; out vec4 o; void main() { ivec2 c = ivec2(gl_FragCoord.xy); float f = texelFetch(tDim, ivec2(c.y / ${TH} * ${ACROSS} + c.x / ${TW}, 0), 0).g; o = vec4(f, f, f, 1.0); }`;
const bright = c => 0.2126 * c.x + 0.7152 * c.y + 0.0722 * c.z;
// How far apart two states of the daylight are, 0 to 1. a: the sun as an arrow as long as it is bright, and the sky; b, at: the same in a longer list
const apart = (a, b, at = 0) => { let d = 0, m = 1e-12, k = 1e-12; for (let i = 0; i < 4; i++) { d += Math.abs(a[i] - b[at + i]); m += Math.abs(a[i]); k += Math.abs(b[at + i]); } return Math.min(1, d / Math.max(m, k)); };

// shadeOf() of the shader, for whoever reckons on the page
export function shadeOf(w, down) { const k = Math.floor(((w * 1000 + 0.05) % 1) * 10), s = (a, b, x) => { x = Math.max(0, Math.min(1, (x - a) / (b - a))); return x * x * (3 - 2 * x); }; return k < 0.5 ? 1 : k < 1.5 ? 0.10 + 2.70 * s(0.24, 0.50, down) + 0.70 * s(0.80, 0.95, -down) : 0.34 + 1.70 * s(0.45, 0.72, down) + 1.80 * s(0.50, 0.78, -down); }
export const half = x => { const m = x & 1023, k = x >> 10 & 31; return (x >> 15 ? -1 : 1) * (k ? 2 ** (k - 15) * (1 + m / 1024) : m * 2 ** -24); }; // a number of 16 bits as the graphics card keeps them

// Is a place of the world inside the walls of the room with this line?
export const within = (light, slot, p) => { const D = light.data, o = slot * T.W * 4, x = p.x - D[o], z = p.z - D[o + 2], u = x * D[o + 4] + z * D[o + 5] - D[o + 8], v = x * D[o + 6] + z * D[o + 7] - D[o + 9]; return u > 0 && v > 0 && u < D[o + 10] && v < D[o + 11]; };
export class Light {
  constructor(engine) {
    this.engine = engine; const r = engine.r, near = { filter: THREE.NearestFilter }; this.data = new Float32Array(T.W * SLOTS * 4); const t = this.table = new THREE.DataTexture(this.data, T.W, SLOTS, THREE.RGBAFormat, THREE.FloatType); t.minFilter = t.magFilter = THREE.NearestFilter; t.needsUpdate = true;
    this.win = [rt(WW, SLOTS, near), rt(WW, SLOTS, near)]; this.now = 0; this.atlas = rt(AW, AH); this.work = rt(TW, TH * JOBS, near); for (const x of [...this.win, this.atlas, this.work]) { r.setRenderTarget(x); r.setClearColor(0, 0); r.clear(true, false, false); } r.setRenderTarget(null); this.atlas.scissorTest = true; for (const w of this.win) w.scissorTest = true;
    const b = engine.bounce, sky = engine.plain; /* daylight as it is; the light pass adds the gain of the night to everything a room gives off */ this.u = { tRoom: { value: t }, tWin: { value: this.win[0].texture }, tAir: { value: this.atlas.texture }, uLampOn: { value: 1 } };
    this.pOut = new Pass(INDOORS + VIEW_OUT, { ...this.u, ...(b ? b.u : {}), uLevel: { value: 1 }, uGain: { value: 1 }, ...sky, tWin: { value: null } }, { name: 'windows inside', defines: b ? { CITY: 1 } : {} });
    this.pAir = new Pass(INDOORS + BOUNCE, { ...this.u, ...sky, uJob: { value: new Float32Array(JOBS) }, uKeep: { value: new Float32Array(JOBS) }, uTurn: { value: 0 }, tDim: { value: null } }, { name: 'bounced light inside' });
    this.pBack = new Pass(`uniform sampler2D tWork; uniform vec2 uFrom; out vec4 o; void main() { o = texelFetch(tWork, ivec2(gl_FragCoord.xy - uFrom), 0); }`, { tWork: { value: this.work.texture }, uFrom: { value: new THREE.Vector2() } }, { name: 'bounced light back' });
    this.dim = [0, 1].map(() => rt(SLOTS, 1, { ...near, type: THREE.FloatType })); this.last = 0; for (const x of this.dim) { r.setRenderTarget(x); r.setClearColor(0, 0); r.clear(true, false, false); x.scissorTest = true; } r.setRenderTarget(null); this.along = 0; this.day = null; this.told = new Float32Array(SLOTS * 4);
    this.pGets = new Pass(INDOORS + GETS, { ...this.u, tDim: { value: null }, uAll: { value: 0 }, uDay: { value: 0 }, uJob: this.pAir.uniforms.uJob, uKeep: this.pAir.uniforms.uKeep }, { name: 'light rooms get' });
    this.pAlong = new Pass(ALONG, { tDim: { value: null } }, { name: 'bounced light along', blending: THREE.CustomBlending }); Object.assign(this.pAlong.material, { blendEquation: THREE.AddEquation, blendSrc: THREE.ZeroFactor, blendDst: THREE.SrcColorFactor, blendSrcAlpha: THREE.ZeroFactor, blendDstAlpha: THREE.OneFactor });
    this.goal = new Map(); this.free = Array.from({ length: SLOTS }, (_, i) => SLOTS - 1 - i); this.age = new Uint16Array(SLOTS); this.rounds = new Uint16Array(SLOTS); this.lit = new Uint8Array(SLOTS); this.stirred = new Uint16Array(SLOTS); /* how many rounds a room has had, 1 once it has had LIT of them, and how many it had had when something changed last; its age falls back whenever the day moves on, these do not */ this.live = []; this.rows = 0; this.turn = 0; this.at = 0; this.first = -1; /* the room somebody is on the way to */ this.ahead = new Set(); /* rooms on the way of a film that are not lit yet */ this.view = new Uint16Array(WW * SLOTS * 4); this.seen = new Uint8Array(SLOTS); this.asked = false;
  }
  // A line of the tables for a room, or -1 if all are taken.
  take(table) { const s = this.free.pop(); if (s === undefined) return -1; this.data.set(table, s * T.W * 4); this.age[s] = this.rounds[s] = this.lit[s] = this.seen[s] = this.stirred[s] = 0; this.live.push(s); this.rows = Math.max(this.rows, s + 1); this.line(s); this.wipe(s); return s; }
  give(s) { const o = s * T.W * 4; for (const g of this.goal.keys()) if (g >= o && g < o + T.W * 4) this.goal.delete(g); this.data.fill(0, o, o + 4); this.line(s); this.live.splice(this.live.indexOf(s), 1); this.free.push(s); }
  line(s) { this.table.addUpdateRange(s * T.W * 4, T.W * 4); this.table.needsUpdate = true; }
  wipe(s) { const r = this.engine.r, A = this.atlas; A.scissor.set((s % ACROSS) * TW, Math.floor(s / ACROSS) * TH, TW, TH); r.setRenderTarget(A); r.setClearColor(0, 0); r.clear(true, false, false); const D = this.dim[this.last]; D.scissor.set(s, 0, 1, 1); r.setRenderTarget(D); r.clear(true, false, false); r.setRenderTarget(null); }
  // The room behind door i of room s sits in line j, or is not there (-1).
  link(s, i, j) { this.data[(s * T.W + T.LIGHT + i * 5 + 1) * 4 + 3] = j; this.line(s); this.stir(s); }
  // How much light opening i of room s lets through. Doors that were shut when the room was built stand at the end of its list and count only from the first time one of them opens.
  share(s, i, v) { const o = (s * T.W + T.LIGHT + i * 5 + 2) * 4 + 2, n = (s * T.W + 3) * 4 + 3, D = this.data; if (Math.abs(D[o] - v) < 2e-3 && v > 0 === D[o] > 0) return; D[o] = v; if (v > 0 && D[n] <= i) D[n] = i + 1; this.line(s); this.stir(s); }
  // How bright lamp i of room s burns, 0 to 1.
  lamp(s, i, on) { on = Math.fround(on); /* as the table keeps it: a goal between two such numbers is never reached, and the light of the room would never settle */ const o = (s * T.W + T.LAMP + i * 2 + 1) * 4 + 3; if (this.data[o] === on) this.goal.delete(o); else this.goal.set(o, on); }
  // How far the glass on side k of the house is there, and how far way out j of room s is open. now: at once.
  glass(s, k, on, now) { this.ease((s * T.W + T.STATE) * 4 + k, on, now); }
  // The light of a stairwell goes on from storey to storey. k: 0 the room above, 1 the one below; j: its line; on: it is there and lit.
  stack(s, k, j, on, now) { const o = (s * T.W + T.STACK) * 4; if (j >= 0) this.data[o + k] = j; this.line(s); this.ease(o + 2 + k, on ? 1 : 0, now); }
  way(s, j, on, now) { this.ease((s * T.W + T.SHUT) * 4 + j, on, now); }
  ease(o, on, now) { on = Math.fround(on); if (now) { this.goal.delete(o); this.data[o] = on; this.line(Math.floor(o / (T.W * 4))); } else if (this.data[o] === on) this.goal.delete(o); else this.goal.set(o, on); }
  // Nothing jumps on or off: lamps, glass and ways take as long as pieces take to dissolve.
  glow(step) { for (const [o, on] of this.goal) { const d = on - this.data[o], s = Math.floor(o / (T.W * 4)), x = (o >> 2) - s * T.W; this.data[o] = Math.abs(d) <= step ? on : this.data[o] + Math.sign(d) * step; if (this.data[o] === on) this.goal.delete(o); this.line(s); if (x < T.STATE) { this.stir(s); this.along = Math.max(this.along, 3); } } }
  // Something has changed: let the average follow faster for a while.
  stir(s) { this.age[s] = Math.min(this.age[s], 4); this.stirred[s] = this.rounds[s]; }
  // Has the light of a room come to rest? The page knows what its windows see (so that somebody can say whether it needs a lamp), no lamp is going on or out, and since something changed last the light that is thrown about has followed.
  calm(s) { if (!this.seen[s] || this.rounds[s] < 60000 && this.rounds[s] - this.stirred[s] < AFTER) return false; for (const o of this.goal.keys()) if (Math.floor(o / (T.W * 4)) === s) return false; return true; }
  // The daylight has changed, by the minute or because somebody has moved the clock, or a lamp goes on or off. The bounced light is an average over the last rounds and would hang on to the day for a minute after it has turned night, a hundred thousand times too bright. So what is stored goes along at once, in the measure in which the room gets more or less light than before; for a few pictures, until the news has come through the doors into the innermost rooms.
  follow(now) {
    if (!this.day || apart(now, this.day) > 0.01) { if (this.day) this.along = 5; this.day = now; } const go = this.along > 0, r = this.engine.r, G = this.pGets.uniforms, to = this.dim[this.last ^ 1]; if (go) this.along--; G.tDim.value = this.dim[this.last].texture; G.uAll.value = go ? 1 : 0; G.uDay.value = Math.hypot(now[0], now[1], now[2]) * 0.3 + now[3] * 0.5; to.scissor.set(0, 0, SLOTS, 1); this.pGets.render(r, to); this.last ^= 1; this.pAir.uniforms.tDim.value = to.texture;
    if (go) { this.atlas.scissor.set(0, 0, AW, Math.ceil(this.rows / ACROSS) * TH); this.pAlong.uniforms.tDim.value = to.texture; this.pAlong.render(r, this.atlas); }
  }
  // One round: what the windows see, then bounced light for up to twelve rooms.
  update(list = null, dt = this.engine.dt || 0.016) {
    if (!this.live.length) return; if (!list) this.glow(this.engine.first ? 9 : Math.min(0.1, dt) / TURN); const e = this.engine, r = e.r; e.sky.update(); /* the clock may have moved since the last picture */ const P = e.plain, S = P.uSun.value, b = bright(P.uSunCol.value), sky = bright(P.uSH.value[0]) * 0.886, now = [S.x * b, S.y * b, S.z * b, sky], O = this.pOut.uniforms, W = this.win[this.now ^ 1]; if (e.bounce?.was) O.uLevel.value = Math.min((b * Math.max(S.y, 0) + sky + 1e-9) / e.bounce.was, 8); O.tWin.value = this.win[this.now].texture; W.scissor.set(0, 0, WW, this.rows); this.pOut.render(r, W); this.now ^= 1; this.u.tWin.value = W.texture; this.pAir.uniforms.tWin.value = W.texture; this.pGets.uniforms.tWin.value = W.texture;
    this.follow(now);
    const A = this.pAir.uniforms, jobs = list ?? this.next(); A.uJob.value.fill(-1); jobs.forEach((s, i) => { /* where the light falls has changed with the sun: newer rounds count more; the first ones know only few bounces and count less anyway */ const d = apart(now, this.told, s * 4); if (d > 0.02) this.age[s] = Math.min(this.age[s], Math.max(0, Math.round(0.7 / d - 2))); this.told.set(now, s * 4); A.uJob.value[i] = s; A.uKeep.value[i] = Math.max(0.06, 2 / (2 + this.age[s])); if (this.age[s] < 60000) this.age[s]++; if (this.rounds[s] < 60000) this.rounds[s]++; if (this.rounds[s] >= LIT) this.lit[s] = 1; }); A.uTurn.value = this.turn = (this.turn + 1) % 4096; this.pAir.render(r, this.work);
    jobs.forEach((s, i) => { const x = (s % ACROSS) * TW, y = Math.floor(s / ACROSS) * TH; this.atlas.scissor.set(x, y, TW, TH); this.pBack.uniforms.uFrom.value.set(x, y - i * TH); this.pBack.render(r, this.atlas); }); r.setRenderTarget(null);
  }
  // The room somebody is on the way to first, then those a film waits for, new ones, those the sun has moved on in, and all of them in turn.
  next() { const L = this.live, f = this.first, A = this.ahead, rank = s => (s === f ? 3 : A.has(s) && !this.lit[s] ? 2 : this.rounds[s] < 10 ? 1 : 0), out = L.filter(s => this.age[s] < (s === f ? 40 : 10) || rank(s) === 2).sort((a, b) => rank(b) - rank(a) || this.age[a] - this.age[b]).slice(0, JOBS - 4); for (let k = 0; k < L.length && out.length < JOBS; k++) { const s = L[this.at++ % L.length]; if (!out.includes(s)) out.push(s); } return out; }
  // The page learns what the windows see as well (texels of tWin, `view`), without waiting for the graphics card; seen[s]: room s is among them. now: at once, for still pictures.
  peek(now = false) {
    if (this.asked || !this.live.length) return; const r = this.engine.r, W = this.win[this.now], n = this.rows, list = this.live.filter(s => this.age[s] > 0), got = b => { this.view.set(b); for (const s of list) if (this.age[s] > 0) this.seen[s] = 1; }; if (now) { const b = new Uint16Array(WW * n * 4); r.readRenderTargetPixels(W, 0, 0, WW, n, b); got(b); return; }
    this.asked = true; if (this.back?.length !== WW * n * 4) this.back = new Uint16Array(WW * n * 4); r.readRenderTargetPixelsAsync(W, 0, 0, WW, n, this.back).then(got, () => {}).then(() => { this.asked = false; });
  }
  // Colour of texel k of opening i of room s.
  sight(s, i, k) { const o = (s * WW + i * PER + k) * 4, V = this.view; return [half(V[o]), half(V[o + 1]), half(V[o + 2])]; }
  // Everything until it hardly changes any more, for still pictures.
  settle(rounds = 24) { this.glow(9); for (let n = 0; n < rounds; n++) for (let i = 0; i < this.live.length; i += JOBS) this.update(this.live.slice(i, i + JOBS)); }
}

