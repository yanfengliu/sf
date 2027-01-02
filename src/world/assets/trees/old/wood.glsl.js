// The bark of an old plane from arm's length: worked out at the place itself, in metres of the tree, so that nothing repeats and nothing is stretched, whatever shape the wood has.
// A plane throws its bark off in flakes. What lies open is of four ages: cream where a flake has just gone, olive tan, grey, and at the foot and on the knots old brown scales. Each age lies a millimetre or two above the next, its rim stands up a little before it goes.
// Then what has settled on it: algae and moss where the sun does not come and water runs, crusts of lichen, dust from the ground. Scars show grey wood with rings and cracks.
import { DITHER } from '../shaders.js';

export const OLD_F = DITHER + /* glsl */`in vec4 vD; in vec2 vB; flat in float vLayer; in vec3 vAt; flat in float vSeed; in float vCov; uniform highp sampler3D tGrain; uniform float uPix;
float gPx, gStem; // width of a pixel on the wood, metres; 1 on the trunk, 0 on the arms
vec4 g3(vec3 q) { vec3 i = floor(q), f = q - i; f = f * f * (3.0 - 2.0 * f); return textureLod(tGrain, (i + f + 0.5) / 32.0, 0.0); } // four smooth random fields, one cell a unit
float shown(float cells) { return sat(1.6 - gPx * cells * 1.3); } // fields finer than a pixel fade to their mean
// Height of the bark above the cream skin in metres. L: how much of each age lies there (olive, grey, brown), and the moss.
float bark(vec3 p, float burl, float old, float moss, out vec4 L) {
  vec3 q = p * vec3(1.0, 0.60, 1.0) + vSeed * vec3(7.3, 3.1, 5.7); vec4 w = g3(q * 5.0), v = g3(q * 23.0 + 5.0), u = g3(q * 84.0 + 13.0), t = g3(q * 260.0 + 7.0); q += (w.xyz - 0.5) * 0.11 + (v.xyz - 0.5) * 0.022 + (u.xyz - 0.5) * 0.0095 * shown(84.0) + (t.xyz - 0.5) * 0.0034 * shown(260.0);
  vec4 a = g3(q * 8.0 + 11.0), b = g3(q * 18.0 + 3.0), c = g3(q * 47.0 + 17.0); float e = max(0.0008, gPx * 0.6);
  float n1 = a.x * 0.60 + b.x * 0.28 + c.x * 0.12 - 0.475 + old * 0.12, n2 = a.y * 0.38 + b.y * 0.42 + c.y * 0.20 - 0.505 + old * 0.15, n3 = b.z * 0.50 + c.z * 0.50 - 0.66 + old * 0.34 - 0.10 * (1.0 - smoothstep(-0.02, 0.06, n2)) * (1.0 - old); // the oldest scales sit where the bark is old
  L.x = smoothstep(-8.0 * e, 8.0 * e, n1); L.y = L.x * smoothstep(-14.0 * e, 14.0 * e, n2); L.z = smoothstep(-26.0 * e, 26.0 * e, n3);
  float rim = (L.x * exp(-n1 * n1 * 2600.0) + L.y * exp(-n2 * n2 * 900.0) + L.z * exp(-n3 * n3 * 500.0)) * shown(120.0) * smoothstep(0.48, 0.72, u.w); // here and there an edge has lifted
  float h = 0.0009 * L.x + 0.0013 * L.y + 0.0019 * L.z + 0.0007 * rim + (u.x - 0.5) * 0.0007 * shown(84.0);
  vec4 f = g3(p * vec3(230.0, 150.0, 230.0) + 9.0), k = g3(p * vec3(88.0, 21.0, 88.0) + (v.xyz - 0.5) * 1.4); float fine = (f.x - 0.5) * shown(230.0), split = (1.0 - smoothstep(0.02, 0.11, abs(k.x * 2.0 - 1.0))) * smoothstep(0.42, 0.58, k.z) * shown(200.0) * gStem; // furrows along the stem, broken off where they like
  h += fine * mix(mix(0.00030, 0.00050, L.y), 0.0010, max(L.z, burl)) - split * 0.0013 * max(L.z * 0.9, burl * 0.7);
  if (burl > 0.01) { vec4 r = g3(p * 95.0 + 21.0); h += burl * (0.0042 * r.x * shown(95.0) + 0.0016 * f.y * shown(230.0)); }
  L.w = moss > 0.0 ? smoothstep(0.50 - 12.0 * e, 0.50 + 12.0 * e, moss * (0.55 + 0.9 * (b.w * 0.6 + c.w * 0.4)) + (f.z - 0.5) * 0.16 * shown(230.0)) : 0.0; h += L.w * (0.0022 + 0.0035 * f.w * shown(230.0));
  return h;
}
// Crusts of lichen, as wide as a coin or a saucer: round with a crinkled rim. -> how much of one lies here, how near its rim, which kind
vec3 crust(vec3 p, float much) {
  vec3 q = p / 0.042, o = floor(q - 0.5), best = vec3(0.0); float rag = (g3(p * 75.0).x - 0.5) * 0.44 + (g3(p * 190.0).y - 0.5) * 0.40 + (g3(p * 480.0).z - 0.5) * 0.26 * shown(480.0);
  for (int j = 0; j < 8; j++) { vec3 c = o + vec3(j & 1, j >> 1 & 1, j >> 2); vec4 r = texelFetch(tGrain, ivec3(mod(c + floor(vSeed * 32.0), 32.0)), 0); if (r.w > much) continue; float s = 0.10 + 0.42 * pow(r.w / max(much, 0.01), 2.2), d = (length(q - c - 0.5 - (r.xyz - 0.5) * 0.7) + rag * 0.5) / s, e = gPx / 0.042 / s; float k = 1.0 - smoothstep(0.94 - e, 1.0 + e, d); if (k > best.x) best = vec3(k, smoothstep(0.45, 0.95, d), fract(r.w * 91.7)); }
  return best;
}
void main() {
  float n = dn(uFrameNo); if (faded(n) || n > smoothstep(0.10, 0.25, distance(vWorld, uCam))) discard;
  vec3 N = normalize(vN), p = vAt, dx = dFdx(vAt), dy = dFdy(vAt), P1 = dFdx(vWorld), P2 = dFdy(vWorld); gPx = uPix * length(uCam - vWorld); float burl = vB.x, cut = vB.y, sky = vD.x, y = p.y; gStem = smoothstep(0.93, 1.0, vD.w);
  vec4 far = g3(p * 2.1 + vSeed * 31.0), mid = g3(p * 7.0 + vSeed * 17.0);
  // Old scales stay at the foot, in the clefts and under the head. Moss grows where water runs and the sun does not come: on the north side, on top of the arms, in the forks.
  float old = sat(1.05 * exp(-max(0.0, y) / 0.26) + 0.55 * burl + 0.5 * (far.x - 0.45) + 0.22 * smoothstep(0.65, 0.30, sky) * step(0.6, y)), up = smoothstep(0.15, 0.85, N.y), north = smoothstep(0.05, -0.85, N.z), thick = vD.w;
  float moss = (0.80 * up * thick + 0.62 * north * smoothstep(2.6, 0.5, y) + 0.45 * burl * max(up, north)) * (0.35 + 1.1 * far.y) * (1.0 - step(0.02, cut)); moss = moss < 0.32 ? 0.0 : moss;
  vec4 L, l; float h = bark(p, burl, old, moss, L), hx = bark(p + dx, burl, old, moss, l) - h, hy = bark(p + dy, burl, old, moss, l) - h;
  // Slopes of the bark, and the shade its edges throw when the sun comes along the trunk.
  vec3 R1 = cross(P2, N), R2 = cross(N, P1); float det = dot(P1, R1); if (abs(det) < 1e-16) det = 1e-16; float calm = 1.0 - 0.85 * sat(cut * 20.0); vec3 slope = (hx * R1 + hy * R2) / det * calm; slope *= min(1.0, 1.7 / max(length(slope), 1e-4)); vec3 nn = normalize(N - slope);
  float sun = 1.0, rise = dot(uSunDir, N); if (rise > 0.0 && gPx < 0.004) { vec3 t = uSunDir - N * rise; float q = length(t); vec3 go = (dot(t, R1) * dx + dot(t, R2) * dy) / det / max(q, 1e-3); float shut = 0.0; for (int j = 0; j < 3; j++) { float s = 0.0016 * pow(2.3, float(j)); shut = max(shut, (bark(p + go * s, burl, old, moss, l) - h - s * rise / max(q, 1e-3)) / (0.0007 + gPx * 0.5)); } sun = 1.0 - 0.9 * sat(shut) * calm; }
  // Colours, each age with its own changes from place to place.
  vec4 f = g3(p * vec3(230.0, 150.0, 230.0) + 9.0), g = g3(p * vec3(310.0, 360.0, 310.0) + 2.0), run = g3(vec3(p.x * 26.0, y * 1.7, p.z * 26.0) + 3.0); float v = f.x - 0.5;
  vec3 cream = mix(vec3(0.54, 0.49, 0.33), vec3(0.45, 0.45, 0.27), smoothstep(0.35, 0.75, mid.x)), tan_ = mix(vec3(0.285, 0.250, 0.165), vec3(0.235, 0.235, 0.160), mid.y), grey = mix(vec3(0.190, 0.172, 0.138), vec3(0.225, 0.215, 0.185), mid.z), brown = mix(vec3(0.118, 0.092, 0.064), vec3(0.165, 0.138, 0.105), f.y);
  vec3 c = cream * (1.0 + 0.10 * v); c = mix(c, tan_ * (1.0 + 0.16 * v), L.x); c = mix(c, grey * (1.0 + 0.22 * v), L.y); c = mix(c, brown * (1.0 + 0.5 * v), L.z); float ro = mix(mix(0.66, 0.78, L.x), 0.92, max(L.y, L.z));
  c = mix(c, c * vec3(0.58, 0.48, 0.38), smoothstep(0.80, 0.90, g.x) * (1.0 - L.z) * 0.60 * shown(300.0)); c *= 1.0 + 0.16 * (g.y - 0.5) * shown(300.0) + 0.14 * (run.y - 0.5); // pores, and dust in the grain
  c = mix(c, mix(vec3(0.120, 0.095, 0.068), vec3(0.285, 0.240, 0.180), smoothstep(0.25, 0.80, g3(p * 95.0 + 21.0).x * 0.55 + f.y * 0.25 + 0.20 * mid.w)), burl * (0.80 - 0.45 * L.x * smoothstep(0.50, 0.62, mid.x)));
  c *= mix(0.72, 1.10, smoothstep(0.25, 0.65, run.x)) * (0.84 + 0.32 * far.z); // rain has drawn its runs
  if (cut > 0.0) { float q = 1.0 - cut, ring = 0.5 + 0.5 * sin(q * (38.0 + 16.0 * far.w) + 7.0 * mid.x + 3.0 * g3(p * 60.0).y), crack = (1.0 - smoothstep(0.01, 0.07, abs(g3(p * vec3(70.0) + 40.0).x * 2.0 - 1.0))) * smoothstep(0.40, 0.60, g3(p * 45.0 + 9.0).z), in_ = smoothstep(0.02, 0.14, cut); vec3 wood = mix(vec3(0.120, 0.106, 0.088), vec3(0.245, 0.222, 0.186), ring * 0.22 + 0.48 * f.x + 0.30 * mid.y) * (1.0 - 0.60 * crack); wood *= mix(0.45, 1.0, smoothstep(0.02, 0.30, cut)); c = mix(c, wood, in_); ro = mix(ro, 0.93, in_); }
  float film_ = north * smoothstep(3.4, 0.3, y) * smoothstep(0.30, 0.70, mid.w * 0.6 + far.y * 0.6) * (1.0 - L.w); c = mix(c, c * vec3(0.62, 0.78, 0.40) + vec3(0.004, 0.009, 0.0), film_ * 0.50);
  vec3 k = crust(p, 0.42 * smoothstep(0.50, 0.80, far.w * 0.6 + 0.4 * mid.z) * (1.0 - step(0.02, cut)) * smoothstep(0.1, 0.5, y)); if (k.x > 0.0) { vec3 lc = k.z > 0.90 ? vec3(0.40, 0.27, 0.07) : mix(vec3(0.23, 0.25, 0.19), vec3(0.33, 0.33, 0.27), k.z); c = mix(c, lc * (0.70 + 0.40 * k.y) * (0.70 + 0.60 * f.z), k.x * (0.35 + 0.35 * f.w) * (1.0 - L.w)); ro = mix(ro, 0.95, k.x); }
  c = mix(c, mix(vec3(0.050, 0.066, 0.016), vec3(0.150, 0.175, 0.045), f.w * 0.75 + 0.25 * mid.y) * (0.75 + 0.5 * f.z), L.w * 0.94); ro = mix(ro, 1.0, L.w);
  float foot = smoothstep(0.34, 0.0, y + 0.10 * (mid.y - 0.5)); c = mix(c, vec3(0.110, 0.088, 0.062) * (0.8 + 0.5 * f.x), foot * 0.55); // splashed by rain, rubbed by shoes and mowers
  c *= 0.40 + 0.60 * sun; writeG(c, nn, ro, 0.0, 0.0, 0.0, sky * mix(1.0, 0.72, smoothstep(0.10, 0.0, y)) * (1.0 - 0.35 * (1.0 - smoothstep(0.0, 0.0012, h)) * (L.x + L.y)));
}`;
export const OLD_S = DITHER + /* glsl */`void main() { if (faded(dn(5.0))) discard; }`;
