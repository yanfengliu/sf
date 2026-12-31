import * as THREE from 'three';
import { FLAG, gMaterial } from '../../engine/materials.js';
import { HEADS, SPREAD, lampU } from '../../engine/lamps.near.js';
import { GRID, PHOTOCELL, REACH } from '../../engine/lamps.table.js';
import { INDOORS } from './light.js';
import { HUNG, hinges } from './hinges.js';
import { DRAUGHT, SPELL } from './draught.js';
import { M, SORTS } from './looks.js';
import { TABLE as T } from './cell.js';

// One shader for everything inside a house: patterns in real sizes, then the light of the room (light.js). The result is handed on as light given off, because the light pass knows only outdoor light; sunlight that comes in through a window is added there, from the same shadow maps as in the street.
const IDS = Object.entries(M).map(([k, v]) => `const int ${k} = ${v};`).join(' ');
// What hangs in a window is lit by the lamps of the street as well, or it would turn black where the painted panes show it. Worked out at the corners: a lamp is far away beside the width of a window. N: out of the window.
const STREET = /* glsl */`
#if defined(PLAIN) && !defined(SHADOW)
${PHOTOCELL} ${SPREAD} ${HEADS}
uniform highp usampler2D tLampCell, tLampList; uniform float uLamps; out vec3 vStreet;
vec3 street(vec3 p, vec3 N) {
  vec3 sum = vec3(0.0); if (uLamps < 0.5 || uDusk > -2.2) return sum; ivec2 c = ivec2(floor((p.xz - vec2(${GRID.x0}.0, ${GRID.z0}.0)) / ${GRID.cell}.0)); if (c.x < 0 || c.y < 0 || c.x >= ${GRID.n} || c.y >= ${GRID.n}) return sum; uint e = texelFetch(tLampCell, c, 0).r; int n = int(e & 127u), first = int(e >> 7);
  for (int j = 0; j < n; j++) { int q = first + j, i = int(texelFetch(tLampList, ivec2(q & 2047, q >> 11), 0).r); vec4 H = headOf(i); vec3 l = H.xyz - p; float r2 = dot(l, l), nl = dot(N, l); if (nl <= 0.0 || r2 > ${(REACH * REACH).toFixed(1)}) continue; vec4 K = kindOf(i); float on = lampOn(K.y), t = r2 / ${(REACH * REACH).toFixed(1)}, r = sqrt(r2); t = 1.0 - t * t; sum += uTone[int(K.z) >> 3] * (on * t * t * sent(H, K, -l / r) * nl / (r * max(r2, 0.25))); }
  return sum / PI; }
#endif
`;
// Net or drape before an open window, moved by the draught. The cloth is drawn as it hangs in still air; aUv: metres along the rail and above the middle of the window, its fold at this corner, length of the cloth. o: the way into the room.
const CLOTH = /* glsl */`
#ifdef PLAIN
uniform highp sampler2D tRoom;
${DRAUGHT}
void sway(inout vec3 p, inout vec3 was, inout vec3 n, vec4 uv, float air, float q, vec2 o) { float pull = mod(air, 8.0) * 0.16, u = floor(air / 8.0) * ${SPELL / 32};
  vec3 m = vec3(o.x, 0.0, o.y); float L = uv.w, f = uv.z, s = max(L * 0.5 - 0.01 - uv.y, 0.0); vec3 rail = p + vec3(0.0, s, 0.0) - m * f, a = blown(s, L, uv.x, pull, q, uTime, u), b = blown(s, L, uv.x, pull, q, uPrevTime, u), N0 = m * cos(a.z) + vec3(0.0, sin(a.z), 0.0), T0 = m * sin(a.z) - vec3(0.0, cos(a.z), 0.0); float out1 = dot(n, m), up = n.y;
  p = rail + m * a.x - vec3(0.0, a.y, 0.0) + N0 * f; was = rail + m * b.x - vec3(0.0, b.y, 0.0) + (m * cos(b.z) + vec3(0.0, sin(b.z), 0.0)) * f; n = n - m * out1 - vec3(0.0, up, 0.0) + N0 * out1 - T0 * up; }
#endif
`;
const VERT = /* glsl */`
${IDS}
${HUNG}
${CLOTH}
${STREET}
in vec3 position; in vec4 aN, aCol, aUv, aSd, aVis; in vec2 aRoom; flat out int vMat; flat out vec4 vS; out vec4 vUv;
#ifndef SHADOW
flat out int vRoom; out vec3 vCol; out vec4 vVis; out vec3 vNear;
#endif
void main() {
  vMat = int(aCol.a + 0.5); vS = aSd; vUv = aUv / 512.0;
#ifndef SHADOW
  vRoom = int(aRoom.x + 0.5); vCol = aCol.rgb / 255.0; vVis = aVis; vNear = vec3(mod(aRoom.y, 256.0) / 255.0, floor(aRoom.y / 256.0) / 255.0, aN.w < 0.0 ? 1.0 : aN.w);
#endif
  vec3 p = position, was = p, n = aN.xyz; if (aN.w < 0.0) hung(int(0.5 - aN.w * 127.0), p, was, n); // the leaf of a door
#ifdef PLAIN
#ifndef SHADOW
  vStreet = vec3(0.0);
#endif
  if (vMat == VEIL && aSd.w < 5.5) { int r = int(aRoom.x + 0.5); vec4 ax = texelFetch(tRoom, ivec2(1, r), 0), d = texelFetch(tRoom, ivec2(${T.LIGHT + 2} + int(aSd.w + 0.5) * 5, r), 0); vec2 o = ax.xy * d.x + ax.zw * d.y; if (aSd.z > 0.5 && aSd.y < 2.5) sway(p, was, n, vUv, aSd.z, aSd.x / 255.0, o);
#ifndef SHADOW
    vStreet = street(p, -vec3(o.x, 0.0, o.y));
#endif
  }
#endif
#ifdef SHADOW
  if (vMat == VEIL) p -= toLight(p) * 0.3; // cloth does not stand in its own light: moved along the ray, its shadow in the room stays where it is
#endif
  emit(p, was, n);
}`;
// Cloth in a window lets part of the sun through: a share of the texels of its shadow stays open.
const SHADE = /* glsl */`
${IDS}
flat in int vMat; flat in vec4 vS; in vec4 vUv; out vec4 o;
void main() { if (vMat == SHUT) discard; float n = fract(52.9829189 * fract(dot(gl_FragCoord.xy, vec2(0.06711056, 0.00583715)))); if (vMat == VEIL && vS.y < 1.5 && n < 0.42) discard; if (vMat == GLASSY && n < 0.8) discard; o = vec4(1.0); }`;

const PATTERNS = /* glsl */`
vec3 lin(vec3 c) { return c * (c * (c * 0.305306011 + 0.682171111) + 0.012522878); }
vec3 un332(float b) { int i = int(b + 0.5); return lin(vec3(float(i >> 5) + 0.5, float((i >> 2) & 7) + 0.5, float(i & 3) * 2.0 + 1.0) / 8.0); }
#define FADE(f) sat(2.0 - 3.0 * pm * (f))
float h1(float n) { return fract(sin(n * 91.3458) * 47453.5453); }
float bnd(float x, float a, float b, float w) { w = max(w, 1e-5); return sat((min(x + 0.5 * w, b) - max(x - 0.5 * w, a)) / w); } // share of a pixel w wide that lies in a..b
float ln(float x, float at, float w, float px) { return bnd(x, at - w * 0.5, at + w * 0.5, px); }
float row(float x, float P, float a, float b, float w) { vec2 X = vec2(x - 0.5 * w, x + 0.5 * w), f = floor(X / P), I = f * (b - a) + clamp(X - f * P, a, b); return (I.y - I.x) / max(w, 1e-5); } // the same for a pattern that repeats every P
float inbox(vec2 q, vec2 h, vec2 px) { return bnd(q.x, -h.x, h.x, px.x) * bnd(q.y, -h.y, h.y, px.y); }
float disc(vec2 q, float r, float px) { return sat((r - length(q)) / max(px, 1e-5) + 0.5); }
vec2 turned(vec2 p, float a) { float c = cos(a), s = sin(a); return vec2(c * p.x + s * p.y, -s * p.x + c * p.y); }
// colours of the backs of books, and of packages
const vec3 SPINES[16] = vec3[](vec3(0.62, 0.58, 0.49), vec3(0.025), vec3(0.030, 0.045, 0.095), vec3(0.17, 0.030, 0.025), vec3(0.040, 0.085, 0.055), vec3(0.33, 0.22, 0.12), vec3(0.20, 0.20, 0.19), vec3(0.70, 0.69, 0.65), vec3(0.36, 0.055, 0.035), vec3(0.075, 0.17, 0.30), vec3(0.44, 0.20, 0.06), vec3(0.075, 0.19, 0.18), vec3(0.42, 0.30, 0.09), vec3(0.52, 0.50, 0.46), vec3(0.09, 0.075, 0.065), vec3(0.24, 0.15, 0.17));
const vec3 PACKS[12] = vec3[](vec3(0.72, 0.70, 0.64), vec3(0.50, 0.055, 0.035), vec3(0.62, 0.42, 0.06), vec3(0.60, 0.24, 0.05), vec3(0.10, 0.27, 0.10), vec3(0.06, 0.15, 0.38), vec3(0.22, 0.12, 0.06), vec3(0.66, 0.60, 0.44), vec3(0.04), vec3(0.45, 0.50, 0.52), vec3(0.32, 0.05, 0.10), vec3(0.18, 0.36, 0.42));
vec3 spine(float h) { return SPINES[int(h1(h * 7.7 + 1.0) * 15.99)] * (0.75 + 0.5 * h1(h * 13.3 + 2.0)); }
vec3 hued(float h) { return PACKS[int(h1(h * 7.7 + 1.0) * 11.99)] * (0.8 + 0.4 * h1(h * 13.3 + 2.0)); }
// Wood grain, p.x along it: 0..1 around a half.
float grain(vec2 p, float seed, float fine) { p.y += 0.012 * vnoise(vec2(p.x * 2.1, p.y * 9.0) + seed * 31.0); float a = vnoise(vec2(p.x * 2.6, p.y * 70.0) + seed * 57.0), b = vnoise(vec2(p.x * 9.0, p.y * 310.0) + seed * 23.0); return mix(0.5, 0.62 * a + 0.38 * mix(0.5, b, fine), sat(fine * 1.6 + 0.25)); }
// Regular hexagons, flats one unit apart. xy: from the middle of the cell, zw: which cell.
vec4 hexes(vec2 p) { const vec2 R = vec2(1.0, 1.7320508), H = R * 0.5; vec2 a = mod(p, R) - H, b = mod(p - H, R) - H, g = dot(a, a) < dot(b, b) ? a : b; return vec4(g, p - g); }
float rib(float x, float w, float s) { float v = w * w + 0.5 * s * s; return w * w / v * x / sqrt(v) * exp(-x * x / v); } // slope of a raised line w wide, seen by a pixel s wide
struct Look { vec3 c; float rough, gloss, cav, pile, open; vec2 tilt; vec3 metal; };
// Goods on a shelf. p: along it and up (or back, where they lie on a slope and are seen from above), z: size of the whole stretch, kind: WARE in sales.js. open: where nothing stands and one sees what is behind. From afar every kind turns into its mean colour.
const vec3 GLASSES[6] = vec3[](vec3(0.016, 0.040, 0.018), vec3(0.30, 0.115, 0.022), vec3(0.055, 0.020, 0.010), vec3(0.36, 0.38, 0.35), vec3(0.014), vec3(0.020, 0.050, 0.090));
const vec3 FRUIT[10] = vec3[](vec3(0.72, 0.20, 0.015), vec3(0.42, 0.030, 0.022), vec3(0.34, 0.42, 0.055), vec3(0.76, 0.55, 0.045), vec3(0.40, 0.27, 0.13), vec3(0.50, 0.24, 0.085), vec3(0.58, 0.055, 0.020), vec3(0.060, 0.17, 0.030), vec3(0.11, 0.25, 0.045), vec3(0.045, 0.016, 0.040));
float put(float d, float px) { return sat(d / max(px, 1e-5) + 0.5); } // 1 where d is above 0, soft over a pixel
Look ware(Look k, vec2 p, vec2 z, int kind, float seed, vec2 px) {
  float run = floor(p.x / 0.9), hr = h1(seed * 17.0 + run), sg = seed * 77.0, pm = max(px.x, px.y), w = 0.1, near = 1.0, on = 1.0; vec3 c = vec3(0.3), mean = vec3(0.26, 0.205, 0.165); k.gloss = 0.5; k.rough = 0.3;
  if (kind < 2) { // cans and jars, packages
    w = 0.9 / floor(0.9 / (kind == 0 ? 0.064 + 0.028 * hr : 0.075 + 0.075 * hr)); float i = floor(p.x / w), g = floor(i / (2.0 + floor(4.0 * h1(run + seed * 9.0)))), id = h1(g * 5.1 + sg), top = z.y * (0.74 + 0.26 * h1(id * 7.0)); vec2 q = vec2(p.x / w - i - 0.5, p.y / top); near = sat(1.6 - px.x / w * 1.2);
    c = hued(id * 3.7); vec3 lb = h1(id * 5.0) > 0.4 ? vec3(0.72, 0.70, 0.64) : hued(id * 9.1); c = mix(c, lb, bnd(q.y, 0.22 + 0.2 * h1(id * 3.0), 0.72, px.y / top) * bnd(q.x, -0.42, 0.42, px.x / w)); c = mix(c, hued(id * 1.9), bnd(q.y, 0.50, 0.62, px.y / top) * bnd(q.x, -0.3, 0.3, px.x / w)); c = mix(c, vec3(0.05), 0.6 * FADE(300.0) * step(0.55, vnoise(vec2(p.x * 330.0, p.y * 700.0) + id * 50.0)) * bnd(q.y, 0.34, 0.46, px.y / top) * bnd(q.x, -0.3, 0.3, px.x / w));
    if (h1(id * 11.0) > (kind == 0 ? 0.08 : 0.7)) { c *= mix(0.80, 0.45 + 0.65 * sqrt(max(0.0, 1.0 - 4.0 * q.x * q.x)), near); k.tilt.x = q.x * 1.6 * near; } c *= 1.0 - 0.85 * row(p.x, w, 0.0, 0.006, px.x); c = mix(vec3(0.030, 0.026, 0.022), c, put(top - p.y, px.y)); near = sat(1.6 - px.x / (w * 3.0) * 1.2);
  } else if (kind == 2) { // wine and spirits
    w = 0.9 / 11.0; float i = floor(p.x / w), g = floor(i / (1.0 + floor(3.0 * hr))), id = h1(g * 5.1 + sg), top = min(z.y, 0.33) * (0.84 + 0.16 * h1(id * 7.0)), x = p.x - (i + 0.5) * w, y = p.y / top, u = h1(id * 3.0), hw = mix(0.036, 0.0135, smoothstep(0.56 + 0.10 * u, 0.78, y)), s = clamp(x / hw, -1.0, 1.0), lab = bnd(y, 0.15, 0.30 + 0.2 * u, px.y / top); near = sat(1.6 - px.x / w * 1.2);
    c = GLASSES[int(h1(id * 13.0) * 5.99)] * (0.75 + 0.9 * (1.0 - s * s) * vnoise(vec2(x * 30.0, p.y * 9.0) + id * 40.0)); c = mix(c, (h1(id * 5.0) > 0.3 ? vec3(0.66, 0.62, 0.52) : hued(id * 9.1)) * (0.5 + 0.5 * sqrt(1.0 - s * s * 0.98)), lab); c = mix(c, hued(id * 1.9) * 0.7, bnd(y, 0.22, 0.26, px.y / top) * step(abs(s), 0.75)); c = mix(c, hued(id * 6.1) * 0.8, step(0.87, y));
    k.tilt.x = s * 0.9 * near; k.gloss = mix(1.0, 0.25, lab); k.rough = mix(0.08, 0.5, lab); on = put(hw - abs(x), px.x) * put(top - p.y, px.y); mean = vec3(0.115, 0.085, 0.060);
  } else if (kind == 3) { // boxes one on the other
    w = 0.30; float hh = 0.125, i = floor(p.x / w), j = floor(p.y / hh), full = max(1.0, floor(z.y / hh) - floor(h1(i * 3.1 + sg) * 2.3)), id = h1(i * 5.1 + sg + floor(j * 0.5 + h1(i)) * 3.3), u = h1(id * 3.0); vec2 q = vec2(p.x - (i + 0.5) * w - 0.006 * (h1(i + j * 7.0 + sg) - 0.5), p.y - (j + 0.5) * hh); near = sat(1.6 - px.x / w * 2.0);
    c = u < 0.35 ? vec3(0.34, 0.23, 0.13) : u < 0.62 ? vec3(0.70, 0.69, 0.66) : u < 0.74 ? vec3(0.04) : hued(id * 3.7); vec3 ink = lum(c) > 0.25 ? vec3(0.05) : vec3(0.65); c = mix(c, ink, 0.85 * inbox(q - vec2(-0.055, 0.004), vec2(0.048, 0.013), px) * step(0.35, vnoise(vec2(q.x * 90.0, id * 50.0)))); c = mix(c, vec3(0.74), inbox(q - vec2(0.092, -0.014), vec2(0.028, 0.024), px)); c = mix(c, vec3(0.06), inbox(q - vec2(0.092, -0.018), vec2(0.022, 0.008), px) * row(q.x + 1.0, 0.004, 0.0, 0.002, px.x)); c *= mix(0.15, 1.0, inbox(q, vec2(w - 0.008, hh - 0.002) * 0.5, px)); on = put(full * hh - p.y, px.y); k.gloss = 0.25; k.rough = 0.4; mean = vec3(0.30, 0.25, 0.19);
  } else if (kind == 4) { // tins and jars, all of one kind
    w = 0.15; float i = floor(p.x / w), id = h1(run * 3.1 + sg + (hr > 0.6 ? i : 0.0)), top = min(z.y * 0.96, 0.20), x = p.x - (i + 0.5) * w, y = p.y / top, s = clamp(x / 0.06, -1.0, 1.0), lab = inbox(vec2(x, p.y - 0.42 * top), vec2(0.036, 0.17 * top), px); near = sat(1.6 - px.x / w * 1.2);
    c = id < 0.3 ? vec3(0.025, 0.045, 0.035) : id < 0.5 ? vec3(0.56, 0.51, 0.39) : id < 0.7 ? vec3(0.30, 0.035, 0.025) : id < 0.85 ? vec3(0.42, 0.27, 0.06) : vec3(0.025); c = mix(c, vec3(0.68, 0.64, 0.54), lab); c = mix(c, vec3(0.08), lab * row(p.y, 0.012, 0.0, 0.0035, px.y) * step(abs(x), 0.022)); c *= (0.5 + 0.5 * sqrt(1.0 - s * s * 0.98)) * (1.0 - 0.65 * bnd(y, 0.80, 0.815, px.y / top)); k.tilt.x = s * 0.9 * near; k.gloss = 0.7; k.rough = 0.25; on = put(0.06 - abs(x), px.x) * put(top - p.y, px.y); mean = vec3(0.17, 0.13, 0.09);
  } else if (kind == 5) { // bread and cakes on trays, from above
    w = 0.42; float i = floor(p.x / w), u = h1(i * 3.3 + sg), r = u < 0.28 ? 0.062 : u < 0.6 ? 0.042 : 0.054; vec2 g = u < 0.28 ? vec2(0.135, 0.26) : vec2(r * 2.35), o = vec2(p.x - i * w - 0.015, p.y - 0.01), a = floor(o / g), f = o - (a + 0.5) * g + (hash22(a + i * 7.0 + seed * 9.0) - 0.5) * 0.010, e = f / (g * 0.44); float id = h1(a.x * 3.1 + a.y * 7.3 + i + sg), d = length(e), on1 = put((1.0 - d) * r, pm) * step(0.0, o.x) * step(a.x, floor((w - 0.03) / g.x) - 1.0) * step(0.06, id); near = sat(1.6 - pm / r * 0.8);
    vec3 tray = h1(i * 9.0 + sg) < 0.55 ? vec3(0.66, 0.64, 0.58) : vec3(0.22), t = u < 0.28 ? vec3(0.44, 0.20, 0.060) : u < 0.46 ? vec3(0.55, 0.28, 0.085) : u < 0.60 ? vec3(0.50, 0.30, 0.13) : u < 0.74 ? vec3(0.095, 0.040, 0.018) : u < 0.87 ? vec3(0.70, 0.60, 0.46) : vec3(0.62, 0.20, 0.17); mean = mix(tray, t, 0.55) * 0.9; t *= (0.65 + 0.7 * vnoise(p * 70.0 + id * 9.0)) * (1.12 - 0.5 * d * d); if (u >= 0.6) t = mix(t, vec3(0.72, 0.68, 0.60), disc(f, r * 0.42, pm) * step(0.35, h1(u * 40.0))); if (u < 0.28) t *= 1.0 + 0.5 * row(f.y + f.x * 0.5 + 1.0, 0.05, 0.0, 0.012, px.y);
    c = mix(tray * (1.0 - 0.45 * smoothstep(1.5, 1.0, d)), t, on1); c *= 1.0 - 0.6 * row(p.x, w, 0.0, 0.008, px.x); k.tilt = e * 0.75 * on1 * near; k.gloss = 0.22 + 0.4 * step(0.6, u); k.rough = 0.45;
  } else if (kind == 6) { // fruit and vegetables in crates
    w = 0.42; float i = floor(p.x / w), v = floor(p.y / 0.55), u = h1(i * 3.3 + v * 5.7 + sg); int q = int(u * 9.99); vec3 t = FRUIT[q]; bool leafy = q == 7 || q == 8; float r = leafy ? 0.075 : q == 0 || q == 3 ? 0.036 : 0.041; vec2 o = vec2(p.x - i * w, p.y - v * 0.55), g = vec2(r * 1.9, r * 1.7); float j = floor(o.y / g.y), x = o.x + 0.5 * g.x * mod(j, 2.0), a = floor(x / g.x); vec2 f = vec2(x - (a + 0.5) * g.x, o.y - (j + 0.5) * g.y) / r; float id = h1(a * 3.1 + j * 7.3 + i * 1.7 + sg), d = length(f), rim = 1.0 - row(p.x, w, 0.011, w - 0.011, px.x) * row(p.y, 0.55, 0.011, 0.539, px.y); near = sat(1.6 - pm / r * 0.8);
    vec3 m = t * (0.75 + 0.5 * id) * (leafy ? 0.35 + 1.2 * vnoise(p * vec2(75.0, 50.0) + id * 9.0) : 0.9 + 0.2 * vnoise(p * 40.0 + id * 20.0)) * sqrt(max(0.0, 1.0 - 0.8 * d * d)); c = mix(t * 0.10, m, put((1.05 - d) * r, pm)); c = mix(c, vec3(0.42, 0.29, 0.16), rim); mean = mix(t * 0.6, vec3(0.42, 0.29, 0.16), 0.08); k.tilt = f * 0.9 * near * (1.0 - rim); k.gloss = leafy ? 0.15 : 0.4; k.rough = 0.35;
  } else if (kind == 7) { // small things on cards, on hooks
    vec2 g = vec2(0.11, 0.17), a = floor(p / g), q = p - (a + 0.5) * g; w = 0.11; float id = h1(floor(a.x / 3.0) * 5.1 + a.y * 3.7 + sg), u = h1(id * 3.0), s = u < 0.3 ? disc(q + vec2(0.0, 0.012), 0.026, pm) : u < 0.65 ? inbox(q + vec2(0.0, 0.012), vec2(0.012, 0.042), px) : inbox(q + vec2(0.0, 0.015), vec2(0.030, 0.022), px); near = sat(1.6 - px.x / w * 1.2);
    vec3 card = hued(id * 3.7), back = vec3(0.50, 0.49, 0.46); float on1 = inbox(q, vec2(0.046, 0.072), px); c = mix(back * (1.0 - 0.5 * inbox(q - vec2(0.004, -0.006), vec2(0.048, 0.074), px)), card, on1); c = mix(c, u < 0.4 ? vec3(0.05) : u < 0.7 ? vec3(0.42, 0.43, 0.44) : hued(id * 9.1), s); c = mix(c, vec3(0.70), inbox(q - vec2(0.0, 0.052), vec2(0.040, 0.010), px)); mean = mix(back, card, 0.6); k.gloss = 0.6; k.rough = 0.2;
  } else if (kind == 8) { // folded clothes in piles
    w = 0.30; float i = floor(p.x / w), hh = 0.032, top = min((3.0 + floor(h1(i * 3.1 + sg) * 6.0)) * hh, floor(z.y / hh) * hh), j = floor(p.y / hh), x = p.x - (i + 0.5) * w + 0.012 * (h1(j * 3.0 + i * 7.0 + sg) - 0.5), y = p.y / hh - j - 0.5; near = sat(1.6 - pm / hh); vec3 t = spine(h1((h1(i * 5.0 + sg) > 0.5 ? 0.0 : floor(j * 0.5)) * 3.3 + i * 7.7 + sg)); mean = t * 0.6; c = t * mix(0.8, 0.35 + 0.75 * sqrt(max(0.0, 1.0 - 4.0 * y * y)), near) * (0.9 + 0.2 * vnoise(p * vec2(20.0, 60.0))); k.tilt.y = y * 1.6 * near; k.gloss = 0.0; k.pile = 1.0; on = put(0.135 - abs(x), px.x) * put(top - p.y, px.y); near = max(near, step(pm, 0.1));
  } else if (kind == 9) { // jewels, watches, glasses on velvet
    w = 0.07; vec2 a = floor(p / w), q = p - (a + 0.5) * w; float id = h1(a.x * 3.1 + a.y * 7.3 + sg), tr = floor(p.x / 0.42), v = h1(tr * 3.0 + sg), r = length(q), e = v < 0.55 ? 0.0105 : 0.019, ring = put(0.0022 - abs(r - e), pm) * step(0.1, id), gem = disc(q - vec2(0.0, e), 0.0045, pm) * step(0.1, id); near = sat(1.6 - pm / 0.02);
    vec3 bed = v < 0.4 ? vec3(0.015, 0.018, 0.045) : v < 0.7 ? vec3(0.62, 0.58, 0.50) : vec3(0.012), me = h1(id * 5.0 + tr) < 0.55 ? vec3(0.86, 0.60, 0.22) : vec3(0.72, 0.73, 0.74); c = mix(bed, me, ring); c = mix(c, h1(id * 9.0) < 0.5 ? vec3(0.9) : hued(id * 3.0), gem); mean = mix(bed, me, 0.08); c = mix(c, vec3(0.30, 0.20, 0.10), 1.0 - row(p.x, 0.42, 0.005, 0.415, px.x)); k.gloss = max(ring, gem); k.rough = 0.12;
  } else if (kind == 10) { // gifts, toys, old things: every one of another outline
    w = 0.15; float i = floor(p.x / w), id = h1(i * 5.1 + sg), u = h1(id * 3.0), top = min(z.y, 0.34) * (0.45 + 0.5 * h1(id * 7.0)), x = p.x - (i + 0.5) * w - 0.02 * (id - 0.5), y = p.y / top, hw = u < 0.34 ? 0.020 + 0.036 * sin(PI * pow(sat(y), 0.7)) : u < 0.62 ? 0.056 : u < 0.80 ? sqrt(max(0.0, y * (1.0 - y))) * min(top, 0.13) : 0.030 + 0.016 * sin(y * 15.0 + id * 9.0), s = clamp(x / max(hw, 0.004), -1.0, 1.0); near = sat(1.6 - px.x / w * 1.2);
    c = h1(id * 5.0) < 0.5 ? hued(id * 3.7) : spine(id * 4.1); if (u >= 0.34 && u < 0.62) { vec2 e = vec2(x, p.y - 0.5 * top); c = mix(c, mix(hued(id * 9.0), vec3(0.62, 0.58, 0.48), step(0.0, e.y + 0.4 * e.x)), inbox(e, vec2(0.043, top * 0.5 - 0.013), px)); } else { c = mix(c, hued(id * 1.9), 0.8 * bnd(y, 0.42, 0.56, px.y / top)); c *= 0.5 + 0.5 * sqrt(1.0 - s * s * 0.98); k.tilt.x = s * 0.9 * near; } on = put(hw - abs(x), px.x) * put(top - p.y, px.y); mean = vec3(0.17, 0.125, 0.095);
  } else if (kind == 11) { // shoes from the side
    w = 0.30; float i = floor(p.x / w), id = h1(i * 5.1 + sg), u = (p.x - i * w - 0.015) / 0.27, sport = step(h1(id * 3.0), 0.35), heel = 0.05 * step(0.62, h1(id * 11.0)) * (1.0 - sport), sole = 0.012 + 0.014 * sport + heel * smoothstep(0.35, 0.95, u), tall = 0.12 * step(0.86, h1(id * 7.0)), up = sole + mix(0.050, 0.085 + tall, smoothstep(0.40, 0.72, u)) * sqrt(sat(u * 7.0)) * sqrt(sat((1.0 - u) * 9.0)); near = sat(1.6 - px.x / 0.07);
    vec3 t = sport > 0.5 ? hued(id * 3.7) : (id < 0.35 ? vec3(0.03) : id < 0.7 ? vec3(0.17, 0.075, 0.035) : spine(id * 4.1)); c = mix(t * (0.75 + 0.5 * sat(p.y / max(up, 0.01))), sport > 0.5 ? vec3(0.68) : vec3(0.05), put(sole - p.y, px.y)); c = mix(c, vec3(0.02), put(p.y - up + 0.010, px.y) * bnd(u, 0.55, 0.92, px.x / 0.27)); if (sport > 0.5) c = mix(c, vec3(0.7), bnd(u, 0.42, 0.62, px.x / 0.27) * row(p.y, 0.014, 0.0, 0.005, px.y)); on = put(up - p.y, px.y) * step(0.0, u) * step(u, 1.0) * (1.0 - step(0.01, heel) * put(sole - 0.010 - p.y, px.y) * bnd(u, 0.30, 0.86, px.x / 0.27)); k.gloss = 0.55; k.rough = 0.3; mean = vec3(0.13, 0.095, 0.070);
  } else if (kind == 13) { // meat and fish on trays, from above
    w = 0.34; float i = floor(p.x / w), v = floor(p.y / 0.30), u = h1(i * 3.3 + v * 5.7 + sg); vec2 o = vec2(p.x - i * w, p.y - v * 0.30), q = o - vec2(w, 0.30) * 0.5; float in1 = inbox(q, vec2(0.152, 0.132), px), m = vnoise(p * vec2(130.0, 45.0) + u * 90.0), b = vnoise(p * vec2(18.0, 26.0) + u * 50.0); near = sat(1.6 - pm / 0.03); vec3 t;
    if (u < 0.4) { t = mix(vec3(0.34, 0.040, 0.036), vec3(0.70, 0.48, 0.40), smoothstep(0.62, 0.74, m)); float e = row(o.y + 0.18 * o.x + 1.0, 0.062, 0.004, 0.056, px.y); t *= 0.35 + 0.65 * e; mean = vec3(0.34, 0.085, 0.070); } else if (u < 0.6) { float y = fract((o.y + 0.02 * b) / 0.03) - 0.5; t = vec3(0.46, 0.15, 0.085) * sqrt(max(0.05, 1.0 - 4.0 * y * y)) * (0.8 + 0.4 * m); k.tilt.y = y * 1.4 * near; mean = vec3(0.34, 0.11, 0.065); } else if (u < 0.78) { t = vec3(0.68, 0.40, 0.28) * (0.45 + 0.75 * smoothstep(0.25, 0.6, b)); k.tilt = (vec2(b, vnoise(p * vec2(18.0, 26.0) + 9.0)) - 0.5) * 1.2 * near; mean = vec3(0.56, 0.33, 0.23); } else { bool red = u > 0.9; float y = fract(o.x / 0.075) - 0.5; t = red ? mix(vec3(0.70, 0.22, 0.080), vec3(0.75, 0.52, 0.42), 0.7 * row(o.y + 0.25 * abs(y) + 1.0, 0.018, 0.0, 0.004, px.y)) : mix(vec3(0.46, 0.48, 0.48), vec3(0.08, 0.10, 0.12), smoothstep(0.05, 0.35, y)); t *= 0.4 + 0.6 * smoothstep(0.5, 0.40, abs(y)); mean = t * 0.8; }
    c = mix(vec3(0.08, 0.20, 0.035) * (0.4 + 1.2 * vnoise(p * 90.0)), mix(vec3(0.68), t, inbox(q, vec2(0.142, 0.122), px)), in1); k.gloss = 0.8; k.rough = 0.2;
  } else { // dried things and herbs in open crates, from above
    w = 0.32; float i = floor(p.x / w), v = floor(p.y / 0.40), u = h1(i * 3.3 + v * 5.7 + sg), n = vnoise(p * mix(60.0, 170.0, h1(u * 7.0)) + u * 50.0), rim = 1.0 - row(p.x, w, 0.011, w - 0.011, px.x) * row(p.y, 0.40, 0.011, 0.389, px.y); vec3 t = u < 0.2 ? vec3(0.20, 0.10, 0.045) : u < 0.4 ? vec3(0.36, 0.22, 0.10) : u < 0.55 ? vec3(0.38, 0.075, 0.030) : u < 0.7 ? vec3(0.10, 0.12, 0.040) : u < 0.85 ? vec3(0.56, 0.42, 0.24) : vec3(0.055, 0.035, 0.028); mean = t; near = FADE(60.0); c = t * (0.30 + 1.4 * n); k.tilt = (vec2(n, vnoise(p * 110.0 + 9.0)) - 0.5) * 1.1 * near; c = mix(c, vec3(0.42, 0.29, 0.16), rim); k.gloss = 0.1; k.rough = 0.6;
  }
  k.open = (1.0 - on) * near; k.c = mix(mean, mix(vec3(0.03), c, on), near); return k;
}
`;

// What each material looks like: one branch of looks() each. A shader gets those of its own sort only (SORTS in looks.js).
const LOOKS = /* glsl */`
  if (m == PAINT) { k.gloss = S.y / 255.0; k.rough = mix(0.8, 0.22, k.gloss); c *= 0.985 + 0.03 * vnoise(p * vec2(1.3, 0.8) + seed * 40.0); k.tilt = (vec2(vnoise(p * 420.0), vnoise(p * 420.0 + 9.0)) - 0.5) * 0.016 * fine; k.gloss *= 0.8; }
  else if (m == PAPER) { int kind = int(S.y + 0.5); vec3 d = un332(S.z); float a = 0.0; k.gloss = 0.05;
    if (kind == 0) a = row(p.x, 0.106, 0.0, 0.053, px.x) * 0.55 + 0.45 * row(p.x, 0.106, 0.062, 0.066, px.x) + 0.45 * row(p.x, 0.106, 0.093, 0.097, px.x);
    else if (kind == 1) { vec2 q = p / vec2(0.265, 0.38); float col = floor(q.x); q.y += 0.5 * mod(col, 2.0); vec2 f = vec2(fract(q.x) - 0.5, fract(q.y) - 0.5); float r = length(f * vec2(1.0, 0.82)), t = atan(f.y, abs(f.x)), e = 0.30 + 0.09 * cos(t * 6.0) - 0.05 * cos(t * 10.0); a = smoothstep(0.02 + px.x * 4.0, 0.0, abs(r - e) - 0.028) + smoothstep(0.02 + px.x * 4.0, 0.0, r - 0.11 - 0.03 * cos(t * 5.0)); a = min(a, 1.0) * 0.75; }
    else if (kind == 2) { vec2 g = p / 0.15, i = floor(g), f = fract(g) - 0.5 - (hash22(i + seed * 50.0) - 0.5) * 0.35; float t = atan(f.y, f.x) + h1(i.x + i.y * 7.0) * 6.0, r = length(f); a = smoothstep(px.x * 7.0 + 0.02, 0.0, r - 0.10 - 0.055 * cos(t * 5.0)); vec2 l = turned(f, 2.0 + h1(i.x * 3.0 + i.y) * 4.0) - vec2(0.24, 0.0); a = max(a, 0.7 * smoothstep(1.3, 1.0, length(l / vec2(0.13, 0.045)))); }
    else if (kind == 3) { vec2 q = vec2(p.x + p.y, p.x - p.y) / 0.17; a = 0.8 * max(1.0 - row(q.x, 1.0, 0.03, 0.97, px.x * 8.0), 1.0 - row(q.y, 1.0, 0.03, 0.97, px.x * 8.0)); vec2 f = fract(q + 0.5) - 0.5; a = max(a, disc(f, 0.09, px.x * 8.0)); }
    else if (kind == 4) { vec2 q = p / 0.12, f = abs(fract(q) - 0.5); float d1 = f.x + f.y; a = 0.7 * smoothstep(0.03 + px.x * 9.0, 0.0, abs(d1 - 0.42) - 0.03) + 0.5 * smoothstep(px.x * 9.0 + 0.01, 0.0, d1 - 0.13); }
    else a = 0.30 * vnoise(p * vec2(26.0, 3.0) + seed * 9.0) + 0.25 * vnoise(p * vec2(140.0, 9.0)) * fine;
    c = mix(c, d, sat(a) * 0.55); c *= 0.97 + 0.05 * vnoise(p * 0.8 + seed * 20.0); c *= 1.0 - 0.10 * row(p.x, 0.53, 0.0, 0.0012, px.x) * mid; }
  else if (m == TILE) { float w = S.y * 0.002; int kind = int(S.z + 0.5); vec3 d = un332(S.w), gr = lin(vec3(0.70, 0.68, 0.63)); if (lum(c) < 0.1) gr = lin(vec3(0.42)); k.gloss = 0.75; k.rough = 0.22;
    if (kind == 2) { vec4 h = hexes(p / w); vec2 a = abs(h.xy); float e = 0.5 - max(a.x, dot(a, vec2(0.5, 0.8660254))), g = px.x / w, in1 = sat((e - 0.045) / max(g, 0.02) + 0.5); vec2 id = floor(h.zw * vec2(2.0, 1.1547) + 0.5); float t = h1(id.x * 1.7 + id.y * 13.1 + seed); in1 = mix(in1, 0.83, sat(g * 1.6 - 0.8)); vec2 F = floor(id / vec2(12.0, 6.0) + 0.5) * vec2(12.0, 6.0), v = id - F; float dot1 = step(abs(v.x) + abs(v.y) * 0.5, 0.6); c = mix(c * (0.94 + 0.10 * t), d, dot1 * step(0.35, h1(seed * 7.0)) * sat(1.4 - g)); c = mix(gr * 0.75, c, in1); k.gloss *= in1; }
    else { vec2 z = kind == 1 ? vec2(w * 2.0, w) : vec2(w), q = p; float r = floor(q.y / z.y); if (kind == 1) q.x += 0.5 * z.x * mod(r, 2.0); vec2 i = floor(q / z), f = q - i * z; float g = 0.0035, in1 = row(q.x, z.x, g * 0.5, z.x - g * 0.5, px.x) * row(q.y, z.y, g * 0.5, z.y - g * 0.5, px.y), t = h1(i.x * 1.3 + i.y * 17.7 + seed * 5.0); if (kind == 3) { float ck = mod(i.x + i.y, 2.0); c = mix(mix(c, d, 0.5), mix(c, d, ck), sat(1.6 - pm / w)); } vec2 b = min(f, z - f); k.tilt = vec2(f.x < z.x * 0.5 ? -1.0 : 1.0, f.y < z.y * 0.5 ? -1.0 : 1.0) * vec2(smoothstep(0.006, 0.001, b.x), smoothstep(0.006, 0.001, b.y)) * 0.35 * fine + (vec2(t, h1(t * 9.0)) - 0.5) * 0.035 * mid; c = mix(gr * 0.8, c * (0.95 + 0.09 * t), in1); k.gloss *= in1; } }
  else if (m == STRIP) { float w = S.y * 0.001; int kind = int(S.w + 0.5); if (kind == 2) w = max(w, 0.12); vec2 q = p; if (kind == 1) { vec2 b = floor(q / 0.23); if (mod(b.x + b.y, 2.0) > 0.5) q = q.yx; } float i = floor(q.y / w), y = q.y - i * w, L = 0.55 + 1.5 * h1(i * 3.3 + seed * 11.0), x = q.x + 9.0 * h1(i * 1.9 + seed * 17.0), j = floor(x / L), id = h1(i * 7.1 + j * 3.7 + seed * 29.0), far = sat(1.7 - px.y / w), gr = grain(vec2(q.x + id * 7.0, q.y), id, fine);
    float tone = mix(1.0, 0.87 + 0.26 * id, far) * (0.82 + 0.36 * gr), seam = max(row(q.y, w, 0.0, 0.0011, px.y), row(x, L, 0.0, 0.0011, px.x)); c *= tone; c = mix(c, c * vec3(1.10, 0.95, 0.80), (h1(id * 5.0) - 0.5) * 0.7 * far); c *= 1.0 - 0.72 * seam; k.gloss = S.z / 255.0 * (0.92 - 0.25 * vnoise(p * 1.4 + seed * 30.0)); k.rough = 0.30 + 0.16 * vnoise(p * 2.3 + 7.0); k.tilt = vec2((h1(id * 3.0) - 0.5) * 0.012, (h1(id * 9.0) - 0.5) * 0.02 + (y < 0.0025 ? -0.25 : y > w - 0.0025 ? 0.25 : 0.0) * fine); }
  else if (m == CARPET) { int kind = int(S.y + 0.5); vec3 d = un332(S.z); float a = 0.0, n = vnoise(p * 330.0) * 0.6 + vnoise(p * 150.0) * 0.4; k.pile = 1.0;
    if (kind == 1) a = step(0.62, vnoise(p * 170.0 + seed * 9.0)) * fine + 0.25 * (1.0 - fine); else if (kind == 2) { vec2 q = vec2(p.x + p.y, p.x - p.y) / 0.36, f = abs(fract(q) - 0.5); a = smoothstep(px.x * 6.0 + 0.015, 0.0, abs(max(f.x, f.y) - 0.46) - 0.02) + disc(fract(q) - 0.5, 0.10, px.x * 4.0) * 0.8; } else if (kind == 3) { vec2 q = p / 0.62; q.x += 0.5 * mod(floor(q.y), 2.0); vec2 f = fract(q) - 0.5; float r = length(f), t = atan(f.y, f.x), e = 0.27 + 0.07 * cos(t * 8.0); a = smoothstep(px.x * 4.0 + 0.012, 0.0, abs(r - e) - 0.022) + smoothstep(px.x * 4.0 + 0.012, 0.0, r - 0.10 - 0.035 * cos(t * 6.0)); }
    c = mix(c, d, sat(a) * 0.75); c *= mix(1.0, 0.72 + 0.52 * n, fine) * (0.93 + 0.12 * vnoise(p * 1.7 + seed * 30.0)); k.tilt = (vec2(vnoise(p * 300.0 + 3.0), vnoise(p * 300.0 + 11.0)) - 0.5) * 0.7 * fine; }
  else if (m == LINO && S.y > 3.5) { // ceilings: tiles in a metal grid, pressed metal
    if (S.y < 4.5) { const vec2 T = vec2(0.61, 1.22); vec2 i = floor(p / T), q = p + 0.0115; float bar = max(row(q.x, T.x, 0.0, 0.023, px.x), row(q.y, T.y, 0.0, 0.023, px.y)), by = max(row(q.x + 0.006, T.x, 0.0, 0.035, px.x), row(q.y + 0.006, T.y, 0.0, 0.035, px.y)), h = h1(i.x * 3.1 + i.y * 7.7 + seed * 40.0), pit = smoothstep(0.66, 0.74, vnoise(p * vec2(330.0, 250.0) + seed * 9.0)) * 0.34 + smoothstep(0.58, 0.72, vnoise(p * vec2(95.0, 42.0) + h * 30.0)) * 0.13; c *= (0.965 + 0.05 * h) * (1.0 - mix(0.055, pit, fine));
      if (h1(h * 17.0 + 3.0) > 0.982) { vec2 f = p - (i + vec2(0.35, 0.6)) * T; float r = length(f) + 0.07 * (vnoise(p * 9.0) - 0.5); c *= mix(vec3(1.0), vec3(0.80, 0.68, 0.48), smoothstep(0.19, 0.15, r) * 0.45 + 0.55 * smoothstep(0.03, 0.0, abs(r - 0.165))); } // where the roof once leaked
      c = mix(c * (1.0 - 0.30 * max(by - bar, 0.0)), vec3(0.74, 0.74, 0.71), bar); k.gloss = 0.10 * bar; k.rough = 0.5; }
    else { const float T = 0.61; vec2 q = (fract(p / T) - 0.5) * 2.0, a = abs(q), s2 = px * 2.0 / T, g = a.x > a.y ? vec2(sign(q.x), 0.0) : vec2(0.0, sign(q.y)); float d = max(a.x, a.y), sd = a.x > a.y ? s2.x : s2.y, r = length(q), sr = max(s2.x, s2.y), in1 = smoothstep(0.76, 0.70, d); vec2 u = q / max(r, 1e-3); float petal = 0.055 * cos(atan(q.y, q.x) * 8.0) * sat(1.5 - sr * 6.0), cor = length(a - vec2(0.62)); vec2 uc = (a - vec2(0.62)) / max(cor, 1e-3) * sign(q);
      k.tilt = 1.5 * g * rib(d - 0.93, 0.045, sd) + 0.9 * g * rib(d - 0.80, 0.030, sd) + in1 * (1.3 * u * rib(r - 0.44 - petal, 0.050, sr) + 0.8 * u * rib(r - 0.28 + petal, 0.035, sr) + 1.1 * u * rib(r, 0.10, sr) + 0.9 * uc * rib(cor, 0.055, sr)); float seam = max(row(p.x + 0.0015, T, 0.0, 0.003, px.x), row(p.y + 0.0015, T, 0.0, 0.003, px.y)); c *= (1.0 - 0.45 * seam) * (0.97 + 0.05 * vnoise(p * 2.0 + seed * 20.0)); k.gloss = 0.30; k.rough = 0.44; } }
  else if (m == LINO) { int kind = int(S.y + 0.5); vec3 d = un332(S.z); float w = max(S.w * 0.002, 0.1); k.gloss = 0.55; k.rough = 0.34; vec2 i = floor(p / w); if (kind == 1) { float a = row(p.x, 2.0 * w, 0.0, w, px.x), b = row(p.y, 2.0 * w, 0.0, w, px.y); c = mix(c, d, a * b + (1.0 - a) * (1.0 - b)); } else if (kind == 2) { vec4 q = vec4(vnoise(p * 210.0 + seed * 9.0), vnoise(p * 190.0 + 31.0), 0.0, 0.0); c *= 1.0 + (-0.35 * smoothstep(0.70, 0.76, q.x) + 0.30 * smoothstep(0.72, 0.78, q.y)) * fine; w = 0.305; } else if (kind == 3) { vec2 f = abs(fract(p / w) - 0.5); c = mix(c, d, smoothstep(px.x / w * 2.0 + 0.01, 0.0, abs(f.x + f.y - 0.5) - 0.06) * 0.8); }
    float mar = vnoise(vec2(p.x * 3.0, p.y * 11.0) + i * 3.0 + vnoise(p * 6.0) * 2.0); c *= (0.93 + 0.12 * mar) * (0.98 + 0.04 * h1(i.x * 3.0 + i.y * 7.0)); if (kind > 0) c *= 1.0 - 0.35 * max(row(p.x, w, 0.0, 0.0008, px.x), row(p.y, w, 0.0, 0.0008, px.y)); k.tilt = (vec2(vnoise(p * 5.0), vnoise(p * 5.0 + 9.0)) - 0.5) * 0.02; }
  else if (m == CONCRETE && S.y > 1.5) { float b = p.y / 0.14, far = FADE(9.0); c *= 0.93 + 0.07 * vnoise(p * vec2(0.7, 3.1) + seed * 20.0) + 0.05 * mix(0.5, h1(floor(b) + seed * 9.0), far) + 0.04 * vnoise(p * 60.0) * mid; c *= 1.0 - 0.26 * row(p.y, 0.14, 0.0, 0.004, px.y) - 0.35 * max(row(p.x, 2.44, 0.0, 0.007, px.x), row(p.y, 1.26, 0.0, 0.007, px.y)); c *= 1.0 - 0.3 * smoothstep(0.80, 0.86, vnoise(p * 23.0 + 5.0)) * mid; } // a slab that shows the boards it was cast against
  else if (m == CONCRETE) { c *= 0.80 + 0.26 * vnoise(p * 1.1 + seed * 20.0) + 0.14 * vnoise(p * 7.0) + 0.08 * (vnoise(p * 90.0) - 0.5) * mid; c *= 1.0 - (S.y > 0.5 ? 0.07 : 0.20) * smoothstep(0.60, 0.92, vnoise(p * 1.9 + seed * 50.0)); k.gloss = S.y > 0.5 ? 0.5 : 0.08; k.rough = S.y > 0.5 ? 0.28 : 0.8; c *= 1.0 - 0.5 * max(row(p.x, 3.0, 0.0, 0.006, px.x), row(p.y, 3.0, 0.0, 0.006, px.y)); }
  else if (m == WOOD) { float g = grain(p, seed, fine), f = smoothstep(0.55, 0.95, vnoise(vec2(p.x * 1.1, p.y * 13.0) + seed * 91.0)), bare = 1.0 - 0.9 * smoothstep(0.42, 0.66, lum(c)); c *= mix(1.0, (0.74 + 0.52 * g) * (1.0 - 0.22 * f), bare); k.gloss = S.y / 255.0 * 0.85; k.rough = mix(0.65, 0.25, S.y / 255.0); k.tilt = vec2(0.0, (g - 0.5) * 0.06 * fine); }
  else if (m == CLOTH || m == LEATHER || m == WICKER) { int kind = m == CLOTH ? int(S.y + 0.5) : m == LEATHER ? 9 : 10; vec3 d = un332(S.z); k.pile = kind == 9 ? 0.0 : kind == 5 ? 2.2 : 1.0;
    if (kind == 1) c = mix(c, d, row(p.x, 0.045, 0.0, 0.016, px.x) * 0.85); else if (kind == 2) { float a = row(p.x, 0.12, 0.0, 0.045, px.x), b = row(p.y, 0.12, 0.0, 0.045, px.y), e = max(row(p.x, 0.12, 0.08, 0.086, px.x), row(p.y, 0.12, 0.08, 0.086, px.y)); c = mix(c, d, 0.42 * (a + b)); c = mix(c, vec3(0.6), e * 0.5); } else if (kind == 3) { vec2 g = p / 0.11, i = floor(g), f = fract(g) - 0.5 - (hash22(i + seed * 50.0) - 0.5) * 0.4; float t = atan(f.y, f.x) + 6.0 * h1(i.x + i.y * 5.0), r = length(f); c = mix(c, d, smoothstep(px.x * 9.0 + 0.03, 0.0, r - 0.15 - 0.07 * cos(t * 5.0))); vec2 l = turned(f, 3.0 * h1(i.x * 3.0 - i.y)) - vec2(0.25, 0.0); c = mix(c, vec3(0.10, 0.15, 0.08), 0.7 * smoothstep(1.3, 1.0, length(l / vec2(0.14, 0.05)))); } else if (kind == 4) { vec2 g = p / 0.04; g.x += 0.5 * mod(floor(g.y), 2.0); c = mix(c, d, disc(fract(g) - 0.5, 0.2, px.x * 25.0)); }
    if (kind == 9) { vec2 g = p * 260.0; float n = vnoise(g) * 0.6 + vnoise(g * 0.43 + 7.0) * 0.4; c *= 0.86 + 0.14 * n + 0.10 * vnoise(p * 4.0 + seed * 9.0); k.tilt = (vec2(vnoise(g + 3.0), vnoise(g + 9.0)) - 0.5) * 0.22 * fine; k.gloss = S.y / 255.0; k.rough = 0.42; }
    else if (kind == 10) { vec2 g = p / vec2(0.02, 0.009); float r = floor(g.y); g.x += 0.5 * mod(r, 2.0); vec2 f = fract(g) - 0.5; float up = cos(f.x * PI) * cos(f.y * PI); c *= mix(0.75, 0.45 + 0.75 * up, mid) * (0.85 + 0.3 * h1(floor(g.x) + r * 9.0)); k.tilt = f * 0.7 * mid; }
    else if (kind == 6) { vec2 g = p / vec2(0.012, 0.009); g.y += abs(fract(g.x) - 0.5); vec2 f = fract(g) - 0.5; c *= mix(0.88, 0.70 + 0.40 * cos(f.x * PI) * cos(f.y * 2.4), mid); k.tilt = f * vec2(0.8, 0.5) * mid; }
    else { vec2 g = p * 700.0; float n = vnoise(p * 480.0) * 0.5 + vnoise(p * vec2(900.0, 90.0)) * 0.25 + vnoise(p * vec2(90.0, 900.0)) * 0.25; c *= mix(1.0, (kind == 5 ? 0.86 : 0.76) + (kind == 5 ? 0.28 : 0.46) * n, fine) * (0.94 + 0.12 * vnoise(p * 3.0 + seed * 30.0)); k.tilt = (vec2(vnoise(g * 0.5), vnoise(g * 0.5 + 7.0)) - 0.5) * 0.35 * fine; } }
  else if (m == RUG) { int kind = int(S.y + 0.5); vec3 d = un332(S.z), e = un332(S.w), c0 = c; vec2 h = uv.zw, q = abs(p), b = h - q; float ed = min(b.x, b.y), w = pm; k.pile = 1.0;
    if (kind == 1 || kind == 5) { float bw = min(0.34, min(h.x, h.y) * 0.34), t = b.x < b.y ? p.y : p.x; float f1 = bnd(ed, 0.02, 0.05, w) + bnd(ed, bw - 0.05, bw - 0.02, w) + bnd(ed, bw * 0.30, bw * 0.30 + 0.012, w) + bnd(ed, bw * 0.72, bw * 0.72 + 0.012, w); if (ed < bw) { c = mix(c, d, 0.75 * bnd(ed, bw * 0.32, bw * 0.72, w)); vec2 g = vec2(t / (bw * 0.42), (ed / bw - 0.52) * 2.6), f = vec2(fract(g.x) - 0.5, g.y); float r = length(f * vec2(1.0, 0.9)), an = atan(f.y, f.x); c = mix(c, e, smoothstep(w * 8.0 + 0.03, 0.0, r - 0.24 - 0.08 * cos(an * 6.0 + floor(g.x)))); c = mix(c, c0 * 0.6, smoothstep(w * 8.0 + 0.03, 0.0, r - 0.09)); }
      else { vec2 z = p / (h - bw); float r = length(z * vec2(1.0, 1.0)), an = atan(p.y, p.x), md = 0.42 + 0.05 * cos(an * 16.0) + 0.05 * cos(an * 8.0); vec2 g = p / 0.13, i = floor(g), f = fract(g) - 0.5; float fl = length(f), a1 = atan(f.y, f.x) + h1(i.x + i.y * 3.0) * 6.0, fig = smoothstep(w * 9.0 + 0.04, 0.0, fl - 0.17 - 0.09 * cos(a1 * 5.0)), vine = smoothstep(w * 9.0 + 0.05, 0.0, abs(fl - 0.40) - 0.03); c = mix(c, h1(i.x * 5.0 + i.y) > 0.5 ? d : e, 0.8 * fig); c = mix(c, d * 0.8, 0.4 * vine); float med = smoothstep(md + 0.01 + w * 2.0, md, r); vec3 mc = mix(d * 0.8, e, smoothstep(0.03 + w * 9.0, 0.0, fl - 0.20 - 0.08 * cos(a1 * 4.0)) * 0.8); mc = mix(mc, c0 * 1.1, smoothstep(0.14 + w, 0.13, r)); c = mix(c, mc, med); c = mix(c, e, smoothstep(w * 2.0 + 0.012, 0.0, abs(r - md) - 0.006)); float cor = length(abs(z) - 1.0); c = mix(c, d * 0.8, smoothstep(0.36 + w, 0.35, cor)); } c = mix(c, e, 0.75 * sat(f1)); float age = kind == 5 ? 0.55 : 0.12; c = mix(c, vec3(lum(c)) * vec3(1.05, 1.0, 0.92) + 0.06, age * vnoise(p * 2.0 + seed * 40.0)); }
    else if (kind == 2) { float y = (h.x > h.y ? p.x : p.y) + 9.0, i = floor(y / 0.11), r = h1(i * 3.0 + seed * 50.0); vec3 a = r < 0.45 ? c : r < 0.72 ? d : r < 0.9 ? e : c0 * 0.35; float z = (h.x > h.y ? p.y : p.x), zz = abs(fract(z / 0.09) - 0.5) * 2.0, f = fract(y / 0.11); if (h1(i + seed * 9.0) > 0.6) a = mix(a, e, smoothstep(w * 20.0 + 0.05, 0.0, f - zz)); c = a; }
    else if (kind == 3) { vec2 g = p / 0.42 + seed * 7.0; float a = turned(g, 0.5).x, a2 = turned(g, 2.1).x; vec2 i = vec2(floor(a), floor(a2)); float r = h1(i.x * 3.0 + i.y * 11.0 + seed); c = r < 0.4 ? c : r < 0.62 ? d : r < 0.8 ? e : c * 0.55; c = mix(c, vec3(0.62, 0.60, 0.54), max(1.0 - row(a, 1.0, 0.02, 0.98, w * 2.6), 1.0 - row(a2, 1.0, 0.02, 0.98, w * 2.6)) * 0.7); }
    else if (kind == 4) { vec2 g = vec2(p.x + p.y, p.x - p.y) / 0.30; float a = max(1.0 - row(g.x, 1.0, 0.04, 0.96, w * 4.5), 1.0 - row(g.y, 1.0, 0.04, 0.96, w * 4.5)); c = mix(c, d, a * 0.85); }
    c *= 1.0 - 0.35 * bnd(ed, 0.0, 0.012, w); c *= mix(1.0, 0.70 + 0.55 * vnoise(p * vec2(380.0, 260.0)), fine) * (0.92 + 0.14 * vnoise(p * 2.7 + seed * 9.0)); k.tilt = (vec2(vnoise(p * 260.0), vnoise(p * 260.0 + 9.0)) - 0.5) * 0.6 * fine; }
  else if (m == METAL) { k.metal = c; k.rough = max(S.y / 255.0, 0.06); c *= 0.0; k.gloss = 1.0; k.tilt = (vec2(vnoise(p * vec2(30.0, 700.0)), vnoise(p * 9.0)) - 0.5) * 0.05 * k.rough * fine; }
  else if (m == CHINA || m == PLASTIC) { k.gloss = m == CHINA ? 1.0 : 0.35 + 0.65 * S.y / 255.0; k.rough = m == CHINA ? max(S.y / 255.0 * 0.6, 0.05) : mix(0.55, 0.12, S.y / 255.0); }
  else if (m == BOOKS) { vec2 z = uv.zw; float w = 0.034, i = floor(p.x / w), f = p.x - i * w, a = 0.30 * (h1(i * 3.0 + seed * 40.0) - 0.5) * w; if (f < w * 0.2 + a && i > 0.0) { i -= 1.0; } float id = h1(i * 5.7 + seed * 63.0), top = z.y * (0.74 + 0.26 * h1(id * 9.0)); vec3 b = spine(id); float gap = row(p.x, w, 0.0, 0.003, px.x), y = p.y / top; b = mix(b, vec3(0.60, 0.52, 0.34), 0.75 * step(0.4, h1(id * 5.0)) * (bnd(y, 0.78, 0.80, px.y / top) + bnd(y, 0.20, 0.215, px.y / top) + bnd(y, 0.60, 0.74, px.y / top) * step(0.35, vnoise(vec2(p.x * 60.0, p.y * 240.0))) * 0.8)); c = mix(vec3(0.02, 0.016, 0.012), b * (1.0 - 0.7 * gap), smoothstep(top + px.y, top, p.y)); k.gloss = 0.2 * step(0.5, h1(id * 3.0)); k.rough = 0.45; k.cav = 1.0 - 0.4 * gap; }
  else if (m == ART) { c = art(p, uv.zw, c, un332(S.z), un332(S.w), seed, int(S.y + 0.5), px); k.gloss = 0.5; k.rough = 0.12; }
  else if (m == BOARD) { if (S.y < 0.5) { float a = vnoise(p * vec2(3.0, 7.0) + seed * 9.0), t = smoothstep(0.60, 0.66, vnoise(p * vec2(26.0, 60.0) + seed * 40.0)) * step(0.42, fract(p.y / 0.13)) * step(0.4, vnoise(p * vec2(1.4, 3.0) + 9.0)); bool dark = lum(c) < 0.2; c = dark ? mix(c * (0.9 + 0.9 * a * 0.3), vec3(0.62), t * 0.7 * mid) : mix(c, vec3(0.05, 0.08, 0.25), t * 0.8 * mid); k.gloss = dark ? 0.05 : 0.6; k.rough = 0.25; } else { c *= 0.70 + 0.55 * vnoise(p * 240.0); vec2 g = p / vec2(0.24, 0.31), i = floor(g), f = (fract(g) - 0.5) * vec2(0.24, 0.31) + (hash22(i + seed * 30.0) - 0.5) * 0.06; float on = step(0.3, h1(i.x * 3.0 + i.y * 5.0 + seed * 9.0)) * inbox(turned(f, (h1(i.x + i.y) - 0.5) * 0.12), vec2(0.075, 0.10), px); vec3 pp = h1(i.x * 7.0 + i.y) > 0.7 ? hued(h1(i.y * 3.0 + i.x)) : vec3(0.74); pp *= 1.0 - 0.5 * row(f.y, 0.012, 0.0, 0.004, px.y) * step(abs(f.x), 0.06) * mid; c = mix(c, pp, on); } }
  else if (m == PAPERS) { if (S.y > 0.5) { float j = floor(p.y / 0.0055), n = mod(j + S.x, 9.0), t = row(p.y, 0.0055, 0.0, 0.0021, px.y) * mix(0.8, step(0.2, vnoise(vec2(p.x * 80.0, j * 3.0))), mid); if (uv.z > 0.0) { vec2 e = uv.zw - 0.013; t *= step(1.0, n) * inbox(p, e, px) * step(p.x, n > 7.5 ? 0.1 * e.x : e.x * (0.9 + 0.1 * h1(j))); } c *= 1.0 - 0.6 * t; } /* paragraphs between margins on a sheet, a label all round */ c *= 0.96 + 0.06 * vnoise(p * 40.0); }
  else if (m == GOODS) return ware(k, p, uv.zw, int(S.y + 0.5), seed, px);
  else if (m == STONE) { int kind = int(S.y + 0.5); k.gloss = S.z / 255.0; k.rough = mix(0.5, 0.08, k.gloss); if (kind == 0) { vec2 q = p * 2.2 + seed * 9.0 + (vec2(vnoise(p * 3.0), vnoise(p * 3.0 + 7.0)) - 0.5) * 1.6; float v = abs(vnoise(q) - 0.5) * 2.0, v2 = abs(vnoise(q * 2.7 + 3.0) - 0.5) * 2.0; c *= 1.0 - 0.45 * smoothstep(0.10, 0.0, v) - 0.22 * smoothstep(0.08, 0.0, v2); c *= 0.94 + 0.1 * vnoise(p * 5.0); } else if (kind == 1) { float a = vnoise(p * 260.0), b = vnoise(p * 170.0 + 9.0); c *= mix(1.0, 0.45 + 1.1 * a, fine); c = mix(c, vec3(0.45, 0.42, 0.38), smoothstep(0.72, 0.8, b) * fine); } else if (kind == 2) { vec2 q = p * 70.0, i = floor(q); float s = 9.0, id = 0.0; for (int y = -1; y <= 1; y++) for (int x = -1; x <= 1; x++) { vec2 o = i + vec2(x, y); float d = length(o + hash22(o) - q); if (d < s) { s = d; id = h1(o.x * 3.1 + o.y * 7.7); } } float on = smoothstep(0.46, 0.36, s) * step(0.3, id); c = mix(c, id < 0.55 ? c * 0.55 : id < 0.8 ? c * vec3(0.8, 0.6, 0.45) : vec3(0.75), on * mix(0.35, 1.0, fine)); } else c *= 0.95 + 0.1 * vnoise(p * 300.0) * fine; }
  else if (m == BRICK) { float ch = 0.068, cw = 0.21, r = floor(p.y / ch), x = p.x + 0.5 * cw * mod(r, 2.0), i = floor(x / cw), t = h1(i * 7.7 + r * 13.1 + seed), in1 = row(x, cw, 0.005, cw - 0.005, px.x) * row(p.y, ch, 0.005, ch - 0.005, px.y); c *= 0.72 + 0.5 * t; if (S.y > 0.5) c *= 0.25 + 0.5 * sat(p.y); c = mix(vec3(0.30, 0.28, 0.25) * (S.y > 0.5 ? 0.15 : 1.0), c * (0.85 + 0.3 * vnoise(p * 130.0)), in1); k.cav = 0.75 + 0.25 * in1; }
  else if (m == MIRROR) { k.metal = c; c = vec3(0.0); k.rough = 0.0; k.gloss = 1.0; }
  else if (m == GLASSY) { k.gloss = 1.0; if (S.y > 100.0) { k.metal = vec3(0.92); c = vec3(0.0); k.rough = 0.0; } else { c *= 0.35; k.rough = 0.04; } } // clear panes show what they mirror and nothing else
  else if (m == LEAF) { c *= 0.75 + 0.5 * vnoise(p * 90.0 + seed * 40.0); k.gloss = 0.35; k.rough = 0.5; }
`;
const some = names => LOOKS.trim().split(/\n  else (?=if \(m == )/).filter(t => [...t.slice(0, t.indexOf(') ')).matchAll(/m == (\w+)/g)].some(q => names.includes(q[1]))).join('\n  else ');

const fragOf = names => /* glsl */`
${IDS}
flat in int vMat; flat in vec4 vS; in vec4 vUv; flat in int vRoom; in vec3 vCol; in vec4 vVis; in vec3 vNear; uniform vec3 uSunCol, uLightDir;
${INDOORS}
${PATTERNS}
// Pictures on the wall. q: -1..1 across the picture, a: width over height
vec3 art(vec2 q, vec2 h, vec3 base, vec3 c2, vec3 c3, float seed, int kind, vec2 px) {
  float mat0 = 0.0; if (kind == 2 || kind == 3 || kind == 5 || kind == 7) { vec2 in0 = max(h - 0.16 * min(h.x, h.y) - 0.012, h * 0.5); mat0 = 1.0 - inbox(q, in0, px); q *= h / in0; } vec2 u = q / h, z = u * 0.5 + 0.5; vec3 c = base; float w = max(px.x / h.x, px.y / h.y);
  if (kind == 0) { float a = vnoise(u * 1.7 + seed * 40.0), b = vnoise(u * 2.3 - seed * 20.0); c = mix(base, c2, smoothstep(0.48, 0.52 + w, a)); c = mix(c, c3, smoothstep(0.62, 0.64 + w, b)); c *= 0.85 + 0.3 * vnoise(u * vec2(9.0, 30.0) + seed * 9.0); }
  else if (kind == 1) { float hz = 0.42 + 0.12 * h1(seed), hill = hz + 0.20 * vnoise(vec2(u.x * 1.6 + seed * 30.0, 1.0)), near = hz - 0.16 + 0.16 * vnoise(vec2(u.x * 2.7 + seed * 70.0, 5.0)); c = mix(vec3(0.62, 0.56, 0.42), vec3(0.24, 0.36, 0.50), sat((z.y - hz) * 1.7)); c = mix(c, vec3(0.13, 0.17, 0.18), smoothstep(hill + w, hill, z.y)); c = mix(c, vec3(0.16, 0.15, 0.06) * (0.6 + 0.9 * vnoise(u * 14.0 + seed)), smoothstep(near + w, near, z.y)); }
  else if (kind == 2) { float a = vnoise(u * 1.3 + seed * 50.0) * 0.6 + vnoise(u * 4.1 + seed * 17.0) * 0.28 + vnoise(u * 13.0) * 0.12; a = smoothstep(0.25, 0.75, a) * (0.4 + 0.6 * z.y); c = vec3(0.02 + 0.62 * a * a); }
  else if (kind == 3) { c = vec3(0.70, 0.67, 0.58); float st = ln(u.x + 0.10 * sin(u.y * 2.0 + seed * 9.0), 0.0, 0.03, w) * step(-0.8, u.y) * step(u.y, 0.7); for (int i = 0; i < 6; i++) { float y = -0.45 + 0.2 * float(i), s = (i & 1) == 0 ? 1.0 : -1.0; vec2 e = turned(u - vec2(-0.10 * sin(y * 2.0 + seed * 9.0), y), s * 0.7); e.x = e.x * s - 0.22; st = max(st, smoothstep(1.0 + w * 6.0, 1.0, length(e / vec2(0.22, 0.075)))); } c = mix(c, mix(vec3(0.07, 0.12, 0.05), c2 * 0.6, h1(seed * 3.0) * 0.6), st); }
  else if (kind == 4) { c = mix(c2, c3, step(0.35 + 0.3 * h1(seed), z.y)); c = mix(c, base, disc(vec2(u.x * h.x / h.y, u.y - 0.25), 0.34, w)); float t = step(u.y, -0.55) * step(-0.85, u.y) * row(u.y, 0.1, 0.02, 0.075, w) * step(abs(u.x), 0.75) * step(0.3, h1(floor(u.x * 14.0) + floor(u.y * 10.0) * 7.0)); c = mix(c, vec3(0.03), t * 0.8); }
  else if (kind == 5) { float r = length(u * vec2(h.x / h.y, 1.0)); c = mix(vec3(0.72, 0.69, 0.60), c2, row(r + seed, 0.32, 0.0, 0.16, w)); c = mix(c, c3, disc(u * vec2(h.x / h.y, 1.0), 0.22, w)); }
  else if (kind == 6) { c = vec3(0.78, 0.76, 0.70); vec2 g = z * vec2(7.0, 8.0); if (z.y < 0.62) { float a = 1.0 - row(g.x, 1.0, 0.03, 0.97, w * 3.5) * row(g.y, 1.0, 0.03, 0.97, w * 4.0); c *= 1.0 - 0.6 * a; } else c = mix(vec3(0.20, 0.34, 0.46), vec3(0.42, 0.44, 0.30), vnoise(u * 2.2 + seed * 30.0)); }
  else { vec2 e = u * vec2(1.0, 0.92); c = mix(vec3(0.20, 0.15, 0.10), vec3(0.34, 0.26, 0.17), vnoise(u * 2.0 + seed * 11.0)); float body = smoothstep(1.0 + w * 3.0, 1.0, length((e - vec2(0.0, -1.0)) / vec2(0.72, 0.85))), head = smoothstep(1.0 + w * 4.0, 1.0, length((e - vec2(0.02, 0.18)) / vec2(0.24, 0.33))), hair = smoothstep(1.0 + w * 4.0, 1.0, length((e - vec2(0.02, 0.27)) / vec2(0.30, 0.34))); c = mix(c, c2 * 0.35, body); c = mix(c, vec3(0.05, 0.035, 0.02), hair); c = mix(c, vec3(0.42, 0.27, 0.18) * (0.75 + 0.5 * z.x), head); }
  return mix(c, vec3(0.76, 0.74, 0.68), mat0);
}
// The surface: its colour, how smooth it is, and how it tilts.
Look looks(int m, vec3 c, vec4 S, vec4 uv, vec2 px) {
  Look k; k.rough = 0.85; k.gloss = 0.0; k.cav = 1.0; k.pile = 0.0; k.open = 0.0; k.tilt = vec2(0.0); k.metal = vec3(0.0); vec2 p = uv.xy; float pm = max(px.x, px.y), fine = FADE(420.0), mid = FADE(90.0), seed = S.x / 255.0;
  ${some(names)}
  k.c = c; return k;
}
// Light given off, for the light pass to hand on as it is. top: the brightest of what is stored, so that the colour that sunlight falls on is about that of the thing itself.
void give(vec3 L, vec3 E, vec3 N, float rough, float nz) { float top = max(max(L.r, max(L.g, L.b)), max(E.r, max(E.g, E.b))), st = clamp(ceil(sqrt(top / 64.0) * 4095.0), 1.0, 4095.0) / 4095.0, aux = st * st * 64.0; vec3 a = sqrt(clamp(L / aux, 0.0, 1.0)) + (vec3(nz, fract(nz * 7.31 + 0.31), fract(nz * 13.7 + 0.73)) - 0.5) / 255.0; a = max(a, 0.0); writeG(a * a, N, rough, 0.0, ${FLAG.ROOM}.0, aux, 0.0); }
#ifdef PLAIN
#define LEAFY m == LEAF
#else
#define LEAFY false
#endif
#ifdef PLAIN
in vec3 vStreet;
#endif
void main() {
  int m = vMat, s = vRoom;
#ifdef PLAIN
  if (m == OUTER) { writeG(lin(vCol), normalize(vN), 0.5, 0.0, 0.0, 0.0, 1.0); return; }
  if (m == SHUT) { int k = int(vS.x + 0.5), i = int(vS.y + 0.5); float n = ign(gl_FragCoord.xy, uFrameNo); if (k < ${T.SHUTS} && n < rT(s, ${T.SHUT} + (k >> 2))[k & 3]) discard; vec4 q = rT(s, 2); vec3 L = i < ${T.LIGHTS} ? wT(s, i, 0).rgb : air(s, vec3(q.x + q.z * 0.5, 1.2, q.y + q.w * 0.5), vec3(0.0, 1.0, 0.0), q, rT(s, 0).w) * 0.4; give(L * 0.8, vec3(0.0), normalize(vN), 0.8, n); return; }
#endif
  vec4 r0 = rT(s, 0), r1 = rT(s, 1), bx = rT(s, 2), fl = rT(s, 3); int nw = int(fl.a + 0.5), nl = int(rT(s, 4).a + 0.5); vec3 N = normalize(vN), w = vWorld - r0.xyz, V = normalize(uCam - vWorld); if (LEAFY && dot(N, V) < 0.0) N = -N; vec2 p = vUv.xy, gx = dFdx(p), gy = dFdy(p); vec3 wx = dFdx(vWorld), wy = dFdy(vWorld), q1 = cross(wy, N), q2 = cross(N, wx), Tg = q1 * gx.x + q2 * gy.x, Bt = q1 * gx.y + q2 * gy.y; float ik = inversesqrt(max(dot(Tg, Tg), dot(Bt, Bt)) + 1e-20); Tg *= ik; Bt *= ik; vec2 px = vec2(length(vec2(gx.x, gy.x)), length(vec2(gx.y, gy.y))); float nz = ign(gl_FragCoord.xy, uFrameNo);
  vec3 P = vec3(dot(w.xz, r1.xy), w.y, dot(w.xz, r1.zw)), glow = vec3(0.0);
#ifdef PLAIN
  if (m == GLASSY && nz > (vS.y > 100.0 ? 0.06 + 0.94 * pow(1.0 - min(abs(dot(N, V)), 1.0), 5.0) : 0.45)) discard; // of clear glass one sees as many points as it mirrors light
  if (m == VEIL && vS.y < 1.5) { if (nz > 0.72) discard; } else if (m == VEIL && vS.y > 3.5 && vS.y < 4.5 && vUv.w == 0.0 && px.y > 0.004 && nz > 0.92) discard;
  bool odd = m == VEIL || m == GLOW || m == SCREEN; Look k = looks(odd ? PAINT : m, lin(vCol), odd ? vec4(vS.x, 0.0, 0.0, 0.0) : vS, vUv, px);
#else
  Look k = looks(m, lin(vCol), vS, vUv, px);
#endif
  if (k.open > nz) discard; vec3 c = k.c; k.tilt *= smoothstep(0.0, 0.4, abs(dot(N, V))); N = normalize(N + Tg * k.tilt.x + Bt * k.tilt.y); vec3 n = vec3(dot(N.xz, r1.xy), N.y, dot(N.xz, r1.zw)), v = vec3(dot(V.xz, r1.xy), V.y, dot(V.xz, r1.zw)); float ao = vNear.z * k.cav, nv = max(abs(dot(n, v)), 0.02);
  vec4 vis = vVis; vec2 near = vNear.xy;
#ifdef PLAIN
  if (vS.w > 0.5 && (m == WOOD || m == PAINT || m == METAL)) { int j = int(rT(s, ${T.LIGHT} + int(vS.w - 0.5) * 5 + 1).w); if (j >= 0) { vec4 b0 = rT(j, 0); if (b0.w > 0.0) { s = j; P.y = clamp(P.y + r0.y - b0.y, 0.02, b0.w - 0.02); r0 = b0; bx = rT(s, 2); nw = int(rT(s, 3).a + 0.5); nl = int(rT(s, 4).a + 0.5); vis = vec4(1.0); near = vec2(1.0); } } } // a door ajar: the side that looks into the next room
#endif
  int o = -1; float part = 0.0; if (s == vRoom) { // where two storeys of a stairwell meet, the light of both
    vec4 st = rT(s, ${T.STACK}); if (st.z > 0.0 || st.w > 0.0) { const float D = 1.2; vec4 hole = rT(s, ${T.HOLE}); vec2 e = max(hole.xy - P.xz, P.xz - hole.zw);
      if (st.z > 0.0) { o = int(st.x + 0.5); float d = vWorld.y - rT(o, 0).y; part = st.z * (1.0 - smoothstep(0.05, 0.7, max(e.x, e.y))) * (int(rT(o, ${T.STACK}).y + 0.5) == s ? smoothstep(-D, D, d) : smoothstep(-2.0 * D, 0.0, d)); }
      if (st.w > 0.0) { int j = int(st.y + 0.5); float q = st.w * (1.0 - (int(rT(j, ${T.STACK}).x + 0.5) == s ? smoothstep(-D, D, P.y) : smoothstep(0.0, 2.0 * D, P.y))); if (q > part) { part = q; o = j; } } } }
  vec3 E = vec3(0.0); int times = part > 0.004 ? 2 : 1; for (int i = 0; i < times; i++) { bool b = i > 0; int r = b ? o : s; vec4 a0 = b ? rT(r, 0) : r0, a2 = b ? rT(r, 2) : bx; vec3 q = b ? vec3(P.x, vWorld.y - a0.y, P.z) : P;
    E += (b ? part : times > 1 ? 1.0 - part : 1.0) * (windows(r, b ? int(rT(r, 3).a + 0.5) : nw, q, n, b ? vec4(1.0) : vis) + lamps(r, b ? int(rT(r, 4).a + 0.5) : nl, q, n, b ? vec2(1.0) : near) + air(r, q, n, a2, a0.w) * ao); }
#ifdef PLAIN
  if (m == VEIL) { // cloth in a window: lit by the room on this side and by the day on the other
    int kind = int(vS.y + 0.5), i = int(vS.w + 0.5); if (kind == 5) { glow = wT(s, i, 0).rgb * lin(vCol) * 0.6 * step(float(i), 5.0); c *= 0.6; } else if (i < 6) { vec4 a = rT(s, ${T.LIGHT} + i * 5), d = rT(s, ${T.LIGHT} + i * 5 + 2); vec3 mm = vec3(d.x, 0.0, d.y), sun = vec3(dot(uLightDir.xz, r1.xy), uLightDir.y, dot(uLightDir.xz, r1.zw)), all = wT(s, i, 3).rgb, direct = uSunCol * max(-dot(sun, mm), 0.0) * wT(s, i, 0).a / PI, lamp = vStreet * 0.85; /* seen from the street cloth looks as it does on the painted pane, which loses nothing in the glass and lies nearer to the sun: head is how much of the opening the lintel leaves in the sun at the pane and at the cloth */ vec2 head = max(1.0 - vec2(0.1, kind == 2 ? 0.21 : 0.165) * abs(uLightDir.y) / (2.0 * rT(s, ${T.LIGHT} + i * 5 + 1).z * max(-dot(sun, mm), 0.02)), 0.0); vec3 outer = max(all - direct, vec3(0.0)) + direct * (head.x - head.y); float th = kind == 1 ? 0.42 : kind == 2 ? 0.035 : kind == 3 ? 0.22 : kind == 6 ? 0.21 : 0.12, sl = abs(dot(n, mm)), sd = vS.x / 255.0; if (kind < 3) th *= 0.35 + 0.65 * sl * sl; if (kind < 4) { float wide = vnoise(vec2(sd * 71.0 - 2.6 * p.x + 0.3 * p.y, p.y * 0.5 + sd * 9.0)); c = min(c * (kind == 1 ? 0.61 + 0.72 * wide : kind == 2 ? 0.67 + 0.50 * wide : 0.94 + 0.12 * wide), vec3(0.92)); } /* broad folds, the same as on the painted panes */ if (kind == 4) { if (dot(n, mm) > 0.0) glow = c * (all + lamp) * 0.18; else E += (outer * 1.45 + lamp * 1.35) * (0.5 + 0.45 * sl); } else if (dot(n, mm) > 0.0) glow = c * (all + lamp) * th * 0.8; else { glow = c * E * th; E = kind == 6 ? max(all - direct, vec3(0.0)) * 0.72 + lamp * 1.56 : (outer + lamp * 1.35) * (kind < 3 ? 0.63 + 0.77 * sl : 1.4); /* strips hang in shops, whose ledges keep off a steep sun */ ao = 1.0; } } }
  else if (m == GLOW) { int i = int(vS.y + 0.5) - 1; float t = vS.z / 255.0; if (i >= 0) { vec4 b = rT(s, ${T.LAMP + 1} + i * 2); glow = b.rgb * b.w * uLampOn * mix(0.10, 1.0, t * t * t) * (0.75 + 0.25 * nv); } else if (vS.w > 0.5) glow = c * 0.035; }
  else if (m == SCREEN) { k.gloss = 1.0; k.rough = 0.05; float on = vS.z > 200.0 ? 1.0 : vS.z > 1.0 ? sat(rT(s, ${T.LAMP + 1}).w * 1.2) : 0.0; if (on > 0.0) { vec2 h = max(vUv.zw, vec2(0.02)), q = p / h, w = 3.0 * px / h; vec3 t;
    if (vS.y < 0.5) { // television: every few seconds something else, a landscape or somebody who talks
      float b = floor(uTime * 0.17 + vS.x * 0.37), r = h1(b * 1.7 + vS.x); vec2 e = vec2(q.x * h.x / h.y - 0.7 * (r - 0.3), q.y); float hill = 0.5 * r - 0.3 + 0.5 * vnoise(vec2(q.x * 1.4 + r * 90.0, b)); t = r < 0.55 ? mix(vec3(0.07, 0.13, 0.30), vec3(0.42, 0.30, 0.32), vnoise(q * 1.4 + r * 70.0)) : mix(vec3(0.17, 0.19, 0.08) * (0.5 + vnoise(q * vec2(7.0, 12.0) + b)), vec3(0.34, 0.50, 0.74) + 0.2 * q.y, smoothstep(hill - w.y, hill + w.y, q.y));
      if (r < 0.55) { t = mix(t, vec3(0.04, 0.05, 0.09) + 0.25 * r, smoothstep(1.0 + w.y, 1.0 - w.y, length((e + vec2(0.0, 1.1)) / vec2(0.72, 0.86)))); t = mix(t, vec3(0.05, 0.03, 0.02), smoothstep(1.0 + w.y, 1.0 - w.y, length((e - vec2(0.0, 0.2)) / vec2(0.30, 0.36)))); t = mix(t, vec3(0.48, 0.30, 0.20), smoothstep(1.0 + w.y, 1.0 - w.y, length((e - vec2(0.0, 0.08)) / vec2(0.24, 0.34)))); t = mix(t, vec3(0.62, 0.62, 0.60), inbox(q + vec2(0.0, 0.76), vec2(0.86, 0.1), px / h)); }
    } else { // computer: a list, and beside it a page with lines of writing
      float pm = max(px.x, px.y); vec2 z = p + h; float l = 0.0125, j = floor(z.y / l), page = step(h.x * 0.5, z.x), x = z.x - page * h.x * 0.58, wide = (page > 0.5 ? 1.3 : 0.36) * h.x * (0.35 + 0.65 * h1(j * 3.3 + vS.x)); t = mix(vec3(0.20, 0.25, 0.32), vec3(0.78, 0.80, 0.82), page); t = mix(t, page > 0.5 ? vec3(0.10) : vec3(0.60), 0.8 * row(z.y, l, 0.004, 0.0085, px.y) * step(0.012, x) * step(x, wide) * step(0.2, h1(j * 7.7 + vS.x)) * mix(0.62, step(0.36, vnoise(vec2(z.x * 170.0, j * 5.0))), FADE(160.0))); t = mix(t, vec3(0.10, 0.22, 0.42), step(2.0 * h.y - 0.016, z.y)); }
    glow = t * 0.042 * on; } }
  else if (m == LEAF) E += (windows(s, min(nw, 2), P, -n, vVis)) * vec3(0.9, 1.1, 0.3) * 0.7;
#endif
  vec3 L = c * E; if (k.pile > 0.0) L += sqrt(c) * E * 0.10 * k.pile * pow(1.0 - nv, 3.0); // loose fibres catch light at the edge
  if (k.gloss > 0.02) { float metal = step(0.001, k.metal.r + k.metal.g); vec3 f0 = mix(vec3(0.04), k.metal, metal), F = f0 + (1.0 - f0) * pow(1.0 - nv, 5.0) * mix(1.0 - 0.75 * k.rough, 1.0, 0.0); F *= mix(sqrt(k.gloss), 1.0, metal); F *= smoothstep(0.008, 0.028, max(F.r, max(F.g, F.b))); if (F.g + F.r > 0.002) { vec3 R = reflect(-v, n); if (metal < 0.5) R.y = n.y > 0.7 ? max(R.y, 0.004) : R.y; L = L * (1.0 - F * (1.0 - metal)) + F * seen1(s, P, R, k.rough * k.rough * 1.3 + 0.002, ao, vis); } }
  L += glow;
  give(L, E, N, max(k.rough, 0.22), nz);
}`;

let made = null;
// One material for each sort, in the order of SORTS.
export const roomMaterials = (engine, light) => made ??= Object.entries(SORTS).map(([name, l]) => gMaterial({ name: 'rooms ' + name, vert: VERT, frag: fragOf(l.split(' ')), shadowFrag: SHADE, shadowSide: THREE.DoubleSide, defines: name === 'plain' ? { PLAIN: 1 } : {}, uniforms: { ...light.u, ...hinges, ...lampU, uSunCol: engine.plain.uSunCol } }));
