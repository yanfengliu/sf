import * as THREE from 'three';
import { gMaterial, FLAG } from '../../../engine/materials.js';
import { LUX } from '../../../engine/sky.js';
import { LIGHTS } from '../../buildings/lights.js';
import { styleTexture } from './styles.js';
import { TAGS } from './tags.js';

// Up to this many landmarks have a map of their own sunlight (sunmap.js); number 0 is nobody's.
export const MAPS = 256;
export const sunU = { tLm: { value: null }, tLmM: { value: null } };
// Sunlight reaching a point according to its landmark's own map. A row of tLmM: three times four numbers that turn a place into atlas coordinates and depth, then texel in metres, atlas texel, depth range, and how far the map has faded in.
export const LMSUN = /* glsl */`
uniform highp sampler2DShadow tLm; uniform highp sampler2D tLmM;
float lmSun(int t, vec3 wp, vec3 N, vec3 L) {
  vec4 P = texelFetch(tLmM, ivec2(3, t), 0), p = vec4(wp + N * P.x * (1.0 + 1.4 * (1.0 - sat(dot(N, L)))), 1.0); vec3 s = vec3(dot(texelFetch(tLmM, ivec2(0, t), 0), p), dot(texelFetch(tLmM, ivec2(1, t), 0), p), dot(texelFetch(tLmM, ivec2(2, t), 0), p)); float a = 6.2831853 * ign(gl_FragCoord.xy, uFrameNo), z = s.z + P.x * 0.6 / P.z, o = 0.0; vec2 c = vec2(cos(a), sin(a)) * P.y;
  o += texture(tLm, vec3(s.xy + c * 0.5, z)); o += texture(tLm, vec3(s.xy - c * 0.9, z)); c = vec2(-c.y, c.x); o += texture(tLm, vec3(s.xy + c * 1.3, z)); o += texture(tLm, vec3(s.xy - c * 1.6, z)); return mix(1.0, o * 0.25, P.w); }
`;
const VERT = /* glsl */`
in vec3 position; in vec4 normal; in vec2 uv; in vec4 aCol; in vec4 aTag;
#ifndef SHADOW
out vec4 vC; out vec2 vT; flat out vec4 vS; out float vA, vG;
#endif
void main() {
#ifndef SHADOW
  vC = aCol; vT = uv; vS = aTag; vA = normal.w; vG = aTag.w / 255.0;
#endif
  emit(position, position, normal.xyz); }`;
const FRAG = /* glsl */`
in vec4 vC; in vec2 vT; flat in vec4 vS; in float vA, vG; uniform sampler2D tSty; ${LMSUN} ${LIGHTS} ${TAGS}
// "Day for Night": lamps behind the crown of Salesforce Tower throw coarse, soft pictures of the city's day on its panels. u: 64 round the tower, v: 7 up the crown. Waves, clouds and people walking, a minute each.
vec3 crown(vec2 p, float t) {
  float u = p.x, w = vnoise(vec2(u * 0.55 + t * 0.35, p.y * 1.5 - t * 0.7 + 1.3 * sin(u * 0.4 + t * 0.2))), a = vnoise(vec2(u * 0.23 - t * 0.12, p.y * 0.5 + 3.0)) * 0.65 + vnoise(vec2(u * 0.6 - t * 0.2, p.y * 1.1)) * 0.35, q = u * 0.55 + t * 0.32, i = floor(q), h = 2.6 + 2.8 * hash12(vec2(i, 7.0)), f = abs(fract(q) - 0.5);
  vec3 sea = mix(vec3(0.02, 0.10, 0.30), vec3(0.50, 0.80, 1.0), w * w * w * 1.6), sky = mix(vec3(0.10, 0.26, 0.70), vec3(1.0, 0.72, 0.52), smoothstep(0.35, 0.75, a)), folk = mix(vec3(1.0, 0.56, 0.20), vec3(0.75, 0.40, 0.42), p.y / 7.0) * (1.0 - 0.85 * smoothstep(0.42, 0.22, f + 0.16 * smoothstep(h - 1.2, h, p.y)) * smoothstep(h + 0.4, h - 0.4, p.y) * step(0.35, hash12(vec2(i, 3.0))));
  float s = fract(t / 180.0) * 3.0; vec3 k = max(1.0 - abs(vec3(s) - vec3(0.5, 1.5, 2.5)), 0.0); k.x += max(s - 2.5, 0.0); k.z += max(0.5 - s, 0.0); k = smoothstep(0.35, 0.65, k); return (sea * k.x + sky * k.y + folk * k.z) / max(k.x + k.y + k.z, 0.01) * smoothstep(-0.2, 1.4, p.y);
}
vec3 lin(vec3 c) { return c * (c * (c * 0.305306011 + 0.682171111) + 0.012522878); }
// Share of a filter window w, centred on x, that falls inside the slot [a, b] of a pattern with period 1. Flattens to the mean before it can beat against the pixel grid.
float I(float x, float a, float b) { return floor(x) * (b - a) + clamp(fract(x), a, b) - a; }
float cov(float x, float w, float a, float b) { if (b <= a) return 0.0; return mix((I(x + 0.5 * w, a, b) - I(x - 0.5 * w, a, b)) / w, b - a, smoothstep(0.55, 1.25, w)); }
float bars(float x, float w, float t) { return cov(x + 0.5, w, 0.5 - 0.5 * t, 0.5 + 0.5 * t); }
// A lit room behind a window. at: metres from its lower corner in the wall, d: the ray into it (z = 1 inwards), size: width, height of the ceiling, depth, px: size of a pixel in metres. 1 = the mean of what one sees.
// A hall seen through its glass: dark and light parts, posts, rows of lamps under the ceiling. b: where the line of sight meets the depth of the hall, metres.
float hallLight(vec2 b, float seed) { float n = vnoise(b * vec2(0.13, 0.21) + seed), w = max(fwidth(b.x), fwidth(b.y)), k = 1.0 - smoothstep(0.1, 0.5, w), post = mix(1.0, step(0.07, abs(fract(b.x / 7.3) - 0.5)), k * 0.6), row = mix(0.12, smoothstep(0.36, 0.30, abs(fract(b.y / 4.1) - 0.5) * 4.1) * step(0.35, fract(b.x / 2.45)), k); return (0.25 + 1.5 * n * n) * post + 1.6 * row; }
float chamber(vec2 at, vec3 d, vec3 size, bool home, float k, float px) {
  vec3 t = vec3(d.x > 0.0 ? (size.x - at.x) / d.x : at.x / max(-d.x, 1e-4), d.y > 0.0 ? (size.y - at.y) / max(d.y, 1e-4) : at.y / max(-d.y, 1e-4), size.z); float e = max(min(t.x, min(t.y, t.z)), 0.0); vec2 p = at + d.xy * e; float dark = mix(1.15, 0.75, e / size.z);
  if (t.y <= t.x && t.y <= t.z) { if (d.y < 0.0) return 0.30 * dark; // floor and furniture
    vec2 w = vec2(px, px / max(abs(d.y), 0.05)); if (home) { vec2 l = (vec2(p.x, e) - vec2(size.x, size.z) * vec2(0.35 + 0.3 * k, 0.45)) / (0.22 + w); return dark * 1.1 + 16.0 * exp(-dot(l, l) * 1.5) * 0.05 / ((0.22 + w.x) * (0.22 + w.y)); }
    vec2 g = vec2(p.x / 2.4, e / 2.4 + 0.3); return dark * 0.9 + 15.0 * cov(g.x, max(w.x / 2.4, 1e-3), 0.38, 0.62) * cov(g.y, max(w.y / 2.4, 1e-3), 0.25, 0.75); } // rows of panels in the ceiling
  float shelf = step(p.y, 0.9 + 1.2 * step(0.55, hash12(floor(vec2(p.x + e, 3.0 * k) * 0.9)))) * step(t.z, t.x); return dark * mix(1.25, 0.55, shelf * sat(1.0 - px * 1.5)) * (0.75 + 0.35 * p.y / size.y); }
void main() {
  vec3 N = normalize(vN), V = normalize(uCam - vWorld), L = uSunDir; int id, tile; float seed; tags(vS, id, tile, seed); vec2 dx = dFdx(vT), dy = dFdy(vT), fw = max(sqrt(dx * dx + dy * dy), vec2(1e-5)); vec3 wdx = dFdx(vWorld), wdy = dFdy(vWorld); float px = sqrt(max(dot(wdx, wdx), dot(wdy, wdy)));
  vec4 t0 = texelFetch(tSty, ivec2(0, id), 0), W = texelFetch(tSty, ivec2(8, id), 0), J = texelFetch(tSty, ivec2(7, id), 0); int kind = int(t0.w + 0.5);
  vec3 base = lin(vC.rgb), q3 = vWorld + seed * 13.7; float rough = vC.a, metal = 0.0, ao = vA, side = sat(1.0 - abs(N.y) * 1.3);
  // Weather: broad tone changes, rain streaks down vertical faces, fine grain. Each fades out as it drops below a pixel.
  float n1 = vnoise3(q3 * 0.085), n2 = vnoise3(q3 * vec3(0.75, 0.035, 0.75)), f2 = sat(1.4 - px * 0.9), f3 = sat(1.3 - px * 3.0); base *= 1.0 + W.x * (n1 * 1.3 - 0.65 + (vnoise3(q3 * 0.31) - 0.5) * sat(1.5 - px * 0.3));
  base *= 1.0 - W.y * side * mix(0.4, smoothstep(0.35, 0.95, n2 * 0.75 + n1 * 0.35), f2); if (f3 > 0.0) base *= 1.0 + W.z * f3 * (vnoise3(q3 * 2.7) + vnoise3(q3 * 9.1) - 1.0);
  // Rough rock: broken faces, pits and grains down to a centimetre, rust and lichen. The relief comes from its height at four points round the pixel, no closer together than the pixel is wide.
  if (kind == 9 && px < 0.12) { vec3 q = vWorld + seed * 3.7; const vec2 k = vec2(1.0, -1.0); float e = max(0.006, px * 0.7), f = sat(1.4 - px * 12.0); vec3 g = vec3(0.0), turn = 0.16 * (vec3(vnoise3(q * 2.9), vnoise3(q * 2.9 + 11.0), vnoise3(q * 2.9 + 23.0)) - 0.5); /* bends the edges, so that no two are alike */ float h = 0.0; for (int i = 0; i < 4; i++) { vec3 c = i == 0 ? k.xyy : i == 1 ? k.yyx : i == 2 ? k.yxy : k.xxx, p = q + turn + c * e; float r = vnoise3(p * 4.3), s = vnoise3(p * 13.0 + 3.1), t = vnoise3(p * 47.0 + 7.7), v = 0.052 * (1.0 - abs(2.0 * r - 1.0)) + 0.019 * (1.0 - abs(2.0 * s - 1.0)) + 0.005 * t * sat(1.0 - px * 60.0); g += c * v; h += v * 0.25; }
    g /= 4.0 * e; g -= N * dot(g, N); N = normalize(N - g * f); float pit = smoothstep(0.036, 0.010, h); ao *= 1.0 - 0.30 * pit * f; base *= mix(1.0, (0.90 + 2.2 * h) * (0.84 + 0.32 * vnoise3(q * 29.0 + 5.0)), f); float moss = smoothstep(0.52, 0.72, vnoise3(q * 1.7 + 31.0) * 0.6 + vnoise3(q * 8.0) * 0.4) * sat(0.4 + N.y); base = mix(base, vec3(0.36, 0.35, 0.29), 0.45 * moss); }
  float sun = lmSun(tile, vWorld, N, L), lit = 1.0; vec3 alb = base, glow = vec3(0.0);
  if (t0.x <= 0.0) {
    if (J.z > 0.0 && kind != 8) { float j = 0.0; vec2 u = vT; if (kind == 5) u.x += 0.5 * J.x * mod(floor(u.y / J.y), 2.0) * step(fw.y / J.y, 0.4); if (J.x > 0.0) j = bars(u.x / J.x, fw.x / J.x, J.z / J.x); if (J.y > 0.0) j = 1.0 - (1.0 - j) * (1.0 - bars(u.y / J.y, fw.y / J.y, J.z / J.y));
      if (kind == 5) { float b = hash12(floor(u / J.xy) + seed), k = sat(1.0 - 2.2 * max(fw.x / J.x, fw.y / J.y)); alb *= 1.0 + (b - 0.5) * 0.5 * k; alb = mix(alb, vec3(0.42, 0.39, 0.34) * (0.6 + 0.4 * lum(base) / 0.12), j * J.w); } else alb *= 1.0 - J.w * j; }
    if (kind == 8) alb = mix(alb, vec3(0.5, 0.5, 0.48), 0.8 * bars(vT.y / J.y + W.w, fw.y / J.y, J.z / J.y) * cov(vT.x / J.x, fw.x / J.x, 0.0, J.w));
    if (kind == 6) { metal = 0.35; rough = 0.05; }
  } else {
    vec4 O = texelFetch(tSty, ivec2(1, id), 0), B = texelFetch(tSty, ivec2(2, id), 0), G = texelFetch(tSty, ivec2(3, id), 0), F = texelFetch(tSty, ivec2(4, id), 0), R = texelFetch(tSty, ivec2(5, id), 0), Q = texelFetch(tSty, ivec2(6, id), 0);
    vec3 T = normalize(vec3(N.z, 0.0, -N.x) + vec3(1e-6, 0.0, 0.0)), U = cross(N, T); vec3 v = vec3(dot(V, T), dot(V, U), max(dot(V, N), 0.06)), s = vec3(dot(L, T), dot(L, U), max(dot(L, N), 0.04)); vec2 c = t0.xy, vs = clamp(t0.z * v.xy / v.z / c, vec2(-1.0), vec2(1.0)), ss = clamp(-t0.z * s.xy / s.z / c, vec2(-1.0), vec2(1.0)); float yb = O.y, yt = O.w; /* a round head, or below zero a round opening */
    if (F.w != 0.0) { float hw = 0.5 * (O.z - O.x), xr = clamp((fract(vT.x) - 0.5 * (O.x + O.z)) / hw, -1.0, 1.0); float k = abs(F.w) * mix(1.0 - sqrt(1.0 - xr * xr), 0.2146, smoothstep(0.25, 0.8, fw.x)); yt -= k; if (F.w < 0.0) yb += k; }
    vec4 A = vec4(O.x, yb, O.z, yt), g = vec4(max(A.xy, A.xy + vs), min(A.zw, A.zw + vs)), l = vec4(max(g.xy, A.xy + vs + ss), min(g.zw, A.zw + vs + ss));
    float cO = cov(vT.x, fw.x, A.x, A.z) * cov(vT.y, fw.y, A.y, A.w), cG = cov(vT.x, fw.x, g.x, g.z) * cov(vT.y, fw.y, g.y, g.w), cL = cov(vT.x, fw.x, l.x, l.z) * cov(vT.y, fw.y, l.y, l.w); cG = min(cG, cO); cL = min(cL, cG); float rev = cO - cG;
    // Back plane: glass rows, mullions, spandrel.
    vec2 q = vT - vs, os = vec2(O.z - O.x, O.w - O.y), pn = B.xy / os, pq = (q - O.xy) * pn, pw = fw * pn, bt = B.zw / (c / pn); float m = 1.0 - (1.0 - bars(pq.x, pw.x, bt.x)) * (1.0 - bars(pq.y, pw.y, bt.y)), gr = R.x <= 0.0 && R.y >= 1.0 ? 1.0 : cov(q.y, fw.y, R.x, R.y), far = smoothstep(0.3, 0.9, max(fw.x, fw.y));
    vec2 wid = floor(q) + vec2(seed * 3.1, seed * 1.7), pid = wid * 7.0 + floor(vec2(fract(q.x), fract(q.y)) * pn); float h = hash12(wid), hp = hash12(pid + 3.7); float gv = 0.9 * (1.0 - G.w) * (1.0 - G.w); vec3 glass = G.rgb * mix(1.0 + gv * (hp - 0.5), 1.0, far), blind = vec3(0.36, 0.34, 0.30) * (0.35 + 0.65 * hash12(wid + 9.1)); float bl = mix(step(1.0 - Q.x, h) * step(fract(q.y), 2.0) * smoothstep(0.0, 0.02, fract(q.y) - O.y - os.y * hash12(wid + 4.4) * 0.8), Q.x * 0.5, far); glass = mix(glass, mix(blind, vec3(0.2), far), bl * (1.0 - 0.75 * G.w));
    vec3 back = mix(base * R.z, mix(glass, F.rgb, m), gr); float gl = cG * gr * (1.0 - m), wl = 1.0 - cO; vec3 cw = base * wl, cr = base * rev * 0.9, cb = back * cG; alb = cw + cr + cb;
    vec2 rs = sign(v.xy) * s.xy / s.z; float rl = clamp(max(rs.x, rs.y), 0.0, 2.2) * 0.65, wA = lum(cw), wB = lum(cr), wC = lum(cb); lit = (wA + wB * rl + wC * (cG > 1e-4 ? cL / cG : 0.0)) / max(wA + wB + wC, 1e-5);
    ao *= 1.0 - cO * 0.35 * sat(t0.z / (0.35 * min(os.x * c.x, os.y * c.y))); rough = mix(rough, mix(Q.w, 0.16, far * 0.7), gl); metal = G.w * gl + R.w * cG * (1.0 - gr);
    vec2 tl = (vec2(hp, hash12(pid + 8.3)) - 0.5) * Q.z * (1.0 - far) * gl; N = normalize(N + T * tl.x + U * tl.y);
    // After dark a window shows the room behind it: ceiling lamps from below, back wall and floor from above. Rooms are several windows wide and lit as a whole.
    if (uNight > 0.01 && Q.y > 2.5) glow = vec3(1.44, 0.92, 0.50) * cG * gr * (1.0 - m) * (Q.y - 3.0) * sat(homesLit() / 0.2) * hallLight(q.xy * c.xy - v.xy / max(v.z, 0.3) * 9.0, seed) * ${(30 * LUX).toFixed(5)}; // one hall behind the whole wall
    else if (uNight > 0.01 && Q.y > 1.5) glow = crown(vT, uTime) * cO * ${(70 * LUX).toFixed(5)};
    else if (uNight > 0.01 && Q.y != 0.0) { bool home = Q.y < 0.0; float pane = cG * gr * (1.0 - m), n = max(1.0, floor((home ? 3.4 : 6.5) / c.x + 0.5)), rx = floor(q.x / n), tall = max(1.0, floor(c.y / 5.6 + 0.5)); /* windows over several floors */ vec2 rid = vec2(rx, floor(q.y * tall)) + vec2(seed * 3.1, seed * 1.7); float r = hash12(rid + 33.0), k = hash12(rid + 40.0), p = abs(Q.y) * homesLit() / 0.36, fy = smoothstep(0.4, 1.1, fw.y), few = max(fy, smoothstep(0.4, 1.1, fw.x / n)); if (!home) p = min(p * mix(hash12(vec2(rid.y, seed + 5.0)) < 0.22 ? 2.2 : 0.45, 0.835, fy), 0.96); // offices: one floor in five is lit nearly throughout, on the others here and there a room
      float on = step(1.0 - p, hash12(rid + 21.0)), see = 1.0; if (on > 0.0 && far < 1.0) see = mix(mix(chamber(vec2((q.x - rx * n) * c.x, fract(q.y * tall) * c.y / tall), vec3(-v.xy / v.z, 1.0), vec3(n * c.x, max(O.w * c.y, c.y - 0.5) / tall, home ? 4.5 : 7.5), home, k, max(fw.x * c.x, fw.y * c.y)), 0.6, bl), 1.0, far);
      glow = mix(k < (home ? 0.25 : 0.65) ? vec3(1.36, 0.94, 0.56) : vec3(1.77, 0.845, 0.272), home ? vec3(1.67, 0.87, 0.34) : vec3(1.50, 0.91, 0.46), few) * pane * mix(on * (0.35 + 1.25 * r * r), p * 0.77, few) * see * (home ? ${(15 * LUX).toFixed(5)} : ${(30 * LUX).toFixed(5)}); }
  }
  { float g = max(glow.r, max(glow.g, glow.b)); if (g > 1e-6) { vec3 c = mix(alb, glow / g, g / (g + 2.0e-4)); writeG(c, N, rough, metal, 0.0, lum(glow) / max(lum(c), 0.01) * uNight, ao); return; } } // where a pixel holds wall and window, the light is right and the colour lies between the two
  float power = t0.x <= 0.0 && t0.z > 0.5 ? 1.0 : uNight;
  if (power > 0.01 && vG > 0.002) { vec3 lamp = mix(vec3(1.0, 0.78, 0.50), vec3(1.0, 0.50, 0.11), kind == 8 ? 0.0 : sat(W.w)); /* the fourth value of a plain style's weather: 0 warm white, 1 amber */ writeG(alb * mix(vec3(1.0), lamp, sat(2.2 - vG * 4.0)), N, rough, metal, 0.0, 0.35 * vG * vG * vG * power, ao); return; } // Geo.use(colour, { ex }): glows at night in its own colour, smoothly from corner to corner, by the third power: 35 is a floodlit wall (6 candela per square metre, warm as its lamps), 60 a clock face (27), 120 a lit sign (210), 255 neon (2,000)
  writeG(alb, N, rough, metal, ${FLAG.GLASS}.0, lit * sun, ao);
}`;
let mat = null;
export const structure = () => { const t = styleTexture(); if (!mat) mat = gMaterial({ name: 'landmark', vert: VERT, frag: FRAG, uniforms: { tSty: { value: t }, ...sunU }, shadowSide: THREE.DoubleSide }); else mat.main.uniforms.tSty.value = t; return mat; };
