// Steam over filter, mug and spout. No sheets that turn to the camera: a block of air through which every ray goes step by step and gathers what the droplets send its way (FRAG).
// How much steam there is in a spot is found by following the air back down to where it rose from the coffee. That way is worked out anew for every moment, cell by cell (FILL), and only the place it leads to is kept: the threads and veils are drawn there, on the coffee, so they stay fine however coarse the cells are, and the eddies on the way fold them. The same second always gives the same cloud.
import { COMMON, GAIN } from '../../../engine/common.js';
import { VIEW } from '../../../engine/renderer.js';
import { MUG } from './set.js';
import { NEAR, PROBED, num } from './near.js';

// The block, in the frame of the set, and into how many cells it is cut: [for the way of the air, for the sun]. Its slices lie flat, one above the other; in the picture they stand side by side, ACROSS in a row.
export const BOX = [-0.215, -0.150, -0.165, 0.125, 0.300, 0.125], ACROSS = 14, FULL = [[168, 224, 144], [36, 48, 30]], QUICK = [[72, 96, 60], [20, 28, 16]];
const HEAD = /* glsl */`
uniform ivec3 uCells, uCellsS; const vec3 B0 = vec3(${BOX.slice(0, 3).map(num).join(', ')}), B1 = vec3(${BOX.slice(3).map(num).join(', ')});
const float U0 = 0.075, U1 = 0.42, U2 = 0.004; // how fast the air rises at height k: U0 + U1 sqrt(k + U2)
float ageOf(float h) { float a = sqrt(max(h, 0.0) + U2), b = sqrt(U2), q = U0 / U1; return 2.0 / U1 * (a - b - q * log((q + a) / (q + b))); }
// The columns of air the steam stays in: over the filter and over the mug. Towards their edge it is gone, so nothing is ever cut off. Beyond x = -0.078 all steam is the mug's.
const vec3 COL0 = vec3(0.008, 0.0, 0.086), COL1 = vec3(${num(MUG.x)}, ${num(MUG.z)}, 0.058);
float within(vec2 p, vec3 c) { return 1.0 - smoothstep(0.62, 0.97, length(p - c.xy) / c.z); }
vec3 cellAt(ivec3 n, out int y) { ivec2 c = ivec2(gl_FragCoord.xy); y = c.y / n.z * ${ACROSS} + c.x / n.x; return mix(B0, B1, (vec3(float(c.x % n.x), float(y), float(c.y % n.z)) + 0.5) / vec3(n)); }
`;
export const FILL = NEAR + HEAD + /* glsl */`
out vec4 o; uniform vec4 uSource[3]; uniform float uClock;
// Chance numbers as in vnoise(), and which way they rise.
vec2 slopes(vec2 p) { vec2 i = floor(p), f = p - i, u = f * f * (3.0 - 2.0 * f), du = 6.0 * f * (1.0 - f); vec4 c = texelFetch(tNoise, ivec2(i) & 255, 0); float b = c.y - c.x, d = c.z - c.x, e = c.x - c.y - c.z + c.w; return du * vec2(b + e * u.y, d + e * u.x); }
// The air's way across at height h: two sizes of eddies, carried upwards and past each other. Quiet close to the coffee. The small ones are weak: eddies that knead the air hard leave no threads, only a jumble finer than the cells.
vec2 swirl(vec2 q, float h, float t) { vec2 a = slopes(q * 15.0 + vec2(3.1, 7.7) + vec2(0.8, 0.6) * (h * 14.0 - t * 1.7)), b = slopes(q * 31.0 + vec2(41.3, 19.2) + vec2(-0.55, 0.83) * (h * 27.0 - t * 4.1)); return (vec2(a.y, -a.x) * 0.100 + vec2(b.y, -b.x) * 0.036) * smoothstep(0.0, 0.045, h); }
vec2 down(vec3 p, vec4 s, float phase) { float h = p.y - s.y; vec2 q = p.xz - s.xz; if (h <= 0.0) return q; const float N = 30.0; float g = sqrt(h), t = uClock + phase; /* short steps near the coffee, longer ones above */ for (float n = N; n > 0.5; n--) { float k1 = g * n / N, k0 = g * (n - 1.0) / N, dy = k1 * k1 - k0 * k0, k = (k1 * k1 + k0 * k0) * 0.5, up = U0 + U1 * sqrt(k + U2); q -= swirl(q + s.xz + phase, k, t) * dy / up; q *= 1.0 + dy * 4.2; /* warm air draws together as it gets faster */ t -= dy / up; } return q; }
void main() { int y; vec3 p = cellAt(uCells, y); o = vec4(9.0); if (y >= uCells.y) return; bool mug = p.x < -0.078; if (length(p.xz - (mug ? COL1.xy : COL0.xy)) > (mug ? COL1.z : COL0.z) + 0.006) return; o = vec4(down(p, uSource[0], 0.0), down(p, uSource[mug ? 1 : 2], mug ? 37.0 : 74.0)); }`;
// How much of the sun reaches the air there.
export const LIT = NEAR + HEAD + /* glsl */`
out vec4 o; void main() { int y; vec3 p = cellAt(uCellsS, y); o = vec4(0.0); if (y >= uCellsS.y) return; o = vec4(uLightDir.y > -0.01 ? sunShadow(uTurn * p + uAt, uLightDir, uLightDir, fract(gl_FragCoord.x * 0.754877 + gl_FragCoord.y * 0.569840)) : 0.0); }`;

export const VERT = /* glsl */`precision highp float; in vec3 position; uniform mat4 uClip; out vec3 vP; void main() { vP = vec3(position.x < 0.0 ? ${num(BOX[0])} : ${num(BOX[3])}, position.y < 0.0 ? ${num(BOX[1])} : ${num(BOX[4])}, position.z < 0.0 ? ${num(BOX[2])} : ${num(BOX[5])}); gl_Position = uClip * vec4(vP, 1.0); }`;
export const FRAG = COMMON + GAIN + VIEW + NEAR + HEAD + /* glsl */`
in vec3 vP; out vec4 o; uniform sampler2D tWay, tLit; uniform float uFade, uThick, uClock; uniform vec4 uSource[3]; uniform vec3 uHeat; uniform int uSteps;
${PROBED}
vec4 pick(sampler2D t, ivec3 n, vec3 p) { vec3 g = clamp((p - B0) / (B1 - B0), 0.0, 1.0) * vec3(n) - 0.5; float y = clamp(g.y, 0.0, float(n.y) - 1.001), y0 = floor(y); vec2 s = clamp(g.xz, vec2(0.0), vec2(n.xz) - 1.0) + 0.5, R = vec2(textureSize(t, 0)); int a = int(y0), b = a + 1;
  return mix(textureLod(t, (vec2(ivec2(a % ${ACROSS} * n.x, a / ${ACROSS} * n.z)) + s) / R, 0.0), textureLod(t, (vec2(ivec2(b % ${ACROSS} * n.x, b / ${ACROSS} * n.z)) + s) / R, 0.0), y - y0); }
float forward(float c, float g) { return (1.0 - g * g) / (12.566371 * pow(1.0 + g * g - 2.0 * g * c, 1.5)); }
// What rises from the coffee: a breath everywhere, and veils along lines that wander and change as time goes on. q: where on the coffee, R: how wide it is, te: when it rose, h: how high it is now
// soft: how far apart the spots are at which the cloud is asked, in metres. Threads finer than that would only be noise, so they get wider and paler instead.
float rise(vec2 q, float R, float te, float h, float s, float soft) {
  float r = length(q) / R; if (r > 1.0 || h <= 0.0) return 0.0; q *= s; float a = vnoise(q * 52.0 + vec2(4.3, 2.4) * te) + vnoise(q * 60.0 - vec2(3.2, 4.4) * te + 17.0), b = vnoise(q * 118.0 + vec2(-7.4, 5.1) * te + 40.0) + vnoise(q * 131.0 + vec2(6.6, -6.9) * te + 71.0), p = smoothstep(0.62, 1.30, vnoise(q * 24.0 + vec2(1.1, -0.7) * te + 5.0) + vnoise(vec2(te * 4.7 + s, q.x * 17.0 + q.y * 11.0)));
  soft *= s * (1.0 + 7.0 * h); /* and the air has been drawn out on its way up */ float ka = clamp(0.018 / soft, 1.6, 5.5), kb = clamp(0.0083 / soft, 1.2, 4.0), v = sat(1.0 - abs(a - 1.0) * ka), w = sat(1.0 - abs(b - 1.0) * kb); v *= v * ka / 5.5; w *= w * kb / 4.0; return (1.0 - smoothstep(0.45, 1.0, r)) * (0.035 + 0.075 * p + (0.50 * v + 0.65 * v * sqrt(w) + 0.30 * w) * (0.12 + 0.88 * p)) * smoothstep(0.0, 0.005, h) * exp(-h / 0.115) * (1.0 - smoothstep(0.22, 0.295, h)); }
void span(vec2 c, float r, vec3 d, inout vec2 s) { vec2 m = uEye.xz - c; float a = max(dot(d.xz, d.xz), 1e-7), b = dot(m, d.xz), h = b * b - a * (dot(m, m) - r * r); if (h > 0.0) { h = sqrt(h); s = vec2(min(s.x, (-b - h) / a), max(s.y, (-b + h) / a)); } }
void main() {
  vec3 d = normalize(vP - uEye), i = 1.0 / d, a = (B0 - uEye) * i, b = (B1 - uEye) * i, lo = min(a, b), hi = max(a, b); vec2 s = vec2(1e3, -1e3); span(COL0.xy, COL0.z, d, s); span(COL1.xy, COL1.z, d, s); s = vec2(max(max(s.x, max(lo.x, max(lo.y, lo.z))), 0.0), min(s.y, min(hi.x, min(hi.y, hi.z)))); vec2 uv = gl_FragCoord.xy / uRes; float z = texelFetch(tDepth, ivec2(gl_FragCoord.xy), 0).r; if (z > 0.0) s.y = min(s.y, linZ(z) * length(rayAt(uv))); if (s.y <= s.x) discard;
  float ds = (s.y - s.x) / float(uSteps), soft = max(ds, 0.6 * (B1.x - B0.x) / float(uCells.x)), T = 1.0, c = dot(d, uSunL), ph = 0.70 * forward(c, 0.78) + 0.30 * forward(c, 0.15), l = s.x + ds * ign(gl_FragCoord.xy, uFrame); vec3 L = vec3(0.0), sun = uSunCol * ph, amb = found(1).rgb * 0.55 + found(0).rgb * 0.15;
  for (int n = 0; n < uSteps; n++) { vec3 p = uEye + d * l; l += ds; bool mug = p.x < -0.078; float in1 = within(p.xz, mug ? COL1 : COL0); if (in1 <= 0.0) continue; vec4 q = pick(tWay, uCells, p), S = uSource[mug ? 1 : 2]; float h0 = p.y - uSource[0].y, h1 = p.y - S.y, m = in1 * ((mug ? 0.0 : uHeat.x * rise(q.xy, uSource[0].w, uClock - ageOf(h0), h0, 1.0, soft)) + (mug ? uHeat.y : uHeat.z) * rise(q.zw, S.w, uClock - ageOf(h1), h1, mug ? 1.2 : 4.5, soft));
    if (m > 1e-4) { float k = 1.0 - exp(-m * uThick * ds); L += T * k * (sun * pick(tLit, uCellsS, p).r + amb); T *= 1.0 - k; } }
  o = vec4(L * uGain * uFade, mix(1.0, T, uFade)); }`;
