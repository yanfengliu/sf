// What a thing sees of its surroundings when one looks at it from a hand's breadth: the light of the room (../light.js), the sun with its finest shadows (engine/macro.js), and the other things on the same table, which stand too close to be left out of a mirror.
// Everything here is reckoned in the frame of the set (set.js): metres from the middle of the filter's rim, y up, -z ahead of whoever pours.
import { FINE } from '../../../engine/macro.js';
import { INDOORS } from '../light.js';
import { DOWN, MUG, SLOPE, TIP } from './set.js';

export const num = v => (Number.isInteger(v) ? v + '.0' : String(+v.toPrecision(9)));
// uSlot: line of the room in the tables of light. uTurn, uAt: from the frame of the set to the city. uEye: the lens, uSunL: the way to the sun, both in the frame of the set. uPot: the kettle's body as a ball. uPool: the coffee in the filter: level, radius there, how far the grounds are heaped, how strongly water runs in. uHit: where it runs in (x, z). uTop: the table's edges x0, x1, z0, z1.
// tProbe: what has been found out once for this moment (PROBE): 0 light on the table's top, 1 light into the filter from above, 2 share of the sun that reaches the stream, the rim, the table, the kettle
export const NEAR = INDOORS + FINE + /* glsl */`
uniform int uSlot; uniform mat3 uTurn; uniform vec3 uAt, uEye, uSunL, uSunCol, uLightDir; uniform vec4 uPot, uPool, uTop; uniform vec2 uHit;
vec3 planOf(vec3 v) { vec4 a = rT(uSlot, 1); v = uTurn * v; return vec3(dot(v.xz, a.xy), v.y, dot(v.xz, a.zw)); }
vec3 roomAt(vec3 p) { vec4 a = rT(uSlot, 1); vec3 w = uTurn * p + (uAt - rT(uSlot, 0).xyz); return vec3(dot(w.xz, a.xy), w.y, dot(w.xz, a.zw)); }
vec3 lightAt(vec3 p, vec3 n) { vec3 P = roomAt(p), m = planOf(n); return windows(uSlot, int(rT(uSlot, 3).a + 0.5), P, m, vec4(1.0)) + lamps(uSlot, int(rT(uSlot, 4).a + 0.5), P, m, vec2(1.0)) + air(uSlot, P, m, rT(uSlot, 2), rT(uSlot, 0).w); }
// Share of the light on a surface facing n that a ball leaves.
float past(vec3 p, vec3 n, vec4 b) { vec3 d = b.xyz - p; float l2 = dot(d, d), s = min(b.w * b.w / l2, 1.0); return 1.0 - s * sat(dot(n, d) / sqrt(l2) * 0.6 + 0.4); }
`;
export const PROBED = /* glsl */`
uniform sampler2D tProbe; vec4 found(int i) { return texelFetch(tProbe, ivec2(i, 0), 0); }
vec3 maple(vec2 q) { float i = floor((q.x - uTop.x) / 0.0675), g = vnoise(vec2(q.x * 210.0 + i * 13.0, q.y * 7.0 + i * 5.1)); return mix(vec3(0.46, 0.275, 0.135), vec3(0.60, 0.40, 0.215), hash12(vec2(i, 3.7)) * 0.6 + g * 0.4); }
vec3 tableAt(vec2 q) { vec4 s = found(2); return maple(q) * (found(0).rgb + uSunCol * s.z * max(uSunL.y, 0.0) / PI) * past(vec3(q.x, ${num(DOWN)}, q.y), vec3(0.0, 1.0, 0.0), vec4(0.0, ${num(DOWN + 0.05)}, 0.0, 0.062)) * past(vec3(q.x, ${num(DOWN)}, q.y), vec3(0.0, 1.0, 0.0), vec4(${num(MUG.x)}, ${num(DOWN + 0.045)}, ${num(MUG.z)}, 0.046)); }
// The inside of the filter, seen from within or from above: wet paper, and coffee as high as it stands.
vec3 cupAt(vec3 p, vec3 d) { float t = d.y < -1e-4 ? (uPool.x - p.y) / d.y : 1e3; vec2 e = p.xz + d.xz * t; vec3 E = found(1).rgb, S = uSunCol * found(2).y; if (t < 1e2 && dot(e, e) < uPool.y * uPool.y) return vec3(0.10, 0.052, 0.024) * (E * 0.7 + S * max(uSunL.y, 0.0) / PI);
  return vec3(0.62, 0.50, 0.35) * (E * 0.55 + S * 0.10); }
// What a ray from p meets: the filter, the table, the kettle, or the room. blur: half the width of the cone that is asked for.
vec3 around(vec3 p, vec3 d, float blur) {
  const float R = 0.0548; float in0 = (p.y - ${num(TIP)}) * ${num(SLOPE)}; vec3 q = p; bool cup = p.y < 0.0 && p.y > ${num(TIP)} && dot(p.xz, p.xz) < in0 * in0;
  if (!cup && p.y >= 0.0 && d.y < -1e-4) { q = p - d * (p.y / d.y); cup = dot(q.xz, q.xz) < R * R; } else if (cup && d.y > 1e-4) { vec2 e = p.xz - d.xz * (p.y / d.y); if (dot(e, e) < R * R) cup = false; } if (cup) return cupAt(q, d);
  vec3 c = seen1(uSlot, roomAt(p), planOf(d), blur, 1.0, vec4(1.0));
  if (d.y < -0.01) { float t = (${num(DOWN)} - p.y) / d.y; vec2 e = p.xz + d.xz * t; float w = blur * t + 0.002; vec4 s = vec4(e.x - uTop.x, uTop.y - e.x, e.y - uTop.z, uTop.w - e.y); float m = smoothstep(-w, w, min(min(s.x, s.y), min(s.z, s.w))); if (m > 0.0) c = mix(c, tableAt(e), m); }
  { // cone and jug as one upright body, the kettle as a ball
    float a = dot(d.xz, d.xz), b = dot(p.xz, d.xz), r = 0.056, h = b * b - a * (dot(p.xz, p.xz) - r * r); if (h > 0.0 && dot(p.xz, p.xz) > r * r * 1.02 && b < 0.0) { float t = (-b - sqrt(h)) / a, y = p.y + d.y * t; if (y < 0.0 && y > ${num(DOWN)}) { vec3 n = vec3((p.xz + d.xz * t) / r, 0.0).xzy; float m = smoothstep(0.0, 0.25 + blur * 4.0, sqrt(h) / (sqrt(a) * r)); vec3 e = found(0).rgb * 0.55 + found(1).rgb * 0.45; c = mix(c, y > -0.092 ? vec3(0.80, 0.78, 0.74) * e : mix(c, vec3(0.05, 0.022, 0.01), smoothstep(${num(DOWN + 0.052)}, ${num(DOWN + 0.044)}, y)), m); } }
    vec3 o = uPot.xyz - p; float g = dot(o, d), k = length(o - d * g); if (g > 0.0 && dot(o, o) > uPot.w * uPot.w * 1.1) c = mix(c, vec3(0.55, 0.53, 0.50) * found(0).rgb * 0.8, smoothstep(uPot.w * (1.05 + blur * 2.0), uPot.w * (0.95 - blur), k) * 0.8); }
  return c; }
// The sun's disc in a mirror of a certain roughness: how bright it is there beside the light that falls on a surface facing it. n: surface, v: to the eye, l: to the sun
float glint(vec3 n, vec3 v, vec3 l, float r) { vec3 h = normalize(v + l); float a = max(r * r, 0.0012), nh = sat(dot(n, h)), nl = sat(dot(n, l)), nv = abs(dot(n, v)) + 1e-4, q = nh * nh * (a * a - 1.0) + 1.0, k = 0.5 * a; return a * a / (PI * q * q) * nl * 0.25 / ((nv * (1.0 - k) + k) * (nl * (1.0 - k) + k)); }
// The same for steel that has been brushed: narrow across the strokes, wide along them. t: which way the strokes run
float brushed(vec3 n, vec3 t, vec3 v, vec3 l, float a, float b) { vec3 h = normalize(v + l), s = cross(n, t); float nl = dot(n, l), nv = dot(n, v); if (nl <= 0.0 || nv <= 0.0) return 0.0; float x = dot(h, t) / a, y = dot(h, s) / b, z = max(dot(h, n), 1e-3); return exp(-(x * x + y * y) / (z * z)) / (4.0 * PI * a * b * sqrt(max(nl * nv, 0.01))) * nl; }
`;
// Found out once for every moment and kept in six dots of a picture.
export const PROBE = NEAR + /* glsl */`
out vec4 o; uniform float uFrameNo;
void main() { int i = int(gl_FragCoord.x); vec3 up = vec3(0.0, 1.0, 0.0); o = vec4(0.0);
  if (i == 0) o.rgb = lightAt(vec3(0.05, ${num(DOWN + 0.01)}, -0.05), up); if (i == 1) o.rgb = lightAt(vec3(0.0, 0.004, 0.0), up);
  if (i == 2) for (int k = 0; k < 12; k++) { float a = float(k) * 2.39996, r = sqrt((float(k) + 0.5) / 12.0), y = (float(k) + 0.5) / 12.0, n = fract(float(k) * 0.618); vec2 e = vec2(cos(a), sin(a)) * r; // stream, inside of the paper, table, kettle
    o += vec4(sunShadow(uTurn * vec3(uHit.x + (1.0 - y) * 0.0, mix(uPool.x, 0.08, y), uHit.y) + uAt, uLightDir, uLightDir, n), sunShadow(uTurn * vec3(e.x * 0.05, 0.006, e.y * 0.05) + uAt, uLightDir, uLightDir, n), sunShadow(uTurn * vec3(e.x * 0.25, ${num(DOWN + 0.004)}, e.y * 0.25 - 0.1) + uAt, uLightDir, uLightDir, n), sunShadow(uTurn * (uPot.xyz + vec3(e.x, y * 0.5, e.y) * uPot.w) + uAt + uLightDir * uPot.w, uLightDir, uLightDir, n)) / 12.0; } }
`;
// Handing over to the light pass (see give() in ../material.js). give: it adds the sun on a dull surface. own: the thing has reckoned with the sun itself, so the surface is turned out of it by as little as will do.
export const GIVE = /* glsl */`
void give(vec3 L, vec3 E, vec3 N, float nz) { float top = max(max(L.r, max(L.g, L.b)), max(E.r, max(E.g, E.b))), st = clamp(ceil(sqrt(top / 64.0) * 4095.0), 1.0, 4095.0) / 4095.0, aux = st * st * 64.0; vec3 a = sqrt(clamp(L / aux, 0.0, 1.0)) + (vec3(nz, fract(nz * 7.31 + 0.31), fract(nz * 13.7 + 0.73)) - 0.5) / 255.0; a = max(a, 0.0); writeG(a * a, normalize(uTurn * N), 0.9, 0.0, 10.0, aux, 0.0); }
void own(vec3 L, vec3 N, float nz) { float s = dot(N, uSunL); if (s > -0.01) N = normalize(N - uSunL * (s + 0.01)); give(L, vec3(0.0), N, nz); }
`;
