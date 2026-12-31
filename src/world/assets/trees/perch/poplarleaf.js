// How the leaves of a Lombardy poplar are drawn (../roost.js): broad and pointed, the width of three fingers, on long flat stalks that let them tremble in the least wind. A leaf is worked out on the card from the twenty numbers crown.js gives it.
// Lengths in the fragment shader are millimetres.
import { FLAG } from '../../../../engine/materials.js';
import { DITHER, SLOPE } from './skin.js';
import { SWAY } from './sway.js';

export const NEAR = 1.15, MIDDLE = 15; // metres at a normal lens up to which a leaf has its finest and its second mesh
export const CROWN_V = SWAY + /* glsl */`
in vec3 aG; in vec4 aL0; in vec4 aL1; in vec4 aL2; in vec4 aL3; in vec4 aL4; uniform vec3 uEye; uniform float uSee, uLevel; // uEye: the lens measured from ORIGIN, uSee: a long lens brings things nearer, uLevel: which mesh this is, below 0: draw every leaf
#ifndef SHADOW
out vec4 vG; flat out vec4 vLeaf;
#endif
float wide(float v) { return pow(max(sin(3.14159265 * pow(v, 0.46)), 0.0), 0.95) * (0.55 + 0.45 * smoothstep(0.0, 0.16, v)); }
vec3 turn(vec3 v, vec3 om) { float a = length(om); if (a < 1e-6) return v; vec3 k = om / a; float c = cos(a), s = sin(a); return v * c + cross(k, v) * s + k * dot(k, v) * (1.0 - c); }
// The leaf at rest: way of the stalk, way of the blade, across it, its upper side; where the stalk ends
struct Rest { vec3 out_, T, X, N, end; };
Rest rest() { Rest r; r.out_ = aL1.xyz; r.T = normalize(mix(r.out_, vec3(0.0, -1.0, 0.0), aL2.w)); r.N = normalize(aL2.xyz - r.T * dot(aL2.xyz, r.T)); r.X = cross(r.T, r.N); r.end = (r.out_ * 0.55 + r.T * 0.45) * aL1.w; return r; }
// How the wind turns it: x swings, y rocks sideways, z spins it on its stalk. It is quiet for a while and then trembles again.
vec3 stir(float t, float g) {
  float a = aL0.w * 311.0, slow = sin(t * 0.83 + a) * sin(t * 0.37 + a * 1.7 + aL0.x * 1.3), k = (0.30 + 0.95 * smoothstep(-0.25, 0.55, slow)) * g, f = 13.0 + 8.0 * fract(aL0.w * 57.0);
  return vec3(0.16 * sin(t * f * 0.31 + a * 1.3) + 0.10 * sin(t * f * 0.53 + a * 2.9) - 0.05, 0.13 * sin(t * f * 0.37 + a * 0.7) + 0.07 * sin(t * f * 0.71 + a * 2.1), 0.40 * sin(t * f + a) + 0.22 * sin(t * f * 1.63 + a * 1.9)) * k * (1.0 - 0.5 * aL3.w);
}
// A spot of the blade before the wind takes it, measured from the end of the stalk
vec3 blade(Rest r, float u, float v) {
  float L = aL3.x, x = u * wide(v) * 0.5 * aL3.y * L, c = aL3.z * 1.6 + 1e-3, a = c * v, s = aL0.w * 40.0, e = u * u;
  float up = 0.24 * abs(x) * (1.0 - 0.4 * v) + L * (0.030 * sin(v * 9.0 + s + u) * e + 0.016 * sin(v * 17.0 + s * 1.7 - u * 2.0) * e) + L * 0.012 * sin(v * 24.0 - abs(u) * 5.0) * (1.0 - e) * abs(u) * 2.0;
  return r.X * x + r.T * (L * sin(a) / c) + r.N * (up - L * (1.0 - cos(a)) / c); }
vec3 leafAt(Rest r, vec3 om, vec3 g) {
  vec3 p = aL0.xyz, B = r.T * om.z + r.X * om.x + r.N * om.y, S = r.X * om.x * 0.35 + r.N * om.y * 0.35;
  if (g.z > 0.5) { float t = g.y, w = 6.2831853 * g.x; vec3 q = r.out_ * (0.55 * aL1.w * t * (2.0 - t)) + r.T * (0.45 * aL1.w * t * t); return p + turn(q, S * t) + (r.X * cos(w) * mix(0.00055, 0.00030, t) + r.N * sin(w) * mix(0.00055, 0.00085, t)); } // the stalk is flattened from the sides
  return p + turn(r.end, S) + turn(blade(r, g.x, g.y), B); }
void main() {
  Rest r = rest(); vec3 om = stir(uTime, uGusts.x); vec4 w = vec4(aL4.x, aL4.y, aL4.z, aL4.w); vec3 now = leafAt(r, om, aG);
  float d = distance(aL0.xyz, uEye) * uSee, a = 1.0 - smoothstep(${(NEAR * 0.85).toFixed(3)}, ${NEAR.toFixed(3)}, d), b = 1.0 - smoothstep(${(MIDDLE * 0.8).toFixed(3)}, ${MIDDLE.toFixed(3)}, d), f = uLevel < -0.5 ? 1.0 : uLevel < 0.5 ? a : uLevel < 1.5 ? (a > 0.0 ? (a < 1.0 ? -a : 0.0) : b) : (b > 0.0 ? (b < 1.0 ? -b : 0.0) : 1.0);
#ifdef SHADOW
  vec3 at = now + swing(aL0.xyz, w, 0, uTime); stand(at, at, r.N);
#else
  vec3 q = turn(blade(r, aG.x, aG.y), vec3(0.0)), n; float e = 0.03, u1 = aG.x > 0.5 ? aG.x - e : aG.x + e, v0 = clamp(aG.y, 0.04, 0.93); vec3 c = blade(r, aG.x, v0), du = (blade(r, u1, v0) - c) * sign(u1 - aG.x), dv = blade(r, aG.x, v0 + e) - c; n = aG.z > 0.5 ? r.N : normalize(cross(du, dv)); if (dot(n, r.N) < 0.0) n = -n; n = turn(n, r.T * om.z + r.X * om.x + r.N * om.y);
  vG = vec4(aG, 1.0 - 1.45 * fract(aL4.w)); vLeaf = vec4(aL3.x, aL3.y, aL0.w, aL3.w); stand(now + swing(aL0.xyz, w, 0, uTime), leafAt(r, stir(uPrevTime, uGusts.y), aG) + swing(aL0.xyz, w, 1, uPrevTime), n);
#endif
  if (abs(uFade) > 0.999) vFade = f; if (f == 0.0) gl_Position = vec4(2.0, 2.0, 2.0, 1.0);
}`;
export const CROWN_F = DITHER + SLOPE + /* glsl */`
in vec4 vG; flat in vec4 vLeaf;
float wide(float v) { return pow(max(sin(3.14159265 * pow(v, 0.46)), 0.0), 0.95) * (0.55 + 0.45 * smoothstep(0.0, 0.16, v)); }
struct Vein { float h, rib, vein, net; };
// p: across and along in millimetres, e: from the edge, len: length of the blade. Two strong veins leave the foot with the midrib, the others follow at an even angle and bend towards the tip.
Vein veins(vec2 p, float e, float len, float px) {
  Vein v; float x = abs(p.x), s = p.x < 0.0 ? 0.37 : 0.0, t = p.y / len, seed = vLeaf.z * 91.0, mid = 1.0 - smoothstep(0.25, 0.9, px), fine = 1.0 - smoothstep(0.08, 0.22, px), rr = 0.62 * (1.12 - t); v.rib = 1.0 - smoothstep(rr * 0.5, rr + 0.6 * px, x);
  float gap = len * 0.118, q = (p.y - x * 0.72 - x * x * 0.0045 + 1.2 * (vnoise(p * 0.12 + seed) - 0.5)) / gap + s, i = floor(q + 0.5), f = abs(q - i) * gap * 0.80, w = 0.30 * (1.15 - 0.8 * x / (0.5 * len)); v.vein = (1.0 - smoothstep(w * 0.45, w + 0.6 * px, f)) * step(-0.4, i) * smoothstep(0.4, 2.2, e);
  float q2 = (p.y * 0.55 + x * 1.0) / 2.6 + 0.7 * vnoise(p * 0.45 + seed), f2 = abs(fract(q2) - 0.5) * 2.6; v.net = max((1.0 - smoothstep(0.05, 0.17 + px, abs(f2 - 0.02))) * mid * 0.6, (1.0 - smoothstep(0.02, 0.24, abs(vnoise(p * 1.25 + seed) - 0.5) * 2.0)) * fine * 0.55);
  v.h = v.rib * 0.20 + v.vein * 0.085 + v.net * 0.018 - 0.16 * mid * pow(abs(sin(3.14159 * q)), 0.7) * -1.0 * smoothstep(0.0, 6.0, e) + (vnoise(p * 6.0) - 0.5) * 0.008 * fine; return v; }
void main() {
  float n = dn(uFrameNo); if (faded(n)) discard; vec3 N = normalize(vN); bool under = !gl_FrontFacing; if (under) N = -N; float len = vLeaf.x * 1000.0, seed = vLeaf.z, young = vLeaf.w, tr = 0.62, rough = 0.42; vec3 c;
  if (vG.z > 0.5) { c = mix(vec3(0.150, 0.185, 0.060), vec3(0.200, 0.120, 0.060), 0.5 * smoothstep(0.35, 0.8, hash12(vec2(seed * 31.0, 4.0)))); writeG(c, N, 0.55, 0.0, 1.0, 0.15, vG.w); return; }
  vec2 p = vec2(vG.x * wide(vG.y) * 0.5 * vLeaf.y * len, vG.y * len), dx = dFdx(p), dy = dFdy(p); float px = max(length(dx), length(dy)), w = wide(vG.y) * 0.5 * vLeaf.y * len, e = w - abs(p.x), k = max(1.0, 0.03 / max(length(dx), 1e-6));
  // small round teeth, bent towards the tip
  float saw = fract((p.y + 0.55 * abs(p.x) + 3.0 * hash12(vec2(floor(p.y / 7.0), seed * 40.0))) / 2.7), cut = 0.95 * (1.0 - pow(saw, 0.7)) * smoothstep(0.03, 0.10, vG.y) * smoothstep(0.98, 0.86, vG.y); if (px < 0.9 && e * 0.8 < cut) discard;
  Vein v = veins(p, e, len, px); if (px < 0.8) { float hx = veins(p + dx * k, e, len, px).h - v.h, hy = veins(p + dy * k, e, len, px).h - v.h; N = slope(N, vWorld * 1000.0, hx, hy, k); }
  float own = hash12(vec2(seed * 71.0, 3.0)), big = vnoise(p * 0.06 + seed * 53.0), small = vnoise(p * 0.55 + seed * 17.0);
  c = mix(vec3(0.034, 0.078, 0.017), vec3(0.056, 0.108, 0.024), own) * (0.80 + 0.40 * big) * (0.93 + 0.14 * small); c = mix(c, vec3(0.120, 0.170, 0.035), young * 0.75); c = mix(c, vec3(0.135, 0.180, 0.060), v.vein * 0.45); c = mix(c, vec3(0.085, 0.130, 0.040), v.net * 0.30); c = mix(c, vec3(0.260, 0.290, 0.120), v.rib * 0.80); tr *= 1.0 - 0.6 * v.rib - 0.25 * v.vein - 0.10 * v.net;
  if (under) { c = c * 0.62 + vec3(0.040, 0.055, 0.030); rough = 0.62; } // the lower side is paler and dull
  // a few have turned, most have a spot or two, and the margin is a fine pale line
  float old = smoothstep(0.93, 1.0, hash12(vec2(seed * 13.0, 9.0))); c = mix(c, vec3(0.330, 0.250, 0.035) * (0.8 + 0.4 * big), old * smoothstep(0.25, 0.7, big + 0.4 * vG.y)); c = mix(c, vec3(0.170, 0.190, 0.080), (1.0 - smoothstep(0.10, 0.35 + px, e - cut)) * 0.5 * (1.0 - smoothstep(0.3, 0.8, px)));
  float d = length(fract(p / 17.0 + seed * 7.0) - 0.5 - 0.6 * (hash22(floor(p / 17.0 + seed * 7.0) + seed * 90.0) - 0.5)) * 17.0, spot = (1.0 - smoothstep(0.5, 1.1, d + 0.5 * small)) * step(0.72, hash12(floor(p / 17.0 + seed * 7.0) + seed * 60.0)); c = mix(c, vec3(0.090, 0.050, 0.025), spot * 0.85); tr *= 1.0 - 0.6 * spot;
  writeG(c, N, rough, 0.0, ${FLAG.FOLIAGE}.0, tr, 0.94 * vG.w);
}`;
export const CROWN_S = DITHER + 'void main() { if (faded(dn(5.0))) discard; }';
