// What a lawn is made of, for the ground (streets.js) and for the blades that stand on it close by (turf.js), so both show the same clover, the same dry places and the same bare earth, and nobody sees where the blades begin.
// The map of looks (yards.js) gives a lawn its colour, and the colour says how it fares: watered (much more green than red) it does not parch, straw gets no drier, and one the colour of earth (red a fifth above green) is worn: there the grass thins out tuft by tuft until the ground lies bare.
// The light takes the grey of its waxy skin from everything that is a leaf (renderer.js, uCrown.x). From the dull colour of a whole lawn that took three quarters of the blue and left a poisonous yellow-green, so leafed() gives most of it back.
// Goes behind YARD (yards.card.js) in a shader; SWARD also needs SLOPES (road.js).
import { H, SOFT, STONE, W } from './yards.js';
const GRASS = STONE.names.indexOf('lawn');
export const LAWN = /* glsl */`
float thirst(vec3 c) { float k = c.r / max(c.g, 1e-3); return smoothstep(0.52, 0.66, k) * (1.0 - smoothstep(0.80, 1.12, k)); }
float worn(vec3 c) { return smoothstep(1.19, 1.36, c.r / max(c.g, 1e-3)); }
/* Feet, dogs and picnics: spots of a few steps where the grass has gone thin; some lawns have many, others none. n1: noise of 1.7 m */
/* and the ways everybody takes across, a step or two wide */
float trodden(vec2 p, float n1) { return max(smoothstep(0.58, 0.78, vnoise(p * 0.19 + 310.0) * 0.72 + n1 * 0.28) * smoothstep(0.44, 0.62, vnoise(p * 0.017 + 33.0)), smoothstep(0.040, 0.010, abs(vnoise(p * 0.029 + 5.0) - 0.5) + 0.030 * (n1 - 0.5)) * smoothstep(0.50, 0.66, vnoise(p * 0.014 + 210.0))); }
vec3 straw(float dry) { return mix(vec3(1.0), vec3(1.44, 1.17, 1.20), dry * 0.55); }
vec3 leafed(vec3 c) { return (mix(vec3(dot(c, vec3(0.2126, 0.7152, 0.0722))), c, 0.90) * 0.84 + 0.020) / vec3(1.06, 0.97, 0.97); } /* the map shows lawns from above and in the sun, from the side they are darker */
float clover(vec2 p) { return smoothstep(0.62, 0.70, vnoise(p * 0.75 + 120.0) * 0.72 + vnoise(p * 3.7 + 11.0) * 0.28) * smoothstep(0.66, 0.58, vnoise(p * 0.045 + 9.0)); } /* keeps together in low mats */
float daisies(vec2 p) { return smoothstep(0.58, 0.75, vnoise(p * 0.33 + 200.0)) * smoothstep(0.42, 0.50, vnoise(p * 0.021 + 77.0)); }
/* Several grasses share a lawn: a pale creeping one in cushions with frayed edges, a dark coarse one in bunches. a, c: noise of 1.7 m and 0.11 m, b: vnoise(p * 3.1), s: how plainly the bunches show */
vec3 grasses(vec2 p, float a, float b, float c, float s) { return mix(vec3(0.87, 0.92, 0.99), vec3(1.20, 1.10, 0.96), smoothstep(0.47, 0.63, vnoise(p * 0.34 + 31.0) * 0.58 + a * 0.24 + c * 0.18)) * mix(vec3(1.0), vec3(0.66, 0.79, 0.80), 0.8 * s * smoothstep(0.56, 0.72, b * 0.66 + c * 0.34)); }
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
/* Looking across a lawn one sees the tips that stand in front, not the gaps behind them; painted flat it would lie there as smears. So the eye is followed from the tips down through five centimetres of grass. to: how far it moves over the ground meanwhile. Gives the place where it meets a blade, and how high that is (1 at the tips). */
float blades(vec2 a) { return 0.24 + 0.42 * vnoise(a * 11.0 + 3.0) + 0.34 * vnoise(a * 37.0); }
vec3 standing(vec2 p, vec2 to) { const float N = 9.0; vec2 a = p + to, s = to / N; float h = 1.0, was = 0.0; for (float i = 0.0; i < N; i++) { float g = blades(a) - h; if (g > 0.0) { float w = g / max(g + was, 1e-3); return vec3(a + s * w, h + w / N); } was = -g; a -= s; h -= 1.0 / N; } return vec3(p, 0.24); }
/* A mower goes up and down in lanes of a metre and a half and bends the grass the way it drives: where it points away from us it is pale, where it points at us dark. Which way it leans here, nothing where nobody can tell any more. */
vec2 mown(vec2 p) { vec2 a = vec2(0.986564, 0.163374); if (vnoise(p * 0.0061 + 19.0) > 0.5) a = vec2(-a.y, a.x); float u = dot(p, vec2(-a.y, a.x)) + 0.9 * vnoise(p * 0.045 + 5.0); return a * clamp(sin(u * 1.9635) * 3.0, -1.0, 1.0) * smoothstep(0.38, 0.60, vnoise(p * 0.012 + 150.0)); }
/* L: from lawns(); bed: the earth beside it; V: from here to the eye, Ng: the ground's normal; pe: size of a pixel in metres; n1 to n4: noise of 1.7 m, 0.35 m, 0.11 m and 0.03 m; wild: gophers live there. cover: how much is grass; lean: how the ground tilts; deep: below the tips or above them */
vec3 sward(vec2 p, vec3 V, vec3 Ng, vec4 L, vec3 bed, float pe, float n1, float n2, float n3, float n4, bool wild, out float cover, out vec2 lean, out float deep) {
  #define SEEN(size) sat(1.7 - 1.5 * pe / (size))
  float away = length(V), gone = max(worn(L.rgb), 0.62 * trodden(p, n1)), dry = dryness(vnoise(p * 0.11 + 60.0), n1, n2) * thirst(L.rgb), mat_ = clover(p), s1 = SEEN(0.32), s3 = SEEN(0.10), s4 = SEEN(0.03), side = smoothstep(4.0, 11.0, away) * sat(1.9 - 1.5 * pe / 0.11), tip = 0.62; vec2 q = p;
  if (side > 0.01) { vec3 D = V / away; float nv = dot(D, Ng); vec3 w = standing(p, (D - Ng * nv).xz / max(nv, 0.08) * 0.050 * side * (1.0 - 0.6 * max(mat_, gone))); q = w.xy; tip = mix(tip, w.z, side); n3 = vnoise(q * 9.0); n4 = vnoise(q * 38.0); }
  vec3 b0 = vrise(p * 0.9 + 7.0), b1 = vrise(p * 3.1), b3 = vrise(q * 11.0 + 3.0);
  vec3 c = mix(L.rgb, vec3(0.100, 0.092, 0.052), gone) * mix(vec3(1.03, 1.0, 0.94), vec3(0.97, 1.0, 1.04), n2) * grasses(p, n1, b1.x, n3, s1 * (1.0 - mat_));
  c = mix(c, c * vec3(0.68, 0.90, 0.86), mat_ * 0.9) * straw(dry); c = mix(c, vec3(0.205, 0.168, 0.096), 0.50 * s4 * smoothstep(0.62, 0.82, n4 * 0.55 + b3.x * 0.45) * (0.42 + 0.58 * max(dry, gone)));
  deep = (0.16 * (b0.x - 0.5) + 0.42 * (b1.x - 0.5) * s1 + 0.56 * (b3.x - 0.5) * s3 + 0.52 * (n4 - 0.5) * s4) * (1.0 - 0.45 * mat_); c *= (1.0 + 0.72 * deep) * mix(1.0, 0.42 + 0.92 * tip, side); lean = -(b0.yz * 0.022 + b1.yz * 0.075 * s1 + b3.yz * 0.16 * s3) * (1.0 - 0.5 * mat_);
  { vec2 m = mown(p) * SEEN(1.1) * (1.0 - gone) * smoothstep(6.0, 18.0, away) * (1.0 - 0.8 * smoothstep(90.0, 260.0, away)); // from the air the lanes of a lawn are a breath, no tartan
     lean += m * 0.040; c *= 1.0 - 0.075 * dot(m, V.xz) / away; }
  /* rosettes of plantain and dandelion lie flat in it, daisies stand over it */
  { vec2 q = p / 0.46, i = floor(q), e = (q - i - 0.22 - 0.56 * chanced(i + 17.0)) * 0.46; float h = hash12(i + 4.0), R = 0.045 + 0.058 * fract(h * 117.0), on = step(h, 0.42 * smoothstep(0.40, 0.62, vnoise(p * 0.16 + 71.0))) * SEEN(0.15), star = R * (0.66 + 0.34 * cos(atan(e.y, e.x) * 6.0 + h * 400.0)) - length(e); on *= smoothstep(-0.006 - 0.6 * pe, 0.006 + 0.6 * pe, star); c = mix(c, vec3(0.058, 0.082, 0.040) * (0.75 + 0.5 * fract(h * 911.0)), on * 0.8); lean *= 1.0 - 0.6 * on; }
  { vec2 q = p / 0.085, i = floor(q); float d = length(q - i - 0.25 - 0.5 * chanced(i + 3.0)) * 0.085, w = 0.7 * pe; c = mix(c, vec3(0.60, 0.595, 0.55), step(hash12(i + 9.0), 0.055 * daisies(p)) * smoothstep(0.0115 + w, max(0.0115 - w, 0.0), d) * min(1.0, 0.012 / max(w, 1e-4))); }
  /* leaves the wind has brought, more of them in some corners than in others */
  { vec2 u = p / 0.21, i = floor(u), h = chanced(i + 41.0), g = chanced(i + 83.0), e = (u - i - 0.22 - 0.56 * h) * 0.21; float an = g.x * 6.2832, R = 0.020 + 0.022 * g.y, w = 0.6 * pe, l = length(vec2(e.x * cos(an) + e.y * sin(an), (e.y * cos(an) - e.x * sin(an)) * 2.0)), on = step(fract(h.x * 57.0 + g.y * 31.0), 0.012 + 0.30 * smoothstep(0.60, 0.80, vnoise(p * 0.08 + 90.0))) * smoothstep(R + w, max(R - w, 0.0), l) * min(1.0, R / max(pe, 1e-3)); c = mix(c, mix(vec3(0.140, 0.094, 0.052), vec3(0.250, 0.185, 0.082), fract(g.x * 13.0)), on * 0.9); lean *= 1.0 - 0.5 * on; }
  c = leafed(c);
  /* where feet have worn it, and towards a bed, it thins out */
  cover = tufts(L.w * (1.0 - gone), n1, n2, n3, n4, 0.10 + 0.5 * sat(pe * 5.0 - 0.1)); if (cover < 0.999) { vec3 e = mix(bed, mix(vec3(0.172, 0.134, 0.092), L.rgb, worn(L.rgb)) /* where the map itself shows earth it has that colour */, L.w) * (0.64 + 0.20 * n1 + 0.32 * mix(0.5, b3.x, s3) + 0.24 * mix(0.5, n4, s4)) * (1.0 - 0.34 * cover); e = mix(e, vec3(0.205, 0.168, 0.100), 0.40 * s4 * smoothstep(0.66, 0.80, n4 * 0.7 + n3 * 0.3)); /* dry stalks lie on it */ c = mix((e + 0.028) / vec3(1.06, 0.97, 0.97) /* lit as the leaves around it are */, c, cover); lean = mix(-(b1.yz * 0.060 * s1 + b3.yz * 0.24 * s3), lean, cover); } /* trodden earth is rough: clods, heels, dog's paws */
  if (wild) { vec2 i = floor(p / 1.9), h = chanced(i + 13.0), e = p - (i + 0.25 + 0.5 * h) * 1.9; if (hash12(i + 31.0) < 0.75 * smoothstep(0.66, 0.73, vnoise((i + 0.5) * 0.133 + 140.0))) { /* a gopher has thrown up earth */
    float R = 0.15 + 0.17 * fract(h.x * 77.0), d = length(e * vec2(1.0, 1.0 + 0.5 * h.y)) + (n2 - 0.5) * 0.09 + (n3 - 0.5) * 0.07 * s3, on = smoothstep(R, R * 0.80, d); c = mix(c, (vec3(0.108, 0.078, 0.052) * (0.72 + 0.56 * n3) + 0.028) / vec3(1.06, 0.97, 0.97), on); lean = mix(lean, e / max(length(e), 0.02) * 0.75 * smoothstep(0.1, 0.8, d / R) + b3.yz * 0.12 * s3, on); cover *= 1.0 - on; } }
  return c; }
`;
