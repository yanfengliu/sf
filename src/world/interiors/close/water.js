// The stream of hot clear water from the kettle into the pot. Nothing here is painted: every pixel follows its ray to the exact shape of the water, into it, through it and out again, and looks at what stands there (near.js). The shape comes from the numbers of tea.js.
import { G as FALL, SWAY, TIRED, WANDER } from './tea.js';
import { GIVE, NEAR, PROBED, num } from './near.js';

export const BEADS = 14, SLACK = 0.0116, RINGS = 44, SIDES = 12; // SLACK: how far around its middle line the water may reach
// uTip, uDir: place, strength (w) and direction at the spout over the age of the water; uRun: fall, long, level, speed at the spout; uKind: radius at the spout, beads a second, which share of the way to coming apart lies behind it at the bottom, how far the oval mouth shows; uBeat: rounds of the four counts; uSwing: see swing() in tea.js
const LINE = /* glsl */`
uniform vec4 uTip[3], uRun, uKind, uBeat; uniform vec3 uDir[3], uSwing;
vec3 lineAt(float a, out vec3 along, out float flow) {
  vec4 t = uTip[0] + a * (uTip[1] + a * uTip[2]), dt = uTip[1] + 2.0 * a * uTip[2]; vec3 d = uDir[0] + a * (uDir[1] + a * uDir[2]), dd = uDir[1] + 2.0 * a * uDir[2]; float k = max(a, 0.0) / uRun.x, w = 0.0011 * k * k, W = uKind.y * ${num(WANDER)}, u = 6.2831853 * (uBeat.y - W * 0.9 * a), v = 6.2831853 * (uBeat.z - W * 1.45 * a) + 1.7; flow = clamp(t.w, 0.0, 1.0);
  along = dt.xyz + uRun.w * (d + a * dd) - vec3(0.0, ${num(FALL)} * a, 0.0); return t.xyz + uRun.w * d * a + vec3(w * sin(u), -0.5 * ${num(FALL)} * a * a, w * cos(v)); }
float ageAt(float y) { float v = -uRun.w * uDir[0].y; return (-v + sqrt(max(v * v + 2.0 * ${num(FALL)} * (uTip[0].y - y), 0.0))) / ${num(FALL)}; }
`;
export const VERT = /* glsl */`
in vec3 position; in float aB; uniform mat4 uClip; uniform mat3 uTurn; uniform vec3 uAt; out vec3 vP;
${LINE}
void main() {
  vec3 t; float f, a = mix(-0.012, uRun.y, position.z); vec3 p = lineAt(a, t, f); t = normalize(t); vec3 x = normalize(cross(t, vec3(0.31, 0.05, 0.95))), y = cross(t, x); float r = ${num(SLACK)} * mix(1.0, 0.80, smoothstep(0.25, 0.8, position.z)) * step(0.5, aB);
#ifdef SHADOW
  { float s = length(uRun.w * uDir[0] - vec3(0.0, ${num(FALL)} * max(a, 0.0), 0.0)); r = uKind.x * sqrt(f * uRun.w / s) * step(0.5, aB); }
#endif
  p += (x * position.x + y * position.y) * r;
  gl_Position = uClip * vec4(p, 1.0);
#ifndef SHADOW
  vP = p; vWorld = uTurn * p + uAt; vN = vec3(0.0, 1.0, 0.0); vCur = vPrv = gl_Position;
#endif
}`;
// Clear water throws hardly any shade, only a thin dark line with a bright one in it.
export const SHADE = /* glsl */`uniform float uFade; void main() { if (hash12(gl_FragCoord.xy) < 1.0 - 0.45 * uFade) discard; }`;
export const FRAG = NEAR + /* glsl */`
in vec3 vP; uniform mat4 uClip, uNow, uWas; uniform vec4 uBead[${BEADS}]; uniform vec2 uBeadK[${BEADS}]; uniform vec3 uTint, uDrift; uniform int uBeads, uMost; uniform float uStep, uFresh, uFrom, uFade;
${LINE}
#define THREAD
${PROBED}
${GIVE}
float bell(float x) { return exp(-x * x); } // pow(x, 2.0) says nothing about an x below 0
float smin(float a, float b, float k) { k = max(k, 1e-7); /* where nothing flows the water has no width: no 0 / 0 then */ float h = max(k - abs(a - b), 0.0) / k; return min(a, b) - h * h * k * 0.25; }
// How far p is from the water. a: age of the water beside it, found on the way and carried from step to step. One smooth thread, a little oval, and the oval turns on the way down like a loose screw. Where it runs dry waves grow on it, it draws together into beads, the threads between them tear on both sides and leave a small drop in the middle.
float water(vec3 p, inout float a) {
  vec3 v, c; float flow; for (int i = 0; i < 2; i++) { c = lineAt(a, v, flow); a = clamp(a + dot(p - c, v) / dot(v, v), -0.020, uRun.y); } c = lineAt(a, v, flow); float sp = length(v); vec3 t = v / sp, q = p - c; float h = dot(q, t), k = max(a, 0.0) / uRun.x, r = uKind.x * sqrt(flow * uRun.w / max(sp, uRun.w));
  float worn = k * uKind.z + ${num(TIRED)} * (1.0 - flow), u = smoothstep(0.60, 0.92, worn), ph = uBeat.x - uKind.y * a + ${num(SWAY)} * sin(6.2831853 * (uBeat.w - uKind.y * ${num(WANDER)} * a)), f = ph - floor(ph + 0.5), n = abs(f), g = 1.0 - smoothstep(0.0, 0.85, u);
  float b = max(a, 0.0), oval = uKind.w * (0.35 + 0.65 * exp(-b / 0.090)) * cos(b * (uSwing.x + b * (uSwing.y + b * uSwing.z))) * g, wave = (0.004 + 0.26 * smoothstep(0.56, 0.80, worn)) * g * (0.45 + 1.1 * mix(hash12(vec2(mod(floor(ph) + uFrom, 1024.0), 1.5)), hash12(vec2(mod(floor(ph) + 1.0 + uFrom, 1024.0), 1.5)), smoothstep(0.0, 1.0, ph - floor(ph)))); /* no two waves alike */ float R = r * (g * (1.0 + wave * cos(6.2831853 * f)) - 0.95 * smoothstep(0.12, 0.62, u) * bell((n - 0.27) / 0.085) - 0.12 * smoothstep(0.5, 0.9, u));
  if (abs(oval) > 0.004) { vec3 x = normalize(cross(t, vec3(0.31, 0.05, 0.95))), y = cross(t, x); float e = 0.9 + 9.0 * b, ca = cos(2.0 * e), sa = sin(2.0 * e); vec2 w = vec2(dot(q, x), dot(q, y)); R *= 1.0 + oval * (ca * (w.x * w.x - w.y * w.y) + sa * 2.0 * w.x * w.y) / max(dot(w, w), 1e-10); }
  float d = length(q) - R; if (u > 0.0) {
    float m = r * 0.55, s = (ph - (floor(ph) + 0.5)) / uKind.y; d = smin(d, length(q + v * s * -1.0) - r * 0.40 * smoothstep(0.40, 0.80, u), m * 0.4); // the small drop between two beads
    int j = int(floor(ph + 0.5)); for (int i = 0; i < 2; i++) { int o = -(i == 0 ? j : f > 0.0 ? j + 1 : j - 1) + int(uFresh); if (o < 0 || o >= uBeads) continue; vec4 B = uBead[o]; if (B.w <= 0.0) continue; vec3 e = p - B.xyz; float l = uBeadK[o].x, z = dot(e, t), w = 1.0 / sqrt(l); vec2 s2 = vec2(length(e - t * z), z) / (B.w * vec2(w, l)), s3 = s2 / (B.w * vec2(w, l)); float k0 = length(s2), k1 = length(s3); d = smin(d, k0 * (k0 - 1.0) / max(k1, 1e-6), m); } }
  return d; }
// The loops here run to a number the compiler cannot know (uMost: 4), or it writes out everything inside them again for every round and needs a minute.
vec3 slopeAt(vec3 p, float a) { const float e = 4e-5; float b = a; vec3 n = vec3(0.0); for (int i = 0; i < uMost; i++) { vec3 k = i == 0 ? vec3(1.0, -1.0, -1.0) : i == 1 ? vec3(-1.0, -1.0, 1.0) : i == 2 ? vec3(-1.0, 1.0, -1.0) : vec3(1.0); n += k * water(p + k * e, b); } return normalize(n); }
float fresnel(float c, float from, float to) { float s = from / to; s = s * s * (1.0 - c * c); if (s >= 1.0) return 1.0; float q = sqrt(1.0 - s), a = (from * c - to * q) / (from * c + to * q), b = (from * q - to * c) / (from * q + to * c); return 0.5 * (a * a + b * b); }
// The room and the sun in it along a ray that leaves the water.
vec3 seenSun(vec3 p, vec3 d, float S, float wide) { float c = dot(d, uSunL); vec3 s = c > 0.9 ? uSunCol * S * min(exp((c - 1.0) / (wide * wide)) / (6.2831853 * wide * wide), 90.0) : vec3(0.0); return around(p, d, 0.012) + s; }
void main() {
  if (uFade < 1.0 && ign(gl_FragCoord.xy, uFrameNo) > uFade) discard; vec3 o = uEye, d = normalize(vP - uEye), p = vP, N; float a = clamp(ageAt(p.y), -0.020, uRun.y), t = 0.0, S = found(2).x; vec3 vel = vec3(0.0);
  { bool hit = false; for (int i = 0; i < 56; i++) { float e = water(p, a); if (e < 1e-5) { hit = true; break; } t += max(e * 0.85, 8e-6); p = vP + d * t; if (t > 0.060) break; } if (!hit) discard; N = slopeAt(p, a); vec3 v; float f; lineAt(a, v, f); float k = max(a, 0.0) / uRun.x, own2 = smoothstep(0.56, 0.80, k * uKind.z + ${num(TIRED)} * (1.0 - f)); /* the twist of the smooth rope stands still, waves and beads fall */ vel = mix(uDrift, v * uStep + vec3(0.0, 0.5 * ${num(FALL)} * uStep * uStep, 0.0), own2); }
  // Fine furrows that run down with the water: no stream out of a kettle is as smooth as glass
  { vec3 v, c; float f; c = lineAt(a, v, f); v = normalize(v); vec3 x = normalize(cross(v, vec3(0.31, 0.05, 0.95))), y = cross(v, x), q = p - c; float w = atan(dot(q, y), dot(q, x)), s = sin(w * 3.0 + 1.3 * sin(a * 31.0 - uBeat.y * 6.2832)) * 0.6 + sin(w * 5.0 - 1.7 * sin(a * 47.0 - uBeat.z * 6.2832) + 2.0) * 0.4; N = normalize(N + cross(v, N) * s * 0.11); }
  vec4 c4 = uClip * vec4(p, 1.0); float z = c4.z / c4.w, g = gl_FragCoord.z; { vec4 e = uClip * vec4(vP, 1.0); float w = e.z / e.w; gl_FragDepth = abs(w - g) < abs(w * 0.5 + 0.5 - g) ? z : z * 0.5 + 0.5; }
  float c1 = sat(-dot(d, N)), F = fresnel(c1, 1.0, 1.333), way = 0.0, keep = 1.0 - F; vec3 L = vec3(0.0), r = refract(d, N, 1.0 / 1.333), x = p, tint = vec3(1.0), rp[4], rd[4], rk[4]; rp[0] = p + N * 4e-5; rd[0] = reflect(d, N); rk[0] = vec3(F); int rn = 1; // the rays that leave the water: from where, which way, how much each brings
  for (int b = 1; b < uMost; b++) {
    x += r * 6e-5; float l = 6e-5; for (int i = 0; i < 28; i++) { float e = -water(x, a); if (e < 1e-5) break; e = max(e * 0.9, 1e-5); x += r * e; l += e; if (l > 0.035) break; } way += l; vec3 n = slopeAt(x, a);
    float ci = sat(dot(r, n)), f2 = fresnel(ci, 1.333, 1.0); vec3 out1 = refract(r, -n, 1.333); tint = exp(-uTint * min(way, 0.03)); if (dot(out1, out1) > 0.5) { rp[rn] = x + n * 4e-5; rd[rn] = out1; rk[rn] = tint * keep * (1.0 - f2); rn++; } keep *= f2; if (keep < 0.03) break; r = reflect(r, n); }
  for (int i = 0; i < rn; i++) L += seenSun(rp[i], rd[i], S, i == 0 ? 0.030 : 0.034) * rk[i];
  L += tint * found(1).rgb * (0.015 + 0.36 * keep); // the few bubbles that come along, and what still runs to and fro in the water
#ifndef CAPTURE
#define PAST(v) oG.z = packHalf2x16(v)
#else
#define PAST(v) oC.xy = v
#endif
  vec3 Nh = normalize(uEye - p); own(L, Nh, ign(gl_FragCoord.xy, uFrameNo)); vec4 cu = uNow * vec4(p, 1.0), pr = uWas * vec4(p - vel, 1.0); PAST((cu.xy / cu.w - pr.xy / pr.w) * 0.5);
}`;
