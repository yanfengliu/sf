import * as THREE from 'three';
import { gMaterial, FLAG } from '../../../engine/materials.js';
import { LUX } from '../../../engine/sky.js';
import { LIGHTS } from '../../buildings/lights.js';
import { DEN } from '../../buildings/den.js';
import { PASSAGE, styleTexture } from './styles.js';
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
${DEN}
// A hall seen through its glass: dark and light parts, posts, rows of lamps under the ceiling. b: where the line of sight meets the depth of the hall, metres.
float hallLight(vec2 b, float seed) { float n = vnoise(b * vec2(0.13, 0.21) + seed), w = max(fwidth(b.x), fwidth(b.y)), k = 1.0 - smoothstep(0.1, 0.5, w), post = mix(1.0, step(0.07, abs(fract(b.x / 7.3) - 0.5)), k * 0.6), row = mix(0.12, smoothstep(0.36, 0.30, abs(fract(b.y / 4.1) - 0.5) * 4.1) * step(0.35, fract(b.x / 2.45)), k); return (0.25 + 1.5 * n * n) * post + 1.6 * row; }
// Concrete as it came out of its forms (styles of the kind cast; numbers and their meaning in coit/look.js). p: metres along the wall and height above the sea. A: height of a pour, height of one of the joints between two, width of the boards (below 0 they lie), depth of their marks. B: length of a sheet, how much the tones differ, grain of the coat, width of a flute. e: the smallest size that counts.
// Gives the relief in metres and a tone, 1 the mean. All of it has its place on the wall, so that far and near carry the same marks.
vec2 castAt(vec2 p, vec4 A, vec4 B, float ties, float e, float s) {
  float y = p.y + 0.007 * (vnoise(vec2(p.x * 1.3, s)) + vnoise(vec2(p.x * 5.7, s + 9.0)) - 1.0), q = (y - A.y) / A.x, l = floor(q), d = (q - l) * A.x, u = A.x - d, m = B.x > 0.0 ? floor(p.x / B.x) : 0.0, h = 0.0, t = 1.0 + B.y * (1.1 * hash12(vec2(l, s + 3.0)) + 0.9 * hash12(vec2(l * 3.0 + m, s + 5.0)) - 1.0);
  h += 0.0030 * (vnoise(p * vec2(1.7, 1.3) + s) + 0.4 * vnoise(p * vec2(5.3, 4.1) - s)); // forms bulge between their posts
  if (A.z != 0.0) { float b = abs(A.z), see = sat(1.5 - 1.6 * e / b), near = sat(1.6 - e * 260.0); vec2 a = A.z > 0.0 ? p : vec2(d, p.x); float k = a.x / b, i = floor(k), f = k - i, r = hash12(vec2(i + 31.0 * l, s + m)), o = hash12(vec2(i - 17.0 * l, s + 41.0)), seam = min(f, 1.0 - f) * b; if (A.z < 0.0) { float g = a.y / 3.7 + r; seam = min(seam, abs(g - floor(g + 0.5)) * 3.7); r = fract(r + 0.37 * floor(g + 0.5)); }
    h += A.w * see * ((r - 0.5) * 1.7 + (o - 0.5) * (f - 0.5) * 2.2) + A.w * see * 1.3 * o * smoothstep(max(0.005, e), 0.0, seam); /* each a little farther out and askew, a fin where two did not quite meet */ t += B.y * see * (r - 0.5) * 0.9; t -= 0.16 * see * min(1.0, 0.004 / e) * smoothstep(max(0.004, e), 0.0, seam) * (0.3 + r);
    if (near > 0.0) { vec2 g = vec2(a.x * 62.0 + 7.0 * r + 1.5 * vnoise(vec2(a.y * 1.1, i)), a.y * 2.3 + 19.0 * r); float w = vnoise(g) + 0.6 * vnoise(g * vec2(2.9, 2.1)) - 0.8; h += 0.00042 * near * w; t += 0.05 * near * w; } } // the wood itself
  if (B.x > 0.0) { float g = p.x / B.x, x = abs(g - floor(g + 0.5)) * B.x; t -= 0.11 * min(1.0, 0.005 / e) * smoothstep(max(0.005, e), 0.0, x); }
  float line = smoothstep(max(0.006, e), 0.0, min(d, u)) * min(1.0, 0.007 / e), many = vnoise(vec2(p.x * 1.4, l * 5.0 + s)), lip = smoothstep(0.045, 0.0, u) * (0.4 + 1.2 * many); h += 0.0024 * lip - 0.004 * line; t += 0.05 * lip - 0.24 * line * (1.35 - many); // where one day's pour met the next: a lip below, a groove, paler where lime came out
  if (ties > 0.0 && e < 0.03) { float x = p.x / 0.81 + 0.5 * mod(l, 2.0), v = min(abs(d - 0.24 * A.x), abs(d - 0.76 * A.x)), c = length(vec2((fract(x) - 0.5) * 0.81, v)), k = smoothstep(0.019 + e, 0.015, c) * ties * sat(2.0 - e * 60.0), r = hash12(vec2(floor(x) + 13.0 * l, s + step(0.5, d / A.x))); h -= 0.0012 * k; t += k * (r - 0.62) * 0.4; }
  float grain = B.z * sat(1.5 - e * 210.0); if (grain > 0.0) { float w = vnoise(p * 150.0) - 0.5 + 0.38 * (vnoise(p * 430.0) - 0.5), o = smoothstep(0.80, 0.93, vnoise(p * 58.0 + 3.0)); h += grain * (0.00085 * w - 0.0022 * o); t += grain * (0.16 * w - 0.30 * o); } // the coat of white cement thrown over it all: grains of two and of six millimetres, pits
  return vec2(h, t); }
// What rain leaves below a ledge: dirt that runs down in tongues, long where much water comes over the edge. u: metres along, d: metres below the ledge, r: how far the longest reaches. 0 to 1.
float castRuns(float u, float d, float r, float e, float s) { if (d <= 0.0 || d >= r) return 0.0; float x = d / r, v = u + 0.03 * vnoise(vec2(d * 1.7, s)), n = 0.46 * vnoise(vec2(v * 1.35, s)) + 0.30 * mix(0.5, vnoise(vec2(v * 5.9, s + 7.0 + d * 0.12)), sat(1.7 - e * 7.0)) + 0.24 * mix(0.5, vnoise(vec2(v * 21.0, s + 13.0 + d * 0.3)), sat(1.6 - e * 24.0)); return smoothstep(0.34 + 0.52 * x, 0.62 + 0.46 * x, n) * (1.0 - x * x) * (0.35 + 0.65 * smoothstep(0.30, 0.68, vnoise(vec2(u * 0.37, s + 21.0)))); }
// A passage behind glass, 4.4 m deep, its wall painted all over in the earthen colours of the thirties: fields and hills, people at work side by side, a dark dado below. The polished tiles of the floor mirror it. p: metres along the wall and above the floor, w: width of a pixel. 1 = a white wall right below a lamp.
vec3 fresco(vec2 p, float s, float w) { float y = p.y - 0.78, soft = sat(1.6 - 3.5 * w), i = floor(p.x / 0.66), h = hash12(vec2(i, s)), k = fract(h * 7.9), x = (fract(p.x / 0.66) - 0.36 - 0.28 * h) * 0.66, tall = 1.50 + 0.32 * fract(h * 9.1), u = y / tall; vec3 c = mix(mix(vec3(0.44, 0.33, 0.18), vec3(0.24, 0.27, 0.19), smoothstep(0.35, 0.65, vnoise(vec2(p.x * 1.3, p.y * 3.1) + s))), vec3(0.40, 0.42, 0.40), step(1.15 + 0.7 * vnoise(vec2(p.x * 0.6, s)), y)) * (0.86 + 0.28 * vnoise(p * vec2(3.7, 5.3)));
  float wide = u > 0.865 ? 0.085 * sqrt(max(0.0, 1.0 - pow((u - 0.932) / 0.068, 2.0))) : u > 0.80 ? mix(0.19, 0.05, (u - 0.80) / 0.065) : u > 0.46 ? mix(0.13, 0.19, (u - 0.46) / 0.34) : 0.13; vec3 cloth = k < 0.26 ? vec3(0.17, 0.21, 0.29) : k < 0.50 ? vec3(0.40, 0.37, 0.31) : k < 0.70 ? vec3(0.31, 0.15, 0.10) : k < 0.86 ? vec3(0.12, 0.12, 0.13) : vec3(0.44, 0.34, 0.18);
  c = mix(c, u > 0.865 ? vec3(0.42, 0.27, 0.18) : u > 0.46 ? cloth : cloth.zxy * 0.6 + 0.03, soft * step(0.16, fract(h * 31.0)) * step(0.0, u) * step(u, 1.0) * sat((wide - abs(x)) / max(w, 0.015) + 0.5)); c = mix(c, vec3(0.17, 0.10, 0.07), step(y, 0.0)); return c * (0.45 + 0.9 * exp(-6.0 * pow(fract(p.x / 2.7) - 0.5, 2.0))); }
vec3 passage(vec2 at, vec2 d, float high, float s, float w) { float up = d.y > 0.0 ? (high - at.y) / max(d.y, 1e-3) : at.y / max(-d.y, 1e-3), e = min(4.4, up); vec2 p = at + d * e; if (up > 4.4) return s < 0.0 ? mix(vec3(0.55, 0.47, 0.37), vec3(0.21, 0.13, 0.08), step(p.y, 1.1)) * (0.45 + 0.9 * exp(-6.0 * pow(fract(p.x / 2.7) - 0.5, 2.0))) : fresco(p, s, w); if (d.y > 0.0) return vec3(0.75) * (0.5 + 5.0 * step(abs(fract(p.x / 2.7) - 0.5), 0.17) * step(abs(e - 1.6), 0.16));
  float v = w * min(20.0, 1.0 / max(-d.y, 0.05)); vec2 t = vec2(p.x / 0.236, e / 0.158); vec3 c = vec3(0.42, 0.19, 0.13) * mix(1.0, 0.72 + 0.56 * hash12(floor(t) + s), sat(1.6 - 9.0 * v)) * (0.35 + 0.8 * exp(-0.55 * e)); return c * 0.75 + 0.30 * fresco(vec2(p.x + d.x * (4.4 - e), -d.y * (4.4 - e)), s, w + 0.06); }
/*FINE TOOLS*/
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
  // Concrete cast in forms: relief and tone of its marks (castAt), the coat thrown over it, and what the weather did
  if (kind == 10) { vec4 A = texelFetch(tSty, ivec2(1, id), 0), B = texelFetch(tSty, ivec2(2, id), 0), C = texelFetch(tSty, ivec2(3, id), 0), D = texelFetch(tSty, ivec2(4, id), 0), E = texelFetch(tSty, ivec2(5, id), 0), F = texelFetch(tSty, ivec2(6, id), 0); float s = seed * 0.71, e = max(0.0012, px * 0.75), wall = smoothstep(0.35, 0.75, side), u = vT.x, y = vWorld.y; vec3 T = normalize(vec3(N.z, 0.0, -N.x) + vec3(1e-6, 0.0, 0.0));
    // on what lies flat only the coat is left, in the axes of the city
    vec2 p = vec2(u, y), h = vec2(0.0), g = vec2(0.0); vec3 U = vec3(0.0, 1.0, 0.0); if (wall < 0.5) { p = vWorld.xz; T = vec3(1.0, 0.0, 0.0); U = vec3(0.0, 0.0, 1.0); A = vec4(1e5, -5e4, 0.0, 0.0); B.xy = vec2(0.0, 0.03); F.x = 0.0; }
    int many = px < 0.06 ? 3 : 1; for (int i = 0; i < many; i++) { vec2 c = castAt(p + (i == 1 ? vec2(e, 0.0) : i == 2 ? vec2(0.0, e) : vec2(0.0)), A, B, F.x, e, s); if (i == 0) h = c; else if (i == 1) g.x = c.x - h.x; else g.y = c.x - h.x; }
    base *= h.y; N = normalize(N - (T * g.x + U * g.y) * sat(1.5 - px * 25.0) / e);
    // weather: dirt below the ledges, thickest in the hollows of the flutes; damp and splashes at the foot; dust and lichen on what lies flat
    float run = 0.0; vec2 L4[4]; L4[0] = C.xy; L4[1] = C.zw; L4[2] = D.xy; L4[3] = D.zw; for (int i = 0; i < 4; i++) run = max(run, castRuns(u + float(i) * 17.3, L4[i].x - y, L4[i].y, px, s)); if (B.w > 0.0) run *= mix(0.30, 1.25, smoothstep(0.25, 1.0, mix(0.5 - 0.5 * cos(6.2832 * u / B.w), 0.6, sat(px / B.w * 2.0 - 0.5)))); base *= mix(vec3(1.0), vec3(0.44, 0.42, 0.385), sat(run * E.w) * wall);
    if (E.z > 0.0) { float k = (y - E.x) / E.y + 0.9 * (vnoise(vec2(u * 1.2, s)) - 0.5) + 0.5 * (vnoise(vec2(u * 6.1, y * 5.0)) - 0.5) * sat(1.5 - px * 8.0); base *= mix(vec3(1.0), vec3(0.46, 0.455, 0.39), smoothstep(1.0, 0.0, k) * E.z * wall); }
    float lies = smoothstep(0.35, 0.8, N.y) * (1.0 - wall); if (lies > 0.0) { vec2 w = vWorld.xz; float n = 0.45 * vnoise(w * 1.1) + 0.35 * vnoise(w * 6.3) + 0.2 * vnoise(w * 27.0); base *= mix(vec3(1.0), mix(vec3(0.50, 0.485, 0.45), vec3(0.84), smoothstep(0.80, 0.22, n)), F.y * lies); } }
  float sun = lmSun(tile, vWorld, N, L), lit = 1.0; vec3 alb = base, glow = vec3(0.0);
  if (t0.x <= 0.0) {
    vec4 M = kind == 4 || kind == 3 ? texelFetch(tSty, ivec2(1, id), 0) : vec4(0.0); if (kind == 3) { metal = M.x; M = vec4(0.0); } // bare metal in a style's more: how much it mirrors in its own colour (1: gold leaf). Cut stone: joints broken from course to course, how much the tones of the blocks differ, depth of the joints, strength of the streaks; then four ledges as in concrete. All zero in a plain stone
    /*FINE*/
    if (J.z > 0.0 && kind != 8) { float j = 0.0; vec2 u = vT; if (kind == 5 || M.x > 0.0) u.x += J.x * (0.5 * mod(floor(u.y / J.y), 2.0) + 0.24 * M.x * hash12(vec2(floor(u.y / J.y), seed))) * step(fw.y / J.y, 0.4); if (J.x > 0.0) j = bars(u.x / J.x, fw.x / J.x, J.z / J.x); if (J.y > 0.0) j = 1.0 - (1.0 - j) * (1.0 - bars(u.y / J.y, fw.y / J.y, J.z / J.y));
      if (kind == 5) { float b = hash12(floor(u / J.xy) + seed), k = sat(1.0 - 2.2 * max(fw.x / J.x, fw.y / J.y)); alb *= 1.0 + (b - 0.5) * 0.5 * k; alb = mix(alb, vec3(0.42, 0.39, 0.34) * (0.6 + 0.4 * lum(base) / 0.12), j * J.w); } else alb *= 1.0 - J.w * j;
      if (M.y > 0.0) { vec2 b = vec2(J.x > 0.0 ? 1.0 / J.x : 0.0, J.y > 0.0 ? 1.0 / J.y : 0.0); float r = hash12(floor(u * b) + seed) - 0.5; alb *= 1.0 + vec3(0.88, 1.0, 1.16) * r * M.y * sat(1.0 - 1.4 * max(fw.x * b.x, fw.y * b.y)); } // joints may run one way only
      if (M.z > 0.0 && px < 0.04) { vec3 T = normalize(vec3(N.z, 0.0, -N.x) + vec3(1e-6, 0.0, 0.0)), U = cross(N, T); vec2 d = (fract(u / J.xy + 0.5) - 0.5) * J.xy, k = smoothstep(vec2(1.9 * J.z), vec2(0.7 * J.z), abs(d)) * sign(d); N = normalize(N - (T * k.x + U * k.y) * M.z * side * sat(1.7 - 0.6 * px / J.z)); } } // the edges of the blocks fall off towards the joint
    if (M.w > 0.0 && side > 0.3) { vec4 C = texelFetch(tSty, ivec2(2, id), 0), D = texelFetch(tSty, ivec2(3, id), 0); float s = seed * 0.71, y = vWorld.y, run = max(max(castRuns(vT.x, C.x - y, C.y, px, s), castRuns(vT.x + 17.3, C.z - y, C.w, px, s)), max(castRuns(vT.x + 34.6, D.x - y, D.y, px, s), castRuns(vT.x + 51.9, D.z - y, D.w, px, s))); alb *= mix(vec3(1.0), vec3(0.44, 0.42, 0.385), sat(run * M.w) * smoothstep(0.35, 0.75, side)); }
    /*FINE END*/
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
    // After dark a window shows the room behind it (den() in ../../buildings/den.js): ceiling lamps from below, desks and floor from above. Rooms are several windows wide and lit as a whole.
    // A passage behind the glass whose lamps burn day and night; by day the light that falls in from outside joins them.
    if (Q.y > ${PASSAGE - 1}.0) { float on = cG * gr * (1.0 - m), lamps = Q.y - ${PASSAGE}.0; bool bare = lamps > 5.0; if (bare) lamps -= 10.0; vec3 see = passage(vec2(q.x * c.x, (q.y + 0.15) * c.y), -v.xy / v.z, c.y * 1.4, bare ? -1.0 : 3.0, max(fw.x * c.x, fw.y * c.y)) * vec3(1.20, 0.98, 0.68); writeG(mix(alb, see * 0.10, on), N, rough, metal, 0.0, on * lamps * mix(12.0, 1.0, uNight) * ${(30 / 0.10 * LUX).toFixed(5)}, ao); return; }
    if (uNight > 0.01 && Q.y > 2.5) glow = vec3(1.44, 0.92, 0.50) * cG * gr * (1.0 - m) * (Q.y - 3.0) * sat(homesLit() / 0.2) * hallLight(q.xy * c.xy - v.xy / max(v.z, 0.3) * 9.0, seed) * ${(30 * LUX).toFixed(5)}; // one hall behind the whole wall
    else if (uNight > 0.01 && Q.y > 1.5) glow = crown(vT, uTime) * cO * ${(70 * LUX).toFixed(5)};
    else if (uNight > 0.01 && Q.y != 0.0) { bool home = Q.y < 0.0; float pane = cG * gr * (1.0 - m), n = max(1.0, floor((home ? 3.4 : 6.5) / c.x + 0.5)), rx = floor(q.x / n), tall = max(1.0, floor(c.y / 5.6 + 0.5)); /* windows over several floors */ vec2 rid = vec2(rx, floor(q.y * tall)) + vec2(seed * 3.1, seed * 1.7); float k = hash12(rid + 40.0), p = abs(Q.y) * homesLit() / 0.36, fy = smoothstep(0.4, 1.1, fw.y), few = max(fy, smoothstep(0.4, 1.1, fw.x / n)); if (!home) p = min(p * mix(hash12(vec2(rid.y, seed + 5.0)) < 0.22 ? 2.2 : 0.45, 0.835, fy), 0.96); // offices: one floor in five is lit nearly throughout, on the others here and there a room
      float on = step(1.0 - p, hash12(rid + 21.0)), other = hash12(rid + 57.0); vec3 see = vec3(1.0); if (on > 0.0 && far < 1.0) see = mix(mix(den(vec2((q.x - rx * n) * c.x, fract(q.y * tall) * c.y / tall), -v.xy / v.z, vec3(n * c.x, max(O.w * c.y, c.y - 0.5) / tall, home ? 4.5 : 7.5), home, vec4(k, other, hash12(rid + 71.0), hash12(rid + 83.0)), max(fw.x * c.x, fw.y * c.y)), vec3(0.62), bl), vec3(1.0), far);
      glow = mix(home ? 1.25 * lampOf(other) : officeOf(other), home ? vec3(1.67, 0.87, 0.34) : vec3(1.50, 0.91, 0.46), few) * pane * 0.77 * mix(on, p, few) * see * (home ? ${(15 * LUX).toFixed(5)} : ${(30 * LUX).toFixed(5)}); }
  }
  { float g = max(glow.r, max(glow.g, glow.b)); if (g > 1e-6) { vec3 c = mix(alb, glow / g, g / (g + 2.0e-4)); writeG(c, N, rough, metal, 0.0, lum(glow) / max(lum(c), 0.01) * uNight, ao); return; } } // where a pixel holds wall and window, the light is right and the colour lies between the two
  float power = t0.x <= 0.0 && t0.z > 0.5 ? 1.0 : uNight;
  if (power > 0.01 && vG > 0.002 && texelFetch(tSty, ivec2(9, id), 0).x < 3.5) { /* in a skin of copper (fine.copper.js) the same number is the size of its holes */ vec3 lamp = mix(vec3(1.0, 0.78, 0.50), vec3(1.0, 0.50, 0.11), kind == 8 ? 0.0 : sat(W.w)); /* the fourth value of a plain style's weather: 0 warm white, 1 amber */ writeG(alb * mix(vec3(1.0), lamp, sat(2.2 - vG * 4.0)), N, rough, metal, 0.0, 0.35 * vG * vG * vG * power, ao); return; } // Geo.use(colour, { ex }): glows at night in its own colour, smoothly from corner to corner, by the third power: 35 is a floodlit wall (6 candela per square metre, warm as its lamps), 60 a clock face (27), 120 a lit sign (210), 255 neon (2,000)
  writeG(alb, N, rough, metal, ${FLAG.GLASS}.0, lit * sun, ao);
}`;
let mat = null, near = null;
// The same with everything that only the near versions of buildings know (fine.js, handed in by stream.js): a second program for them alone.
export const finest = ({ TOOLS }) => { near ??= gMaterial({ name: 'landmark-near', vert: VERT, frag: FRAG.replace('/*FINE TOOLS*/', () => TOOLS).replace('/*FINE*/', () => 'float w0 = max(max(sqrt(length(cross(wdx, wdy))), 0.3 * px), 0.0004); vec4 F0 = texelFetch(tSty, ivec2(9, id), 0); vec4 G0 = texelFetch(tSty, ivec2(10, id), 0), H0 = texelFetch(tSty, ivec2(11, id), 0); if (F0.x > 4.5) pane(F0, G0, H0, seed, fw, w0, px, L, alb, N, rough, metal, ao, lit, glow); else if (F0.x > 3.5) copper(F0, G0, H0, J, M, id, seed, fw, w0, px, L, alb, N, rough, metal, ao, lit); else if (F0.x > 0.5) fine(F0, G0, H0, J, M, id, seed, fw, w0, px, L, alb, N, rough, metal, ao, lit); else {').replace('/*FINE END*/', () => '}'), uniforms: { tSty: { value: styleTexture() }, ...sunU }, shadowSide: THREE.DoubleSide }); return near; };
export const structure = () => { const t = styleTexture(); if (!mat) mat = gMaterial({ name: 'landmark', vert: VERT, frag: FRAG, uniforms: { tSty: { value: t }, ...sunU }, shadowSide: THREE.DoubleSide }); else mat.main.uniforms.tSty.value = t; return mat; };
