// Bare hands for a lens within arm's length (fine.js draws them, bare.js makes their shape). Colour and large forms are those of the body's own pictures, read just as draw.js does; what those cannot hold is added here from where a place lies on its finger:
// wrinkles across the joints that smooth out as a finger bends, the net of lines on the back, the furrows of the palm and the prints inside, and nails.
import { FLAG } from '../../../engine/materials.js';
import { B } from './rig.js';
import { NAMES } from './hands.js';
import { ROOT, BLUNT, TAPER, ARC, ROUND, LAYER } from './bare.js';
import { COVERS } from './skin.js';
import { STEEP } from './leather.js';
import { WIDE, TALL, SLOTS } from './deform.js';
import { INROOM } from './light.js';
import { NATURAL } from './face/tone.js';
import { FROM } from './face/from.js';
const f1 = x => x.toFixed(4), TIPS = ['L', 'R'].flatMap(s => NAMES.map(n => B[n + '3' + s]));
export const VERT = /* glsl */`precision highp int; precision highp usampler2D; in uvec2 aI; in vec2 aU; in vec4 aO, aP, aM, aE, aQ; uniform highp usampler2D tSum; uniform highp sampler2D tPos, tOld, tNrm, tPose; uniform vec4 uAnchor[${SLOTS * 2}], uMan; uniform mat3 uHand[2]; // aI: which point, which finger. uMan: pose row, close slot, share of the pixels, size of the body
out vec2 vUv, vC; out vec3 vB, vM; out vec4 vQ; out float vEdge; flat out int vPart, vFinger; // vB, vM: place and direction in the hand as it was made, mm: to the thumb, along the fingers, out of the palm. vQ: beside and above the line through its finger, along it from its root, how far that can be trusted. vEdge: mm to where the arm begins. vC: curvature and thickness as in draw.js
const int TIP[10] = int[10](${TIPS.join(', ')});
ivec2 near(uint i) { return ivec2(int(i & ${WIDE - 1}u), int(uMan.y + 0.5) * ${TALL} + int((i & 65535u) >> 8)); }
vec3 with(int b, vec3 v) { int r = int(uMan.x + 0.5); return vec3(dot(texelFetch(tPose, ivec2(b * 3, r), 0).xyz, v), dot(texelFetch(tPose, ivec2(b * 3 + 1, r), 0).xyz, v), dot(texelFetch(tPose, ivec2(b * 3 + 2, r), 0).xyz, v)); }
void main() {
  int v = int(aI.x), part = int(aM.w * 127.0 + 0.5), tip = TIP[int(aI.y)]; ivec2 c = ivec2((v & 255) << 2, v >> 8); vec3 w0 = vec3(0.0), q0 = w0, w = w0, q = w0, n = w0; float bow = 0.0;
  for (int k = 0; k < 4; k++) { uvec4 s = texelFetch(tSum, c + ivec2(k, 0), 0); for (int j = 0; j < 4; j++) { if (s[j] == 0u) break; float f = float(s[j] >> 16) / 65535.0; ivec2 t = near(s[j]); vec3 a = texelFetch(tPos, t, 0).xyz; vec4 m = texelFetch(tNrm, t, 0);
#ifndef SHADOW
      vec3 b = texelFetch(tOld, t, 0).xyz; if (k + j == 0) q0 = b; q += f * (b - q0);
#endif
      if (k + j == 0) w0 = a; w += f * (a - w0); n += f * m.xyz; bow += f * m.w; } }
  vec3 more = with(tip, aO.xyz); if (part == 0) { n = normalize(n); more += n * (aO.w * uMan.w); if (dot(aE.xyz, aE.xyz) > 0.0) n = normalize(n + with(tip, aE.xyz * 2.0)); } else n = normalize(with(tip, uHand[int(aI.y) / 5] * aM.xyz));
  // Where the arm begins the finest level of the body bows the middle of every side a little (draw.js). The hand does the same there, or a slit would open.
  if (part == 0 && aP.w < 1.0) { uvec4 s = texelFetch(tSum, c, 0); if (s[1] != 0u && s[2] == 0u) { vec3 g = texelFetch(tPos, near(s[1]), 0).xyz - texelFetch(tPos, near(s[0]), 0).xyz, na = texelFetch(tNrm, near(s[0]), 0).xyz, nb = texelFetch(tNrm, near(s[1]), 0).xyz; more -= (dot(g, na) * na - dot(g, nb) * nb) * (0.25 * float(s[1] >> 16) / 65535.0); } }
  vUv = aU; vC = vec2(bow, aE.w * 254.0); vB = aP.xyz / 64.0; vEdge = aP.w / 64.0; vM = aM.xyz; vQ = vec4(aQ.xyz / 64.0, aQ.w / 16384.0); vPart = part; vFinger = int(aI.y); w = w0 + w + more; q = q0 + q + more; int s = int(uMan.y + 0.5); emitRel(w + relTo(uAnchor[s].xyz), q + uAnchor[s + ${SLOTS}].xyz, n);
#ifdef SHADOW
  if (part == ${LAYER.NAIL} || part == ${LAYER.UNDER}) gl_Position = vec4(0.0, 0.0, 2.0, 1.0); // light goes through what a nail reaches beyond the flesh, and the rest of it lies on the finger
#endif
}`;
// pairs, read: how draw.js reads the large pictures of whoever is close.
export const frag = (pairs, read) => /* glsl */`precision highp int; in vec2 vUv, vC; in vec3 vB, vM; in vec4 vQ; in float vEdge; flat in int vPart, vFinger; uniform highp sampler2DArray tSC, tSN, ${pairs}, tSkin; uniform float uFew, uOwn, uBend[30]; uniform vec4 uMan, uLit, uTone, uPic, uLook, uPaint, uJoint[10], uNail[10], uPads[10]; // uTone: how the skin of this body is in its pictures, and how much of the orange in them it loses (face/tone.js). uPic: as vE in draw.js. uLook: which body, how deep its lines are, how red its joints. uPaint: colour on the nails and how much of it. uJoint: mm from the root of a finger to its second and last joint and to its end, half its width. uNail: how it is cut (whole number) and mm it reaches beyond the flesh (hundredths), mm from the root of the finger to its own, its length, half its width. uPads: where a finger ends anew (bare.js, cap): the place in the pictures that has the colour of its pad, mm from its root to the cut, 1 if it does
${NATURAL}
#define vE uPic
${INROOM}${FROM}
bool faded(float f) { float n = fract(52.9829189 * fract(dot(gl_FragCoord.xy + 5.588238 * f, vec2(0.06711056, 0.00583715)))); return uMan.z > 0.0 ? n > uMan.z : n < -uMan.z; }
void flesh(vec3 c, vec3 N, vec3 Ng, float rough, float ao, vec2 r) {
  if (uLit.w > 0.5) { inRoom(c, N, mix(0.62, rough, sat(vEdge / 12.0)), uLit.rgb * (fall(N, int(uMan.y + 0.5)) * ao), vec3(0.0)); return; }
  writeX(c, N, rough, ${FLAG.SKIN}.0, pack8(Ng, r) | uint(clamp(log2(max(vC.x, 4.0) / 4.0) / 0.45 + r.x, 0.0, 15.0)) << 16 | uint(clamp((vC.y / 6.0 - 1.6) / 1.7 + r.y, 0.0, 15.0)) << 20, ao); }
// All heights are millimetres. What a layer adds to the slope of the surface is counted per pixel: slope along a coordinate times how fast that runs across the picture.
vec3 bx, by, face; float sharp, mm; vec2 G = vec2(0.0), H = vec2(0.0); // H: height of the net and depth of the lines here, 0 to 1
vec2 across(float x) { return vec2(dFdx(x), dFdy(x)); }
void sheet(vec2 p, vec2 dx, vec2 dy, float mm, float layer, float much) { if (much < 0.01) return; vec4 t = textureGrad(tSkin, vec3(p / mm, layer), dx * sharp / mm, dy * sharp / mm); vec2 s = (t.xy * 2.0 - 1.0) * (${STEEP.toFixed(1)} * much); G += vec2(dot(s, dx), dot(s, dy)); H += layer < 0.5 ? vec2(t.z * much, t.w * much * 0.35) : vec2(0.0, t.w * much * (layer > 1.5 ? 0.30 : 1.0)); }
void wrap(float mm, float layer, float much, vec3 move) { vec3 p = vB + move; if (face.z > 0.02) sheet(p.xy, bx.xy, by.xy, mm, layer, much * face.z); if (face.x > 0.02) sheet(p.zy, bx.zy, by.zy, mm, layer, much * face.x); if (face.y > 0.02) sheet(p.xz, bx.xz, by.xz, mm, layer, much * face.y); }
// Prints: ridges half a millimetre apart, s: mm across them. They blur away before they are finer than the picture.
void ridges(float s, float much) { if (much < 0.02) return; vec2 d = across(s) * 13.4; G -= d * (0.020 * much * smoothstep(2.2, 0.9, length(d)) * sin(s * 13.4)); }
// A furrow: s mm beside its middle (g: how that changes from pixel to pixel), so deep and so wide, both mm. In a coarse picture it gets wider and fainter instead of flickering.
void furrow(float s, vec2 g, float deep, float wide, float dark) { float w = wide * wide + 0.35 * mm * mm, e = wide * inversesqrt(w) * exp(-s * s / w); G += g * (2.0 * s / w * deep * e); H.y += dark * e; }
// Heart, head and life line. The roots of the fingers lie in the same place in every hand (22, 95 · 0, 96 · -22, 91 · -41, 81 and the thumb's 31, 28), so these do too; everybody has them a little different, and with a closed fist they are folds.
void palm(vec2 p, float much, vec3 closed) { // closed: how far little and ring finger, middle and index finger, and the thumb are bent
  float a = fract(uOwn * 5.31), b = fract(uOwn * 9.73), c = fract(uOwn * 13.17), e = exp(min((p.x - 5.0) / 4.4, 3.0)), k = 0.43 + 0.5 * e, n = inversesqrt(1.0 + k * k); vec2 g = vec2(-k, 1.0) * n; vec3 deep = mix(vec3(0.16), vec3(0.50), closed) * much, dark = mix(vec3(0.50), vec3(0.95), closed) * much;
  furrow((p.y - 92.0 - 0.43 * p.x - 2.2 * e - 4.0 * (a - 0.5)) * n, vec2(dot(g, bx.xy), dot(g, by.xy)), deep.x, 0.62, dark.x * smoothstep(110.0, 101.0, p.y));
  k = -0.015 * (p.x - 38.0); n = inversesqrt(1.0 + k * k); g = vec2(-k, 1.0) * n; float s = (p.y - 84.0 + 0.0075 * (p.x - 38.0) * (p.x - 38.0) - 5.0 * (b - 0.5)) * n, end = smoothstep(-40.0, -22.0 - 10.0 * a, p.x); furrow(s, vec2(dot(g, bx.xy), dot(g, by.xy)), deep.y * end, 0.58, dark.y * end);
  e = exp(min((p.y - 74.0) / 3.0, 3.2)); k = 0.021 * (p.y - 36.0) + 0.4 * e; n = inversesqrt(1.0 + k * k); g = vec2(1.0, -k) * n; end = smoothstep(2.0, 16.0, p.y) * smoothstep(90.0, 84.0, p.y); s = (p.x - 2.0 - 0.0105 * (p.y - 36.0) * (p.y - 36.0) - 1.2 * e - 4.0 * (c - 0.5)) * n; furrow(s, vec2(dot(g, bx.xy), dot(g, by.xy)), deep.z * end, 0.66, dark.z * end);
  // Faint ones besides: one up the middle, one beside the life line.
  end = 0.55 * smoothstep(0.35, 0.65, b) * smoothstep(16.0, 34.0, p.y) * smoothstep(82.0, 62.0, p.y); furrow(p.x + 7.0 - 0.10 * (p.y - 40.0) - 6.0 * (a - 0.5), vec2(bx.x - 0.10 * bx.y, by.x - 0.10 * by.y), deep.y * end, 0.42, dark.y * end); end = 0.5 * smoothstep(0.3, 0.6, a) * smoothstep(20.0, 34.0, p.y) * smoothstep(66.0, 54.0, p.y); furrow(s - 5.5 - 0.06 * (p.y - 40.0), vec2(dot(g, bx.xy), dot(g, by.xy)), deep.z * end, 0.40, dark.z * end);
}
float box(float x, float y) { return pow(pow(x, ${f1(BLUNT)}) + pow(y, ${f1(BLUNT)}), ${f1(1 / BLUNT)}); }
void main() {
  if (abs(uMan.z) < 0.999 && faded(uFrameNo)) discard; float nz = ign(gl_FragCoord.xy, uFrameNo), on = uPic.z; vec2 rn = vec2(nz, fract(nz * 7.31 + 0.37));
  vec3 P = fromCam(), px = dFdx(P) * 1000.0, py = dFdy(P) * 1000.0, Ng = normalize(vN); vec2 d1 = dFdx(vUv), d2 = dFdy(vUv), gx = d1 * exp2(uMipBias), gy = d2 * exp2(uMipBias); if (!gl_FrontFacing) Ng = -Ng; bool plate = vPart == ${LAYER.NAIL} || vPart == ${LAYER.UNDER}; if (vPart != ${LAYER.SKIN}) { gx = vec2(0.004, 0.0); gy = vec2(0.0, 0.004); } // a nail is of one colour, that of the skin beside it, and a closed end of that of its pad
  vec3 L = vec3(vUv, uLook.x * 2.0), H2 = vec3(vUv, uPic.y * 2.0), c = textureGrad(tSC, L, gx, gy).rgb; vec2 t = textureGrad(tSN, L, gx, gy).rg, g = textureGrad(tSN, L + vec3(0.0, 0.0, uFew), gx, gy).rg; if (on > 0.0) { ${read.replaceAll('vec3 h = H -', 'vec3 h = H2 -')} }
  bool cloth = plate ? g.g < 0.5 : vPart == ${LAYER.CAP} ? false : g.g <= 0.30 + 0.40 * nz; int f = vFinger; vec4 J = uJoint[f], nail = uNail[f]; float x = vQ.x, y = vQ.y, u = vQ.z, chart = vQ.w, style = floor(nail.x), over = fract(nail.x) * 100.0, own = uOwn; bool thumb = f % 5 == 4; if (!cloth) c = natural(c, uTone.rgb, uTone.w);
  // Where on the nail: along from its root, X across in half widths, rim: mm outside its outline, last: mm to its free edge.
  float along = u - nail.y, X = x / (nail.w * (1.0 - mix(${f1(TAPER[0])}, ${f1(TAPER[1])}, style) * smoothstep(0.35, 1.0, along / nail.z))), rim = (box(abs(X), max(0.0, 1.0 - along / (${f1(ROOT)} * nail.z))) - 1.0) * nail.w, corner = mix(${f1(ROUND[0])}, ${f1(ROUND[1])}, style), cut = max(0.0, min(abs(X), 1.0) - 1.0 + corner), last = nail.z - nail.w * (mix(${f1(ARC[0])}, ${f1(ARC[1])}, style) * min(X * X, 1.0) + corner - sqrt(max(0.0, corner * corner - cut * cut))) - along; bool byNail = !plate && y > -2.0 && u > J.y && !cloth;
  if (byNail && rim < 0.0 && last > 1.2 && y > 0.30 * J.w || plate && (cloth || rim > 0.10)) discard; // both are cut along the same line, so no corner of the shape shows in it
  sharp = exp2(uMipBias); bx = dFdx(vB); by = dFdy(vB); mm = max(length(bx), length(by)); float fine = sat(vEdge / 14.0), rough, ao = 1.0; vec3 N = Ng, at = vB + own * 13.0; float n1 = vnoise3(at / 9.0), n2 = vnoise3(at / 3.1), n3 = vnoise3(at / 1.1);
  if (plate) {
    // A nail lets the pink of its bed through; pale half a moon at its root, white where it is free, fine ridges along it.
    float l = lum(c), each = fract(own * 7.1 + float(f) * 0.618), e = last - (style > 0.5 ? over - 0.15 : mix(0.45, 0.95, each)) - 0.22 * sin(X * 2.3 + own * 5.0 + float(f)) + 0.16 * (n3 - 0.5), white = smoothstep(0.16, -0.16, e), moon = (thumb ? 0.27 : f % 5 == 4 ? 0.0 : 0.19 - 0.045 * float(f % 5)) * (0.7 + 0.6 * fract(own * 3.7)); vec3 pink = mix(c, l * vec3(1.50, 0.90, 0.76), 0.60) * 1.10; pink = mix(pink, vec3(0.44, 0.285, 0.24), 0.40 * (1.0 - sat(l * 2.6))); pink *= 0.94 + 0.12 * n2;
    vec3 nc = mix(pink, vec3(0.72, 0.62, 0.58) * mix(0.6, 1.0, sat(l * 2.2)), 0.42 * smoothstep(moon + 0.03, moon - 0.05, along / nail.z + 0.16 * X * X)); nc *= 1.0 - 0.12 * exp(-pow((e - 0.32) / 0.28, 2.0)); nc = mix(nc, vec3(0.66, 0.59, 0.49) * mix(0.75, 1.0, sat(l * 2.2)), mix(0.52, 0.66, style) * white);
    float h = 0.011 * (vnoise(vec2(x * 3.3 + own * 41.0, along * 0.10)) - 0.5) + 0.005 * (vnoise(vec2(x * 8.7 + 7.0, along * 0.2 + own * 9.0)) - 0.5); G += across(h) * smoothstep(0.20, 0.07, mm); rough = mix(0.37, 0.31, style) + 0.12 * (n3 - 0.5); float groove = smoothstep(-0.34, 0.02, rim) * smoothstep(-0.2, 1.4, last); nc *= mix(vec3(1.0), vec3(0.60, 0.42, 0.37), 0.75 * groove); ao = 1.0 - 0.35 * groove;
    if (vPart == ${LAYER.UNDER}) { nc = vec3(0.60, 0.53, 0.43); rough = 0.5; } float paint = uPaint.w * smoothstep(-0.10, -0.24, rim + 0.10 * (n2 - 0.5)); nc = mix(nc, uPaint.rgb, paint); rough = mix(rough, 0.10, paint); c = nc;
  } else {
    vec4 E = uPads[f]; float anew = E.w > 0.5 ? smoothstep(E.z - 2.6, E.z - 0.5, u) : 0.0; if (anew > 0.0 && vPart == ${LAYER.SKIN}) c = mix(c, textureGrad(tSC, vec3(E.xy, uLook.x * 2.0), vec2(0.004, 0.0), vec2(0.0, 0.004)).rgb, anew);
    t = (t * 2.0 - 1.0) * (1.0 - anew); t.y = -t.y; vec3 q1 = cross(py, Ng), q2 = cross(Ng, px), T = q1 * d1.x + q2 * d2.x, Bt = q1 * d1.y + q2 * d2.y; float k = inversesqrt(max(dot(T, T), dot(Bt, Bt)) + 1e-20); N = normalize(T * k * t.x + Bt * k * t.y + Ng * sqrt(max(0.05, 1.0 - dot(t, t)))); rough = mix(0.66, 0.50, sat(g.r * 1.6));
    if (cloth) { vec3 m0 = textureLod(tSC, L, 5.0).rgb; float y0 = lum(m0); m0 = 0.019 * exp(-y0 / 0.035) * mix(vec3(1.0), m0 / max(y0, 0.003), 0.6); c = c * (1.0 + 0.65 * lum(m0) / max(y0, 0.006)) + 0.35 * m0; if (uLit.w > 0.5) inRoom(c, N, 0.62, uLit.rgb * fall(N, int(uMan.y + 0.5)), vec3(0.0)); else writeG(c, N, mix(0.90, 0.40, sat(g.r * 1.6)), 0.0, ${FLAG.CLOTH}.0, 0.0, 1.0); return; } // gloves that belong to the body
    float r2 = max(x * x + y * y, 0.04), a = atan(x, y), b = atan(x, -y), back = mix(smoothstep(-0.15, 0.45, -vM.z), smoothstep(-0.30, 0.50, y / sqrt(r2)), chart), lines = uLook.y; vec2 da = (y * across(x) - x * across(y)) / r2 * J.w, dz = across(u); // da: how far one goes round the finger from pixel to pixel, mm
    face = pow(abs(normalize(vM)), vec3(5.0)); face /= face.x + face.y + face.z;
    // The nearest joint: z mm beyond it, bent 0 to 1.
    float z0 = thumb ? 99.0 : u, z1 = u - J.x, z2 = u - J.y; int j = abs(z2) < abs(z1) ? 2 : abs(z0) < abs(z1) ? 0 : 1; float z = j == 0 ? z0 : j == 1 ? z1 : z2, zi = j == 0 ? u - 0.56 * J.x : z, /* inside, a finger folds where it comes out of the palm, not over its root */ bent = sat(uBend[(f / 5) * 15 + (f % 5) * 3 + j] * 1.25), wide = j == 0 ? 8.5 : j == 1 ? 6.8 : thumb ? 5.8 : 4.6, close = exp(-z * z / (wide * wide)), knee = chart * back * close * (j == 0 ? 0.6 : 1.0);
    wrap(${COVERS[0].toFixed(1)}, 0.0, mix(0.40, 1.0, back) * mix(1.0, 0.45, knee * bent) * mix(0.75, 1.1, lines), vec3(own * 29.0)); wrap(${COVERS[2].toFixed(1)}, 2.0, (1.0 - back) * (1.0 - 0.6 * chart) * lines, vec3(own * 17.0));
    if (chart > 0.01) { vec2 move = vec2(own * 37.0 + float(f) * 7.3, own * 51.0 + float(f) * 11.9 + float(j) * 9.1); // across the back of a joint in curves round its middle, pulled smooth when it is bent; inside just the other way about
      float s = a * a * 0.28, zz = z / max(1.0 - 0.55 * s, 0.45); vec2 e = across(zz); sheet(vec2(a * J.w, zz) + move, vec2(da.x, e.x), vec2(da.y, e.y), ${COVERS[1].toFixed(1)}, 1.0, lines * chart * back * smoothstep(1.9, 1.0, abs(a)) * (0.10 + close * (j == 0 ? 0.40 : thumb ? 0.62 : j == 1 ? 1.10 : 0.80)) * mix(1.0, 0.22, bent));
      sheet(vec2(b * J.w, u) + move + 11.0, vec2(-da.x, dz.x), vec2(-da.y, dz.y), ${COVERS[1].toFixed(1)}, 1.0, lines * chart * (1.0 - back) * (0.12 + 0.75 * exp(-zi * zi / 10.0)) * mix(0.7, 1.35, bent));
      // Inside, the skin folds where a finger bends: twice at the middle joint, once at the last one, and where the finger comes out of the palm.
      float in1 = lines * chart * (1.0 - back) * smoothstep(1.75, 1.15, abs(b)), sag = zi - 0.5 * b * b + 0.7 * (n1 - 0.5) + 0.3 * (n2 - 0.5), deep = in1 * mix(0.13, 0.42, bent), dark = in1 * mix(0.42, 0.95, bent); if (in1 > 0.02) { if (j == 1 && !thumb) { furrow(sag + 1.3, dz, deep, 0.50, dark); furrow(sag - 1.7, dz, deep * 0.75, 0.42, dark * 0.75); } else if (j != 0 || !thumb) furrow(sag, dz, deep * (j == 0 ? 0.8 : 1.0), 0.52, dark * (j == 0 ? 0.8 : 1.0)); } }
    if (back < 0.98) { int h = (f / 5) * 15; vec3 shut = vec3(uBend[h + 6] + uBend[h + 9], uBend[h] + uBend[h + 3], uBend[h + 12] * 2.0 + 0.3 * (uBend[h] + uBend[h + 3])) * 0.75; palm(vB.xy + vec2(1.5, 1.8) * (n1 - 0.5) + vec2(0.5, 0.5) * (n2 - 0.5), (1.0 - back) * lines * (1.0 - chart * smoothstep(4.0, 12.0, u)), min(shut, vec3(1.0))); }
    float inner = (1.0 - back) * smoothstep(0.24, 0.12, mm); if (inner > 0.02) { float warp = 1.5 * (n1 - 0.5) + 0.35 * (n2 - 0.5), bx2 = b * J.w, v = u - mix(J.y, J.z, 0.50), pad = chart * smoothstep(J.y + 1.0, J.y + 3.5, u), q = v > 0.0 ? length(vec2(bx2 * 1.05, v)) : mix(length(vec2(bx2 * 1.05, v * 0.5)), 2.0 - v, smoothstep(0.5, 6.5, -v)); ridges(q + warp * 0.6, inner * pad); ridges(u + 0.02 * bx2 * bx2 + warp, inner * chart * (1.0 - pad) * 0.7); ridges(dot(vB.xy, vec2(0.52, 0.85)) + 2.2 * warp, inner * (1.0 - chart) * 0.55); }
    // The skin ends in a soft wall round the nail, at its root thin and dry; around it, and over the joints, blood shines through.
    float wall = byNail ? smoothstep(-0.3, 1.4, last) : 0.0, d = max(rim, 0.0), root = wall * smoothstep(0.45, 0.20, along / nail.z); if (wall > 0.0) { G += across(rim) * (wall * 0.85 * exp(-d / 0.30)); ao *= 1.0 - 0.40 * wall * exp(-d / 0.22); }
    c *= vec3(1.0) + vec3(0.07, 0.11, 0.11) * ((n1 - 0.5) + 0.7 * (n2 - 0.5)) * fine; c *= mix(vec3(1.0), mix(vec3(1.02, 0.86, 0.82), vec3(1.06, 1.09, 1.07), bent), 0.8 * knee * uLook.z * fine); c *= mix(vec3(1.0), vec3(1.03, 0.85, 0.82), 0.65 * wall * exp(-d / 1.8)); c = mix(c, vec3(lum(c)) * vec3(1.35, 1.12, 0.98), 0.40 * root * exp(-d / 0.45)); c *= 1.0 - vec3(0.24, 0.36, 0.38) * sat(H.y) * fine; c *= 1.0 + 0.05 * (H.x - 0.5) * fine;
    rough += fine * (0.10 * sat(H.y) - 0.05 * (1.0 - back) + 0.06 * (n3 - 0.5) + 0.12 * root * exp(-d / 0.5)); ao *= 1.0 - 0.22 * sat(H.y) * fine; G *= fine;
  }
  rough = mix(rough, 1.0, fine * pow(1.0 - sat(-dot(N, normalize(P))), 4.0)); /* seen along the surface its own relief hides the sky: without this every finger had a pale outline in the shade */
  vec3 r1 = cross(py, N), r3 = cross(N, px); float d = dot(px, r1); N = normalize(abs(d) * N - sign(d) * (G.x * r1 + G.y * r3)); flesh(c, N, Ng, clamp(rough, 0.08, 1.0), sat(ao), rn);
}`;
