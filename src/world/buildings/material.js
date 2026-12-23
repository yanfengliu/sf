import * as THREE from 'three';
import { gMaterial, FLAG } from '../../engine/materials.js';
import { surfaces, SURF, SURF_GLSL } from '../surfaces.js';
import { naip, NAIP } from '../city.js';
import { MAT } from './geo.js';

// One shader for every part of a house. Pattern sizes are real: board exposures, brick courses, shingle rows, tile pans, all in metres.
// Structure matters for load time: derivatives once at the top, settings chosen per material, then a single texture lookup at the end.
const M = Object.entries(MAT).map(([k, v]) => `const int ${k} = ${v};`).join(' ');
const VERT = /* glsl */`
${M}
in vec3 position; in vec4 aN; in vec4 aCol; in vec4 aUv; in vec4 aSd;
#ifndef SHADOW
flat out int vMat; flat out vec4 vS; out vec3 vCol; out vec4 vUv; out float vAo;
#endif
void main() {
  int m = int(aCol.a + 0.5); vec3 p = position;
#ifndef SHADOW
  vMat = m; vS = aSd; vCol = aCol.rgb / 255.0; vUv = aUv / 256.0; vAo = aN.w;
#else
  if (m == SCREEN || m == BARS) p = vec3(0.0); // railings seen from afar are drawn as mostly air
#endif
  emit(p, p, aN.xyz);
}`;
const FRAG = /* glsl */`
${M}
flat in int vMat; flat in vec4 vS; in vec3 vCol; in vec4 vUv; in float vAo; uniform sampler2D tDigits;
${SURF_GLSL}
${NAIP}
vec3 lin(vec3 c) { return c * (c * (c * 0.305306011 + 0.682171111) + 0.012522878); }
vec3 unpack332(float b) { int i = int(b + 0.5); return vec3(float(i >> 5) + 0.5, float((i >> 2) & 7) + 0.5, float(i & 3) * 2.0 + 1.0) / 8.0; }
float ln(float x, float at, float w, float px) { return band(x, at - w * 0.5, at + w * 0.5, px); }
float h1(float n) { return fract(sin(n * 91.3458) * 47453.5453); }

// The room behind a pane: a box lit from the window, with a few dark shapes standing in it. p on the pane, d looking in (z negative).
vec3 roomAt(vec2 p, vec3 d, float hw, float hh, float id, float seed) {
  float W = max(1.7, hw + 1.1), fl = -hh - 0.75, ce = fl + 2.75, D = 3.2 + 1.6 * h1(seed); vec3 iv = 1.0 / (abs(d) + 1e-4); float tz = D * iv.z, tx = (W - sign(d.x) * p.x) * iv.x, ty = (d.y > 0.0 ? ce - p.y : p.y - fl) * iv.y, t = min(tz, min(tx, ty)); vec3 q = vec3(p, 0.0) + d * t;
  float r = floor(id + 0.5); vec3 wall = r < 1.0 ? vec3(0.62, 0.57, 0.48) : r < 2.0 ? vec3(0.66, 0.64, 0.60) : r < 3.0 ? vec3(0.42, 0.47, 0.44) : r < 4.0 ? vec3(0.60, 0.50, 0.38) : r < 5.0 ? vec3(0.50, 0.52, 0.55) : vec3(0.68, 0.66, 0.62);
  vec3 c = t == ty ? (d.y > 0.0 ? vec3(0.70) : vec3(0.20, 0.13, 0.08)) : wall; if (t == tz) { vec2 b = abs(q.xy - vec2((h1(seed + 1.0) - 0.5) * W, fl + 1.5)) - vec2(0.35 + 0.3 * h1(seed + 2.0), 0.28 + 0.14 * h1(seed + 3.0)); if (max(b.x, b.y) < 0.0) c *= 0.35 + 0.8 * h1(seed + 4.0); float dx = abs(q.x - (h1(seed + 5.0) - 0.5) * 1.6 * W) - 0.42; if (dx < 0.0 && q.y < fl + 2.05) c *= 0.22; }
  float tf = D * (0.35 + 0.3 * h1(seed + 6.0)) * iv.z; if (tf < t) { vec2 f = p + d.xy * tf; float x0 = (h1(seed + 7.0) - 0.5) * W * 1.4, w = 0.4 + 0.7 * h1(seed + 8.0), top = fl + 0.72 + 0.5 * h1(seed + 9.0) - 0.12 * step(0.55, h1(seed + 10.0)) * cos((f.x - x0) * 6.0); if (abs(f.x - x0) < w && f.y < top) { c = mix(vec3(0.10, 0.07, 0.05), vec3(0.24, 0.22, 0.20), h1(seed + 11.0)); q.z = d.z * tf; } }
  float far = 1.0 / (1.0 + q.z * q.z * 0.30); return c * (0.022 + 0.115 * far);
}
struct Pane { vec3 c; float sun; };
// Glass with whatever hangs behind it. cover: 0 bare, 1 sheer, 2 drapes, 3 roller blind, 4 slats.
Pane paneAt(vec2 p, vec3 d, float hw, float hh, float cover, float room, float seed, vec2 px) {
  vec2 q = p + d.xy / max(0.12, -d.z) * 0.075; vec3 r = roomAt(p, d, hw, hh, room, seed * 17.0 + room), cloth = mix(vec3(0.60, 0.57, 0.50), mix(vec3(0.52, 0.42, 0.33), vec3(0.42, 0.45, 0.46), h1(seed + 3.3)), step(0.55, h1(seed + 1.7))); Pane o; o.c = r; o.sun = 0.02; float k = 0.0, sh = 1.0;
  float fold = 0.5 + 0.5 * sin(q.x * (52.0 + 30.0 * h1(seed)) + 2.5 * vnoise(vec2(q.x * 6.0 + seed * 40.0, q.y * 0.6))), soft = sat(1.0 - px.x * 40.0); fold = mix(0.5, fold, soft);
  if (cover < 0.5) return o; if (cover < 1.5) { r = vec3(0.030, 0.028, 0.025); k = 0.62 + 0.16 * fold; cloth = vec3(0.66, 0.65, 0.61); sh = 0.86 + 0.2 * fold; } else if (cover < 2.5) { float w = hw * (0.28 + 0.42 * h1(seed + 5.1)); k = step(hw - w, abs(q.x)); sh = 0.62 + 0.55 * fold; } else if (cover < 3.5) { float low = hh - 2.0 * hh * (0.18 + 0.72 * h1(seed + 6.7)); k = step(low, q.y); cloth = mix(vec3(0.62, 0.59, 0.52), vec3(0.68), h1(seed + 2.2)); sh = 0.94 + 0.12 * vnoise(q * 9.0) - 0.35 * ln(q.y, low + 0.015, 0.03, px.y); } else { float s = fract(q.y / 0.05) * 0.05; k = mix(0.72, 1.0 - band(s, 0.0, 0.014 + 0.012 * h1(seed + 4.0), px.y), sat(1.5 - px.y * 30.0)); cloth = vec3(0.62, 0.60, 0.55); sh = 0.8 + 0.35 * mix(0.5, s / 0.05, sat(1.5 - px.y * 30.0)); }
  o.c = mix(r, cloth * sh * 0.55, k); o.sun = mix(0.02, 0.78, k); return o;
}
// Bars of a window by type: 1 double hung, 2 casement pair, 3 slider, 4 fixed, 5 picture window with side sashes.
float bars(vec2 p, float hw, float hh, float id, vec2 px) {
  int f = int(id + 0.5), kind = f & 7, nx = (f >> 3) & 7; bool ny = (f & 64) != 0; float st = 0.05, b = max(max(1.0 - band(p.x, -hw + st, hw - st, px.x), 1.0 - band(p.y, -hh + st * 1.2, hh - st, px.y)), 0.0), m = 0.024;
  if (kind == 1) b = max(b, ln(p.y, 0.0, 0.05, px.y)); else if (kind == 2) { float n = max(1.0, floor(2.0 * hw / 0.62 + 0.5)), w = 2.0 * hw / n, x = mod(p.x + hw, w); b = max(b, min(1.0, ln(x, 0.0, 0.09, px.x) + ln(x, w, 0.09, px.x))); if (nx > 1) b = max(b, ln(x, w * 0.5, m, px.x)); } else if (kind == 3) b = max(b, ln(p.x, 0.0, 0.05, px.x)); else if (kind == 5) { float a = min(0.75, hw * 0.48); b = max(b, ln(abs(p.x), hw - a, 0.13, px.x)); if (abs(p.x) > hw - a) b = max(b, ln(p.y, 0.0, 0.05, px.y)); } else { float n = max(1.0, floor(2.0 * hw / 1.4 + 0.5)), w = 2.0 * hw / n, x = mod(p.x + hw, w); if (n > 1.0) b = max(b, min(1.0, ln(x, 0.0, 0.08, px.x) + ln(x, w, 0.08, px.x))); }
  if (nx > 1 && kind != 2) { float w = 2.0 * hw / float(nx), x = mod(p.x + hw, w); if (kind != 1 || p.y > 0.0) b = max(b, min(1.0, ln(x, 0.0, m, px.x) + ln(x, w, m, px.x))); } if (ny) { float h = kind == 2 ? hh * 0.5 : hh * 0.5, y = mod(p.y + hh, h); if (kind != 1 || p.y > 0.0) b = max(b, min(1.0, ln(y, 0.0, m, px.y) + ln(y, h, m, px.y))); } return b;
}
// Share of a pixel w wide that lies in a..b of a pattern repeating every P. Far away it settles at the pattern's true average.
float rowOf(float x, float P, float a, float b, float w) { vec2 X = vec2(x - 0.5 * w, x + 0.5 * w), f = floor(X / P), I = f * (b - a) + clamp(X - f * P, a, b); return (I.y - I.x) / max(w, 1e-5); }
// Raised or sunk rectangle: 1 inside, and the slope of its bevelled edge.
float panel(vec2 q, vec2 h, float bev, out vec2 slope) { vec2 d = h - abs(q); float e = min(d.x, d.y); slope = e > 0.0 && e < bev ? (d.x < d.y ? vec2(sign(q.x), 0.0) : vec2(0.0, sign(q.y))) : vec2(0.0); return step(0.0, e); }

void main() {
  int m = vMat; vec3 N = normalize(vN); if (!gl_FrontFacing) N = -N; vec2 p = vUv.xy, gx = dFdx(p), gy = dFdy(p); vec3 wx = dFdx(vWorld), wy = dFdy(vWorld), q1 = cross(wy, N), q2 = cross(N, wx), T = q1 * gx.x + q2 * gy.x, B = q1 * gx.y + q2 * gy.y; float ik = inversesqrt(max(dot(T, T), dot(B, B)) + 1e-20); T *= ik; B *= ik;
  vec2 px = vec2(length(vec2(gx.x, gy.x)), length(vec2(gx.y, gy.y))); float pm = max(px.x, px.y), fine = sat(1.6 - pm * 90.0), seed = vS.x / 255.0;
  if (m == SCREEN || m == BARS) { float cov = 0.30; if (m == BARS) { float x = fract(p.x / 0.125) * 0.125; cov = vS.y > 1.5 ? 0.62 : min(1.0, band(x, 0.0, 0.016, px.x) + ln(p.y, vUv.z - 0.03, 0.05, px.y) + ln(p.y, 0.08, 0.03, px.y)); } if (ign(gl_FragCoord.xy, uFrameNo) > cov) discard; writeG(lin(vCol), N, m == SCREEN ? 0.05 : 0.5, 0.0, m == SCREEN ? ${FLAG.GLASS}.0 : 0.0, 0.3, 1.0); return; }

  vec3 c = lin(vCol), V = normalize(vWorld - uCam); int L = ${SURF.PAINTED}; float rough = 0.7, metal = 0.0, flag = 0.0, aux = 0.0, cav = 1.0, bump = 1.0, tex = 1.0, scl = 1.0, wear = 0.0; vec2 tl = vec2(0.0);

  if (m == GLASS || m == WINDOW) {
    vec2 q = p, h = vUv.zw; vec3 d = vec3(dot(V, T), dot(V, B), dot(V, N)); float cover = vS.y, room = vS.z, id = vS.w; vec3 trim = c, sash = c; float inside = 1.0, lit = 1.0;
    if (m == WINDOW) {
      int k = int(vS.y + 0.5); cover = float(k & 7); room = float((k >> 3) & 7); id = vS.z; sash = lin(unpack332(vS.w)); inside = band(q.x, -h.x, h.x, px.x) * band(q.y, -h.y, h.y, px.y);
      // Recess drawn flat: the sun reaches only the part of the pane the reveal does not shade.
      vec3 s = vec3(dot(uSunDir, T), dot(uSunDir, B), dot(uSunDir, N)); if (s.z > 0.02) { vec2 o = q + 0.085 * s.xy / s.z; lit = band(o.x, -h.x, h.x, px.x) * band(o.y, -h.y, h.y, px.y); } cav = mix(1.0, 0.62 + 0.38 * smoothstep(0.0, 0.22, h.y - q.y), inside);
      if ((k >> 6) > 1) trim *= 1.0 - 0.45 * ln(q.y, h.y + 0.13, 0.02, px.y); trim *= 1.0 - 0.4 * ln(q.y, -h.y - 0.075, 0.02, px.y);
    }
    float b = id > 0.5 ? bars(q, h.x, h.y, id, px) : 0.0; Pane g = paneAt(q, d, h.x, h.y, cover, room, seed, px); float glass = inside * (1.0 - b); vec3 a = mix(trim, mix(g.c, sash * mix(0.35, 1.0, lit), b), inside);
    float top = step(0.0, q.y), wob = seed * 40.0 + top * 3.0; if (glass > 0.5) { flag = ${FLAG.GLASS}.0; aux = mix(1.0, g.sun * lit, glass); rough = 0.035; vec2 w = (vec2(h1(wob), h1(wob + 1.0)) - 0.5) * 0.014 + (vec2(vnoise(p * 2.3 + wob), vnoise(p * 2.3 - wob)) - 0.5) * 0.012; N = normalize(N + T * w.x + B * w.y); } else rough = 0.55;
    writeG(a, N, rough, 0.0, flag, aux, vAo * cav); return;
  }
  if (m == NUMBER) { vec2 q = p / vUv.zw; float n = vS.x * 100.0 + vS.y, digits = n > 999.0 ? 4.0 : n > 99.0 ? 3.0 : n > 9.0 ? 2.0 : 1.0, x = (-q.x * 0.5) * 4.0 + digits * 0.5, i = floor(x), k = mod(floor(n / pow(10.0, digits - 1.0 - i) + 0.001), 10.0); float a = i >= 0.0 && i < digits ? textureLod(tDigits, vec2((k + fract(x)) / 10.0, q.y * 0.5 + 0.5), sat(log2(pm * 420.0)) * 3.0).r : 0.0; if (a < 0.45) discard; writeG(c, N, 0.35, 0.6, 0.0, 0.0, 1.0); return; }
  if (m == PANE) { writeG(c * 0.35, N, 0.06, 0.0, ${FLAG.GLASS}.0, 0.4, 1.0); return; }
  if (m == LAMP) { writeG(c * 0.8, N, 0.35, 0.0, 0.0, uNight * 14.0, 1.0); return; }

  bool wall = m == STUCCO || m == SIDING || m == SHINGLE || m == BRICK || m == CONCRETE || (m == STONE && vS.y < 8.5);
  if (m == STUCCO) { L = ${SURF.STUCCO}; bump = 0.85; rough = 0.93; c *= 0.955 + 0.09 * vnoise(p * vec2(0.55, 0.8) + seed * 40.0); if (vS.y > 1.5 && vS.y < 2.5) { bump = 0.12; float q = vnoise(p * 0.7 + seed * 9.0) * 0.5 + vnoise(p * 1.9 + 7.0) * 0.3 + vnoise(p * 5.3 + 3.0) * 0.2, k = vnoise(vec2(p.x * 3.1, p.y * 0.16) + seed * 5.0); c *= 0.74 + 0.5 * q; c = mix(c, vec3(0.42, 0.42, 0.41), 0.3 * smoothstep(0.66, 0.9, k) * smoothstep(0.35, 0.7, q)); } }
  else if (m == SIDING && vS.y > 3.5) { float e = 0.203, id = floor(p.x / e), f = fract(p.x / e) * e, line = band(f, 0.0, 0.011, px.x); c *= (1.0 - 0.55 * line) * (0.965 + 0.07 * h1(id * 1.7 + seed)); cav = 1.0 - 0.3 * line; rough = 0.7; } // upright boards
  else if (m == SIDING) {
    float e = vS.y < 1.5 ? 0.114 : vS.y < 2.5 ? 0.152 : 0.092, y = p.y / e, id = floor(y), f = fract(y) * e, sh = vS.y > 1.5 && vS.y < 2.5 ? 0.020 : 0.010; float line = band(f, e - sh, e, px.y), joint = band(mod(p.x + h1(id + seed * 9.0) * 3.7, 3.7), 0.0, 0.004, px.x);
    c *= (1.0 - 0.62 * line) * (1.0 - 0.45 * joint) * (0.975 + 0.05 * h1(id * 1.7 + seed)); cav = 1.0 - 0.35 * line; tl.y += (vS.y > 1.5 && vS.y < 2.5 ? (f > e - 0.034 ? -0.45 : 0.0) : 0.10) * sat(1.4 - px.y / e * 3.0); rough = 0.64;
  } else if (m == SHINGLE) {
    float e = 0.135, y = p.y / e, r = floor(y), f = fract(y) * e, w = 0.125, x = p.x / w + h1(r + seed * 7.0) * 9.0, i = floor(x), j = i + (h1(i * 3.1 + r * 17.0) - 0.5) * 0.6; if (x < j) i -= 1.0; float edge = abs(x - (i + (h1(i * 3.1 + r * 17.0) - 0.5) * 0.6)) * w, line = band(f, e - 0.010, e, px.y), gap = 1.0 - smoothstep(0.0015, 0.003 + px.x, edge), tone = h1(i * 5.3 + r * 11.0 + seed);
    c *= (0.86 + 0.26 * tone) * (1.0 - 0.6 * line) * (1.0 - 0.55 * gap * fine); tl.y += 0.12 * sat(1.4 - px.y / e * 3.0); rough = 0.86;
  } else if (m == BRICK) {
    float ch = 0.0677, cw = 0.2135, y = p.y / ch, r = floor(y), x = p.x / cw + 0.5 * mod(r, 2.0), i = floor(x); vec2 f = vec2(fract(x) * cw, fract(y) * ch); float mo = 1.0 - rowOf(p.x + 0.5 * mod(r, 2.0) * cw, cw, 0.005, cw - 0.005, px.x) * rowOf(p.y, ch, 0.005, ch - 0.005, px.y), tone = h1(i * 7.7 + r * 13.1 + seed);
    vec3 b = c * (0.72 + 0.5 * tone); if (tone > 0.90) b *= vec3(0.62, 0.60, 0.66); c = mix(b, vec3(0.36, 0.34, 0.30), mo); cav = 1.0 - 0.3 * mo; vec2 s; panel(f - vec2(cw, ch) * 0.5, vec2(cw, ch) * 0.5 - 0.004, 0.006, s); tl += s * 0.55 * fine; L = ${SURF.CLAY}; rough = 0.88; bump = 1.0;
  } else if (m == CONCRETE) { L = ${SURF.CONCRETE}; rough = 0.92; c *= 0.93 + 0.14 * vnoise(p * vec2(0.9, 0.5) + seed * 30.0); c *= 1.0 - 0.30 * ln(mod(p.y + 0.4, 2.72), 0.0, 0.014, px.y); }
  else if (m == STONE) { L = ${SURF.CONCRETE}; rough = 0.82; if (wall) { float r = floor(p.y / 0.42), x = mod(p.x + 0.45 * mod(r, 2.0), 0.9), j = max(ln(mod(p.y, 0.42), 0.0, 0.016, px.y) + ln(mod(p.y, 0.42), 0.42, 0.016, px.y), ln(x, 0.0, 0.014, px.x) + ln(x, 0.9, 0.014, px.x)); c *= (1.0 - 0.5 * min(j, 1.0)) * (0.95 + 0.1 * h1(r * 3.0 + floor((p.x + 0.45 * mod(r, 2.0)) / 0.9))); } else { bump = 0.7; c *= 0.9 + 0.2 * vnoise(p * 7.0); } }
  else if (m == WOOD) { float w = 0.14, i = floor(p.x / w); c *= (0.8 + 0.4 * h1(i + seed * 20.0)) * (0.82 + 0.36 * vnoise(vec2(p.x * 95.0, p.y * 4.0) + i * 9.0)); c *= 1.0 - 0.55 * band(mod(p.x, w), 0.0, 0.006, px.x); rough = 0.8; }
  else if (m == TRIM) { rough = 0.55; c *= 0.96 + 0.07 * vnoise(p * vec2(1.1, 2.3) + seed * 50.0); c *= 1.0 - 0.16 * sat(N.y) * vnoise(vWorld.xz * 5.0); }
  else if (m == METAL) { tex = 0.0; rough = 0.48; c *= 0.92 + 0.14 * vnoise(p * 3.0 + seed * 9.0); }
  else if (m == DARK) { tex = 0.0; rough = 0.95; c *= 0.05; }
  else if (m == DOOR || m == GARAGE) {
    vec2 h = vUv.zw; rough = 0.45; vec2 s = vec2(0.0); float gl = 0.0; int k = int(vS.y + 0.5);
    if (m == DOOR) {
      if (k == 0) { vec2 g = vec2(abs(p.x) - h.x * 0.47, p.y < -h.y * 0.35 ? p.y + h.y * 0.64 : p.y < h.y * 0.42 ? p.y - h.y * 0.03 : p.y - h.y * 0.70), z = vec2(h.x * 0.30, p.y < -h.y * 0.35 ? h.y * 0.22 : p.y < h.y * 0.42 ? h.y * 0.30 : h.y * 0.18); panel(g, z, 0.02, s); s *= -1.0; }
      else if (k == 1) { vec2 z = vec2(h.x * 0.66, h.y * 0.40); gl = panel(p - vec2(0.0, h.y * 0.42), z, 0.0, s); s = vec2(0.0); if (gl < 0.5) { panel(vec2(abs(p.x) - h.x * 0.37, p.y + h.y * 0.52), vec2(h.x * 0.24, h.y * 0.30), 0.02, s); s *= -1.0; } }
      else if (k == 2) { gl = panel(p - vec2(h.x * 0.45, h.y * 0.15), vec2(0.07, h.y * 0.62), 0.0, s); s = vec2(0.0); }
      else c *= 1.0 - 0.35 * ln(mod(p.x + h.x, 0.105), 0.0, 0.006, px.x);
      c *= 1.0 - 0.5 * ln(p.y, -h.y + 0.01, 0.02, px.y);
    } else {
      float n = 4.0, sh = 2.0 * h.y / n, y = (p.y + h.y) / sh, r = floor(y), f = (fract(y) - 0.5) * sh, nx = max(2.0, floor(2.0 * h.x / 0.6)), cw = 2.0 * h.x / nx, xf = (fract((p.x + h.x) / cw) - 0.5) * cw, joint = ln(abs(f), sh * 0.5, 0.012, px.y); bool topRow = r > n - 1.5;
      if (k == 0 || k == 4) { if (k == 4 && topRow) { gl = panel(vec2(xf, f), vec2(cw * 0.5 - 0.055, sh * 0.5 - 0.10), 0.0, s); s = vec2(0.0); } else { panel(vec2(xf, f), vec2(cw * 0.5 - 0.06, sh * 0.5 - 0.075), 0.022, s); s *= 1.0; } c *= 1.0 - 0.55 * joint; }
      else if (k == 1) c *= 1.0 - 0.5 * joint;
      else if (k == 2) { float hx = abs(p.x) - h.x * 0.5; if (p.y > h.y * 0.45) { vec2 u = vec2(mod(hx + h.x * 0.5, h.x / 3.0) - h.x / 6.0, p.y - h.y * 0.70); gl = panel(u, vec2(h.x / 6.0 - 0.03, h.y * 0.19), 0.0, s); s = vec2(0.0); } else c *= 1.0 - 0.4 * ln(mod(p.x + h.x, 0.12), 0.0, 0.007, px.x); c *= 1.0 - 0.6 * ln(p.x, 0.0, 0.014, px.x); }
      else c *= 1.0 - 0.45 * ln(mod(p.x + h.x, 0.092), 0.0, 0.008, px.x);
      c *= 1.0 - 0.10 * sat(1.0 - (p.y + h.y) / 0.5); c *= 1.0 - 0.7 * ln(p.y, -h.y + 0.012, 0.024, px.y);
    }
    tl += s * 0.5 * sat(1.5 - pm * 60.0); if (gl > 0.5) { writeG(vec3(0.035, 0.038, 0.042), N, 0.05, 0.0, ${FLAG.GLASS}.0, 0.1, vAo); return; }
  }
  else if (m == GRAVEL || m == MEMBRANE) { // flat roofs. vS.y: 1 rolled sheets with a mineral face, 2 painted white or grey, 0 gravel in tar
    // Rain stands where the deck sags and leaves dark soft-edged pools with a rim of silt; tar and dirt gather in them.
    vec2 z = p + seed * vec2(61.0, 37.0); float w1 = vnoise(z * 0.21), w2 = vnoise(z * 0.83 + 9.0), w3 = vnoise(z * 3.7 + 31.0), pool = w1 * 0.62 + w2 * 0.28 + w3 * 0.10, wet = smoothstep(0.585, 0.66, pool), rim = smoothstep(0.56, 0.60, pool) * smoothstep(0.66, 0.605, pool), old = fract(seed * 13.7);
    if (m == GRAVEL) { L = ${SURF.GRAVEL}; rough = 0.95; scl = 1.3; c *= (0.84 + 0.30 * w2) * mix(1.0, 0.50 + 0.18 * w3, wet * (0.45 + 0.55 * old)); c = mix(c, vec3(0.052, 0.049, 0.045), 0.55 * smoothstep(0.76, 0.86, vnoise(z * 1.9 + 77.0)) * old); c *= mix(1.0, 0.72, smoothstep(0.80, 0.90, vnoise(z * 7.3 + 5.0)) * fine); }
    else { L = ${SURF.PAINTED}; rough = 0.84; bump = 0.5; bool paint = vS.y > 1.5, turn = fract(seed * 7.31) > 0.5; vec2 q = turn ? p : p.yx, qx = turn ? px : px.yx; const float W = 0.93; float i = floor(q.x / W), s = q.x - i * W, len = 7.5 + 3.0 * h1(i * 1.7 + seed * 40.0), y = q.y + len * h1(i * 3.1 + seed * 90.0), k = floor(y / len), e = y - k * len, sheet = h1(i * 5.3 + k * 11.7 + seed * 200.0);
      float bleed = 0.007 + 0.020 * vnoise(vec2(q.y * 1.9, i * 7.0 + seed * 50.0)), seam = min(1.0, band(s, 0.0, bleed, qx.x) + band(e, 0.0, bleed * 1.3, qx.y));
      vec2 pc = floor(z / 3.1), pq = z - (pc + 0.5) * 3.1, ps = vec2(0.22 + 0.45 * h1(pc.x * 7.0 + pc.y * 13.0), 0.18 + 0.35 * h1(pc.x * 17.0 + pc.y * 5.0)); pq += (vec2(h1(pc.x * 3.0 + pc.y * 29.0), h1(pc.x * 31.0 + pc.y * 3.0)) - 0.5) * 1.6; float has = step(h1(pc.x * 11.0 + pc.y * 19.0 + seed * 70.0), 0.10 + 0.16 * old), patch_ = has * band(abs(pq.x), 0.0, ps.x, px.x) * band(abs(pq.y), 0.0, ps.y, px.y), edge = has * (band(abs(pq.x), 0.0, ps.x + 0.03, px.x) * band(abs(pq.y), 0.0, ps.y + 0.03, px.y)) - patch_;
      if (paint) { float grime = smoothstep(0.35, 0.80, w2 * 0.6 + w3 * 0.4) * (0.35 + 0.65 * old); c *= 1.0 - 0.10 * seam; c *= mix(vec3(1.0), vec3(0.76, 0.745, 0.71), 0.45 * grime); c *= mix(vec3(1.0), vec3(0.70, 0.685, 0.65), (0.35 + 0.5 * old) * wet); c *= 1.0 - 0.22 * rim; c = mix(c, vec3(0.30, 0.29, 0.27), 0.5 * smoothstep(0.80, 0.88, vnoise(z * vec2(2.6, 2.2) + 50.0)) * old); c = mix(c, c * vec3(0.66, 0.67, 0.69), 0.6 * patch_); c *= 1.0 - 0.35 * edge; }
      else { float light = smoothstep(0.10, 0.35, lum(c)); c *= 0.91 + 0.18 * sheet; c *= 0.94 + 0.12 * w3; c = mix(c, vec3(0.030, 0.029, 0.028), seam * mix(0.45, 0.62, light)); c *= mix(1.0, 0.66, wet * (0.3 + 0.7 * old)); c *= 1.0 - 0.20 * rim; c = mix(c, vec3(0.045, 0.043, 0.041), 0.75 * patch_); c = mix(c, vec3(0.03), 0.4 * edge); c = mix(c, c * 1.35 + 0.02, 0.5 * smoothstep(0.74, 0.84, vnoise(z * 1.3 + 90.0)) * (1.0 - light)); } } wear = 0.0; }
  else if (m == ROOF_SHINGLE) { float e = 0.143, y = p.y / e, r = floor(y), f = fract(y) * e, x = p.x / 0.305 + 0.5 * mod(r, 2.0) + h1(r) * 0.3, i = floor(x); c *= (0.80 + 0.36 * h1(i * 3.7 + r * 9.1 + seed)) * (1.0 - 0.45 * band(f, e - 0.012, e, px.y)) * (1.0 - 0.35 * band(fract(x) * 0.305, 0.0, 0.007, px.x) * fine); L = ${SURF.GRAVEL}; scl = 2.4; bump = 0.35; rough = 0.93; wear = 0.6; }
  else if (m == ROOF_TILE) {
    if (vS.y > 1.5) { float w = 0.235, e = 0.37, x = p.x / w, f = fract(x) - 0.5, y = p.y / e, r = floor(y), v = fract(y) * e; bool cover = abs(f) < 0.31; float near = sat(1.5 - px.x / w * 2.6), s = cover ? f / 0.31 * 0.95 : -(f - sign(f) * 0.5) / 0.19 * 0.7, tone = h1((floor(x) + (cover ? 0.0 : 0.5)) * 5.1 + r * 7.3 + seed); tl.x += s * near; c *= (0.74 + 0.46 * tone) * (1.0 - 0.5 * band(v, e - 0.022, e, px.y)) * (cover ? 1.0 : mix(0.86, 0.62, near)); cav = cover ? 1.0 : 0.75; }
    else if (vS.y > 0.5) c *= 0.9 + 0.2 * vnoise(p * 9.0 + vWorld.xz * 2.0); else c *= 0.45; L = ${SURF.CLAY}; rough = 0.84; wear = 0.5;
  }
  if (wall) { // rain runs down from ledges, dirt splashes up from the ground
    float below = vUv.w, above = vUv.z, run = vnoise(vec2(p.x * 5.5 + seed * 70.0, p.y * 0.35)) * vnoise(vec2(p.x * 1.3 - seed * 20.0, 3.0)); if (abs(below) + abs(above) > 0.001) { c *= mix(vec3(1.0), vec3(0.80, 0.78, 0.74), sat(run * 1.7 - 0.2) * exp(-max(below, 0.0) * 0.55) * 0.75); c *= mix(vec3(1.0), vec3(0.74, 0.71, 0.66), sat(1.0 - above / (0.35 + 0.5 * vnoise(vec2(p.x * 2.0, seed * 9.0)))) * 0.55); }
  }
  if (wear > 0.0) { vec3 ph = aerialPhotoG(vWorld.xz, wx.xz, wy.xz); float l = lum(ph) / max(lum(c), 0.02); c *= mix(1.0, clamp(l, 0.55, 1.5), 0.38 * wear); }
  if (tex > 0.5) { Surf s = surf(L, p * scl, gx * scl, gy * scl); float avg = L == ${SURF.CONCRETE} ? 0.37 : L == ${SURF.GRAVEL} ? 0.40 : L == ${SURF.CLAY} ? 0.44 : 0.485; c *= clamp(s.col / avg, 0.35, 1.9); tl += s.n.xy * bump; cav *= s.cav; }
  N = normalize(N + T * tl.x + B * tl.y); writeG(min(c, vec3(0.86)), N, rough, metal, flag, aux, vAo * cav);
}`;

function digits() { const c = document.createElement('canvas'); c.width = 640; c.height = 96; const x = c.getContext('2d'); x.fillStyle = '#000'; x.fillRect(0, 0, 640, 96); x.fillStyle = '#fff'; x.font = '600 92px Georgia, serif'; x.textAlign = 'center'; x.textBaseline = 'middle'; for (let i = 0; i < 10; i++) x.fillText(String(i), i * 64 + 32, 50); const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.NoColorSpace; t.generateMipmaps = true; t.minFilter = THREE.LinearMipmapLinearFilter; t.anisotropy = 8; return t; }
let mat = null;
export const houseMaterial = engine => mat ??= gMaterial({ name: 'house', vert: VERT, frag: FRAG, uniforms: { ...surfaces(engine), ...naip, tDigits: { value: digits() } } });
