// How the meadow of the Savanna looks: its surface, mixed of three pieces of ground that repeat (tiles.js), with the prints of hooves (lay.js), and the grass that stands on it, blade by blade. Everything that says where something grows comes from the two maps of lay.js, so that the blades stand where the ground shows grass.
import * as THREE from 'three';
import { FLAG, gMaterial } from '../../../../src/engine/materials.js';
import { DRAW_ID, EXT } from '../../../../src/engine/batch.js';
import { BOX, CELL, NX, NZ, PRINTS, STEP } from './lay.js';
import { TILES } from './tiles.js';
const f = v => { const s = String(+v.toFixed(5)); return /[.e]/.test(s) ? s : s + '.0'; };

// Shared by both: where a place lies in the maps, what they say, and the small raggedness that no map holds.
const MAPS = /* glsl */`
uniform sampler2D tCover, tMore; const vec4 BOX = vec4(${f(BOX.x0)}, ${f(BOX.z0)}, ${f(1 / BOX.w)}, ${f(1 / BOX.h)});
vec2 inMap(vec2 p) { return (p - BOX.xy) * BOX.zw; }
float ragged(vec2 p) { return 0.50 * vnoise(p * 2.3) + 0.32 * vnoise(p * 7.1 + 3.0) + 0.18 * vnoise(p * 19.0 + 8.0) - 0.5; }
`;
// ---- the surface
const VERT = /* glsl */`
in vec3 position; in vec4 normal;
#ifndef SHADOW
out float vE;
#endif
void main() {
#ifndef SHADOW
  vE = normal.w * 4.0;
#endif
  emit(position, position, normal.xyz); }`;
const FRAG = /* glsl */`
in float vE; uniform highp sampler2DArray tTile; uniform highp sampler2D tPrints; uniform float uLive; ${MAPS}
const vec3 SIZE = vec3(${TILES.map(t => f(t.size))}), DEEP = vec3(${TILES.map(t => f(t.deep))}), STEEP = vec3(${TILES.map(t => f(t.steep))});
struct Lay { vec2 slope; float h, tone; vec4 turn; vec2 off; }; // turn: the rotation of the copy that counts most here, off: its place in the piece
// One kind of ground at p, out of three turned copies that pass into each other: nobody finds where it repeats.
Lay lay(int k, vec2 p, vec2 dx, vec2 dy) {
  float S = SIZE[k]; vec2 q = p / (S * 0.43), s = vec2(q.x - q.y * 0.57735027, q.y * 1.15470054), b = floor(s), g = s - b; bool low = g.x + g.y < 1.0; vec3 w = low ? vec3(1.0 - g.x - g.y, g.x, g.y) : vec3(g.x + g.y - 1.0, 1.0 - g.y, 1.0 - g.x); w = w * w * w; w *= w; w /= w.x + w.y + w.z;
  Lay o = Lay(vec2(0), 0.0, 0.0, vec4(1, 0, 0, 1), vec2(0)); float sum = 0.0, top = 0.0;
  for (int i = 0; i < 3; i++) { if (w[i] < 0.004) continue; vec2 c = b + (i == 0 ? low ? vec2(0) : vec2(1) : i == 1 ? vec2(1, 0) : vec2(0, 1)), h = hash22(c + float(k) * 17.3 + 0.5); float a = h.x * 6.2831853, co = cos(a), si = sin(a); mat2 R = mat2(co, -si, si, co); vec2 u = R * p / S + h * 7.3;
    vec4 t = textureGrad(tTile, vec3(u, float(k)), R * dx / S, R * dy / S); float v = w[i] * (0.15 + t.z); vec2 d = (t.xy * 2.00787 - 1.00787) * STEEP[k]; o.slope += v * (d * R); o.h += v * t.z; o.tone += v * t.w; sum += v; if (v > top) { top = v; o.turn = vec4(R[0], R[1]); o.off = u; } }
  o.slope /= sum; o.h /= sum; o.tone /= sum; return o; }
// The sunlight that clods and stalks let through: a few steps from here towards the sun.
float lee(int k, Lay o, vec2 sun, float rise, float lod, float bias) { float S = SIZE[k], D = DEEP[k], h0 = textureLod(tTile, vec3(o.off, float(k)), lod).z * D, l = 1.0; vec2 d = mat2(o.turn.xy, o.turn.zw) * sun / S; float s = 0.0035; for (int i = 0; i < 6; i++) { float h = textureLod(tTile, vec3(o.off + d * s, float(k)), lod).z * D - h0 - s * rise - bias; l = min(l, 1.0 - smoothstep(0.0, 0.0012 + 0.10 * s, h)); s *= 1.75; } return l; }
vec3 ramp4(float t, vec3 a, vec3 b, vec3 c, vec3 d, vec3 at) { return t < at.y ? mix(a, b, sat((t - at.x) / (at.y - at.x))) : t < at.z ? mix(b, c, (t - at.y) / (at.z - at.y)) : mix(c, d, sat((t - at.z) / (1.0 - at.z))); }
// A print: p from the middle of the square, t from the table. -> depth in metres, below 0 inside, a low rim round it
const vec4 LONG = vec4(0.090, 0.135, 0.062, 0.042);
float hoofAt(vec2 p, vec4 t) {
  int kind = int(t.w); float L = LONG[kind], fresh = (fract(t.w) - 0.05) / 0.9; vec2 d = p - t.xy; if (dot(d, d) > 2.9 * L * L) return 0.0; float c = cos(t.z), s = sin(t.z); vec2 q = vec2(d.x * c + d.y * s, d.y * c - d.x * s) / L; float crumb = mix(0.36, 0.11, fresh), deep = (kind > 1 ? 0.010 : 0.015) * mix(0.30, 1.0, fresh), ins, r;
  if (kind == 2) { r = length(q * vec2(1.0, 1.16)); ins = 1.0 - smoothstep(1.0 - crumb, 1.0 + 0.5 * crumb, r); ins *= 0.72 + 0.28 * smoothstep(0.55, 0.85, r) + 0.14 * smoothstep(0.25, 0.05, abs(q.y) * 1.6 + 0.35 * q.x + 0.2); }
  else { float v = q.y * 1.34, a = abs(v), u = (q.x + 0.1) / 1.1, w = 0.98 * sqrt(max(0.0, 1.0 - u * u)) * (1.0 - 0.26 * max(0.0, q.x)), g = 0.06 + 0.055 * (q.x + 1.0); r = length(vec2(q.x, v)); ins = abs(q.x) > 1.3 ? 0.0 : smoothstep(-crumb, crumb, min(w - a, (a - g) * 1.1)); }
  float e = (r - 1.17) / 0.19; return deep * (0.34 * exp(-e * e) * smoothstep(1.6, 1.35, r) - ins * (0.85 + 0.25 * q.x)); }
vec2 prints(vec2 p, ivec2 at, vec2 o) { float lo = 0.0, hi = 0.0; for (int i = 0; i < ${PRINTS}; i++) { vec4 t = texelFetch(tPrints, ivec2(at.x * ${PRINTS} + i, at.y), 0); if (t.w == 0.0) break; float h = hoofAt(p + o, t); lo = min(lo, h); hi = max(hi, h); } return vec2(lo + hi * sat(1.0 + lo * 200.0), lo); }
void main() {
  if (uLive < 1.0 && ign(gl_FragCoord.xy, uFrameNo) >= uLive) discard; vec2 p = vWorld.xz, dx = dFdx(p), dy = dFdy(p); float rg = ragged(p); if (vE + rg * 0.5 < 0.06) discard;
  float a2 = dot(dx, dx), b2 = dot(dy, dy), far = sqrt(max(a2, b2)), px = sqrt(min(a2, b2)), sharp = exp2(uMipBias); vec4 C = texture(tCover, inMap(p)), M = texture(tMore, inMap(p)); vec2 gx = dx * sharp, gy = dy * sharp; vec3 N = normalize(vN), L = uSunDir;
  // how much of each kind: the higher of two covers the lower, so that grass ends in tufts and leaves lie in hollows
  Lay e = lay(0, p, gx, gy), g = e, l = e; float kg = 0.0, kl = 0.0, grass = C.r + rg * 0.55 * smoothstep(0.0, 0.2, C.r) * smoothstep(1.15, 0.8, C.r), lit = C.b + rg * 0.5 * smoothstep(0.0, 0.15, C.b); bool any_ = grass > 0.12, drop_ = lit > 0.12;
  if (any_) { g = lay(1, p, gx, gy); kg = smoothstep(-0.10, 0.16, grass - 0.62 + 0.55 * (g.tone - 0.30) + 0.35 * (g.h - e.h)); } if (drop_) { l = lay(2, p, gx, gy); kl = smoothstep(-0.08, 0.14, lit - 0.66 + 0.5 * (l.tone - 0.25) + 0.45 * (l.h - e.h)); }
  float trod = M.r, tone = e.tone + 0.05 * trod + 0.10 * (M.b - 0.5); vec3 earth = ramp4(tone, vec3(0.034, 0.025, 0.017), vec3(0.098, 0.071, 0.047), vec3(0.345, 0.272, 0.190), vec3(0.50, 0.415, 0.255), vec3(0.04, 0.2, 0.73));
  earth *= mix(vec3(1.05, 0.98, 0.90), vec3(0.96, 1.01, 1.05), M.b); vec2 slope = e.slope * (1.0 - 0.40 * trod);
  float age = vnoise(p * 1.7 + 40.0) * 0.6 + 0.4 * vnoise(p * 6.3), alive = smoothstep(0.30, 0.72, C.g + 0.45 * (age - 0.5) + 0.25 * (g.tone - 0.4)); vec3 dry = ramp4(g.tone, vec3(0.046, 0.037, 0.022), vec3(0.172, 0.135, 0.074), vec3(0.400, 0.318, 0.172), vec3(0.58, 0.485, 0.295), vec3(0.06, 0.28, 0.66)) * mix(vec3(0.86, 0.84, 0.86), vec3(1.06, 1.03, 0.94), age), green = ramp4(g.tone, vec3(0.010, 0.014, 0.005), vec3(0.036, 0.056, 0.014), vec3(0.096, 0.140, 0.034), vec3(0.20, 0.235, 0.080), vec3(0.06, 0.28, 0.70));
  vec3 alb = mix(earth, mix(dry, green, alive), kg); slope = mix(slope, g.slope * 0.8, kg); float hue = vnoise(p * 23.0 + 9.0); vec3 duff = ramp4(l.tone, vec3(0.014, 0.010, 0.007), vec3(0.060, 0.040, 0.026), vec3(0.185, 0.128, 0.084), vec3(0.40, 0.315, 0.225), vec3(0.04, 0.25, 0.60)) * mix(vec3(1.12, 0.94, 0.80), vec3(0.94, 1.02, 1.06), hue); alb = mix(alb, duff, kl); slope = mix(slope, l.slope * 0.85, kl);
  float h = mix(mix(e.h, g.h, kg), l.h, kl), ao = 0.72 + 0.28 * smoothstep(0.25, 0.6, h), rough = 0.96;
  // prints, only on what is soft and bare
  float pit = 0.0, near = 1.0 - smoothstep(0.018, 0.045, far), bare = (1.0 - 0.85 * kg) * (1.0 - 0.8 * kl); if (near * bare > 0.02 && vE > 0.2) { vec2 u = (p - BOX.xy) / ${f(CELL)}; ivec2 at = ivec2(u); vec2 o = (fract(u) - 0.5) * ${f(CELL)}, wob = 0.006 * (vec2(vnoise(p * 41.0), vnoise(p * 41.0 + 9.0)) - 0.5); if (texelFetch(tPrints, ivec2(at.x * ${PRINTS}, at.y), 0).w > 0.0) { float s = clamp(far * 0.35, 0.0015, 0.010); vec2 c = prints(o, at, wob); vec2 gp = vec2(prints(o, at, wob + vec2(s, 0)).x - c.x, prints(o, at, wob + vec2(0, s)).x - c.x) / s; float ins = sat(-c.y * 160.0), much = near * bare; slope = slope * (1.0 - 0.45 * ins * much) + gp * much; alb *= 1.0 - 0.13 * ins * much; ao *= 1.0 - 0.18 * ins * much; pit = ins * much; } }
  // at the water the earth is dark; a film of water stands in its hollows and in the prints and shines, the rest is dull mud
  float wet = smoothstep(0.15, 0.75, C.a + rg * 0.35); float film = smoothstep(0.55, 1.0, C.a + rg * 0.2) * max(pit, smoothstep(0.46, 0.30, h + 0.34 * (vnoise(p * 9.0 + 3.0) - 0.5))); alb *= mix(vec3(1), vec3(0.37, 0.345, 0.315), wet); slope *= mix(1.0 + 0.25 * wet, 0.12, film); rough = mix(mix(rough, 0.66, wet), 0.14, film);
  // the small shadows: counted step by step near by, farther off as the share that is hidden on average, more of it against the sun than with it
  float lod = log2(max(px, 0.0004) * sharp / (SIZE.x / 2048.0)), close = (1.0 - smoothstep(0.006, 0.016, px)) * (1.0 - wet), share = 1.0, rise = max(L.y, 0.02) / max(length(L.xz), 0.05); vec2 sun = normalize(L.xz + 1e-5);
  if (L.y > 0.01) { vec3 V = normalize(uCam - vWorld); float with_ = 0.5 + 0.5 * dot(normalize(V.xz + 1e-5), sun), mean = 1.0 - (0.10 + 0.22 * max(kg, kl)) * (1.0 - 0.6 * with_) * (1.0 - wet); share = mean; if (close > 0.0) { int k = kl > 0.5 ? 2 : kg > 0.5 ? 1 : 0; Lay q = e; if (k == 2) q = l; else if (k == 1) q = g; share = mix(mean, lee(k, q, sun, rise, max(lod, 0.0), k == 0 ? 0.0006 : 0.0014), close); } }
  ao *= 1.0 - 0.22 * kg * M.g; N = normalize(N - vec3(slope.x, 0.0, slope.y)); writeG(alb, N, rough, 0.0, ${FLAG.SHADED}.0, share, ao); }`;

// ---- the grass
export const TILE = 2.5, WIN = 32, MOST = 1000, PARTS = [{ blades: 16, steps: 4, first: 0 }, { blades: 13, steps: 2, first: 16 * 9 }, { blades: 10, steps: 1, first: 16 * 9 + 13 * 5 }]; // metres of a square of tufts, squares along the window round the eye, tufts in one at most; the three forms of a tuft: blades, and pieces along each
const TUFT = /* glsl */`
${DRAW_ID}
uniform highp sampler2D tHigh; uniform ivec2 uBase; uniform vec4 uPix; uniform float uLive; ${MAPS} // uPix: a pixel one metre away, metres with all tufts
#ifndef SHADOW
out vec4 vC; out vec3 vB; flat out float vK;
#endif
float ground(vec2 p, out vec3 n) { vec2 u = (p - BOX.xy) * ${f(1 / STEP)}; ivec2 i = ivec2(floor(u)); u -= vec2(i); n = vec3(0, 1, 0); if (i.x < 0 || i.y < 0 || i.x >= ${NX - 1} || i.y >= ${NZ - 1}) return -99.0; float a = texelFetch(tHigh, i, 0).r, b = texelFetch(tHigh, i + ivec2(1, 0), 0).r, c = texelFetch(tHigh, i + ivec2(0, 1), 0).r, d = texelFetch(tHigh, i + ivec2(1, 1), 0).r; if (min(min(a, b), min(c, d)) < -50.0) return -99.0; n = normalize(vec3((a + c - b - d) * ${f(0.5 / STEP)}, 1.0, (a + b - c - d) * ${f(0.5 / STEP)})); return mix(mix(a, b, u.x), mix(c, d, u.x), u.y); }
float gust(vec2 p, float t) { vec2 q = p * 0.021 - uWind.xy * t * 0.16; return 0.35 + 0.9 * vnoise(q) + 0.35 * vnoise(q * 2.7 + 9.1); }
void main() {
  gl_Position = vec4(2, 2, 2, 1);
#ifndef SHADOW
  vC = vec4(0); vB = vec3(0); vK = 0.0; vWorld = vec3(0); vN = vec3(0, 1, 0); vCur = vPrv = vec4(0, 0, 0, 1);
#endif
  int s = int(drawn() & 0xFFFFFu) + gl_InstanceID, tile = s >> 10, i = s & 1023, id = gl_VertexID, form = id < ${PARTS[1].first} ? 0 : id < ${PARTS[2].first} ? 1 : 2, per = form == 0 ? 9 : form == 1 ? 5 : 3, b = id - (form == 0 ? 0 : form == 1 ? ${PARTS[1].first} : ${PARTS[2].first}), c = b % per; b /= per;
  ivec2 q = ivec2(tile & 31, tile >> 5), cell = uBase + (((q - uBase) % 32) + 32) % 32; int nc = i % 84; vec2 o = vec2(cell), wrapped = vec2(cell & 1023), h3 = hash22(wrapped * 0.731 + vec2(float(nc) * 1.319 + 0.37, float(nc) * 0.713)), h4 = hash22(wrapped.yx * 0.517 + vec2(float(nc) * 0.931, float(nc) * 1.177 + 4.1)), h5 = hash22(vec2(float(i) * 0.691 + h3.x * 37.0, float(i) * 0.373 + h3.y * 53.0)); float ring = mix(0.045, 0.30, h4.x * h4.x) * sqrt(h5.x), ang = h5.y * 6.2831853; if (i % 7 == 3) ring *= 2.6; vec2 p = (o + h3) * ${f(TILE)} + vec2(cos(ang), sin(ang)) * ring; // three to twenty of them stand together, some have strayed
  vec2 m = inMap(p); vec4 C = textureLod(tCover, m, 0.0), M = textureLod(tMore, m, 0.0);
  vec2 r1 = hash22(vec2(float(i) * 0.37 + 1.7, o.x * 0.13 + o.y * 0.71)), r2 = hash22(vec2(float(i) * 0.53 + 9.1, o.x * 0.57 - o.y * 0.29)); float rg = ragged(p), grass = C.r + rg * 0.55, much = smoothstep(0.34, 0.66, grass) * 0.95 + 0.030 * (1.0 - M.r); if (r1.x > much || M.a < 0.53) return; bool lone = grass < 0.40; if (h4.y > mix(0.30, 1.05, smoothstep(0.36, 0.80, grass))) return; // thin grass loses whole clumps, not one tuft here and there
 
  float d0 = distance(p, uCam.xz), want = ${f(MOST)} * min(1.0, pow(uPix.y / max(d0, 0.01), 1.3)), live = sat((want - float(i)) / (0.28 * want + 1.0)) * uLive * smoothstep(39.0, 33.0, d0); if (live <= 0.0) return;
  vec3 G; float y = ground(p, G); if (y < -50.0) return; float n1 = vnoise(p * 0.9), n2 = vnoise(p * 3.7 + 5.0), high = smoothstep(0.30, 0.75, M.g + (n2 - 0.5) * 0.5 + (r2.x - 0.6) * 0.5) * (1.0 - 0.7 * M.r), alive = smoothstep(0.34, 0.74, C.g + 0.55 * (r2.y - 0.5) + 0.3 * (n1 - 0.5));
  float H = mix(0.026, 0.095, r2.x * r2.x * 0.65 + n1 * 0.35) * (1.0 + 0.45 * alive); H *= mix(0.55, 1.55, fract(h4.y * 7.7 + h4.x)); if (r1.y > 0.95) H *= 1.7; H = mix(H, mix(0.15, 0.44, r2.y * r2.y * 0.7 + 0.3 * n1) * mix(0.55, 1.15, fract(h4.y * 3.1 + h4.x)), high); if (lone) H *= 0.55; bool weed = !lone && r1.x < 0.045 && high < 0.5; // now and then a plant with broad leaves flat on the ground
  vec3 h1 = vec3(hash22(vec2(float(b) * 0.71 + r1.x * 91.0, r1.y * 57.0 + float(b))), hash12(vec2(float(b) * 1.37 + 3.0, r1.x * 77.0))), h2 = vec3(hash22(vec2(float(b) * 0.43 + r2.x * 83.0 + 7.0, r2.y * 61.0 - float(b))), hash12(vec2(float(b) * 2.11, r2.y * 47.0 + 11.0)));
  bool stalk = high > 0.5 && b < 4 && form < 2 && h2.z < 0.75; float an = h1.x * 6.2831853, t = c >= per - 1 ? 1.0 : float(c >> 1) / (form == 0 ? 4.2 : form == 1 ? 2.1 : 1.0), side = c >= per - 1 ? 0.0 : (c & 1) == 0 ? -0.5 : 0.5; if (form == 0 && c >= 6 && c < 8) t = 0.80;
  vec2 dir = normalize(vec2(cos(an), sin(an)) + 0.55 * (r1 - 0.5) + uWind.xy * 0.22 * high + 1e-3); float len = H * (0.55 + 0.75 * h1.y), lean = high > 0.5 ? 0.16 + 0.62 * h1.z * h1.z : 0.35 + 1.0 * h1.z; if (stalk) { len = H * (1.25 + 0.45 * h1.y); lean = 0.10 + 0.34 * h1.z; } if (weed) { len = 0.045 + 0.06 * h1.y; lean = 1.3; } bool lies = !stalk && !weed && h2.x < 0.30; len *= live;
  float heart = (lies ? 0.055 : 0.020 + 0.13 * H) * sqrt(h2.y) * (lone ? 0.6 : 1.0), W = mix(0.0021, 0.0036, h2.x) * mix(1.0, 1.35, alive) * (high > 0.5 && !stalk ? 1.25 : 1.0); if (weed) W = 0.014 + 0.012 * h2.x; if (stalk) W = 0.0015; float a2 = h2.z * 6.2831853; vec3 root = vec3(p.x + cos(a2) * heart, y, p.y + sin(a2) * heart); root.y -= dot(G.xz, root.xz - p) / max(G.y, 0.4);
  vec3 e = root - uCam; float d = length(e), thin = uPix.x * d * 0.80, w = max(W * pow(${f(MOST)} / max(want, 1.0), 0.22), thin), prof = 1.0 - 0.55 * t * t; if (weed) prof = 0.35 + 2.4 * t * (1.0 - t); if (stalk) prof = t > 0.7 ? max(1.0, mix(0.0075, 0.0045, h2.x) / max(w, 1e-4)) : 1.0; w *= prof;
  float up = len / length(vec2(1.0, lean)); vec3 D = vec3(dir.x, 0.0, dir.y), at = root + D * (up * lean * pow(t, stalk ? 2.4 : 1.55)) + G * (up * (t * (1.0 + 0.25 * lean) - (0.25 * lean + (stalk ? 0.10 : 0.0)) * t * t * t)) - vec3(0.0, 0.004, 0.0); if (lies) at = root + D * (len * (t - 0.3)) + G * (0.004 + 0.010 * h1.y * t);
  vec2 k = vec2(-dir.y, dir.x), v = vec2(-e.z, e.x) / max(length(e.xz), 0.01); vec2 sd = normalize(mix(k, v * (dot(k, v) < 0.0 ? -1.0 : 1.0), weed ? 0.1 : 0.5)); at += vec3(sd.x, 0.0, sd.y) * (w * side);
  float bend = len * 0.10 * t * t * uWind.z, g0 = gust(p, uTime) + 0.35 * sin(uTime * 4.7 + r1.y * 6.28), g1 = gust(p, uPrevTime) + 0.35 * sin(uPrevTime * 4.7 + r1.y * 6.28); vec3 sway = vec3(uWind.x, 0.0, uWind.y) * bend;
#ifdef SHADOW
  if (H < 0.11) return; at += vec3(sd.x, 0.0, sd.y) * (side * 0.004);
#endif
  vec3 n = normalize(G * 1.15 - D * 0.55 * (0.3 + 0.7 * t) + vec3(sd.x, 0.0, sd.y) * side * 0.9); if (weed) n = normalize(G * 1.6 + D * 0.3);
#ifndef SHADOW
  vec3 straw = mix(vec3(0.245, 0.192, 0.112), vec3(0.515, 0.435, 0.290), h1.y * 0.6 + 0.4 * n2), old = mix(vec3(0.185, 0.155, 0.120), vec3(0.33, 0.29, 0.225), h2.y), fresh = mix(vec3(0.058, 0.092, 0.020), vec3(0.155, 0.190, 0.052), h1.y), col = mix(h2.x < 0.42 ? old : straw, fresh, alive > h1.z ? 1.0 : 0.0); if (alive > h1.z) col = mix(col, straw * 0.9, smoothstep(0.55, 1.0, t) * step(0.6, h2.y)); if (weed) col = mix(vec3(0.050, 0.085, 0.022), vec3(0.105, 0.135, 0.045), h1.y); if (stalk) col = mix(straw, vec3(0.47, 0.385, 0.250), 0.6) * (t > 0.7 ? 0.95 : 0.85);
  col *= mix(0.72, 1.12, fract(r1.y * 7.3 + r2.x * 3.1)) * mix(vec3(0.80, 0.80, 0.86), vec3(1.10, 1.05, 0.94), fract(h4.x * 5.3 + h3.y)); vC = vec4(col * mix(0.56, 1.06, sqrt(t)), mix(0.45, 1.0, sqrt(t)) * (0.85 + 0.15 * high)); vB = vec3(side * 2.0, t, w / max(thin, 1e-5)); vK = stalk ? 2.0 + h1.y : weed ? 1.0 : 0.0;
#endif
  emit(at + sway * g0, at + sway * g1, n); }`;
const BLADE = /* glsl */`in vec4 vC; in vec3 vB; flat in float vK;
void main() { vec3 c = vC.rgb; float s = abs(vB.x); // the rib is paler, and the head of a stalk is made of spikelets that hang to both sides
  if (vK >= 2.0 && vB.y > 0.70) { float u = (vB.y - 0.70) * 30.0, i = floor(u), g = u - i, r = hash12(vec2(i, vK * 91.0)), w = smoothstep(0.0, 0.35, g) * smoothstep(1.05, 0.55, g) * (0.55 + 0.45 * r) * (1.0 - 0.5 * smoothstep(0.9, 1.0, vB.y)); if (vB.z > 2.0 && s > max(0.16, w)) discard; c *= 0.80 + 0.5 * r - 0.25 * smoothstep(0.5, 0.0, g); } else if (vB.z > 2.5) c *= vK == 1.0 ? 0.92 + 0.35 * smoothstep(0.16, 0.05, s) : 1.0 + 0.16 * smoothstep(0.30, 0.05, s) - 0.10 * s;
  writeG(c, normalize(vN), 0.66, 0.5, ${FLAG.FOLIAGE}.0, vK == 1.0 ? 0.25 : 0.42, vC.a); }`;

export function looks(u) {
  const surface = gMaterial({ name: 'zoo field', vert: VERT, frag: FRAG, uniforms: u }), tuft = gMaterial({ name: 'zoo grass', side: THREE.DoubleSide, vert: TUFT, frag: BLADE, uniforms: u }); tuft.main.vertexShader = EXT + tuft.main.vertexShader; tuft.shadow.vertexShader = EXT + tuft.shadow.vertexShader; return { surface, tuft };
}
// The corners and triangles of the three forms: nothing but numbers, the shader makes the blades out of them.
export function forms() { const I = [], start = [], count = []; for (const { blades, steps, first } of PARTS) { start.push(I.length); const per = steps * 2 + 1; for (let b = 0; b < blades; b++) { const o = first + b * per; for (let k = 0; k < steps - 1; k++) { const a = o + k * 2; I.push(a, a + 1, a + 3, a, a + 3, a + 2); } const a = o + steps * 2 - 2; I.push(a, a + 1, a + 2); } count.push(I.length - start.at(-1)); } return { index: new Uint16Array(I), start, count }; }
