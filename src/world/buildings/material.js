import { FLASH, flashOf } from './flash.js';
import * as THREE from 'three';
import { gMaterial, FLAG } from '../../engine/materials.js';
import { surfaces, SURF, SURF_GLSL } from '../surfaces.js';
import { MAT } from './geo.js';
import { drawing } from '../decals.js';
import { TYPE_GLSL, letters } from './type/sheet.js';
import { AJAR, leaves } from './swing.js';
import { PANES } from './glass.js';
import { TONES } from './walls/laid.js';
import { BOARDS } from './walls/boards.js';
import { LAMP_BULB, LAMP_HOME, LAMP_NEON, LAMP_OFFICE, LAMP_SIGN, LAMP_SILK, LIGHTS } from './lights.js';
import { DEN } from './den.js';

// One shader for every part of a house. Pattern sizes are real: board exposures, brick courses, shingle rows, tile pans, all in metres.
// Structure matters for load time: derivatives once at the top, settings chosen per material, then a single texture lookup at the end.
// A first visit opens with a light version, built with LITE (src/engine/drafts.js): shops are dark inside, letters, notices, goods, marble and the stains of flat roofs are missing. A few seconds later the whole shader takes over and uFull (0 to 1) lets them come in.
const M = Object.entries(MAT).map(([k, v]) => `const int ${k} = ${v};`).join(' ');
// The map of left(): its corner and the side of a square in metres, and the uniform, which holds none until ../assets/roofs.js opens.
export const STOOD = { x: -10240, z: -6800, cell: 160 }, stood = { value: null };
const VERT = /* glsl */`
${M}
in vec3 position; in vec4 aN; in vec4 aCol; in vec4 aUv; in vec4 aSd;
#ifndef SHADOW
flat out int vMat; flat out vec4 vS; out vec3 vCol; out vec4 vUv; out float vAo; out float vHall;
#endif
// Lanterns and the ropes they hang from swing with the wind (china.js): aUv.z how deep the rope hangs, aUv.w how far below it this corner is, aSd.x the beat of the rope, aSd.z of the lantern, aSd.w the way they swing.
vec3 swing(float t) { float a = aSd.x * 0.37, b = aSd.z * 0.53, w = aSd.w * 0.02464; return vec3(cos(w), 0.0, sin(w)) * uWind.z * (aUv.z / 256.0 * (0.05 + 0.09 * sin(t * 1.15 + a) + 0.03 * sin(t * 2.7 + a * 1.7)) + aUv.w / 256.0 * (0.10 * sin(t * 2.1 + b) + 0.05 * sin(t * 3.3 + b * 1.3))); }
${AJAR}
// Boxes on level roofs for what the laser scan saw there (house.js) carry 64 more in the number of their material. Where real things stand instead (../assets/roofs.js), a map says for every square of 160 m how far those have come into view, and the box goes in the same measure, in the same dither. Without that part the map is empty and every box stays.
uniform highp sampler2D tStood;
float left(vec2 at) { ivec2 n = textureSize(tStood, 0); return n.x < 2 ? 0.0 : texelFetch(tStood, clamp(ivec2(floor((at - vec2(${STOOD.x}.0, ${STOOD.z}.0)) / ${STOOD.cell}.0)), ivec2(0), n - 1), 0).r; }
void main() {
  int m = int(aCol.a + 0.5); float gone = 0.0; if (m > 63) { m -= 64; gone = left(position.xz); } vec3 p = position, was = p, n = aN.xyz; if (m == SILK) { p += swing(uTime); was += swing(uPrevTime); } if (aN.w < 0.0) ajar(p, was, n, (int(0.5 - aN.w * 127.0) & 1) == 1);
#ifndef SHADOW
  vMat = m; vS = aSd; vCol = aCol.rgb / 255.0; vUv = aUv / 256.0; vAo = abs(aN.w); vHall = 1.0 - 0.8 * ajarBy + gone; if (gone > 0.99) p.y = was.y = -3000.0;
#else
  if (gone > 0.5) p.y = -3000.0; // far below the ground it throws no shadow
  if (m == SCREEN || m == BARS || m == LETTER) p = vec3(0.0); // railings seen from afar are drawn as mostly air, letters lie on what they are painted on
#endif
  emit(p, was, n);
}`;
// What a material starts from. LOOK: roughness, how strongly the relief of its surface shows (0: not a surface but glass, letters, lamps), which surface, its scale (0: none). WASH: large faint clouds in its colour: how many a metre along and up, darkest, how much lighter
const P = SURF.PAINTED, LOOK = { STUCCO: [0.93, 0.85, SURF.STUCCO, 1], SIDING: [0.64, 1, P, 1], SHINGLE: [0.86, 1, P, 1], BRICK: [0.88, 1, SURF.CLAY, 1], CONCRETE: [0.92, 1, SURF.CONCRETE, 1], TRIM: [0.55, 1, P, 1], METAL: [0.48, 1, P, 0], GLASS: [0.55, 0, 0, 0], DOOR: [0.45, 1, P, 1], GARAGE: [0.45, 1, P, 1], GRAVEL: [0.95, 1, SURF.GRAVEL, 1.3], MEMBRANE: [0.84, 0.5, P, 1], ROOF_SHINGLE: [0.93, 0.35, SURF.GRAVEL, 2.4], ROOF_TILE: [0.84, 1, SURF.CLAY, 1], STONE: [0.82, 0.85, SURF.CONCRETE, 1], WOOD: [0.8, 1, P, 1], DARK: [0.95, 1, P, 0], PANE: [0.06, 0, 0, 0], LAMP: [0.35, 0, 0, 0], NUMBER: [0.35, 0, 0, 0], SCREEN: [0.05, 0, 0, 0], LEAF: [0.7, 1, P, 1], WINDOW: [0.55, 0, 0, 0], BARS: [0.5, 0, 0, 0], LETTER: [0.45, 0, 0, 0], TILE: [0.23, 1, P, 0], CLOTH: [0.88, 1, P, 0], GOODS: [0.6, 1, P, 0], SHOP: [0.5, 0, 0, 0], SIGN: [0.42, 1, P, 0], NEON: [0.4, 0, 0, 0], SILK: [0.42, 1, P, 0] };
const WASH = { STUCCO: [0.55, 0.8, 0.955, 0.09], CONCRETE: [0.9, 0.5, 0.93, 0.14], TRIM: [1.1, 2.3, 0.96, 0.07], METAL: [3, 3, 0.92, 0.14], ROOF_SHINGLE: [0.45, 0.45, 0.86, 0.28], ROOF_TILE: [1.3, 0.9, 1, 0], STONE: [7, 7, 0.9, 0.2], WOOD: [95, 4, 0.82, 0.36], DARK: [1, 1, 0.05, 0], PANE: [1, 1, 0.35, 0], GLASS: [17, 1.3, 1, 0], WINDOW: [17, 1.3, 1, 0], LAMP: [1, 1, 0.8, 0], CLOTH: [1.6, 0.8, 0.88, 0.16], SIGN: [1.7, 0.9, 0.93, 0.1] };
const list = (name, of, rest) => `const vec4 ${name}[${Object.keys(MAT).length}] = vec4[${Object.keys(MAT).length}](${Object.keys(MAT).sort((a, b) => MAT[a] - MAT[b]).map(k => `vec4(${(of[k] ?? rest).map(v => v.toFixed(3)).join(', ')})`).join(', ')});`;
// Sizes of tiles by kind, see TILE below
const SIZES = [0.108, [0.152, 0.076], 0.305, 0.051, [0.71, 0.46], 0.108, 0.108, 0.108, 0.026, 0.102, 0.152, 0.026].map(v => `vec2(${v})`);
const TABLES = [list('LOOK', LOOK, [0.7, 1, P, 1]), list('WASH', WASH, [1, 1, 1, 0]), `const vec2 TILES[${SIZES.length}] = vec2[${SIZES.length}](${SIZES.join(', ')});`].join('\n');
const FRAG = /* glsl */`
${M}
flat in int vMat; flat in vec4 vS; in vec3 vCol; in vec4 vUv; in float vAo; in float vHall; uniform sampler2D tDigits;
${SURF_GLSL}
${TYPE_GLSL}
${LIGHTS} ${FLASH}
${DEN}
vec3 lin(vec3 c) { return c * (c * (c * 0.305306011 + 0.682171111) + 0.012522878); }
vec3 unpack332(float b) { int i = int(b + 0.5); return vec3(float(i >> 5) + 0.5, float((i >> 2) & 7) + 0.5, float(i & 3) * 2.0 + 1.0) / 8.0; }
float ln(float x, float at, float w, float px) { return band(x, at - w * 0.5, at + w * 0.5, px); }
float h1(float n) { return fract(sin(n * 91.3458) * 47453.5453); }
${PANES}
// The room behind a pane: a box lit from the window, with a few dark shapes standing in it. p on the pane, d looking in (z negative). 6 and 7: offices, on a dark floor and on a lit one
const vec3 ROOMS[8] = vec3[8](vec3(0.62, 0.57, 0.48), vec3(0.66, 0.64, 0.60), vec3(0.42, 0.47, 0.44), vec3(0.60, 0.50, 0.38), vec3(0.50, 0.52, 0.55), vec3(0.68, 0.66, 0.62), vec3(0.60, 0.61, 0.60), vec3(0.60, 0.61, 0.60));
vec3 roomAt(vec2 p, vec3 d, float hw, float hh, int r, float seed) {
  float W = max(1.7, hw + 1.1), fl = -hh - 0.75, ce = fl + 2.75, D = 3.2 + 1.6 * h1(seed); vec3 iv = 1.0 / (abs(d) + 1e-4); float tz = D * iv.z, tx = (W - sign(d.x) * p.x) * iv.x, ty = (d.y > 0.0 ? ce - p.y : p.y - fl) * iv.y, t = min(tz, min(tx, ty)); vec3 q = vec3(p, 0.0) + d * t, c = ROOMS[r & 7]; bool office = r > 5;
  if (t == ty) { float tube = office && abs(fract(q.x / 1.8 + h1(seed + 12.0)) - 0.5) < 0.17 && abs(fract(q.z / 1.5) - 0.5) < 0.40 ? 4.5 : 1.0; c = d.y > 0.0 ? vec3(0.70) * tube : office ? vec3(0.17, 0.18, 0.19) : vec3(0.20, 0.13, 0.08); }
  if (t == tz) { vec2 b = abs(q.xy - vec2((h1(seed + 1.0) - 0.5) * W, fl + 1.5)) - vec2(0.35 + 0.3 * h1(seed + 2.0), 0.28 + 0.14 * h1(seed + 3.0)); c *= max(b.x, b.y) < 0.0 ? 0.35 + 0.8 * h1(seed + 4.0) : 1.0; c *= abs(q.x - (h1(seed + 5.0) - 0.5) * 1.6 * W) < 0.42 && q.y < fl + 2.05 ? 0.22 : 1.0; }
  float tf = D * (0.35 + 0.3 * h1(seed + 6.0)) * iv.z; vec2 f = p + d.xy * tf; float x = f.x - (h1(seed + 7.0) - 0.5) * W * 1.4, top = fl + 0.72 + 0.5 * h1(seed + 9.0) - 0.12 * step(0.55, h1(seed + 10.0)) * cos(x * 6.0); if (tf < t && abs(x) < 0.4 + 0.7 * h1(seed + 8.0) && f.y < top) { c = mix(vec3(0.10, 0.07, 0.05), vec3(0.24, 0.22, 0.20), h1(seed + 11.0)); q.z = d.z * tf; }
  return c * (0.030 + 0.150 / (1.0 + q.z * q.z * 0.30));
}
struct Pane { vec3 c; float sun; float on; };
// Glass with whatever hangs behind it. cover: 0 bare, 1 sheer, 2 drapes, 3 roller blind, 4 slats. on: how strongly the lamps of the room show, 0 if they are off.
// How far a curtain is drawn and its colour are chance numbers of the window's seed in whole numbers: chanceOf() of ../interiors/looks.js and drapeColour() of ../interiors/fittings.js count the same way, so the real curtain in the room behind hangs just as it did from the street.
float chance(float seed, int salt) { return float((((int(seed * 255.0 + 0.5) * 167 + salt * 59 + 13) & 255) * 181 + 77) & 255) / 255.0; }
const vec3 DRAPES[8] = vec3[8](vec3(0.322, 0.272, 0.204), vec3(0.535, 0.442, 0.314), vec3(0.217, 0.265, 0.227), vec3(0.314, 0.127, 0.101), vec3(0.628, 0.558, 0.428), vec3(0.142, 0.189, 0.254), vec3(0.433, 0.314, 0.156), vec3(0.708, 0.652, 0.535));
Pane paneAt(vec2 p, vec3 d, float hw, float hh, int cover, int room, float seed, vec2 px) {
  if (cover > 4) cover = cover == 5 ? 0 : cover - 3; // coated glass, see pane() in parts.js
  float slope = 1.0 / max(0.12, -d.z), open = chance(seed, 1), k = 0.0, sh = 1.0, by = 0.10; vec2 q = p + d.xy * slope * 0.075; vec3 r = roomAt(p, d, hw, hh, room, seed * 17.0 + float(room)), cloth = DRAPES[int(chance(seed, 3) * 7.99)];
  bool burns = chance(seed, 7) <= (room > 5 ? officeLit(room > 6) : homesLit()); if (burns && uNight > 0.0) { // after dark the room is lit by its own lamps, ./den.js
    float s = seed * 17.0 + float(room), sill = hh > 1.15 ? 0.12 : 0.80, W = max(room > 5 ? 2.6 : 1.9, hw + 1.0); r = mix(r, 0.165 * den(vec2(p.x + W, p.y + hh + sill), d.xy / max(-d.z, 0.05), vec3(2.0 * W, max(2.55, 2.0 * hh + sill + 0.2), room > 5 ? 5.0 + 4.0 * h1(s) : 3.6 + 1.4 * h1(s)), room < 6, vec4(h1(s + 0.31), h1(s + 0.57), h1(s + 0.73), h1(s + 0.91)), max(px.x, px.y)), uNight); }
  float wide = vnoise(vec2(q.x * 2.6 + seed * 71.0 + 0.3 * q.y, q.y * 0.5 + seed * 9.0)), fold = mix(0.5, 0.5 + (0.26 + 0.34 * wide) * sin(q.x * (52.0 + 30.0 * h1(seed)) + 3.4 * sin(q.x * 6.3 + seed * 40.0) + 3.0 * wide), sat(1.0 - px.x * 40.0)); // folds, some wide and some narrow
  bool net = cover == 1 || cover == 2 && chance(seed, 9) < 0.55; /* thin white cloth, alone or behind the drapes */ if (net) { r = mix(vec3(0.030, 0.028, 0.025), vec3(0.64, 0.628, 0.596) * (0.50 + 0.22 * fold + 0.72 * wide), 0.78 + 0.14 * fold); by = 0.06; }
  if (cover == 2) { k = step(hw * (0.72 - 0.42 * open), abs(q.x)); sh = 0.42 + 0.50 * fold + 0.50 * wide; by = 0.036; }
  if (cover == 3) { float low = hh - 2.0 * hh * (0.18 + 0.72 * open); k = step(low, q.y); cloth = mix(vec3(0.74, 0.70, 0.61), vec3(0.78), h1(seed + 2.2)); by = 0.073; sh = 0.94 + 0.12 * wide - 0.35 * ln(q.y, low + 0.015, 0.03, px.y); }
  if (cover == 4) { float t = 0.25 + 0.9 * open, s = fract(q.y / 0.05) * 0.05, cov = min(0.05, 0.048 * abs(sin(t) + d.y * slope * cos(t))), up = chance(seed, 2) < 0.35 ? 0.35 + 0.5 * open : 0.02, near = sat(1.5 - px.y * 30.0); k = mix(cov / 0.05, band(s, 0.0, cov, px.y), near) * step(2.0 * hh * up - hh, q.y); cloth = vec3(0.72, 0.70, 0.64); sh = 0.8 + 0.35 * mix(0.5, s / 0.05, near); by = 0.072; }
  Pane o; o.c = mix(r, cloth * sh * 0.80, k); o.sun = mix(net ? 0.95 : 0.7, 0.95, k); /* the sun that falls into a room comes back from its floor and walls */ o.on = step(chance(seed, 7), room > 5 ? officeLit(room > 6) : homesLit()) * mix(net ? 0.06 : 0.75, by, k); return o;
}
// What coated glass gives back of the sky: its colour, a good fifth of the light at most.
// coated(c): see lights.js
float row2(float y, float w) { return step(0.42, fract(y / w)); }
vec3 ware(float r) { float k = fract(r * 17.3), b = fract(r * 7.31); vec3 c = k < 0.28 ? vec3(0.58, 0.56, 0.51) : k < 0.44 ? vec3(0.33, 0.21, 0.11) : k < 0.56 ? vec3(0.05, 0.05, 0.055) : k < 0.66 ? vec3(0.42, 0.06, 0.04) : k < 0.74 ? vec3(0.05, 0.10, 0.24) : mix(vec3(0.33), 0.5 + 0.5 * cos(6.2832 * (vec3(0.02, 0.36, 0.70) + r)), 0.45); return c * (0.4 + 0.6 * b); }
// Fruit and vegetables, then flowers, in shares of a tenth. A table: the driver builds it far faster than a chain of questions.
const vec3 CROP[20] = vec3[20](vec3(0.62, 0.22, 0.03), vec3(0.13, 0.27, 0.05), vec3(0.15, 0.30, 0.06), vec3(0.42, 0.05, 0.03), vec3(0.60, 0.45, 0.06), vec3(0.20, 0.36, 0.10), vec3(0.16, 0.05, 0.12), vec3(0.44, 0.33, 0.20), vec3(0.50, 0.52, 0.42), vec3(0.55, 0.14, 0.05), vec3(0.62, 0.10, 0.18), vec3(0.66, 0.48, 0.08), vec3(0.62, 0.58, 0.60), vec3(0.62, 0.10, 0.18), vec3(0.38, 0.14, 0.45), vec3(0.60, 0.25, 0.08), vec3(0.64, 0.60, 0.60), vec3(0.62, 0.12, 0.20), vec3(0.66, 0.48, 0.08), vec3(0.40, 0.14, 0.42));
// A shop behind its glass. p: metres from the middle of the front, the floor lies at -hh, hw: half its width, kind: see trades.js. Daylight fades with depth, lamps on the ceiling light the rest.
// The driver copies every function into every place that calls it, and the time to build the program grows faster than its length. So the branches here only say what is to be seen (a row of goods, one thing, a picture), and the drawing itself stands once, at the end.
Pane shopAt(vec2 p, vec3 d, float hw, float hh, int k, float seed, vec2 px) {
  float fl = -hh, ce = hh + 0.35, D = 4.5 + 4.0 * h1(seed + 0.31), W = max(hw - 0.08, 0.8); d.z = min(d.z, -0.02); vec3 iv = 1.0 / (abs(d) + 1e-4); float tz = D * iv.z, tx = max(0.0, (W - sign(d.x) * p.x) * iv.x), ty = (d.y > 0.0 ? ce - p.y : p.y - fl) * iv.y, t = min(tz, min(tx, ty)); vec3 q = vec3(p, 0.0) + d * t; float dep = -q.z, wk = h1(seed + 4.4), lamp = 0.0; vec2 pq = px * (1.0 + t);
  vec3 wall = k == 8 ? vec3(0.11, 0.06, 0.05) : k == 7 ? vec3(0.74, 0.73, 0.71) : wk < 0.3 ? vec3(0.62, 0.58, 0.49) : wk < 0.5 ? vec3(0.56, 0.44, 0.31) : wk < 0.7 ? vec3(0.66, 0.65, 0.62) : wk < 0.85 ? vec3(0.40, 0.47, 0.42) : vec3(0.50, 0.24, 0.19), c = wall;
  vec4 G = vec4(0.0, 0.0, 1.0, 1.0), V = vec4(0.0); float gs = 0.0, gb = 0.0, wn = 0.0, wa = 0.0, shade = 1.0; bool goods = false; // G: a row of goods, the point on its board and the size of a place; gs its chance number, gb the board itself. wn, wa: one thing in one colour and how much of it covers c. V: a picture, its point, darkest and lightest
  if (t == ty) { vec2 g = abs(fract(vec2(q.x / 1.7 + 0.5, q.z / 2.1)) - 0.5) * vec2(1.7, 2.1), i = floor(q.xz / 0.42); bool up = d.y > 0.0; lamp = !up ? 0.0 : k == 8 ? smoothstep(0.11, 0.05, length(g)) : band(g.x, 0.0, wk < 0.5 ? 0.10 : 0.55, 0.04) * band(g.y, 0.0, wk < 0.5 ? 0.10 : 0.28, 0.04); c = up ? vec3(k == 8 ? 0.05 : 0.62) : wk < 0.45 ? vec3(0.19, 0.12, 0.07) * (0.8 + 0.4 * h1(floor(q.x / 0.11))) : mix(vec3(0.42), vec3(0.24, 0.22, 0.20), wk > 0.72 ? mod(i.x + i.y, 2.0) : 0.35); }
  else { vec2 u = t == tz ? vec2(q.x, q.y - fl) : vec2(q.z, q.y - fl); shade = 0.82 + 0.18 * smoothstep(0.0, 1.6, u.y); // back wall or side wall: shelves, pictures, mirrors, machines
    if (k == 0 && u.y < 2.2) { float y = mod(u.y, 0.42); goods = true; G = vec4(u.x, y - 0.03, 0.13, 0.30); gs = seed + floor(u.y / 0.42) * 5.0; c = wall * 0.45; gb = band(y, 0.0, 0.03, pq.y) * 0.6; }
    if (k == 3) { if (u.y > 0.5 && u.y < 1.65) { wn = floor(u.x / 0.05) * 1.7 + seed; wa = 1.0; V.w = 0.58 + 0.48 * fract(u.x / 0.05); } goods = u.y > 1.85 && u.y < 2.1; G = vec4(u.x, u.y - 1.85, 0.32, 0.22); gs = seed; }
    if (k == 4) { float x = abs(mod(u.x, 1.3) - 0.65); c = x < 0.36 && u.y > 0.95 && u.y < 2.05 ? vec3(0.62, 0.66, 0.68) : x < 0.42 && u.y > 0.72 && u.y < 0.86 ? vec3(0.72) : wall; }
    if (k == 6) { float r = length(vec2(mod(u.x, 0.72) - 0.36, u.y < 1.05 ? u.y - 0.55 : u.y - 1.55)); c = u.y > 2.1 ? wall : r > 0.21 ? vec3(0.62, 0.64, 0.64) : r < 0.17 ? vec3(0.04, 0.05, 0.07) : vec3(0.36); }
    bool bar = k == 8 && t == tz && u.y > 1.15 && u.y < 2.1; if (bar) { goods = true; G = vec4(u.x, mod(u.y - 1.15, 0.45), 0.085, 0.33); gs = seed; c = vec3(0.20, 0.11, 0.05); lamp = 0.03; }
    if (k == 7 || k == 1 || k == 5 || k == 8 && !bar) { float x = u.x / 1.35, i = floor(x); vec2 g = abs(vec2(fract(x) - 0.5, (u.y - 1.62) / 1.35)), z = vec2(0.16, 0.14) + vec2(0.14, 0.17) * vec2(h1(i + seed), h1(i * 3.0 + seed)); if (all(lessThan(g, z))) { c = vec3(0.05); wn = i * 9.1 + seed; wa = all(lessThan(g, z - 0.025)) ? 1.0 : 0.0; V = vec4(u * 5.0 + i * 3.0, 0.58, 0.55); } }
    if (k == 2 && t == tz && u.y > 1.72 && u.y < 2.56) { // the menu over the counter: boards of about a metre, each a heading, dishes with their prices, now and then a picture
      float x = u.x / 0.98, i = floor(x), y = (2.52 - u.y) / 0.088, r = floor(y), len = h1(i * 7.0 + r * 3.1 + seed), near = sat(1.7 - pq.y * 40.0); vec2 f = vec2(fract(x), fract(y)); bool white = h1(seed * 5.1) < 0.45, head = r < 0.5; c = white ? vec3(0.66, 0.64, 0.58) : vec3(0.045, 0.05, 0.047); vec3 pen = white ? vec3(0.07, 0.06, 0.06) : vec3(0.66, 0.64, 0.56);
      vec4 e = head ? vec4(0.10, 0.42 + 0.2 * len, 0.08, 0.86) : vec4(0.07, 0.30 + 0.36 * len, 0.30, 0.74); float word = band(f.x, e.x, e.y, pq.x) * (head ? 1.0 : mix(0.7, step(0.17, h1(floor(u.x * 34.0) + r * 5.0)), near)) + (head ? 0.0 : band(f.x, 0.82, 0.93, pq.x)), m = sat(word) * mix(0.44, band(f.y, e.z, e.w, pq.y / 0.088), near) * (head ? 0.9 : 0.72);
      lamp = white ? 0.05 : 0.0; bool pic = !head && h1(i * 3.0 + seed) < 0.3, rim = abs(f.x - 0.5) > 0.48; c = rim ? vec3(0.10) : pic ? c : mix(c, pen, head ? m * 0.4 : m); wn = pic ? i * 9.0 + seed * 2.0 : seed * 2.9; wa = rim ? 0.0 : pic ? 1.0 : head ? m * 0.6 : 0.0; V = vec4(u * 9.0 + i * 5.0, pic ? 0.55 : 0.0, pic ? 0.6 : 1.0); }
    if (k == 9) c = u.y > 1.0 && u.y < 1.9 && fract(u.x / 1.1) > 0.3 ? vec3(0.45, 0.47, 0.5) : wall; }
  // what stands in the room: a counter, tables, racks
  float zm = 1.7 + 1.1 * h1(seed + 2.2), tm = zm * iv.z, top = k == 0 ? 1.38 : k == 2 ? 1.18 : k == 5 ? 1.08 : k == 3 ? 1.35 : k == 8 ? 1.08 : k == 4 ? 1.02 : 0.78, w = k == 1 ? 0.40 : k == 4 ? 0.24 : W * 0.62; vec2 f = p + d.xy * tm; f.y -= fl; float u = k == 1 ? abs(fract(f.x / 1.45 + 0.2) - 0.5) * 1.45 : k == 4 ? abs(fract(f.x / 1.3) - 0.5) * 1.3 : abs(f.x - (h1(seed + 3.0) - 0.5) * W) / (k == 0 || k == 3 ? 1.0 : 1.4);
  if (tm < t && k != 10 && k != 7 && u < w && f.y < top && !(k == 3 && f.y < 0.42) && !(k == 4 && (f.y > 0.98 || f.y < 0.42 && u > 0.05)) && !(k == 1 && f.y < 0.72 && u > 0.03 && (abs(u - 0.33) > 0.05 || f.y > 0.95))) { bool set = k == 2 && f.y > 0.5 && f.y < 1.12; dep = zm; goods = k == 0 || set; shade = set ? 1.35 : 1.0; lamp = set ? 0.02 : 0.0; gb = 0.0;
    G = k == 0 ? vec4(f.x, mod(f.y, 0.44) - 0.03, 0.12, 0.31) : vec4(f.x, mod(f.y - 0.55, 0.3), 0.17, 0.17); gs = k == 0 ? seed + 40.0 + floor(f.y / 0.44) * 3.0 : seed + 11.0; wn = floor(f.x / 0.06) + seed * 3.0; wa = k == 3 ? 1.0 : 0.0; V.zw = vec2(0.0, 0.5 + 0.6 * fract(f.x / 0.06));
    c = k == 0 ? vec3(0.20) : k == 2 ? (set ? vec3(0.34, 0.33, 0.31) : vec3(0.26, 0.17, 0.10)) : k == 1 ? (f.y > 0.70 ? vec3(0.56, 0.5, 0.42) : vec3(0.08, 0.06, 0.05)) : k == 4 ? vec3(0.06, 0.055, 0.06) : k == 8 ? vec3(0.16, 0.08, 0.04) : vec3(0.32, 0.22, 0.14); }
  // the goods in the window itself: dolls in clothes, one to four boards of boxes above each other, cakes in the window of a cafe
  float tw = 0.42 * iv.z; f = p + d.xy * tw; f.y -= fl; float i = floor(f.x / 1.15), r = h1(i * 5.3 + seed), q1 = fract(r * 7.0), y = f.y - 0.55, x = (fract(f.x / 1.15) - 0.5) * 1.15 - (r - 0.5) * 0.4 - 0.022 * sin(y * 3.6 + r * 40.0), a = abs(x), hem = q1 < 0.5 ? 0.28 + 0.6 * q1 : 0.0; /* figures: hem of the skirt, 0 in trousers; b: half the width of the body at the height y; their weight is on one leg, some hold a hand on the hip, and in every other shop they have no heads */
  bool up = y > 0.82, bare = !up && y < hem; float b = up ? max(min(0.092 + 0.28 * abs(y - 1.0), 0.036 + (1.40 - y) * 2.0), 0.036) : bare || hem == 0.0 ? 0.0 : 0.138 + 0.12 * (0.80 - y); bool limb = up ? y < 1.33 && abs(a - 0.20 - (x * (q1 - 0.55) > 0.0 ? 0.10 * max(0.0, 1.0 - abs(y - 1.07) * 4.4) : 0.05 * (1.33 - y))) < 0.026 : b == 0.0 && abs(a - 0.066) < (bare ? 0.022 + 0.022 * y : 0.046 + 0.032 * y), head = h1(seed + 3.3) < 0.5 && y > 1.40 && length(vec2(x, (y - 1.545) * 0.68)) < 0.072;
  float tier = clamp(floor((f.y - 0.55) / 0.42), 0.0, k == 0 ? floor(3.3 * h1(seed + 6.6) + 0.3) : 0.0), on = f.y - 0.55 - tier * 0.42, n1 = floor(f.x / 0.21); bool cake = k == 2 && h1(seed + 8.2) < 0.6, shelf = f.y < 0.55 || tier > 0.5 && on < 0.022, doll = k == 3 && y > 0.0 && r > 0.1 && (y < 1.45 && a < b || limb || head), box = (k == 0 || cake) && on < (cake ? 0.17 : 0.34) * (0.42 + 0.58 * h1(n1 * 7.13 + seed + 70.0 + tier * 3.7)) && abs(fract(f.x / 0.21) - 0.5) < 0.42 && h1(floor(f.x / 0.9) + seed + tier * 1.9) > 0.2;
  if ((k == 0 || k == 3 || cake) && tw < t && abs(f.x) < W && (shelf || doll || box)) { dep = 0.42; goods = box && !shelf && !cake; wa = doll && !shelf && !head && y < 1.34 && (y > 0.86 || !limb || !bare && y > 0.05) ? 1.0 : 0.0; shade = 1.0; lamp = 0.0; gb = 0.0; c = shelf ? vec3(0.30, 0.25, 0.19) : cake ? vec3(0.46, 0.27, 0.12) + vec3(0.20, 0.27, 0.27) * h1(n1 + seed) : h1(seed + 1.7) < 0.3 ? vec3(0.05) : vec3(0.62, 0.58, 0.52); G = vec4(f.x, on, 0.21, 0.34); gs = seed + 70.0 + tier * 3.7; wn = i * 3.0 + (y < 0.98 && q1 > 0.2 ? 1.0 : 0.0) + seed; V.zw = vec2(0.0, 0.62 + 0.46 * sat(1.0 - a * 4.5) + (limb && y > 0.86 ? 0.16 : 0.0)); }
  // now draw it
  float tone = V.z + V.w * (V.z > 0.0 ? vnoise(V.xy) : 1.0); if (goods) { float i = floor(G.x / G.z), r = h1(i * 7.13 + gs), s = h1(i * 3.7 + gs), top = G.w * (0.42 + 0.58 * r), v = sat(G.y / top), w = (0.5 - 0.16 * s) * (s < 0.5 ? 1.0 : s < 0.75 ? 1.0 - 0.6 * smoothstep(0.55, 0.75, v) : sqrt(max(1.0 - (2.0 * v - 1.0) * (2.0 * v - 1.0), 0.0))), near = sat(1.6 - pq.x / G.z * 2.0); wn = i * 5.9 + gs * 3.0; tone = 0.8 + 0.4 * band(fract(G.y / top * 1.5), 0.3, 0.8, pq.y * 3.0); wa = mix(0.62 * band(G.y, 0.0, G.w * 0.7, pq.y), band(fract(G.x / G.z) - 0.5, -w, w, pq.x / G.z) * band(G.y, 0.0, top, pq.y), near); c = mix(c, vec3(0.27, 0.23, 0.19), wa * (1.0 - near)); wa *= near; }
  float day = 1.0 / (1.0 + dep * dep * 0.9); Pane o; o.c = mix(mix(c, ware(h1(wn)) * tone, wa), vec3(0.5), gb) * shade * (0.105 + 0.34 * day) + lamp * vec3(0.45, 0.42, 0.35); o.sun = mix(0.55 * day, 1.7, smoothstep(1.1, 0.35, dep)); /* what stands right behind the glass has the sun on it: the pane takes a fifth, but o.c counts only the half of the sky that a window sees */ o.on = (dep < 0.5 ? 0.45 : 0.30) / (0.105 + 0.34 * day) + 9.0 * lamp; /* lamps light the back of a room as well as its front, spots the goods in the window, and all of them are far brighter than what they light */ return o;
}
// The window of a shop to let: sheets of paper from a roll, brown or white, each hung a little askew, with tape at the seams; one has come loose and lets one look in. -> 1 where it does. c: the room behind it, n: a noise
float papered(vec2 p, vec2 h, float seed, vec2 px, inout vec3 c, float n) {
  float s = p.x / 0.92 + 0.05 * p.y * (h1(seed * 31.0) - 0.5) + seed * 9.0, i = floor(s), f = fract(s), r = h1(i * 3.7 + seed * 50.0), top = h.y - 0.10 - 0.5 * r * r - (r > 0.86 ? 0.45 + f * 0.5 : 0.0), o = step(top, p.y) * step(0.0, h.y - 0.2);
  float tape = band(abs(f - 0.5), 0.44, 0.56, px.x) * step(abs(fract(p.y * 1.7 + r) - 0.5), 0.05); vec3 q = mix(vec3(0.33, 0.235, 0.145), vec3(0.56, 0.55, 0.51), step(0.45, h1(seed * 77.0))) * (0.74 + 0.30 * r + 0.24 * (n - 0.5)) * (1.0 - 0.30 * ln(f, 0.0, 0.03, px.x)) * (1.0 - 0.14 * ln(fract(p.y * 2.1 + r * 3.0), 0.5, 0.03, px.y * 2.1));
  c = mix(mix(q, vec3(0.60, 0.59, 0.55), 0.6 * tape), c, o); return o;
}
// Bars of a window by type: 1 double hung, 2 casement pair, 3 slider, 4 fixed, 5 picture window with side sashes. All of them are the same few lines: the frame, what divides the sashes, and thin bars within them.
float bars(vec2 p, float hw, float hh, int f, vec2 px) {
  int kind = f & 7, nx = (f >> 3) & 7; bool low = kind == 1 && p.y <= 0.0; float st = 0.05, side = hw - min(0.75, hw * 0.48), w = 2.0 * hw / (kind == 3 ? 2.0 : kind == 1 ? 1.0 : max(1.0, floor(2.0 * hw / (kind == 2 ? 0.62 : 1.4) + 0.5))), x = mod(p.x + hw, w), dx = kind == 5 ? abs(abs(p.x) - side) : min(x, w - x), tx = kind == 5 ? 0.13 : kind == 3 ? 0.05 : kind == 2 ? 0.09 : kind == 1 ? 0.0 : 0.08, ty = kind == 1 || kind == 5 && abs(p.x) > side ? 0.05 : 0.0;
  float P = kind == 2 ? w : 2.0 * hw / float(max(nx, 1)), u = mod(p.x + hw + (kind == 2 ? 0.5 * w : 0.0), P), v = mod(p.y + hh, hh * 0.5), m = low ? 0.0 : 0.024;
  float b = max(1.0 - band(p.x, st - hw, hw - st, px.x), 1.0 - band(p.y, st * 1.2 - hh, hh - st, px.y)); b = max(b, max(ln(dx, 0.0, tx, px.x), ln(p.y, 0.0, ty, px.y))); return max(b, max(ln(min(u, P - u), 0.0, nx > 1 ? m : 0.0, px.x), ln(min(v, hh * 0.5 - v), 0.0, (f & 64) != 0 ? m : 0.0, px.y)));
}
// Share of a pixel w wide that lies in a..b of a pattern repeating every P. Far away it settles at the pattern's true average.
float rowOf(float x, float P, float a, float b, float w) { vec2 X = vec2(x - 0.5 * w, x + 0.5 * w), f = floor(X / P), I = f * (b - a) + clamp(X - f * P, a, b); return (I.y - I.x) / max(w, 1e-5); }
${TONES}${BOARDS}
// Raised or sunk rectangle: 1 inside, and the slope of its bevelled edge.
float panel(vec2 q, vec2 h, float bev, out vec2 slope) { vec2 d = h - abs(q); float e = min(d.x, d.y); slope = e > 0.0 && e < bev ? (d.x < d.y ? vec2(sign(q.x), 0.0) : vec2(0.0, sign(q.y))) : vec2(0.0); return step(0.0, e); }
${TABLES}

// One way through for all: every material is a block of its own that sets the same few values, they are written once at the end. An early return, a long chain of else or a derivative inside a branch doubles the time the driver needs to build this program.
void main() {
  int m = vMat, kind = int(vS.y + 0.5); vec3 N = normalize(vN); if (!gl_FrontFacing) N = -N; vec2 p = vUv.xy, h = vUv.zw, gx = dFdx(p), gy = dFdy(p), hx = dFdx(h), hy = dFdy(h); vec3 wx = dFdx(vWorld), wy = dFdy(vWorld), q1 = cross(wy, N), q2 = cross(N, wx), T = q1 * gx.x + q2 * gy.x, B = q1 * gx.y + q2 * gy.y; float ik = inversesqrt(max(dot(T, T), dot(B, B)) + 1e-20); T *= ik; B *= ik;
  vec2 px = vec2(length(vec2(gx.x, gy.x)), length(vec2(gx.y, gy.y))); float pm = max(px.x, px.y), fine = sat(1.6 - pm * 90.0), seed = vS.x / 255.0, dither = ign(gl_FragCoord.xy, uFrameNo);
  vec3 c = lin(vCol), V = normalize(vWorld - uCam), d = vec3(dot(V, T), dot(V, B), dot(V, N)); vec4 look = LOOK[m], wash = WASH[m]; float rough = look.x, metal = 0.0, flag = 0.0, aux = 0.0, cav = 1.0, bump = look.y, scl = look.w; int L = int(look.z); vec2 tl = vec2(0.0); bool gone = false, plain = look.y > 0.0, wall = m < 5 || m == STONE && kind < 9; if (wall || m == TRIM || m == WINDOW) c = weathered(c);
  vec2 pq = vec2(9.0), ph = vec2(0.0); float pb = 0.004, pk = 0.0; // a bevelled rectangle: the point, its half size, width of the bevel, strength
  float n1 = vnoise(p * wash.xy + seed * 40.0), n2 = vnoise(m == TRIM ? vWorld.xz * 5.0 : m == SIGN ? vec2(p.x * 7.0 + seed * 9.0, p.y * 0.7) : m == CLOTH ? vec2(p.x * 4.0 + seed * 60.0, p.y * 0.9) : m == ROOF_TILE ? p * 9.0 : p * 3.0 + seed * 9.0); c *= wash.z + wash.w * n1;

  if (m == SCREEN || m == BARS) { float x = fract(p.x / 0.125) * 0.125, cov = m == SCREEN ? 0.30 : vS.y > 1.5 ? 0.62 : min(1.0, band(x, 0.0, 0.016, px.x) + ln(p.y, h.x - 0.03, 0.05, px.y) + ln(p.y, 0.08, 0.03, px.y)); gone = dither > cov; flag = m == SCREEN ? ${FLAG.GLASS}.0 : 0.0; aux = m == SCREEN ? 0.3 : 0.0; }

  if (m == LEAF && kind > 1) { // a twig on a flat piece: pairs of small leaves along a stem, kind: how many. Far away half of it is air
    float up = step(0.0, p.y), x = p.x - 0.5 * up, i = floor(x), s = 1.12 - 0.55 * i / float(kind), y = abs(p.y), o = i < 0.0 || i > float(kind) - 0.5 ? 1.0 : length(vec2((x - i - 0.22 - 0.5 * y) / (0.40 * s), (y / s - 0.5) * 2.0)) - 1.0, w = pm * 2.5; gone = dither > mix(max(1.0 - smoothstep(-w, w, o), 1.0 - smoothstep(0.03, 0.04 + pm, y)), 0.60, sat(pm * 3.0 - 0.5)); c *= 0.78 + 0.44 * h1(i * 3.7 + up * 5.1 + seed * 9.0); }

  // The inside of a shop is asked for in two places below. Worked out once, here.
  bool shop = m == GLASS && vS.z > 15.5; float openS = max(step(chance(seed, 6), shopsLit()), 0.07 * step(chance(seed, 9), 0.5)); vec3 lampS = shopLampOf(chance(seed, 5)); Pane S = Pane(vec3(0.045, 0.043, 0.04), 0.1, openS); // a shop that has closed leaves one lamp on, or none
#ifndef LITE
  if (shop || m == SHOP) { vec3 dim = S.c; S = shopAt(p, d, h.x, h.y, shop ? int(vS.z - 15.5) : (kind & 15) == 11 ? 10 : kind & 15, seed * 17.0, px); int hang = shop ? kind : int(vS.w + 0.5) & 7; if (hang == 6) { float o = papered(p, h, seed, px, S.c, n1); S.sun = mix(0.6, S.sun, o); S.on *= o; }
    if (hang == 4) { /* upright blinds, strips of 11 cm as in ../interiors/fittings.js: none hangs quite like the next, its edge lies over the neighbour, a few stand open; after dark lamps shine through the cloth, less towards the floor */ float s = p.x / 0.11, f = fract(s), r = h1(floor(s) + seed * 97.0), e = px.x / 0.11, lap = mix(0.86, mix(0.42, 1.0, smoothstep(0.0, 0.18 + e, f - 0.24 * r)), sat(1.4 - 2.0 * e)), way = step(0.07, r); S.c = mix(S.c, vec3(0.34, 0.33, 0.30) * (0.70 + 0.28 * r + 0.24 * f), 0.94 * way); S.sun = mix(S.sun, 0.5, way); S.on *= mix(1.0, 0.30 * lap * (0.55 + 0.6 * r) * (0.85 + 0.25 * clamp(p.y / h.y, -1.0, 1.0)), way); }
    S.c = mix(dim, S.c, uFull); S.on *= openS; }
#endif
  if (m == GLASS || m == WINDOW) {
    bool win = m == WINDOW; int cover = win ? kind & 7 : kind, room = win ? (kind >> 3) & 7 : int(vS.z + 0.5), id = int((win ? vS.z : vS.w) + 0.5); vec3 trim = c, sash = c; float inside = 1.0, lit = 1.0; bool coat = !shop && cover > 4; if (coat && !win) { sash = vec3(id > 127 ? 0.42 : 0.035); id &= 127; }
    if (win) { sash = lin(unpack332(vS.w)); inside = band(p.x, -h.x, h.x, px.x) * band(p.y, -h.y, h.y, px.y); vec3 s = vec3(dot(uSunDir, T), dot(uSunDir, B), dot(uSunDir, N)); // recess drawn flat: the sun reaches only the part of the pane the reveal does not shade
      if (s.z > 0.02) { vec2 o = p + 0.085 * s.xy / s.z; lit = band(o.x, -h.x, h.x, px.x) * band(o.y, -h.y, h.y, px.y); } cav = mix(1.0, 0.62 + 0.38 * smoothstep(0.0, 0.22, h.y - p.y), inside); trim *= (1.0 - 0.4 * ln(p.y, -h.y - 0.075, 0.02, px.y)) * (1.0 - ((kind >> 6) > 1 ? 0.45 : 0.0) * ln(p.y, h.y + 0.13, 0.02, px.y)); }
    float b = (id & 7) > 0 ? bars(p, h.x, h.y, id, px) : 0.0; Pane g = S; if (!shop) { g = paneAt(p, d, h.x, h.y, cover, room, seed, px); g.c *= mix(mix(1.0, BEHIND * (chance(seed, 12) < DRAWN ? 0.22 : 1.0), smoothstep(0.004, 0.030, pm)), 1.0, uNight); }
    if (shop && cover == 5) { g.c = mix(g.c, vec3(0.30, 0.34, 0.32), 0.35) * (0.85 + 0.25 * sin(p.x * 180.0) * fine); g.on *= 0.4; }
    float glass = inside * (1.0 - b), veil = sat(g.sun * 1.3 - 0.026); bool office = !shop && room > 5, paper = shop && cover > 6; float A = g.on * (shop ? shopLamps() : uNight * (office ? ${LAMP_OFFICE} : ${LAMP_HOME})), E = skyWall(); bool on = A > 0.0 && (paper || uSunDir.y < 0.004 - 0.012 * chance(seed, 8)); /* A: the lamps, E: the sky. While the sun is up a pane is glass, and what the lamps add makes the room behind it paler; then the pane gives light itself */ if (coat && !on) g.c = mix(coated(trim) * sheen(vWorld, N), vec3(0.24), 0.5 * veil); c = mix(trim, mix(g.c, sash * mix(0.35, 1.0, lit), b), inside);
    if (glass > 0.5) { tl = leanOf(shop ? p * 0.12 : p, seed, shop ? 3.0 : sashAt(p, h, id).z); /* plate glass bends in one long wave, other panes in smaller ones */ vec3 l = shop ? lampS : office ? officeOf(chance(seed, 5)) : lampOf(chance(seed, 5)); float k = most(l), du = coat || paper ? 0.0 : dustOf(p, h, seed, px, n1), was = most(c) + 1e-3;
      float off = shop ? 0.0 : sat(pm * 10.0 - 0.2); rough = paper ? 0.9 : mix(0.035, 0.18, shop ? 0.0 : sat(pm * 5.0 - 0.1)); tl = mix(tl, ajar(vec2(chance(seed, 13), chance(seed, 14)), chance(seed, 11)), off); flag = paper || on ? 0.0 : ${FLAG.GLASS}.0; if (coat) { A = on ? A * 0.75 : 0.0; if (!on) metal = mix(0.85, 0.6, veil); } k = E + A * k; aux = on ? k - E : (was * mix(1.0, g.sun * lit, glass) + du * lit) / (was + du) * E / k; c = min((c * (E * (shop || coat ? 1.0 : mix(1.0, BEHIND, uNight)) + A * l) + du * E) / (on ? k : E), vec3(0.95)); }
  }
  if (m == NUMBER) { vec2 q = p / h; float n = vS.x * 100.0 + vS.y, digits = n > 999.0 ? 4.0 : n > 99.0 ? 3.0 : n > 9.0 ? 2.0 : 1.0, x = (-q.x * 0.5) * 4.0 + digits * 0.5, i = floor(x), k = mod(floor(n / pow(10.0, digits - 1.0 - i) + 0.001), 10.0); gone = i < 0.0 || i >= digits || textureLod(tDigits, vec2((k + fract(x)) / 10.0, q.y * 0.5 + 0.5), sat(log2(pm * 420.0)) * 3.0).r < 0.45; metal = 0.6; }
  if (m == LETTER) { // painted on a board, glowing tubes, gilded, or cut out of the air
#ifdef LITE
    gone = true;
#else
    int k = int(vS.w + 0.5), how = k & 7; float ft = pm * 16.0; vec2 q = typeAt(p * 16.0 + 1024.0, ft, float(k >> 3) / 31.0 * 2.4); float a = q.x, cut = mix(0.5, dither, smoothstep(1.2, 2.6, ft)), core = sat(q.y * 0.45); gone = (how == 0 ? a < 0.02 : how == 4 ? sat((q.y + 2.6) / max(ft, 0.35) + 0.5) < cut : a < max(cut, 0.02)) || uFull < 1.0 && dither > uFull;
    c = how == 0 || how == 4 ? mix(lin(vS.rgb / 255.0), c, a) : how == 2 ? mix(c, vec3(1.0), 0.45 * core * core) : c; rough = how == 3 ? 0.28 : 0.45; metal = how == 3 ? 0.9 : 0.0; aux = how == 2 ? mix(0.4, ${LAMP_NEON}, uNight) : h.x * uNight * ${LAMP_SIGN}; if (how != 2) c = mix(c, stained(c), sat(h.x * 4.0) * uNight);
#endif
  }
  if (m == NEON) aux = mix(0.4, ${LAMP_NEON}, uNight);
  if (m == PANE) { flag = ${FLAG.GLASS}.0; aux = 0.4; }
  if (m == METAL && vS.z > 199.5) { vec2 q = floor(p / vec2(1.5, 2.0)) + seed * 40.0; bool line = vS.w > 0.5 && dither < rowOf(h.x + 0.11, 2.0 + (floor(vS.w + 0.5) * 256.0 + floor(vS.y + 0.5)) / 21845.0, 0.0, 0.22, px.y); c = line ? EDGE : min(coated(c) * 1.3 * sheen(vWorld, N), vec3(0.8)); metal = line ? 0.0 : 0.6; rough = line ? 0.5 : 0.07; flag = line ? 0.0 : ${FLAG.GLASS}.0; aux = line ? 0.0 : 1.0; tl = (vec2(h1(q.x * 3.1 + q.y * 7.7), h1(q.x * 5.3 + q.y * 1.9)) - 0.5) * 0.012; } // a skin of glass: the panels between its storeys are glass too, painted on the back
  if (m == LAMP) { aux = uNight * ${LAMP_BULB}; c *= mix(vec3(1.0), vec3(1.30, 0.86, 0.45), uNight); } // a warm bulb, 2700 kelvin beside the paint of its shade
  if (m == SHOP) { // a whole front drawn flat: base, glass, door, transom
    int w = int(vS.w + 0.5), sort = kind & 15; bool band_ = (w & 8) != 0; float y = p.y + h.y, dx = (float(kind >> 4) / 15.0 * 2.0 - 1.0) * h.x, dw = h.x > 4.0 ? 0.9 : 0.5, tr = band_ ? min(2.0 * h.y - 0.5, 2.55) : 2.0 * h.y - 0.06, door = band(abs(p.x - dx), -1.0, dw, px.x) * band(y, -2.0, 2.2, px.y), low = band(y, -9.0, 0.52, px.y) * (1.0 - door), P = 2.0 * h.x / max(1.0, floor(2.0 * h.x / 1.6 + 0.5)), x = mod(p.x + h.x, P), z = mod(p.x + h.x, 0.42);
    float b = max(max(ln(y, tr, 0.10, px.y), ln(y, 0.54, 0.06, px.y) * (1.0 - door)), max(1.0 - band(abs(p.x), -1.0, h.x - 0.05, px.x), ln(abs(p.x - dx), dw, 0.07, px.x) * step(y, tr))); b = max(b, max(ln(min(x, P - x), 0.0, 0.05, px.x) * (1.0 - door), band_ && y > tr ? ln(min(z, 0.42 - z), 0.0, 0.03, px.x) : 0.0));
    Pane g = S; if (sort == 11) { g.c = vec3(0.30) * (0.8 + 0.3 * fract(y / 0.075)); g.on = 0.0; } g.c *= 1.0 - (w > 8 ? 0.35 : 0.0) * door;
    c = mix(mix(g.c, lin(unpack332(vS.z)), low), c, sat(b)); float glass = (1.0 - low) * (1.0 - sat(b)); bool pane = glass > 0.5 && sort != 11, lit = pane && uSunDir.y < 0.0 && g.on > 0.0; float A = pane ? g.on * shopLamps() : 0.0, E = skyWall(), k = E + A * most(lampS); tl.x = glass > 0.5 ? (h1(floor(p.x) + seed) - 0.5) * 0.012 : 0.0; rough = pane ? 0.05 : 0.5; flag = pane && !lit ? ${FLAG.GLASS}.0 : 0.0; aux = lit ? k - E : pane ? 0.12 * E / k : 0.0; c = min(c * (E + A * lampS) / (lit ? k : E), vec3(0.95)); }

  bool grit = m == GRAVEL, paint = kind > 1, turn = fract(seed * 7.31) > 0.5, cement = m == STUCCO && kind == 2; float w1 = 0.5, w2 = 0.5, w3 = 0.5, w4 = 0.5, w5 = 0.5; if (grit || m == MEMBRANE || wall) { /* five noises, asked for in one place: spots and pools on flat roofs, on walls what rain and years leave. The driver copies the function wherever it is called */ vec2 z = p + seed * vec2(61.0, 37.0), q = turn ? p : p.yx; w1 = vnoise(wall ? vec2(p.x * 2.7 + seed * 31.0, p.y * 0.17) : z * 0.21); w2 = vnoise(wall ? vec2(p.x * 5.5 + seed * 70.0, p.y * 0.35) : z * 0.83 + 9.0); w3 = vnoise(wall ? vec2(p.x * 1.3 - seed * 20.0, 3.0) : z * 3.7 + 31.0); w4 = vnoise(wall ? vec2(p.x * 2.0, seed * 9.0) : grit ? z * 1.9 + 77.0 : paint ? z * vec2(2.6, 2.2) + 50.0 : z * 1.3 + 90.0); if (!wall || m == SIDING) w5 = vnoise(wall ? p * vec2(11.0, 29.0) + seed * 50.0 : grit ? z * 7.3 + 5.0 : vec2(q.y * 1.9, floor(q.x / 0.93) * 7.0 + seed * 50.0)); }
  if (cement) { bump = 0.12; float q = n1 * 0.55 + n2 * 0.45, k = w1; c *= 0.74 + 0.5 * q; c = mix(c, vec3(0.42, 0.42, 0.41), 0.3 * smoothstep(0.66, 0.9, k) * smoothstep(0.35, 0.7, q)); }
  if (m == WOOD || m == SIDING && kind > 3) { bool deck = m == WOOD; float e = deck ? 0.14 : 0.203, line = band(fract(p.x / e) * e, 0.0, deck ? 0.006 : 0.011, px.x), id = h1(floor(p.x / e) * 1.7 + seed * 20.0); c *= (1.0 - 0.55 * line) * (deck ? 0.8 + 0.4 * id : 0.965 + 0.07 * id); cav = 1.0 - (deck ? 0.0 : 0.3) * line; } // planks and upright boards
  if (m == SIDING && kind < 4 || m == SHINGLE && kind < 5 || m == ROOF_SHINGLE) { // rows that lap over each other: boards, shingles on a wall, shingles on a roof
    bool board = m == SIDING, wood = m == SHINGLE, drop = board && kind == 2; float e = board ? (kind < 2 ? 0.114 : drop ? (vS.z > 0.5 ? vS.z * 0.01 : 0.152) : 0.092) : wood ? 0.135 : 0.143, w = board ? 3.7 : wood ? 0.125 : 0.305, r = floor(p.y / e), f = p.y - r * e, a = wood ? 0.6 : 0.0;
    float x = p.x / w + h1(r + (board ? seed * 9.0 : seed * 7.0)) * 9.0, i = pieceOf(x, r, a), gap = band((x - start(i, r, a)) * w, 0.0, board ? 0.005 : wood ? 0.003 : 0.007, px.x), id = h1((board ? i * 1.3 : i * 5.3) + r * 11.0 + seed);
    if (board) { float age = h1(seed * 57.0 + 0.3); vec4 o = boards(f, e, drop, id, gap, sat(0.5 * h1(r * 3.7 + seed) + 0.7 * w2), px.y, vec3(dot(uSunDir, T), dot(uSunDir, B), dot(uSunDir, N))); c = mix(c * o.x, TIMBER * (0.7 + 0.6 * w5), bared(vec3(n2, w2, w5), f, id, abs(h.x) + abs(h.y) > 0.001 ? h.x : 9.0, age * age, pm)); cav = o.y; flag = ${FLAG.SHADED}.0; aux = o.z; tl.y += o.w; }
    else { vec4 k = wood ? vec4(0.86, 0.26, 0.60, 0.60 * fine) : vec4(0.80, 0.36, 0.45, 0.35 * fine); c *= (k.x + k.y * id) * (1.0 - k.z * band(f, e - 0.011, e, px.y)) * (1.0 - k.w * gap); tl.y += (wood ? 0.12 : 0.0) * sat(1.4 - px.y / e * 3.0); } }
  if (m == SHINGLE && kind > 4) { // fish scales, rows of rounded ends; the third and fourth byte: their width and the height of a row in centimetres
    float e = vS.z > 0.5 ? vS.z * 0.01 : 0.127, hr = vS.w > 0.5 ? vS.w * 0.01 : e, r = floor(p.y / hr), f = p.y - r * hr, x = p.x / e + 0.5 * mod(r, 2.0), i = floor(x), z = (x - i - 0.5) * e, R = e * (kind > 5 && mod(r, 2.0) > 0.5 ? 0.37 : 0.5), H = kind > 5 ? hr * 0.85 : R, o = f < H ? length(vec2(z, (f - H) * R / H)) - R : abs(z) - R, near = sat(1.7 - pm / e * 2.2); if (o > 0.0) { r -= 1.0; i = floor(p.x / e + 0.5 * mod(r, 2.0)); }
    vec3 two = kind < 6 ? vec3(1.0) : mod(r, 2.0) < 0.5 ? vec3(0.70, 0.60, 0.50) : vec3(1.55, 1.73, 1.88); // 6: every other row narrower and in a second paint, blue between slate
    c *= mix(vec3(0.86), two * (0.88 + 0.22 * h1(i * 5.3 + r * 11.0 + seed)) * (1.0 - 0.55 * (1.0 - smoothstep(0.001, 0.006 + px.x, abs(o)))) * (o > 0.0 ? 0.74 : 1.0), near); tl.y += 0.10 * near; }
  if (m == BRICK) { // laid by the rule that the walls near the lens follow too (walls/laid.js). 6: painted, bricks and joints in one colour whose mean is the paint. vS.z: the bond, and how alike the bricks are; vS.w: half of a joint in tenths of a millimetre
    int how = int(vS.z + 0.5); ivec2 id; vec3 at; float body = courses(p, how & 3, vS.w > 0.5 ? vS.w * 1e-4 : 0.005, px, id, at); vec3 a = rnd(id, int(vS.x + 0.5)), joint = kind > 5 ? c * 0.8 : lime(seed); if (kind > 5) { c *= 1.01 + 0.06 * a.x; L = ${SURF.PAINTED}; } else c = mix(c, fired(c, a, smoothstep(0.20, 0.42, lum(c)), float(how >> 2) / 63.0), sat(1.6 - pm * 14.0));
    pb = 0.006; pk = 0.55 * fine; cav = 0.7 + 0.3 * body; pq = at.xy; ph = vec2(at.z, 0.5 * BY) - 0.003; c = mix(joint, c, body); if (kind < 6) c = mix(c, SALT, 0.75 * BLOOM * salt(p, seed)); }
  if (m == TILE || m == STONE && wall) { // cells with joints: blocks of stone, glazed tiles on the base of a shop, slabs of marble, mosaic on the floor of a doorway
    bool tile = m == TILE; vec2 z = tile ? TILES[kind] : vec2(0.9, 0.42); float g = !tile ? 0.0075 : kind > 7 && kind != 10 ? 0.0012 : 0.0018, r = floor(p.y / z.y); vec2 q = vec2(p.x + (tile && kind != 1 ? 0.0 : 0.5 * z.x * mod(r, 2.0)), p.y), i = vec2(floor(q.x / z.x), r); float body = rowOf(q.x, z.x, g, z.x - g, px.x) * rowOf(q.y, z.y, g, z.y - g, px.y), id = h1(i.x * 7.7 + i.y * 13.1 + seed), near = sat(1.5 - pm / z.x * 2.0); vec3 joint = tile ? vec3(0.20, 0.19, 0.17) : vec3(0.36, 0.34, 0.30); pq = q - (i + 0.5) * z; ph = z * 0.5 - 0.003;
    if (!tile) { c *= 0.95 + 0.1 * id; joint = c * 0.5; }
#ifndef LITE
    if (tile && kind == 4) { vec3 was = c; vec2 r = q * 2.3 + i * 3.7 + seed * 50.0; float v = vnoise(r) + 0.5 * vnoise(r * 2.3) + 0.25 * n2; c *= 0.7 + 0.6 * n1; c = mix(was, mix(c, c * 2.2 + 0.10, 0.55 * (1.0 - smoothstep(0.0, 0.07, abs(v - 0.9)))), uFull); }
#endif
    if (tile && kind > 7) { c = kind == 8 ? mix(vec3(0.50, 0.49, 0.45), vec3(0.035), mix(0.14, step(0.86, id), near)) : kind == 9 ? mix(vec3(0.46, 0.45, 0.41), vec3(0.03), mix(0.5, mod(i.x + i.y, 2.0), near)) : kind == 10 ? vec3(0.27, 0.10, 0.055) * (0.8 + 0.4 * id) : mix(vec3(0.24, 0.27, 0.25), c, mix(0.5, id, near)); rough = 0.5; }
    if (tile && kind != 4 && kind < 8) { c *= mix(1.0, 0.82 + 0.34 * id, near); pk = 0.35 * fine; tl += (vec2(h1(id * 9.0), h1(id * 17.0)) - 0.5) * 0.025 * near; }
    c = mix(joint, c, body) * (tile && N.y > 0.5 ? 0.8 + 0.25 * n2 : 1.0); }
  if (m == CONCRETE) { vec2 P = vS.zw * 0.025; bool own = vS.w > 0.5; float y = own ? h.x : p.y + 0.4, H = own ? P.y : 2.72; c *= 1.0 - (own ? 0.42 : 0.30) * max(ln(mod(y + 0.1, H), 0.1, own ? 0.022 : 0.007, px.y) * step(0.05, own ? h.x : 1.0), own && vS.z > 0.5 ? ln(mod(p.x + 0.1, P.x), 0.1, 0.018, px.x) * step(0.05, p.x) : 0.0); } // joints of the formwork; vS.z, vS.w: their distances along the wall and above its foot in 1/40 m
  if (m == TRIM) c *= 1.0 - 0.16 * sat(N.y) * n2;
  if (m == SIGN) { c *= 1.0 - 0.10 * smoothstep(0.55, 0.9, n2); aux = vS.y / 255.0 * uNight * ${LAMP_SIGN}; c = mix(c, stained(c), sat(vS.y * 0.02) * uNight); if (vS.z > 0.5 && vS.z < 1.5) { L = ${SURF.STUCCO}; scl = 1.0; rough = 0.8; aux *= vAo * vAo; c *= mix(vec3(1.0), vec3(1.22, 0.76, 0.39), uNight * step(0.5, vS.y)); } // plaster under a warm lamp, dimmer where it sees less of it
#ifndef LITE
    if (vS.z > 1.5) { vec3 was = c; // a notice: a heading or a picture, then small print; the shop behind the glass (vS.w: its seed) shines through the paper
      aux = step(chance(vS.w / 255.0, 6), shopsLit()) * shopLamps() * 0.2; rough = 0.7; vec2 q = p + h; bool upper = q.y / (2.0 * h.y) > 0.52, pic = upper && vS.z > 2.5; float w = upper ? 0.044 : 0.0155, r = floor(q.y / w), nr = sat(1.6 - pm * 160.0), in_ = band(abs(p.x), -1.0, h.x - 0.014, px.x) * band(abs(p.y), -1.0, h.y - 0.014, px.y), x = floor(upper ? q.x / 0.01364 + seed * 18.0 : q.x * 210.0);
      vec3 ink = dot(c, vec3(0.3, 0.6, 0.1)) < 0.2 ? vec3(0.55, 0.42, 0.10) : h1(seed * 41.0) < 0.55 ? vec3(0.05) : h1(seed * 23.0) < 0.5 ? vec3(0.35, 0.04, 0.03) : vec3(0.04, 0.08, 0.25); float word = row2(q.y, w) * step(0.31, h1(x + r * 13.0)) * (upper ? 1.0 : step(q.x, 2.0 * h.x * (0.62 + 0.38 * h1(r + seed * 5.0)))); c = mix(c, pic ? ware(h1(seed * 77.0)) * (0.55 + 0.7 * n2) : ink, in_ * (pic ? 1.0 : (upper ? 1.0 : 0.85) * mix(upper ? 0.35 : 0.28, word, nr))); c = mix(was, c, uFull); }
#endif
  }
  if (m == CLOTH) { float w = vS.y * 0.1; if (vS.y > 0.5) c = mix(lin(unpack332(vS.z)) * (wash.z + wash.w * n1), c, rowOf(p.x, w * 2.0, 0.0, w, px.x)); c *= (1.0 - 0.18 * ln(mod(p.x, 1.05), 0.525, 0.012, px.x)) * (1.0 - 0.22 * smoothstep(0.55, 0.95, n2)); tl.x += (n2 - 0.5) * 0.30; }
  if (m == SILK) { float x = fract(p.x) - 0.5, near = sat(1.6 - px.x * 2.4), up = 1.0 - 0.45 * p.y * p.y; // lanterns: 0 silk over ribs of wire, lit from within after dark and never quite dark by day, 1 gilded caps and ropes, 2 the fringe
    if (kind == 0) { tl.x += x * 1.3 * near; c *= 1.0 - 0.30 * ln(0.5 - abs(x), 0.0, 0.10, px.x); aux = mix(0.40, up * ${LAMP_SILK}, uNight); c = mix(c, stained(c) + vec3(0.0, 0.010, 0.002) * up * up, uNight); }
    if (kind == 2) { c *= mix(0.85, 0.55 + 0.6 * step(0.4, fract(p.x * 2.5)), near); aux = uNight * 0.2 * ${LAMP_SILK}; } }
  if (m == GOODS) { // 1 fruit and vegetables, 2 flowers, 3 souvenirs, 4 cartons
    c = vec3(0.26, 0.21, 0.14);
#ifndef LITE
    vec3 was = c;
    vec2 z = kind == 4 ? vec2(0.41, 0.30) : kind == 3 ? vec2(0.17, 0.21) : kind == 2 ? vec2(0.26, 0.30) : vec2(0.38, 0.33), i = floor(p / z), f = abs(p - (i + 0.5) * z), r = z * 0.5 - f; float id = h1(i.x * 3.7 + i.y * 17.3 + vS.z * 0.37 + seed * 9.0), near = sat(1.6 - pm * 22.0);
    if (kind == 4) { c = (id < 0.55 ? vec3(0.34, 0.22, 0.12) : id < 0.8 ? vec3(0.55, 0.54, 0.50) : vec3(0.16, 0.25, 0.14)) * (1.0 - 0.6 * min(1.0, ln(r.x, 0.0, 0.02, px.x) + ln(r.y, 0.0, 0.02, px.y))) * (1.0 - 0.35 * band(f.x, 0.0, 0.09, px.x) * band(f.y, 0.0, 0.05, px.y)); rough = 0.9; }
    if (kind == 3) c = ware(id) * (f.x < z.x * 0.40 && f.y < z.y * 0.42 ? 1.0 : 0.15) * (0.8 + 0.4 * n1);
    if (kind < 3) { bool bloom = kind == 2; vec3 u = CROP[int(min(id, 0.99) * 10.0) + (bloom ? 10 : 0)];
      vec2 g = p / (bloom ? 0.064 : mix(0.044, 0.10, h1(id * 7.0))); g.x += 0.5 * mod(floor(g.y), 2.0); vec2 j = floor(g), e = fract(g) - 0.5; e += (vec2(h1(j.x + j.y * 7.0), h1(j.x * 3.0 + j.y)) - 0.5) * 0.25; float ball = sat(1.0 - dot(e, e) * 4.0); if (bloom && h1(j.x * 5.0 + j.y * 11.0 + id) < 0.35) u = vec3(0.06, 0.13, 0.04);
      c = u * mix(0.72, 0.30 + 0.75 * sqrt(ball), near) * (0.82 + 0.36 * h1(j.x * 1.7 + j.y * 5.3)); tl += e * 2.2 * near * sqrt(ball); cav = mix(0.8, 0.4 + 0.6 * ball, near); if (min(r.x, r.y) < 0.012) c = vec3(0.22, 0.17, 0.10); }
    c = mix(was, c, uFull); tl *= uFull;
#endif
  }
  if (m == DOOR || m == GARAGE) {
    bool leaf = m == DOOR, pane = false; float up = p.y + h.y;
    if (leaf) { bool a = p.y < -h.y * 0.35, b = p.y < h.y * 0.42; vec2 g = abs(p - vec2(0.0, h.y * 0.42)), e = abs(p - vec2(h.x * 0.45, h.y * 0.15)); pane = kind == 1 && g.x < h.x * 0.66 && g.y < h.y * 0.40 || kind == 2 && e.x < 0.07 && e.y < h.y * 0.62; pb = 0.02; pk = kind < 2 ? -0.5 : 0.0; // panels, half of glass, a slit, boards
      pq = kind == 0 ? vec2(abs(p.x) - h.x * 0.47, p.y + h.y * (a ? 0.64 : b ? -0.03 : -0.70)) : vec2(abs(p.x) - h.x * 0.37, p.y + h.y * 0.52); ph = kind == 0 ? vec2(h.x * 0.30, h.y * (a ? 0.22 : b ? 0.30 : 0.18)) : vec2(h.x * 0.24, h.y * 0.30); c *= (1.0 - (kind > 2 ? 0.35 : 0.0) * ln(mod(p.x + h.x, 0.105), 0.0, 0.006, px.x)) * (1.0 - 0.5 * ln(up, 0.01, 0.02, px.y)); }
    else { float sh = h.y * 0.5, y = up / sh, f = (fract(y) - 0.5) * sh, cw = 2.0 * h.x / max(2.0, floor(2.0 * h.x / 0.6)), xf = (fract((p.x + h.x) / cw) - 0.5) * cw, u = abs(mod(abs(p.x), h.x / 3.0) - h.x / 6.0), nr = sat(1.5 - px.y * 30.0), f5 = fract(up / 0.078) * 3.1416, step_ = kind == 2 ? 0.12 : 0.092; bool top = y > 3.0 && kind == 4;
      pane = top && abs(xf) < cw * 0.5 - 0.055 && abs(f) < sh * 0.5 - 0.10 || kind == 2 && u < h.x / 6.0 - 0.03 && abs(p.y - h.y * 0.70) < h.y * 0.19; pq = vec2(xf, f); ph = vec2(cw * 0.5 - 0.06, sh * 0.5 - 0.075); pb = 0.022; pk = kind == 0 || kind == 4 && !top ? 0.5 : 0.0;
      if (kind == 5) { c *= mix(0.9, 0.72 + 0.42 * sin(f5), nr); tl.y += cos(f5) * 0.55 * nr; } c *= 1.0 - (kind < 2 || kind == 4 ? 0.52 * ln(abs(f), sh * 0.5, 0.012, px.y) : kind == 2 && p.y > h.y * 0.45 || kind == 5 ? 0.0 : 0.42 * ln(mod(p.x + h.x, step_), 0.0, 0.0075, px.x)); if (kind == 2) c *= 1.0 - 0.6 * ln(p.x, 0.0, 0.014, px.x);
      c *= (1.0 - 0.10 * sat(1.0 - up / 0.5)) * (1.0 - 0.7 * ln(up, 0.012, 0.024, px.y)); }
    pk *= sat(1.5 - pm * 60.0); if (pane) { c = vec3(0.035, 0.038, 0.042); rough = 0.05; flag = ${FLAG.GLASS}.0; aux = 0.1; scl = 0.0; pk = 0.0; } }
  if (m == GRAVEL || m == MEMBRANE) { // flat roofs. vS.y: 1 rolled sheets with a mineral face, 2 painted white or grey, 0 gravel in tar. vS.z: a second tone, from bit 4 its share in 1/30, below that half stops lighter or darker, 8 for none
#ifndef LITE
    // Rain stands where the deck sags and leaves dark soft-edged pools with a rim of silt; tar and dirt gather in them.
    vec3 was = c; int rd = int(vS.z + 0.5); vec2 z = p + seed * vec2(61.0, 37.0), q = turn ? p : p.yx, qx = turn ? px : px.yx; const float W = 0.93; float i = floor(q.x / W);
    float pool = w1 * 0.62 + w2 * 0.28 + w3 * 0.10, old = fract(seed * 13.7), wet = smoothstep(0.54, 0.80, pool) * smoothstep(0.15, 0.6, old + 0.3 * w1), rim = smoothstep(0.592, 0.604, pool) * smoothstep(0.622, 0.606, pool) * smoothstep(0.3, 0.7, w3);
    // laid at another time or coated once more: the back half, a corner or a band of the roof, its edge as a roller leaves it. vUv.zw: place on the roof in hundredths
    float sh = float(rd >> 4) / 30.0, how = fract(seed * 7.7 + 0.13), e = (w2 - 0.5) * (vS.y > 1.5 ? 1.6 : 0.3) + (w3 - 0.5) * 0.5; vec2 o = (h + e * vec2(length(vec2(hx.x, hy.x)), length(vec2(hx.y, hy.y))) / max(px, vec2(1e-5))) / 100.0; if (fract(seed * 3.1) > 0.5) o.x = 1.0 - o.x; if (fract(seed * 11.9) > 0.5) o.y = 1.0 - o.y; float at = how < 0.40 ? o.y : how < 0.55 ? o.x : how < 0.85 ? max(o.x, o.y) / sqrt(max(sh, 1e-3)) * sh : abs(o.y - 0.35 - 0.3 * how) * 2.0; if (rd > 15 && at < sh) c *= exp2((float(rd & 15) - 8.0) * 0.5);
    if (grit) { c *= (0.86 + 0.26 * w2) * mix(1.0, 0.62 + 0.16 * w3, wet * (0.35 + 0.45 * old)); c = mix(c, vec3(0.052, 0.049, 0.045), 0.55 * smoothstep(0.76, 0.86, w4) * old); c *= mix(1.0, 0.72, smoothstep(0.80, 0.90, w5) * fine); }
    else { float len = 7.5 + 3.0 * h1(i * 1.7 + seed * 40.0), y = q.y + len * h1(i * 3.1 + seed * 90.0), k = floor(y / len), bleed = 0.007 + 0.020 * w5, seam = min(1.0, band(q.x - i * W, 0.0, bleed, qx.x) + band(y - k * len, 0.0, bleed * 1.3, qx.y)), sheet = h1(i * 5.3 + k * 11.7 + seed * 200.0), light = smoothstep(0.10, 0.35, lum(c)), grime = smoothstep(0.35, 0.80, w2 * 0.6 + w3 * 0.4) * (0.35 + 0.65 * old);
      vec2 n = floor(z / 3.1), a = z - (n + 0.5) * 3.1, s = vec2(0.22 + 0.45 * h1(n.x * 7.0 + n.y * 13.0), 0.18 + 0.35 * h1(n.x * 17.0 + n.y * 5.0)); a = abs(a + (vec2(h1(n.x * 3.0 + n.y * 29.0), h1(n.x * 31.0 + n.y * 3.0)) - 0.5) * 1.6); float has = step(h1(n.x * 11.0 + n.y * 19.0 + seed * 70.0), 0.10 + 0.16 * old), mend = has * band(a.x, 0.0, s.x, px.x) * band(a.y, 0.0, s.y, px.y), edge = has * (band(a.x, 0.0, s.x + 0.03, px.x) * band(a.y, 0.0, s.y + 0.03, px.y)) - mend;
      if (paint) { c *= (1.0 - 0.10 * seam) * mix(vec3(1.0), vec3(0.76, 0.745, 0.71), 0.45 * grime) * mix(vec3(1.0), vec3(0.76, 0.745, 0.71), (0.25 + 0.45 * old) * wet) * (1.0 - 0.09 * rim); c = mix(c, vec3(0.30, 0.29, 0.27), 0.5 * smoothstep(0.80, 0.88, w4) * old); c *= mix(vec3(1.0), vec3(0.66, 0.67, 0.69), 0.6 * mend) * (1.0 - 0.35 * edge); }
      else { c *= (0.91 + 0.18 * sheet) * (0.94 + 0.12 * w3); c = mix(c, vec3(0.030, 0.029, 0.028), seam * mix(0.45, 0.62, light)); c *= mix(1.0, 0.76, wet * (0.25 + 0.55 * old)) * (1.0 - 0.10 * rim); c = mix(mix(c, vec3(0.045, 0.043, 0.041), 0.75 * mend), vec3(0.03), 0.4 * edge); c = mix(c, c * 1.22 + 0.01, 0.4 * smoothstep(0.62, 0.95, w4) * (1.0 - light)); } }
    c = mix(was, c, uFull);
#endif
  }
  if (m == ROOF_TILE) { bool glaze = kind > 3; if (glaze) { rough = 0.30; L = ${SURF.PAINTED}; } float w = 0.235, e = 0.37, x = p.x / w, i = floor(x), f = fract(x) - 0.5, y = p.y / e, r = floor(y), near = sat(1.5 - px.x / w * 2.6); bool over = abs(f) < 0.31; float id = h1((i + (over ? 0.0 : 0.5)) * 5.1 + r * 7.3 + seed);
    if (kind == 2 || kind == 4) { tl.x += (over ? f / 0.31 * 0.95 : -(f - sign(f) * 0.5) / 0.19 * 0.7) * near; c = mix(c, vec3(lum(c)), glaze ? 0.0 : 0.30 * h1(i * 3.3 + r * 9.7 + seed)); c *= (0.72 + 0.44 * id) * (1.0 - 0.5 * band(fract(y) * e, e - 0.022, e, px.y)) * (over ? 1.0 : mix(0.86, 0.62, near)) * mix(1.0, glaze ? 0.88 : 0.74, smoothstep(0.55, 0.85, n1)); cav = over ? 1.0 : 0.75; } else c *= kind == 1 || glaze ? 0.9 + 0.2 * n2 : 0.45; } // 0 the dark bed below tiles that are really there, 1 a single tile, 2 rows of them; 5 and 4 the same with a glaze
  if (wall && abs(h.x) + abs(h.y) > 0.001) { // rain runs down from ledges, dirt splashes up from the ground
    float worn = h1(seed * 57.0 + 0.3); worn *= worn; /* years since the last coat of paint: few houses show them all. The runs down the wall are as often lighter as darker, so the far version keeps the same mean */ c *= 1.0 + 0.34 * worn * (w1 - 0.5);
    float run = w2 * w3; c *= mix(vec3(1.0), vec3(0.80, 0.78, 0.74), sat(run * 1.7 - 0.2) * exp(-max(h.y, 0.0) * 0.55) * (0.5 + 0.7 * worn)) * mix(vec3(1.0), vec3(0.74, 0.71, 0.66), sat(1.0 - h.x / (0.35 + 0.5 * w4)) * 0.55); }
  if (gone || dither < vHall * 1.01 - 1.015) discard; // above 1, vHall tells how much of a stand-in on a roof has gone
  vec2 bev; panel(pq, ph, pb, bev); tl += bev * pk;
  if (scl > 0.0) { Surf s = surf(L, p * scl, gx * scl, gy * scl); c = min(c * mix(vec3(1.0), clamp(s.col / (L == ${SURF.CONCRETE} ? vec3(0.393, 0.380, 0.346) : vec3(L == ${SURF.GRAVEL} ? 0.40 : L == ${SURF.CLAY} ? 0.44 : 0.485)), 0.35, 1.9), m == BRICK ? 0.45 : 1.0), vec3(0.86)); tl += s.n.xy * bump; cav *= s.cav; }
  if (vHall < 0.6 && flag > 1.5 && flag < 2.5) flag = aux = 0.0; rough = mix(rough, 1.0, sat(1.25 - 1.25 * vHall)); // the leaf in the hall is seen nearly edge on: neither its paint nor its pane may mirror a sky that does not shine in there
  writeG(min(c, vec3(plain ? 0.86 : 1.0)), normalize(N + T * tl.x + B * tl.y), rough, metal, flag, aux, (plain || m == GLASS || m == WINDOW || m == SHOP ? vAo : 1.0) * cav * min(vHall, 1.0)); // vHall: a door that stands open in the hall
}`;

const digits = () => drawing('digits', 640, 96, (x, w, h) => { x.fillStyle = '#000'; x.fillRect(0, 0, w, h); x.fillStyle = '#fff'; x.font = '600 92px Georgia, serif'; x.textAlign = 'center'; x.textBaseline = 'middle'; for (let i = 0; i < 10; i++) x.fillText(String(i), i * 64 + 32, 50); }, { generateMipmaps: true, minFilter: THREE.LinearMipmapLinearFilter, anisotropy: 8 });
let mat = null;
export const houseMaterial = engine => mat ??= gMaterial({ name: 'house', vert: VERT, frag: FRAG, uniforms: { ...surfaces(engine), tDigits: { value: digits() }, tType: { value: letters() }, tStood: stood, ...leaves, ...flashOf(engine) } });
