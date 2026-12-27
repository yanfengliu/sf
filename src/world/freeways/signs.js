import * as THREE from 'three';
import { gMaterial } from '../../engine/materials.js';
import { dataTexture, spend } from '../../engine/batch.js';
import { LETTERS } from '../things/letters.js';
import { STUFF } from './plates.js';
import { COLOUR, KIND } from './signface.js';

// The faces of the signs and everything small made of metal around them. A sign is no picture: the shader sets its words, shields and arrows from a table (gear.js), each with its exact share of the pixel,
// so it reads as sharply as a real one from near and turns into the right mean colour from afar. Pieces thinner than a pixel dissolve; the rods beside them carry on.
const VERT = /* glsl */`
in vec3 position; in vec4 normal, aTag; in vec2 aUv; uniform float uPxM; out vec2 vU; flat out ivec4 vT; flat out float vCut;
void main() { vU = aUv; vT = ivec4(aTag + 0.5); float px = aTag.y * 0.1 * uPxM / max(distance(position, uCam), 0.5); vCut = aTag.y > 0.5 ? smoothstep(0.45, 1.15, px) : 1.0; emit(position, position, normal.xyz); if (vCut <= 0.0) gl_Position = vec4(2.0, 2.0, 2.0, 1.0); }`;
const FRAG = /* glsl */`
in vec2 vU; flat in ivec4 vT; flat in float vCut; uniform highp sampler2D tSigns; uniform float uHour; ${LETTERS}
const vec3 INK[12] = vec3[12](vec3(0.700, 0.710, 0.690), vec3(0.016), vec3(0.006, 0.142, 0.082), vec3(0.800, 0.470, 0.010), vec3(0.420, 0.014, 0.022), vec3(0.006, 0.046, 0.215), vec3(1.000, 0.470, 0.040), vec3(0.560, 0.800, 0.020), vec3(0.040, 1.000, 0.300), vec3(1.000, 0.180, 0.020), vec3(0.420, 0.055, 0.026), vec3(0.420, 1.000, 0.930));
vec4 part(int i) { return texelFetch(tSigns, ivec2(i & 1023, i >> 10), 0); }
float band(float x, float a, float b, float w) { return clamp((min(x + 0.5 * w, b) - max(x - 0.5 * w, a)) / w, 0.0, 1.0); }
float cover(float d, float w) { return clamp(0.5 - d / w, 0.0, 1.0); }
float line(float x, float gap) { return (0.5 - abs(fract(x / gap) - 0.5)) * gap; }
float arch(float v, float a, float b) { return 0.5 * pow(max(1.0 - pow(sat(1.0 - v), a), 0.0), b); }
// Half the width of a route shield at height v (0 foot, 1 top), and how high it reaches at s across. k: 3 interstate, 4 US, 5 California's spade
float broad(int k, float v) { return k == ${KIND.inter} ? (v < 0.70 ? arch(v / 0.70, 2.2, 0.62) : 0.5 - 0.040 * smoothstep(0.70, 1.0, v)) : k == ${KIND.us} ? (v < 0.46 ? arch(v / 0.46, 2.0, 0.55) : 0.5 - 0.105 * smoothstep(0.46, 0.78, v) + 0.062 * smoothstep(0.80, 0.94, v)) : v < 0.10 ? 0.41 + 0.07 * sqrt(max(1.0 - pow(1.0 - max(v, 0.0) / 0.10, 2.0), 0.0)) : v < 0.45 ? 0.48 + 0.02 * smoothstep(0.10, 0.45, v) : arch(1.0 - (v - 0.45) / 0.55, 2.0, 0.70); }
float peak(int k, float s) { s = abs(s); return k == ${KIND.inter} ? 0.985 - 0.055 * (0.5 - 0.5 * cos(4.0 * PI * s)) : k == ${KIND.us} ? 1.0 - 0.090 * sin(PI * min(1.0, s / 0.45)) : 1.0; }
float badge(int k, vec2 p, vec2 size) { vec2 q = p / size; float w = broad(k, q.y), m = (broad(k, q.y + 0.02) - broad(k, q.y - 0.02)) / 0.04 * size.x / size.y; return max(max((abs(q.x) - w) * size.x / sqrt(1.0 + m * m), (q.y - peak(k, q.x)) * size.y), -p.y); }
void main() {
  if (vCut < 1.0 && ign(gl_FragCoord.xy, uFrameNo) > vCut) discard; vec3 N = normalize(vN); if (!gl_FrontFacing) N = -N; int m = vT.x; vec2 u = vU, gx = dFdx(u), gy = dFdy(u); float wx = abs(gx.x) + abs(gy.x) + 1e-5, wy = abs(gx.y) + abs(gy.y) + 1e-5, px = max(length(gx), length(gy)), near = sat(1.4 - px * 40.0), n1 = vnoise(u * 0.9 + float(vT.z) * 3.7), n2 = vnoise(u * vec2(23.0, 19.0));
  if (m != ${STUFF.sign}) { // ---- metal, wood and glass
    vec3 c = vec3(0.350, 0.365, 0.362) * (0.90 + 0.20 * n1) * mix(1.0, 0.86 + 0.28 * n2, near); float rough = 0.46, metal = 0.32, aux = 0.0;
    if (m == ${STUFF.sheet}) { float rib = band(line(u.y - 0.3, 0.61), -0.028, 0.028, wy), under = band(u.y - 0.3 - floor((u.y - 0.3) / 0.61 + 0.5) * 0.61, -0.055, -0.028, wy); c = vec3(0.400, 0.412, 0.410) * (0.88 + 0.24 * n1) * (1.0 + 0.12 * rib) * (1.0 - 0.35 * under); c *= 1.0 - 0.18 * smoothstep(0.55, 0.9, vnoise(vec2(u.x * 6.0, u.y * 0.7))); }
    else if (m == ${STUFF.lens}) { c = mix(vec3(0.52, 0.53, 0.52), vec3(1.0, 0.92, 0.80), uNight); rough = 0.18; metal = 0.0; aux = 3.2 * uNight; }
    else if (m == ${STUFF.wood}) { c = vec3(0.165, 0.125, 0.090) * (0.7 + 0.6 * vnoise(u * vec2(60.0, 3.0))); rough = 0.85; metal = 0.0; }
    else if (m == ${STUFF.red}) { c = vec3(0.262, 0.045, 0.028) * (0.86 + 0.28 * n1); rough = 0.55; metal = 0.0; }
    else if (m == ${STUFF.dark}) { c = vec3(0.036); rough = 0.35; metal = 0.0; }
    else if (m == ${STUFF.nose}) { float q = abs(u.x) + u.y, k = mix(band(line(q, 0.30), 0.075, 9.0, px * 1.4), 0.5, smoothstep(0.08, 0.2, px)); c = mix(INK[1], INK[3], k); rough = 0.4; metal = 0.0; }
    else if (m == ${STUFF.board}) { c = vec3(0.50, 0.51, 0.50) * (0.90 + 0.2 * n1) * (1.0 - 0.3 * band(line(u.x, 1.52), -0.008, 0.008, wx)); rough = 0.6; metal = 0.0; }
    else if (m == ${STUFF.guard}) { float a = cos(u.y * 25.1) * near; N = normalize(N + vec3(0.0, abs(N.y) < 0.5 ? a * 0.55 : 0.0, 0.0)); c *= 0.94 + 0.10 * sin(u.y * 25.1) * near; }
    else if (m == ${STUFF.orange}) { // the bridge's own orange, chalky from the sun, with streaks of rain; towers have grooves
      float run = vnoise(vec2(u.x * 5.0 + float(vT.z), u.y * 0.8)); c = vec3(0.400, 0.076, 0.036) * (0.80 + 0.34 * n1) * (1.0 - 0.22 * smoothstep(0.5, 0.95, run)); rough = 0.58; metal = 0.0; if (vT.z == 1 && abs(N.y) < 0.5) { float d = line(u.y - 0.10, 0.40); c *= 1.0 - 0.72 * band(d, -9.0, 0.028, wy); } }
    else if (m == ${STUFF.shell}) { c = vec3(0.330, 0.300, 0.255) * (0.85 + 0.3 * n1) * (N.y > 0.5 ? 0.8 : 1.0) * (1.0 - 0.25 * band(line(u.y, 1.2), -9.0, 0.012, wy)); rough = 0.85; metal = 0.0; }
    else if (m == ${STUFF.glass}) { float bar = max(max(band(line(u.x, 0.86), -9.0, 0.026, wx), band(u.y, -9.0, 0.05, wy)), band(line(u.y - 0.62, 9.0), -9.0, 0.02, wy)); c = mix(vec3(0.020, 0.026, 0.028), vec3(0.030, 0.022, 0.020), bar); rough = mix(0.07, 0.5, bar); metal = 0.0; if (uNight > 0.0) { float tube = band(u.y, 1.02, 1.09, wy) * step(0.25, fract(u.x * 0.71 + 0.2)), in_ = (0.15 + 1.9 * smoothstep(0.32, 1.1, u.y)) * (0.35 + 1.1 * vnoise(vec2(u.x * 1.7, u.y * 0.8))) + 18.0 * tube; c = mix(c, mix(vec3(0.33, 0.29, 0.22), vec3(0.75, 0.72, 0.62), tube), uNight * (1.0 - bar)); aux = in_ * 5.45e-5 * uNight * (1.0 - bar); } } // nobody sits in there any more: one tube is left on
    else if (m == ${STUFF.stone}) { float wet = smoothstep(0.35, 0.0, u.y) * (abs(N.y) < 0.5 ? 1.0 : 0.0); c = vec3(0.300, 0.285, 0.255) * (0.78 + 0.34 * n1) * mix(1.0, 0.80 + 0.40 * n2, near) * (1.0 - 0.30 * wet * vnoise(vec2(u.x * 2.0, 3.0))); rough = 0.88; metal = 0.0; }
    else if (m == ${STUFF.yellow}) { c = vec3(0.560, 0.330, 0.012) * (0.80 + 0.30 * n1) * (1.0 - 0.25 * smoothstep(0.6, 0.9, n2) * near); rough = 0.55; metal = 0.0; }
    else if (m == ${STUFF.white}) { c = vec3(0.640, 0.640, 0.610) * (0.86 + 0.2 * n1); rough = 0.5; metal = 0.0; }
    else if (m == ${STUFF.kerb}) { float worn = smoothstep(0.42, 0.70, vnoise(vec2(u.x * 2.3, u.y * 9.0)) * 0.6 + n1 * 0.45); c = mix(vec3(0.250, 0.040, 0.030), vec3(0.280, 0.262, 0.235), worn) * mix(1.0, 0.82 + 0.36 * n2, near) * (1.0 - 0.5 * band(line(u.x, 3.05), -9.0, 0.006, wx)); rough = 0.8; metal = 0.0; }
    else if (m == ${STUFF.mover}) { // steel shells, scratched where the machine takes hold of them, a yellow band near the ground
      float h = hash12(vec2(float(vT.z), 7.0)), dust = vnoise(vec2(u.x * 2.3 + h * 50.0, u.y * 4.0)), scar = smoothstep(0.66, 0.95, vnoise(vec2(u.x * 31.0 + h * 50.0, u.y * 90.0)) * 0.6 + dust * 0.4); c = vec3(0.092, 0.096, 0.100) * (0.80 + 0.4 * h) * (0.75 + 0.5 * dust) * (1.0 + 0.45 * scar * near); if (N.y > 0.7) c *= 1.5; float y = band(u.y, 0.10, 0.245, wy) * step(abs(N.y), 0.6); c = mix(c, vec3(0.600, 0.350, 0.012) * (0.70 + 0.45 * dust) * (1.0 - 0.45 * scar), y); rough = 0.6; metal = 0.0; }
    else if (m == ${STUFF.amber}) { float t = fract(uTime * 0.9 + float(vT.z) * 0.137), on = smoothstep(0.0, 0.06, t) * (1.0 - smoothstep(0.42, 0.55, t)), r = length(u - vec2(u.x, 0.085)); c = vec3(1.0, 0.42, 0.03) * (0.35 + 0.65 * on) * (1.0 - 0.2 * r); aux = on * mix(1.6, 0.05, uNight); rough = 0.3; metal = 0.0; }
    else if (m == ${STUFF.inox}) { c = vec3(0.500, 0.495, 0.480) * (0.86 + 0.2 * n1) * mix(1.0, 0.90 + 0.2 * vnoise(vec2(u.x * 160.0, u.y * 2.0)), near); rough = 0.34; metal = 0.75; }
    else if (m == ${STUFF.boards}) { // the houses at the drawbridges. seed 0: cream, 1: white, 2: stone grey plaster, 3: dark red, 4: a door
      vec3 coat = vT.z == 0 ? vec3(0.640, 0.575, 0.405) : vT.z == 1 ? vec3(0.660, 0.650, 0.610) : vT.z == 2 ? vec3(0.430, 0.385, 0.300) : vT.z == 3 ? vec3(0.125, 0.020, 0.022) : vec3(0.500, 0.500, 0.480); float run = vnoise(vec2(u.x * 3.1, u.y * 0.25 + 3.0)); c = coat * (0.90 + 0.16 * n1) * (1.0 - 0.16 * smoothstep(0.5, 0.9, run)) * (vT.z < 2 ? 1.0 - 0.16 * band(line(u.y, 0.19), -9.0, 0.008, wy) : 1.0); rough = 0.72; metal = 0.0; }
    else if (m == ${STUFF.shingle}) { vec2 q = vec2(u.x / 0.28 + 0.5 * mod(floor(u.y / 0.14), 2.0), u.y / 0.14); float fine = sat(1.3 - wy / 0.14 * 2.0); c = vec3(0.062, 0.060, 0.062) * (0.85 + 0.3 * n1) * (1.0 + fine * (0.5 * (hash12(floor(q) + 3.0) - 0.5) - 0.45 * band(fract(q.y) * 0.14, -9.0, 0.014, wy))); rough = 0.93; metal = 0.0; }
    else if (m == ${STUFF.pane}) { // sash windows; seed: how bright they are at night
      float bar = max(band(line(u.x, 0.387), -0.013, 0.013, wx), band(line(u.y, 0.467), -0.015, 0.015, wy)), lit = float(vT.z) * uNight * (1.0 - bar); c = mix(vec3(0.022, 0.026, 0.029), vec3(0.075, 0.072, 0.066), bar); rough = mix(0.07, 0.6, bar); metal = 0.0; if (lit > 0.0) { c = mix(c, vec3(0.70, 0.46, 0.22), min(lit, 1.0)); aux = lit * (0.4 + 0.9 * vnoise(u * 2.3 + 5.0)) * 5.45e-5; } }
    writeG(c, N, rough, metal, 0.0, aux, 1.0); return; }
  int f = vT.z | (vT.w & 3) << 8, how = vT.w >> 2; vec4 A = part(f * 2), B = part(f * 2 + 1); int first = int(A.z), n = int(A.w), bg = int(B.x); vec2 size = A.xy; bool led = B.w > 0.5 && B.w < 1.5, glow = B.w > 1.5, small = min(size.x, size.y) < 1.3;
  vec3 c = bg < 0 ? vec3(0.0) : INK[bg], ink = vec3(0.0); float bare = 0.0; vec4 word = vec4(0.0); float cap = 1.0, best = 0.0, t = px * ${40}.0; vec2 foot = vec2(0.0);
  // The border: a white line that follows the edge.
  if (B.y > -0.5) { float in_ = small ? 0.016 : 0.045, w = small ? 0.016 : 0.050, R = small ? 0.045 : 0.24, d; if (B.z > 0.5) d = (abs(u.x - 0.5 * size.x) + abs(u.y - 0.5 * size.y) - 0.5 * size.x) * 0.7071; else { vec2 q = abs(u - 0.5 * size) - (0.5 * size - in_ - R); d = length(max(q, 0.0)) + min(max(q.x, q.y), 0.0) - R + in_ * 0.0; if (small && B.z < 0.5) d += 0.0; } float k = B.z > 0.5 ? band(d, -0.055, -0.030, px) : band(d, -w, 0.0, px); c = mix(c, INK[int(B.y)], k); }
  for (int i = 0; i < n; i++) {
    vec4 P = part(first + i * 2), Q = part(first + i * 2 + 1); int k = int(P.x); vec2 p = u - P.yz; vec3 col = INK[int(Q.x)]; float a = 0.0;
    if (k == ${KIND.text}) { vec4 w = wordAt(int(Q.z)); float s = P.w; a = band(p.x, 0.0, w.z * s, wx) * band(p.y, 0.0, s, wy); float in_ = p.x > -0.15 * s && p.x < (w.z + 0.15) * s && p.y > -0.38 * s && p.y < 1.1 * s ? 1.0 + a : 0.0; if (in_ > best) { best = in_; word = w; foot = P.yz; cap = s; ink = col; } a *= w.w * smoothstep(6.0, 12.0, t / s); bare = max(bare, a); }
    else if (k == ${KIND.rect}) a = band(p.x, 0.0, Q.y, wx) * band(p.y, 0.0, P.w, wy);
    else if (k == ${KIND.arrow}) { float r = P.w, cs = cos(Q.y), sn = sin(Q.y); vec2 q = vec2(p.x * cs + p.y * sn, -p.x * sn + p.y * cs) / r; float shaft = max(abs(q.x) - 0.080, abs(q.y + 0.13) - 0.37), head = max(dot(vec2(abs(q.x), q.y - 0.5), vec2(0.794, 0.608)), 0.15 - 0.42 * abs(q.x) - q.y); a = cover(min(shaft, head) * r, px); }
    else if (k == ${KIND.bar}) { float cs = cos(Q.y), sn = sin(Q.y); vec2 q = vec2(p.x * cs + p.y * sn, abs(-p.x * sn + p.y * cs)); a = cover(max(abs(q.x - 0.5 * P.w) - 0.5 * P.w, q.y - 0.5 * Q.w), px); }
    else if (k == ${KIND.disc}) a = cover(length(p) - 0.5 * P.w, px);
    else if (k == ${KIND.cross}) { vec2 q = abs(p); a = cover(max(abs(q.x - q.y) * 0.7071 - 0.12 * P.w, max(q.x, q.y) - 0.45 * P.w), px); }
    else if (k > ${KIND.arrow} && k < ${KIND.disc}) { vec2 z = vec2(Q.y, P.w); float d = badge(k, p, z), v = p.y / z.y; a = cover(d, px); col = INK[0]; if (k != ${KIND.us}) { float in_ = cover(d + 0.042 * z.y, px); vec3 field = k == ${KIND.ca} ? INK[2] : mix(mix(INK[5], INK[0], band(p.y, 0.715 * z.y, 2.0 * z.y, wy)), INK[4], band(p.y, 0.755 * z.y, 2.0 * z.y, wy)); col = mix(col, field, in_); } }
    c = mix(c, col, a);
  }
  if (glow) { float lit = max(c.r, max(c.g, c.b)); writeG(c, N, 0.3, 0.0, 0.0, smoothstep(0.05, 0.5, lit) * mix(2.4, 0.035, uNight), 1.0); return; } // a lane signal
  float on = 0.0; if (best > 0.0 && !led) { on = letters(word, (u - foot) / cap, gx / cap, gy / cap) * (1.0 - smoothstep(6.0, 12.0, t / cap)); c = mix(c, ink, on); }
  if (bg < 0) { if (ign(gl_FragCoord.xy, uFrameNo) >= max(on, bare)) discard; writeG(ink * (1.0 + 0.5 * n1), N, 0.34, 0.0, 0.0, 0.0, 1.0); return; } // paint on a wall: only the letters are there
  if (led) { // rows of amber diodes behind dark glass: seven to a letter
    float g = cap / 7.0; vec2 q = (u - foot) / g, at = floor(q) + 0.5; float dots = sat(1.6 - px / g * 2.2), lit = 0.0; if (best > 0.0) { vec2 o = mix((u - foot) / cap, at * g / cap, dots); lit = letters(word, o, gx / cap, gy / cap); lit = mix(lit * 0.62, step(0.42, lit) * cover((length(q - at) - 0.36) * g, px), dots); }
    c = mix(vec3(0.013) * (0.8 + 0.4 * n1), ink, lit); writeG(c, N, 0.95, 0.0, 0.0, lit * mix(1.5, 0.022, uNight), 1.0); return; }
  if (B.z > 1.5) { // the clock: its hands show the hour of the city
    vec2 q = u - 0.5 * size; for (int i = 0; i < 2; i++) { float a = (i == 0 ? uHour / 12.0 : fract(uHour)) * 2.0 * PI, L = i == 0 ? 0.62 : 0.93, w = i == 0 ? 0.052 : 0.036; vec2 d = vec2(sin(a), cos(a)); float v = dot(q, d), h = abs(dot(q, vec2(d.y, -d.x))); c = mix(c, INK[${COLOUR.orange}] * 0.8, cover(max(h - w * (1.0 - 0.45 * sat(v / L)), max(-v - 0.17, v - L)), px)); } c = mix(c, INK[${COLOUR.orange}], max(cover(length(q) - 0.075, px), band(length(q), 0.5 * size.x - 0.045, 9.0, px))); }
  // Sheeting that sends light back: bleached by the sun, dust below the edges; joints of the panels.
  float grey = dot(c, vec3(0.3, 0.6, 0.1)); c = mix(c, vec3(grey * 1.15 + 0.015), 0.05 + 0.10 * n1) * (0.93 + 0.10 * n1) * (1.0 - 0.10 * smoothstep(0.5, 0.9, vnoise(vec2(u.x * 4.0, u.y * 0.6 + float(f))))); if (!small) c *= 1.0 - 0.22 * band(line(u.x, 1.22), -0.003, 0.003, wx);
  float lux = how == 1 ? 3.0 + 17.0 * exp(-u.y / 1.3) * (0.70 + 0.30 * cos((u.x / 3.0 - 0.5) * 2.0 * PI)) : how == 3 ? 0.12 : 2.2; writeG(c, N, 0.86, 0.0, 0.0, lux * 5.45e-5 * uNight, 1.0);
}`;
export function signMaterial(G) {
  const F = THREE.FloatType, RGBA = THREE.RGBAFormat, table = a => ({ value: spend(dataTexture(a, 1024, a.length / 4096, RGBA, F)) }), letters = spend(Object.assign(new THREE.DataTexture(G.sheet, G.W, G.H, THREE.RGFormat, THREE.UnsignedByteType), { minFilter: THREE.LinearMipmapLinearFilter, magFilter: THREE.LinearFilter, generateMipmaps: true, anisotropy: 8, needsUpdate: true })), uPxM = { value: 1000 }, uHour = { value: 10.4 };
  const words = { tWords: table(G.words), tPlaces: table(G.places), tLetters: { value: letters } }; return { ...gMaterial({ vert: VERT, frag: FRAG, uniforms: { uPxM, uHour, tSigns: table(G.table), ...words }, side: THREE.DoubleSide, name: 'freeway-signs' }), uPxM, uHour, words };
}
export { COLOUR };
