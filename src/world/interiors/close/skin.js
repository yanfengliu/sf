// How the solid things of the tea look from a hand's breadth: brown glaze with a bare foot, dull old steel, bakelite, the water in the pot. One shader for all of them; what a corner is made of stands in aK (set.js).
import { ASIDE, DOWN, KIND, MOUTH } from './set.js';
import { GIVE, NEAR, PROBED, num } from './near.js';

const IDS = Object.entries(KIND).map(([k, v]) => `const int ${k} = ${v};`).join(' ');
export const VERT = /* glsl */`
${IDS}
in vec3 position; in vec4 aN, aK; in vec2 aUv; uniform mat4 uClip, uNow, uWas; uniform mat3 uIn, uInWas, uTurn; uniform vec3 uInAt, uInAtWas, uAt; uniform vec4 uPool, uPoolWas; flat out ivec2 vKind; out vec3 vP, vM, vO; out vec2 vT; out float vAo;
void main() {
  int k = int(aK.x + 0.5); vec3 p = position, was = p, n = aN.xyz;
  if (k == WATER) { p = vec3(position.x * uPool.y, uPool.x, position.z * uPool.y); was = vec3(position.x * uPoolWas.y, uPoolWas.x, position.z * uPoolWas.y); } else { p = uIn * position + uInAt; was = uInWas * position + uInAtWas; n = uIn * n; }
  gl_Position = uClip * vec4(p, 1.0); vKind = ivec2(k, int(aK.y + 0.5));
#ifndef SHADOW
  vP = p; vM = n; vO = position; vT = aUv; vAo = aN.w; vWorld = uTurn * p + uAt; vN = uTurn * n; vCur = uNow * vec4(p, 1.0); vPrv = uWas * vec4(was, 1.0);
#endif
}`;
export const SHADE = /* glsl */`uniform float uFade; void main() { if (hash12(gl_FragCoord.xy) < 1.0 - uFade) discard; }`;

export const FRAG = NEAR + /* glsl */`
${IDS}
flat in ivec2 vKind; in vec3 vP, vM, vO; in vec2 vT; in float vAo; uniform vec4 uWaves; uniform float uFade; uniform int uOne; /* 1: a number the compiler cannot know, so that it leaves loops as loops; written out, this shader takes it a minute */
${PROBED}
${GIVE}
#define ASK(from, way, wide, counts) { rp[rn] = from; rd[rn] = way; rb[rn] = wide; rk[rn] = counts; rn++; }
void main() {
  if (uFade < 1.0 && ign(gl_FragCoord.xy, uFrameNo) > uFade) discard; int k = vKind.x, sort = vKind.y; vec3 p = vP, G = normalize(vM), V = uEye - p; float far = length(V); V /= far; float nz = ign(gl_FragCoord.xy, uFrameNo), px = max(length(dFdx(p)), length(dFdy(p)));
  vec3 N = G, alb = vec3(0.5), F0 = vec3(0.04), extra = vec3(0.0); float rough = 0.5, ao = vAo; bool dull = true; vec3 along = vec3(0.0, 1.0, 0.0); vec3 rp[5], rd[5], rk[5]; float rb[5]; int rn = 0; // rays into the room: from where, which way, how much each counts, how wide
  #define SEEN(size) sat(1.6 - 2.0 * px / (size))
  if (k == GLAZE) { // a brown glaze over a pale body: nearly black where it ran together, rust where it drew back from an edge, a few spots of iron
    vec3 q = sort == 4 ? p - vec3(${num(ASIDE.x)}, ${num(DOWN)}, ${num(ASIDE.z)}) : p - vec3(0.0, ${num(DOWN)}, 0.0); float h = q.y, r = length(q.xz); vec2 cs = q.xz / max(r, 1e-5); vec3 T = normalize(vec3(-cs.y, 0.0, cs.x) + 1e-6), W = cross(T, G); if (W.y < 0.0) W = -W;
    float cloud = vnoise(cs * 2.6 + h * 21.0 + 4.0) * 0.6 + vnoise(cs * 7.0 + vec2(h * 60.0, 9.0)) * 0.4, run = vnoise(cs * 19.0 + vec2(3.0, h * 9.0)) * 0.6 + vnoise(cs * 47.0 + vec2(h * 16.0, 1.0)) * 0.4, thin = 0.0;
    if (sort == 0) thin = max(smoothstep(0.1400, 0.1446, h), 0.60 * (1.0 - smoothstep(0.0, 0.0045, abs(h - 0.1345))) * run); if (sort == 1) thin = 0.5 * smoothstep(0.1385, 0.1440, h); if (sort == 2) thin = smoothstep(0.1385, 0.1450, h); if (sort == 3) thin = 0.35 * smoothstep(0.60, 0.85, abs(dot(G, T))); if (sort == 4) thin = max(smoothstep(0.0525, 0.0552, r) * step(0.011, h), 0.8 * smoothstep(0.0475, 0.0515, h));
    alb = mix(vec3(0.0200, 0.0090, 0.0050), vec3(0.0720, 0.0300, 0.0130), smoothstep(0.25, 0.80, cloud * 0.65 + run * 0.35)); alb = mix(alb, vec3(0.245, 0.112, 0.042), thin * (0.55 + 0.45 * run)); alb *= 1.0 - 0.5 * smoothstep(0.80, 0.90, vnoise(cs * 150.0 + h * 800.0)) * SEEN(0.0016);
    rough = 0.055; F0 = vec3(0.046); float wave = vnoise(cs * 9.0 + h * 90.0) - 0.5; N = normalize(G + T * (vnoise(cs * 15.0 + h * 70.0 + 5.0) - 0.5) * 0.022 + W * (wave * 0.020 + (sort < 2 ? 0.016 * cos(h * 560.0 + atan(cs.y, cs.x)) * smoothstep(0.012, 0.03, h) : 0.0))); gIn = sort == 1;
    if (sort == 0) { float foot = 1.0 - smoothstep(-0.0003, 0.0003, h - 0.0098 - 0.0030 * vnoise(cs * 3.0 + 7.0) - 0.0009 * vnoise(cs * 14.0)); alb = mix(alb, vec3(0.385, 0.265, 0.170) * (0.82 + 0.30 * vnoise(cs * 90.0 + h * 900.0)), foot); rough = mix(rough, 0.85, foot); F0 = mix(F0, vec3(0.03), foot); } }
  else if (k == STEEL) { // cleaned with sand soap a few thousand times: a grey skin with strokes in all directions, spots of lime, brown near the fire
    dull = false; vec2 u = vT; vec3 q = vO; float h = q.y + 0.200, a = (vnoise(vec2(u.x * 40.0, u.y * 5200.0)) - 0.5) * SEEN(0.0004) + (vnoise(vec2(u.x * 300.0 + u.y * 900.0, u.y * 300.0 - u.x * 900.0)) - 0.5) * 0.6 * SEEN(0.0014), film = vnoise(u * 34.0) * 0.55 + vnoise(u * 92.0 + 5.0) * 0.45, lime = 0.45 * smoothstep(0.74, 0.90, vnoise(u * 620.0 + 11.0)) * smoothstep(0.45, 0.70, film) * SEEN(0.0011); vec3 Tu = normalize(vec3(-(q.z + 0.020), 0.0, q.x) + 1e-6); Tu = normalize(uInT(Tu)); vec3 S = normalize(cross(G, Tu)); N = normalize(G + S * a * 0.040 + Tu * (vnoise(u * 60.0) - 0.5) * 0.022 + S * (vnoise(u * 45.0 + 9.0) - 0.5) * 0.022); along = Tu;
    float fire = sort == 0 ? (1.0 - smoothstep(0.004, 0.030 + 0.020 * vnoise(vec2(u.x * 30.0, 2.0)), h)) : 0.0; F0 = vec3(0.50, 0.485, 0.455) * (0.72 + 0.34 * film); F0 = mix(F0, vec3(0.20, 0.145, 0.095), fire * 0.75); alb = mix(vec3(0.070, 0.068, 0.063), vec3(0.34, 0.33, 0.31), lime * 0.8); alb = mix(alb, vec3(0.055, 0.036, 0.022), fire); rough = 0.28; if (sort == 4 || sort == 5) { F0 *= 0.92; } }
  else if (k == GRIP) { vec2 g = vT; float rub = vnoise(g * vec2(120.0, 45.0)); alb = mix(vec3(0.0125, 0.0115, 0.0110), vec3(0.030, 0.0255, 0.0220), rub); rough = mix(0.30, 0.46, rub); F0 = vec3(0.045); N = normalize(G + (vec3(vnoise(g * 700.0), vnoise(g * 700.0 + 31.0), vnoise(g * 700.0 + 67.0)) - 0.5) * 0.05 * SEEN(0.0014)); }
  else if (k == WATER) { gIn = true; rough = 0.03; F0 = vec3(0.021); vec2 e = p.xz - uHit, way = e / max(length(e), 1e-4); float d = length(e); vec3 K = vec3(1500.0, 760.0, 400.0), A = vec3(0.00006, 0.00014, 0.00024), D = vec3(0.012, 0.022, 0.040), f = K * d - uWaves.xyz * 6.2832; float s = dot(-A * K * sin(f), exp(-d / D)) * uPool.w; N = normalize(vec3(-way.x * s, 1.0, -way.y * s) + vec3(vnoise(p.xz * 90.0 + uWaves.w * 1.7) - 0.5, 0.0, vnoise(p.xz * 90.0 + 30.0 - uWaves.w * 1.5) - 0.5) * (0.05 + 0.25 * uPool.w)); alb = vec3(0.060, 0.026, 0.0095); alb = mix(alb, vec3(0.30, 0.20, 0.11), 0.55 * uPool.w * exp(-d * d / 0.00022)); }
  else if (k == INNER) { alb = sort == 1 ? vec3(0.020, 0.010, 0.006) : vec3(0.09); F0 = vec3(sort == 1 ? 0.04 : 0.25); rough = 0.3; }
  if (dot(N, V) < 0.02) N = normalize(N + V * (0.03 - dot(N, V)));
  // The other things on the table stand in the light, and the table throws some of it back.
  float open = 1.0; bool kettle = k == STEEL || k == GRIP || k == INNER && sort == 0, lid = k == GLAZE && sort == 4; if (!kettle) open *= past(p, N, uPot); if (kettle || lid) open *= past(p, N, vec4(0.0, ${num(DOWN + 0.070)}, 0.0, 0.085));
  float low = 0.5 - 0.5 * N.y; vec3 E = lightAt(p, N) * open * ao; { vec2 e = p.xz; float inside = step(uTop.x, e.x) * step(e.x, uTop.y) * step(uTop.z, e.y) * step(e.y, uTop.w); if (!gIn) E += maple(e) * (found(0).rgb + uSunCol * found(2).z * max(uSunL.y, 0.0) / PI) * low * low * inside * ao * 0.8; }
  float nl = dot(N, uSunL), ns = fract(nz * 1.37 + 0.21), S = uLightDir.y > -0.01 && nl > 0.0 ? sunShadow(vWorld, uTurn * G, uLightDir, ns) : 0.0;
  float nv = sat(dot(N, V)); vec3 R = reflect(-V, N), F = F0 + (max(vec3(1.0 - rough), F0) - F0) * pow(1.0 - nv, 5.0); if (dot(R, G) < 0.0) R = normalize(R - G * dot(R, G) * 1.05);
  if (!dull) { for (int i = 0; i < 5; i++) { float e = float(i - 2) + nz - 0.5; rp[i] = p + G * 1e-4; rd[i] = normalize(R + cross(N, along) * e * 0.115 + along * (fract(nz * 7.3 + float(i) * 0.618) - 0.5) * 0.16); rk[i] = F0 * mix(0.55, 1.0, ao) * open * (i == 2 ? 0.28 : i == 1 || i == 3 ? 0.23 : 0.13); rb[i] = 0.10; } rn = 5; extra = F0 * uSunCol * min(S * brushed(N, along, V, uSunL, 0.10, 0.30), 30.0); }
  else ASK(p + G * 1e-4, R, rough * rough * 0.8 + 0.010, F * mix(0.35, 1.0, ao) * open * (rough > 0.6 ? 0.3 : 1.0));
  for (int i = 0; i < rn; i++) extra += around(rp[i], rd[i], rb[i]) * rk[i]; if (!dull) { vec3 D = alb * E, L = D + extra; give(L, D, E, N, nz); return; }
  vec3 D = alb * E * (1.0 - F.g), L = D + extra;
  L += uSunCol * min(S * glint(N, V, uSunL, max(rough, 0.05)) * (F0 + (1.0 - F0) * pow(1.0 - sat(dot(V, normalize(V + uSunL))), 5.0)), vec3(60.0));
  give(L, D, E, N, nz);
}`.replace('#define ASK', 'uniform mat3 uIn; vec3 uInT(vec3 v) { return uIn * v; }\n#define ASK');
void MOUTH;
