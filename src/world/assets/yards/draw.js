// How the washing is drawn. The surface between the spots (pose.js) is a smooth curve in both directions; corners and directions come from it for now and for one picture ago, so cloth in a gust is blurred as it should be.
// The rope has its own table (rope.js): height and sideways shift along each line. A piece hangs from it where its pegs are; the hem is laid over it.
import * as THREE from 'three';
import { SHLIGHT } from '../../../engine/common.js';
import { FINE } from '../../../engine/macro.js';
import { gMaterial } from '../../../engine/materials.js';
import { ACROSS } from './pose.js';
import { SAMPLES, THICK } from './rope.js';

export const PIECE = 8; // texels for one piece: see pieceRow()
// Asks the tables. Everything here is measured in the frame of a line: x along the rope, y up, z the side the wind blows to.
export const TABLES = /* glsl */`
uniform highp sampler2D tPose, tPiece, tRope, tNet; const float ROPE = ${THICK.toFixed(5)};
vec4 piece(int p, int k) { return texelFetch(tPiece, ivec2(k, p), 0); }
vec3 spot(int row, int late, int n) { return texelFetch(tPose, ivec2((n & ${ACROSS - 1}) + late * ${ACROSS}, row + n / ${ACROSS}), 0).xyz; }
// Shares of four neighbouring handles, and how they change; past the last one the curve goes on straight
void shares(float t, float last, out ivec4 at, out vec4 w, out vec4 d) {
  float i = clamp(floor(t), 0.0, last - 1.0), f = t - i, g = 1.0 - f, f2 = f * f, f3 = f2 * f; w = vec4(g * g * g, 3.0 * f3 - 6.0 * f2 + 4.0, -3.0 * f3 + 3.0 * f2 + 3.0 * f + 1.0, f3) / 6.0; d = vec4(-g * g, 3.0 * f2 - 4.0 * f, -3.0 * f2 + 2.0 * f + 1.0, f2) * 0.5;
  if (i < 0.5) { w.y += 2.0 * w.x; w.z -= w.x; w.x = 0.0; d.y += 2.0 * d.x; d.z -= d.x; d.x = 0.0; } if (i > last - 1.5) { w.z += 2.0 * w.w; w.y -= w.w; w.w = 0.0; d.z += 2.0 * d.w; d.y -= d.w; d.w = 0.0; }
  at = clamp(ivec4(int(i) - 1, int(i), int(i) + 1, int(i) + 2), 0, int(last)); }
// A place on a net: ij counts in spots. pu, pv: along the net's two directions, one spot long
vec3 surface(int row, int late, vec3 net, vec2 ij, out vec3 pu, out vec3 pv) { ivec4 a, b; vec4 wu, du, wv, dv; shares(ij.x, net.y - 1.0, a, wu, du); shares(ij.y, net.z - 1.0, b, wv, dv); vec3 p = pu = pv = vec3(0.0); int o = int(net.x), nu = int(net.y);
  for (int j = 0; j < 4; j++) { if (wv[j] == 0.0 && dv[j] == 0.0) continue; vec3 s = vec3(0.0), t = vec3(0.0); for (int i = 0; i < 4; i++) { if (wu[i] == 0.0 && du[i] == 0.0) continue; vec3 c = spot(row, late, o + b[j] * nu + a[i]); s += c * wu[i]; t += c * du[i]; } p += s * wv[j]; pu += t * wv[j]; pv += s * dv[j]; } return p; }
// Height and side of the rope at s metres from its start; strand 0: the lower one, that carries the washing
vec2 rope(int line, int late, int strand, float s, float L) { float u = clamp(s / L, 0.0, 1.0) * ${(SAMPLES - 1).toFixed(1)}, i = min(floor(u), ${(SAMPLES - 2).toFixed(1)}); int y = line * 4 + late * 2 + strand; return mix(texelFetch(tRope, ivec2(int(i), y), 0).xy, texelFetch(tRope, ivec2(int(i) + 1, y), 0).xy, u - i); }
`;
// The hem over the rope. top: the edge of the cloth right above or below the place, down: its way from there, far: metres from the edge (above it: less than 0), R: how far this layer lies from the middle of the rope.
export const LAID = /* glsl */`
vec3 laid(vec3 p, vec3 top, vec3 down, float far, float R, inout vec3 n) {
  float lean = atan(down.z, max(-down.y, 0.02)), below = max(-top.y, 0.0) / max(cos(lean), 0.3), a = -far - below, w = (1.0 - smoothstep(0.012, 0.035, abs(top.z))) * (1.0 - smoothstep(0.9, 1.3, abs(lean))); if (w <= 0.0) return p;
  vec2 c = vec2(cos(lean), sin(lean)); if (a <= 0.0) { float k = w * exp(a / 0.028); p.zy += (c * R - vec2(top.z, 0.0)) * k; return p; }
  float turn = PI - lean, t = lean + a / R, over = a - turn * R; vec2 q = t < PI ? R * vec2(cos(t), sin(t)) : vec2(-R - over * 0.10, -over), m = t < PI ? vec2(cos(t), sin(t)) : vec2(-1.0, 0.1); vec3 o = p; p.zy = mix(p.zy, q, w); n = normalize(mix(n, vec3(0.0, m.y, m.x), w)); return p; }
`;
const VERT = TABLES + LAID + /* glsl */`
in vec3 aAt; in vec2 aFlat; in vec4 aEdge; in float iPiece;
#ifndef SHADOW
out vec2 vFlat; out vec4 vEdge; flat out ivec2 vId; flat out float vHand;
#endif
vec3 place(int id, int late, vec4 A, vec4 net, out vec3 n) {
  vec4 F = piece(id, 6); vec3 pu, pv; float up = max(0.0, -aAt.y); vec3 p = surface(int(A.x), late, net.xyz, vec2(aAt.x, max(aAt.y, 0.0)), pu, pv); n = normalize(cross(pv, pu));
  if (F.z > 0.0 && net.w > 0.0 && aAt.y < 5.0) { vec3 top = p, tv = pv, tu; if (aAt.y > 0.0) top = surface(int(A.x), late, net.xyz, vec2(aAt.x, 0.0), tu, tv); vec3 down = normalize(tv); if (up > 0.0) p = top - down * up; p = laid(p, top, down, up > 0.0 ? -up : distance(p, top), ROPE + (net.w > 1.5 ? 0.0013 : 0.0005), n); }
  if (F.w > 0.0) { /* a sheet over the rope: half on each side */ float a = aFlat.y, R = ROPE + 0.0005, t = a / R, w = 1.0 - smoothstep(0.012, 0.11, abs(a)); vec2 q = abs(t) < PI * 0.5 ? R * vec2(sin(t), cos(t)) : vec2(sign(a) * R, -abs(a) + R * PI * 0.5), m = abs(t) < PI * 0.5 ? vec2(sin(t), cos(t)) : vec2(sign(a), 0.0); p.zy = mix(p.zy, q, w); n = normalize(mix(n, vec3(0.0, m.y, m.x), w)); }
  vec4 B = piece(id, 1), C = piece(id, 2); float s = A.z + clamp(aFlat.x, -F.x, F.x) * F.y * A.w; vec2 r = rope(int(A.y), late, 0, s, B.w); vec2 h = B.xz + C.xy * (A.z + p.x * A.w) + C.zw * (p.z + r.y); n = normalize(vec3(C.x * n.x * A.w + C.z * n.z, n.y, C.y * n.x * A.w + C.w * n.z)); return vec3(h.x, B.y + r.x + p.y, h.y); }
void main() {
  int id = int(iPiece + 0.5); vec4 A = piece(id, 0), net = texelFetch(tNet, ivec2(int(aAt.z + 0.5), 0), 0); vec3 n, m, w = place(id, 0, A, net, n), b = w;
#ifndef SHADOW
  b = place(id, 1, A, net, m); vec4 C = piece(id, 2); vFlat = aFlat; vEdge = aEdge; vId = ivec2(id, int(aAt.z + 0.5)); vHand = A.w * (C.x * C.w - C.y * C.z);
#else
  if (texelFetch(tNet, ivec2(int(aAt.z + 0.5), 2), 0).w > 11.5) w = vec3(0.0); // net throws no shade worth drawing
  w -= toLight(w) * 0.035; // for its shadow the cloth stands a little behind itself, seen from the sun: nothing else changes, but where the light only strokes it, it no longer shades itself in steps
#endif
  emit(w, b, n);
}`;
const FRAG = SHLIGHT + FINE + /* glsl */`
in vec2 vFlat; in vec4 vEdge; flat in ivec2 vId; flat in float vHand; uniform highp sampler2D tPiece, tNet; uniform vec3 uLightDir, uSunCol; uniform float uGain, uFar, uTry;
float band(float x, float w, float px) { return smoothstep(-px, px, w * 0.5 - abs(x)); }
// Stripes and grids that are not finer than the picture: the mean where they would be
float wave(float x, float pitch, float px) { return sin(x / pitch * 6.2831853) * (1.0 - smoothstep(0.22, 0.55, px / pitch)); }
float stripe(float x, float share, float px) { float t = abs(fract(x) - 0.5) - 0.5 * (1.0 - share); return clamp(t / max(px, 1e-5) + 0.5, 0.0, 1.0); }
// Cotton comes out of the tub full of small straight creases, no two alike: the slope they give the surface. size: metres from one to the next
vec2 creases(vec2 p, float size, float seed) { vec2 g = p / size + seed, i = floor(g), s = vec2(0.0);
  for (int y = -1; y < 2; y++) for (int x = -1; x < 2; x++) { vec2 c = i + vec2(x, y); vec3 h = hash33(vec3(c, 3.7)); float a = h.x * 3.14159; vec2 e = vec2(cos(a), sin(a)), r = g - c - 0.5 - (h.yz - 0.5) * 0.9; float t = dot(r, e), k = fract(h.x * 61.7), len = 0.45 + 0.5 * k, q = 1.0 - t * t / (len * len); if (q <= 0.0) continue;
    float w = 0.05 + 0.09 * fract(h.y * 47.3), d = (r.y * e.x - r.x * e.y + 0.09 * sin(t * 4.0 + h.y * 6.0)) / w; s += vec2(-e.y, e.x) * d * exp(-d * d) * q * q * (fract(h.z * 37.1) < 0.5 ? -1.0 : 1.0) * (0.35 + 0.65 * k); } return s; }
// Between the creases it is made of small flat faces that lean every way, as crumpled paper is. The slope of the face a spot lies on; soft: how round the edges between them are
vec2 faces(vec2 p, float size, float seed, float soft) { vec2 g = p / size + seed, i = floor(g), s = vec2(0.0); float D[9], m = 9.0, W = 0.0; vec2 L[9]; for (int k = 0; k < 9; k++) { vec2 c = i + vec2(k % 3, k / 3) - 1.0; vec3 h = hash33(vec3(c, 5.1)); vec2 r = g - c - 0.5 - (h.xy - 0.5) * 0.9; D[k] = dot(r, r); L[k] = vec2(h.z, fract(h.z * 57.31 + h.x * 3.17)) * 2.0 - 1.0; m = min(m, D[k]); } for (int k = 0; k < 9; k++) { float w = exp((m - D[k]) / soft); s += L[k] * w; W += w; } return s / W; }
// A row of stitches: d metres beside it, a metres along it
float stitches(float d, float a, float px) { return band(d, 0.0009, px * 0.5) * mix(smoothstep(0.14, 0.22, abs(fract(a / 0.0027) - 0.5)), 0.66, smoothstep(0.3, 0.9, px / 0.0027)); }
// Cloth that lies on cloth: d is less than 0 on the upper piece, dir points away from it
void onto(float d, vec2 dir, float px, inout vec2 slope, inout vec3 c) { float w = max(0.0012, px); slope += dir * exp(-d * d / (w * w)) * 0.7 * min(1.0, 0.0012 / w); c *= 1.0 - 0.22 * exp(-max(d, 0.0) / max(0.0018, px)) * step(-0.5 * px, d) * min(1.0, 0.0018 / px); }
// A patch pocket: middle at x, from y0 (its point) to y1 (the way in), half as wide as w
float patchy(vec2 p, float x, float w, float y0, float y1, out vec2 dir) { float a = abs(p.x - x), side = a - w, up = p.y - y1, low = y0 + a * 0.16 - p.y; if (side > max(up, low)) { dir = vec2(sign(p.x - x), 0.0); return side; } if (up > low) { dir = vec2(0.0, 1.0); return up; } dir = vec2(0.0, -1.0); return low; }
void button(vec2 q, float r, vec3 tone, float px, inout vec2 slope, inout vec3 c, inout float rough) { float d = length(q), k = smoothstep(r + px, r - px, d); if (d > r * 1.8 + px) return; c *= 1.0 - 0.35 * (1.0 - smoothstep(r, r * 1.5 + px, d)) * (1.0 - k); vec2 h = abs(q) - r * 0.2; float hole = (1.0 - smoothstep(r * 0.10, r * 0.10 + px, length(h))) * step(px, r * 0.35); c = mix(c, tone * (1.0 - 0.7 * hole), k); slope = mix(slope, q / r * 0.35 - q / max(d, 1e-5) * 1.2 * exp(-pow((d - r * 0.72) / (r * 0.12), 2.0)), k); rough = mix(rough, 0.35, k); }
// What the tailor put on. y counts from the hem at the rope, so a shirt stands on its head here
void tailor(int what, vec2 f, vec4 edge, float px, vec3 thread, inout vec3 c, inout vec2 slope, inout float layers, inout float rough) {
  vec2 dir; float X = abs(f.x), s = f.x < 0.0 ? -1.0 : 1.0, lay = 0.0;
  if (what == 1) { float d = X - 0.0165; onto(d, vec2(s, 0.0), px, slope, c); lay += smoothstep(px, -px, d); c = mix(c, thread, 0.5 * stitches(X - 0.0125, f.y, px)); d = patchy(f, 0.105, 0.055, 0.425, 0.555, dir); onto(d, dir, px, slope, c); lay += smoothstep(px, -px, d); c = mix(c, thread, 0.5 * step(d, 0.0) * stitches(d + 0.0022, f.x + f.y, px)); if (d < 0.0) c = mix(c, thread, 0.5 * stitches(f.y - 0.533, f.x, px)); float k = floor((f.y - 0.115) / 0.088 + 0.5); if (k > -0.5 && k < 6.5) button(vec2(f.x, f.y - 0.115 - 0.088 * k), 0.0056, vec3(0.70, 0.68, 0.62), px, slope, c, rough); }
  else if (what == 2) { float d = 0.662 - f.y; onto(d, vec2(0.0, -1.0), px, slope, c); lay += smoothstep(px, -px, d); c = mix(c, thread, 0.5 * stitches(d + 0.003, f.x, px)); if (d > 0.0) onto(X - 0.011, vec2(s, 0.0), px, slope, c); }
  else if (what == 5 || what == 6) { if (X < 0.098) { float d = edge.w - 0.019; onto(d, vec2(0.0, -1.0), px, slope, c); float k = smoothstep(px, -px, d); lay += k; slope.x += 0.5 * k * wave(f.x, 0.0023, px); } }
  else if (what == 8 || what == 9) { bool blue = distance(thread, c) > 0.2; float yb = 1.018, Q = 0.75, lx = min(abs(X - 0.045), abs(X - 0.165)); 
    if (what == 8) { float r = length(vec2(X - 0.215, min(f.y - yb, 0.0))), d = 0.105 - r; if (f.y < yb && r > 0.02) { onto(d, normalize(vec2(-(X - 0.215) * s, yb - f.y)), px, slope, c); c = mix(c, thread, Q * stitches(d + 0.003, atan(f.y - yb, X - 0.215) * 0.105, px)); c = mix(c, thread, Q * stitches(d + 0.009, atan(f.y - yb, X - 0.215) * 0.105, px)); } if (f.x > 0.0 && f.y < yb) { vec2 q = vec2(f.x, min(f.y - (yb - 0.135), 0.0)); float j = length(q) - 0.036, a = f.y > yb - 0.135 ? f.y : atan(q.y, q.x) * 0.036; if (f.y > yb - 0.18) { c = mix(c, thread, Q * stitches(j, a, px)); c = mix(c, thread, Q * stitches(j + 0.006, a, px)); lay += 0.7 * smoothstep(px, -px, j); } } }
    else { float d = patchy(vec2(X, f.y), 0.108, 0.072, 0.792, 0.948, dir); dir.x *= s; onto(d, dir, px, slope, c); lay += smoothstep(px, -px, d); if (d < 0.0) { c = mix(c, thread, Q * stitches(d + 0.003, X + f.y, px)); c = mix(c, thread, Q * stitches(d + 0.009, X + f.y, px)); } float y = f.y - (0.985 - 0.045 * (1.0 - X / 0.25)); if (f.y < yb) { onto(-y, vec2(0.0, -1.0), px, slope, c); c = mix(c, thread, Q * stitches(y - 0.003, f.x, px)); c = mix(c, thread, Q * stitches(y - 0.009, f.x, px)); } }
    c = mix(c, thread, Q * stitches(f.y - yb - 0.003, f.x, px)); c = mix(c, thread, Q * stitches(f.y - 1.056, f.x, px)); { float d = max(lx - 0.0055, max(yb - 0.007 - f.y, f.y - 1.058)); onto(d, vec2(lx == abs(X - 0.045) ? sign(X - 0.045) * s : sign(X - 0.165) * s, 0.0), px, slope, c); c = mix(c, thread, Q * step(d, 0.0) * stitches(lx - 0.0035, f.y, px)); } if (what == 8) button(vec2(f.x - 0.004, f.y - 1.038), 0.0086, blue ? vec3(0.42, 0.25, 0.13) : vec3(0.12, 0.10, 0.08), px, slope, c, rough); }
  else if (what == 10) { float d = abs(f.y - 0.385); vec2 e = vec2(0.0, sign(f.y - 0.385)); onto(d - 0.0015, e, px, slope, c); slope.x += 0.35 * wave(f.x, 0.012, px) * exp(-d / 0.012); }
  layers += lay; }
void main() {
  { float a = 1.0 - smoothstep(uFar - 40.0, uFar - 6.0, length(fromCam())); if (a < 1.0 && ign(gl_FragCoord.xy, uFrameNo) >= a) discard; }
  vec4 K = texelFetch(tPiece, ivec2(3, vId.x), 0), T = texelFetch(tPiece, ivec2(4, vId.x), 0), M = texelFetch(tPiece, ivec2(5, vId.x), 0), H = texelFetch(tNet, ivec2(vId.y, 1), 0), F = texelFetch(tNet, ivec2(vId.y, 2), 0);
  vec3 V = normalize(fromCam()), N = normalize(vN) * (gl_FrontFacing == (vHand > 0.0) ? 1.0 : -1.0); { float k = dot(N, V); if (k > -0.02) N = normalize(N - V * (k + 0.02)); }
  vec2 f = vFlat; float px = max(length(dFdx(f)), length(dFdy(f))), seed = K.y, away = length(fromCam()); int weave = int(K.w + 0.5), print = int(T.w + 0.5), what = int(F.w + 0.5); vec2 g = what == 3 || what == 7 ? vec2(vEdge.z, vEdge.x) : f; /* on a sleeve the threads run along the arm */
  // The colour
  vec3 c = T.rgb; float p = M.w; if (print == 1) c = mix(c, M.rgb, stripe(g.x / p, 0.36, px / p)); else if (print == 2) { float a = stripe(g.x / p, 0.5, px / p), b = stripe(g.y / p, 0.5, px / p); c = mix(c, M.rgb, 0.5 * (a + b)); } else if (print == 3) c = mix(c, M.rgb, stripe(g.y / p, 0.42, px / p));
  else if (print == 4) { /* small flowers, strewn: no two rows alike */ vec2 q = f / p + vec2(0.0, 0.5 * mod(floor(f.x / p), 2.0)), i = floor(q); vec3 h = hash33(vec3(i, 9.1)); q = fract(q) - 0.5 - (h.xy - 0.5) * 0.44; float a = atan(q.y, q.x) + h.z * 6.28, r = length(q) / (0.62 + 0.5 * fract(h.z * 17.0)), e = px / p / 0.8; if (h.x < 0.86) { vec2 l = mat2(cos(h.z * 6.28), sin(h.z * 6.28), -sin(h.z * 6.28), cos(h.z * 6.28)) * q - vec2(0.24, 0.0); c = mix(c, vec3(0.10, 0.17, 0.06), 1.0 - smoothstep(1.0 - e * 9.0, 1.0 + e * 9.0, length(l / vec2(0.13, 0.05)))); c = mix(c, M.rgb * (0.86 + 0.14 * cos(a * 5.0)), 1.0 - smoothstep(-e, e, r - 0.19 * (0.80 + 0.20 * abs(cos(a * 2.5))))); c = mix(c, vec3(0.50, 0.22, 0.04), 1.0 - smoothstep(-e, e, r - 0.05)); } }
  else if (print == 5) { vec2 q = f / p + vec2(0.5 * mod(floor(f.y / p), 2.0), 0.0); c = mix(c, M.rgb, 1.0 - smoothstep(-px / p, px / p, length(fract(q) - 0.5) - 0.17)); }
  float layers = 1.0, rough = 0.86; vec2 slope = vec2(0.0); vec3 thread = weave == 4 && T.b > T.r * 1.5 ? vec3(0.46, 0.25, 0.07) : c * 0.80;
  // Denim fades where it is worn and beside its seams
  if (weave == 4 || weave == 7) { float jeans = weave == 4 ? 1.0 : 0.35, slub = vnoise(vec2(f.x * 1900.0, f.y * 70.0)) - 0.5, wear = smoothstep(0.35, 0.8, vnoise(f * vec2(9.0, 5.0) + seed * 17.0)) * 0.35 + 0.5 * exp(-min(vEdge.x, vEdge.y) / 0.006) * (0.5 + 0.5 * wave(f.y, 0.011, px)) + 0.4 * exp(-vEdge.z / 0.02); c = mix(c, c * 1.55 + 0.018, wear * jeans); c *= 1.0 + 0.26 * jeans * jeans * slub * (1.0 - smoothstep(0.0004, 0.0018, px)); }
  // The wings of the bee are white net with a dark rim: threads two millimetres apart, from further off a third of the light stays on them
  if (what == 12) { float rim = smoothstep(0.004 + px, 0.004 - px, min(vEdge.y, min(vEdge.z, vEdge.w))), n = smoothstep(0.12, 0.45, px / 0.0022); vec2 q = abs(fract(vec2(f.x + f.y, f.x - f.y) / 0.0022) - 0.5), t = smoothstep(vec2(0.40 - px / 0.0022), vec2(0.40 + px / 0.0022), q); if (ign(gl_FragCoord.xy + 31.0, uFrameNo) >= max(mix(1.0 - (1.0 - t.x) * (1.0 - t.y), 0.36, n), rim)) discard; c = mix(vec3(0.80, 0.82, 0.86), vec3(0.03), rim); }
  // Hems are folded twice; a seam is a ridge. H: how wide the hem at each edge is (less than 0: a seam)
  for (int k = 0; k < 4; k++) { float h = H[k], d = vEdge[k], a = k < 2 ? f.y : f.x; vec2 dir = k == 0 ? vec2(1, 0) : k == 1 ? vec2(-1, 0) : k == 2 ? vec2(0, 1) : vec2(0, -1); if (h > 0.0) { layers += 2.0 * smoothstep(h + px, h - px, d); onto(d - h, dir, px, slope, c); c = mix(c, thread, 0.55 * stitches(d - h + 0.0024, a, px)); if (h < 0.05) slope += (k < 2 ? vec2(0, 1) : vec2(1, 0)) * 0.22 * wave(a, 0.014 + 0.004 * sin(a * 31.0), px) * smoothstep(h * 1.6, 0.0, d); } else if (h < 0.0) { layers += smoothstep(-h + px, -h - px, d); float e = (d + h) / max(0.0015, px); slope -= dir * exp(-e * e) * 0.5 * min(1.0, 0.0015 / px); slope += (k < 2 ? vec2(0, 1) : vec2(1, 0)) * 0.20 * wave(a, 0.013 + 0.003 * sin(a * 37.0), px) * exp(-d / 0.008); } }
  if (what > 0 && px < 0.012) tailor(what, f, vEdge, px, thread, c, slope, layers, rough);
  // Creases stay in cotton until it is ironed, more in some places than in others; knitwear and towels have few
  { float k = (weave == 0 ? 1.0 : weave == 4 || weave == 7 ? 0.9 : weave == 1 ? 0.30 : 0.12) * (0.35 + 0.9 * vnoise(f * 5.0 + seed * 91.0)); if (k > 0.05) { float a = 1.0 - smoothstep(0.006, 0.02, px), b = 1.0 - smoothstep(0.002, 0.007, px); if (uTry < 0.5) { if (a > 0.0) slope += creases(f, weave == 4 || weave == 7 ? 0.085 : 0.062, seed * 37.0) * 0.46 * k * a; if (b > 0.0) slope += creases(f.yx, 0.024, seed * 53.0) * 0.22 * k * b; } else { if (a > 0.0) slope += (faces(mat2(0.8, 0.6, -0.6, 0.8) * f, weave == 4 || weave == 7 ? 0.075 : 0.052, seed * 37.0, 0.12) * 0.13 + creases(f, 0.11, seed * 37.0) * 0.22) * k * a; if (b > 0.0) slope += faces(mat2(0.6, -0.8, 0.8, 0.6) * f, 0.019, seed * 53.0, 0.13) * 0.06 * k * b; } } }
  if (weave == 0) { float a = wave(g.x, 0.00042, px), b = wave(g.y, 0.00042, px); slope += vec2(a, b) * 0.16; c *= 1.0 + 0.05 * a * b; } else if (weave == 1 || weave == 5) { float s = weave == 5 ? 0.0032 : 0.0011, a = wave(g.x, s, px), b = wave(g.y + 0.25 * s * a, s * 0.75, px); slope += vec2(a * 0.35, b * 0.22); c *= 1.0 + 0.06 * a; }
  else if (weave == 2) { float a = vnoise(f * 520.0), b = vnoise(f * 260.0 + 7.0), k = 1.0 - smoothstep(0.0012, 0.004, px); slope += (vec2(a, vnoise(f * 520.0 + 31.0)) - 0.5) * 1.1 * k; c *= 0.86 + 0.28 * mix(0.5, a * 0.6 + b * 0.4, k); rough = 1.0; } else if (weave == 3) { float a = wave(f.x, 0.0075, px), b = wave(f.y, 0.0075, px); slope += vec2(a, b) * 0.5; c *= 1.0 - 0.08 * a * b; } else if (weave == 4 || weave == 7) { float a = wave(f.x * 0.6 + f.y * 0.8, weave == 7 ? 0.0008 : 0.0011, px); slope += vec2(0.6, 0.8) * a * 0.22; c *= 1.0 + 0.10 * a; }
  N = perturb(N, fromCam(), f, normalize(vec3(-slope, 1.0)));
  // What comes through from the other side: the sun, the sky. Counted as light of the cloth's own
  float thin = what == 12 ? 0.45 : pow(K.z, layers) * F.y, ao = F.x > 0.5 && (gl_FrontFacing == (vHand > 0.0)) == (F.x > 1.5) ? 0.55 : 1.0, lit = 0.0; vec3 L = uLightDir; float back = dot(-N, L); if (thin > 0.004) { if (back > 0.0 && L.y > -0.01) lit += dot(uSunCol, vec3(0.2126, 0.7152, 0.0722)) * sunShadow(vWorld + L * F.z, L, L, ign(gl_FragCoord.xy, uFrameNo)) * back / PI * (1.0 + 0.8 * pow(sat(dot(V, L)), 6.0)); lit += dot(skyIrr(-N), vec3(0.2126, 0.7152, 0.0722)); }
  writeG(c, N, rough, 0.0, 0.0, lit * thin / max(uGain, 1e-3), ao);
}`;

// The net of corners of one piece. m: how many parts one cell is divided into (less than 1: so many cells become one); laps(q): metres of net q's hem laid over the rope
export function surface(cut, first, m, laps) {
  const strip = laps ? (m > 1 ? 12 : m === 1 ? 3 : 0) : 0, N = cut.nets.map((g, q) => { const U = Math.max(1, Math.round((g.nu - 1) * m)), V = Math.max(1, Math.round((g.nv - 1) * m)), lap = strip && laps(q) || 0; return { g, U, V, lap, n: lap ? strip : 0 }; }), corners = N.reduce((a, { U, V, n }) => a + (U + 1) * (V + 1 + n), 0), cells = N.reduce((a, { U, V, n }) => a + U * (V + n), 0);
  const at = new Float32Array(corners * 3), flat = new Float32Array(corners * 2), edge = new Float32Array(corners * 4), index = new (corners > 65535 ? Uint32Array : Uint16Array)(cells * 6); let o = 0, w = 0;
  N.forEach(({ g, U, V, lap, n }, q) => {
    const W = U + 1, H = V + 1, si = (g.nu - 1) / U, sj = (g.nv - 1) / V, X = new Float64Array(W * H), Y = new Float64Array(W * H), E = [0, 1, 2, 3].map(() => new Float64Array(W * H)), D = (a, b) => Math.hypot(X[a] - X[b], Y[a] - Y[b]); for (let j = 0, k = 0; j < H; j++) for (let i = 0; i < W; i++, k++) { const p = g.p(i * si, j * sj); X[k] = p[0]; Y[k] = p[1]; }
    for (let j = 0; j < H; j++) { const k = j * W; for (let i = 1; i < W; i++) E[0][k + i] = E[0][k + i - 1] + D(k + i, k + i - 1); for (let i = U - 1; i >= 0; i--) E[1][k + i] = E[1][k + i + 1] + D(k + i, k + i + 1); } for (let i = 0; i < W; i++) { for (let j = 1; j < H; j++) E[2][j * W + i] = E[2][(j - 1) * W + i] + D(j * W + i, (j - 1) * W + i); for (let j = V - 1; j >= 0; j--) E[3][j * W + i] = E[3][(j + 1) * W + i] + D(j * W + i, (j + 1) * W + i); }
    const o0 = o, put = (i, j, x, y, a, b, c, d) => { at[o * 3] = i; at[o * 3 + 1] = j; at[o * 3 + 2] = first + q; flat[o * 2] = x; flat[o * 2 + 1] = y; edge[o * 4] = a; edge[o * 4 + 1] = b; edge[o * 4 + 2] = c; edge[o * 4 + 3] = d; o++; };
    for (let r = 0; r < n; r++) { const up = lap * (1 - r / n); for (let i = 0; i < W; i++) put(i * si, -up, X[i], Y[i] - up, E[0][i], E[1][i], lap - up, 1); } for (let j = 0, k = 0; j < H; j++) for (let i = 0; i < W; i++, k++) put(i * si, j * sj, X[k], Y[k], E[0][k], E[1][k], E[2][k] + lap, E[3][k]);
    for (let j = 0; j < V + n; j++) for (let i = 0; i < U; i++) { const a = o0 + j * W + i, b = a + W; index[w++] = a; index[w++] = b; index[w++] = a + 1; index[w++] = a + 1; index[w++] = b; index[w++] = b + 1; }
  });
  const G = new THREE.InstancedBufferGeometry(); G.setAttribute('aAt', new THREE.BufferAttribute(at, 3)); G.setAttribute('position', G.attributes.aAt); G.setAttribute('aFlat', new THREE.BufferAttribute(flat, 2)); G.setAttribute('aEdge', new THREE.BufferAttribute(edge, 4)); G.setIndex(new THREE.BufferAttribute(index, 1)); return G;
}
export const clothMaterial = (engine, u) => gMaterial({ name: 'washing', side: THREE.DoubleSide, vert: VERT, frag: FRAG, uniforms: { ...engine.nearby, ...engine.ambient, uSunCol: engine.skyU.uSunCol, ...u } });
