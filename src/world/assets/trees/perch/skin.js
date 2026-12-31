// How the branch of ../perch.js looks from a hand's breadth: bark, lichen, buds and the leaves of a blue gum. Lengths inside are millimetres.
// Every corner is measured from ORIGIN (grow.js) and goes to the picture through matrices multiplied in JavaScript: with world coordinates 32 bits would let it tremble by an eighth of a millimetre.

const SWAY = /* glsl */`
uniform mat4 uClip; uniform vec3 uLean[2], uMid[2], uOwn[2]; uniform vec2 uGusts; uniform float uFoot, uFade; flat out float vFade;
#ifndef SHADOW
uniform mat4 uNow, uWas;
#endif
// w: share of the branch's own bend, of its twig's, phase of the twig, weight of the limb. i: 0 now, 1 one picture ago
vec3 twigs(float ph, float t, float g) { float a = ph * 6.2831853; vec3 dir = vec3(uWind.x, 0.0, uWind.y), side = vec3(-uWind.y, 0.0, uWind.x); return (dir * (0.35 + 0.45 * sin(t * 2.9 + a) + 0.2 * sin(t * 6.1 + a * 2.3)) + side * (0.4 * sin(t * 3.7 + a * 1.7) + 0.2 * sin(t * 7.3 + a)) + vec3(0.0, 0.35 * sin(t * 4.3 + a * 1.3), 0.0)) * g * 0.022; }
vec3 swing(vec3 p, vec4 w, int i, float t) { float h = max(0.0, p.y + uFoot); return uLean[i] * (0.0010 * h * h / (1.0 + 0.09 * h)) + uMid[i] * w.w + uOwn[i] * w.x + twigs(w.z, t, i == 0 ? uGusts.x : uGusts.y) * w.y; }
void stand(vec3 now, vec3 was, vec3 n) {
  vFade = uFade; gl_Position = uClip * vec4(now, 1.0);
#ifndef SHADOW
  vWorld = now; vN = n; vCur = uNow * vec4(now, 1.0); vPrv = uWas * vec4(was, 1.0);
#endif
}
`;
const NOISES = /* glsl */`
const mat3 ASKEW = mat3(0.36, 0.48, -0.80, -0.80, 0.60, 0.0, 0.48, 0.64, 0.60); // turned against the wood, so that nothing that grows on it stands in rows
float n3(vec3 p) { float z = floor(p.z), f = p.z - z; f *= f * (3.0 - 2.0 * f); return mix(vnoise(p.xy + z * vec2(37.0, 17.0)), vnoise(p.xy + (z + 1.0) * vec2(37.0, 17.0)), f); }
// Round spots strewn through space, one to a cell at most. x: how far inside the nearest one p lies (1 in its middle, 0 at the edge), y: its chance number, zw: where p lies as seen from it, along and across.
vec4 spots(vec3 p, float many, vec2 size, vec3 around) {
  vec3 b = floor(p - 0.5); vec4 best = vec4(-1e3, 0.0, 0.0, 0.0);
  for (int i = 0; i < 8; i++) { vec3 c = b + vec3(i & 1, i >> 1 & 1, i >> 2), r = hash33(c + 17.0); if (r.x > many) continue; vec3 o = p - c - 0.5 - (hash33(c + 51.0) - 0.5) * 0.74; float R = mix(size.x, size.y, r.y), k = 1.0 - length(o) / R; if (k > best.x) best = vec4(k, r.z, o.z / R, dot(o, around) / R); }
  return best; }
`;
// Height of the bark over the smooth stick, in millimetres. m: place on the straightened stick in millimetres, age: 0 old wood to 1 this year's, high: how far this side looks up, px: size of a pixel; what is finer than that is left out.
export const RELIEF = NOISES + /* glsl */`
struct Bark { float h, plate, torn, crack, crust, moss, orange, cup, rimmed, pore, dip, groove, speck; };
// A ragged sheet of paper: 1 where it lies, by how far the noise is over the threshold.
Bark bark(vec3 m, float age, float high, float px) {
  Bark b; float old = 1.0 - smoothstep(0.25, 0.8, age), fine = 1.0 - smoothstep(0.06, 0.25, px), mid = 1.0 - smoothstep(0.35, 1.4, px); vec2 bow = vec2(n3(m * 0.09 + 3.0), n3(m * 0.11 + 9.0)) - 0.5; vec3 w = vec3(m.xy + bow * 2.6, m.z), round = normalize(vec3(-m.y, m.x, 0.0) + vec3(1e-6, 0.0, 0.0));
  // wrinkles along the wood, three sizes; dip: how deep in them this spot lies
  float g1 = n3(vec3(w.xy * 1.25, w.z * 0.075)) - 0.5, g2 = n3(vec3(w.xy * 3.6, w.z * 0.26) + 11.0) - 0.5, g3 = n3(vec3(w.xy * 9.5, w.z * 1.15) + 23.0) - 0.5, g4 = n3(w * vec3(17.0, 17.0, 7.0)) - 0.5, r2 = abs(n3(vec3(w.xy * 2.1, w.z * 0.12) + 37.0) - 0.5) * 2.0;
  float crease = (1.0 - smoothstep(0.0, 0.30 + px, r2)) * mid;
  // the outer bark comes off like paper, in long shreds; one layer lies on the other
  float p = n3(vec3(w.xy * 0.115, w.z * 0.021) + 5.0) + 0.17 * (n3(vec3(w.xy * 0.45, w.z * 0.12)) - 0.5) + 0.10 * mid * (n3(w * vec3(1.5, 1.5, 0.55)) - 0.5) + 0.05 * fine * (n3(w * vec3(4.4, 4.4, 1.9)) - 0.5), T = 0.615 + 0.5 * (1.0 - old), e = 0.003 + 0.010 * px;
  float one = smoothstep(T - e, T + e, p), two = smoothstep(T + 0.085 - e, T + 0.085 + e, p + 0.05 * (n3(w * vec3(0.8, 0.8, 0.2) + 71.0) - 0.5)); b.plate = one * (0.62 + 0.38 * two); b.torn = one * (1.0 - smoothstep(T, T + 0.022, p)) + two * (1.0 - smoothstep(T + 0.085, T + 0.105, p));
  // fissures, short and thin
  float c1 = abs(n3(vec3(w.xy * 0.62, w.z * 0.050) + 21.0) - 0.5) * 2.0, some = smoothstep(0.50, 0.64, n3(w * vec3(0.21, 0.21, 0.055) + 60.0) + 0.06 * one); b.crack = (1.0 - smoothstep(0.012, 0.045 + 0.10 * px, c1 + 0.03 * g3)) * some * old * mid;
  // breathing pores: small warts drawn out across the stick, open in the middle
  vec4 s = spots(vec3(m.xy, m.z * 1.7) / 4.6, 0.30, vec2(0.10, 0.21), round); float lip = smoothstep(0.0, 0.5, s.x) * (1.0 - one) * mid, slit = (1.0 - smoothstep(0.04, 0.22 + px * 0.5, abs(s.z + 0.2 * g2))) * smoothstep(0.2, 0.5, s.x) * (1.0 - one) * fine; b.pore = lip;
  b.speck = smoothstep(0.62, 0.80, n3(m * vec3(2.3, 2.3, 1.7) + 81.0)) * smoothstep(0.45, 0.7, n3(m * 0.23 + 15.0)) * fine;
  // lichen. First a crust as thin as paint, in wide patches with ragged rims and black dots
  vec3 warp = (vec3(n3(m * 0.33 + 14.0), n3(m * 0.33 + 24.0), n3(m * 0.33 + 34.0)) - 0.5) * 3.4, tilted = ASKEW * ((m + warp * 1.7) * vec3(0.11, 0.11, 0.07)); float where = n3(m * vec3(0.03, 0.03, 0.012) + 70.0) + 0.12 * high, cr = 0.5 + 0.70 * (n3(tilted + 33.0) + n3(ASKEW * tilted * 1.27 + 63.0) - 1.0) + 0.26 * (n3(tilted * 3.7 + 5.0) - 0.5) + 0.16 * mid * (n3(ASKEW * m * 1.1 + 12.0) - 0.5) + 0.10 * (where - 0.5); b.crust = smoothstep(0.585 - 0.01 * px, 0.615 + 0.02 * px, cr) * (0.35 + 0.65 * old); b.moss = b.orange = b.cup = b.groove = b.rimmed = 0.0; float hl = b.crust * (0.05 + 0.06 * mid * (n3(m * 2.7 + 3.0) - 0.4));
  // then rosettes with lobes round their rim, crumbs and cups in the middle; two sizes, and where they meet they grow into each other
  float many = (0.24 + 0.42 * high) * (0.35 + 0.65 * old) * smoothstep(0.36, 0.60, where); vec4 l = spots((m + warp) / 14.0, many, vec2(0.12, 0.62), round), l2 = spots((m + warp) / 6.0 + 40.0, many * 1.1, vec2(0.10, 0.55), round); if (l2.x > l.x + 0.05) l = l2;
  if (l.x > -0.5) {
    float gold = step(0.66, l.y), rho = 1.0 - l.x, a = atan(l.w, l.z) + 1.1 * (n3(m * 0.55 + 4.0) - 0.5), k = floor(mix(11.0, 7.0, gold) + 5.0 * fract(l.y * 17.0)), at = a / 6.2831853 * k, i = floor(at), far = hash12(vec2(mod(i, k), l.y * 91.0)), half_ = step(0.62, rho);
    float u = abs(fract(at) - 0.5) * 2.0, u2 = abs(fract(at * 2.0 + 0.5 * far) - 0.5) * 2.0, lobe = sqrt(max(0.0, 1.0 - 0.92 * u * u)), tip = 0.56 + 0.30 * far + 0.15 * lobe - 0.05 * u2 + 0.42 * (n3(m * 0.8 + 4.0) - 0.5), in_ = tip - rho + 0.07 * fine * (n3(m * 4.0) - 0.5);
    float on = smoothstep(-0.005 - 0.05 * px, 0.010 + 0.05 * px, in_), mids = 1.0 - smoothstep(0.38, 0.70, rho + 0.3 * (n3(m * 0.9 + 44.0) - 0.5)), crumbs = n3(m * mix(3.1, 2.2, gold) + 8.0); b.orange = gold * on; b.moss = on; b.groove = on * (1.0 - mids) * smoothstep(0.80, 0.97, max(u, u2 * half_)) * mid * 0.8;
    hl = mix(hl, 0.0, on) + on * (0.10 + 0.20 * (1.0 - exp(-max(in_, 0.0) * 16.0)) + (1.0 - mids) * 0.16 * lobe * mid + mids * 0.30 * (crumbs - 0.3) * mid + 0.06 * fine * (n3(m * 7.0) - 0.5)) - b.groove * 0.10;
    if (px < 0.35) { vec4 q = spots(ASKEW * (m + 0.35 * warp) / mix(1.0, 2.1, gold), mix(0.55, 0.95, gold), vec2(0.20, 0.50), round); float c = smoothstep(0.0, 0.10, q.x) * smoothstep(0.06, 0.22, in_) * (1.0 - smoothstep(0.2, 0.35, px)) * on; b.cup = c * smoothstep(0.16, 0.30, q.x); b.rimmed = c * (1.0 - smoothstep(0.14, 0.30, q.x)); hl += c * mix(0.10, 0.34, gold) * (1.0 - 0.45 * smoothstep(0.12, 0.35, q.x)); }
  }
  float wr = (g1 * 0.17 * mid + g2 * 0.075 * mid + (g3 * 0.036 + g4 * 0.012) * fine) * (0.45 + 0.55 * old) - crease * 0.06;
  b.dip = g1 * 0.45 + g2 * 0.75 * mid + g3 * 0.9 * fine + g4 * 0.55 * fine - 0.45 * crease; b.h = (n3(w * vec3(0.17, 0.17, 0.05)) - 0.5) * 0.6 + one * 0.16 + two * 0.13 + b.torn * 0.10 + wr - b.crack * 0.26 + (lip * 0.11 - slit * 0.10) * mid;
  b.h = mix(b.h, b.h * 0.5, b.moss) + hl; b.crack = max(b.crack, slit * 0.6) * (1.0 - b.moss); return b; }
`;
export const DITHER = /* glsl */`flat in float vFade; float dn(float f) { return fract(52.9829189 * fract(dot(gl_FragCoord.xy + 5.588238 * f, vec2(0.06711056, 0.00583715)))); } bool faded(float n) { return vFade < 0.9999 && (vFade > 0.0 ? n > vFade : n < -vFade); }
`;
// Normal of a surface whose height is known here and one step to the right and up. k: how many times wider than a pixel the step was.
export const SLOPE = /* glsl */`vec3 slope(vec3 N, vec3 p, float hx, float hy, float k) { vec3 a = dFdx(p) * k, b = dFdy(p) * k, r1 = cross(b, N), r2 = cross(N, a); float d = dot(a, r1); vec3 g = sign(d) * (hx * r1 + hy * r2); return normalize(abs(d) * N - g); }
`;

export const WOOD_V = SWAY + RELIEF + /* glsl */`
in vec3 position; in vec3 normal; in vec4 aS; in vec4 aW; in vec4 aK; in vec2 aL; uniform float uMesh;
#ifndef SHADOW
out vec4 vS; out vec4 vK; out vec2 vL; flat out float vSort;
#endif
void main() {
  vec3 p = position; if (aK.x < 0.5 && uMesh < 4.0) p += normal * (bark(aS.xyz * 1000.0, aK.w, normal.y, uMesh).h * 0.001 * smoothstep(0.0, 0.004, aS.w) * (1.0 - smoothstep(0.0, 0.5, aK.z)));
#ifdef SHADOW
  vec3 w = p + swing(position, aW, 0, uTime); stand(w, w, normal);
#else
  vS = aS; vK = aK; vL = aL; vSort = aK.x; stand(p + swing(position, aW, 0, uTime), p + swing(position, aW, 1, uPrevTime), normal);
#endif
}`;
export const WOOD_F = DITHER + SLOPE + RELIEF + /* glsl */`
in vec4 vS; in vec4 vK; in vec2 vL; flat in float vSort; uniform sampler2DArray tBarkA, tBarkB; uniform vec2 uLimb; // layer of the limb's bark, how thick the limb is
void main() {
  // the second chance number takes the same even steps from one moment of a picture to the next as the first (TURN in engine/shutter.js, seven times), in another order, or the end of the limb is peppered
  float n = dn(uFrameNo), limb = vK.z, q = fract(52.9829189 * fract(dot(gl_FragCoord.yx, vec2(0.06711056, 0.00583715))) + uFrameNo * 151.23784); if (faded(n) || q < smoothstep(0.86, 0.995, limb)) discard;
  vec3 N = normalize(vN); if (!gl_FrontFacing) N = -N; vec3 m = vS.xyz * 1000.0, qx = dFdx(m), qy = dFdy(m), c; float px = max(length(qx), length(qy)), k = max(1.0, 0.012 / max(length(qx), 1e-6)), rough = 0.85, ao = vK.y; vec3 at = vWorld * 1000.0; int sort = int(vSort + 0.5);
  if (sort == 0) {
    Bark b = bark(m, vK.w, N.y, px); float hx = bark(m + qx * k, vK.w, N.y, px).h - b.h, hy = bark(m + qy * k, vK.w, N.y, px).h - b.h, keep = 1.0 - smoothstep(0.1, 0.7, limb); vec3 R = slope(N, at, hx * keep, hy * keep, k);
    float t1 = n3(m * vec3(0.10, 0.10, 0.02) + 31.0), t2 = n3(m * vec3(0.55, 0.55, 0.05) + 7.0), t3 = n3(m * 0.35 + 90.0), t4 = n3(m * 1.7 + 47.0);
    c = mix(vec3(0.330, 0.268, 0.190), vec3(0.255, 0.235, 0.150), smoothstep(0.35, 0.7, t1)); c = mix(c, vec3(0.345, 0.220, 0.132), 0.6 * smoothstep(0.52, 0.80, t2)); c *= 0.80 + 0.28 * t3 + 0.16 * t4; c = mix(c, vec3(0.36, 0.26, 0.165), 0.65 * b.pore);
    vec3 paper = mix(vec3(0.205, 0.152, 0.108), vec3(0.262, 0.215, 0.168), n3(m * vec3(0.5, 0.5, 0.09) + 13.0)) * (0.78 + 0.34 * t3 + 0.16 * t4); c = mix(c, paper, b.plate * 0.92); c = mix(c, vec3(0.42, 0.32, 0.215), b.torn * 0.55);
    c = mix(c, vec3(0.150, 0.150, 0.082), 0.45 * smoothstep(0.42, 0.8, n3(m * vec3(0.06, 0.06, 0.03) + 55.0) + 0.10 * b.dip) * (0.55 + 0.45 * N.y)); // a breath of green and dirt on what looks up
    c *= clamp(1.0 + 0.95 * b.dip, 0.35, 1.5); c = mix(c, vec3(0.055, 0.045, 0.034), 0.6 * b.speck);
    vec3 young = mix(vec3(0.235, 0.125, 0.070), vec3(0.215, 0.205, 0.075), smoothstep(0.3, 0.7, t1)) * (0.75 + 0.5 * t2); float y = smoothstep(0.25, 0.85, vK.w); c = mix(c, young * (1.0 + 0.4 * b.dip), y); rough = mix(0.86, 0.55, y);
    float dots = smoothstep(0.72, 0.80, n3(ASKEW * m * 3.1 + 19.0)) * (1.0 - smoothstep(0.15, 0.4, px)); c = mix(c, mix(vec3(0.290, 0.300, 0.225), vec3(0.385, 0.375, 0.300), t4) * (0.86 + 0.28 * t3) * (1.0 - 0.75 * dots), b.crust * 0.78);
    vec3 grey = mix(vec3(0.280, 0.305, 0.195), vec3(0.430, 0.445, 0.320), n3(m * 0.9 + 2.0)); grey *= 0.78 + 0.44 * t4; grey = mix(grey, vec3(0.085, 0.060, 0.040), b.cup * 0.9); grey = mix(grey, vec3(0.50, 0.51, 0.40), b.rimmed * 0.7); grey *= 1.0 - 0.72 * b.groove;
    vec3 gold = mix(vec3(0.430, 0.205, 0.024), vec3(0.500, 0.330, 0.070), n3(m * 0.8 + 6.0)); gold = mix(gold, vec3(0.330, 0.300, 0.130), 0.5 * smoothstep(0.55, 0.8, n3(m * 0.45 + 16.0))); gold *= 0.70 + 0.55 * t4; gold = mix(gold, vec3(0.430, 0.130, 0.012), b.cup * 0.9); gold = mix(gold, vec3(0.560, 0.360, 0.075), b.rimmed * 0.6); gold *= 1.0 - 0.68 * b.groove;
    c = mix(c, mix(grey, gold, step(0.001, b.orange)), b.moss * 0.96); rough = mix(rough, 0.95, b.moss); c *= 1.0 - 0.78 * b.crack; ao *= 1.0 - 0.5 * b.crack; ao *= clamp(1.0 + 0.45 * min(b.dip, 0.0) * (1.0 - b.moss), 0.5, 1.0);
    if (limb > 0.0) { // the limb's own bark, just as trees/shaders.js draws it
      vec4 A = texture(tBarkA, vec3(vL, uLimb.x), -0.5), B = texture(tBarkB, vec3(vL, uLimb.x), -0.5); vec2 t = (B.xy * 2.0 - 1.0) * (0.35 + 0.65 * uLimb.y); vec3 L = perturb(N, vWorld, vL, vec3(t, sqrt(max(0.05, 1.0 - dot(t, t))))); float s = smoothstep(0.08, 0.62, limb + 0.22 * (n3(m * 0.045) - 0.5) + 0.10 * (A.a - 0.5));
      c = mix(c, A.rgb * A.rgb, s); R = normalize(mix(R, L, s)); rough = mix(rough, B.z, s); ao = mix(ao, B.w * 0.87, s); }
    N = R;
  } else if (sort == 1) { c = mix(vec3(0.34, 0.37, 0.27), vec3(0.50, 0.53, 0.41), n3(m * 0.7)) * (0.7 + 0.45 * sat(vS.w * 4000.0)); rough = 0.95; }
  else if (sort == 2) { // a strip of old bark: grey and cracked outside, warm and smooth inside
    vec3 q = vec3(m.x * 1.0, 0.0, m.z) + 200.0; float g = n3(vec3(q.x * 1.4, 0.0, q.z * 0.07)), f = n3(vec3(q.x * 5.0, 3.0, q.z * 0.4)), cr = 1.0 - smoothstep(0.04, 0.16, abs(n3(vec3(q.x * 0.7, 9.0, q.z * 0.06)) - 0.5) * 2.0); vec3 outer = mix(vec3(0.165, 0.130, 0.098), vec3(0.27, 0.235, 0.195), g) * (0.75 + 0.5 * f) * (1.0 - 0.6 * cr), inner = mix(vec3(0.36, 0.205, 0.115), vec3(0.45, 0.30, 0.185), g) * (0.82 + 0.36 * f); c = mix(outer, inner, vK.w);
    vec3 r = slope(N, at, 0.10 * (n3(vec3((q.x + qx.x * k) * 1.4, 0.0, (q.z + qx.z * k) * 0.07)) - g), 0.10 * (n3(vec3((q.x + qy.x * k) * 1.4, 0.0, (q.z + qy.z * k) * 0.07)) - g), k); N = r; rough = 0.8;
  } else if (sort == 3) { // buds: warty, blue with wax
    vec4 w = spots(m / 1.9, 0.8, vec2(0.30, 0.48), vec3(1.0, 0.0, 0.0)); vec4 wx = spots((m + qx * k) / 1.9, 0.8, vec2(0.30, 0.48), vec3(1.0, 0.0, 0.0)), wy = spots((m + qy * k) / 1.9, 0.8, vec2(0.30, 0.48), vec3(1.0, 0.0, 0.0)); float h = smoothstep(0.0, 0.8, w.x), wax = n3(m * 0.5); c = mix(vec3(0.27, 0.32, 0.24), vec3(0.47, 0.52, 0.45), wax); c = mix(c, vec3(0.18, 0.21, 0.10), h * 0.50 + 0.30 * smoothstep(0.6, 0.8, n3(m * 1.7))); c *= 0.8 + 0.3 * n3(m * 4.0);
    N = slope(N, at, 0.22 * (smoothstep(0.0, 0.8, wx.x) - h), 0.22 * (smoothstep(0.0, 0.8, wy.x) - h), k); rough = 0.72;
  } else if (sort == 4) { float g = n3(vec3(m.xy * 1.1, m.z * 0.25)), f = n3(m * 3.0), w = n3(m * 0.7 + 9.0); c = mix(vec3(0.120, 0.088, 0.062), vec3(0.235, 0.190, 0.142), g) * (0.55 + 0.75 * f); c = mix(c, vec3(0.265, 0.250, 0.205), 0.6 * smoothstep(0.5, 0.75, w)); c *= mix(0.12, 1.0, ao); N = slope(N, at, 0.16 * (n3(vec3((m.xy + qx.xy * k) * 1.1, (m.z + qx.z * k) * 0.25)) - g), 0.16 * (n3(vec3((m.xy + qy.xy * k) * 1.1, (m.z + qy.z * k) * 0.25)) - g), k); rough = 0.88; }
  else { float g = n3(vec3(m.xy * 3.0, m.z * 0.3)); c = mix(vec3(0.24, 0.195, 0.15), vec3(0.47, 0.36, 0.24), g); N = slope(N, at, 0.12 * (n3(vec3((m.xy + qx.xy * k) * 3.0, (m.z + qx.z * k) * 0.3)) - g), 0.12 * (n3(vec3((m.xy + qy.xy * k) * 3.0, (m.z + qy.z * k) * 0.3)) - g), k); rough = 0.92; }
  writeG(c, N, rough, 0.0, 0.0, 0.0, ao);
}`;
export const WOOD_S = DITHER + 'void main() { if (faded(dn(5.0))) discard; }';

// A leaf swings about the end of its stalk, turns on it and flutters.
export const LEAF_V = SWAY + /* glsl */`
in vec3 position; in vec3 normal; in vec4 aA; in vec4 aK; in vec4 aV; in vec4 aW;
#ifndef SHADOW
out vec4 vA; out vec4 vK; flat out float vSeed;
#endif
vec3 spin(vec3 v, vec3 om) { float a = length(om); if (a < 1e-6) return v; vec3 k = om / a; float c = cos(a), s = sin(a); return v * c + cross(k, v) * s + k * dot(k, v) * (1.0 - c); }
vec3 tilt(float t, float g) { float a = aK.x * 43.0; return vec3(0.10 * sin(t * 2.3 + a) + 0.045 * sin(t * 5.3 + a * 1.9), 0.22 * sin(t * 1.7 + a * 1.3) + 0.12 * sin(t * 4.1 + a * 2.7) + 0.05 * sin(t * 9.7 + a), 0.10 * sin(t * 2.7 + a * 2.1) + 0.045 * sin(t * 6.1 + a * 0.7) - 0.05) * g * aV.w; }
void main() {
  vec3 o = position - aV.xyz, om = tilt(uTime, uGusts.x);
#ifdef SHADOW
  vec3 w = aV.xyz + spin(o, om) + swing(aV.xyz, aW, 0, uTime); stand(w, w, normal);
#else
  vA = aA; vK = aK; vSeed = aK.x; stand(aV.xyz + spin(o, om) + swing(aV.xyz, aW, 0, uTime), aV.xyz + spin(o, tilt(uPrevTime, uGusts.y)) + swing(aV.xyz, aW, 1, uPrevTime), spin(normal, om));
#endif
}`;
export const LEAF_F = DITHER + SLOPE + NOISES + /* glsl */`
in vec4 vA; in vec4 vK; flat in float vSeed;
struct Vein { float h, rib, vein, net, gland; };
// a: across, along, half width there, all in millimetres. The midrib sends out side veins at an even angle, they end in a seam that follows the margin; between them a net with oil glands in its meshes.
Vein veins(vec3 a, float len, float px) {
  Vein v; float x = abs(a.x), s = sign(a.x), y = a.y, t = y / len, fine = 1.0 - smoothstep(0.08, 0.25, px), mid = 1.0 - smoothstep(0.3, 1.2, px), wob = (vnoise(a.xy * 0.16 + vSeed * 91.0) - 0.5) * 2.2; float rr = 0.62 * (1.2 - t);
  v.rib = 1.0 - smoothstep(rr * 0.55, rr + px * 0.5, x); float edge = a.z - x, seam = 1.0 - smoothstep(0.07, 0.17 + px * 0.6, abs(edge - 1.7 - 0.5 * sin(y * 1.3 + s))); seam *= smoothstep(3.0, 6.0, a.z);
  float q = (y - x * 1.15 - x * x * 0.018 + wob + s * 1.3) / 4.4, f = abs(fract(q) - 0.5) * 4.4 * 0.72, r = hash12(vec2(floor(q), s + vSeed * 57.0)), side = (1.0 - smoothstep(0.05, 0.14 + px * 0.6, abs(f - 0.0))) * smoothstep(1.2, 2.2, edge) * (0.55 + 0.45 * r);
  float q2 = (y - x * 0.95 + wob * 1.4 + 1.7) / 1.45, f2 = abs(fract(q2) - 0.5) * 1.45 * 0.7, half_ = (1.0 - smoothstep(0.02, 0.09 + px * 0.6, f2)) * smoothstep(1.5, 2.6, edge) * 0.35 * mid; v.vein = max(max(side, seam * 0.8) * mix(0.4, 1.0, mid), half_);
  vec2 g = a.xy * 1.35 + 0.8 * vec2(vnoise(a.xy * 1.1), vnoise(a.xy * 1.1 + 31.0)); v.net = (1.0 - smoothstep(0.03, 0.22, abs(vnoise(g) - 0.5) * 2.0)) * fine;
  vec2 c = a.xy / 0.62, i = floor(c), o = hash22(i + floor(vSeed * 400.0)); v.gland = (1.0 - smoothstep(0.09, 0.17 + px, length(fract(c) - 0.25 - 0.5 * o))) * fine * step(0.25, o.x);
  v.h = v.rib * 0.16 + v.vein * 0.050 + v.net * 0.012 + v.gland * 0.014 + (vnoise(a.xy * 0.45 + vSeed * 13.0) - 0.5) * 0.10 * mid + (vnoise(a.xy * 7.0) - 0.5) * 0.007 * fine; return v; }
void main() {
  float n = dn(uFrameNo); if (faded(n)) discard; vec3 N = normalize(vN); if (!gl_FrontFacing) N = -N; vec3 a = vA.xyz * 1000.0, ax = dFdx(a), ay = dFdy(a), at = vWorld * 1000.0; float len = vA.w * 1000.0, px = max(length(ax.xy), length(ay.xy)), k = max(1.0, 0.012 / max(length(ax.xy), 1e-6)), t = a.y / len, age = vK.w, tr = 0.34, rough = 0.40, ao = 1.0; vec3 c;
  vec3 tone = mix(vec3(0.040, 0.066, 0.031), vec3(0.060, 0.088, 0.044), hash12(vec2(vSeed * 71.0, 3.0))), dry = mix(vec3(0.30, 0.17, 0.055), vec3(0.20, 0.105, 0.045), hash12(vec2(vSeed * 37.0, 8.0)));
  if (vK.y > 0.6) { c = mix(vec3(0.150, 0.075, 0.040), vec3(0.130, 0.125, 0.050), smoothstep(-24.0, -4.0, a.y)) * (0.75 + 0.5 * vnoise(a.xy * vec2(3.0, 0.7))); tr = 0.0; rough = 0.5; }
  else {
    // one leaf in three has been gnawed through
    float r0 = hash12(vec2(vSeed * 113.0, 5.0)); vec2 hole = vec2((hash12(vec2(vSeed * 19.0, 2.0)) - 0.5) * 14.0, len * (0.25 + 0.45 * hash12(vec2(vSeed * 23.0, 7.0)))); float hr = 1.1 + 1.6 * hash12(vec2(vSeed * 29.0, 1.0)), hd = length(a.xy - hole) + 0.5 * (vnoise(a.xy * 1.2 + 5.0) - 0.5) - hr; if (r0 < 0.34 && hd < 0.0) discard;
    Vein v = veins(a, len, px); float hx = veins(a + ax * k, len, px).h - v.h, hy = veins(a + ay * k, len, px).h - v.h; N = slope(N, at, hx, hy, k);
    float big = vnoise(a.xy * 0.07 + vSeed * 53.0), small = vnoise(a.xy * 0.5 + vSeed * 17.0), edge = a.z - abs(a.x);
    c = tone * (0.72 + 0.55 * big) * (0.90 + 0.20 * small); c = mix(c, vec3(0.080, 0.108, 0.046), 0.5 * smoothstep(0.55, 0.9, big) * (1.0 - age)); c = mix(c, vec3(0.125, 0.150, 0.068), v.vein * 0.34); c = mix(c, vec3(0.075, 0.105, 0.050), v.net * 0.30); c = mix(c, vec3(0.235, 0.215, 0.095), v.rib * 0.80); c *= 1.0 + 0.35 * v.gland; tr *= 1.0 - 0.55 * v.rib + 0.35 * v.gland - 0.25 * v.vein;
    // wax lies on it like a breath, thicker on some
    float wax = smoothstep(0.35, 0.8, vnoise(a.xy * 0.11 + vSeed * 29.0) * 0.7 + 0.5 * hash12(vec2(vSeed * 11.0, 4.0))); c = mix(c, vec3(0.150, 0.190, 0.165), wax * 0.26); rough = mix(0.36, 0.56, wax) + 0.06 * (small - 0.5);
    // a warm line along the margin, spots, and brown from the tip inwards on old ones
    float rim = 1.0 - smoothstep(0.15, 0.55 + px, edge); c = mix(c, vec3(0.150, 0.090, 0.040), rim * 0.55); vec4 sp = spots(vec3(a.xy / 8.5, vSeed * 40.0 + 0.5), 0.30, vec2(0.05, 0.16), vec3(1.0, 0.0, 0.0)); float spot = smoothstep(-0.05, 0.2, sp.x), halo = smoothstep(-1.4, 0.0, sp.x) * (1.0 - spot); c = mix(c, vec3(0.200, 0.190, 0.060), halo * 0.35); c = mix(c, vec3(0.115, 0.060, 0.030), spot * 0.9); tr *= 1.0 - 0.6 * spot;
    float brown = smoothstep(0.35, 0.75, age * 1.25 * (0.45 + 0.75 * t) + 0.35 * (vnoise(a.xy * vec2(0.18, 0.09) + vSeed * 7.0) - 0.5)); c = mix(c, dry * (0.7 + 0.6 * small), brown * 0.9); tr *= 1.0 - 0.45 * brown; rough = mix(rough, 0.7, brown);
    float bite = max(smoothstep(0.62, 0.97, vK.z), r0 < 0.34 ? 1.0 - smoothstep(0.0, 0.5 + px, hd) : 0.0); c = mix(c, vec3(0.155, 0.085, 0.045), bite * 0.9); tr *= 1.0 - 0.7 * bite; if (vK.y > 0.1) { c = mix(c, vec3(0.165, 0.125, 0.055), 0.55 * (1.0 - bite)); tr *= 0.5; }
  }
  writeG(c, N, rough, 0.0, 1.0, tr, ao);
}`;
export const LEAF_S = DITHER + 'void main() { if (faded(dn(5.0))) discard; }';
