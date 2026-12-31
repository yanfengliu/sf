// How the solid things of the coffee set look from a hand's breadth: paper with light coming through it, wet grounds and foam, glaze, brushed steel, walnut, stoneware. One shader for all of them; what a corner is made of stands in aK (set.js).
import { SET } from './coffee.js';
import { DOWN, JUG, KIND, MUG, SEAM, SLOPE, TIP } from './set.js';
import { GIVE, NEAR, PROBED, num } from './near.js';

const IDS = Object.entries(KIND).map(([k, v]) => `const int ${k} = ${v};`).join(' ');
// The face of the coffee in the filter: how high it stands at a place g, from its level. pool, hit: see near.js
const POOL = /* glsl */`
float bell(float x) { return exp(-x * x); } // pow(x, 2.0) says nothing about an x below 0
float poolAt(vec2 g, vec4 pool, vec2 hit) { float r = length(g), R = pool.y, d = length(g - hit), k = 1.0 - sat(r * r / (R * R)); return pool.z * k * k + 0.0012 * exp(-(R - r) / 0.0011) + pool.w * (0.0011 * bell((d - 0.0062) / 0.0021) - 0.0024 * bell(d / 0.0034)) + 0.0007 * (vnoise(g * 190.0 + 3.0) - 0.5) * k * smoothstep(0.0, 0.002, pool.z); }
`;
export const VERT = /* glsl */`
${IDS}
in vec3 position; in vec4 aN, aK; in vec2 aUv; uniform mat4 uClip, uNow, uWas; uniform mat3 uIn, uInWas, uTurn; uniform vec3 uInAt, uInAtWas, uAt; uniform vec4 uPool, uPoolWas; uniform vec2 uHit, uHitWas; flat out ivec2 vKind; out vec3 vP, vM; out vec2 vT; out float vAo;
${POOL}
void main() {
  int k = int(aK.x + 0.5); vec3 p = position, was = p, n = aN.xyz;
  if (k == SLURRY) { p = vec3(position.x * uPool.y, 0.0, position.z * uPool.y); was = vec3(position.x * uPoolWas.y, 0.0, position.z * uPoolWas.y); p.y = uPool.x + poolAt(p.xz, uPool, uHit); was.y = uPoolWas.x + poolAt(was.xz, uPoolWas, uHitWas); } else { p = uIn * position + uInAt; was = uInWas * position + uInAtWas; n = uIn * n; }
  gl_Position = uClip * vec4(p, 1.0); vKind = ivec2(k, int(aK.y + 0.5));
#ifndef SHADOW
  vP = p; vM = n; vT = aUv; vAo = aN.w; vWorld = uTurn * p + uAt; vN = uTurn * n; vCur = uNow * vec4(p, 1.0); vPrv = uWas * vec4(was, 1.0);
#endif
}`;
// Paper and glass let part of the sun through: their shadow has as many holes as that.
export const SHADE = /* glsl */`flat in ivec2 vKind; uniform float uFade; void main() { if (hash12(gl_FragCoord.xy) < 1.0 - uFade * (vKind.x == ${KIND.PAPER} ? 0.64 : 1.0)) discard; }`;

export const FRAG = NEAR + /* glsl */`
${IDS}
flat in ivec2 vKind; in vec3 vP, vM; in vec2 vT; in float vAo; uniform vec4 uWaves; uniform float uFade; uniform int uOne; /* 1: a number the compiler cannot know, so that it leaves loops as loops; written out, this shader takes it a minute */
${PROBED}
${GIVE}
${POOL}
// Grains strewn over a surface: one in each square of side s with chance c, of uneven shape. -> how high the one here stands (0 to 1), tilt: which way its side falls, id: a number of its own
float grains(vec2 u, float s, float c, float big, out vec2 tilt, out float id) {
  vec2 g = u / s, i = floor(g); float best = 0.0; tilt = vec2(0.0); id = 0.0;
  for (int m = 0; m < 9 * uOne; m++) { int x = m % 3 - 1, y = m / 3 - 1; vec2 b = i + vec2(x, y); float n = hash12(b * 1.7 + 3.1); if (n > c) continue; vec2 h = hash22(b + 17.0), e = g - b - 0.5 - (h - 0.5) * 0.8; float a = h.x * 6.2832, r = big * (0.55 + 0.45 * hash12(b + 9.2)), q = 1.0 + 0.9 * h.y, w = atan(e.y, e.x); r *= 1.0 + 0.13 * sin(w * 3.0 + h.y * 9.0) + 0.09 * sin(w * 5.0 + h.x * 7.0); vec2 v = vec2(e.x * cos(a) + e.y * sin(a), (e.y * cos(a) - e.x * sin(a)) * q); float d = 1.0 - dot(v, v) / (r * r); if (d > best) { best = d; vec2 t = vec2(v.x, v.y * q) / (r * r); tilt = vec2(t.x * cos(a) - t.y * sin(a), t.y * cos(a) + t.x * sin(a)); id = fract(n * 91.7); } }
  return sqrt(best); }
#define ASK(from, way, wide, counts) { rp[rn] = from; rd[rn] = way; rb[rn] = wide; rk[rn] = counts; rn++; }
// Bubbles that lie side by side: like grains, but round, each with a thin bright skin. -> x: 1 inside one, y: 1 at its edge
vec2 bubbles(vec2 u, float s, float c, out vec2 tilt, out float id) {
  vec2 g = u / s, i = floor(g); float best = 9.0, r0 = 1.0; vec2 at = vec2(0.0); id = 0.0;
  for (int m = 0; m < 9 * uOne; m++) { int x = m % 3 - 1, y = m / 3 - 1; vec2 b = i + vec2(x, y); float n = hash12(b * 2.3 + 1.7); if (n > c) continue; vec2 h = hash22(b + 5.0), e = g - b - 0.5 - (h - 0.5) * 0.9; float r = 0.24 + 0.34 * hash12(b + 4.4) * hash12(b + 7.7) + 0.05, d = length(e) / r; if (d < best) { best = d; at = e / r; r0 = r; id = fract(n * 57.3); } }
  if (best > 1.0) { tilt = vec2(0.0); return vec2(0.0); } tilt = at * best * best; return vec2(1.0, smoothstep(0.72, 0.96, best)); }
void main() {
  if (uFade < 1.0 && ign(gl_FragCoord.xy, uFrameNo) > uFade) discard; int k = vKind.x, sort = vKind.y; vec3 p = vP, G = normalize(vM), V = uEye - p; float far = length(V); V /= far; float nz = ign(gl_FragCoord.xy, uFrameNo), px = max(length(dFdx(p)), length(dFdy(p)));
  vec3 N = G, alb = vec3(0.5), thru = vec3(0.0), F0 = vec3(0.04), extra = vec3(0.0); float rough = 0.5, ao = vAo, sharp = 1.0; bool dull = true; vec3 along = vec3(0.0, 1.0, 0.0), top = vec3(0.0); float dome = 0.0; vec3 rp[5], rd[5], rk[5]; float rb[5]; int rn = 0; /* rays into the room: from where, which way, how much each counts, how wide */ // top, dome: a clear bubble over this spot, which mirrors while the spot below shows through
  float an = atan(p.z, p.x); vec2 cs = vec2(cos(an), sin(an)); /* the way round, without a seam */ vec3 Tu = normalize(vec3(-p.z, 0.0, p.x) + 1e-7), Tv = cross(Tu, G); if (Tv.y < 0.0) Tv = -Tv;
  #define SEEN(size) sat(1.6 - 2.0 * px / (size))
  if (k == PAPER) {
    vec2 u = vT; float h = p.y - uPool.x, tide = 0.0054 + 0.0050 * vnoise(cs * 2.6 + 20.0) + 0.0016 * vnoise(cs * 12.0 + 90.0), stain = 1.0 - smoothstep(-0.0014, 0.0012, h - tide), ring = bell((h - tide + 0.0002) / 0.0006), damp = 1.0 - 0.75 * smoothstep(0.004, 0.010, h - tide + 0.003 * vnoise(cs * 8.0 + 7.5));
    // Fibres lie in all directions, some light, some dark, in clouds a few millimetres wide
    float cloud = vnoise(u * 260.0) * 0.6 + vnoise(u * 700.0 + 9.0) * 0.4, fib = 0.0; for (int i = 0; i < 4; i++) { float a = 0.5 + float(i) * 0.77, c = cos(a), q = sin(a); vec2 v = mat2(c, q, -q, c) * u; fib += (vnoise(v * vec2(900.0, 6400.0) + float(i) * 31.0) - 0.5) * SEEN(0.00016); } fib *= 0.55;
    vec2 cr = vec2(vnoise(u * vec2(700.0, 1100.0)) - vnoise(u * vec2(700.0, 1100.0) + vec2(0.35, 0.0)), vnoise(vec2(u.x * 260.0, u.y * 1500.0)) - vnoise(vec2(u.x * 260.0, u.y * 1500.0 + 0.4))) * SEEN(0.0008);
    float seam = abs(mod(an - ${num(SEAM)} + 9.42478, 6.283185) - 3.141593) * 0.0548, press = seam < 0.0035 ? sin(u.y * 5200.0) * SEEN(0.0012) : 0.0; N = normalize(G + Tu * (cr.x * 0.40 + fib * 0.10) + Tv * (cr.y * mix(0.62, 0.20, damp) + press * 0.22));
    float soaked = stain * (0.80 + 0.20 * cloud), near0 = exp(-max(h, 0.0) / 0.0050); // unbleached paper; brown as far as the coffee has climbed, darkest where it stands
    alb = mix(vec3(0.68, 0.555, 0.405), vec3(0.50, 0.365, 0.230), damp); alb = mix(alb, mix(vec3(0.205, 0.128, 0.072), vec3(0.118, 0.066, 0.034), near0), soaked); alb *= 1.0 - 0.45 * ring; alb *= 0.93 + 0.14 * cloud + 0.16 * fib;
    thru = mix(vec3(0.27, 0.205, 0.125), vec3(0.40, 0.275, 0.145), damp) * mix(vec3(1.0), vec3(0.27, 0.155, 0.078), soaked) * (1.0 - 0.5 * ring) * (0.70 + 0.60 * cloud + 0.70 * fib) * (seam < 0.0035 ? 0.55 : 1.0); rough = mix(0.75, 0.48, damp); sharp = 0.45 * damp;
    if (sort == 0) { // what the falling water has left behind: grounds in heaps, thick where the coffee stands, a few up to the edge of the stain
      float heap = smoothstep(0.32, 0.72, vnoise3(vec3(cs * 5.5 + 3.0, h * 210.0 + 2.0))), c = sat(1.05 * exp(-max(h - 0.0006, 0.0) / 0.0030) + 0.55 * heap * step(h, tide) + 0.60 * heap * bell((h - tide + 0.0009) / 0.0010)); vec2 t, t2; float id, id2, g1 = grains(u, 0.00092, c * 0.60, 0.50, t, id), g2 = grains(u + 0.017, 0.00050, c * 0.85, 0.50, t2, id2); if (g2 > g1) { g1 = g2; t = t2; id = id2; } float m = smoothstep(0.05, 0.40, g1);
      if (m > 0.0) { N = normalize(mix(N, normalize(G + (Tu * t.x + Tv * t.y) * 0.75), m)); alb = mix(alb, mix(vec3(0.034, 0.016, 0.008), vec3(0.105, 0.054, 0.026), id * id), m); thru *= 1.0 - m; rough = mix(rough, 0.34, m); } else ao *= 1.0 - 0.35 * c; }
    if (p.y < -0.0085) thru *= sort == 0 ? 0.10 : 0.0; if (sort == 1) ao *= 0.9;
  } else if (k == SLURRY) {
    vec2 g = p.xz, e = g - uHit; float d = length(e), R = uPool.y, r = length(g), wall = R - r, on = uPool.w; const float H = 2e-4; vec2 slope = vec2(poolAt(g + vec2(H, 0.0), uPool, uHit) - poolAt(g - vec2(H, 0.0), uPool, uHit), poolAt(g + vec2(0.0, H), uPool, uHit) - poolAt(g - vec2(0.0, H), uPool, uHit)) / (2.0 * H);
    // Rings: what the beads knock into the surface runs outwards, short waves fast and soon gone. uWaves: how far each of three has come, in rounds
    vec2 way = e / max(d, 1e-4); float s = 0.0; { vec3 K = vec3(2455.0, 990.0, 566.0), A = vec3(0.000030, 0.000060, 0.000095), D = vec3(0.0075, 0.016, 0.030), f = K * d - uWaves.xyz * 6.2832; s = dot(-A * K * sin(f), exp(-d / D) / sqrt(1.0 + d / 0.004)) * on; } slope += way * s * smoothstep(0.0, 0.004, wall) * smoothstep(0.003, 0.006, d);
    slope += (vec2(vnoise(g * 260.0 + uWaves.w * 0.7), vnoise(g * 260.0 + 40.0 - uWaves.w * 0.6)) - 0.5) * (0.018 + 0.026 * on) * SEEN(0.003);
    N = normalize(vec3(-slope.x, 1.0, -slope.y)); rough = 0.05; F0 = vec3(0.022); float c = cos(uWaves.w * 0.11), q = sin(uWaves.w * 0.11); vec2 v = vec2(g.x * c - g.y * q, g.x * q + g.y * c); // what floats turns slowly with the stream
    // Foam: air in the skin of the coffee, tan where it is thick. The water that runs in pushes it outwards, so it lies as a wreath along the paper, as wide as a finger, with bays and tongues; a few rags of it drift on the dark broth. Its bubbles have all sizes, the big ones at the wall.
    vec2 w = v + 0.0065 * (vec2(vnoise(v * 95.0 + 3.0), vnoise(v * 95.0 + 47.0)) - 0.5) + 0.0022 * (vec2(vnoise(v * 330.0 + 13.0), vnoise(v * 330.0 + 71.0)) - 0.5); float swirl = 0.55 * vnoise(w * 85.0 + 9.0) + 0.30 * vnoise(w * 240.0 + 5.0) + 0.15 * vnoise(w * 640.0), hole = smoothstep(0.0050, 0.0095, d + 0.004 * (vnoise(v * 260.0) - 0.5)), near1 = bell((d - 0.0125) / 0.0055), bay = 0.0060 + 0.0058 * vnoise(cs * 1.9 + 11.0) + 0.0030 * (vnoise3(vec3(cs * 5.0 + 8.0, uWaves.w * 0.05)) - 0.5), wreath = 1.0 - smoothstep(-0.0012, 0.0022, wall - bay + 0.0075 * (swirl - 0.5)), rags = smoothstep(0.60, 0.80, swirl + 0.05 * near1 * on); vec2 tr; float ir; vec2 rag = bubbles(v + 0.77, 0.00118, max(wreath, 0.92 * rags), tr, ir); float foam = max(smoothstep(0.72, 1.0, wreath), rag.x * 0.86) * mix(1.0, hole, on); /* where it thins out it comes apart into single small bubbles */
    vec2 t; float id; vec2 fine = bubbles(v, 0.00052, 0.96, t, id); float mf = SEEN(0.0005) * foam; float haze = smoothstep(0.35, 0.80, swirl); alb = mix(mix(vec3(0.026, 0.0112, 0.0048), vec3(0.060, 0.029, 0.0130), haze), mix(vec3(0.155, 0.082, 0.037), vec3(0.330, 0.190, 0.092), wreath * (0.40 + 0.80 * swirl)), foam); { float mr = SEEN(0.0011) * rag.x * foam; alb *= 1.0 + mr * (0.34 * rag.y - 0.16 + 0.30 * (ir - 0.5)); N = normalize(N + vec3(tr.x, 0.0, tr.y) * 0.34 * mr); } alb *= 1.0 + mf * (0.62 * fine.y - 0.30 + 0.24 * (id - 0.5)); rough = mix(0.05, 0.42, foam); N = normalize(N + vec3(t.x, 0.0, t.y) * 0.30 * mf); thru = vec3(0.045, 0.026, 0.012) * foam;
    { float sp = grains(v + 0.031, 0.00125, 0.16 + 0.34 * smoothstep(0.45, 0.8, vnoise(v * 110.0 + 7.0)), 0.36, t, id), m = smoothstep(0.10, 0.5, sp) * mix(1.0, hole, on); N = normalize(mix(N, normalize(vec3(t.x * 0.8, 1.4, t.y * 0.8)), m * 0.8)); alb = mix(alb, mix(vec3(0.030, 0.014, 0.007), vec3(0.085, 0.043, 0.021), id), m * 0.92); rough = mix(rough, 0.30, m); }
    // Single bubbles, clear, each with a dark foot, a bright skin at its edge and the window on its back
    // The three big sorts stand out of the coffee as domes: the look from the eye meets them before it meets the surface.
    { vec2 V2 = vec2(V.x * c - V.z * q, V.x * q + V.z * c), hit = vec2(uHit.x * c - uHit.y * q, uHit.x * q + uHit.y * c); float cot = min(length(V2) / max(V.y, 0.06), 5.0), bt = 0.0, foot = 1.0; vec3 bn = vec3(0.0); const float SUNK = 0.30;
      for (int i = 0; i < 3 * uOne; i++) { float s1 = i == 0 ? 0.0062 : i == 1 ? 0.0038 : 0.0023; vec2 mid = floor((v + float(i) * 0.37 + 0.011 + V2 / max(length(V2), 1e-4) * s1 * 0.15 * cot) / s1); if (SEEN(s1 * 0.5) <= 0.0) continue;
        for (int j = 0; j < 25 * uOne; j++) { vec2 b = mid + vec2(j % 5 - 2, j / 5 - 2); float n = hash12(b * 2.3 + 1.7); if (n > 0.90) continue; vec2 h2 = hash22(b + 5.0), m2 = (b + 0.5 + (h2 - 0.5) * 0.9) * s1 - float(i) * 0.37 - 0.011, e2 = v - m2; float w2 = R - length(m2), dh = length(m2 - hit), r2 = s1 * (0.29 + 0.34 * hash12(b + 4.4) * hash12(b + 7.7)); if (w2 < 0.0 || dh < 0.0055 + r2 || n > 0.015 + 0.012 * float(i) + (i == 0 ? 0.62 * exp(-w2 / 0.0040) : i == 1 ? 0.75 * exp(-w2 / 0.0060) : 0.80 * (1.0 - smoothstep(0.010, 0.014, w2)) * exp(-w2 / 0.0140)) + (i == 2 ? 0.16 * bell((dh - 0.0125) / 0.0055) * on : 0.0)) continue;
          foot = min(foot, mix(0.50, 1.0, smoothstep(0.02, 0.20, abs(length(e2) / (r2 * 0.954) - 1.0)))); float B2 = dot(e2, V2) + V.y * SUNK * r2, D2 = B2 * B2 - dot(e2, e2) + (1.0 - SUNK * SUNK) * r2 * r2; if (D2 <= 0.0) continue; float t2 = sqrt(D2) - B2; if (t2 > bt) { bt = t2; bn = vec3(e2 + V2 * t2, V.y * t2 + SUNK * r2) / r2; dome = SEEN(s1 * 0.5); } } }
      alb *= foot; if (bt > 0.0) { top = normalize(vec3(bn.x * c + bn.y * q, bn.z, bn.y * c - bn.x * q)); alb *= mix(1.0, 0.70, smoothstep(0.45, 0.95, 1.0 - dot(top, V)) * dome); } }
    if (dome <= 0.0) for (int i = 3; i < 5 * uOne; i++) { float big = i == 3 ? 0.0014 : 0.00085; vec2 b = bubbles(v + float(i) * 0.37 + 0.011, big, 0.015 + 0.012 * float(i) + 0.80 * wreath * exp(-wall / 0.0140) + 0.16 * near1 * on, t, id); if (b.x > 0.0 && d > 0.0055) { float l = length(t), m = SEEN(big * 0.5); top = normalize(vec3(t.x, 0.62 * sqrt(max(1.02 - l, 0.0)) + 0.12, t.y)); dome = m; alb *= mix(1.0, mix(0.90, 0.50, smoothstep(0.80, 0.97, l)), m); alb += vec3(0.20, 0.135, 0.080) * smoothstep(0.55, 0.88, l) * (1.0 - smoothstep(0.90, 0.99, l)) * m; break; } }
    ao *= 0.80 + 0.20 * smoothstep(0.0, 0.02, wall);
  } else if (k == GLAZE) { alb = vec3(0.845, 0.835, 0.80); rough = 0.09; if (p.y < ${num(SET.drip - SET.rim + 0.0005)}) { rough = 0.7; alb *= 0.9; } float w = vnoise(vT * 90.0) - vnoise(vT * 90.0 + vec2(0.5, 0.0)); N = normalize(G + Tu * w * 0.012 + Tv * (vnoise(vT * 110.0 + 7.0) - 0.5) * 0.010); }
  else if (k == STEEL) { dull = false; vec2 u = vT; float a = (vnoise(vec2(u.x * 38.0, u.y * 9500.0)) - 0.5) * SEEN(0.00022) + (vnoise(vec2(u.x * 17.0 + 7.0, u.y * 4100.0)) - 0.5) * 0.7 * SEEN(0.0005); vec3 S = normalize(cross(G, Tu)); N = normalize(G + S * a * (sort >= 2 ? 0.014 : 0.026) + Tu * (vnoise(u * 130.0) - 0.5) * 0.006); along = Tu; F0 = vec3(0.60, 0.575, 0.54); rough = sort == 3 ? 0.12 : 0.22; }
  else if (k == WALNUT) { vec2 g = vT; float w = vnoise(vec2(g.x * 170.0 + 2.2 * vnoise(vec2(g.x * 60.0, g.y * 22.0)), g.y * 14.0)), pore = smoothstep(0.66, 0.90, vnoise(vec2(g.x * 6200.0, g.y * 420.0))) * SEEN(0.0003), thin = vnoise(vec2(g.x * 1900.0, g.y * 34.0)); alb = mix(vec3(0.098, 0.047, 0.024), vec3(0.235, 0.128, 0.066), w * 0.72 + thin * 0.28); alb *= 1.0 - 0.38 * pore; rough = 0.36 + 0.2 * pore; N = normalize(G + Tu * (thin - 0.5) * 0.05 * SEEN(0.001)); }
  else if (k == CORK) { vec2 t; float id, g = grains(p.xz + p.y, 0.0015, 0.95, 0.80, t, id); alb = mix(vec3(0.40, 0.255, 0.135), vec3(0.56, 0.385, 0.215), id * 0.7 + 0.3 * g); alb *= 0.74 + 0.26 * smoothstep(0.0, 0.30, g); alb *= 1.0 - 0.5 * step(0.93, id); rough = 0.8; F0 = vec3(0.03); }
  else if (k == STONEWARE) {
    vec3 q = p - vec3(${num(MUG.x)}, ${num(DOWN)}, ${num(MUG.z)}); float a = atan(q.z, q.x), h = q.y; vec3 Q = normalize(vec3(-q.z, 0.0, q.x) + 1e-6), W = cross(Q, G); float line = 0.0125 + 0.0016 * vnoise(vec2(a * 3.0 + 9.0, 1.5)) + 0.0006 * vnoise(vec2(a * 14.0, 5.5)), bare = 1.0 - smoothstep(-0.0002, 0.0002, h - line), drip = exp(-max(h - line, 0.0) / 0.0011) * (1.0 - bare); vec2 u = sort == 1 ? vT * vec2(2.2, 1.0) + 0.3 : vec2(a * ${num(MUG.r)}, h);
    vec2 t; float id, s = grains(u, 0.0021, 0.42, 0.24, t, id), s2 = grains(u + 0.013, 0.0009, 0.30, 0.26, t, id); alb = mix(vec3(0.72, 0.665, 0.56), vec3(0.66, 0.595, 0.485), vnoise(u * 70.0)); alb = mix(alb, vec3(0.20, 0.105, 0.052), max(smoothstep(0.15, 0.75, s) * 0.85, smoothstep(0.2, 0.7, s2) * 0.6 * SEEN(0.0006))); float edge = smoothstep(${num(MUG.h - 0.0042)}, ${num(MUG.h - 0.0008)}, h); alb = mix(alb, vec3(0.33, 0.185, 0.095), edge * 0.85); alb = mix(alb, vec3(0.47, 0.335, 0.225) * (0.85 + 0.3 * vnoise(u * 900.0)), bare); alb *= 1.0 - 0.25 * drip;
    rough = mix(0.20, 0.85, bare); F0 = vec3(mix(0.045, 0.03, bare)); N = normalize(G + Q * (vnoise(u * 160.0) - 0.5) * 0.03 + W * ((vnoise(u * 190.0 + 4.0) - 0.5) * 0.03 + drip * 0.25)); }
  else if (k == COFFEE) { rough = 0.03; F0 = vec3(0.021); const vec3 ABS = vec3(80.0, 290.0, 760.0); // per metre
    if (sort == 1) { F0 = vec3(0.004); /* the jug's side of it */ vec3 d = refract(-V, G, 0.75); float t = -2.0 * dot(p.xz, d.xz) / max(dot(d.xz, d.xz), 1e-4); vec3 x = p + d * t; ASK(vec3(x.x, x.y, x.z) * 1.002, -V, 0.05, exp(-ABS * t)); float s = found(2).y; extra += uSunCol * s * exp(-ABS * t * 0.8) * 0.55 * pow(sat(dot(-V, uSunL)), 6.0); alb = vec3(0.010, 0.0042, 0.0018); sharp = 0.0; }
    else { float R = sort == 0 ? 0.0515 : 0.0368, r = length(vT), w = R - r, film = exp(-w / 0.0009); alb = mix(vec3(0.0115, 0.0050, 0.0022), vec3(0.21, 0.082, 0.024), film); N = normalize(G + vec3(vnoise(vT * 130.0 + uWaves.w) - 0.5, 0.0, vnoise(vT * 130.0 + 30.0 + uWaves.w) - 0.5) * 0.012); } }
  else if (k == INNER) { alb = vec3(0.10); F0 = vec3(0.3); rough = 0.3; }
  if (dot(N, V) < 0.02) N = normalize(N + V * (0.03 - dot(N, V)));
  // The other things on the table stand in the light, and the table throws some of it back.
  float open = 1.0; bool pot = k == STEEL || k == WALNUT || k == INNER, mug = k == STONEWARE || k == COFFEE && sort == 2; if (!pot) open *= past(p, N, uPot); if (!mug) open *= past(p, N, vec4(${num(MUG.x)}, ${num(DOWN + 0.045)}, ${num(MUG.z)}, 0.045)); if (pot || mug) open *= past(p, N, vec4(0.0, -0.05, 0.0, 0.052)) * past(p, N, vec4(0.0, ${num(DOWN + 0.055)}, 0.0, 0.056));
  float low = 0.5 - 0.5 * N.y; vec3 E = vec3(0.0), Eb = vec3(0.0); for (int i = 0; i < (thru.r > 0.0 ? 2 : 1) * uOne; i++) { vec3 e = lightAt(p, i == 0 ? N : -G); if (i == 0) E = e; else Eb = e; } E *= open * ao; { vec2 e = p.xz; float inside = step(uTop.x, e.x) * step(e.x, uTop.y) * step(uTop.z, e.y) * step(e.y, uTop.w); E += maple(e) * (found(0).rgb + uSunCol * found(2).z * max(uSunL.y, 0.0) / PI) * low * low * inside * ao * 0.8; }
  float nl = dot(N, uSunL), ns = fract(nz * 1.37 + 0.21), S = 0.0, Sb = 0.0, back = thru.r > 0.0 ? max(-dot(G, uSunL), 0.0) * 0.8 + 0.2 * sat(0.3 - nl) : 0.0; vec3 g3 = uTurn * G; /* back: sun on the other side of the paper */ if (uLightDir.y > -0.01) for (int i = 0; i < 2 * uOne; i++) { if ((i == 0 ? nl : back) <= 0.0) continue; float s = sunShadow(i == 0 ? vWorld : vWorld + uLightDir * 0.0035, i == 0 ? g3 : uLightDir, uLightDir, ns); if (i == 0) S = s; else Sb = s; }
  float nv = sat(dot(N, V)); vec3 R = reflect(-V, N), F = F0 + (max(vec3(1.0 - rough), F0) - F0) * pow(1.0 - nv, 5.0); if (dot(R, G) < 0.0) R = normalize(R - G * dot(R, G) * 1.05);
  if (!dull) { for (int i = 0; i < 5; i++) { rp[i] = p + G * 1e-4; rd[i] = normalize(R + cross(N, along) * ((float(i - 2) + nz - 0.5) * 0.085)); rk[i] = F0 * mix(0.55, 1.0, ao) * open * (i == 2 ? 0.32 : i == 1 || i == 3 ? 0.23 : 0.11); rb[i] = 0.055; } rn = 5; extra = F0 * uSunCol * min(S * brushed(N, along, V, uSunL, 0.055, 0.26), 40.0); }
  else { ASK(p + G * 1e-4, R, rough * rough * 0.8 + 0.012, F * mix(0.35, 1.0, ao) * open * mix(1.0, 0.3, smoothstep(0.35, 0.8, rough) * (1.0 - sharp))); if (dome > 0.0) { vec3 r2 = reflect(-V, top); float f = 0.03 + 0.97 * pow(1.0 - sat(dot(top, V)), 5.0); ASK(p + G * 1e-4, vec3(r2.x, abs(r2.y), r2.z), 0.02, vec3(min(2.0 * f, 0.8) * dome)); if (S > 0.0) extra += uSunCol * min(S * glint(top, V, uSunL, 0.05) * 0.05, 50.0) * dome; }
  } for (int i = 0; i < rn; i++) extra += around(rp[i], rd[i], rb[i]) * rk[i]; if (!dull) { own(extra, N, nz); return; }
  vec3 D = alb * E * (1.0 - F.g), L = D + extra;
  L += uSunCol * min(S * glint(N, V, uSunL, max(rough, 0.05)) * (F0 + (1.0 - F0) * pow(1.0 - sat(dot(V, normalize(V + uSunL))), 5.0)), vec3(60.0));
  if (thru.r > 0.0) L += thru * (Eb * (k == PAPER ? 0.8 : 0.4) + uSunCol * Sb * back / PI * (1.0 + 1.6 * pow(sat(dot(-V, uSunL)), 4.0)));
  give(L, D, E, N, nz);
}`;
void JUG; void SLOPE; void TIP;
