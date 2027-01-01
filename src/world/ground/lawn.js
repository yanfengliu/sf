// What a lawn is made of, for the ground (streets.js) and for the blades that stand on it close by (turf.js), so both show the same clover, the same dry places and the same bare earth, and nobody sees where the blades begin.
// The map of looks (yards.js) gives a lawn its colour, and the colour says how it fares: watered (much more green than red) it does not parch, straw gets no drier, and one the colour of earth (red a fifth above green) is worn: there the grass thins out tuft by tuft until the ground lies bare.
// Goes behind YARD (yards.card.js) in a shader.
import { H, SOFT, STONE, W } from './yards.js';
const GRASS = STONE.names.indexOf('lawn');
export const LAWN = /* glsl */`
float thirst(vec3 c) { float k = c.r / max(c.g, 1e-3); return smoothstep(0.52, 0.66, k) * (1.0 - smoothstep(0.80, 1.12, k)); }
float worn(vec3 c) { return smoothstep(1.19, 1.36, c.r / max(c.g, 1e-3)); }
float clover(vec2 p) { return smoothstep(0.62, 0.70, vnoise(p * 0.75 + 120.0) * 0.72 + vnoise(p * 3.7 + 11.0) * 0.28) * smoothstep(0.66, 0.58, vnoise(p * 0.045 + 9.0)); } /* keeps together in low mats */
float daisies(vec2 p) { return smoothstep(0.58, 0.75, vnoise(p * 0.33 + 200.0)) * smoothstep(0.42, 0.50, vnoise(p * 0.021 + 77.0)); }
/* Several grasses share a lawn: a pale creeping one in cushions with frayed edges, a dark coarse one in bunches. a, c: noise of 1.7 m and 0.11 m, b: vnoise(p * 3.1), s: how plainly the bunches show */
vec3 grasses(vec2 p, float a, float b, float c, float s) { return mix(vec3(0.92, 0.95, 0.97), vec3(1.20, 1.11, 0.93), smoothstep(0.49, 0.61, vnoise(p * 0.34 + 31.0) * 0.58 + a * 0.24 + c * 0.18)) * mix(vec3(1.0), vec3(0.70, 0.83, 0.80), 0.8 * s * smoothstep(0.58, 0.74, b * 0.66 + c * 0.34)); }
/* How much of the ground grass covers, tuft by tuft. want: its share, a to d: noise of 1.7 m, 0.35 m, 0.11 m and 0.03 m; soft: how blurred the edge of a tuft is */
float tufts(float want, float a, float b, float c, float d, float soft) { return smoothstep(-soft, soft, want * (1.0 + 2.0 * soft) - soft - smoothstep(0.24, 0.76, a * 0.22 + b * 0.32 + c * 0.28 + d * 0.18)); }
/* The colour of the lawns around p, and how much of the ground there is lawn (the rest: beds and bare earth, whose colour goes to bed). Each of the nine nearest spots of the map counts with a smooth hump, so one green passes into the next within two metres. r: the look that lies there (yardAt), wob: as there */
vec4 lawns(vec2 p, vec2 wob, int r, out vec3 bed) {
  vec4 is = vec4(texelFetch(tPave, ivec2(0, r), 0).rgb, float(int(texelFetch(tPave, ivec2(3, r), 0).w + 0.5) >> 3 == ${GRASS})); bed = is.rgb; float tone; vec2 u = p; int l = r < PAVE_HAND && (r & 255) != 255 ? yardLayer(u, tone) : -1, was = r & 255; if (l < 0) return is;
  u = u * vec2(${W}.0, ${H}.0) - 0.5 + wob * 0.42; ivec2 c = ivec2(floor(u + 0.5)), z = ivec2(0), m = ivec2(${W - 1}, ${H - 1}); vec3 own = is.rgb; vec4 s = vec4(0), b = vec4(0);
  for (int y = -1; y < 2; y++) for (int x = -1; x < 2; x++) { ivec2 o = c + ivec2(x, y); int k = int(texelFetch(tYard, ivec3(clamp(o, z, m), l), 0).r); if (k < ${SOFT}) continue; if (k != was) { was = k; k += l * 256; is = vec4(texelFetch(tPave, ivec2(0, k), 0).rgb, float(int(texelFetch(tPave, ivec2(3, k), 0).w + 0.5) >> 3 == ${GRASS})); }
    vec4 w = vec4(is.rgb, 1.0) * hump(float(o.x) - u.x) * hump(float(o.y) - u.y); if (is.w > 0.5) s += w; else b += w; }
  if (b.w > 1e-3) bed = b.rgb / b.w; return vec4(s.w > 1e-3 ? s.rgb / s.w : own, s.w / max(s.w + b.w, 1e-3)); }
`;
// Only for the ground: how a lawn looks from a few metres on, where its blades are few or none. What is smaller than a pixel fades into the mean of it, so nothing flickers while the eye passes.
export const SWARD = /* glsl */`
vec3 sloped(vec2 p) { vec2 i = floor(p), f = p - i, u = f * f * (3.0 - 2.0 * f), d = 6.0 * f * (1.0 - f); vec4 c = texelFetch(tNoise, ivec2(i) & 255, 0); float k = c.x - c.y - c.z + c.w; return vec3(c.x + (c.y - c.x) * u.x + (c.z - c.x) * u.y + k * u.x * u.y, d * (c.yz - c.x + k * u.yx)); } /* vnoise and how steeply it rises in x and z */
/* L: from lawns(); bed: the earth beside it; pe: size of a pixel in metres; n1 to n4: noise of 1.7 m, 0.35 m, 0.11 m and 0.03 m; wild: gophers live there. cover: how much is grass; lean: how the ground tilts; deep: below the tips or above them */
vec3 sward(vec2 p, vec4 L, vec3 bed, float pe, float n1, float n2, float n3, float n4, bool wild, out float cover, out vec2 lean, out float deep) {
  #define SEEN(size) sat(1.7 - 1.5 * pe / (size))
  float gone = worn(L.rgb), dry = dryness(vnoise(p * 0.11 + 60.0), n1, n2) * thirst(L.rgb), mat_ = clover(p), s1 = SEEN(0.32), s3 = SEEN(0.10), s4 = SEEN(0.03); vec3 b0 = sloped(p * 0.9 + 7.0), b1 = sloped(p * 3.1), b3 = sloped(p * 11.0 + 3.0);
  vec3 c = mix(L.rgb, vec3(0.092, 0.092, 0.042), gone) * mix(vec3(1.06, 1.0, 0.88), vec3(0.94, 1.0, 1.03), n2) * grasses(p, n1, b1.x, n3, s1 * (1.0 - mat_));
  c = mix(c, c * vec3(0.74, 0.96, 0.82), mat_ * 0.85); c = mix(c, c * vec3(1.42, 1.10, 0.92), dry * 0.55); c = mix(c, vec3(0.168, 0.142, 0.078), 0.42 * s4 * smoothstep(0.62, 0.82, n4 * 0.55 + b3.x * 0.45) * (0.25 + 0.75 * max(dry, gone)));
  deep = (0.34 * (b0.x - 0.5) + 0.62 * (b1.x - 0.5) * s1 + 0.66 * (b3.x - 0.5) * s3 + 0.60 * (n4 - 0.5) * s4) * (1.0 - 0.45 * mat_); c *= 1.0 + 0.72 * deep; lean = -(b0.yz * 0.030 + b1.yz * 0.085 * s1 + b3.yz * 0.16 * s3) * (1.0 - 0.5 * mat_);
  /* rosettes of plantain and dandelion lie flat in it, daisies stand over it */
  { vec2 q = p / 0.46, i = floor(q), e = (q - i - 0.22 - 0.56 * hash22(i + 17.0)) * 0.46; float h = hash12(i + 4.0), R = 0.045 + 0.058 * fract(h * 117.0), on = step(h, 0.42 * smoothstep(0.40, 0.62, vnoise(p * 0.16 + 71.0))) * SEEN(0.15), star = R * (0.66 + 0.34 * cos(atan(e.y, e.x) * 6.0 + h * 400.0)) - length(e); on *= smoothstep(-0.006 - 0.6 * pe, 0.006 + 0.6 * pe, star); c = mix(c, vec3(0.058, 0.082, 0.040) * (0.75 + 0.5 * fract(h * 911.0)), on * 0.8); lean *= 1.0 - 0.6 * on; }
  { vec2 q = p / 0.085, i = floor(q); float d = length(q - i - 0.25 - 0.5 * hash22(i + 3.0)) * 0.085, w = 0.7 * pe; c = mix(c, vec3(0.60, 0.595, 0.55), step(hash12(i + 9.0), 0.055 * daisies(p)) * smoothstep(0.0115 + w, max(0.0115 - w, 0.0), d) * min(1.0, 0.012 / max(w, 1e-4))); }
  /* where feet have worn it, and towards a bed, it thins out */
  cover = tufts(L.w * (1.0 - gone), n1, n2, n3, n4, 0.10 + 0.5 * sat(pe * 5.0 - 0.1)); if (cover < 0.999) { vec3 e = mix(bed, mix(vec3(0.182, 0.140, 0.094), L.rgb, gone), L.w) * (0.78 + 0.22 * n1 + 0.14 * n3 * s3 + 0.12 * n4 * s4) * (1.0 - 0.34 * cover); c = mix((e + 0.028) / vec3(1.06, 0.97, 0.97) /* lit as the leaves around it are */, c, cover); lean *= 0.35 + 0.65 * cover; }
  if (wild) { vec2 i = floor(p / 1.9), h = hash22(i + 13.0), e = p - (i + 0.25 + 0.5 * h) * 1.9; if (hash12(i + 31.0) < 0.75 * smoothstep(0.66, 0.73, vnoise((i + 0.5) * 0.133 + 140.0))) { /* a gopher has thrown up earth */
    float R = 0.15 + 0.17 * fract(h.x * 77.0), d = length(e * vec2(1.0, 1.0 + 0.5 * h.y)) + (n2 - 0.5) * 0.09 + (n3 - 0.5) * 0.07 * s3, on = smoothstep(R, R * 0.80, d); c = mix(c, (vec3(0.108, 0.078, 0.052) * (0.72 + 0.56 * n3) + 0.028) / vec3(1.06, 0.97, 0.97), on); lean = mix(lean, e / max(length(e), 0.02) * 0.75 * smoothstep(0.1, 0.8, d / R) + (b3.yz - 0.5) * 0.12 * s3, on); cover *= 1.0 - on; } }
  return c; }
`;
