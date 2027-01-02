// Shaders for single leaves next to the lens (near.js). One instance is LEAVES rows of the table of single.js on one shoot: leaves and pieces of twig, eight corners each.
import { DITHER, GLOW, QR, SHOOT, common } from './shaders.js';
import { ROWS } from './table.js';

// Leaves far from the lens of a film (near.js): shorter than THIN pixels none is drawn, fewer stand there instead and each is larger, but never fewer than one in 1 / FEW; SPARE: the last of them are just growing.
export const THIN = 5, FEW = 0.12, SPARE = 1.08;

// A tree and a shoot straight from the list instead of from a Group: tree | row of its model, row of its kind of leaf | shoot | first row of the table, how many
const HERE = /* glsl */`in uvec4 aS; ${ROWS} vec4 aI0, aI1, aI2; float lopped = 0.0, bent = 0.0; uvec2 cutB;
void treeIn() { rows(int(aS.x)); aI0 = placed(); aI1 = vec4(float(aS.y & 0xFFFFu), stretch(), 1.0); aI2 = vec4(shade(), chance(), 0.0); lopped = cleared(); bent = swept(); cutB = rowB.zw; }
`;
export const ONE_V = common(HERE) + QR + /* glsl */`
uniform usampler2D tShoot; uniform sampler2D tLeaf, tKind; uniform vec2 uNear; uniform float uFilm;
out vec2 vL; out vec3 vT; flat out vec4 vO; flat out vec4 vR; flat out vec4 vH; flat out vec4 vG; flat out float vFade; // vL: across the blade (1 at its widest) and along it | vR: hue of the leaf, its age, a chance number, how open it lies | vH: hue, shade, light through leaves, roughness and density | vG: brightness, row of the kind, twig: how green (leaf: -1), share of a pixel a thin twig covers
vec4 leafRow(int k, int j) { int x = k * 3 + j; return texelFetch(tLeaf, ivec2(x & 511, x >> 9), 0); }
vec4 turn(vec3 axis, float a) { return vec4(axis * sin(a * 0.5), cos(a * 0.5)); }
#ifdef SMALL
#define ROW(v) (c < 2 ? 0.0 : 1.0)
#define TIP(c) false
#else
#define ROW(v) (v)
#define TIP(c) (c == 0 || c == 7)
#endif
void main() {
  treeIn(); vec4 M0 = M(0), M5 = M(5), M6 = M(6); int s = int(aS.z), nth, c;
#ifdef SMALL
  nth = gl_VertexID >> 2; c = gl_VertexID & 3; // four corners: left and right at the foot, right and left at the tip
#else
  nth = gl_VertexID >> 3; c = gl_VertexID & 7;
#endif
  ${SHOOT}
  float far = length(uCam - root), t = sat((uNear.y - far) / max(uNear.y - uNear.x, 1e-3)); vFade = t;
  if (nth >= int(aS.w >> 24) || t <= 0.0 || lost || h < lopped + rnd * 0.3 - 0.1) { gl_Position = vec4(2.0, 2.0, 2.0, 1.0); return; }
  int k = int(aS.w & 0xFFFFFFu) + nth, kind = int(aS.y >> 16); vec4 A = leafRow(k, 0), B = leafRow(k, 1), C = leafRow(k, 2), K6 = texelFetch(tKind, ivec2(6, kind), 0), K7 = texelFetch(tKind, ivec2(7, kind), 0); float W = texelFetch(tKind, ivec2(0, kind), 0).w;
  float x = c == 1 || c == 4 ? -1.0 : c == 3 || c == 6 ? 1.0 : 0.0, long_ = K7.z * ss / (uPix * far), bent = 1.0, stay = 1.0; vec3 p, N, T, O = vec3(0.0); // long_: how many pixels long a leaf is
#ifdef SMALL
  x = c == 0 || c == 3 ? -1.0 : 1.0; stay = clamp(long_ * long_ / ${(THIN * THIN).toFixed(1)}, ${FEW}, 1.0); bent = 0.0;
#else
  if (uFilm > 0.5) bent = smoothstep(11.0, 17.0, long_); // a leaf lies flat before it becomes one of four corners
#endif
  float g = gust(aI0.xz, uTime) * uWind.z * M6.z, g0 = gust(aI0.xz, uPrevTime) * uWind.z * M6.z, wave = gust(root.xz, uTime) * uWind.z * M6.w;
  if (A.w < 0.0) { // twig: a ribbon that turns its width to the eye
    float v = ROW(c == 0 ? 0.0 : c < 4 ? 0.12 : c < 7 ? 0.88 : 1.0), r = mix(-A.w, B.w, v) * ss; vec3 e = A.xyz + B.xyz * v + C.xyz * v * (1.0 - v), ax = yawed(qr(sq, B.xyz + C.xyz * (1.0 - 2.0 * v)), cs); p = yawed(qr(sq, e), cs) * ss; bool tied = C.w < 0.0;
    if (tied) { v = ROW(c == 0 ? -0.02 : c < 4 ? 0.05 : c < 7 ? 0.55 : 1.12); vec3 bow = -hold - length(hold) * way; p = hold * (1.0 - v) + bow * v * (1.0 - v); ax = bow * (1.0 - 2.0 * v) - hold; r = lr * mix(1.25, 0.8, sat(v)); } // the last row of every shoot: the twig that ties it to its branch, bent until it points the way the shoot does
    vec3 V = normalize(uCam - (root + p)), S = cross(ax, V); float l = length(S); S = l > 1e-6 ? S / l : vec3(1.0, 0.0, 0.0);
    float w = max(r, uPix * length(uCam - (root + p)) * 0.55); if (TIP(c)) x = 0.0; p += S * x * w; N = V; T = S; vL = vec2(x, v); vG = vec4(aI2.y * (tied ? 0.58 : 1.0), float(kind), max(C.w, 0.0), r / w * (tied ? smoothstep(0.30, 0.95, length(uCam - root - way * 0.3 * ss)) : 1.0)); /* before the lens the twig of a shoot dissolves with its leaves */ vR = vec4(0.0, 0.0, rnd, 1.0);
  } else {
    float n = A.w * inversesqrt(stay) * sat((stay * ${SPARE.toFixed(2)} - C.z) / (${(SPARE - 1).toFixed(2)} * stay)), v = ROW(c == 0 ? -0.14 : c < 4 ? K6.x : c < 7 ? K6.y : 1.02), r1 = fract(C.z * 7.13 + 0.3), r2 = fract(C.z * 17.7 + 0.6), r3 = fract(C.z * 41.3 + 0.1), y = max(v, 0.0), wide = W * K7.y;
    float fo = K6.z * (0.7 + 0.6 * r1) * bent, cu = K6.w * (0.3 + 1.3 * r2) * bent, tw = K7.x * (r3 * 2.0 - 1.0) * mix(0.5, y, bent); vec3 q = vec3(x * wide * n, v * n, (abs(x) * wide * fo - 0.5 * cu * y * y) * n), m = normalize(vec3(-fo * x, cu * y, 1.0)), d_ = vec3(1.0, 0.0, fo * x); // m: upper side, d_: across
    float ct = cos(tw), st = sin(tw); q.xz = vec2(q.x * ct - q.z * st, q.x * st + q.z * ct); m.xz = vec2(m.x * ct - m.z * st, m.x * st + m.z * ct); d_.xz = vec2(d_.x * ct - d_.z * st, d_.x * st + d_.z * ct);
    // Each leaf nods and rolls about its stalk in its own time.
    float lone = fract(C.z * 3.77 + rnd), fl = 0.5 * uWind.z * M6.w + 0.7 * wave; vec2 a1 = tremble(lone, 1.0, uTime) * fl * vec2(0.22, 0.30), a0 = tremble(lone, 1.0, uPrevTime) * fl * vec2(0.22, 0.30);
    vec3 X = vec3(1.0, 0.0, 0.0), Y = vec3(0.0, 1.0, 0.0), q1 = qr(turn(X, a1.x), qr(turn(Y, a1.y), q)), q0 = qr(turn(X, a0.x), qr(turn(Y, a0.y), q)); m = qr(turn(X, a1.x), qr(turn(Y, a1.y), m));
    p = yawed(qr(sq, A.xyz + qr(B, q1)), cs) * ss; O = yawed(qr(sq, qr(B, q0 - q1)), cs) * ss; N = yawed(qr(sq, qr(B, m)), cs); T = yawed(qr(sq, qr(B, d_)), cs); vL = vec2(x * K7.y, v); vG = vec4(aI2.y, float(kind), -1.0, 1.0); vR = C;
  }
  vO = vec4(yawed(octDec(vec2(float(b.w & 255u), float(b.w >> 8 & 255u)) / 127.5 - 1.0), cs), M5.x); vH = vec4(d.w * 2.0 - 1.0 + aI2.x, d.x, M6.y, M6.x); vT = T;
  float own = fract(rnd * 7.3 + aI2.z); vec3 om = twigSwing(way, own, wave, uTime), p0 = p + O;
  emit(root + p + cross(om, p - hold) + limbSway(d.y, d.z, h, g, uTime), root + p0 + cross(twigSwing(way, own, wave, uPrevTime), p0 - hold) + limbSway(d.y, d.z, h, g0, uPrevTime), N + cross(om, N));
}`;
const SHAPE = /* glsl */`
uniform sampler2D tKind; in vec2 vL; in vec3 vT; flat in vec4 vO, vR, vH, vG;
vec4 kindOf(int j) { return texelFetch(tKind, ivec2(j, int(vG.y)), 0); }
// Inside a bite or a hole that a caterpillar has left (below 0), and how far it is to its edge, in lengths of the leaf.
float eaten(vec2 q, float W, float rnd) { float c = fract(rnd * 29.7); if (c > 0.17) return 1.0; float v0 = 0.22 + 0.56 * fract(rnd * 53.1), s = fract(rnd * 71.9) < 0.5 ? -1.0 : 1.0, r = W * (0.22 + 0.4 * fract(rnd * 91.7)); vec2 o = q - vec2(s * W * (c < 0.10 ? 1.02 : 0.5), v0); float d = length(o * vec2(1.0, 0.8)) - (c < 0.10 ? r : r * 0.42) * (1.0 + 0.5 * (vnoise(q * 40.0 / max(W * 3.0, 0.3) + rnd * 50.0) - 0.5)); return d; }
`;
export const ONE_F = DITHER + GLOW + SHAPE + /* glsl */`
void main() {
  float n = dn(uFrameNo); if (faded(n) || n > lens(distance(vWorld, uCam))) discard; n = de(uFrameNo, vR.z);
  vec4 K0 = kindOf(0), K1 = kindOf(1), K2 = kindOf(2), K3 = kindOf(3), K4 = kindOf(4); vec2 q = vec2(vL.x * K0.w, vL.y), gx = dFdx(q), gy = dFdy(q); float px = max(length(gx), length(gy)); // px: a pixel, in lengths of the leaf
  vec3 N = normalize(vN), T = normalize(vT); bool up = gl_FrontFacing;
  if (vG.z >= 0.0) { if (vG.w < 0.98 && n > vG.w) discard; float x = clamp(vL.x, -1.0, 1.0); vec3 V = N; N = normalize(T * x + V * sqrt(1.0 - x * x)); vec3 c = mix(K4.rgb, K0.rgb * 1.15, vG.z) * (0.8 + 0.4 * vnoise(vec2(vL.x * 3.0, vL.y * 60.0) + vR.z * 40.0)); writeG(c * vG.x, N, 0.8, 0.0, 0.0, 0.0, vH.y * 0.85); return; }
  float rnd = vR.z, age = vR.y, open = vR.w, W = K0.w, v = q.y, ax = abs(q.x); vec4 K7 = kindOf(7);
  float half_ = W * K7.w * pow(max(v, 1e-4), K1.w) * pow(max(1.0 - v, 1e-4), K2.w), u = ax / max(half_, 1e-4), saw = fract(v * K4.w + 0.4 * (1.0 - u)); bool stalk = v < 0.012;
  if (stalk) { if (ax > max(0.011, px * 0.5) || (0.011 < px * 0.5 && n > 0.022 / px)) discard; } else if (u > 1.0 - K3.w * saw * smoothstep(0.03, 0.006, px) || v >= 1.0) discard;
  vec4 K5 = kindOf(5); float bite = eaten(q, W, rnd); if (bite < 0.0) discard;
  // Colours, veins and spots as in the photograph (BF in leaves.js), as fine as a pixel can hold.
  float t = ax, fine = smoothstep(0.045, 0.012, px), vein = smoothstep(K5.w * (1.35 - v) + px, K5.w * 0.25, t) * sat(K5.w * 1.4 / px), s2 = fract(v * K5.x - t * K5.y * K5.x + (q.x > 0.0 ? 0.0 : 0.45)); if (K5.x > 0.0) vein = max(vein, smoothstep(0.13, 0.0, abs(s2 - 0.5)) * 0.42 * (1.0 - u * 0.75) * fine);
  float m = fbm(vec2(vL.x, v) * 5.0 + rnd * 77.0), m2 = mix(0.5, vnoise(vec2(vL.x, v) * 23.0 + rnd * 31.0), fine), edge = 1.0 - u;
  vec3 c = up ? K0.rgb : K1.rgb; c = mix(c, up ? K2.rgb : K2.rgb * 0.9 + K1.rgb * 0.2, vein * K5.z * (up ? 1.0 : 1.25)); c *= (0.80 + 0.42 * m) * (0.93 + 0.14 * m2) * (0.80 + 0.42 * fract(rnd * 7.31 + 0.2)); c *= vec3(1.0 + 0.30 * vR.x, 1.0 + 0.12 * vR.x, 1.0 - 0.18 * vR.x);
  float yellow = step(0.965, fract(rnd * 13.31)); c = mix(c, vec3(dot(c, vec3(0.4, 0.7, 0.1))) * vec3(1.75, 1.45, 0.42), yellow * (0.55 + 0.45 * smoothstep(0.02, 0.10, t - vein * 0.1))); // a leaf about to fall loses its green from the edges inwards
  float dry = smoothstep(0.42, 0.95, age * 1.1 + (1.0 - edge) * 0.55 * age + (m - 0.5) * 0.7 * age); dry = max(dry, smoothstep(0.022, 0.004, bite)); dry = max(dry, step(0.72, fract(rnd * 5.93)) * smoothstep(0.62, 0.72, m2 * 0.6 + m * 0.5) * 0.8 * fine); c = mix(c, K3.rgb * (0.7 + 0.6 * m), dry * (up ? 0.85 : 0.7)); if (stalk) c = mix(K2.rgb, K4.rgb, 0.4);
  float tr = 0.85 * (1.0 - 0.8 * vein) * (1.0 - 0.5 * dry), slope = K5.x > 0.0 ? cos(s2 * 6.2831853) * u * K5.z * 0.34 * fine : 0.0; if (stalk) tr = 0.0;
  if (!up) N = -N; vec3 Y = cross(N, T) * (up ? 1.0 : -1.0); vec2 wave = vec2(0.0); if (fine > 0.0) wave = (vec2(vnoise(vec2(vL.x * 1.7, v * 4.6) + rnd * 19.0), vnoise(vec2(vL.x * 1.7 + 7.0, v * 4.6) + rnd * 43.0)) - 0.5) * 0.46 * fine; /* no blade is flat: its shine comes in patches */ N = normalize(N - Y * (slope + wave.y) + T * (sign(q.x) * slope * K5.y * 0.7 + wave.x));
  float shade = 0.48 + 0.74 * open * open, ao = mix(1.0, open, 0.85) * vH.y; c *= shade; vec3 nn = normalize(N + vO.xyz * vO.w); float hue = vH.x; c *= vec3(1.0 + 0.26 * hue, 1.0 + 0.13 * hue, 1.0 - 0.12 * hue) * vG.x;
  float rough = max(fract(vH.w), up ? 0.0 : 0.66) + 0.12 * dry + 0.14 * vein + 0.10 * (m2 - 0.5); rough = mix(rough, max(rough, 0.6), smoothstep(0.03, 0.12, px)); /* a leaf of a few pixels shows one glint of the many its bent blade throws, and that one would fill it */ float small = smoothstep(0.02, 0.05, px); /* the shade between leaves of a few pixels is found a second time in the depth of the picture, which a flat card does not have: give it back, or a crown grows dark where its cards turn into leaves */ writeG(inner(c, ao), nn, rough, floor(vH.w) + 0.02, 1.0, through(vH.z * tr * 1.18 * shade * (1.0 + 0.3 * small), c.g), min(ao * (1.0 + 0.5 * small), 1.0));
}`;
export const ONE_S = DITHER + /* glsl */`void main() { if (faded(dn(5.0))) discard; }`;
