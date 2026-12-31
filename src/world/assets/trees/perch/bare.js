// How the dead top of a poplar looks from a hand's breadth (../roost.js): grey wood, silver where the weather gets at it, with long cracks from drying; what is left of the bark lies on it in olive scales; lichen on everything that looks up. Lengths inside are millimetres.
// The noise, the lichen and the way a height becomes a slope are those of the living branch, skin.js.
import { DITHER, RELIEF, SLOPE } from './skin.js';

export const BOUGHS_AT_MOST = 8;
const SWAY = /* glsl */`
uniform mat4 uClip; uniform vec3 uLean[2], uOwn[${BOUGHS_AT_MOST * 2}]; uniform vec2 uGusts; uniform float uFoot, uFade; flat out float vFade;
#ifndef SHADOW
uniform mat4 uNow, uWas;
#endif
vec3 twigs(float ph, float t, float g) { float a = ph * 6.2831853; vec3 dir = vec3(uWind.x, 0.0, uWind.y), side = vec3(-uWind.y, 0.0, uWind.x); return (dir * (0.3 + 0.4 * sin(t * 4.9 + a) + 0.2 * sin(t * 9.1 + a * 2.3)) + side * (0.4 * sin(t * 5.7 + a * 1.7) + 0.2 * sin(t * 11.3 + a)) + vec3(0.0, 0.35 * sin(t * 6.3 + a * 1.3), 0.0)) * g * 0.007; }
// w: share of the branch's own bend, of its twig's, phase of the twig, number of the branch. i: 0 now, 1 one picture ago
vec3 swing(vec3 p, vec4 w, int i, float t) { float h = max(0.0, p.y + uFoot); return uLean[i] * (0.0010 * h * h / (1.0 + 0.09 * h)) + uOwn[int(w.w + 0.5) + i * ${BOUGHS_AT_MOST}] * w.x + twigs(w.z, t, i == 0 ? uGusts.x : uGusts.y) * w.y; }
void stand(vec3 now, vec3 was, vec3 n) {
  vFade = uFade; gl_Position = uClip * vec4(now, 1.0);
#ifndef SHADOW
  vWorld = now; vN = n; vCur = uNow * vec4(now, 1.0); vPrv = uWas * vec4(was, 1.0);
#endif
}
`;
// m: place on the straightened stick, r: its radius, high: how far this side looks up, px: size of a pixel
const DEAD = RELIEF + /* glsl */`
struct Dead { float h, bare, edge, gap, crack, grain, stain, streak; Bark b; };
Dead dead(vec3 m, float r, float high, float px) {
  Dead d; float fine = 1.0 - smoothstep(0.05, 0.22, px), mid = 1.0 - smoothstep(0.3, 1.3, px), thick = smoothstep(2.6, 6.5, r), a = m.z * 0.0021; m.xy = mat2(cos(a), -sin(a), sin(a), cos(a)) * m.xy; // the grain of a poplar turns slowly round it
  vec3 w = vec3(m.xy + (vec2(n3(m * 0.11 + 3.0), n3(m * 0.13 + 9.0)) - 0.5) * 1.6, m.z); d.b = bark(m, 0.0, high, px);
  // where the bark has come off: long islands with ragged rims, wide on what the weather meets
  float f = n3(vec3(w.xy * 0.070, w.z * 0.0125) + 41.0) + 0.24 * (n3(vec3(w.xy * 0.30, w.z * 0.055) + 7.0) - 0.5) + 0.11 * mid * (n3(w * vec3(1.1, 1.1, 0.30) + 17.0) - 0.5) + 0.05 * fine * (n3(w * vec3(3.7, 3.7, 1.3)) - 0.5) + 0.07 * high, T = mix(0.66, 0.475, thick), e = 0.004 + 0.012 * px;
  d.bare = smoothstep(T - e, T + e, f); d.edge = (1.0 - d.bare) * (1.0 - smoothstep(0.0, 0.030, T - f)); d.gap = d.bare * (1.0 - smoothstep(0.0, 0.022, f - T));
  // bare wood: fibres, finer and finer, cracks as long as a hand, and the dark paths of the rain
  float g1 = n3(vec3(w.xy * 1.9, w.z * 0.030)) - 0.5, g2 = n3(vec3(w.xy * 5.6, w.z * 0.085) + 11.0) - 0.5, g3 = n3(vec3(w.xy * 14.0, w.z * 0.30) + 23.0) - 0.5; d.grain = g1 * 0.5 + g2 * 0.6 * mid + g3 * 0.55 * fine;
  float c = abs(n3(vec3(w.xy * 0.52, w.z * 0.0085) + 61.0) - 0.5) * 2.0, where = smoothstep(0.42, 0.62, n3(vec3(w.xy * 0.16, w.z * 0.016) + 77.0)), c2 = abs(n3(vec3(w.xy * 1.6, w.z * 0.022) + 67.0) - 0.5) * 2.0;
  d.crack = max((1.0 - smoothstep(0.010 + 0.022 * where, 0.030 + 0.045 * where + 0.05 * px, c)) * where, 0.55 * (1.0 - smoothstep(0.015, 0.03 + 0.07 * n3(w * vec3(0.7, 0.7, 0.09) + 97.0) + 0.07 * px, c2)) * smoothstep(0.42, 0.72, n3(w * vec3(0.3, 0.3, 0.03) + 87.0)) * smoothstep(0.36, 0.62, n3(w * vec3(1.1, 1.1, 0.075) + 107.0)) * mid) * thick;
  d.stain = n3(vec3(w.xy * 0.22, w.z * 0.019) + 27.0); d.streak = smoothstep(0.55, 0.80, n3(vec3(w.xy * 0.75, w.z * 0.014) + 52.0));
  float wood = -0.62 + g1 * 0.15 * mid + g2 * 0.085 * mid + g3 * 0.034 * fine - d.crack * 0.55, rind = d.b.h + 0.16 * d.edge + (n3(vec3(w.xy * 0.8, w.z * 0.12) + 5.0) - 0.5) * 0.22 * mid, grown = max(d.b.moss, 0.6 * d.b.crust);
  d.h = mix(rind, mix(wood, wood * 0.5 - 0.2 + d.b.h, d.b.moss), d.bare); d.gap *= 1.0 - grown; return d; }
`;
export const TOP_V = SWAY + DEAD + /* glsl */`
in vec3 position; in vec3 normal; in vec4 aS; in vec4 aW; in vec4 aK; in vec2 aL; uniform float uMesh;
#ifndef SHADOW
out vec4 vS; out vec4 vK; flat out float vSort;
#endif
void main() {
  vec3 p = position; if (aK.x < 0.5 && uMesh < 4.0) p += normal * (dead(aS.xyz * 1000.0, aS.w * 1000.0, normal.y, uMesh).h * 0.001 * smoothstep(0.0, 0.004, aS.w));
#ifdef SHADOW
  vec3 w = p + swing(position, aW, 0, uTime); stand(w, w, normal);
#else
  vS = aS; vK = aK; vSort = aK.x; stand(p + swing(position, aW, 0, uTime), p + swing(position, aW, 1, uPrevTime), normal);
#endif
}`;
export const TOP_F = DITHER + SLOPE + DEAD + /* glsl */`
in vec4 vS; in vec4 vK; flat in float vSort;
void main() {
  float n = dn(uFrameNo); if (faded(n)) discard;
  vec3 N = normalize(vN); if (!gl_FrontFacing) N = -N; vec3 m = vS.xyz * 1000.0, qx = dFdx(m), qy = dFdy(m), c, at = vWorld * 1000.0; float r = vS.w * 1000.0, px = max(length(qx), length(qy)), k = max(1.0, 0.012 / max(length(qx), 1e-6)), rough = 0.86, ao = vK.y;
  float t1 = n3(m * vec3(0.09, 0.09, 0.02) + 31.0), t3 = n3(m * 0.35 + 90.0), t4 = n3(m * 1.7 + 47.0);
  if (vSort < 0.5) {
    Dead d = dead(m, r, N.y, px); float hx = dead(m + qx * k, r, N.y, px).h - d.h, hy = dead(m + qy * k, r, N.y, px).h - d.h; vec3 up = N; N = slope(N, at, hx, hy, k); Bark b = d.b;
    // what is left of the bark: olive and grey, darker in its furrows, brown where it has just come loose
    vec3 rind = mix(vec3(0.165, 0.155, 0.112), vec3(0.120, 0.118, 0.080), smoothstep(0.3, 0.7, t1)); rind = mix(rind, vec3(0.192, 0.175, 0.142), 0.55 * smoothstep(0.45, 0.75, t3)); rind *= 0.80 + 0.36 * t4; rind = mix(rind, vec3(0.235, 0.198, 0.148), 0.6 * b.pore); rind *= clamp(1.0 + 0.9 * b.dip, 0.4, 1.45); rind = mix(rind, vec3(0.190, 0.120, 0.072), 0.65 * d.edge); rind *= 1.0 - 0.7 * b.crack;
    // bare wood: silver in the weather, honey where the bark has kept it until lately
    vec3 wood = mix(vec3(0.275, 0.258, 0.228), vec3(0.212, 0.194, 0.166), smoothstep(0.35, 0.65, d.stain)); wood = mix(wood, vec3(0.275, 0.202, 0.128), 0.60 * smoothstep(0.52, 0.72, t1) * (1.0 - 0.6 * sat(up.y))); wood = mix(wood, vec3(0.098, 0.086, 0.074), 0.62 * d.streak); wood *= clamp(1.0 + 0.85 * d.grain, 0.45, 1.5) * (0.88 + 0.22 * t4); wood = mix(wood, vec3(0.045, 0.036, 0.028), 0.88 * d.crack); wood *= 1.0 - 0.55 * d.gap;
    c = mix(rind, wood, d.bare); rough = mix(0.90, 0.80, d.bare); c = mix(c, vec3(0.085, 0.105, 0.045), 0.34 * smoothstep(0.45, 0.8, n3(m * vec3(0.06, 0.06, 0.03) + 55.0)) * sat(0.4 + 0.6 * up.y));
    float dots = smoothstep(0.72, 0.80, n3(ASKEW * m * 3.1 + 19.0)) * (1.0 - smoothstep(0.15, 0.4, px)); c = mix(c, mix(vec3(0.205, 0.216, 0.168), vec3(0.300, 0.300, 0.246), t4) * (0.86 + 0.28 * t3) * (1.0 - 0.7 * dots), b.crust * 0.70);
    vec3 grey = mix(vec3(0.215, 0.240, 0.160), vec3(0.350, 0.368, 0.272), n3(m * 0.9 + 2.0)); grey *= 0.78 + 0.44 * t4; grey = mix(grey, vec3(0.080, 0.060, 0.042), b.cup * 0.9); grey = mix(grey, vec3(0.42, 0.43, 0.34), b.rimmed * 0.7); grey *= 1.0 - 0.72 * b.groove;
    vec3 gold = mix(vec3(0.440, 0.215, 0.022), vec3(0.520, 0.345, 0.065), n3(m * 0.8 + 6.0)); gold = mix(gold, vec3(0.330, 0.310, 0.130), 0.5 * smoothstep(0.55, 0.8, n3(m * 0.45 + 16.0))); gold *= 0.70 + 0.55 * t4; gold = mix(gold, vec3(0.450, 0.140, 0.012), b.cup * 0.9); gold = mix(gold, vec3(0.560, 0.360, 0.075), b.rimmed * 0.6); gold *= 1.0 - 0.68 * b.groove;
    c = mix(c, mix(grey, gold, step(0.001, b.orange)), b.moss * 0.96); rough = mix(rough, 0.95, b.moss); ao *= (1.0 - 0.55 * max(d.crack * d.bare, b.crack * (1.0 - d.bare))) * (1.0 - 0.35 * d.gap) * clamp(1.0 + 0.4 * min(mix(b.dip, d.grain, d.bare), 0.0) * (1.0 - b.moss), 0.55, 1.0);
  } else { float g = n3(vec3(m.xy * 3.0, m.z * 0.3)); c = mix(vec3(0.20, 0.17, 0.14), vec3(0.40, 0.33, 0.25), g); N = slope(N, at, 0.12 * (n3(vec3((m.xy + qx.xy * k) * 3.0, (m.z + qx.z * k) * 0.3)) - g), 0.12 * (n3(vec3((m.xy + qy.xy * k) * 3.0, (m.z + qy.z * k) * 0.3)) - g), k); rough = 0.92; }
  writeG(c, N, rough, 0.0, 0.0, 0.0, ao);
}`;
export const TOP_S = DITHER + 'void main() { if (faded(dn(5.0))) discard; }';
