// Draws the cliffs: lifts the corners of the mesh to the survey and by the rules of rock.js, and paints rock, scree, brush and beach.
import { gMaterial, FLAG } from '../../../engine/materials.js';
import { tNoise } from '../../../engine/common.js';
import { BOX, SEA } from './place.js';
import { RULE } from './rock.js';
import { CELLS, FINE, LEVELS } from './survey.js';

const { x0, z0, w, h } = BOX;
const SAY = /* glsl */`
uniform sampler2D tCover, tSkin, tEdge; const vec2 WEST = vec2(${x0}.0, ${z0}.0), WIDE = vec2(${w}.0, ${h}.0);
vec3 upright(vec4 s) { vec2 v = s.xy * 2.0 - 1.0; return vec3(v.x, sqrt(max(0.02, 1.0 - dot(v, v))), v.y); }
/* what covers the ground: x bare rock, y loose stones and earth, z brush, w beach */
vec4 kinds(float y, vec3 n, vec3 cover) { float steep = sqrt(max(0.0, 1.0 / (n.y * n.y) - 1.0)), b = cover.b * cover.b * (3.0 - 2.0 * cover.b), beach = smoothstep(4.6, 3.2, y) * smoothstep(0.55, 0.35, steep), r = smoothstep(0.58, 0.95, steep) * (1.0 - b); r = max(r, smoothstep(3.5, 1.5, y) * (1.0 - beach)); return vec4(r, (1.0 - r) * (1.0 - beach) * (1.0 - 0.7 * b), b, beach); }
float grassy(float y, vec3 n, vec3 cover) { return 0.85 * smoothstep(0.80, 0.90, n.y) * smoothstep(5.0, 9.0, y) * (1.0 - cover.b); }
`;
const VERT = /* glsl */`
uniform highp sampler2D tRise; uniform sampler2D tNear; uniform vec4 uEye; uniform float uReach[${LEVELS}];
#ifndef SHADOW
out vec3 vBase, vAt;
#endif
float lie(vec2 p) { vec2 f = p - WEST - 0.5; ivec2 i = ivec2(floor(f)); f -= vec2(i); vec2 g = 1.0 - f, f2 = f * f, f3 = f2 * f; vec2 a = g * g * g / 6.0, b = (3.0 * f3 - 6.0 * f2 + 4.0) / 6.0, d = f3 / 6.0, c = 1.0 - a - b - d; vec4 x = vec4(a.x, b.x, c.x, d.x), z = vec4(a.y, b.y, c.y, d.y); float s = 0.0; ivec2 top = ivec2(${w - 1}, ${h - 1}); for (int q = 0; q < 4; q++) { vec4 r; for (int k = 0; k < 4; k++) r[k] = texelFetch(tRise, clamp(i + ivec2(k - 1, q - 1), ivec2(0), top), 0).r; s += dot(r, x) * z[q]; } return s; }
void main() {
  int n = int(listed() & 0xFFFFFu), l = n >> 16; float s = ${FINE}.0 * float(1 << l), c = s / ${CELLS}.0; ivec2 v = ivec2(gl_VertexID % ${CELLS + 1}, gl_VertexID / ${CELLS + 1}); vec2 p = WEST + vec2(n & 511, n >> 9 & 127) * s + vec2(v) * c;
  float y = lie(p), close = textureLod(tNear, (p - WEST) / WIDE, 0.0).r * 2.55, r = uReach[l] * uEye.w, m = l == ${LEVELS - 1} ? 0.0 : sat((distance(vec3(p.x, y, p.y), uEye.xyz) / close - 0.72 * r) / (0.28 * r)); if (m > 0.0) { p -= vec2(v & 1) * c * m; y = lie(p); } c *= 1.0 + m;
  vec2 uv = (p - WEST) / WIDE; vec3 b = vec3(p.x, y, p.y), N = upright(textureLod(tSkin, uv, 2.0)); float e = textureLod(tEdge, uv, 0.0).r * 31.75; Say o = Say(0.0, 0.0, 0.0, 0.0, vec2(0.5)); vec3 cover = textureLod(tCover, uv, 0.5).rgb, S = upright(textureLod(tSkin, uv, 1.5)); vec4 k = kinds(y, S, cover); k.xyz *= smoothstep(0.0, 7.0, e);
  vec3 D = normalize(N + vec3(0.0, 1.5 * k.z, 0.0)), at = b + D * broad(b - MID, k, grassy(y, S, cover), c * 1.5, o); if (o.block > 0.0) { k.x = 1.0; k.yw = vec2(0.0); } vec3 g = at + D * fine(at - MID, k, c * 1.5, o); if (e < 0.0) g.y -= 0.06 - 0.5 * e + 0.02 * e * e;
#ifndef SHADOW
  vBase = b; vAt = at;
#endif
  emit(g, g, N);
}`;
const FRAG = /* glsl */`
in vec3 vBase, vAt; uniform float uShow;
void main() {
  if (uShow < 0.999 && ign(gl_FragCoord.xy, uFrameNo) >= uShow) discard;
  vec2 uv = (vBase.xz - WEST) / WIDE; vec3 q = vBase - MID, dx = dFdx(vBase), dy = dFdy(vBase); float px = clamp(pow(dot(dx, dx) * dot(dy, dy), 0.25), 0.002, 30.0), c = px * 0.8, e = texture(tEdge, uv).r * 31.75;
  vec3 N = upright(texture(tSkin, uv)), S = upright(textureLod(tSkin, uv, max(1.5, log2(px)))); vec3 cover = texture(tCover, uv).rgb; vec4 k = kinds(vBase.y, S, cover); k.xyz *= smoothstep(0.0, 7.0, e);
  vec3 T = normalize(vec3(N.y, -N.x, 0.0)), B = cross(N, T), h = vec3(0); float E = max(0.03, px * 0.7), dry = grassy(vBase.y, S, cover); Say o = Say(0.0, 0.0, 0.0, 0.0, vec2(0.5)), no = o; for (int i = 0; i < uThree; i++) { h[i] = broad(i == 0 ? q : q + (i == 1 ? T : B) * E, k, dry, c, no); if (i == 0) o = no; } if (o.block > 0.0) { k.x = 1.0; k.yw = vec2(0.0); o.hue.y = o.block; } float d = h.x; vec3 n = normalize(N - (T * (h.y - d) + B * (h.z - d)) / E), p = vAt - MID;
  if (c < 0.7) { T = normalize(vec3(n.y, -n.x, 0.0)); B = cross(n, T); E = max(0.004, px * 0.7); no = o; for (int i = 0; i < uThree; i++) { h[i] = fine(i == 0 ? p : p + (i == 1 ? T : B) * E, k, c, no); if (i == 0) o = no; } d += h.x; n = normalize(n - (T * (h.y - h.x) + B * (h.z - h.x)) / E); }
  vec3 w = bedded(p); float t = w.x, l = w.y + 0.55 * w.z;
  /* chert red and brown, greenstone between it in bands that follow the beds, every block a little lighter or darker than the next; where a face lies flatter, dust and earth have settled; streaks of rust run down the slope */
  float band = 0.55 * beds(vec2(t * 0.085, l * 0.011), 0.35) + 0.45 * beds(vec2(t * 0.31 + 5.0, l * 0.03), 0.25), tone = exp2((cover.r - 0.5) * 1.5), by = mix(0.5, beds(vec2(t * 1.1, l * 0.1), 0.15), on(0.9, c)), run = n3(vec3(q.x, q.y * 0.06, q.z) * 0.42 + 9.0), low = clamp(0.5 + d / 2.2, 0.0, 1.0); if (c < 0.1) by = mix(by, beds(vec2(t * 9.0, l * 0.9), 0.12), 0.5 * on(0.11, c));
  vec3 stone = mix(mix(vec3(0.043, 0.046, 0.036), vec3(0.073, 0.073, 0.057), by), mix(vec3(0.060, 0.039, 0.027), vec3(0.096, 0.064, 0.041), by), smoothstep(0.30, 0.50, band + 0.35 * (cover.g - 0.45))); stone = mix(stone, vec3(0.104, 0.080, 0.052), 0.60 * smoothstep(0.40, 0.75, n3(q * 0.16 + 7.0) * 0.5 + 0.55 * cover.g)); stone *= exp2(0.75 * (o.hue.x - 0.5) + 1.0 * (o.hue.y - 0.5)) * (0.84 + 0.32 * n3(p * 0.9 + 3.0));
  stone = mix(stone, vec3(0.130, 0.068, 0.035), 0.55 * smoothstep(0.60, 0.80, run) * smoothstep(0.35, 0.65, cover.g));
  vec3 earth = mix(vec3(0.077, 0.061, 0.043), vec3(0.102, 0.064, 0.038), smoothstep(0.5, 0.9, cover.g)) * (0.70 + 0.34 * n3(p * 0.9) + 0.26 * n3(p * 3.1)); if (o.stone > 0.0) earth = mix(vec3(0.052, 0.047, 0.038), vec3(0.098, 0.070, 0.048), fract(o.stone * 7.9)) * (0.75 + 0.5 * fract(o.stone * 23.0));
  float dust = smoothstep(0.62, 0.86, n.y) * smoothstep(0.0, 0.3, low); vec3 col = mix(earth, mix(stone * (0.50 + 0.72 * low), earth, 0.6 * dust), k.x) * tone, pebbles = mix(vec3(0.052, 0.045, 0.035), vec3(0.086, 0.071, 0.053), o.stone > 0.0 ? fract(o.stone * 7.9) : n3(p * 4.3)) * (0.7 + 0.6 * n3(p * 0.6)); col = mix(col, pebbles, k.w);
  /* just over the sea the rock is black with weed and lichen, and wet where the swell reaches */
  float y = vAt.y + 1.6 * (n3(p * 0.31) - 0.5) * (1.0 - 0.7 * k.w), wet = smoothstep(mix(${SEA + 1.5}, ${SEA + 0.75}, k.w), mix(${SEA + 0.6}, ${SEA + 0.25}, k.w), y); col *= mix(1.0, 0.42, smoothstep(5.6, 2.2, y) * (1.0 - k.w)) * mix(1.0, 0.45, wet); float rough = mix(0.93, 0.50, wet), ao = mix(1.0, 0.45 + 0.55 * low, k.x), leaf = step(0.001, o.bush) * step(0.35, k.z);
  /* under the bushes lie shade, twigs and dry leaves; from so far away that no bush is drawn any more this is the brush itself */
  if (leaf > 0.5) { float away = smoothstep(900.0, 1300.0, length(vWorld - uCam)), s = n3(q * 0.13 + 21.0) + 0.45 * (fract(o.bush * 7.13) - 0.5); vec3 green = mix(vec3(0.036, 0.042, 0.026), vec3(0.062, 0.066, 0.046), smoothstep(0.35, 0.60, s)), litter = mix(vec3(0.034, 0.029, 0.019), vec3(0.092, 0.074, 0.043), smoothstep(0.30, 0.72, n3(p * 1.3) * 0.5 + n3(p * 7.0) * 0.5)); writeG(mix(litter, green, away) * (0.7 + 0.6 * n3(p * 2.7)) * tone, n, 0.9, 0.5, ${FLAG.FOLIAGE}.0, 0.10 * away, 0.35 + 0.65 * smoothstep(0.05, 0.6, d)); return; }
  if (o.tuft > 0.001 && k.y > 0.3) { col = mix(vec3(0.122, 0.099, 0.057), vec3(0.082, 0.070, 0.042), fract(o.tuft * 9.7)) * (0.75 + 0.5 * n3(p * 6.0)) * tone; ao = 1.0; }
  writeG(col, n, rough, 0.0, 0.0, 0.0, ao);
}`;
// head: what has to stand at the very top of the corner program (batch.js).
export function cliffMaterial(engine, { uniforms, head }) { const m = gMaterial({ name: 'cliff', defines: { NOISE: 1 }, uniforms: { ...uniforms, tNoise, uEight: { value: 8 }, uThree: { value: 3 } }, vert: RULE + SAY + VERT, frag: RULE + SAY + FRAG }); for (const x of [m.main, m.shadow]) x.vertexShader = head + x.vertexShader; return m; }
