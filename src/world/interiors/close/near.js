// What a thing sees of its surroundings when one looks at it from a hand's breadth: the light of the room (../light.js), the sun with its finest shadows (engine/macro.js), and the other things on the same table, which stand too close to be left out of a mirror.
// Everything here is reckoned in the frame of the set (set.js): metres from the middle of the pot's rim, y up, -z ahead of whoever pours.
import { FINE } from '../../../engine/macro.js';
import { TABLE } from '../cell.js';
import { INDOORS } from '../light.js';
import { ASIDE, DOWN, MOUTH } from './set.js';

export const num = v => (Number.isInteger(v) ? v + '.0' : String(+v.toPrecision(9)));
// uSlot: line of the room in the tables of light. uTurn, uAt: from the frame of the set to the city. uEye: the lens, uSunL: the way to the sun, both in the frame of the set. uPot: the kettle's body as a ball. uPool: the water in the pot: level, radius there, nothing, how strongly water runs in. uHit: where it runs in (x, z). uTop: the table's edges x0, x1, z0, z1.
// tProbe: what has been found out once for this moment (PROBE): 0 light on the table's top, 1 light into the pot from above, 2 share of the sun that reaches the stream, the mouth of the pot, the table, the kettle, 3 light from the side of the window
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
vec3 maple(vec2 q) { float i = floor((q.x - uTop.x) / 0.0675), g = vnoise(vec2(q.x * 210.0 + i * 13.0, q.y * 7.0 + i * 5.1)); return mix(vec3(0.40, 0.245, 0.130), vec3(0.54, 0.36, 0.200), hash12(vec2(i, 3.7)) * 0.6 + g * 0.4); }
vec3 tableAt(vec2 q) { vec4 s = found(2); vec3 p = vec3(q.x, ${num(DOWN)}, q.y), up = vec3(0.0, 1.0, 0.0); return maple(q) * (found(0).rgb + uSunCol * s.z * max(uSunL.y, 0.0) / PI) * past(p, up, vec4(0.0, ${num(DOWN + 0.060)}, 0.0, 0.088)) * past(p, up, vec4(${num(ASIDE.x)}, ${num(DOWN + 0.004)}, ${num(ASIDE.z)}, 0.046)); }
bool gIn = false; // the spot that asks lies inside the pot
#ifndef THREAD
uniform float uBody;
// The bars of a window in a small sharp mirror; the tables know only how large it is. A frame all round, and in the middle the rails of the two sashes.
float barred(vec3 P, vec3 r, float blur) { float c = 1.0; int n = int(rT(uSlot, 3).a + 0.5); for (int i = 0; i < 2; i++) { if (i >= n) break; int q = ${TABLE.LIGHT} + i * 5; vec4 a = rT(uSlot, q), b = rT(uSlot, q + 1), d = rT(uSlot, q + 2); vec3 m = vec3(d.x, 0.0, d.y), C = a.xyz - P; float rn = dot(r, m), w = length(b.xy); if (a.w > 0.5 || rn > -0.02 || w < 0.05) continue; float t = dot(C, m) / rn; vec3 h = r * t - C; float u = abs(dot(h.xz, b.xy)) / w, v = abs(h.y), e = blur * t + 0.004; if (t < 0.0 || u > w + e || v > b.z + e) continue;
  c *= 1.0 - 0.93 * max(smoothstep(w - 0.055 - e, w - 0.055 + e, u), max(smoothstep(b.z - 0.060 - e, b.z - 0.060 + e, v), 1.0 - smoothstep(0.030 - e, 0.030 + e, v))); } return c; }
#endif
// What a ray from p meets: the hollow of the pot, the table, the pot, the kettle, or the room. blur: half the width of the cone that is asked for. The room itself is asked only once, for the ray as it goes on after its last mirror: the compiler of Windows writes that part out for every call, and with more of them it needs minutes.
vec3 around(vec3 p, vec3 d, float blur) {
  const float R = ${num(MOUTH)}; float cup = 0.0, b1 = blur, deep = 0.0; vec3 q = p, d1 = d, add = vec3(0.0), k = vec3(1.0); bool in0 = gIn || p.y < -0.001 && dot(p.xz, p.xz) < R * R; // the answer is add + k times what the room shows from q along d1; cup: how much of the cone of rays goes into the pot or stays in it
  if (in0) { deep = p.y; if (d.y > 1e-4) { float t = max(-p.y, 0.0) / d.y, w = 0.0015 + blur * t; cup = smoothstep(R - w, R + w, length(p.xz + d.xz * t)); } else cup = 1.0; }
  else if (p.y >= -0.001 && d.y < -1e-4) { float t = -p.y / d.y, w = 0.0015 + blur * t; vec2 e = p.xz + d.xz * t; cup = 1.0 - smoothstep(R - w, R + w, length(e)); deep = -0.05 * sat(-d.y * 1.6); }
  if (cup > 0.0) { add = found(1).rgb * mix(vec3(0.010, 0.0050, 0.0026), vec3(0.070, 0.033, 0.016), smoothstep(-0.07, 0.0, deep)) * cup; k = vec3(1.0 - cup); } // wet brown glaze, darker the deeper
  if (cup < 0.99 && !in0) {
    if (d.y < -0.01 && p.y > ${num(DOWN)}) { float t = (${num(DOWN)} - p.y) / d.y; vec2 e = p.xz + d.xz * t; float w = blur * t + 0.002; vec4 s = vec4(e.x - uTop.x, uTop.y - e.x, e.y - uTop.z, uTop.w - e.y); float m = smoothstep(-w, w, min(min(s.x, s.y), min(s.z, s.w))); if (m > 0.0) { add = mix(add, tableAt(e), m); k *= 1.0 - m; } }
    { // the pot, a little flatter than a ball
      const float r = 0.0935; vec3 o = (p - vec3(0.0, ${num(DOWN + 0.071)}, 0.0)) * vec3(1.0, 1.20, 1.0), e = d * vec3(1.0, 1.20, 1.0); float a = dot(e, e), b = dot(o, e), h = b * b - a * (dot(o, o) - r * r); if (h > 0.0 && b < 0.0 && dot(o, o) > r * r * 1.06) { float t = (-b - sqrt(h)) / a, m = smoothstep(0.0, 0.22 + blur * 4.0, sqrt(h / a) / r), up = (o.y + e.y * t) / r; add = mix(add, vec3(0.085, 0.038, 0.018) * mix(found(0).rgb * 0.45, found(1).rgb, 0.5 + 0.5 * up) + found(3).rgb * 0.030 * sat(up + 0.4), m); k *= 1.0 - m; } }
    vec3 o = uPot.xyz - p; float g = dot(o, d), l = length(o - d * g); if (g > 0.0 && dot(o, o) > uPot.w * uPot.w * 1.1) { float m = smoothstep(uPot.w * (1.05 + blur * 2.0), uPot.w * (0.95 - blur), l); // the kettle as a ball
#ifdef THREAD
      if (m > 0.5) { vec3 x = d * (g - sqrt(max(uPot.w * uPot.w - l * l, 0.0))) - o; d1 = reflect(d, normalize(vec3(x.x, x.y * 0.25 + uPot.w * 0.20, x.z))); q = uPot.xyz + x * 1.02; b1 = 0.10; float s = sat(-d1.y * 4.0); k = vec3(0.48, 0.46, 0.43) * (1.0 - s); add = vec3(0.24, 0.155, 0.080) * found(0).rgb * s; } else // dull steel, which mirrors the room as upright bands
#endif
      { m *= 0.8; add = mix(add, vec3(0.42, 0.40, 0.37) * found(0).rgb * 0.8, m); k *= 1.0 - m; } }
#ifndef THREAD
    if (uBody > 0.5) { // whoever pours: an upright body in a grey cardigan, two hands' breadths behind the pot
      vec2 o2 = (p.xz - vec2(0.02, 0.46)) * vec2(4.9, 7.4), e2 = d.xz * vec2(4.9, 7.4); float a = max(dot(e2, e2), 1e-6), b = dot(o2, e2), h = b * b - a * (dot(o2, o2) - 1.0); if (h > 0.0 && b < 0.0) { float t = (-b - sqrt(h)) / a, m = smoothstep(0.0, 0.35 + blur * 4.0, sqrt(h / a)) * (1.0 - smoothstep(0.28, 0.42, p.y + d.y * t)); add = mix(add, vec3(0.120, 0.115, 0.105) * (found(0).rgb * 0.45 + uSunCol * found(2).z * 0.03), m); k *= 1.0 - m; } }
#endif
  }
  vec3 P1 = roomAt(q), r1 = planOf(d1);
#ifndef THREAD
  if (b1 < 0.08) k *= barred(P1, r1, b1);
#endif
  return add + k * seen1(uSlot, P1, r1, b1, 1.0, vec4(1.0)); }
// The sun's disc in a mirror of a certain roughness: how bright it is there beside the light that falls on a surface facing it. n: surface, v: to the eye, l: to the sun
float glint(vec3 n, vec3 v, vec3 l, float r) { vec3 h = normalize(v + l); float a = max(r * r, 0.0012), nh = sat(dot(n, h)), nl = sat(dot(n, l)), nv = abs(dot(n, v)) + 1e-4, q = nh * nh * (a * a - 1.0) + 1.0, k = 0.5 * a; return a * a / (PI * q * q) * nl * 0.25 / ((nv * (1.0 - k) + k) * (nl * (1.0 - k) + k)); }
// The same for steel that has been brushed: narrow across the strokes, wide along them. t: which way the strokes run
float brushed(vec3 n, vec3 t, vec3 v, vec3 l, float a, float b) { vec3 h = normalize(v + l), s = cross(n, t); float nl = dot(n, l), nv = dot(n, v); if (nl <= 0.0 || nv <= 0.0) return 0.0; float x = dot(h, t) / a, y = dot(h, s) / b, z = max(dot(h, n), 1e-3); return exp(-(x * x + y * y) / (z * z)) / (4.0 * PI * a * b * sqrt(max(nl * nv, 0.01))) * nl; }
`;
// Found out once for every moment and kept in four dots of a picture.
export const PROBE = NEAR + /* glsl */`
out vec4 o; uniform float uFrameNo;
void main() { int i = int(gl_FragCoord.x); vec3 up = vec3(0.0, 1.0, 0.0); o = vec4(0.0);
  if (i == 2) { for (int k = 0; k < 12; k++) { float a = float(k) * 2.39996, r = sqrt((float(k) + 0.5) / 12.0), y = (float(k) + 0.5) / 12.0, n = fract(float(k) * 0.618); vec2 e = vec2(cos(a), sin(a)) * r; // stream, mouth of the pot, table, kettle
    o += vec4(sunShadow(uTurn * vec3(uHit.x, mix(-0.03, 0.06, y), uHit.y) + uAt, uLightDir, uLightDir, n), sunShadow(uTurn * vec3(e.x * 0.045, 0.006, e.y * 0.045) + uAt, uLightDir, uLightDir, n), sunShadow(uTurn * vec3(e.x * 0.25, ${num(DOWN + 0.004)}, e.y * 0.25 - 0.1) + uAt, uLightDir, uLightDir, n), sunShadow(uTurn * (uPot.xyz + vec3(e.x, y * 0.5, e.y) * uPot.w) + uAt + uLightDir * uPot.w, uLightDir, uLightDir, n)) / 12.0; } return; }
  vec3 from = vec3(0.10, ${num(DOWN + 0.01)}, -0.12), way = up; if (i == 1) from = vec3(0.0, 0.004, 0.0); if (i == 3) { from = vec3(0.0, 0.15, 0.0); way = vec3(1.0, 0.0, 0.0); } o.rgb = lightAt(from, way); }
`;
// Handing over to the light pass (see give() in ../material.js). give: it adds the sun on a dull surface. own: the thing has reckoned with the sun itself, so the surface is turned out of it by as little as will do.
export const GIVE = /* glsl */`
// D: the part of L that is the thing's own colour in the light of the room. What it mirrors or lets through is no colour: were it stored as one, the sun would light it as if it were white paint (tea that mirrors a window looked like plaster). So aux is made as much larger as L is brighter than D, and what is stored is as dark as the thing itself.
void give(vec3 L, vec3 D, vec3 E, vec3 N, float nz) { const vec3 W = vec3(0.2126, 0.7152, 0.0722); float d = dot(D, W), top = max(max(L.r, max(L.g, L.b)), max(max(D.r, max(D.g, D.b)), max(E.r, max(E.g, E.b))) * (d > 1e-7 ? max(dot(L, W) / d, 1.0) : 1.0)), st = clamp(ceil(sqrt(top / 64.0) * 4095.0), 1.0, 4095.0) / 4095.0, aux = st * st * 64.0; vec3 a = sqrt(clamp(L / aux, 0.0, 1.0)) + (vec3(nz, fract(nz * 7.31 + 0.31), fract(nz * 13.7 + 0.73)) - 0.5) / 255.0; a = max(a, 0.0); writeG(a * a, normalize(uTurn * N), 0.9, 0.0, 10.0, aux, 0.0); }
void own(vec3 L, vec3 N, float nz) { float s = dot(N, uSunL); if (s > -0.01) N = normalize(N - uSunL * (s + 0.01)); give(L, vec3(0.0), vec3(0.0), N, nz); }
`;
