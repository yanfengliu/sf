// The shape of the fog in a film (film.js), for all its shaders: how thick it is at a place.
// A smooth bed (BED, drawn anew for every picture, a number every 24 metres) says how high the layer stands, how dense and how torn it is, and where its air came from (flow.js). On it grow heads of five sizes from a block of cloud (noise.js), 110 metres wide down to a hand's breadth close to the lens, which ride on the stream and rise a little. Where the layer is torn the threads of the block eat its edge away.
import { MAP } from './flow.js';
import { GG, LG, TL, STRUTS } from '../../world/assets/landmarks/bridge/plan.js';

const f = (v, n = 2) => v.toFixed(n), turn = (y, x) => { const c = Math.cos(y), s = Math.sin(y), a = Math.cos(x), b = Math.sin(x); return `mat3(${[c, 0, -s, s * b, a, c * b, s * a, -b, c * a].map(v => v.toFixed(5)).join(', ')})`; };
export const MARGIN = 27, MEAN = 0.42, THREAD = 0.371; // metres by which heads and veils can stand out of the bed
export const ON_MAP = `uniform vec2 uMapAt; vec2 onMap(vec2 p) { return (p - uMapAt) * vec2(${(1 / (MAP.w * MAP.cell)).toExponential(8)}, ${(1 / (MAP.h * MAP.cell)).toExponential(8)}); }`; // uMapAt: where its corner lies
export const MAPS = /* glsl */`
uniform sampler2D tBed, tWarp, tRoof; uniform highp sampler3D tBlock; uniform vec4 uFilm; // seconds from the middle of the shot, width of a pixel one metre away, how thick it is at most (per metre), how far it reaches behind the ocean
${ON_MAP}
float level(float size, float w) { return log2(max(w * 128.0 / size, 1.0)); } // of the block, w: metres to average over
`;
export const SHAPE = MAPS + /* glsl */`
const mat3 T1 = ${turn(0.5, 0.35)}, T2 = ${turn(1.9, -0.45)}, T3 = ${turn(2.7, 0.6)}, T4 = ${turn(0.9, 0.2)};
const vec2 ALONG = vec2(${f(-GG.uz, 5)}, ${f(GG.ux, 5)}); // across the bridge, to the east
// The towers stand in the stream: before them the fog piles up, behind them it is torn open and rolls in two rows of eddies. -> metres by which the layer is higher here; push: how far its pieces are turned
float tower(vec2 p, vec2 at, inout vec2 push) { p -= at; float s = dot(p, ALONG), n = dot(p, vec2(-ALONG.y, ALONG.x)); if (s < -70.0 || s > 420.0 || abs(n) > 90.0) return 0.0;
  float wide = 9.0 + 0.085 * max(s, 0.0), r = s / 62.0 - uFilm.x * 0.16, sway = 0.55 * wide * sin(r * 3.1416) * smoothstep(10.0, 90.0, s), k = exp(-(n - sway) * (n - sway) / (wide * wide)) * smoothstep(4.0, 34.0, s) * exp(-max(s, 0.0) / 190.0);
  push += vec2(-ALONG.y, ALONG.x) * sway * 0.8 * exp(-n * n / (6.0 * wide * wide)) * exp(-max(s, 0.0) / 260.0);
  return 7.0 * exp(-(s + 15.0) * (s + 15.0) / 190.0 - n * n / 260.0) - 15.0 * k; }
// w: metres to average over. B, Q: what the two maps say here. deep: metres below its surface
float fogAt(vec3 p, float w, vec4 B, vec4 Q, out float deep) {
  vec2 push = vec2(0.0); float d = B.x - p.y + tower(p.xz, vec2(${f(GG.X(LG, 0))}, ${f(GG.Z(LG, 0))}), push) + tower(p.xz, vec2(${f(GG.x)}, ${f(GG.z)}), push); deep = d + ${f(MARGIN)}; if (deep < 0.0) { deep = d; return 0.0; }
  vec3 m = vec3(p.x + Q.x + push.x, p.y * 1.25 - uFilm.x * 0.45, p.z + Q.y + push.y), s = vec3(p.x + Q.z + push.x, p.y * 1.25 - uFilm.x * 0.6, p.z + Q.w + push.y);
  float a = textureLod(tBlock, T1 * m / 430.0, level(430.0, w)).r - ${f(MEAN)}; deep = d + 30.0 * a; if (deep < -11.0) return 0.0;
  vec4 e = textureLod(tBlock, T2 * s / 118.0, level(118.0, w)); deep += 12.0 * (e.r - ${f(MEAN)}); if (deep < -4.0 - 5.0 * B.z) return 0.0;
  if (deep < 30.0) { deep += 4.5 * (textureLod(tBlock, T3 * s / 36.0, level(36.0, w)).r - ${f(MEAN)}); if (w < 3.0) deep += 3.2 * smoothstep(3.0, 1.5, w) * (textureLod(tBlock, T1 * s.zxy / 11.0, level(11.0, w)).r - ${f(MEAN)}); if (w < 0.6) deep += 1.3 * smoothstep(0.6, 0.25, w) * (textureLod(tBlock, T2 * s.yzx / 4.3, level(4.3, w)).r - ${f(MEAN)}); }
  // Threads along the wind: where it is torn they are what is left of its edge.
  float g = textureLod(tBlock, T4 * vec3(s.x * 0.42, s.y, s.z) / 74.0, level(74.0, w * 0.7)).g, torn = B.z, soft_ = mix(0.6, 4.0, torn), in_ = deep - torn * 13.0 * (0.62 - g);
  float c = 1.0 - exp(-max(in_, 0.0) / soft_); c *= mix(1.0, 0.45 + 0.9 * g, torn * exp(-max(in_, 0.0) / 30.0)); return c * B.y * smoothstep(-3.0, 9.0, p.y); }
`;
// The shade of the bridge: its towers, 14 metres wide for the evening sun, which looks at them from the side, with their struts, and its roadway. What the sun, half a degree wide, still sends past them.
const S = (s, t) => `vec2(${f(GG.X(s, t))}, ${f(GG.Z(s, t))})`;
export const SHADE = /* glsl */`
uniform sampler2D tHills;
float past(float off, float half_, float r) { return 1.0 - sat((half_ - abs(off)) / (2.0 * r) + 0.5) * min(1.0, half_ / r); }
float bridgeSun(vec3 p, vec3 L) {
  const vec2 N = vec2(${f(GG.ux, 6)}, ${f(GG.uz, 6)}), E = vec2(${f(-GG.uz, 6)}, ${f(GG.ux, 6)}); vec2 q = p.xz - vec2(${f(GG.x, 3)}, ${f(GG.z, 3)}); float s = dot(q, N), t = dot(q, E), ls = dot(L.xz, N), lt = dot(L.xz, E); if (abs(lt) < 0.05) return 1.0; float v = 1.0;
  for (int i = 0; i < 2; i++) { float side = i == 0 ? ${f(TL, 3)} : -${f(TL, 3)}, k = (side - t) / lt; if (k < 1.0) continue; float S = s + ls * k, y = p.y + L.y * k, r = 0.3 + 0.0047 * k, half_ = y < 122.5 ? 6.95 : y < 162.0 ? 5.9 : y < 194.0 ? 4.85 : 3.8; if (y > 224.0 + r) continue; float top = sat((224.0 - y) / (2.0 * r) + 0.5); float a = min(past(S, half_, r), past(S - ${f(LG)}, half_, r)); v = min(v, mix(1.0, a, top)); }
  float k = -t / lt; if (k > 1.0) { float S = s + ls * k, y = p.y + L.y * k, r = 0.3 + 0.0047 * k, road = S < 0.0 ? 74.5 + 0.01 * S : S > ${f(LG)} ? 74.5 - 0.004 * (S - ${f(LG)}) : 77.7 - 3.2 * pow((S - ${f(LG / 2)}) / ${f(LG / 2)}, 2.0); if (S > -345.0 && S < 1630.0) v *= 1.0 - (1.0 - past(y - road + 3.6, 4.4, r)) * 0.62; }
  return v; }
// and over the hills
float hillSun(vec3 p) { vec2 h = textureLod(tHills, onMap(p.xz), 0.0).rg; return smoothstep(-0.5, 0.5, (p.y - h.x) / h.y); }
`;
// The bed of a picture.
export const BED = MAPS + /* glsl */`
uniform sampler2D tBase, tPast; layout(location = 0) out vec4 o; layout(location = 1) out vec4 o1;
float puff(vec2 p, float size, float y) { return textureLod(tBlock, vec3(p.x, y * size, p.y) / size, level(size, 20.0)).r - ${f(MEAN)}; }
float hump(vec2 p, vec2 at, vec2 wide) { p = (p - at) / wide; return exp(-dot(p, p)); }
void main() {
  ivec2 c = ivec2(gl_FragCoord.xy); vec2 p = uMapAt + gl_FragCoord.xy * ${f(MAP.cell)}; vec4 F = texelFetch(tBase, c, 0); vec2 b = p - F.xy * uFilm.x; vec4 D = textureLod(tPast, onMap(b), 0.0); vec2 l = b + D.xy, s = b + D.zw;
  float n0 = textureLod(tBlock, vec3(l.x, 900.0, l.y) / 5200.0, 1.0).b - 0.5, a = puff(mat2(0.9, 0.43, -0.43, 0.9) * l, 2100.0, 0.31), a2 = puff(mat2(0.5, -0.87, 0.87, 0.5) * l, 860.0, 0.62), th = textureLod(tBlock, vec3(l.x * 0.5, 210.0, l.y) / 640.0, 2.0).g;
  float deep = uFilm.w - F.w + n0 * 900.0 + a * 420.0, k = 1.0 - exp(-max(deep, 0.0) / 620.0), edge = max(smoothstep(0.0, 460.0, deep), 0.03 * smoothstep(-420.0, 60.0, deep)); // before the front a veil lies on the water: seen from the shore the bank fades into the sea instead of standing on it
  float top = 30.0 + 74.0 * k + (14.0 + 34.0 * k) * a + (12.0 + 24.0 * k) * a2 + 10.0 * k * puff(mat2(0.3, 0.95, -0.95, 0.3) * l, 330.0, 0.47);
  // What the place does to it: it piles up before the bridge, drops behind it, and in the lee of Lime Point lies a hollow, in which the roadway comes out.
  top += 9.0 * hump(p, vec2(-5520.0, -1900.0), vec2(190.0, 620.0)) - 9.0 * smoothstep(-5330.0, -5000.0, p.x) * smoothstep(-3600.0, -4700.0, p.x) - 27.0 * hump(p, vec2(-5060.0, -2420.0), vec2(330.0, 260.0));
  // The roadway combs it: over the bridge the layer lies lower and is thinner, here more and there less, and there its lamps shine through.
  vec2 q = p - vec2(${f(GG.x)}, ${f(GG.z)}); float t = dot(q, vec2(${f(-GG.uz, 5)}, ${f(GG.ux, 5)})), r = dot(q, vec2(${f(GG.ux, 5)}, ${f(GG.uz, 5)})), comb = exp(-t * t / 6500.0) * smoothstep(-520.0, -160.0, r) * smoothstep(${f(LG + 260)}, ${f(LG - 60)}, r), uneven = puff(vec2(r, 0.4 * t) + 37.0 - vec2(uFilm.x * 2.0, 0.0), 700.0, 0.2); top -= max(9.0 + 26.0 * uneven, 0.0) * comb;
  top += 0.34 * max(F.z - 22.0, 0.0); /* it climbs what it runs against */
  float torn = sat(0.16 + 1.5 * (th - 0.34) + 0.85 * (1.0 - edge) + 0.5 * hump(p, vec2(-5000.0, -2450.0), vec2(420.0, 320.0)) + 0.4 * smoothstep(20.0, 90.0, F.z));
  o = vec4(top, edge * (0.72 + 0.5 * th) * (1.0 - 0.66 * comb), torn, F.z); o1 = vec4(l - p, s - p);
}`;
// The highest bed round about, for lines of sight that are still above it.
export const ROOF = /* glsl */`uniform sampler2D tBed; out vec4 o; void main() { ivec2 c = ivec2(gl_FragCoord.xy), m = textureSize(tBed, 0) - 1; float t = -99.0; for (int j = -1; j < 2; j++) for (int i = -1; i < 2; i++) { vec4 b = texelFetch(tBed, clamp(c + ivec2(i, j), ivec2(0), m), 0); t = max(t, b.y > 0.004 ? b.x : -99.0); } o = vec4(t); }`;
