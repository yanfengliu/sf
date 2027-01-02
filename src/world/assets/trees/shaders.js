// Shaders for trees. Nothing but data textures feeds the leaf shader: gl_VertexID picks the shoot, the card on it and the corner.
import { BARK, BARKS } from './bark.js';
import { BOX, LOFT } from './grow.js';
import { DRAW_ID } from '../../../engine/batch.js';
import { ANGLES, GAPS, NEAR, RISE, SOFT, STEP } from './clear.js';
import { ROWS } from './table.js';
import { LEE, LONG, ODD, TOP } from './unlike.js';

export const VIEWS = 6, TILE = 96; // impostor: VIEWS x VIEWS directions over the upper hemisphere, TILE pixels each

// Plane number i of a tree that is kept clear of something, clear.js: x, z of its direction, distance from the trunk, height up to which it holds (0: there is none).
const KNIFE = /* glsl */`
vec4 knife(uvec2 c, int i) { uint b = i == 0 ? c.x : i == 1 ? c.x >> 21 | c.y << 11 : c.y >> 10; float a = float(b & 127u) * ${(2 * Math.PI / ANGLES).toFixed(9)}, h = float(b >> 14 & 127u); return vec4(cos(a), sin(a), ${NEAR.toFixed(3)} + ${STEP.toFixed(3)} * float(b >> 7 & 127u), h > 126.5 ? 1e6 : h * ${RISE.toFixed(3)}); }
`;
// How a tree is found in the table: photographed (CAPTURE), or out of the list of a Group (engine/batch.js). Single leaves next to the lens have a list of their own (near.glsl.js).
const LISTED = /* glsl */`#ifdef CAPTURE
in vec4 aI0, aI1, aI2; const float lopped = 0.0, bent = 0.0; const uvec2 cutB = uvec2(0u); void treeIn() {}
#else
${DRAW_ID} ${ROWS} vec4 aI0, aI1, aI2; float lopped = 0.0, bent = 0.0; uvec2 cutB; // lopped: height up to which a street tree has been pruned
void treeIn() { uint e = listed(); rows(int(e & 0xFFFFFu)); aI0 = placed(); aI1 = vec4(float(drawn() >> 20), stretch(), fadeOf(e)); aI2 = vec4(shade(), chance(), 0.0); lopped = cleared(); bent = swept(); cutB = rowB.zw; }
#endif
`;
export const common = tree => /* glsl */`
precision highp usampler2D; uniform sampler2D tModel; uniform float uPix; uniform vec4 uLod;
// One tree: x, y, z, yaw | model row, width scale, height scale, dissolve | hue, value, seed, -
${tree}${KNIFE}
bool pruned() { return (cutB.x | cutB.y) != 0u; }
// Moves p, a spot beside the foot of a tree with a crown of radius R, and gives the share of leaves that stay there.
float squeezed(inout vec3 p, float R) { float keep = 1.0; for (int i = 0; i < 3; i++) { vec4 K = knife(cutB, i); if (K.w == 0.0 || K.z >= R) continue; float u = dot(p.xz, K.xy) - K.z * K.z / R, k = 1.0 - smoothstep(0.0, ${SOFT.toFixed(2)}, p.y - K.w); if (u <= 0.0 || k <= 0.0) continue; float f = 1.0 / (1.0 + u * R * R / (K.z * (R * R - K.z * K.z))); p.xz += K.xy * (u * (f - 1.0) * k); keep *= 1.0 + (f * f - 1.0) * k; } return keep; }
bool beyond(vec3 p) { for (int i = 0; i < 3; i++) { vec4 K = knife(cutB, i); if (K.w > 0.0 && p.y < K.w + ${(SOFT / 2).toFixed(2)} && dot(p.xz, K.xy) > K.z) return true; } return false; }
// A way that a film has had cut through the crowns for its camera (TreeLib.gap): up to GAPS places with the radius kept free round them, in metres of the city. p goes if the bough that carries it comes nearer than that (more: how far what hangs at p reaches): drawn straight from the trunk,
// or out from the trunk and then up, as strong limbs grow. So nothing is left hanging in the air beyond the way; the edge runs in and out as if it had grown, but never inwards.
uniform vec4 uGap[${GAPS}]; uniform int uGaps;
bool crosses(vec3 a, vec3 p, float free) {
  vec3 u = p - a; float uu = max(dot(u, u), 1e-4);
  for (int i = 0; i < max(uGaps - 1, 1); i++) {
    vec4 q = uGap[i]; vec3 v = uGap[min(i + 1, uGaps - 1)].xyz - q.xyz, w = a - q.xyz; float vv = max(dot(v, v), 1e-4), uv = dot(u, v), wu = dot(w, u), wv = dot(w, v), s = sat((uv * wv - vv * wu) / max(uu * vv - uv * uv, 1e-4)), t = (uv * s + wv) / vv;
    if (t < 0.0) { t = 0.0; s = sat(-wu / uu); } else if (t > 1.0) { t = 1.0; s = sat((uv - wu) / uu); }
    if (distance(a + u * s, q.xyz + v * t) < q.w + free) return true;
  }
  return false;
}
bool gapped(vec3 p, float more) {
#ifndef CAPTURE
  if (uGaps > 0) {
    float out_ = length(p.xz - aI0.xz), free = more + 0.3 + 0.3 * sin(dot(p, vec3(1.7, 0.6, 1.1)) + 1.4 * sin(dot(p, vec3(-0.9, 1.9, 0.7)))); vec3 foot = vec3(aI0.x, max(aI0.y + 1.0, p.y - 0.8 * out_), aI0.z);
    return crosses(mix(foot, p, 0.3), p, free) || crosses(vec3(p.x, foot.y, p.z), p, free);
  }
#endif
  return false;
}
vec4 M(int k) { return texelFetch(tModel, ivec2(k, int(aI1.x + 0.5)), 0); }
#ifdef CAPTURE
uniform vec4 uCapH; uniform float uCapN; out vec3 vTile; flat out mat3 vTF; flat out float vTD;
vec3 viewDir(int i) { vec2 e = vec2(i % ${VIEWS}, i / ${VIEWS}) / ${(VIEWS - 1).toFixed(1)} * 2.0 - 1.0; vec3 n = vec3(e.x + e.y, 0.0, e.x - e.y) * 0.5; n.y = 1.0 - abs(n.x) - abs(n.z); return normalize(n); }
void place(vec3 w) { int i = gl_InstanceID; vec3 D = viewDir(i), X = normalize(cross(vec3(0, 1, 0), D)), Y = cross(D, X); vec3 p = w - vec3(0.0, uCapH.x, 0.0); float hh = uCapH.z * length(D.xz) + uCapH.y * abs(D.y); vec2 q = vec2(dot(p, X) / uCapH.y, dot(p, Y) / hh); float z = dot(p, D) / uCapH.w; vTile = vec3(q, z); vTF = mat3(X, Y, D); vTD = 1.0 / uCapH.w; vec2 t = (vec2(i % ${VIEWS}, i / ${VIEWS}) + q * 0.5 + 0.5) / ${VIEWS.toFixed(1)}; gl_Position = vec4(t * 2.0 - 1.0, (projectionMatrix * vec4(0.0, 0.0, z, 1.0)).z, 1.0); }
#endif
vec3 toEye(vec3 p) {
#if defined(CAPTURE)
  return viewDir(gl_InstanceID);
#elif defined(SHADOW)
  return toLight(p);
#else
  return normalize(uCam - p);
#endif
}
// Wind. Trunks lean with the slow gusts that cross the town, limbs swing by weight, all of one limb together. Nothing here depends on the position of a single vertex, so leaves never stretch.
float gust(vec2 p, float t) { vec2 q = p * 0.021 - uWind.xy * t * 0.16; return 0.35 + 0.9 * vnoise(q) + 0.35 * vnoise(q * 2.7 + 9.1); }
vec3 limbSway(float weight, float phase, float h, float g, float t) {
  float a = aI2.z * 6.2831853, ph = phase * 6.2831853 + a; vec3 dir = vec3(uWind.x, 0.0, uWind.y), side = vec3(-uWind.y, 0.0, uWind.x); float mid = sin(t * 1.35 + ph) * 0.6 + sin(t * 2.17 + ph * 1.7) * 0.4, m2 = sin(t * 1.71 + ph * 2.3 + 1.0);
  float lean = 0.0010 * h * h / (1.0 + 0.09 * h); vec3 o = dir * g * lean * (0.8 + 0.4 * sin(t * 0.8 + a)) + side * g * lean * 0.3 * sin(t * 0.63 + a * 1.3); return o + (dir * (0.4 + 0.6 * mid) + side * 0.5 * m2 + vec3(0.0, 0.35 * mid, 0.0)) * weight * g * 0.045; }
// A twig swings with all its leaves about the place where it grows, about once a second: downwind and back, up and down, a little sideways. y: the way it points; the turn comes back as an axis times an angle.
vec3 twigSwing(vec3 y, float own, float g, float t) {
  float a = own * 6.2831853, f = 5.2 + 3.4 * fract(own * 7.9); vec3 dir = vec3(uWind.x, 0.0, uWind.y), side = vec3(-uWind.y, 0.0, uWind.x);
  return cross(y, dir * (0.5 + 0.55 * sin(t * f + a) + 0.45 * sin(t * f * 0.53 + a * 2.3)) + side * 0.35 * sin(t * f * 0.71 + a * 3.1) + vec3(0.0, 0.5 * sin(t * f * 0.87 + a * 1.7), 0.0)) * 0.045 * g; }
// A leaf nods about its stalk and rolls about its midrib, two to four times a second (a spray of them slower: k), in bursts that come and go, each in its own time.
vec2 tremble(float own, float k, float t) {
  float a = own * 6.2831853, f = (13.0 + 11.0 * fract(own * 5.31)) * k, b = 0.55 + 0.45 * sin(t * 1.1 + a * 5.0) * sin(t * 0.73 + a * 3.0);
  return vec2(sin(t * f + a) * 0.65 + sin(t * f * 0.37 + a * 2.0) * 0.5, sin(t * f * 0.81 + a * 1.7)) * b; }
vec3 yawed(vec3 p, vec2 cs) { return vec3(p.x * cs.x + p.z * cs.y, p.y, -p.x * cs.y + p.z * cs.x); }
${ODD}`;

const COMMON_V = common(LISTED);

// One shoot, number s of the table: where it grows (sp, sc: as grown, off: beside the foot of the tree, root: in the city), its size ss and turn sq, the twig that ties it to its branch (tie, lr), and whether a cut has taken it.
export const SHOOT = /* glsl */`uvec4 a = texelFetch(tShoot, ivec2((s & 511) * 2, s >> 9), 0), b = texelFetch(tShoot, ivec2((s & 511) * 2 + 1, s >> 9), 0);
  vec3 sp = vec3(unpackUnorm2x16(a.x), unpackUnorm2x16(a.y).x) * ${BOX.toFixed(1)} - vec3(${(BOX / 2).toFixed(1)}, 1.0, ${(BOX / 2).toFixed(1)}); float ss = unpackUnorm2x16(a.y).y * 8.0 * M0.z; vec4 sq = normalize(vec4(unpackSnorm2x16(a.z), unpackSnorm2x16(a.w)));
  vec3 link = vec3(unpackSnorm2x16(b.x), unpackSnorm2x16(b.y).x) * 4.0; float lr = unpackUnorm2x16(b.y).y * 0.08; vec4 d = vec4(b.z & 255u, b.z >> 8 & 255u, b.z >> 16 & 255u, b.z >> 24) / 255.0; int var = int(b.w >> 16 & 255u); float rnd = float(b.w >> 24) / 255.0;
  vec2 cs = vec2(cos(aI0.w), sin(aI0.w)); vec3 sc = vec3(aI1.y, aI1.z, aI1.y); float ls = sqrt(0.5 * (aI1.y + aI1.z)); ss *= ls; link += sp;
#ifndef CAPTURE
  float odd_ = fract(M0.y); bool lost = odd_ > 0.0 && bare(sp, M5.w, odd_, aI2.z); if (odd_ > 0.0) { vec2 l_ = bent > 0.0 ? lee(bent, aI2.z, cs) : vec2(0.0); float up_ = sc.y / sc.x; sp = blown(odd(sp, M5.w, odd_, aI2.z), M5.w, l_, up_); link = blown(odd(link, M5.w, odd_, aI2.z), M5.w, l_, up_); } // no two trees of a kind are alike
#else
  bool lost = false;
#endif
  vec3 off = yawed(sp * sc, cs), tie = yawed(link * sc, cs); float h = max(0.0, sp.y * sc.y), keep = 1.0; /* M5.w: radius of the free crown; palms: 0 a head of leaves, below 0 the length of a frond */
  if (pruned()) { if (M5.w > 0.0) { keep = squeezed(off, M5.w * sc.x); squeezed(tie, M5.w * sc.x); lost = lost || fract(float(s) * 0.618034 + aI2.z) > keep; } else if (M5.w < 0.0) { vec3 tip = off + yawed(qr(sq, vec3(0.0, -M5.w * ss, 0.0)), cs); lost = lost || beyond(vec3(tip.x, off.y, tip.z)); } }
  vec3 root = aI0.xyz + off, way = yawed(qr(sq, vec3(0.0, 1.0, 0.0)), cs), hold = tie - off; lost = lost || gapped(root, min(ss, 1.2) * 0.8 + 0.3 * rnd * rnd); // way: where the shoot points, hold: where its twig sits on the branch
`, QR = /* glsl */`vec3 qr(vec4 q, vec3 v) { return v + 2.0 * cross(q.xyz, cross(q.xyz, v) + q.w * v); }
`;
export const LEAF_V = COMMON_V + /* glsl */`
uniform usampler2D tShoot; uniform sampler2D tCard; uniform vec3 uLightDir; uniform vec2 uNear;
flat out vec4 vP; out vec4 vU; flat out vec4 vH; flat out vec4 vG; out vec3 vT; flat out float vFade; flat out vec4 vO;
#ifdef FAR
flat out vec4 vL; // levels.js: colour, and the power on what gets past
#endif
// vG: twig colour, or how deep a photograph is and its translucency
vec4 card(int i, int k) { int x = i * 4 + k; return texelFetch(tCard, ivec2(x & 255, x >> 8), 0); }
${QR}void main() {
  treeIn(); vec4 M0 = M(0), M5 = M(5), M6 = M(6), R = M(1); int kind = int(M0.x + 0.5), nv = kind == 0 ? 5 : 4, q = gl_VertexID / nv, c = gl_VertexID - q * nv, s = q, j = 0; vFade = aI1.w;
  if (kind < 2) { int V = int(M0.y); for (int i = 1; i < V; i++) { vec4 Q = M(1 + i); if (float(q) >= Q.x) R = Q; } int k = q - int(R.x), n = int(R.z); s = k / n; j = k - s * n; }
  s += int(R.y); ${SHOOT}  vec4 M8 = M(8); float hue = d.w * 2.0 - 1.0 + aI2.x, ao = pow(d.x, M8.x * M(9).w); vec2 u = vec2(float(c == 1 || c == 2), float(c == 2 || c == 3)); if (c == 4) u = vec2(0.5);
  vec3 p = vec3(0.0), N, T, O = vec3(0.0); float layer = 0.0, side = 1.0, cov = 1.0, strip = 0.0, across = 0.0, wave = gust(root.xz, uTime); vec4 tw = M(7);
#ifndef FAR
  {
    int ci = int(R.w) + j - 1; vec4 A, B, C, D; bool st = j == 0; if (!st) { A = card(ci, 0); B = card(ci, 1); C = card(ci, 2); D = card(ci, 3); st = D.z > 0.5 && D.z < 1.5; }
    if (st) { // a length of twig: a ribbon that turns its width to the eye
      vec3 e0, e1; float r, big = max(ss - 1.0, 0.0); if (j == 0) { e0 = hold; e1 = vec3(0.0); r = lr; tw.rgb *= 0.58; /* older wood, darker than the shoot */ } else { e0 = yawed(qr(sq, A.xyz), cs) * ss; e1 = yawed(qr(sq, B.xyz), cs) * ss; r = D.w * min(ss, 1.0 + 0.3 * big); tw.rgb *= 1.0 - 0.4 * min(big, 1.0); /* a shoot three times as long is not three times as thick, and most of it is wood */ }
      vec3 ax = e1 - e0, mid = root + 0.5 * (e0 + e1), V = toEye(mid), S = cross(ax, V); float l = length(S); S = l > 1e-6 ? S / l : vec3(1, 0, 0); float pw = 0.0;
#if !defined(SHADOW) && !defined(CAPTURE)
      pw = uPix * length(uCam - mid) * 0.55;
#endif
      float w = max(r, pw); cov = r / w; across = u.x * 2.0 - 1.0; p = mix(e0, e1, u.y) + S * across * w * (j == 0 ? 1.25 - 0.5 * u.y : 1.0); N = V; T = S; strip = 1.0;
      if (j == 0 && ss < 1.6) { across = c == 0 ? 1.0 : c == 2 ? -1.0 : 0.0; p = c == 1 ? e0 : c == 3 ? e1 : 0.4225 * e0 - 0.2275 * length(e0) * way + S * across * w * 1.2; } // no twig is straight: this one leaves its branch aslant and turns into the way of the shoot. Two pieces, pointed at the ends, that meet in the middle: a flat card is cut from corner 0 to corner 2, so those two are the middle; near.glsl.js draws it properly
#if !defined(SHADOW) && !defined(CAPTURE)
      if (j == 0) cov *= smoothstep(0.30, 0.95, length(uCam - root - way * 0.3 * ss)); // where the leaves of a shoot dissolve before the lens (lens() below), its twig goes with them
#endif
      hue = j == 0 ? 0.0 : D.x; ao *= 0.85; if (l < 1e-6) p = e0; if (M5.w == 0.0 && pruned()) lost = beyond(off + e0) || beyond(off + e1);
    } else {
      float w = A.w, asp = C.y, y = (u.y - C.w) * w, x = (u.x - 0.5) * asp * w, mir = D.z > 1.5 ? -1.0 : 1.0; vec4 cq = B; float fo = floor(D.w) / 64.0, dr = fract(D.w); float fl = M6.w * uWind.z * (0.5 + 0.7 * wave) * 0.16, w1 = fract(rnd + float(j) * 0.618034); vec2 now = tremble(w1, 0.6, uTime) * fl;
      float z = -dr * w * u.y * u.y - fo * abs(x), zy = now.x - 2.0 * dr * u.y, zx = c == 4 ? 0.0 : -fo * sign(x); vec3 X = qr(cq, vec3(mir, 0, 0)), Y = qr(cq, vec3(0, 1, 0)), Z = qr(cq, vec3(0, 0, 1));
#if !defined(SHADOW) && !defined(CAPTURE)
      cov = smoothstep(0.04, 0.16, abs(dot(yawed(qr(sq, Z), cs), toEye(root + yawed(qr(sq, A.xyz + Y * (0.5 - C.w) * w), cs) * ss)))); // from its edge a flat card is a comb of leaves in one line, which no spray looks like: there it thins out
#endif
      vec3 lp = A.xyz + X * x + Y * y + Z * z; p = yawed(qr(sq, lp + (Z * now.x + X * now.y * 0.35) * u.y * w), cs) * ss; N = yawed(qr(sq, normalize(Z - X * zx - Y * zy)), cs); T = yawed(qr(sq, X), cs); layer = C.x; side = mir; hue += D.x * 0.45; ao *= D.y; if (M5.w == 0.0 && pruned()) lost = beyond(off + yawed(qr(sq, A.xyz + Y * (1.0 - C.w) * w), cs) * ss);
#ifndef SHADOW
      { vec2 was = tremble(w1, 0.6, uPrevTime) * fl - now; O = yawed(qr(sq, (Z * was.x + X * was.y * 0.35) * u.y * w), cs) * ss; }
#endif
    }
  }
#else
  {
    vec3 X = yawed(qr(sq, vec3(1, 0, 0)), cs), Y = yawed(qr(sq, vec3(0, 1, 0)), cs), Z = yawed(qr(sq, vec3(0, 0, 1)), cs); vec4 P = kind == 2 ? card(int(M5.y) + var, 0) : vec4(1.0, 1.0, 0.5, M5.z + float(var) * 3.0); float S = P.x * ss; vec3 V = toEye(root + (kind == 2 ? Y * S * 0.5 : vec3(0.0))); tw = vec4(S / 0.75 * (kind == 3 ? 0.30 : 1.0), M6.y * (0.75 - 0.5 * dot(V, uLightDir)) * M8.z, M(9).z, 0.0); vL = vec4(M8.w, M(9).xy, M8.y); M6.x = floor(M6.x) + mix(fract(M6.x), 0.92, kind == 3 ? 0.8 : 0.4); // many leaves throw no glint together // relief, light through leaves (more of it against the sun, see GLOW), spread of the normals within a pixel
    float vx = dot(V, X), vy = dot(V, Y), vz = dot(V, Z), mir = 1.0; vec3 Nz; if (abs(vz) + 0.12 * (rnd - 0.5) > abs(vx) * 0.95) { layer = P.w + (vz < 0.0 ? 2.0 : 0.0); T = vz < 0.0 ? -X : X; Nz = vz < 0.0 ? -Z : Z; } else { layer = P.w + 1.0; T = -Z; Nz = vx < 0.0 ? -X : X; mir = vx < 0.0 ? -1.0 : 1.0; }
    vec3 Yp = Y - V * vy; float l = length(Yp); Yp = l > 1e-3 ? Yp / l : X; vec3 Xb = cross(Yp, V); float y = u.y - P.z, x = u.x - 0.5; if (kind == 2) p = Yp * y * S * max(l, 0.58) + V * vy * y * S * 0.8 + Xb * x * S * P.y; else p = Yp * y * S + Xb * x * S;
    if (mir < 0.0) u.x = 1.0 - u.x; N = Nz; side = mir;
  }
#endif
#if !defined(FAR) && !defined(SHADOW) && !defined(CAPTURE)
  // Next to the lens single leaves stand where the cards show them (near.js): the cards fade out as those fade in.
  if (M0.w > 0.5 && (strip < 0.5 || j == 0)) { float near = sat((uNear.y - length(uCam - root)) / max(uNear.y - uNear.x, 1e-3)); if (near > 0.0) vFade = -near; if (near >= 1.0) lost = true; }
#endif
  vO = vec4(yawed(octDec(vec2(float(b.w & 255u), float(b.w >> 8 & 255u)) / 127.5 - 1.0), cs), M5.x);
  float g = gust(aI0.xz, uTime) * uWind.z * M6.z, own = fract(rnd * 7.3 + aI2.z), swing = wave * uWind.z * M6.w; vec3 om = twigSwing(way, own, swing, uTime), now = root + p + cross(om, p - hold) + limbSway(d.y, d.z, h, g, uTime); N += cross(om, N);
#ifdef CAPTURE
  place(root + p); vN = N; vWorld = root + p; vCur = vPrv = vec4(1.0);
#elif defined(SHADOW)
  emit(now, now, N);
#else
  float g0 = gust(aI0.xz, uPrevTime) * uWind.z * M6.z; vec3 p0 = p + O; emit(now, root + p0 + cross(twigSwing(way, own, swing, uPrevTime), p0 - hold) + limbSway(d.y, d.z, h, g0, uPrevTime), N);
#endif
  vT = T; vP = vec4(layer, h, side, strip); vU = vec4(u, across, cov); vH = vec4(hue, ao, M6.y, M6.x); vG = vec4(tw.rgb, aI2.y); if (lost || aI1.w == 0.0 || h < lopped + rnd * 0.3 - 0.1) gl_Position = vec4(2.0, 2.0, 2.0, 1.0);
}`;

// How the light of the sun, of a lamp and of the sky goes through leaves. The lighting pass (renderer.js, "trees") lets a share of a leaf's own colour through; a real leaf lets through what its kind does (LIGHT in foliage-specs.js), however dark its face is. So the share is told from the end:
// T, the part of green light that gets through, over what the pass will make of the leaf's green g.
export const GLOW = /* glsl */`
uniform vec3 uLightDir;
float through(float T, float g) { return T / (0.937 * max(0.97 * g - 0.028, 0.29 * g)); }
// The further in, the less of the sun's warm light is left, and what there is has come from the sky.
vec3 inner(vec3 c, float ao) { return c * mix(vec3(0.72, 0.93, 1.25), vec3(1.0), smoothstep(0.12, 0.62, ao)); }
// Leaves seen against the sun show what comes through them, with the sun behind us what they throw back. One leaf knows by its angle; where many share a pixel it follows from mu, the cosine between the way to the eye and the way to the light.
float against(float mu) { return 0.75 - 0.5 * mu; }
`;
export const DITHER = /* glsl */`
flat in float vFade; float dn(float f) { return fract(52.9829189 * fract(dot(gl_FragCoord.xy + 5.588238 * f, vec2(0.06711056, 0.00583715)))); }
// The edges of leaves have dots of their own. They take the same even steps from picture to picture, only in another order, so that the two know nothing of each other: 151.23784 is seven times TURN in shutter.js, where beat() sees to it that the moments of a film picture come out even. own: a number of the leaf.
float de(float f, float own) { return fract(52.9829189 * fract(dot(gl_FragCoord.yx, vec2(0.06711056, 0.00583715))) + own + f * 151.23784); }
bool faded(float n) { return vFade < 0.9999 && (vFade > 0.0 ? n > vFade : n < -vFade); }
float lens(float d) { return smoothstep(0.30, 0.95, d); } // leaves right in front of the lens dissolve instead of flashing past
#ifdef CAPTURE
in vec3 vTile; flat in mat3 vTF; flat in float vTD; void clipTile() { if (abs(vTile.x) > 0.96 || abs(vTile.y) > 0.96) discard; }
void capture(vec3 alb, vec3 n, float dz, float ao) { vec3 t = n * vTF; oA = vec4(sqrt(sat(alb)), 1.0); oB = vec4(t.xy * 0.5 + 0.5, sat((vTile.z + dz * vTD) * 0.5 + 0.5), ao); oC = vec4(0.0); }
#endif
`;
const SAMPLE = /* glsl */`
flat in vec4 vP; in vec4 vU; flat in vec4 vH; flat in vec4 vG;
#ifdef FAR
flat in vec4 vL;
uniform sampler2DArray tFarA, tFarB; uniform mat4 projectionMatrix;
#if defined(CONS) && !defined(CAPTURE) && !defined(SHADOW)
layout(depth_any) out highp float gl_FragDepth;
#endif
#else
uniform sampler2DArray tNearA, tNearB;
#endif
float gLod, gUnder = 0.0; // gUnder: 1 where the lower side of a leaf is seen
// Coverage decides whether this pixel shows the leaf. Magnified edges are crisp; once leaves are smaller than a pixel the test becomes a coin toss with the right odds, which the temporal filter averages.
vec4 leafTex(out vec4 m, float n, float bias) { vec2 gx = dFdx(vU.xy) * bias, gy = dFdy(vU.xy) * bias; vec4 a;
#ifdef FAR
  const float sz = 128.0; vec3 q = vec3(vU.xy, vP.x); a = textureGrad(tFarA, q, gx, gy); m = textureGrad(tFarB, q, gx, gy);
#else
  const float sz = 256.0; float front = gl_FrontFacing ? 0.0 : 1.0; if (vP.z < 0.0) front = 1.0 - front; gUnder = front; vec3 q = vec3(vU.xy, vP.x + front); a = textureGrad(tNearA, q, gx, gy); m = textureGrad(tNearB, q, gx, gy);
#endif
  gLod = log2(max(max(length(gx), length(gy)) * sz, 1e-4)); float k = sat(gLod * 0.7), sharp = sat((a.a - 0.5) / max(fwidth(a.a), 1e-3) + 0.5), cov = mix(sharp, a.a, k);
#ifdef FAR
  cov = 1.0 - pow(1.0 - min(cov, 1.0), vL.w);
#endif
  if (cov <= mix(0.5, n, k)) discard; return a; }
`;
export const COVER = /* glsl */`
uniform highp sampler2D tSolid; out float z;
void main() {
  ivec2 p = ivec2(gl_FragCoord.xy) * 4, end = textureSize(tSolid, 0) - 1;
  z = 1.0;
  for (int y = 0; y < 4; y++) for (int x = 0; x < 4; x++) z = min(z, texelFetch(tSolid, min(p + ivec2(x, y), end), 0).r);
}`;
export const LEAF_F = SAMPLE + DITHER + GLOW + /* glsl */`in vec3 vT; flat in vec4 vO;
#if defined(FAR) && !defined(CAPTURE)
uniform highp sampler2D tBlock; uniform bool uBlock;
#endif
void main() {
#if defined(FAR) && !defined(CAPTURE)
  if (uBlock) {
    // The relief in tFarB is premultiplied by coverage, so it can move
    // a point at most half a card forward. Leave an extra card of margin.
    float closest = projectionMatrix[3].z / max(1.0 / gl_FragCoord.w - 1.5 * vG.x, 0.05) - projectionMatrix[2].z;
    if (texelFetch(tBlock, ivec2(gl_FragCoord.xy) / 4, 0).r > closest * 1.0001 + 1e-7) discard;
  }
#endif
#ifdef CAPTURE
  clipTile(); float n = de(0.0, vP.x * 0.618 + vH.x * 5.3); // dots here too: with a fixed limit a shoot that covers more than half of what lies behind it turned solid and one that covers less was gone, and far off cypresses were black lumps and blue gums bare
#else
  float n = dn(uFrameNo); if (faded(n) || n > lens(distance(vWorld, uCam))) discard; n = de(uFrameNo, vP.x * 0.618);
#endif
#ifndef FAR
  if (vU.w < 0.98) { if (n > vU.w) discard; n /= max(vU.w, 1e-3); } // a twig thinner than a pixel, a card seen from its edge
  if (vP.w > 0.5) { vec3 S = normalize(vT), V = normalize(vN); float x = clamp(vU.z, -1.0, 1.0); vec3 N = normalize(S * x + V * sqrt(1.0 - x * x)); vec3 c = vH.x < -0.5 ? vG.rgb * vec3(2.3, 0.85, 0.32) : mix(vG.rgb, vG.rgb * vec3(0.95, 1.25, 0.6), 0.25); /* a stalk of ripe dates is orange */
#ifdef CAPTURE
    capture(c, N, 0.0, vH.y);
#else
    writeG(c, N, 0.8, 0.0, 0.0, 0.0, vH.y);
#endif
    return; }
#endif
  vec4 m, a = leafTex(m, n, 0.7071); m /= max(a.a, 1e-3); vec3 c = a.rgb / max(a.a, 1e-3); c *= c; vec3 N = normalize(vN), T = normalize(vT - N * dot(N, vT)), B = cross(N, T) * vP.z;
#ifndef FAR
  if (gl_FrontFacing != (vP.z > 0.0)) N = -N; float shade = 0.48 + 0.74 * m.w * m.w, tr = vH.z * m.z * 1.18 * shade, ao = mix(1.0, m.w, 0.85), many = 0.02; c *= shade; // leaves shade each other within a hand's breadth, finer than any shadow map: measured against photographs, crowns were too even without it
  float rough = max(fract(vH.w), gUnder * 0.66); rough = mix(rough, max(rough, 0.6), smoothstep(2.0, 5.0, gLod)); // only the upper side is varnished; where several leaves share a pixel their glints do too
#else
  float tr = vG.y * (0.35 + 0.65 * m.w), ao = m.w, dz = (m.z - 0.5) * vG.x, many = vG.z, rough = fract(vH.w); c *= vL.rgb;
#endif
  vec2 t = m.xy * 2.0 - 1.0; vec3 nn = normalize(normalize(T * t.x + B * t.y + N * sqrt(max(0.04, 1.0 - dot(t, t)))) + vO.xyz * vO.w); float hue = vH.x; c *= vec3(1.0 + 0.26 * hue, 1.0 + 0.13 * hue, 1.0 - 0.12 * hue) * vG.w;
#ifdef CAPTURE
#ifdef FAR
  gl_FragDepth = gl_FragCoord.z + dz * vTD * projectionMatrix[2].z; capture(c, nn, dz, vH.y * ao);
#else
  capture(c, nn, 0.0, vH.y * ao);
#endif
#else
#ifdef FAR
  gl_FragDepth = projectionMatrix[3].z / max(1.0 / gl_FragCoord.w - dz, 0.05) - projectionMatrix[2].z;
#endif
  ao *= vH.y; writeG(inner(c, ao), nn, rough, floor(vH.w) + many, 1.0, through(tr, c.g), ao);
#endif
}`;
export const LEAF_S = SAMPLE + DITHER + /* glsl */`void main() { vec4 m;
#ifdef FAR
  leafTex(m, dn(0.0), 1.0); vec4 a = textureGrad(tFarA, vec3(vU.xy, vP.x), dFdx(vU.xy), dFdy(vU.xy)); gl_FragDepth = gl_FragCoord.z + ((m.z / max(a.a, 1e-3) - 0.5) * vG.x - 0.01) * projectionMatrix[2].z;
#else
  if (vP.w < 0.5) leafTex(m, dn(0.0), 1.0);
#endif
  if (faded(dn(5.0))) discard; }`;

export const BARK_V = COMMON_V + /* glsl */`
in vec3 position; in vec4 normal; in vec2 aUv; in vec4 aData; out vec4 vD; out vec2 vB; flat out float vLayer; flat out float vFade; out vec3 vAt; flat out float vSeed; out float vCov; // vAt: the place beside the foot of the tree, in the tree's own frame and before the wind
void main() { treeIn(); vec2 cs = vec2(cos(aI0.w), sin(aI0.w)); vec3 sc = vec3(aI1.y, aI1.z, aI1.y), at = position;
#ifndef CAPTURE
  { float A = fract(M(0).y); if (A > 0.0) { at = odd(at, M(5).w, A, aI2.z); if (bent > 0.0) at = blown(at, M(5).w, lee(bent, aI2.z, cs), sc.y / sc.x); } }
#endif
  vec3 w = yawed(at * sc, cs), n = normalize(yawed(normal.xyz / sc, cs)); float thin = 1.0; bool off = lopped > 0.0 && normal.w < 0.999 && normal.w * ${LOFT.toFixed(2)} * sc.y < lopped + 0.1; /* wood whose leaves all hang below the height a street tree is pruned to goes with them */
  if (off || pruned() || uGaps > 0) { vec3 in_ = n * (aData.w * 0.09 * sc.x); w -= in_; float R = M(5).w * sc.x; if (R > 0.0 && pruned()) thin = sqrt(squeezed(w, R)); if (off) { thin = 0.0; if (aData.w > 0.998) w.xz = vec2(0.0); } else if (gapped(aI0.xyz + w, mix(0.35, -0.3 - 0.7 * uGap[0].w, smoothstep(0.25, 0.7, aData.w)))) { off = true; thin = 0.0; } /* a strong limb may stay nearer to the way than leaves and twigs: cut in the middle it would hang in the air */ w += in_ * thin; } w += aI0.xyz; /* the middle of a branch moves, it stays round, and gets thinner where most of its leaves are gone */ vec4 M6 = M(6); float h = max(0.0, position.y * sc.y); vFade = aI1.w; vD = aData; vB = aUv; vLayer = M(7).w + (aUv.x < -0.5 ? 1.0 : 0.0); vAt = position * sc; vSeed = aI2.z; vCov = off ? 0.0 : 1.0;
#if !defined(SHADOW) && !defined(CAPTURE)
  { float r = aData.w * 0.09 * sc.x * thin, pw = uPix * length(uCam - w) * 0.55; if (r < pw && aData.w < 0.99 && !off) { w += n * (pw - r); vCov = r / pw; } }
#endif
#ifdef CAPTURE
  place(w); vN = n; vWorld = w; vCur = vPrv = vec4(1.0);
#elif defined(SHADOW)
  float g = gust(aI0.xz, uTime) * uWind.z * M6.z; w += limbSway(aData.y, aData.z, h, g, uTime); emit(w, w, n);
#else
  float g = gust(aI0.xz, uTime) * uWind.z * M6.z, g0 = gust(aI0.xz, uPrevTime) * uWind.z * M6.z; emit(w + limbSway(aData.y, aData.z, h, g, uTime), w + limbSway(aData.y, aData.z, h, g0, uPrevTime), n);
#endif
}`;
const list = (k, f) => `const float ${k}[${BARKS.length}] = float[${BARKS.length}](${BARKS.map(b => f(BARK[b]).toFixed(4)).join(', ')});`;
const SKIN = /* glsl */`
#define BARK_A(q) textureGrad(tBarkA, vec3(q, vLayer), gx, gy)
#define BARK_B(q) textureGrad(tBarkB, vec3(q, vLayer), gx, gy)
// The skin of a stem from arm's length to some metres. uv: tiles round the stem and along it, gx, gy: how far they go within a pixel, go, to: how far they go on the way of the eye, and towards the sun, through the whole depth of the bark, lit: the sun can reach it, near: how much of the relief can be seen,
// p: the place beside the foot of the tree, n: outwards, seed: of the tree, thick: 1 for a stem, 0 for a twig, grain: 1 for bark that tears along the stem, crust: 1 where lichen stays, 0 on bark that peels off with it. -> colour, normal in the frame of the skin, roughness, share of the sky, share of the sun. plain: the picture as it is, for thin wood and the stumps of fronds
void skin(vec2 uv, vec2 gx, vec2 gy, vec2 go, vec2 to, bool lit, float near, vec3 p, vec3 n, float seed, float thick, float grain, float crust, bool plain, out vec3 col, out vec3 nt, out float ro, out float cav, out float sun) {
  // No piece of bark comes twice: every hand's breadth to arm's length another part of the tile is laid on, and the change follows the furrows.
  float k = vnoise(vec2(dot(p.xz, mix(vec2(2.3, 1.7), vec2(6.7, 4.1), grain)) + seed * 71.0, p.y * mix(1.9, 0.55, grain) + seed * 29.0)) * mix(7.0, 5.0, grain) + seed * 13.0, i = floor(k), f = sat((k - i - 0.2) / 0.6), w = f; vec2 o1 = fract(vec2(i * 0.7549, i * 0.5698)), o2 = fract(vec2((i + 1.0) * 0.7549, (i + 1.0) * 0.5698)); bool two = !plain && f > 0.0 && f < 1.0; if (f >= 1.0) o1 = o2; if (plain) { o1 = vec2(0.0); near = 0.0; }
  vec2 q = uv; sun = 1.0; if (two) { float h1 = BARK_A(q + o1).a, h2 = BARK_A(q + o2).a, rag = vnoise(uv * vec2(15.0, 27.0)) + 0.5 * vnoise(uv * vec2(43.0, 71.0)) - 0.75; w = smoothstep(0.42, 0.58, f + 4.0 * f * (1.0 - f) * (0.40 * (h2 - h1) + 0.55 * rag)); } // the higher piece lies on top, and its border is torn
#define SKIN_H(q) (two ? mix(BARK_A((q) + o1).a, BARK_A((q) + o2).a, w) : BARK_A((q) + o1).a)
  if (near > 0.01) { // the eye looks into the furrows
    go *= near; to *= near; const int N = 9; float s = 1.0 / float(N), z = 0.0, h = SKIN_H(q), was = 1.0 - h; for (int j = 0; j < N; j++) { if (1.0 - h <= z) break; was = 1.0 - h - z; z += s; h = SKIN_H(uv + go * z); } float over = z - (1.0 - h); z = max(0.0, z - s * (z > 0.0 ? over / max(over + was, 1e-4) : 0.0)); q = uv + go * z;
    if (lit) { float top = 1.0 - z, sh = 0.0; for (int j = 1; j <= 4; j++) { float t = float(j) * 0.25 * z; sh = max(sh, (SKIN_H(q + to * t) - top - t) * (5.0 - float(j)) * 0.8); } sun = 1.0 - sat(sh) * near; } // and they lie in the shade of their edges
  }
  vec4 a = BARK_A(q + o1), b = BARK_B(q + o1); if (two) { a = mix(a, BARK_A(q + o2), w); b = mix(b, BARK_B(q + o2), w); } col = a.rgb * a.rgb; vec2 t = b.xy * 2.0 - 1.0; ro = b.z; cav = b.w;
  // Large stains, algae where the sun never comes and near the ground, crusts of lichen on every second tree. Thin wood has none of them.
  if (!plain) { float m1 = vnoise(vec2(dot(p.xz, vec2(3.1, 2.3)) + seed * 17.0, p.y * 1.3)), m2 = vnoise(vec2(dot(p.xz, vec2(9.0, -7.0)) + seed * 53.0, p.y * 7.0)); col *= 0.80 + 0.40 * m1;
    float shady = smoothstep(0.25, -0.8, n.z) * smoothstep(0.35, 0.75, 0.6 * m2 + 0.5 * m1) * smoothstep(4.5, 0.2, p.y); col = mix(col, vec3(0.085, 0.100, 0.052) * (0.7 + 0.8 * a.a), shady * 0.55);
    float much = crust * step(0.4, seed) * smoothstep(0.42, 0.80, m2 * 0.55 + m1 * 0.55); if (much > 0.0) { // round crusts as wide as a coin or a saucer, with a crinkled rim, paler there than in the middle
      float li = 0.10 * much, rim = 0.5; if (near > 0.0) { vec2 g = uv * 9.0, c0 = floor(g); float best = 0.0, wr = vnoise(uv * 90.0) * 0.10 + vnoise(uv * 37.0) * 0.14 - 0.12; for (int j = 0; j < 9; j++) { vec2 c = c0 + vec2(j % 3 - 1, j / 3 - 1); float h = hash12(mod(c, 512.0) + seed * 311.0); if (h > 0.45 * much) continue; vec2 o = c + 0.2 + 0.6 * vec2(hash12(mod(c, 512.0) + seed * 97.0 + 7.0), hash12(mod(c, 512.0) + seed * 57.0 + 3.0)); float r = 0.10 + 0.55 * pow(h / (0.45 * much + 1e-3), 1.6) * (0.3 + 0.7 * much), d = (length(g - o) + wr) / r; if (d < 1.0 && 1.0 - d * 0.5 > best) { best = 1.0 - d * 0.5; rim = smoothstep(0.55, 0.95, d); } } li = mix(li, smoothstep(0.50, 0.54, best) * (0.55 + 0.45 * a.a), near); }
      vec3 lc = seed > 0.85 ? vec3(0.44, 0.27, 0.05) : vec3(0.27, 0.30, 0.23); col = mix(col, lc * (0.75 + 0.45 * rim) * (0.75 + 0.5 * a.a), li * 0.62); } }
  nt = vec3(t * (0.35 + 0.65 * thick), 1.0); nt.z = sqrt(max(0.05, 1.0 - dot(nt.xy, nt.xy)));
#undef SKIN_H
}
`;
export const BARK_F = DITHER + /* glsl */`in vec4 vD; in vec2 vB; flat in float vLayer; in vec3 vAt; flat in float vSeed; in float vCov; uniform sampler2DArray tBarkA, tBarkB; uniform float uPix;
${list('DEEP', b => b.depth)} ${list('GRAIN', b => b.grain ?? 0)} ${list('CRUST', b => b.crust ?? 1)}
#ifndef CAPTURE
${SKIN}
#endif
void main() {
#ifdef CAPTURE
  clipTile();
#else
  float n = dn(uFrameNo); if (faded(n) || (vCov < 0.98 && de(uFrameNo, 0.0) > vCov) || n > max(lens(distance(vWorld, uCam)), smoothstep(0.25, 0.50, vD.w))) discard; // a twig right in front of the lens goes with its leaves, wood thicker than some four centimetres stays
#endif
  vec3 N = normalize(vN); if (!gl_FrontFacing) N = -N; vec3 c, t; float rough, cav;
#ifdef CAPTURE
  { vec4 a = texture(tBarkA, vec3(vB, vLayer), -0.5), b = texture(tBarkB, vec3(vB, vLayer), -0.5); c = a.rgb * a.rgb; vec2 q = (b.xy * 2.0 - 1.0) * (0.35 + 0.65 * vD.w); t = vec3(q, sqrt(max(0.05, 1.0 - dot(q, q)))); rough = b.z; cav = b.w; }
#else
  { vec2 d1 = dFdx(vB), d2 = dFdy(vB); vec3 p1 = dFdx(vWorld), p2 = dFdy(vWorld), q1 = cross(p2, N), q2 = cross(N, p1), T = q1 * d1.x + q2 * d2.x, B = q1 * d1.y + q2 * d2.y, V = normalize(uCam - vWorld); float det = dot(p1, q1), deep = DEEP[int(vLayer)], sun, far = length(uCam - vWorld); // T and B, divided by det: how u and v grow along the skin
    if (abs(det) < 1e-14) det = 1e30; float near = smoothstep(0.8, 2.6, deep / (far * uPix)) * smoothstep(0.3, 1.0, vD.w); vec2 go = -vec2(dot(V, T), dot(V, B)) / det * deep / max(dot(V, N), 0.22); float up = dot(uSunDir, N); vec2 to = vec2(dot(uSunDir, T), dot(uSunDir, B)) / det * deep / max(up, 0.25);
    skin(vB, d1 * 0.7071, d2 * 0.7071, go, to, up > 0.0, near, vAt, N, vSeed, vD.w, GRAIN[int(vLayer)], CRUST[int(vLayer)], vB.x < -0.5 || vD.w < 0.97, c, t, rough, cav, sun); c *= 0.42 + 0.58 * sun; }
#endif
  vec3 nn = perturb(N, vWorld, vB, t); float foot = smoothstep(0.30, 0.0, vAt.y); c = mix(c, vec3(0.055, 0.048, 0.038), foot * 0.45); float ao = vD.x * cav * mix(1.0, 0.75, foot);
#ifdef CAPTURE
  capture(c, nn, 0.0, ao);
#else
  writeG(c, nn, rough, 0.0, 0.0, 0.0, ao);
#endif
}`;
export const BARK_S = DITHER + /* glsl */`void main() { if (faded(dn(5.0))) discard; }`;

// ---- Impostors: one quad a tree, lit like everything else ------------------------------------------------------------------------------------------------------------
export const IMP_V = /* glsl */`${LEE}
#ifdef SHADOW
uniform float uFarS, uDeep, uDeepFar, uMinR;
#else
uniform float uReach;
#endif
uniform float uPix; uniform vec4 uLod; uniform sampler2D tImp; flat out vec4 vL; flat out vec2 vMany; ${DRAW_ID} ${ROWS} flat out uvec2 vCut;
flat out vec4 vK; flat out vec4 vW3; flat out vec4 vF; flat out vec3 vV; flat out vec4 vGm; flat out vec2 vCs; flat out vec2 vHu; out vec3 vPt; flat out vec4 vF2; flat out vec4 vG2;
vec2 hemi(vec3 d) { d.y = max(d.y, 0.0); d /= abs(d.x) + abs(d.y) + abs(d.z); return vec2(d.x + d.z, d.x - d.z); }
void main() {
  rows(int(drawn() & 0xFFFFFu) + gl_InstanceID); int mi = int(rowB.y & 255u); vec4 aI0 = placed(); vec2 wide = stretch(); vCut = rowB.zw;
  vec4 G = texelFetch(tImp, ivec2(0, mi), 0); vG2 = texelFetch(tImp, ivec2(1, mi), 0); { vec4 L = texelFetch(tImp, ivec2(2, mi), 0); vG2.x *= L.y; vec3 L2 = texelFetch(tImp, ivec2(3, mi), 0).xyz; vL = vec4(L.zw, L2.x, L.x); vMany = L2.yz; } vec3 sc = vec3(wide.x, wide.y, wide.x); vec3 ctr = aI0.xyz + vec3(0.0, G.x * sc.y, 0.0);
  float Rt = G.y / 1.06 * sc.x, Ht = (G.x * 2.0 + 0.3) * sc.y, big = sqrt(Rt * Ht * 0.5), d = max(0.0, length(uCam - ctr) - 0.7 * max(Rt, Ht * 0.5)) * (unseen() ? clamp(3.4 / big, 1.6, 4.0) : clamp(2.1 / big, 1.0, 3.0)); /* sooner() in layout.js */
#ifdef SHADOW
  float t = (uFarS - d) / max(uFarS * 0.12, 1e-3); // shadows may take the flat stand-in much sooner than the eye does
#else
  float t = (uLod.z - d) / (uLod.z * 0.12);
#endif
 
  vec2 cs = vec2(cos(aI0.w), sin(aI0.w));
#ifdef SHADOW
  vec3 V = toLight(ctr); if (t >= 1.0 || G.y * sc.x < uMinR) { gl_Position = vec4(2.0, 2.0, 2.0, 1.0); return; }
#else
  vec3 V = normalize(uCam - ctr); float last = min((uReach - length(uCam - ctr)) / (uReach * 0.25), 1.0); if (t >= 1.0 || last <= 0.0) { gl_Position = vec4(2.0, 2.0, 2.0, 1.0); return; }
#endif
#ifdef SHADOW
  float r = G.y * sc.x; vF.w = mix(uDeep * r, uDeepFar * min(0.8 + 0.16 * r, 0.4 * r), smoothstep(0.88, 1.12, d / max(uLod.z, 1e-3))); // let the light in a little before the crown shades itself: where the eye sees real leaves by a twentieth, where it sees the picture of the tree by as much as the pictures from two sides (the eye's and the sun's) differ in depth. Without that a large crown far off lay in its own shade all over and was black
#else
  vF.w = t <= 0.0 ? max(last, 0.001) : -max(0.001, t);
#endif
  vec3 vl = vec3(V.x * cs.x - V.z * cs.y, V.y, V.x * cs.y + V.z * cs.x); vl = normalize(vl * vec3(1.0, 1.0, 1.0)); vec3 vh = normalize(vec3(vl.x, max(vl.y, 0.0), vl.z));
  vec2 g = (hemi(vh) * 0.5 + 0.5) * ${(VIEWS - 1).toFixed(1)}, i = min(floor(g), vec2(${(VIEWS - 2).toFixed(1)})), f = g - i; vec3 w = f.x + f.y < 1.0 ? vec3(1.0 - f.x - f.y, f.x, f.y) : vec3(f.x + f.y - 1.0, 1.0 - f.y, 1.0 - f.x); vec2 i0 = f.x + f.y < 1.0 ? i : i + 1.0, i1 = f.x + f.y < 1.0 ? i + vec2(1, 0) : i + vec2(1, 0), i2 = i + vec2(0, 1); if (f.x + f.y >= 1.0) { w = vec3(f.x + f.y - 1.0, 1.0 - f.y, 1.0 - f.x); }
  vK = vec4(i0, i1); vF.xy = i2; vF.z = float(mi); vW3 = vec4(w, t <= 0.0 ? 1.0 : -max(0.001, t)); vV = vl; vGm = G; vCs = cs; vHu = shade(); vF2 = vec4(sc.x, cleared(), chance(), sc.y);
  vec2 u = vec2(float(gl_VertexID == 1 || gl_VertexID == 2), float(gl_VertexID >= 2)) * 2.0 - 1.0; vec3 X = normalize(cross(vec3(0, 1, 0), V) + vec3(1e-5, 0, 0)), Y = cross(V, X); float hh = (G.z * length(V.xz) + G.y * abs(V.y)) * 1.0; vec3 off = X * u.x * G.y * sc.x + Y * u.y * hh * mix(sc.x, sc.y, length(V.xz));
  float bent = swept(); if (bent > 0.0 && vG2.z > 1.0) { vec2 l = lee(bent, chance(), vec2(1.0, 0.0)) * (${TOP.toFixed(2)} * Ht); float x = dot(X.xz, l), y = dot(Y.xz, l); off += X * (0.5 * x + u.x * (0.5 * abs(x) + ${LONG.toFixed(2)} * bent * Rt)) + Y * 0.5 * (y + u.y * abs(y)); vG2.z += 2.0 * floor(bent * 31.0 + 0.5); } // room for a crown the wind has bent, and how far it is, for begin()
  vPt = vec3(off.x * cs.x - off.z * cs.y, off.y, off.x * cs.y + off.z * cs.x) / sc; vec3 wp = ctr + off + V * G.w * sc.x * 0.0; emit(wp, wp, V);
}`;
const IMP_COMMON = DITHER.replace('flat in float vFade;', '#define vFade vF.w\n').replace(/#ifdef CAPTURE[\s\S]*?#endif/, '') + /* glsl */`
flat in vec4 vK; flat in vec4 vW3; flat in vec3 vV; flat in vec4 vGm; flat in vec2 vCs; flat in vec2 vHu; in vec3 vPt; flat in vec4 vF2; flat in vec4 vG2; flat in vec4 vL; flat in vec2 vMany; flat in uvec2 vCut; uniform sampler2DArray tImpA, tImpB; uniform mat4 projectionMatrix;
${KNIFE}${ODD}
// A crown that is cut back is looked up in the picture of the free one: freed() takes a place in it to the place the leaf there came from (the way back from clear.js) and says which way the line of sight runs there.
vec4 gK[3]; bool gCut = false; vec3 gP, gV, gOdd = vec3(0.0); float gT = 0.0; vec2 inside(vec2 n) { return vec2(n.x * vCs.x - n.y * vCs.y, n.x * vCs.y + n.y * vCs.x); }
void freed(vec3 p) { gP = p - gOdd; gV = vV; if (!gCut || vG2.z <= 0.0) return; float R = vGm.y / 1.06, y = (p.y + vGm.x) * vF2.w; for (int i = 2; i >= 0; i--) { vec4 K = gK[i]; float d = K.z; if (K.w == 0.0 || d >= R) continue; float k = 1.0 - smoothstep(0.0, ${SOFT.toFixed(2)}, y - K.w), c = R * R / (d * (R * R - d * d)), v = dot(gP.xz, K.xy) - d * d / R; if (v <= 0.0 || k <= 0.0) continue;
  float q = 1.0 - c * v, u = min(2.0 * v / max(q + sqrt(q * q + 4.0 * (1.0 - k) * c * v), 1e-3), 3.0 * R), f = 1.0 / (1.0 + c * u); gP.xz += K.xy * (u - v); gV.xz += K.xy * (dot(gV.xz, K.xy) * (1.0 / max(1.0 + k * (f * f - 1.0), 0.02) - 1.0)); } }
bool beyond(vec3 p) { float y = (p.y + vGm.x) * vF2.w; for (int i = 0; i < 3; i++) if (gK[i].w > 0.0 && y < gK[i].w + ${(SOFT / 2).toFixed(2)} && dot(p.xz, gK[i].xy) > gK[i].z) return true; return false; }
// gT: where on the line of sight to begin. Seen from the front the crown bulges towards us from the plane at its back.
void begin() { gCut = (vCut.x | vCut.y) != 0u; if (vG2.z > 1.0) { float R = vGm.y / 1.06, s = floor((vG2.z - 1.0) * 0.5), A = vG2.z - 1.0 - 2.0 * s, k = vF2.w / vF2.x; vec2 l = s > 0.0 ? lee(s / 31.0, vF2.z, vCs) : vec2(0.0); vec3 q = vPt + vec3(0.0, vGm.x, 0.0), p = q; for (int i = s > 0.0 ? 0 : 1; i < 3; i++) { gOdd = blown(odd(p, R, A, vF2.z), R, l, k) - p; p = q - gOdd; } } /* where the tree is unlike its picture, unlike.js: the way back, as far as it can be told from the middle of the crown */ if (!gCut) return; float y = (vPt.y + vGm.x) * vF2.w; for (int i = 0; i < 3; i++) { vec4 K = knife(vCut, i); K = gK[i] = vec4(inside(K.xy), K.z / vF2.x, K.w); float s = dot(vPt.xz, K.xy) - 0.6 * K.z, w = -dot(vV.xz, K.xy); if (vG2.z > 0.0 && y < K.w && s > 0.0 && w > 0.05) gT = max(gT, min(s / w, vGm.y)); } }
// A picture of 96 pixels closes the finer holes of a crown, and taking it from three sides closes more: measured against the same tree drawn leaf by leaf in the same light, it covered a third too much and sent a fifth too little light. thin(): how much of a texel is really covered. SKY: how much more sky than the picture says.
const float SKY = 1.3; float thin(float a) { return 1.0 - pow(1.0 - min(pow(a, 1.6), 1.0), vL.w); } // vL: levels.js
vec3 dirOf(vec2 i) { vec2 e = i / ${(VIEWS - 1).toFixed(1)} * 2.0 - 1.0; vec3 n = vec3(e.x + e.y, 0.0, e.x - e.y) * 0.5; n.y = 1.0 - abs(n.x) - abs(n.z); return normalize(n); }
void view(vec2 id, float w, float lod, inout vec4 A, inout vec4 B, inout vec3 Ns, inout float D) { if (w < 0.004) return; vec3 d = dirOf(id), X = normalize(cross(vec3(0, 1, 0), d)), Y = cross(d, X); float hh = vGm.z * length(d.xz) + vGm.y * abs(d.y), t = gT; freed(vPt + vV * t); vec3 p = gP; vec2 q; vec4 b;
  for (int k = 0; k < 2; k++) { q = clamp(vec2(dot(p, X) / vGm.y, dot(p, Y) / hh), -0.985, 0.985); b = textureLod(tImpB, vec3((id + q * 0.5 + 0.5) / ${VIEWS.toFixed(1)}, vF.z), lod); float a = textureLod(tImpA, vec3((id + q * 0.5 + 0.5) / ${VIEWS.toFixed(1)}, vF.z), lod).a; float z = (a > 0.02 ? b.z / a * 2.0 - 1.0 : 0.0) * vGm.w; t += (z - dot(p, d)) / max(dot(gV, d), 0.35) * step(0.02, a) * 0.8; freed(vPt + vV * t); p = gP; }
  q = clamp(vec2(dot(p, X) / vGm.y, dot(p, Y) / hh), -0.985, 0.985); vec3 c = vec3((id + q * 0.5 + 0.5) / ${VIEWS.toFixed(1)}, vF.z); vec4 a = textureLod(tImpA, c, lod); b = textureLod(tImpB, c, lod); if (gCut && vG2.z <= 0.0 && beyond(vPt + vV * t)) return; A += a * w; B += b * w; D += w * a.a * (dot(vPt, vV) + t * dot(vV, vV)); vec2 m = b.xy / max(a.a, 0.02) * 2.0 - 1.0; Ns += w * a.a * (X * m.x + Y * m.y + d * sqrt(max(0.05, 1.0 - dot(m, m)))); }
// Street trees are pruned up to head height: what the picture of the free tree shows below that, but for its trunk, is left out. t: depth along the line of sight
bool shorn(float t) { if (vF2.y <= 0.0) return false; vec3 q = vPt + vV * (t - dot(vPt, vV)); return (q.y + vGm.x) * vF2.w < vF2.y && dot(q.xz, q.xz) * vF2.x * vF2.x > 0.16; }
vec4 look3(out vec4 B, out vec3 Ns, out float D, out float lod) { begin(); freed(vPt + vV * gT); lod = clamp(log2(max(length(fwidth(gP)) * 0.7 / (vGm.y * 2.0) * ${TILE.toFixed(1)}, 0.5)) - 0.3, 0.0, 4.0); vec4 A = vec4(0.0); B = vec4(0.0); Ns = vec3(0.0); D = 0.0; view(vK.xy, vW3.x, lod, A, B, Ns, D); view(vK.zw, vW3.y, lod, A, B, Ns, D); view(vF.xy, vW3.z, lod, A, B, Ns, D); return A; }
`;
export const IMP_F = 'flat in vec4 vF;\n' + IMP_COMMON + GLOW + /* glsl */`
void main() { float n = dn(uFrameNo); if (faded(n)) discard; vec4 B; vec3 N; float D, lod; vec4 A = look3(B, N, D, lod); n = de(uFrameNo, 0.0); if (thin(A.a) <= mix(0.5, n, 0.8) || shorn(D / A.a)) discard; float k = 1.0 / A.a; vec3 c = A.rgb * k; c *= c; float ao = min(B.w * k * SKY, 1.0); N = normalize(vec3(N.x * vCs.x + N.z * vCs.y, N.y, -N.x * vCs.y + N.z * vCs.x));
  c *= vec3(1.0 + 0.26 * vHu.x, 1.0 + 0.13 * vHu.x, 1.0 - 0.12 * vHu.x) * vHu.y; gl_FragDepth = projectionMatrix[3].w > 0.5 ? gl_FragCoord.z + D * k * vF2.w * projectionMatrix[2].z /* the picture from above for the bounced light has no perspective */ : projectionMatrix[3].z / max(1.0 / gl_FragCoord.w - D * k * vF2.w, 0.05) - projectionMatrix[2].z; if (vPt.y < vG2.y) { writeG(c, N, 0.85, 0.0, 0.0, 0.0, ao); return; } c *= vL.rgb; ao = pow(ao, vMany.y); writeG(inner(c, ao), N, fract(vG2.w), floor(vG2.w) + vMany.x, 1.0, through(vG2.x * against(dot(normalize(uCam - vWorld), uLightDir)) * (0.35 + 0.65 * ao), c.g), ao); }`;
// The cascade only stores depth. A color output makes ANGLE rebuild this
// shader on the first draw to the depth-only target, after the link finished.
export const IMP_S = 'flat in vec4 vF;\n' + IMP_COMMON + /* glsl */`void main() { vec4 B; vec3 N; float D, lod; vec4 A = look3(B, N, D, lod); float n = dn(5.0); if (thin(A.a) < dn(0.0) || vW3.w < 0.0 && n < -vW3.w || shorn(D / A.a)) discard; gl_FragDepth = gl_FragCoord.z + (D / A.a * vF2.w - 0.15 - vF.w) * projectionMatrix[2].z; }`;
// Average the fine capture down to premultiplied texels, with the shade that clumps cast on one another. uT: x = samples in a tile, y = strength, zw = half width and depth of the box in metres.
export const IMP_DOWN = /* glsl */`layout(location = 0) out vec4 oA; layout(location = 1) out vec4 oB; in vec2 vUv; uniform sampler2D tA, tB; uniform float uK; uniform vec4 uT;
void main() { ivec2 p = ivec2(gl_FragCoord.xy) * int(uK); vec4 a = vec4(0.0), b = vec4(0.0); int K = int(uK), W = int(uT.x); for (int y = 0; y < K; y++) for (int x = 0; x < K; x++) { vec4 s = texelFetch(tA, p + ivec2(x, y), 0); a += s; b += texelFetch(tB, p + ivec2(x, y), 0) * s.a; }
  if (a.a > 0.0) { ivec2 t = p / W * W; float z = b.z / a.a, occ = 0.0; for (int i = 0; i < 16; i++) { float an = float(i) * 2.39996, r = 0.10 + 0.9 * (float(i) + 0.5) / 16.0; ivec2 q = clamp(p + K / 2 + ivec2(vec2(cos(an), sin(an)) * r * uT.x * 0.5 / uT.z), t, t + W - 1); if (texelFetch(tA, q, 0).a < 0.5) continue; float h = max(0.0, (texelFetch(tB, q, 0).z - z) * 2.0 * uT.w - 0.06); occ += h * h / (h * h + r * r); } b.w *= 1.0 - uT.y * occ / 16.0; }
  oA = a / float(K * K); oB = b / float(K * K); }`;
