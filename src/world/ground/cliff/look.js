// Draws the cliffs: lifts the corners of the mesh to the survey and by the rules of rock.js, and paints rock, scree, brush and beach.
import { gMaterial, FLAG } from '../../../engine/materials.js';
import { tNoise } from '../../../engine/common.js';
import { SEA } from './place.js';
import { ruleOf } from './rock.js';
import { CELLS, FINE, LEVELS } from './survey.js';

const v3 = a => `vec3(${a.map(v => v.toFixed(4)).join(', ')})`;
const sayOf = ({ box: { x0, z0, w, h }, bare, kinds }) => /* glsl */`
uniform sampler2D tCover, tSkin, tEdge; const vec2 WEST = vec2(${x0}.0, ${z0}.0), WIDE = vec2(${w}.0, ${h}.0);
vec3 upright(vec4 s) { vec2 v = s.xy * 2.0 - 1.0; return vec3(v.x, sqrt(max(0.02, 1.0 - dot(v, v))), v.y); }
/* what covers the ground: x bare rock, y loose stones and earth, z brush, w beach */
/* where the rock is bare all over, and rusty */
float spit(vec2 p) { return ${bare}; }
${kinds ?? ''}${kinds ? '#if 0\n' : ''}vec4 kinds(float y, vec3 n, vec3 cover, float s) { float steep = sqrt(max(0.0, 1.0 / (n.y * n.y) - 1.0)), b = cover.b * cover.b * (3.0 - 2.0 * cover.b), beach = smoothstep(4.6, 3.2, y) * smoothstep(0.55, 0.35, steep), r = smoothstep(0.58, 0.95, steep) * (1.0 - b); beach *= 1.0 - s; r = max(max(r, s), smoothstep(3.5, 1.5, y) * (1.0 - beach)); return vec4(r, (1.0 - r) * (1.0 - beach) * (1.0 - 0.7 * b), b, beach); }
${kinds ? '#endif\n' : ''}float grassy(float y, vec3 n, vec3 cover) { return ${kinds ? '0.0 * ' : ''}0.85 * smoothstep(0.80, 0.90, n.y) * smoothstep(5.0, 9.0, y) * (1.0 - cover.b); }
`;
const LIE = /* glsl */`/* the smooth curve through the surveyed heights: sixteen numbers, which the card mixes four at a time */
float lie(vec2 p) { vec2 f = p - WEST - 0.5, i = floor(f); f -= i; vec2 g = 1.0 - f, a = g * g * g / 6.0, d = f * f * f / 6.0, b = 2.0 / 3.0 - 0.5 * f * f * (2.0 - f), c = 1.0 - a - b - d, s = a + b, t = c + d, u = (i - 0.5 + b / s) / WIDE, v = (i + 1.5 + d / t) / WIDE; return s.y * (s.x * textureLod(tRise, vec2(u.x, u.y), 0.0).r + t.x * textureLod(tRise, vec2(v.x, u.y), 0.0).r) + t.y * (s.x * textureLod(tRise, vec2(u.x, v.y), 0.0).r + t.x * textureLod(tRise, vec2(v.x, v.y), 0.0).r); }
`;
// The same rules and the same curve for whoever asks where the ground lies (iceplant.js)
export const asked = place => [ruleOf(place) + sayOf(place), LIE];
const vertOf = ({ box: { w, h }, kinds }) => /* glsl */`
uniform highp sampler2D tRise; uniform sampler2D tNear; uniform vec4 uEye; uniform float uReach[${LEVELS}];${kinds ? ' uniform float uFilm;' : ''}
#ifndef SHADOW
out vec3 vBase, vAt;
#endif
${LIE}void main() {
  int n = int(listed() & 0xFFFFFu), l = n >> 16; float s = ${FINE}.0 * float(1 << l), c = s / ${CELLS}.0; ivec2 v = ivec2(gl_VertexID % ${CELLS + 1}, gl_VertexID / ${CELLS + 1}); vec2 p = WEST + vec2(n & 511, n >> 9 & 127) * s + vec2(v) * c;
  float y = texelFetch(tRise, clamp(ivec2(p - WEST), ivec2(0), ivec2(${w - 1}, ${h - 1})), 0).r, close = textureLod(tNear, (p - WEST) / WIDE, 0.0).r * 2.55, r = uReach[l] * uEye.w, m = l == ${LEVELS - 1} ? 0.0 : sat((distance(vec3(p.x, y, p.y), uEye.xyz) / close - 0.72 * r) / (0.28 * r)); if (m > 0.0) p -= vec2(v & 1) * c * m; y = lie(p); c *= 1.0 + m;
  vec2 uv = (p - WEST) / WIDE; vec3 b = vec3(p.x, y, p.y), N = upright(textureLod(tSkin, uv, 2.0)); float e = textureLod(tEdge, uv, 0.0).r * 31.75; Say o = Say(0.0, 0.0, 0.0, 0.0, vec2(0.5)); vec3 cover = textureLod(tCover, uv, 0.5).rgb, S = upright(textureLod(tSkin, uv, 1.5));${kinds ? ' gAt = p;' : ''} vec4 k = kinds(y, S, cover, spit(p)); k.xyz *= smoothstep(0.0, 7.0, e);
  vec3 D = normalize(N + vec3(0.0, 1.5 * k.z, 0.0)), bend = folds(b - MID), at = b + D * broad(b - MID, bend, k, grassy(y, S, cover), c * 1.6, o); if (o.block > 0.0) { k.x = 1.0; k.yw = vec2(0.0); } vec3 g = at${kinds ? '; if (uFilm > 0.5) g += ' : ' + '}D * fine(at - MID, bend, k, c * 2.4, o); if (e < 0.0) g.y -= 0.06 - 0.5 * e + 0.02 * e * e;
#ifndef SHADOW
  vBase = b; vAt = at;
#endif
  emit(g, g, N);
}`;
const birdsOf = ({ perch }) => `const vec4 PERCH[3] = vec4[3](${perch.map(p => `vec4(${p.map(v => v.toFixed(2)).join(', ')})`).join(', ')});`;
// Live, a place with ledges asks its rules once for each pixel and takes the slope from the pixels beside it; a recording (uFilm) asks three times, which is smoother and costs three times as much.
const ONCE = /* glsl */`
uniform float uFilm, uPlant; vec3 tilted(vec3 N, float h, vec3 dx, vec3 dy) { vec3 a = cross(dy, N), b = cross(N, dx); float det = dot(dx, a); vec3 g = sign(det) * (dFdx(h) * a + dFdy(h) * b); return normalize(max(abs(det), 1e-9) * N - g); }
`;
const fragOf = ({ tint: C, kinds, skin }) => /* glsl */`${kinds ? ONCE : ''}
in vec3 vBase, vAt; uniform float uShow;
void main() {
  if (uShow < 0.999 && ign(gl_FragCoord.xy, uFrameNo) >= uShow) discard;
  vec2 uv = (vBase.xz - WEST) / WIDE; vec3 q = vBase - MID, dx = dFdx(vBase), dy = dFdy(vBase); float px = clamp(pow(dot(dx, dx) * dot(dy, dy), 0.25), 0.002, 30.0), c = px * ${kinds ? '(uFilm > 0.5 ? 0.8 : 1.5)' : '0.8'}, e = texture(tEdge, uv).r * 31.75;${kinds ? ' bool film = uFilm > 0.5; int turns = film ? uThree : 1;' : ''}
  vec3 N = upright(texture(tSkin, uv)), S = upright(textureLod(tSkin, uv, max(1.5, log2(px)))); vec3 cover = texture(tCover, uv).rgb; float bare = spit(vBase.xz);${kinds ? ' gAt = vBase.xz; float leafy = 0.0;' : ''} vec4 k = kinds(vBase.y, S, cover, bare); k.xyz *= smoothstep(0.0, 7.0, e);
  vec3 T = normalize(vec3(N.y, -N.x, 0.0)), B = cross(N, T), h = vec3(0), bend = folds(q); float E = max(0.03, px * 0.7), dry = grassy(vBase.y, S, cover); Say o = Say(0.0, 0.0, 0.0, 0.0, vec2(0.5)), no = o; for (int i = 0; i < ${kinds ? 'turns' : 'uThree'}; i++) { h[i] = broad(i == 0 ? q : q + (i == 1 ? T : B) * E, bend, k, dry, c, no); if (i == 0) o = no;${kinds ? ' if (i == 0) leafy = gLeaf;' : ''} }${kinds ? ' gLeaf = leafy;' : ''} if (o.block > 0.0) { k.x = 1.0; k.yw = vec2(0.0); o.hue.y = o.block; } float d = h.x; vec3 n = ${kinds ? 'film ? ' : ''}normalize(N - (T * (h.y - d) + B * (h.z - d)) / E)${kinds ? ' : tilted(N, d, dx, dy)' : ''}, p = vAt - MID;
  if (c < 0.7) { T = normalize(vec3(n.y, -n.x, 0.0)); B = cross(n, T); E = max(0.004, px * 0.7); no = o; for (int i = 0; i < ${kinds ? 'turns' : 'uThree'}; i++) { h[i] = fine(i == 0 ? p : p + (i == 1 ? T : B) * E, bend, k, c, no); if (i == 0) o = no; } d += h.x; n = ${kinds ? 'film ? ' : ''}normalize(n - (T * (h.y - h.x) + B * (h.z - h.x)) / E)${kinds ? ' : tilted(n, h.x, dx, dy)' : ''}; }
${skin ? skin(C) + '#if 0\n' : ''}  vec3 w = bedded(p + bend); float t = w.x, l = w.y + 0.55 * w.z;
  /* chert red and brown, greenstone between it in bands that follow the beds, every block a little lighter or darker than the next; where a face lies flatter, dust and earth have settled; streaks of rust run down the slope */
  float band = 0.55 * beds(vec2(t * 0.085, l * 0.011), 0.35) + 0.45 * beds(vec2(t * 0.31 + 5.0, l * 0.03), 0.25), tone = exp2((cover.r - 0.5) * 1.5), by = mix(0.5, beds(vec2(t * 1.1, l * 0.1), 0.15), on(0.9, c)), run = n3(vec3(q.x, q.y * 0.06, q.z) * 0.42 + 9.0), low = clamp(0.5 + d / 2.2, 0.0, 1.0); by = mix(by, beds(vec2(t * 3.3, l * 0.5), 0.2), 0.45 * on(0.30, c)); if (c < 0.1) by = mix(by, beds(vec2(t * 9.0, l * 0.9), 0.12), 0.5 * on(0.11, c)); /* ribbons: hard layers as wide as a hand, dark seams of shale between them */
  vec3 stone = mix(mix(${v3(C.a[0])}, ${v3(C.a[1])}, by), mix(${v3(C.b[0])}, ${v3(C.b[1])}, by), smoothstep(0.30, 0.50, band + 0.35 * (cover.g - 0.45))); stone = mix(stone, ${v3(C.worn)}, 0.60 * smoothstep(0.40, 0.75, n3(q * 0.16 + 7.0) * 0.5 + 0.55 * cover.g)); stone *= exp2(0.75 * (o.hue.x - 0.5) + 1.0 * (o.hue.y - 0.5)) * (0.84 + 0.32 * n3(p * 0.9 + 3.0));
  stone = mix(stone, ${v3(C.rust)}, 0.55 * smoothstep(0.60, 0.80, run) * smoothstep(0.35, 0.65, cover.g)); if (bare > 0.0) stone = mix(stone, mix(vec3(0.118, 0.052, 0.024), vec3(0.190, 0.086, 0.036), by), 0.75 * bare * smoothstep(0.38, 0.62, n3(q * 0.23 + 3.0) * 0.7 + 0.45 * (cover.g - 0.35)));
  /* lichen and mineral crusts, weathered skin */
  { float g = (n3(p * 2.9 + 40.0) - 0.5) * on(0.35, c) + 0.8 * (n3(p * 8.3 + 11.0) - 0.5) * on(0.12, c) + 0.6 * (n3(p * 25.0) - 0.5) * on(0.04, c); stone *= exp2(1.1 * g); stone = mix(stone, ${v3(C.lichen)}, 0.55 * smoothstep(0.64, 0.80, n3(p * 1.7 + 60.0) * 0.6 + 0.4 * n3(p * 6.1)) * smoothstep(8.0, 20.0, vAt.y)); }
  vec3 earth = mix(${v3(C.earth[0])}, ${v3(C.earth[1])}, smoothstep(0.5, 0.9, cover.g)) * (0.70 + 0.34 * n3(p * 0.9) + 0.26 * n3(p * 3.1)); if (o.stone > 0.0) earth = mix(earth, mix(${v3(C.rubble[0])}, ${v3(C.rubble[1])}, smoothstep(0.35, 0.65, o.stone)) * (0.55 + 0.9 * fract(o.stone * 5.3)), 0.75);
  float dust = smoothstep(0.62, 0.86, n.y) * smoothstep(0.0, 0.3, low); vec3 col = mix(earth, mix(stone * (0.66 + 0.50 * low), earth, 0.6 * dust), k.x) * tone, pebbles = mix(${v3(C.beach[0])}, ${v3(C.beach[1])}, o.stone > 0.0 ? fract(o.stone * 7.9) : n3(p * 4.3)) * (0.7 + 0.6 * n3(p * 0.6)); col = mix(col, pebbles, k.w);
  /* white where birds sit: on top and in runs below it */
  for (int i = 0; i < uThree; i++) { vec4 P = PERCH[i]; float a = smoothstep(P.z, P.z * 0.45, distance(vAt.xz, P.xy)) * smoothstep(P.w, P.w + 2.0, vAt.y); if (a > 0.0) { float white = smoothstep(0.50, 0.66, a * 0.30 + 0.34 * smoothstep(0.2, 0.9, n.y) + 0.55 * (n3(vec3(q.x * 1.7, q.y * 0.28, q.z * 1.7)) * 0.65 + n3(vec3(q.x * 6.0, q.y * 1.1, q.z * 6.0)) * 0.35) - 0.12); col = mix(col, vec3(0.34, 0.33, 0.29) * (0.8 + 0.4 * n3(p * 3.0)), 0.85 * white * a); } }
  /* just over the sea the rock is black with weed and lichen, and wet where the swell reaches */
  float y = vAt.y + 1.6 * (n3(p * 0.31) - 0.5) * (1.0 - 0.7 * k.w), wet = smoothstep(mix(${SEA + 1.5}, ${SEA + 0.75}, k.w), mix(${SEA + 0.6}, ${SEA + 0.25}, k.w), y); col *= mix(1.0, 0.42, smoothstep(${C.hem[0].toFixed(1)}, ${C.hem[1].toFixed(1)}, y) * (1.0 - k.w)) * mix(1.0, 0.45, wet); float rough = mix(0.93, 0.62, wet), ao = mix(1.0, 0.74 + 0.26 * low, k.x), leaf = step(0.001, o.bush) * step(0.35, k.z);
  /* under the bushes lie shade, twigs and dry leaves; from so far away that no bush is drawn any more this is the brush itself */
  if (leaf > 0.5) { float away = smoothstep(900.0, 1300.0, length(vWorld - uCam)), s = n3(q * 0.13 + 21.0) + 0.45 * (fract(o.bush * 7.13) - 0.5); vec3 green = mix(vec3(0.036, 0.042, 0.026), vec3(0.062, 0.066, 0.046), smoothstep(0.35, 0.60, s)), litter = mix(vec3(0.062, 0.051, 0.032), vec3(0.172, 0.139, 0.085), smoothstep(0.28, 0.62, n3(p * 1.3) * 0.5 + n3(p * 7.0) * 0.5)); /* straw of summer between the bushes */ writeG(mix(litter, green * 1.5, max(away, 0.55 * smoothstep(0.44, 0.66, n3(p * 0.9 + 13.0)))) * (0.7 + 0.6 * n3(p * 2.7)) * tone, n, 0.9, away > 0.5 ? 0.5 : 0.0, away > 0.5 ? ${FLAG.FOLIAGE}.0 : 0.0, 0.10 * away, 0.58 + 0.42 * smoothstep(0.05, 0.6, d)); return; }
  if (o.tuft > 0.001 && k.y > 0.3) { col = mix(vec3(0.122, 0.099, 0.057), vec3(0.082, 0.070, 0.042), fract(o.tuft * 9.7)) * (0.75 + 0.5 * n3(p * 6.0)) * tone; ao = 1.0; }
  writeG(col, n, rough, 0.0, 0.0, 0.0, ao);
${skin ? '#endif\n' : ''}}`;
// head: what has to stand at the very top of the corner program (batch.js).
export function cliffMaterial(engine, place, { uniforms, head }) { const RULE = ruleOf(place), SAY = sayOf(place), VERT = vertOf(place), BIRDS = birdsOf(place), FRAG = fragOf(place), m = gMaterial({ name: place.name === 'marin' ? 'cliff' : 'cliff-' + place.name, defines: { NOISE: 1 }, uniforms: { ...uniforms, tNoise, uEight: { value: 8 }, uThree: { value: 3 } }, vert: RULE + SAY + VERT, frag: RULE + SAY + BIRDS + FRAG }); for (const x of [m.main, m.shadow]) x.vertexShader = head + x.vertexShader; return m; }
