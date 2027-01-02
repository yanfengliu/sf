// The swell as a function of time and place, for the sea itself (look.js) and for the spray it throws up (spray.js). Nothing is stored: a film can ask for any moment.
// A crest reaches a place when the table of arrival times says so (tools/bake/yards/breakers.mjs), a little earlier or later and a little higher or lower on every stretch of the coast. It gets steeper as the water gets shallower, breaks where it is higher than about four fifths of the depth, and runs on as a wall of foam half as high as the water is deep. On rock it piles up and falls back, on sand it runs up as a thin sheet.
import * as THREE from 'three';
import { SEA } from '../../water.js';

export const ROWS = 64, WIDE = 512; // so many waves until they repeat (eleven minutes); places along the coast
const { min, max, sin, floor, sqrt } = Math, num = v => v.toFixed(4), part = v => v.toFixed(9);
const hash = (x, y) => { const s = sin(x * 127.1 + y * 311.7) * 43758.5453; return s - floor(s); }, soft = t => t * t * (3 - 2 * t);
const noise = (x, y) => { const i = floor(x), k = floor(y), u = soft(x - i), v = soft(y - k); return (hash(i, k) * (1 - u) + hash(i + 1, k) * u) * (1 - v) + (hash(i, k + 1) * (1 - u) + hash(i + 1, k + 1) * u) * v; };
// What sets one wave apart from the next, and one stretch of it from its neighbour. s: metres along the coast. -> seconds it comes late, its height as a share of an ordinary one, how far its lip is thrown, chance
export const crestOf = (n, s) => { const set = 0.62 + 0.72 * noise(n * 0.34 + 0.2, 5.5); return [2.4 * (hash(n, 1.7) - 0.5) + 2.6 * (noise(s / 210 + 3, n * 7.31) - 0.5) + 1.25 * (noise(s / 64 + 9, n * 3.17) - 0.5) + 0.5 * (noise(s / 17 + 2, n * 5.3) - 0.5), set * (0.52 + 0.62 * noise(s / 128 + n * 3.7, n * 5.1) + 0.30 * noise(s / 39 + n * 1.9, n * 2.3) + 0.14 * noise(s / 11, n * 4.7)), soft(min(1, max(0, (noise(s / 27, n * 2.9) - 0.30) / 0.42))), noise(s / 6, n * 9.1)]; };
export function crestTable(at) {
  const a = new Float32Array(ROWS * WIDE * 4); for (let n = 0; n < ROWS; n++) for (let i = 0; i < WIDE; i++) a.set(crestOf(n, (i + 0.5) / WIDE * at.box.h), (n * WIDE + i) * 4);
  const t = new THREE.DataTexture(a, WIDE, ROWS, THREE.RGBAFormat, THREE.FloatType); t.minFilter = t.magFilter = THREE.LinearFilter; t.needsUpdate = true; return t;
}
// The same in the shaders. f: what the tables say about a place: seconds a crest needs to get there, depth of the calm water (below nothing: height of dry ground), how much of the swell gets there, metres to the nearest dry ground
export const SWELL = at => /* glsl */`
uniform highp sampler2D tWhen, tCrest; uniform sampler2D tShore; uniform vec4 uBeat; // seconds now and a picture ago, how far the swell has come up since this was switched on (0...1)
const vec4 BOX = vec4(${num(at.box.x0)}, ${num(at.box.z0)}, ${part(1 / at.box.w)}, ${part(1 / at.box.h)}); const float PER = ${num(at.period)}, HIGH = ${num(at.high)}, FAR = ${num(at.depth)}, LONG = ${num(at.box.h)};
vec4 field(vec2 p) { // four looks between the numbers of the table make a surface without kinks
  vec2 size = vec2(textureSize(tWhen, 0)), u = (p - BOX.xy) * BOX.zw * size - 0.5, i = floor(u), f = u - i, g = f * f, h = g * f, a = (1.0 - f) * (1.0 - f) * (1.0 - f) / 6.0, b = (3.0 * h - 6.0 * g + 4.0) / 6.0, c = (-3.0 * h + 3.0 * g + 3.0 * f + 1.0) / 6.0, d = h / 6.0, A = a + b, C = c + d, x = (i - 0.5 + b / A) / size, y = (i + 1.5 + d / C) / size;
  return (textureLod(tWhen, vec2(x.x, x.y), 0.0) * A.x + textureLod(tWhen, vec2(y.x, x.y), 0.0) * C.x) * A.y + (textureLod(tWhen, vec2(x.x, y.y), 0.0) * A.x + textureLod(tWhen, vec2(y.x, y.y), 0.0) * C.x) * C.y; }
float speedAt(float h) { return sqrt(9.81 * h) * (1.0 - 0.0037 * h); }
vec4 crest(float n, float s) { return textureLod(tCrest, vec2(s / LONG, (mod(n, ${ROWS}.0) + 0.5) / ${ROWS}.0), 0.0); }
struct Wave { float t, d, H, b, c; vec2 L; vec4 k; }; // seconds and metres since its crest went by, height, how far broken, speed, length of its face and of its back; its line of the table
Wave waveAt(float n, vec4 f, float s, float now) {
  Wave w; w.k = crest(n, s); float h = max(f.y, 0.4), S = HIGH * w.k.y * f.z * uBeat.z * sqrt(sqrt(FAR / h)), o = S / (0.78 * h); w.t = now - n * PER - w.k.x - f.x; w.c = speedAt(h); w.d = w.t * w.c; w.b = smoothstep(0.90, 1.16, o);
  w.H = mix(S, min(S, 0.50 * h + 0.10), w.b) * smoothstep(-0.25, 0.7, f.y) + 1e-3; float L = clamp(h * sqrt(h / (0.75 * w.H)), 1.5, 24.0), q = smoothstep(0.60, 1.0, o); w.L = vec2(mix(L * (1.0 - 0.72 * q), 0.40 + 0.55 * w.H, w.b), mix(L * (1.0 + 0.3 * q), 3.0 + 4.2 * w.H, w.b)); return w; }
float hump(float u) { float k = exp(-abs(u)); k = 2.0 * k / (1.0 + k * k); return k * k; }
/* how high a wave stands at the foot of a rock so long after it hit it, as a share of its height there */
float pile(float t) { return t < 0.0 ? exp(-t * t / 0.16) : 1.25 * exp(-t / 1.5) - 0.25 * exp(-(t - 4.2) * (t - 4.2) / 4.5); }
/* and how far up the sand it has run */
float climb(float t) { return t < 0.0 ? 0.0 : t < 2.8 ? sin(1.5708 * t / 2.8) : t < 9.0 ? pow(cos(1.5708 * (t - 2.8) / 6.2), 2.0) : 0.0; }
`;
// How high a wave stands in the open just before the shore, for those who only need it there (spray)
export const clockOf = (at, time, shift) => { const turn = ROWS * at.period, t = (time + shift) % turn; return t < 0 ? t + turn : t; };
export { SEA };
