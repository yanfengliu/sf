// What one sees behind a pane that is only painted on a wall: the room in the light of its window, and what hangs or stands before it. And how far curtains and blinds are drawn, for whoever builds the same window really (../interiors/fittings.js, cell.js): both ask the same chance numbers of the window's seed, so that nothing changes when a real room opens behind it.
// Cloth keeps its own brightness at every distance. Light goes through the glass twice before one sees it, and it hangs in the shade of the wall: THRU of what it would be on the front of the house. That makes a white net in the sun half as bright as the white wall beside it, as in the photographs (docs/work/buildings.md, "Panes").
// Seeds are bytes. chance(): lights.js, lot(): a second row of chance numbers that do not hang together with the first (all of chance() are one number moved by a constant).
import { chance } from './lights.js';
import { TUBES, ROOM } from './den.js';

export const lot = (seed, salt) => { const x = (seed + 1) * (2 * salt + 37); return (x * x + 71 * seed + 29 * salt) % 251 / 250; };
export const THRU = 0.72;
const DRAPE = [0.20, 0.50], ROLLER = [0.14, 0.72], TIED = 0.30, TIE = 0.38, HALF = 0.15, SKEW = [0.30, 0.05], POTS = 0.10; // shares of the opening: least and how much more at most; share of the drapes that are held by a band, how high it sits; share of the nets that cover only the lower half; share of blinds that hang askew, and how much at most (metres a metre); share of the windows with a plant on the sill
const row = (a, v) => a[0] + a[1] * v * v;
// How much of each half of the window a drape covers. tied: a band holds it back at TIE of the height, above it the two nearly meet
export const drapeOf = seed => ({ share: row(DRAPE, chance(seed, 1)), tied: lot(seed, 1) < TIED });
export const tiedAt = t => 0.17 + 0.75 * Math.pow(Math.max(0, (t - TIE) / (1 - TIE)), 1.6); // t: height from 0 to 1
export const netHalf = seed => lot(seed, 1) < HALF; // café curtain: only the lower half
export const skewOf = seed => lot(seed, 2) < SKEW[0] ? (lot(seed, 3) - 0.5) * 2 * SKEW[1] : 0; // blinds: how much they rise to the right, metres a metre
// A pot with a plant on the sill, seen from the street: x: where from the middle, to the right, in shares of what half the width leaves; r: half the size of the plant; pot: 0 clay, 1 white, 2 blue. h: half of the window, in metres; offices have none
export const potOf = (seed, room, h) => (lot(seed, 5) < POTS && room < 6 && h[1] < 1.16 && h[0] > 0.24 ? { x: (lot(seed, 6) - 0.5) * 1.5 * (h[0] - 0.16), r: 0.08 + 0.10 * lot(seed, 7), pot: lot(seed, 8) < 0.45 ? 0 : lot(seed, 8) < 0.8 ? 1 : 2 } : null);
export const rollerDown = seed => row(ROLLER, chance(seed, 1)); // share of the height
export const slatsOf = seed => ({ up: chance(seed, 2) < 0.35 ? 0.35 + 0.5 * chance(seed, 1) : 0.02, tilt: 0.25 + 0.9 * chance(seed, 1) }); // share of the height left free below, how far the slats are turned
// Colours, linear. Rollers: white, cream, ecru, tan, grey, and a dark one; blinds of slats: white, now and then wood or grey
export const ROLLERS = [[0.72, 0.715, 0.70], [0.70, 0.665, 0.575], [0.73, 0.725, 0.715], [0.61, 0.55, 0.43], [0.70, 0.68, 0.62], [0.43, 0.345, 0.235], [0.41, 0.425, 0.43], [0.115, 0.09, 0.07]], SLATS = [[0.72, 0.70, 0.64], [0.26, 0.155, 0.08], [0.40, 0.40, 0.39]];
export const rollerTone = seed => ROLLERS[Math.floor(chance(seed, 4) * 7.99)], slatTone = seed => SLATS[lot(seed, 4) < 0.15 ? 1 : lot(seed, 4) > 0.92 ? 2 : 0];
const v3 = a => `vec3(${a.map(v => v.toFixed(3)).join(', ')})`, f = v => v.toFixed(3);

// For any shader with COMMON, LIGHTS, h1() and ln(). uFull: see ../../engine/drafts.js
export const WITHIN = /* glsl */`
${TUBES}
#ifndef LITE
${ROOM}
#endif
vec4 h4(vec4 n) { return fract(sin(n * 91.3458) * 47453.5453); }
float chance(float seed, int salt) { return float((((int(seed * 255.0 + 0.5) * 167 + salt * 59 + 13) & 255) * 181 + 77) & 255) / 255.0; }
vec4 chances(float seed, ivec4 salt) { return vec4((((int(seed * 255.0 + 0.5) * 167 + salt * 59 + 13) & 255) * 181 + 77) & 255) / 255.0; }
vec4 lots(float seed, uvec4 salt) { uint s = uint(seed * 255.0 + 0.5); uvec4 x = (s + 1u) * (2u * salt + 37u); return vec4((x * x + 71u * s + 29u * salt) % 251u) / 250.0; }
const vec3 ROOMS[8] = vec3[8](vec3(0.62, 0.57, 0.48), vec3(0.66, 0.64, 0.60), vec3(0.42, 0.47, 0.44), vec3(0.60, 0.50, 0.38), vec3(0.50, 0.52, 0.55), vec3(0.68, 0.66, 0.62), vec3(0.60, 0.61, 0.60), vec3(0.60, 0.61, 0.60));
const vec3 DRAPES[8] = vec3[8](vec3(0.322, 0.272, 0.204), vec3(0.535, 0.442, 0.314), vec3(0.217, 0.265, 0.227), vec3(0.314, 0.127, 0.101), vec3(0.628, 0.558, 0.428), vec3(0.142, 0.189, 0.254), vec3(0.433, 0.314, 0.156), vec3(0.708, 0.652, 0.535));
const vec3 ROLLERS[8] = vec3[8](${ROLLERS.map(v3).join(', ')});
// The room behind a pane: a box lit from its window, a picture and a door at the back, something dark that stands in it. p on the pane, d looking in (z negative), h half the window. r: its sort, 6 and 7 are offices, on a dark floor and on a lit one.
// s: the way to the sun, free: what is left open between the curtains, to the sides and up: where the sun comes through there it draws a bright patch on the floor, a wall or the back, with the shadow of the rail in it. w of what comes back: how much the sun does there, in shares of the light of the day.
vec4 roomAt(vec2 p, vec3 d, vec2 h, int r, float seed, vec3 s, vec2 free) {
#ifdef LITE
  return vec4(ROOMS[r & 7] * 0.07, 0.8);
#else
  vec4 a = h4(seed + vec4(0.0, 1.0, 2.0, 3.0)), b = h4(seed + vec4(4.0, 5.0, 6.0, 7.0)), e = h4(seed + vec4(8.0, 9.0, 10.0, 11.0)); bool office = r > 5; float W = max(office ? 2.6 : 1.7, h.x + 1.1), fl = -h.y - (h.y > 1.15 ? 0.12 : 0.78), D = (office ? 5.0 : 3.2) + 1.6 * a.x;
  vec3 lo = vec3(-W, fl, -D), hi = vec3(W, max(fl + 2.7, h.y + 0.12), 1.0), g = (mix(lo, hi, step(0.0, d)) - vec3(p, 0.0)) / (d + 1e-5); float t = min(g.x, min(g.y, g.z)), sz = max(s.z, 0.05); vec3 q = vec3(p, 0.0) + d * t, c = ROOMS[r & 7]; float face = abs(s.x);
  if (t == g.y) { float tube = office && abs(fract(q.x / 1.8 + e.w) - 0.5) < 0.17 && abs(fract(q.z / 1.5) - 0.5) < 0.40 ? 4.5 : 1.0; c = d.y > 0.0 ? vec3(0.70) * tube : office ? vec3(0.17, 0.18, 0.19) : mix(vec3(0.20, 0.13, 0.08), vec3(0.34, 0.30, 0.25), step(0.6, e.y)); face = d.y > 0.0 ? 0.0 : max(s.y, 0.0); }
  if (t == g.z) { vec2 z = abs(q.xy - vec2((a.y - 0.5) * W, fl + 1.5)) - vec2(0.35 + 0.3 * a.z, 0.28 + 0.14 * a.w); c *= (max(z.x, z.y) < 0.0 ? 0.35 + 0.8 * b.x : 1.0) * (abs(q.x - (b.y - 0.5) * 1.6 * W) < 0.42 && q.y < fl + 2.05 ? 0.30 : 1.0); face = s.z; }
  float deep = D * (0.35 + 0.3 * b.z), tf = deep / max(-d.z, 1e-3), x = p.x + d.x * tf - (b.w - 0.5) * W * 1.4, top = fl + 0.72 + 0.5 * e.y - 0.12 * step(0.55, e.z) * cos(x * 6.0); if (tf < t && abs(x) < 0.4 + 0.7 * e.x && p.y + d.y * tf < top) { c = mix(vec3(0.10, 0.07, 0.05), vec3(0.24, 0.22, 0.20), e.w); q = vec3(p + d.xy * tf, -deep); face = s.z; }
  vec2 o = q.xy - s.xy * (q.z / sz), i = sat((free - vec2(abs(o.x), o.y)) * 12.0); float day = (0.030 + 0.150 / (1.0 + q.z * q.z * 0.30)) * (0.45 + 0.55 * free.x * (free.y + h.y) / (2.0 * h.x * h.y)), sun = i.x * i.y * sat((o.y + h.y - 0.06) * 12.0) * sat((abs(o.y) - 0.022) * 40.0) * step(0.02, s.z) * face / sz;
  return vec4(c * day, 0.7 + sun * 0.75 / day);
#endif
}
// c: colour, as the light of the sky shows it, sun: how much the sun adds, in shares of that. on: how strongly the lamps of the room show, 0 if they are off.
struct Pane { vec3 c; float sun; float on; };
// Glass with whatever hangs behind it. cover: 0 bare, 1 net, 2 drapes, 3 roller blind, 4 slats
// at: where along the front this place lies and how high, for the floors behind tinted glass: they are open from end to end, so the rows of their lamps run on from window to window
Pane paneAt(vec2 p, vec3 d, vec2 h, int cover, int room, float seed, vec2 px, vec3 s, vec2 at) {
  bool whole = cover > 4; if (whole) cover = cover == 5 ? 0 : cover - 3; // coated glass, see pane() in parts.js
  vec4 a = chances(seed, ivec4(1, 2, 3, 4)), b = chances(seed, ivec4(7, 9, 7, 9)), l = lots(seed, uvec4(1u, 2u, 3u, 4u)); float id = seed * 17.0 + float(room), slope = 1.0 / max(0.12, -d.z), k = 0.0, sh = 1.0, by = 0.10, much = a.x * a.x, T = ${f(THRU)} * (1.0 - 0.45 * exp(-13.0 * (h.y - p.y)) - 0.25 * exp(-13.0 * (h.x - abs(p.x)))); vec2 q = p + d.xy * slope * 0.075, free = h; /* T: what the glass and the shade of the opening leave of the light on cloth */
  if (cover > 2) q.y -= l.y < ${f(SKEW[0])} ? (l.z - 0.5) * ${f(2 * SKEW[1])} * q.x : 0.0; if (cover == 2) { float t = sat((q.y / h.y * 0.5 + 0.5 - ${f(TIE)}) / ${f(1 - TIE)}); free.x = h.x * (1.0 - (l.x < ${f(TIED)} ? 0.17 + 0.75 * pow(t, 1.6) : ${f(DRAPE[0])} + ${f(DRAPE[1])} * much)); } float up = a.y < 0.35 ? 0.35 + 0.5 * a.x : 0.02; if (cover == 3) free.y = h.y * (1.0 - 2.0 * (${f(ROLLER[0])} + ${f(ROLLER[1])} * much)); if (cover == 4) free.y = h.y * (2.0 * up - 1.0);
  float wide = vnoise(vec2(q.x * 2.6 + seed * 71.0 + 0.3 * q.y, q.y * 0.5 + seed * 9.0)), w = q.x * (52.0 + 30.0 * h1(seed)) + 3.4 * sin(q.x * 6.3 + seed * 40.0) + 3.0 * wide, deep = (0.26 + 0.34 * wide) * sat(1.0 - px.x * 40.0), fold = 0.5 + deep * sin(w), turn = 0.95 + deep * cos(w) * clamp(s.x / max(s.z, 0.2), -1.2, 1.2); // folds, some wide and some narrow; the sun shows their one side more than the other
  vec4 r = roomAt(p, d, h, room, id, s, free); vec3 cloth = DRAPES[int(a.z * 7.99)];
#ifndef LITE
  bool lit = uNight > 0.0 && b.x <= (room > 5 ? officeLit(room > 6) : homesLit()); if (lit || whole) { // after dark the room is lit by its own lamps, ./den.js; an open floor behind tinted glass has them on by day as well
    vec4 c = h4((whole ? floor(at.y / 2.1 + 0.5) * 0.37 : id) + vec4(0.0, 0.31, 0.57, 0.73)); float sill = h.y > 1.15 ? 0.12 : 0.80, W = max(room > 5 ? 2.6 : 1.9, h.x + 1.0), H = max(2.55, 2.0 * h.y + sill + (whole ? -0.25 : 0.2)), D = whole ? 11.0 + 4.0 * c.x : room > 5 ? 5.0 + 4.0 * c.x : 3.6 + 1.4 * c.x; vec2 go = d.xy / max(-d.z, 0.05); float up = p.y + h.y + sill;
    vec3 e = den(vec2(whole ? at.x + 5000.0 : p.x + W, up), go, vec3(whole ? 1e4 : 2.0 * W, H, D), room < 6, whole ? vec4(0.3 + 0.4 * c.y, c.z * 0.13, 0.5, 0.5) : vec4(c.yzw, h1(id + 0.91)), max(px.x, px.y)); float z = min(D, (go.y > 0.0 ? H - up : up) / max(abs(go.y), 1e-3)); /* how deep the line of sight ends */
    r.rgb = mix(whole ? min(e, vec3(1.2)) * (0.014 + 0.17 / (1.0 + z * z * 0.20)) + e * 0.034 : r.rgb, 0.165 * e, (lit ? uNight : 0.0) * uFull); r.w = whole ? 0.5 : r.w;
    if (whole) { vec4 m = lots(seed, uvec4(9u, 10u, 11u, 12u)); float deep = 0.9 + 1.5 * m.y, tall = 1.60 + 0.24 * m.z; vec2 q = vec2(p.x, up) + go * deep - vec2((m.w - 0.5) * 1.5 * h.x, 0.0); vec3 cloth = m.y < 0.5 ? vec3(0.52, 0.54, 0.58) : mix(vec3(0.05, 0.06, 0.09), vec3(0.30, 0.20, 0.16), m.z); // somebody who stands at the window of such a floor
      r.rgb = mix(r.rgb, (q.y > 0.865 * tall ? vec3(0.19, 0.12, 0.08) : q.y > 0.47 * tall ? cloth : vec3(0.05, 0.055, 0.07)) * (0.03 + 0.17 / (1.0 + deep * deep * 0.2)), m.x < 0.14 && deep < z ? denMan(q / tall, max(px.x, px.y) / tall) * sat(1.5 - 25.0 * px.x) : 0.0); } }
#endif
  bool net = cover == 1 || cover == 2 && b.y < 0.55; /* thin white cloth, alone or behind the drapes; some hang only before the lower half */ if (net) { float n = cover == 1 && l.x < ${f(HALF)} ? sat((0.02 - q.y) / px.y + 0.5) : 1.0; r.rgb = mix(r.rgb, vec3(0.64, 0.628, 0.596) * (0.50 + 0.22 * fold + 0.72 * wide) * T, n * (0.78 + 0.14 * fold)); r.w = mix(r.w, turn, n); by = 0.06; }
  if (cover == 2) { k = sat((abs(q.x) - free.x) / px.x + 0.5); sh = 0.42 + 0.50 * fold + 0.50 * wide; by = 0.036; }
  if (cover == 3) { k = sat((q.y - free.y) / px.y + 0.5); cloth = ROLLERS[int(a.w * 7.99)]; by = 0.073; sh = 0.94 + 0.12 * wide - 0.35 * ln(q.y, free.y + 0.015, 0.03, px.y); turn = 0.95; }
  if (cover == 4) { float t = 0.25 + 0.9 * a.x, z = fract(q.y / 0.05) * 0.05, cov = min(0.05, 0.048 * abs(sin(t) + d.y * slope * cos(t))), near = sat(1.5 - px.y * 30.0); k = mix(cov / 0.05, band(z, 0.0, cov, px.y), near) * sat((q.y - free.y) / px.y + 0.5); cloth = l.w < 0.15 ? ${v3(SLATS[1])} : l.w > 0.92 ? ${v3(SLATS[2])} : ${v3(SLATS[0])}; sh = 0.8 + 0.35 * mix(0.5, z / 0.05, near); by = 0.072; turn = 0.95; }
  Pane o; o.c = mix(r.rgb, cloth * sh * T, k); o.sun = mix(r.w, turn, k); o.on = step(b.x, room > 5 ? officeLit(room > 6) : homesLit()) * mix(net ? 0.06 : 0.75, by, k);
#ifndef LITE
  vec4 m = lots(seed, uvec4(5u, 6u, 7u, 8u)); if (m.x < ${f(POTS)} && room < 6 && h.y < 1.16 && h.x > 0.24) { // a pot with a plant on the sill
    vec2 z = p - vec2((m.y - 0.5) * 1.5 * (h.x - 0.16), 0.055 - h.y); vec2 y = z - vec2(0.0, 0.105); float a = atan(y.x, y.y + 0.03), n = vnoise(vec2(a * 5.5 + seed * 90.0, 3.0 + seed * 31.0)), R = (0.14 + 0.20 * m.z) * (0.42 + 0.80 * n) * (1.0 - 0.22 * abs(a)), pot = sat((0.046 + 0.18 * z.y - abs(z.x)) / px.x + 0.5) * sat((0.115 - z.y) / px.y + 0.5), leaf = sat((R - length(y * vec2(0.85, 1.0))) / px.x + 0.5), c = max(pot, leaf) * uFull; /* leaves that stand out of the pot to all sides */
    o.c = mix(o.c, mix(m.w < 0.45 ? vec3(0.33, 0.14, 0.075) : m.w < 0.8 ? vec3(0.58, 0.57, 0.54) : vec3(0.13, 0.19, 0.26), vec3(0.050, 0.088, 0.036) * (0.45 + 1.3 * n), leaf) * 0.8, c); o.sun = mix(o.sun, 0.9, c); o.on *= 1.0 - 0.8 * c; }
#endif
  return o;
}
`;
