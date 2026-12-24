import * as THREE from 'three';
import { gMaterial, FLAG } from '../../engine/materials.js';
import { surfaces, SURF, SURF_GLSL } from '../surfaces.js';
import { MAT } from './geo.js';
import { drawing } from '../decals.js';
import { TYPE_GLSL, letters } from './type/sheet.js';
import { LAMP_BULB, LAMP_HOME, LAMP_NEON, LAMP_OFFICE, LAMP_SHOP, LAMP_SIGN, LIGHTS } from './lights.js';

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
  if (m == SCREEN || m == BARS || m == LETTER) p = vec3(0.0); // railings seen from afar are drawn as mostly air, letters lie on what they are painted on
#endif
  emit(p, p, aN.xyz);
}`;
const FRAG = /* glsl */`
${M}
flat in int vMat; flat in vec4 vS; in vec3 vCol; in vec4 vUv; in float vAo; uniform sampler2D tDigits;
${SURF_GLSL}
${TYPE_GLSL}
${LIGHTS}
vec3 lin(vec3 c) { return c * (c * (c * 0.305306011 + 0.682171111) + 0.012522878); }
vec3 unpack332(float b) { int i = int(b + 0.5); return vec3(float(i >> 5) + 0.5, float((i >> 2) & 7) + 0.5, float(i & 3) * 2.0 + 1.0) / 8.0; }
float ln(float x, float at, float w, float px) { return band(x, at - w * 0.5, at + w * 0.5, px); }
float h1(float n) { return fract(sin(n * 91.3458) * 47453.5453); }

// The room behind a pane: a box lit from the window, with a few dark shapes standing in it. p on the pane, d looking in (z negative).
vec3 roomAt(vec2 p, vec3 d, float hw, float hh, float id, float seed) {
  float W = max(1.7, hw + 1.1), fl = -hh - 0.75, ce = fl + 2.75, D = 3.2 + 1.6 * h1(seed); vec3 iv = 1.0 / (abs(d) + 1e-4); float tz = D * iv.z, tx = (W - sign(d.x) * p.x) * iv.x, ty = (d.y > 0.0 ? ce - p.y : p.y - fl) * iv.y, t = min(tz, min(tx, ty)); vec3 q = vec3(p, 0.0) + d * t;
  float r = floor(id + 0.5); vec3 wall = r < 1.0 ? vec3(0.62, 0.57, 0.48) : r < 2.0 ? vec3(0.66, 0.64, 0.60) : r < 3.0 ? vec3(0.42, 0.47, 0.44) : r < 4.0 ? vec3(0.60, 0.50, 0.38) : r < 5.0 ? vec3(0.50, 0.52, 0.55) : r < 6.0 ? vec3(0.68, 0.66, 0.62) : vec3(0.60, 0.61, 0.60); // 6 and 7: offices, on a dark floor and on a lit one
  vec3 c = t == ty ? (d.y > 0.0 ? vec3(0.70) : r > 5.5 ? vec3(0.17, 0.18, 0.19) : vec3(0.20, 0.13, 0.08)) : wall; if (r > 5.5 && t == ty && d.y > 0.0) c *= abs(fract(q.x / 1.8 + h1(seed + 12.0)) - 0.5) < 0.17 && abs(fract(q.z / 1.5) - 0.5) < 0.40 ? 4.5 : 1.0; if (t == tz) { vec2 b = abs(q.xy - vec2((h1(seed + 1.0) - 0.5) * W, fl + 1.5)) - vec2(0.35 + 0.3 * h1(seed + 2.0), 0.28 + 0.14 * h1(seed + 3.0)); if (max(b.x, b.y) < 0.0) c *= 0.35 + 0.8 * h1(seed + 4.0); float dx = abs(q.x - (h1(seed + 5.0) - 0.5) * 1.6 * W) - 0.42; if (dx < 0.0 && q.y < fl + 2.05) c *= 0.22; }
  float tf = D * (0.35 + 0.3 * h1(seed + 6.0)) * iv.z; if (tf < t) { vec2 f = p + d.xy * tf; float x0 = (h1(seed + 7.0) - 0.5) * W * 1.4, w = 0.4 + 0.7 * h1(seed + 8.0), top = fl + 0.72 + 0.5 * h1(seed + 9.0) - 0.12 * step(0.55, h1(seed + 10.0)) * cos((f.x - x0) * 6.0); if (abs(f.x - x0) < w && f.y < top) { c = mix(vec3(0.10, 0.07, 0.05), vec3(0.24, 0.22, 0.20), h1(seed + 11.0)); q.z = d.z * tf; } }
  float far = 1.0 / (1.0 + q.z * q.z * 0.30); return c * (0.022 + 0.115 * far);
}
struct Pane { vec3 c; float sun; float on; };
// Glass with whatever hangs behind it. cover: 0 bare, 1 sheer, 2 drapes, 3 roller blind, 4 slats. on: how strongly the lamps of the room show, 0 if they are off.
// How far a curtain is drawn and its colour are chance numbers of the window's seed in whole numbers: chanceOf() of ../interiors/looks.js and drapeColour() of ../interiors/fittings.js count the same way, so the real curtain in the room behind hangs just as it did from the street.
float chance(float seed, int salt) { return float((((int(seed * 255.0 + 0.5) * 167 + salt * 59 + 13) % 256) * 181 + 77) % 256) / 255.0; }
const vec3 DRAPES[8] = vec3[8](vec3(0.322, 0.272, 0.204), vec3(0.535, 0.442, 0.314), vec3(0.217, 0.265, 0.227), vec3(0.314, 0.127, 0.101), vec3(0.628, 0.558, 0.428), vec3(0.142, 0.189, 0.254), vec3(0.433, 0.314, 0.156), vec3(0.708, 0.652, 0.535));
Pane paneAt(vec2 p, vec3 d, float hw, float hh, float cover, float room, float seed, vec2 px) {
  vec2 q = p + d.xy / max(0.12, -d.z) * 0.075; vec3 r = roomAt(p, d, hw, hh, room, seed * 17.0 + room), cloth = DRAPES[int(chance(seed, 3) * 7.99)]; Pane o; o.c = r; o.sun = 0.02; o.on = step(chance(seed, 7), room > 5.5 ? officeLit(room > 6.5) : homesLit()); float k = 0.0, sh = 1.0, by = 0.10, open = chance(seed, 1);
  float fold = 0.5 + 0.5 * sin(q.x * (52.0 + 30.0 * h1(seed)) + 2.5 * vnoise(vec2(q.x * 6.0 + seed * 40.0, q.y * 0.6))), soft = sat(1.0 - px.x * 40.0); fold = mix(0.5, fold, soft);
  if (cover < 0.5) return o; if (cover < 1.5) { r = vec3(0.030, 0.028, 0.025); k = 0.62 + 0.16 * fold; cloth = vec3(0.66, 0.65, 0.61); sh = 0.86 + 0.2 * fold; } else if (cover < 2.5) { float w = hw * (0.28 + 0.42 * open); k = step(hw - w, abs(q.x)); sh = 0.62 + 0.55 * fold; by = 0.045; } else if (cover < 3.5) { float low = hh - 2.0 * hh * (0.18 + 0.72 * open); k = step(low, q.y); cloth = mix(vec3(0.62, 0.59, 0.52), vec3(0.68), h1(seed + 2.2)); sh = 0.94 + 0.12 * vnoise(q * 9.0) - 0.35 * ln(q.y, low + 0.015, 0.03, px.y); } else { float t = 0.25 + 0.9 * open, s = fract(q.y / 0.05) * 0.05, cov = min(0.05, 0.048 * abs(sin(t) + d.y / max(0.12, -d.z) * cos(t))), up = chance(seed, 2) < 0.35 ? 0.35 + 0.5 * open : 0.02; k = mix(cov / 0.05, band(s, 0.0, cov, px.y), sat(1.5 - px.y * 30.0)) * step(2.0 * hh * up - hh, q.y); cloth = vec3(0.62, 0.60, 0.55); sh = 0.8 + 0.35 * mix(0.5, s / 0.05, sat(1.5 - px.y * 30.0)); }
  o.c = mix(r, cloth * sh * 0.55, k); o.sun = mix(0.02, 0.78, k); o.on *= mix(1.0, by, k); return o;
}
float row2(float y, float w) { return step(0.42, fract(y / w)); }
vec3 ware(float r) { float k = fract(r * 17.3), b = fract(r * 7.31); vec3 c = k < 0.28 ? vec3(0.58, 0.56, 0.51) : k < 0.44 ? vec3(0.33, 0.21, 0.11) : k < 0.56 ? vec3(0.05, 0.05, 0.055) : k < 0.66 ? vec3(0.42, 0.06, 0.04) : k < 0.74 ? vec3(0.05, 0.10, 0.24) : mix(vec3(0.33), 0.5 + 0.5 * cos(6.2832 * (vec3(0.02, 0.36, 0.70) + r)), 0.45); return c * (0.4 + 0.6 * b); }
// Goods standing side by side on a board at q.y = 0: colour, and in a whether there is something. Far away only their average is left.
vec4 row(vec2 q, vec2 cell, float seed, vec2 px) { float i = floor(q.x / cell.x), r = h1(i * 7.13 + seed), w = 0.5 - 0.16 * h1(i * 3.7 + seed), top = cell.y * (0.42 + 0.58 * r), x = fract(q.x / cell.x) - 0.5, near = sat(1.6 - px.x / cell.x * 2.0), in_ = band(x, -w, w, px.x / cell.x) * band(q.y, 0.0, top, px.y); vec3 c = ware(h1(i * 5.9 + seed * 3.0)); c *= 0.8 + 0.4 * band(fract(q.y / top * 1.5), 0.3, 0.8, px.y * 3.0); return vec4(mix(vec3(0.27, 0.23, 0.19), c, near), mix(0.62 * band(q.y, 0.0, cell.y * 0.7, px.y), in_, near)); }
// A shop behind its glass. p: metres from the middle of the front, the floor lies at -hh, hw: half its width, kind: see trades.js. Daylight fades with depth, lamps on the ceiling light the rest.
Pane shopAt(vec2 p, vec3 d, float hw, float hh, float kind, float seed, vec2 px) {
  int k = int(kind + 0.5); float fl = -hh, ce = hh + 0.35, D = 4.5 + 4.0 * h1(seed + 0.31), W = max(hw - 0.08, 0.8); d.z = min(d.z, -0.02); vec3 iv = 1.0 / (abs(d) + 1e-4); float tz = D * iv.z, tx = max(0.0, (W - sign(d.x) * p.x) * iv.x), ty = (d.y > 0.0 ? ce - p.y : p.y - fl) * iv.y, t = min(tz, min(tx, ty)); vec3 q = vec3(p, 0.0) + d * t; float dep = -q.z, wk = h1(seed + 4.4), lamp = 0.0; vec2 pq = px * (1.0 + t);
  vec3 wall = k == 8 ? vec3(0.11, 0.06, 0.05) : k == 7 ? vec3(0.74, 0.73, 0.71) : wk < 0.3 ? vec3(0.62, 0.58, 0.49) : wk < 0.5 ? vec3(0.56, 0.44, 0.31) : wk < 0.7 ? vec3(0.66, 0.65, 0.62) : wk < 0.85 ? vec3(0.40, 0.47, 0.42) : vec3(0.50, 0.24, 0.19), c = wall;
  if (t == ty) { if (d.y > 0.0) { vec2 g = abs(fract(vec2(q.x / 1.7 + 0.5, q.z / 2.1)) - 0.5) * vec2(1.7, 2.1); lamp = k == 8 ? smoothstep(0.11, 0.05, length(g)) : band(g.x, 0.0, wk < 0.5 ? 0.10 : 0.55, 0.04) * band(g.y, 0.0, wk < 0.5 ? 0.10 : 0.28, 0.04); c = k == 8 ? vec3(0.05) : vec3(0.62); } else { vec2 g = floor(q.xz / 0.42); c = wk < 0.45 ? vec3(0.19, 0.12, 0.07) * (0.8 + 0.4 * h1(floor(q.x / 0.11))) : mix(vec3(0.42), vec3(0.24, 0.22, 0.20), wk > 0.72 ? mod(g.x + g.y, 2.0) : 0.35); } }
  else { vec2 u = t == tz ? vec2(q.x, q.y - fl) : vec2(q.z, q.y - fl); // back wall or side wall: shelves, pictures, mirrors, machines
    if (k == 0) { float s = 0.42, y = mod(u.y, s); vec4 g = row(vec2(u.x, y - 0.03), vec2(0.13, 0.30), seed + floor(u.y / s) * 5.0, pq); c = u.y < 2.2 ? mix(wall * 0.45, g.rgb, g.a) : wall; if (u.y < 2.2) c = mix(c, vec3(0.5), band(y, 0.0, 0.03, pq.y) * 0.6); }
    else if (k == 3) { float r = fract(u.x / 0.05); c = u.y > 0.5 && u.y < 1.65 ? mix(ware(h1(floor(u.x / 0.35) + seed)) * 0.9, ware(h1(floor(u.x / 0.05) * 1.7 + seed)), 0.5) * (0.6 + 0.5 * r) : u.y > 1.85 && u.y < 2.1 ? row(vec2(u.x, u.y - 1.85), vec2(0.32, 0.22), seed, pq).rgb : wall; }
    else if (k == 4) { float x = mod(u.x, 1.3) - 0.65; c = abs(x) < 0.36 && u.y > 0.95 && u.y < 2.05 ? vec3(0.62, 0.66, 0.68) : wall; if (abs(x) < 0.42 && u.y > 0.72 && u.y < 0.86) c = vec3(0.72); }
    else if (k == 6) { vec2 g = vec2(mod(u.x, 0.72) - 0.36, u.y < 1.05 ? u.y - 0.55 : u.y - 1.55); float r = length(g); c = u.y < 2.1 ? mix(vec3(0.62, 0.64, 0.64), r < 0.17 ? vec3(0.04, 0.05, 0.07) : vec3(0.36), step(r, 0.21)) : wall; }
    else if (k == 7 || k == 1 || k == 8) { float x = u.x / 1.35, i = floor(x); vec2 g = abs(vec2(fract(x) - 0.5, (u.y - 1.62) / 1.35)), z = vec2(0.16 + 0.14 * h1(i + seed), 0.14 + 0.17 * h1(i * 3.0 + seed)); if (all(lessThan(g, z))) c = all(lessThan(g, z - 0.025)) ? ware(h1(i * 9.1 + seed)) * (0.6 + 0.5 * vnoise(u * 5.0 + i * 3.0)) : vec3(0.05); if (k == 8 && t == tz && u.y > 1.15 && u.y < 2.1) { vec4 b = row(vec2(u.x, mod(u.y - 1.15, 0.45)), vec2(0.085, 0.33), seed, pq); c = mix(vec3(0.20, 0.11, 0.05), b.rgb, b.a); lamp = 0.03; } }
    else if (k == 2) { if (t == tz && u.y > 1.72 && u.y < 2.56) { // the menu over the counter: boards of about a metre, each a heading, dishes with their prices, now and then a picture
      float x = u.x / 0.98, i = floor(x), y = (2.52 - u.y) / 0.088, r = floor(y), len = h1(i * 7.0 + r * 3.1 + seed), near = sat(1.7 - pq.y * 40.0); vec2 f = vec2(fract(x), fract(y)); bool white = h1(seed * 5.1) < 0.45; vec3 bd = white ? vec3(0.66, 0.64, 0.58) : vec3(0.045, 0.05, 0.047), pen = white ? vec3(0.07, 0.06, 0.06) : vec3(0.66, 0.64, 0.56); if (r < 0.5) pen = mix(pen, ware(h1(seed * 2.9)), 0.6);
      float word = r < 0.5 ? band(f.x, 0.10, 0.42 + 0.2 * len, pq.x) : band(f.x, 0.07, 0.30 + 0.36 * len, pq.x) * mix(0.7, step(0.17, h1(floor(u.x * 34.0) + r * 5.0)), near) + band(f.x, 0.82, 0.93, pq.x), line = band(f.y, r < 0.5 ? 0.08 : 0.30, r < 0.5 ? 0.86 : 0.74, pq.y / 0.088); c = mix(bd, pen, sat(word) * mix(0.44, line, near) * (r < 0.5 ? 0.9 : 0.72));
      if (h1(i * 3.0 + seed) < 0.3 && r > 0.5) c = ware(h1(i * 9.0 + seed * 2.0)) * (0.55 + 0.6 * vnoise(vec2(u.x, u.y) * 9.0 + i * 5.0)); c = mix(c, vec3(0.10), max(1.0 - band(f.x, 0.02, 0.98, pq.x), 0.0)); lamp = white ? 0.05 : 0.0; } }
    else if (k == 9) c = u.y > 1.0 && u.y < 1.9 && fract(u.x / 1.1) > 0.3 ? vec3(0.45, 0.47, 0.5) : wall;
    c *= 0.82 + 0.18 * smoothstep(0.0, 1.6, u.y); }
  // what stands in the room: a counter, tables, racks, then the goods in the window itself
  float zm = 1.7 + 1.1 * h1(seed + 2.2), tm = zm * iv.z; if (tm < t && k != 5 && k != 10 && k != 7) { vec2 f = p + d.xy * tm; f.y -= fl; float top = k == 0 ? 1.38 : k == 2 ? 1.18 : k == 3 ? 1.35 : k == 8 ? 1.08 : k == 9 ? 0.78 : k == 4 ? 1.02 : 0.78, u = k == 1 ? abs(fract(f.x / 1.45 + 0.2) - 0.5) * 1.45 : k == 4 ? abs(fract(f.x / 1.3) - 0.5) * 1.3 : abs(f.x - (h1(seed + 3.0) - 0.5) * W) / (k == 0 || k == 3 ? 1.0 : 1.4) * 1.0; float w = k == 1 ? 0.40 : k == 4 ? 0.24 : W * 0.62;
    if (u < w && f.y < top) { bool set = true; vec3 g; if (k == 0) { float y = mod(f.y, 0.44); vec4 r = row(vec2(f.x, y - 0.03), vec2(0.12, 0.31), seed + 40.0 + floor(f.y / 0.44) * 3.0, pq); g = mix(vec3(0.20), r.rgb, r.a); } else if (k == 1) { set = f.y > 0.72 || u < 0.03 || (abs(u - 0.33) < 0.05 && f.y < 0.95); g = f.y > 0.70 ? vec3(0.56, 0.5, 0.42) : vec3(0.08, 0.06, 0.05); } else if (k == 2) { vec4 r = row(vec2(f.x, mod(f.y - 0.55, 0.3)), vec2(0.17, 0.17), seed + 11.0, pq); g = f.y > 0.5 && f.y < 1.12 ? mix(vec3(0.34, 0.33, 0.31), r.rgb, r.a) * 1.35 : vec3(0.26, 0.17, 0.10); lamp = f.y > 0.5 && f.y < 1.12 ? 0.02 : 0.0; } else if (k == 3) { set = f.y > 0.42; g = ware(h1(floor(f.x / 0.06) + seed * 3.0)) * (0.5 + 0.6 * fract(f.x / 0.06)); } else if (k == 4) { set = f.y < 0.98 && (f.y > 0.42 || u < 0.05); g = vec3(0.06, 0.055, 0.06); } else g = k == 8 ? vec3(0.16, 0.08, 0.04) : vec3(0.32, 0.22, 0.14); if (set) { c = g; dep = zm; } } }
  float zw = 0.42, tw = zw * iv.z; if ((k == 0 || k == 3 || k == 2) && tw < t) { vec2 f = p + d.xy * tw; f.y -= fl; if (abs(f.x) < W) { if (k == 3) { float i = floor(f.x / 1.15), x = (fract(f.x / 1.15) - 0.5) * 1.15, y = f.y - 0.35, b = y < 0.75 ? 0.15 : y < 1.22 ? 0.13 + 0.07 * sat((y - 0.8) * 3.0) : y < 1.33 ? 0.045 : 0.085; if (y > 0.0 && y < 1.55 && abs(x) < b && h1(i + seed) > 0.15) { c = y > 1.22 ? vec3(0.6, 0.57, 0.52) : ware(h1(i * 3.0 + (y < 0.72 ? 1.0 : 0.0) + seed)) * (0.7 + 0.4 * sat(1.0 - abs(x) / b)); dep = zw; } } else if (k == 0) { vec4 r = row(vec2(f.x, f.y - 0.55), vec2(0.21, 0.34), seed + 70.0, pq); if (r.a > 0.5 && h1(floor(f.x / 0.9) + seed) > 0.25) { c = r.rgb; dep = zw; } } if (f.y < 0.55 && k != 2) { c = vec3(0.30, 0.25, 0.19); dep = zw; } } }
  float day = 1.0 / (1.0 + dep * dep * 0.9), in_ = 0.075; Pane o; o.c = c * (0.03 + in_ + 0.34 * day) + lamp * vec3(0.9, 0.84, 0.7) * 0.5; o.sun = 0.55 * day; o.on = step(chance(seed / 17.0, 6), shopsLit()); return o;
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
  if (m == SCREEN || m == BARS) { float cov = 0.30; if (m == BARS) { float x = fract(p.x / 0.125) * 0.125; cov = vS.y > 1.5 ? 0.62 : min(1.0, band(x, 0.0, 0.016, px.x) + ln(p.y, vUv.z - 0.03, 0.05, px.y) + ln(p.y, 0.08, 0.03, px.y)); } if (ign(gl_FragCoord.xy, uFrameNo) > cov) discard; writeG(lin(vCol), N, m == SCREEN ? 0.05 : 0.5, 0.0, m == SCREEN ? ${FLAG.GLASS}.0 : 0.0, m == SCREEN ? 0.3 : 0.0, 1.0); return; }

  vec3 c = lin(vCol), V = normalize(vWorld - uCam); int L = ${SURF.PAINTED}; float rough = 0.7, metal = 0.0, flag = 0.0, aux = 0.0, cav = 1.0, bump = 1.0, tex = 1.0, scl = 1.0; vec2 tl = vec2(0.0);

  if (m == GLASS || m == WINDOW) {
    vec2 q = p, h = vUv.zw; vec3 d = vec3(dot(V, T), dot(V, B), dot(V, N)); float cover = vS.y, room = vS.z, id = vS.w; vec3 trim = c, sash = c; float inside = 1.0, lit = 1.0;
    if (m == WINDOW) {
      int k = int(vS.y + 0.5); cover = float(k & 7); room = float((k >> 3) & 7); id = vS.z; sash = lin(unpack332(vS.w)); inside = band(q.x, -h.x, h.x, px.x) * band(q.y, -h.y, h.y, px.y);
      // Recess drawn flat: the sun reaches only the part of the pane the reveal does not shade.
      vec3 s = vec3(dot(uSunDir, T), dot(uSunDir, B), dot(uSunDir, N)); if (s.z > 0.02) { vec2 o = q + 0.085 * s.xy / s.z; lit = band(o.x, -h.x, h.x, px.x) * band(o.y, -h.y, h.y, px.y); } cav = mix(1.0, 0.62 + 0.38 * smoothstep(0.0, 0.22, h.y - q.y), inside);
      if ((k >> 6) > 1) trim *= 1.0 - 0.45 * ln(q.y, h.y + 0.13, 0.02, px.y); trim *= 1.0 - 0.4 * ln(q.y, -h.y - 0.075, 0.02, px.y);
    }
    bool shop = m == GLASS && room > 15.5; float b = id > 0.5 ? bars(q, h.x, h.y, id, px) : 0.0; Pane g; if (shop) { g = shopAt(q, d, h.x, h.y, room - 16.0, seed * 17.0, px); int cv = int(cover + 0.5); if (cv == 5) { g.c = mix(g.c, vec3(0.30, 0.34, 0.32), 0.35) * (0.85 + 0.25 * sin(q.x * 180.0) * fine); g.on *= 0.4; } else if (cv == 4) { float s = fract(q.x / 0.11) * 0.11; g.c = mix(g.c, vec3(0.34, 0.33, 0.30) * (0.8 + 0.3 * s / 0.11), 0.85); g.sun = 0.5; g.on *= 0.25; } else if (cv == 6) { g.c = mix(vec3(0.42, 0.34, 0.24), vec3(0.50, 0.49, 0.45), step(0.5, h1(seed * 9.0))) * (0.75 + 0.25 * vnoise(q * 3.0 + seed * 9.0)); g.sun = 0.6; g.on = 0.0; } } else g = paneAt(q, d, h.x, h.y, cover, room, seed, px); float glass = inside * (1.0 - b); vec3 a = mix(trim, mix(g.c, sash * mix(0.35, 1.0, lit), b), inside);
    float top = step(0.0, q.y), wob = seed * 40.0 + top * 3.0; if (glass > 0.5) { flag = ${FLAG.GLASS}.0; aux = mix(1.0, g.sun * lit, glass); rough = 0.035; vec2 w = (vec2(h1(wob), h1(wob + 1.0)) - 0.5) * 0.014 + (vec2(vnoise(p * 2.3 + wob), vnoise(p * 2.3 - wob)) - 0.5) * 0.012; N = normalize(N + T * w.x + B * w.y); 
      if (shop && cover > 6.5) { rough = 0.9; flag = 0.0; aux = 0.0; } if (uNight > 0.0 && g.on > 0.0) { bool office = !shop && room > 5.5; vec3 l = shop ? SHOPLAMP : office ? OFFICELAMP : lampOf(chance(seed, 5)); float k = most(l); flag = 0.0; aux = uNight * g.on * k * (shop ? ${LAMP_SHOP} : office ? ${LAMP_OFFICE} : ${LAMP_HOME}); a = min(a * l / k, vec3(0.95)); } } else rough = 0.55; // after dark the lamps inside show
    writeG(a, N, rough, 0.0, flag, aux, vAo * cav); return;
  }
  if (m == NUMBER) { vec2 q = p / vUv.zw; float n = vS.x * 100.0 + vS.y, digits = n > 999.0 ? 4.0 : n > 99.0 ? 3.0 : n > 9.0 ? 2.0 : 1.0, x = (-q.x * 0.5) * 4.0 + digits * 0.5, i = floor(x), k = mod(floor(n / pow(10.0, digits - 1.0 - i) + 0.001), 10.0); float a = i >= 0.0 && i < digits ? textureLod(tDigits, vec2((k + fract(x)) / 10.0, q.y * 0.5 + 0.5), sat(log2(pm * 420.0)) * 3.0).r : 0.0; if (a < 0.45) discard; writeG(c, N, 0.35, 0.6, 0.0, 0.0, 1.0); return; }
  if (m == LETTER) {
    int k = int(vS.w + 0.5), how = k & 7; float ft = pm * 16.0; vec2 q = typeAt(p * 16.0 + 1024.0, ft, float(k >> 3) / 31.0 * 2.4); float a = q.x, cut = mix(0.5, ign(gl_FragCoord.xy, uFrameNo), smoothstep(1.2, 2.6, ft)); vec3 on = lin(vS.rgb / 255.0); float lit = vUv.z * uNight * ${LAMP_SIGN};
    if (how == 0) { if (a < 0.02) discard; writeG(mix(on, c, a), N, 0.45, 0.0, 0.0, lit, 1.0); return; }
    if (how == 4) { float o = sat((q.y + 2.6) / max(ft, 0.35) + 0.5); if (o < cut) discard; writeG(mix(on, c, a), N, 0.45, 0.0, 0.0, lit, 1.0); return; }
    if (a < max(cut, 0.02)) discard; if (how == 2) { float core = sat(q.y * 0.45); writeG(mix(c, vec3(1.0), 0.45 * core * core), N, 0.4, 0.0, 0.0, mix(0.4, ${LAMP_NEON}, uNight), 1.0); return; } writeG(c, N, how == 3 ? 0.28 : 0.45, how == 3 ? 0.9 : 0.0, 0.0, lit, 1.0); return;
  }
  if (m == NEON) { writeG(c, N, 0.4, 0.0, 0.0, mix(0.4, ${LAMP_NEON}, uNight), 1.0); return; }
  if (m == SHOP) { // a whole front drawn flat: base, glass, door, transom
    vec2 h = vUv.zw; int k = int(vS.y + 0.5), w = int(vS.w + 0.5), kind = k & 15; float y = p.y + h.y, dx = (float(k >> 4) / 15.0 * 2.0 - 1.0) * h.x, dw = h.x > 4.0 ? 0.9 : 0.5, tr = (w & 8) != 0 ? min(2.0 * h.y - 0.5, 2.55) : 2.0 * h.y - 0.06, door = band(abs(p.x - dx), -1.0, dw, px.x) * band(y, -2.0, 2.2, px.y), low = band(y, -9.0, 0.52, px.y) * (1.0 - door), n = max(1.0, floor(2.0 * h.x / 1.6 + 0.5)), x = mod(p.x + h.x, 2.0 * h.x / n);
    float b = max(max(ln(y, tr, 0.10, px.y), ln(y, 0.54, 0.06, px.y) * (1.0 - door)), max(1.0 - band(abs(p.x), -1.0, h.x - 0.05, px.x), ln(abs(p.x - dx), dw, 0.07, px.x) * step(y, tr))); b = max(b, (ln(x, 0.0, 0.05, px.x) + ln(x, 2.0 * h.x / n, 0.05, px.x)) * (1.0 - door)); if ((w & 8) != 0 && y > tr) { float z = mod(p.x + h.x, 0.42); b = max(b, ln(z, 0.0, 0.03, px.x) + ln(z, 0.42, 0.03, px.x)); }
    vec3 base = lin(unpack332(vS.z)); vec3 d = vec3(dot(V, T), dot(V, B), dot(V, N)); Pane g = shopAt(p, d, h.x, h.y, kind == 11 ? 10.0 : float(kind), seed * 17.0, px); if ((w & 7) == 6) { g.c = vec3(0.45, 0.40, 0.32); g.on = 0.0; } if (kind == 11) { g.c = vec3(0.30) * (0.8 + 0.3 * fract(y / 0.075)); g.on = 0.0; } g.c *= 1.0 - 0.35 * door * step(8.5, float(w));
    vec3 a = mix(mix(g.c, base, low), c, sat(b)); float glass = (1.0 - low) * (1.0 - sat(b)); bool lit = uNight > 0.0 && g.on > 0.0; if (glass > 0.5) N = normalize(N + T * (h1(floor(p.x) + seed) - 0.5) * 0.012); writeG(lit ? min(a * SHOPLAMP / most(SHOPLAMP), vec3(0.95)) : a, N, glass > 0.5 && kind != 11 ? 0.05 : 0.5, 0.0, glass > 0.5 && !lit && kind != 11 ? ${FLAG.GLASS}.0 : 0.0, lit ? uNight * g.on * most(SHOPLAMP) * ${LAMP_SHOP} * glass : glass > 0.5 && kind != 11 ? 0.12 : 0.0, vAo); return;
  }
  if (m == PANE) { writeG(c * 0.35, N, 0.06, 0.0, ${FLAG.GLASS}.0, 0.4, 1.0); return; }
  if (m == LAMP) { writeG(c * 0.8, N, 0.35, 0.0, 0.0, uNight * ${LAMP_BULB}, 1.0); return; }

  bool wall = m == STUCCO || m == SIDING || m == SHINGLE || m == BRICK || m == CONCRETE || (m == STONE && vS.y < 8.5);
  if (m == STUCCO) { L = ${SURF.STUCCO}; bump = 0.85; rough = 0.93; c *= 0.955 + 0.09 * vnoise(p * vec2(0.55, 0.8) + seed * 40.0); if (vS.y > 1.5 && vS.y < 2.5) { bump = 0.12; float q = vnoise(p * 0.7 + seed * 9.0) * 0.5 + vnoise(p * 1.9 + 7.0) * 0.3 + vnoise(p * 5.3 + 3.0) * 0.2, k = vnoise(vec2(p.x * 3.1, p.y * 0.16) + seed * 5.0); c *= 0.74 + 0.5 * q; c = mix(c, vec3(0.42, 0.42, 0.41), 0.3 * smoothstep(0.66, 0.9, k) * smoothstep(0.35, 0.7, q)); } }
  else if (m == SIDING && vS.y > 3.5) { float e = 0.203, id = floor(p.x / e), f = fract(p.x / e) * e, line = band(f, 0.0, 0.011, px.x); c *= (1.0 - 0.55 * line) * (0.965 + 0.07 * h1(id * 1.7 + seed)); cav = 1.0 - 0.3 * line; rough = 0.7; } // upright boards
  else if (m == SIDING) {
    float e = vS.y < 1.5 ? 0.114 : vS.y < 2.5 ? 0.152 : 0.092, y = p.y / e, id = floor(y), f = fract(y) * e, sh = vS.y > 1.5 && vS.y < 2.5 ? 0.020 : 0.010; float line = band(f, e - sh, e, px.y), joint = band(mod(p.x + h1(id + seed * 9.0) * 3.7, 3.7), 0.0, 0.004, px.x);
    c *= (1.0 - 0.62 * line) * (1.0 - 0.45 * joint) * (0.975 + 0.05 * h1(id * 1.7 + seed)); cav = 1.0 - 0.35 * line; tl.y += (vS.y > 1.5 && vS.y < 2.5 ? (f > e - 0.034 ? -0.45 : 0.0) : 0.10) * sat(1.4 - px.y / e * 3.0); rough = 0.64;
  } else if (m == SHINGLE && vS.y > 4.5) { // fish scales, rows of rounded ends
    float e = 0.127, R = 0.5 * e, r = floor(p.y / e), f = p.y - r * e, x = p.x / e + 0.5 * mod(r, 2.0), i = floor(x), z = (x - i - 0.5) * e, d = f < R ? length(vec2(z, f - R)) - R : abs(z) - R, near = sat(1.7 - pm / e * 2.2); if (d > 0.0) { r -= 1.0; i = floor(p.x / e + 0.5 * mod(r, 2.0)); }
    c *= mix(0.86, (0.88 + 0.22 * h1(i * 5.3 + r * 11.0 + seed)) * (1.0 - 0.55 * (1.0 - smoothstep(0.001, 0.006 + px.x, abs(d)))) * (d > 0.0 ? 0.74 : 1.0), near); tl.y += 0.10 * near; rough = 0.72;
  } else if (m == SHINGLE) {
    float e = 0.135, y = p.y / e, r = floor(y), f = fract(y) * e, w = 0.125, x = p.x / w + h1(r + seed * 7.0) * 9.0, i = floor(x), j = i + (h1(i * 3.1 + r * 17.0) - 0.5) * 0.6; if (x < j) i -= 1.0; float edge = abs(x - (i + (h1(i * 3.1 + r * 17.0) - 0.5) * 0.6)) * w, line = band(f, e - 0.010, e, px.y), gap = 1.0 - smoothstep(0.0015, 0.003 + px.x, edge), tone = h1(i * 5.3 + r * 11.0 + seed);
    c *= (0.86 + 0.26 * tone) * (1.0 - 0.6 * line) * (1.0 - 0.55 * gap * fine); tl.y += 0.12 * sat(1.4 - px.y / e * 3.0); rough = 0.86;
  } else if (m == BRICK) { // vS.y 6: painted, bricks and joints in one colour whose mean is the paint
    float ch = 0.0677, cw = 0.2135, y = p.y / ch, r = floor(y), x = p.x / cw + 0.5 * mod(r, 2.0), i = floor(x); vec2 f = vec2(fract(x) * cw, fract(y) * ch); float mo = 1.0 - rowOf(p.x + 0.5 * mod(r, 2.0) * cw, cw, 0.005, cw - 0.005, px.x) * rowOf(p.y, ch, 0.005, ch - 0.005, px.y), tone = h1(i * 7.7 + r * 13.1 + seed);
    if (vS.y > 5.5) c *= (1.01 + 0.06 * tone) * (1.0 - 0.2 * mo); else { float pale = smoothstep(0.20, 0.42, lum(c)); vec3 b = c * mix(0.72 + 0.5 * tone, 0.875 + 0.2 * tone, pale); if (tone > 0.90) b *= mix(vec3(0.62, 0.60, 0.66), vec3(0.90, 0.88, 0.86), pale); c = mix(b, vec3(0.36, 0.34, 0.30), mo); } cav = 1.0 - 0.3 * mo; vec2 s; panel(f - vec2(cw, ch) * 0.5, vec2(cw, ch) * 0.5 - 0.004, 0.006, s); tl += s * 0.55 * fine; L = ${SURF.CLAY}; rough = 0.88; bump = 1.0;
  } else if (m == CONCRETE) { L = ${SURF.CONCRETE}; rough = 0.92; c *= 0.93 + 0.14 * vnoise(p * vec2(0.9, 0.5) + seed * 30.0); c *= 1.0 - 0.30 * ln(mod(p.y + 0.4, 2.72), 0.0, 0.014, px.y); }
  else if (m == STONE) { L = ${SURF.CONCRETE}; rough = 0.82; if (wall) { float r = floor(p.y / 0.42), x = mod(p.x + 0.45 * mod(r, 2.0), 0.9), j = max(ln(mod(p.y, 0.42), 0.0, 0.016, px.y) + ln(mod(p.y, 0.42), 0.42, 0.016, px.y), ln(x, 0.0, 0.014, px.x) + ln(x, 0.9, 0.014, px.x)); c *= (1.0 - 0.5 * min(j, 1.0)) * (0.95 + 0.1 * h1(r * 3.0 + floor((p.x + 0.45 * mod(r, 2.0)) / 0.9))); } else { bump = 0.7; c *= 0.9 + 0.2 * vnoise(p * 7.0); } }
  else if (m == WOOD) { float w = 0.14, i = floor(p.x / w); c *= (0.8 + 0.4 * h1(i + seed * 20.0)) * (0.82 + 0.36 * vnoise(vec2(p.x * 95.0, p.y * 4.0) + i * 9.0)); c *= 1.0 - 0.55 * band(mod(p.x, w), 0.0, 0.006, px.x); rough = 0.8; }
  else if (m == TRIM) { rough = 0.55; c *= 0.96 + 0.07 * vnoise(p * vec2(1.1, 2.3) + seed * 50.0); c *= 1.0 - 0.16 * sat(N.y) * vnoise(vWorld.xz * 5.0); }
  else if (m == SIGN) { tex = 0.0; rough = 0.42; c *= 0.93 + 0.1 * vnoise(p * vec2(1.7, 0.9) + seed * 31.0); c *= 1.0 - 0.10 * smoothstep(0.55, 0.9, vnoise(vec2(p.x * 7.0 + seed * 9.0, p.y * 0.7))); aux = vS.y / 255.0 * uNight * ${LAMP_SIGN}; if (vS.z > 1.5) { // a notice: a heading or a picture, then small print; the shop behind the glass (vS.w: its seed) shines through the paper
      aux = step(chance(vS.w / 255.0, 6), shopsLit()) * uNight * ${LAMP_SHOP} * 0.2;
      vec2 h = vUv.zw, q = p + h; float t = q.y / (2.0 * h.y), nr = sat(1.6 - pm * 160.0), in_ = band(abs(p.x), -1.0, h.x - 0.014, px.x) * band(abs(p.y), -1.0, h.y - 0.014, px.y), dark = dot(c, vec3(0.3, 0.6, 0.1)); vec3 ink = dark < 0.2 ? vec3(0.55, 0.42, 0.10) : h1(seed * 41.0) < 0.55 ? vec3(0.05) : h1(seed * 23.0) < 0.5 ? vec3(0.35, 0.04, 0.03) : vec3(0.04, 0.08, 0.25);
      if (t > 0.52) { if (vS.z > 2.5) c = mix(c, ware(h1(seed * 77.0)) * (0.55 + 0.7 * vnoise(q * 26.0 + seed * 90.0)), in_); else { float w = 0.044, x = q.x / (w * 0.62) + seed * 9.0; c = mix(c, ink, in_ * mix(0.35, row2(q.y, w) * step(0.30, h1(floor(x * 2.0) + floor(q.y / w) * 13.0)), nr)); } } else { float w = 0.0155; c = mix(c, ink, in_ * 0.85 * mix(0.28, row2(q.y, w) * step(0.32, h1(floor(q.x * 210.0) + floor(q.y / w) * 7.0)) * step(q.x, 2.0 * h.x * (0.62 + 0.38 * h1(floor(q.y / w) + seed * 5.0))), nr)); } rough = 0.7; }
    else if (vS.z > 0.5) { tex = 1.0; L = ${SURF.STUCCO}; rough = 0.8; } }
  else if (m == TILE) { // glazed tiles on the base of a shop, slabs of marble, mosaic on the floor of a doorway
    tex = 0.0; int k = int(vS.y + 0.5); vec2 z = k == 1 ? vec2(0.152, 0.076) : k == 2 ? vec2(0.305) : k == 3 ? vec2(0.051) : k == 4 ? vec2(0.71, 0.46) : k == 9 ? vec2(0.102) : k == 10 ? vec2(0.152) : k > 7 ? vec2(0.026) : vec2(0.108), q = vec2(p.x + (k == 1 ? 0.5 * z.x * mod(floor(p.y / z.y), 2.0) : 0.0), p.y), i = floor(q / z); float g = k > 7 && k != 10 ? 0.0012 : 0.0018, body = rowOf(q.x, z.x, g, z.x - g, px.x) * rowOf(q.y, z.y, g, z.y - g, px.y), id = h1(i.x * 7.7 + i.y * 13.1 + seed), near = sat(1.5 - pm / z.x * 2.0); rough = 0.23;
    if (k == 4) { vec2 r = q * 2.3 + i * 3.7 + seed * 50.0; float v = vnoise(r) + 0.5 * vnoise(r * 2.3) + 0.25 * vnoise(r * 5.1), l = 1.0 - smoothstep(0.0, 0.07, abs(v - 0.9)); c *= 0.7 + 0.6 * vnoise(r * 0.8 + 9.0); c = mix(c, c * 2.2 + 0.10, 0.55 * l); }
    else if (k == 8) { c = mix(vec3(0.50, 0.49, 0.45), vec3(0.035), mix(0.14, step(0.86, id), near)); rough = 0.5; } else if (k == 9) { c = mix(vec3(0.46, 0.45, 0.41), vec3(0.03), mix(0.5, mod(i.x + i.y, 2.0), near)); rough = 0.4; } else if (k == 10) { c = vec3(0.27, 0.10, 0.055) * (0.8 + 0.4 * id); rough = 0.6; } else if (k == 11) { c = mix(vec3(0.24, 0.27, 0.25), c, mix(0.5, id, near)); rough = 0.5; }
    else { c *= mix(1.0, 0.82 + 0.34 * id, near); vec2 s; panel(q - (i + 0.5) * z, z * 0.5 - 0.002, 0.004, s); tl += s * 0.35 * fine + (vec2(h1(id * 9.0), h1(id * 17.0)) - 0.5) * 0.025 * near; } c = mix(vec3(0.20, 0.19, 0.17), c, body); if (N.y > 0.5) c *= 0.8 + 0.25 * vnoise(p * 4.0 + 3.0); }
  else if (m == CLOTH) { tex = 0.0; rough = 0.88; if (vS.y > 0.5) { float w = vS.y * 0.1; c = mix(lin(unpack332(vS.z)), c, rowOf(p.x, w * 2.0, 0.0, w, px.x)); } c *= 0.88 + 0.16 * vnoise(p * vec2(1.6, 0.8) + seed * 19.0); c *= 1.0 - 0.18 * ln(mod(p.x, 1.05), 0.525, 0.012, px.x); c *= 1.0 - 0.22 * smoothstep(0.55, 0.95, vnoise(vec2(p.x * 4.0 + seed * 60.0, p.y * 0.9))); tl.x += (vnoise(p * vec2(3.0, 0.6) + seed * 7.0) - 0.5) * 0.30; }
  else if (m == GOODS) { // 1 fruit and vegetables, 2 flowers, 3 souvenirs, 4 cartons
    tex = 0.0; int k = int(vS.y + 0.5); vec2 z = k == 4 ? vec2(0.41, 0.30) : k == 3 ? vec2(0.17, 0.21) : k == 2 ? vec2(0.26, 0.30) : vec2(0.38, 0.33), i = floor(p / z), f = p - (i + 0.5) * z; float id = h1(i.x * 3.7 + i.y * 17.3 + vS.z * 0.37 + seed * 9.0), near = sat(1.6 - pm * 22.0); rough = 0.6;
    if (k == 4) { c = id < 0.55 ? vec3(0.34, 0.22, 0.12) : id < 0.8 ? vec3(0.55, 0.54, 0.50) : vec3(0.16, 0.25, 0.14); c *= 1.0 - 0.6 * min(1.0, ln(abs(f.x), z.x * 0.5, 0.02, px.x) + ln(abs(f.y), z.y * 0.5, 0.02, px.y)); c *= 1.0 - 0.35 * band(abs(f.x), 0.0, 0.09, px.x) * band(abs(f.y), 0.0, 0.05, px.y); rough = 0.9; }
    else if (k == 3) { c = ware(id) * (abs(f.x) < z.x * 0.40 && abs(f.y) < z.y * 0.42 ? 1.0 : 0.15) * (0.8 + 0.4 * vnoise(p * 40.0)); }
    else { vec3 u = id < 0.13 ? vec3(0.62, 0.22, 0.03) : id < 0.30 ? vec3(0.13, 0.27, 0.05) : id < 0.40 ? vec3(0.42, 0.05, 0.03) : id < 0.50 ? vec3(0.60, 0.45, 0.06) : id < 0.64 ? vec3(0.20, 0.36, 0.10) : id < 0.72 ? vec3(0.16, 0.05, 0.12) : id < 0.82 ? vec3(0.44, 0.33, 0.20) : id < 0.92 ? vec3(0.50, 0.52, 0.42) : vec3(0.55, 0.14, 0.05); if (k == 2) u = id < 0.3 ? vec3(0.62, 0.10, 0.18) : id < 0.5 ? vec3(0.66, 0.48, 0.08) : id < 0.7 ? vec3(0.62, 0.58, 0.60) : id < 0.85 ? vec3(0.38, 0.14, 0.45) : vec3(0.60, 0.25, 0.08);
      float R = k == 2 ? 0.032 : mix(0.022, 0.05, h1(id * 7.0)); vec2 g = p / (2.0 * R); g.x += 0.5 * mod(floor(g.y), 2.0); vec2 j = floor(g), e = fract(g) - 0.5; e += (vec2(h1(j.x + j.y * 7.0), h1(j.x * 3.0 + j.y)) - 0.5) * 0.25; float ball = sat(1.0 - dot(e, e) * 4.0); if (k == 2 && h1(j.x * 5.0 + j.y * 11.0 + id) < 0.35) u = vec3(0.06, 0.13, 0.04); c = u * mix(0.72, 0.30 + 0.75 * sqrt(ball), near) * (0.82 + 0.36 * h1(j.x * 1.7 + j.y * 5.3)); tl += e * 2.2 * near * sqrt(ball); cav = mix(0.8, 0.4 + 0.6 * ball, near); vec2 r = z * 0.5 - abs(f); c = mix(c, vec3(0.22, 0.17, 0.10), 1.0 - step(0.012, min(r.x, r.y))); } }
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
      else if (k == 5) { float f5 = fract((p.y + h.y) / 0.078), nr = sat(1.5 - px.y * 30.0); c *= mix(0.9, 0.72 + 0.42 * sin(f5 * 3.1416), nr); tl.y += cos(f5 * 3.1416) * 0.55 * nr; rough = 0.5; }
      else c *= 1.0 - 0.45 * ln(mod(p.x + h.x, 0.092), 0.0, 0.008, px.x);
      c *= 1.0 - 0.10 * sat(1.0 - (p.y + h.y) / 0.5); c *= 1.0 - 0.7 * ln(p.y, -h.y + 0.012, 0.024, px.y);
    }
    tl += s * 0.5 * sat(1.5 - pm * 60.0); if (gl > 0.5) { writeG(vec3(0.035, 0.038, 0.042), N, 0.05, 0.0, ${FLAG.GLASS}.0, 0.1, vAo); return; }
  }
  else if (m == GRAVEL || m == MEMBRANE) { // flat roofs. vS.y: 1 rolled sheets with a mineral face, 2 painted white or grey, 0 gravel in tar. vS.z: a second tone, from bit 4 its share in 1/30, below that half stops lighter or darker, 8 for none
    int rd = int(vS.z + 0.5); if (rd > 15) { // laid at another time or coated once more: the back half, a corner or a band of the roof, its edge as a roller leaves it. vUv.zw: place on the roof in hundredths
      float sh = float(rd >> 4) / 30.0, how = fract(seed * 7.7 + 0.13), e = (vnoise(p * 0.9 + 3.0) - 0.5) * (vS.y > 1.5 ? 1.6 : 0.3) + (vnoise(p * 4.3 + 47.0) - 0.5) * 0.5; vec2 q = (vUv.zw + e * vec2(length(vec2(dFdx(vUv.z), dFdy(vUv.z))), length(vec2(dFdx(vUv.w), dFdy(vUv.w)))) / max(px, vec2(1e-5))) / 100.0; if (fract(seed * 3.1) > 0.5) q.x = 1.0 - q.x; if (fract(seed * 11.9) > 0.5) q.y = 1.0 - q.y;
      bool on = how < 0.40 ? q.y < sh : how < 0.55 ? q.x < sh : how < 0.85 ? max(q.x, q.y) < sqrt(sh) : abs(q.y - 0.35 - 0.3 * how) < sh * 0.5; if (on) c *= exp2((float(rd & 15) - 8.0) * 0.5); }
    // Rain stands where the deck sags and leaves dark soft-edged pools with a rim of silt; tar and dirt gather in them.
    vec2 z = p + seed * vec2(61.0, 37.0); float w1 = vnoise(z * 0.21), w2 = vnoise(z * 0.83 + 9.0), w3 = vnoise(z * 3.7 + 31.0), pool = w1 * 0.62 + w2 * 0.28 + w3 * 0.10, old = fract(seed * 13.7), wet = smoothstep(0.54, 0.80, pool) * smoothstep(0.15, 0.6, old + 0.3 * w1), rim = smoothstep(0.592, 0.604, pool) * smoothstep(0.622, 0.606, pool) * smoothstep(0.3, 0.7, w3);
    if (m == GRAVEL) { L = ${SURF.GRAVEL}; rough = 0.95; scl = 1.3; c *= (0.86 + 0.26 * w2) * mix(1.0, 0.62 + 0.16 * w3, wet * (0.35 + 0.45 * old)); c = mix(c, vec3(0.052, 0.049, 0.045), 0.55 * smoothstep(0.76, 0.86, vnoise(z * 1.9 + 77.0)) * old); c *= mix(1.0, 0.72, smoothstep(0.80, 0.90, vnoise(z * 7.3 + 5.0)) * fine); }
    else { L = ${SURF.PAINTED}; rough = 0.84; bump = 0.5; bool paint = vS.y > 1.5, turn = fract(seed * 7.31) > 0.5; vec2 q = turn ? p : p.yx, qx = turn ? px : px.yx; const float W = 0.93; float i = floor(q.x / W), s = q.x - i * W, len = 7.5 + 3.0 * h1(i * 1.7 + seed * 40.0), y = q.y + len * h1(i * 3.1 + seed * 90.0), k = floor(y / len), e = y - k * len, sheet = h1(i * 5.3 + k * 11.7 + seed * 200.0);
      float bleed = 0.007 + 0.020 * vnoise(vec2(q.y * 1.9, i * 7.0 + seed * 50.0)), seam = min(1.0, band(s, 0.0, bleed, qx.x) + band(e, 0.0, bleed * 1.3, qx.y));
      vec2 pc = floor(z / 3.1), pq = z - (pc + 0.5) * 3.1, ps = vec2(0.22 + 0.45 * h1(pc.x * 7.0 + pc.y * 13.0), 0.18 + 0.35 * h1(pc.x * 17.0 + pc.y * 5.0)); pq += (vec2(h1(pc.x * 3.0 + pc.y * 29.0), h1(pc.x * 31.0 + pc.y * 3.0)) - 0.5) * 1.6; float has = step(h1(pc.x * 11.0 + pc.y * 19.0 + seed * 70.0), 0.10 + 0.16 * old), patch_ = has * band(abs(pq.x), 0.0, ps.x, px.x) * band(abs(pq.y), 0.0, ps.y, px.y), edge = has * (band(abs(pq.x), 0.0, ps.x + 0.03, px.x) * band(abs(pq.y), 0.0, ps.y + 0.03, px.y)) - patch_;
      if (paint) { float grime = smoothstep(0.35, 0.80, w2 * 0.6 + w3 * 0.4) * (0.35 + 0.65 * old); c *= 1.0 - 0.10 * seam; c *= mix(vec3(1.0), vec3(0.76, 0.745, 0.71), 0.45 * grime); c *= mix(vec3(1.0), vec3(0.76, 0.745, 0.71), (0.25 + 0.45 * old) * wet); c *= 1.0 - 0.09 * rim; c = mix(c, vec3(0.30, 0.29, 0.27), 0.5 * smoothstep(0.80, 0.88, vnoise(z * vec2(2.6, 2.2) + 50.0)) * old); c = mix(c, c * vec3(0.66, 0.67, 0.69), 0.6 * patch_); c *= 1.0 - 0.35 * edge; }
      else { float light = smoothstep(0.10, 0.35, lum(c)); c *= 0.91 + 0.18 * sheet; c *= 0.94 + 0.12 * w3; c = mix(c, vec3(0.030, 0.029, 0.028), seam * mix(0.45, 0.62, light)); c *= mix(1.0, 0.76, wet * (0.25 + 0.55 * old)); c *= 1.0 - 0.10 * rim; c = mix(c, vec3(0.045, 0.043, 0.041), 0.75 * patch_); c = mix(c, vec3(0.03), 0.4 * edge); c = mix(c, c * 1.22 + 0.01, 0.4 * smoothstep(0.62, 0.95, vnoise(z * 1.3 + 90.0)) * (1.0 - light)); } } }
  else if (m == ROOF_SHINGLE) { float e = 0.143, y = p.y / e, r = floor(y), f = fract(y) * e, x = p.x / 0.305 + 0.5 * mod(r, 2.0) + h1(r) * 0.3, i = floor(x); c *= (0.80 + 0.36 * h1(i * 3.7 + r * 9.1 + seed)) * (1.0 - 0.45 * band(f, e - 0.012, e, px.y)) * (1.0 - 0.35 * band(fract(x) * 0.305, 0.0, 0.007, px.x) * fine); L = ${SURF.GRAVEL}; scl = 2.4; bump = 0.35; rough = 0.93; c *= 0.86 + 0.28 * vnoise(vWorld.xz * 0.45 + seed * 31.0); }
  else if (m == ROOF_TILE) {
    if (vS.y > 1.5) { float w = 0.235, e = 0.37, x = p.x / w, f = fract(x) - 0.5, y = p.y / e, r = floor(y), v = fract(y) * e; bool cover = abs(f) < 0.31; float near = sat(1.5 - px.x / w * 2.6), s = cover ? f / 0.31 * 0.95 : -(f - sign(f) * 0.5) / 0.19 * 0.7, tone = h1((floor(x) + (cover ? 0.0 : 0.5)) * 5.1 + r * 7.3 + seed); tl.x += s * near; c = mix(c, vec3(lum(c)), 0.30 * h1(floor(x) * 3.3 + r * 9.7 + seed)); c *= (0.72 + 0.44 * tone) * (1.0 - 0.5 * band(v, e - 0.022, e, px.y)) * (cover ? 1.0 : mix(0.86, 0.62, near)) * mix(1.0, 0.74, smoothstep(0.55, 0.85, vnoise(p * vec2(1.3, 0.9) + seed * 40.0))); cav = cover ? 1.0 : 0.75; }
    else if (vS.y > 0.5) c *= 0.9 + 0.2 * vnoise(p * 9.0 + vWorld.xz * 2.0); else c *= 0.45; L = ${SURF.CLAY}; rough = 0.84;
  }
  if (wall) { // rain runs down from ledges, dirt splashes up from the ground
    float below = vUv.w, above = vUv.z, run = vnoise(vec2(p.x * 5.5 + seed * 70.0, p.y * 0.35)) * vnoise(vec2(p.x * 1.3 - seed * 20.0, 3.0)); if (abs(below) + abs(above) > 0.001) { c *= mix(vec3(1.0), vec3(0.80, 0.78, 0.74), sat(run * 1.7 - 0.2) * exp(-max(below, 0.0) * 0.55) * 0.75); c *= mix(vec3(1.0), vec3(0.74, 0.71, 0.66), sat(1.0 - above / (0.35 + 0.5 * vnoise(vec2(p.x * 2.0, seed * 9.0)))) * 0.55); }
  }
  if (tex > 0.5) { Surf s = surf(L, p * scl, gx * scl, gy * scl); float avg = L == ${SURF.CONCRETE} ? 0.37 : L == ${SURF.GRAVEL} ? 0.40 : L == ${SURF.CLAY} ? 0.44 : 0.485; c *= clamp(s.col / avg, 0.35, 1.9); tl += s.n.xy * bump; cav *= s.cav; }
  N = normalize(N + T * tl.x + B * tl.y); writeG(min(c, vec3(0.86)), N, rough, metal, flag, aux, vAo * cav);
}`;

const digits = () => drawing('digits', 640, 96, (x, w, h) => { x.fillStyle = '#000'; x.fillRect(0, 0, w, h); x.fillStyle = '#fff'; x.font = '600 92px Georgia, serif'; x.textAlign = 'center'; x.textBaseline = 'middle'; for (let i = 0; i < 10; i++) x.fillText(String(i), i * 64 + 32, 50); }, { generateMipmaps: true, minFilter: THREE.LinearMipmapLinearFilter, anisotropy: 8 });
let mat = null;
export const houseMaterial = engine => mat ??= gMaterial({ name: 'house', vert: VERT, frag: FRAG, uniforms: { ...surfaces(engine), tDigits: { value: digits() }, tType: { value: letters() } } });
