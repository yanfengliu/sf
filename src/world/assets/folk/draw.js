// Draws the crowd. People close to the camera go through a deform step on the graphics card first (face, skin, muscles, cloth); every pass then reads the finished
// points. Everyone else is skinned while drawing. Each pass is one multi-draw call, whatever the size of the crowd.
import * as THREE from 'three';
import { gMaterial, FLAG } from '../../../engine/materials.js';
import { COMMON } from '../../../engine/common.js';
import { B, COUNT } from './rig.js';
import { ROW, exact } from './pose.js';
import { CLOSE, WITHIN, closeUp, data2, reaches, KIND } from './cast.js';
import { STUFF_GLSL } from './things.js';
import { INROOM } from './light.js';
import { Deform, POINTS, SLOTS, WIDE, TALL } from './deform.js';
import { Fine } from './fine.js';
import { NATURAL } from './face/tone.js';
import { FROM, ABOVE } from './face/from.js';
import { AMONG } from './face/edge.js';

const VERT = /* glsl */`precision highp int; precision highp usampler2D; in uvec4 aI; in vec2 aUv; uniform highp sampler2D tDraw, tPose, tPrev, tPos, tOld, tNrm, tStr, tWho, tNear, tNearOld; uniform vec4 uAnchor[${SLOTS * 2}];${POINTS}
#ifdef GL_ANGLE_multi_draw
#define DRAW gl_DrawID
#else
uniform int _gl_DrawID;
#define DRAW _gl_DrawID
#endif
out vec2 vUv; out vec3 vB; out vec3 vC; out vec3 vT; out vec4 vM; flat out ivec4 vK; flat out vec4 vD, vE; flat out vec3 vL; // vC: curvature, thickness. vT: combing direction; vM and vC.z the same without a front or back (xx, yy, xy, xz and yz of its square), which blends properly between points. For cloth vT and vM hold how much it is squeezed: xx, yy, zz and xy, xz, yz, then how loose it hangs
int row, slot, base; void squeeze(ivec2 a, float P) { vec4 s = texelFetch(tStr, a, 0); vec3 X, Y; across(unoct(P), X, Y); vT += X * X * s.x + Y * Y * s.y + 2.0 * X * Y * s.z; vM += vec4(X.x * X.yz * s.x + Y.x * Y.yz * s.y + (X.x * Y.yz + Y.x * X.yz) * s.z, X.y * X.z * s.x + Y.y * Y.z * s.y + (X.y * Y.z + Y.y * X.z) * s.z, s.w); }
ivec2 near(int i) { return ivec2(i & ${WIDE - 1}, slot * ${TALL} + (i >> 8)); }
uniform float uFair[${SLOTS}];
void main() {
  vec4 d = texelFetch(tDraw, ivec2(0, DRAW), 0), e = texelFetch(tDraw, ivec2(1, DRAW), 0); row = int(d.x + 0.5); slot = int(floor(e.x + 0.5)); int who = int(d.z + 0.5); base = int(texelFetch(tWho, ivec2(0, who), 0).x + 0.5); int A = int(aI.x), B = int(aI.y); vK = ivec4(int(aI.z), who, slot, 0); vD = d; vE = e;
#ifndef SHADOW
  if (vK.x == 1 && slot >= 0 && uFair[slot] > 1.5) { gl_Position = vec4(0.0, 0.0, -9.0, 1.0); return; } // face/index.js draws this head, all of it
#endif
  vL = mod(d.w, 4.0) < 2.0 ? vec3(-1.0) : texelFetch(tDraw, ivec2(2, DRAW), 0).rgb; /* whose light the draw brings along (light.js) */ vUv = aUv; vec3 w, q, n; ivec2 a = spot(base + A); vec4 P = texelFetch(tPt, a, 0); vB = P.xyz; uvec4 b = texelFetch(tBw, a, 0); if (vK.x == 0) { int m = int(b.x & 255u); vK.w = (b.w & 4u) != 0u ? 2 : d.w >= 4.0 && (m >= ${B.thumb1L} && m <= ${B.pinky3R} || m == ${B.handL} || m == ${B.handR}) ? 1 : 0; } vC = vec3(20.0, float(b.w >> 8 & 255u), 0.0); vT = vec3(0.0); vM = vec4(0.0); if (vK.x == 1 || vK.x == 4) { vec4 r0, r1, r2; skin(tPose, row, b, r0, r1, r2); uint k = B == A ? b.w : texelFetch(tBw, spot(base + B), 0).w; vec3 t = octDec(vec2(b.w >> 16 & 255u, b.w >> 24) / 255.0 * 2.0 - 1.0), t2 = octDec(vec2(k >> 16 & 255u, k >> 24) / 255.0 * 2.0 - 1.0); t = normalize(vec3(dot(r0.xyz, t), dot(r1.xyz, t), dot(r2.xyz, t))); t2 = normalize(vec3(dot(r0.xyz, t2), dot(r1.xyz, t2), dot(r2.xyz, t2))); vT = (t + t2) * 0.5; vM = (vec4(t.xy * t.xy, t.xx * t.yz) + vec4(t2.xy * t2.xy, t2.xx * t2.yz)) * 0.5; vC.z = (t.y * t.z + t2.y * t2.z) * 0.5; }
  if (slot >= 0) { ivec2 s = near(A); w = texelFetch(tPos, s, 0).xyz; vec4 nc = texelFetch(tNrm, s, 0); n = nc.xyz; vC.x = nc.w;
#ifndef SHADOW
    if (vK.x == 0) { squeeze(s, P.w); if (B != A) { squeeze(near(B), texelFetch(tPt, spot(base + B), 0).w); vT *= 0.5; vM *= 0.5; } }
    q = texelFetch(tOld, s, 0).xyz;
#endif
    if (B != A) { ivec2 t = near(B); vec3 w1 = texelFetch(tPos, t, 0).xyz, m, g = w1 - w, b; vec4 mc = texelFetch(tNrm, t, 0); m = mc.xyz; b = (dot(g, n) * n - dot(g, m) * m) * 0.125; vC.xy = (vC.xy + vec2(mc.w, float(texelFetch(tBw, spot(base + B), 0).w >> 8 & 255u))) * 0.5; w = (w + w1) * 0.5 - b; n = normalize(n + m); vB = (vB + texelFetch(tPt, spot(base + B), 0).xyz) * 0.5;
#ifndef SHADOW
      q = (q + texelFetch(tOld, t, 0).xyz) * 0.5 - b;
#endif
    } }
  else if (slot < -1) { slot = -2 - slot; vec4 r0, r1, r2, p = vec4(P.xyz, 1.0); skin(tNear, slot, b, r0, r1, r2); w = vec3(dot(r0, p), dot(r1, p), dot(r2, p)); vec3 m = unoct(P.w); n = vec3(dot(r0.xyz, m), dot(r1.xyz, m), dot(r2.xyz, m)); // what somebody near holds, counted from the same anchor as they are
#ifndef SHADOW
    skin(tNearOld, slot, b, r0, r1, r2); q = vec3(dot(r0, p), dot(r1, p), dot(r2, p));
#endif
  }
  else { vec4 r0, r1, r2, p = vec4(P.xyz, 1.0); skin(tPose, row, b, r0, r1, r2); w = vec3(dot(r0, p), dot(r1, p), dot(r2, p)); vec3 m = unoct(P.w); n = vec3(dot(r0.xyz, m), dot(r1.xyz, m), dot(r2.xyz, m));
#ifndef SHADOW
    skin(tPrev, row, b, r0, r1, r2); q = vec3(dot(r0, p), dot(r1, p), dot(r2, p));
#endif
  }
#ifdef SHADOW
  q = w;
#endif
  if (slot >= 0) emitRel(w + relTo(uAnchor[slot].xyz), q + uAnchor[slot + ${SLOTS}].xyz, n); else emit(w, q, n);
}`;
// Static sampler choices keep all near slots in one multi-draw.
const PAIRS = CLOSE.map((_, i) => 'tBC' + i + ', tBN' + i).join(', ');
const READ = CLOSE.map((n, i) => {
  const first = CLOSE.slice(0, i).reduce((s, count) => s + count, 0);
  const test = i + 1 < CLOSE.length ? 'if (vE.y < ' + (first + n) + '.0) ' : '';
  return test + '{ vec3 h = H - vec3(0.0, 0.0, ' + (first * 2) + '.0); c = mix(c, textureGrad(tBC' + i + ', h, gx, gy).rgb, on); t = mix(t, textureGrad(tBN' + i + ', h, gx, gy).rg, on); }';
}).join(' else ');
const FRAG = /* glsl */`precision highp int; in vec2 vUv; in vec3 vB; in vec3 vC; in vec3 vT; in vec4 vM; flat in ivec4 vK; flat in vec4 vD, vE; flat in vec3 vL; uniform highp sampler2DArray tSC, tSN, ${PAIRS}, tBH, tFold; uniform float uFew; uniform highp sampler2D tWho, tPose; uniform float uFair[${SLOTS}]; // uFair: how much of the orange in their pictures the skin of those near the lens loses
${INROOM}${FROM}${NATURAL}${AMONG}
// Whoever is in a room has its light on skin, clothes and hands. vL: how much there is; below nothing outdoors.
// The one bright window (or lamp) that eyes mirror: uPane holds for each close slot where its middle is from the head and half its width, the direction along its width and half its height, and how bright it is. A window that is higher than a lamp has a bar across its middle.
uniform vec4 uPane[${SLOTS * 3}];
vec3 pane(vec3 N) {
  if (vK.z < 0) return vec3(0.0); vec4 a = uPane[vK.z * 3], b = uPane[vK.z * 3 + 1]; if (a.w <= 0.0) return vec3(0.0); vec3 V = normalize(-fromCam()), R = reflect(-V, N), U = vec3(b.x, 0.0, b.y), F = vec3(-U.z, 0.0, U.x); float o = dot(R, F), m = dot(a.xyz, F), t = m / (abs(o) < 1e-4 ? 1e-4 : o); if (t <= 0.0) return vec3(0.0);
  vec3 h = R * t - a.xyz; vec2 q = vec2(dot(h, U), h.y), s = min(fwidth(q) * 0.8, 9.0) + 0.012 * t, d = smoothstep(-s, s, vec2(a.w, b.z) - abs(q)); float bar = b.z > 0.30 ? 1.0 - 0.9 * (1.0 - smoothstep(0.018 - s.y * 0.5, 0.030 + s.y, abs(q.y))) * sat(0.06 / s.y) : 1.0;
  return uPane[vK.z * 3 + 2].rgb * (d.x * d.y * bar * min(0.18, 0.026 + 0.974 * pow(1.0 - sat(dot(N, V)), 5.0))); } // at most so much of it: from the side a whole eye beside a window was a white spot, for no lash stands before the ball here
bool indoor(vec3 c, vec3 N, float rough, float ao, float glow) { if (vL.r < 0.0) return false; inRoom(c, N, rough, vL * (fall(N, vK.z) * ao), c * glow); return true; }
bool faded(float f) { float n = fract(52.9829189 * fract(dot(gl_FragCoord.xy + 5.588238 * f, vec2(0.06711056, 0.00583715)))); return vD.y > 0.0 ? n > vD.y : n < -vD.y; }
${STUFF_GLSL}
// Hair: vT runs along the strands from root to tip; lift is how far this one stands out from those around it.
void hair(vec3 c, float lift, vec3 N, float thin, vec2 r) {
  float sleek = sat((texelFetch(tWho, ivec2(4, vK.y), 0).w - 0.32) / 0.32), ao = 1.0; vec3 X = normalize(abs(N.y) < 0.9 ? vec3(N.z, 0.0, -N.x) : vec3(0.0, -N.z, N.y)), Y = cross(N, X); mat3 M = mat3(vM.x, vM.z, vM.w, vM.z, vM.y, vC.z, vM.w, vC.z, 1.0 - vM.x - vM.y); vec3 MX = M * X, MY = M * Y; float an = 0.5 * atan(2.0 * dot(X, MY), dot(X, MX) - dot(Y, MY) + 1e-6); if (dot(X * cos(an) + Y * sin(an), vT) < 0.0) an += PI; an /= 2.0 * PI; float sf = sat(0.5 + (lift - 1.0) * 0.9 * (1.3 - sleek)); // lighter and darker strands catch the light at slightly different places
  if (indoor(c, N, 0.48, ao, 0.0)) return;
  writeX(c, N, mix(0.50, 0.30, sleek), ${FLAG.HAIR}.0, uint(floor(fract(an + 1.0) * 255.0 + r.x)) & 255u | uint(thin * 15.0 + 0.5) << 8 | uint(clamp(sat(lift * 0.5) * 15.0 + r.y, 0.0, 15.0)) << 12 | uint(sf * 255.0) << 16, ao); }
// The eyeball, from what is known of real ones: a clear dome over a flat disc of fibres. e: place on the ball, both in the eye's own axes and in units of its radius.
void eye(vec3 Ng, vec2 r, vec3 paint) {
  int s = vB.x > 0.0 ? 0 : 1, row = int(vD.x + 0.5), who = vK.y, bone = s == 0 ? ${B.eyeL} : ${B.eyeR}; vec4 w0 = texelFetch(tWho, ivec2(0, who), 0), w1 = texelFetch(tWho, ivec2(1 + s, who), 0), w3 = texelFetch(tWho, ivec2(3, who), 0), w4 = texelFetch(tWho, ivec2(4, who), 0), up = texelFetch(tWho, ivec2(5 + s * 2, who), 0), lo = texelFetch(tWho, ivec2(6 + s * 2, who), 0);
  mat3 E = mat3(normalize(texelFetch(tPose, ivec2(bone * 3, row), 0).xyz), normalize(texelFetch(tPose, ivec2(bone * 3 + 1, row), 0).xyz), normalize(texelFetch(tPose, ivec2(bone * 3 + 2, row), 0).xyz)), H = mat3(normalize(texelFetch(tPose, ivec2(${B.head * 3}, row), 0).xyz), normalize(texelFetch(tPose, ivec2(${B.head * 3 + 1}, row), 0).xyz), normalize(texelFetch(tPose, ivec2(${B.head * 3 + 2}, row), 0).xyz)); // columns: world axes seen from the bone
  vec3 e = normalize(vB - w1.xyz), V = E * normalize(-fromCam()), h = H * transpose(E) * e, S = H * uSunDir; float ri = w0.w, q = length(e.xy) / ri, front = step(0.0, e.z);
  vec3 n = normalize(vec3(e.xy * mix(1.54, 1.0, smoothstep(0.86, 1.16, q)), e.z)), v = refract(-V, n, 0.75); float deep = 0.05 + 0.20 * sat(1.0 - q * q); vec2 p = (e.xy + v.xy * deep / max(-v.z, 0.35)) / ri; float d = length(p), px = length(fwidth(e.xy)) / ri + 0.02;
  float a = atan(p.y, p.x), fine = vnoise3(vec3(cos(a) * 26.0, sin(a) * 26.0, d * 3.0 + float(who))), wide = vnoise3(vec3(cos(a) * 8.0, sin(a) * 8.0, d * 5.0 + float(who) * 3.0)), pu = w3.w * 0.92; // pupils are small in daylight
  vec3 ir = w4.rgb * (0.55 + 0.55 * wide + 0.75 * (fine - 0.35)); ir = mix(ir, ir * vec3(1.35, 1.05, 0.65) + vec3(0.012, 0.006, 0.0), smoothstep(0.30, 0.0, abs(d - pu - 0.14)) * 0.6); ir *= 1.0 - 0.72 * smoothstep(0.72, 1.02, d); vec2 l2 = (E * uSunDir).xy; ir *= 1.0 + 0.75 * clamp(-dot(p, l2), -0.6, 1.0); ir = mix(vec3(0.004), ir, smoothstep(pu - px, pu + px + 0.03, d)); // sunlight focused by the dome falls on the far side
  float white = smoothstep(1.0 - 0.09 - px, 1.0 + 0.09 + px, q); vec3 sc = mix(vec3(0.60, 0.535, 0.49), paint * 1.25, 0.45); float vein = vnoise(h.xy * vec2(7.0, 22.0) + vnoise(h.xy * 9.0) * 3.0 + float(who)); sc = mix(sc, sc * vec3(1.0, 0.62, 0.55), 0.45 * smoothstep(0.62, 0.80, vein) * smoothstep(0.35, 0.95, abs(h.x)) + 0.35 * smoothstep(0.55, 1.0, abs(h.x))); vec3 c = mix(ir, sc, max(white, 1.0 - front));
  // Lids: their edges stand about two millimetres proud of the ball and shade it from the sky and from a high sun.
  float bl = (s == 0 ? mod(vE.w, 256.0) : floor(vE.w / 256.0)) / 255.0, yl = lo.x + lo.y * h.x + lo.z * h.x * h.x, yu = mix(up.x + up.y * h.x + up.z * h.x * h.x, yl, bl), gu = max(yu - h.y, 0.0), gl = max(h.y - yl, 0.0), end = min(abs(h.x - up.w), abs(h.x - lo.w)); float ao = (1.0 - 0.78 * exp(-gu / 0.17)) * (1.0 - 0.42 * exp(-gl / 0.10)) * (1.0 - 0.45 * exp(-end / 0.16)), sh = smoothstep(-0.03, 0.05, gu - 0.17 * max(S.y, 0.0) / max(S.z, 0.25)) * smoothstep(-0.03, 0.05, end - 0.10 * abs(S.x) / max(S.z, 0.3));
  vec3 R = H * transpose(E) * reflect(-V, n); float occ = smoothstep(0.62, 0.30, R.y) * smoothstep(-0.75, -0.35, R.y) * (1.0 - 0.6 * exp(-gu / 0.10)); float wet = smoothstep(0.075, 0.02, gl) * (1.0 - white * 0.3); c = mix(c, vec3(0.42, 0.24, 0.20), wet * 0.45); n = normalize(n + vec3(0.0, 0.55, 0.15) * wet); mat3 W = transpose(E); vec3 nd = mix(W * vec3(0.0, 0.0, 1.0), W * e, max(white, 0.35));
  vec3 to = normalize(-fromCam()); float fz = (H * to).z, wide1 = smoothstep(0.15, 0.70, fz), frontal = mix(smoothstep(0.12, 0.40, fz), wide1, white); // from the side the edges of the lids and the lashes stand before an eye: it lies in their shade and mirrors no window, or it would be the brightest spot of the head
  // What one sees of it from the side is not lit by the window it looks at either, for the lids are between them, but by what comes from where one stands.
  if (vL.r >= 0.0) { vec3 N = normalize(W * n), F = normalize(mix(to, N, wide1)); inRoom(c, F, mix(0.5, 0.16, wide1), vL * (fall(F, vK.z) * ao * mix(0.38, 1.0, frontal)), pane(N) * ((1.0 - 0.8 * exp(-gu / 0.06)) * mix(1.0, 0.45, white) * frontal)); return; }
  writeX(c, normalize(W * n), mix(0.075, 0.16, white), ${FLAG.EYE}.0, pack8(normalize(nd), r) | uint(sh * 15.0 + 0.5) << 16 | uint(occ * 15.0 + 0.5) << 20, ao); }
void main() {
  if (abs(vD.y) < 0.999 && faded(uFrameNo)) discard; int kind = vK.x; float on = vE.z, nz = ign(gl_FragCoord.xy, uFrameNo); vec2 rn = vec2(nz, fract(nz * 7.31 + 0.37));
  vec3 at = uMacro.w > 0.5 ? fromCam() : vWorld, p1 = dFdx(at), p2 = dFdy(at), Ng = normalize(vN); vec2 d1 = dFdx(vUv), d2 = dFdy(vUv), gx = d1 * exp2(uMipBias), gy = d2 * exp2(uMipBias);
  if (kind == ${KIND.CARD} || kind == ${KIND.GLASS}) { vec4 h = textureGrad(tSC, vec3(vUv, uFew + float(vK.y)), gx, gy); if (on > 0.0) h = mix(h, textureGrad(tBH, vec3(vUv, vE.y), gx, gy), on); if (h.a < 0.20 + 0.55 * nz) discard; if (kind == ${KIND.GLASS}) { if (indoor(h.rgb, Ng, .08, 1.0, 0.0)) return; writeG(h.rgb, Ng, 0.08, 0.0, 0.0, 0.0, 1.0); return; } if (vK.z >= 0) h.rgb = natural(h.rgb, texelFetch(tWho, ivec2(3, vK.y), 0).rgb, min(uFair[vK.z], 1.0)); hair(h.rgb, lum(h.rgb) / max(lum(textureLod(tSC, vec3(vUv, uFew + float(vK.y)), 4.5).rgb), 1e-4), Ng, 1.0, rn); return; }
  if (!gl_FrontFacing) Ng = -Ng; if (kind == ${KIND.PROP}) { vec3 c; float r, metal, glow; stuff(int(vUv.x * 32.0), vB, fract(vD.w), vE.w, uTime, c, r, metal, glow); if (indoor(c, Ng, r, 1.0, glow)) return; writeG(c, Ng, r, metal, 0.0, glow, 1.0); return; } float side = kind == ${KIND.CLOTH} ? 0.0 : 1.0; vec3 L = vec3(vUv, float(vK.y * 2) + side), H = vec3(vUv, vE.y * 2.0 + side), c = textureGrad(tSC, L, gx, gy).rgb; vec2 t = textureGrad(tSN, L, gx, gy).rg, g = textureGrad(tSN, L + vec3(0.0, 0.0, uFew), gx, gy).rg; if (on > 0.0) { ${READ} }
  if (kind == ${KIND.EYE} && vE.x >= 0.0) { eye(Ng, rn, c); return; }
  t = t * 2.0 - 1.0; t.y = -t.y; vec3 q1 = cross(p2, Ng), q2 = cross(Ng, p1), T = q1 * d1.x + q2 * d2.x, Bt = q1 * d1.y + q2 * d2.y; float k = inversesqrt(max(dot(T, T), dot(Bt, Bt)) + 1e-20);
  // Cloth that is squeezed one way lies in folds the other way. A fold as steep as s takes up a share s * s / 4 of the length.
  if (kind == 0 && vE.x >= 0.0 && dot(abs(vT), vec3(1.0)) + dot(abs(vM.xyz), vec3(1.0)) > 0.03) { vec3 b1 = dFdx(vB), b2 = dFdy(vB), U = b1 * d2.y - b2 * d1.y, W = b2 * d1.x - b1 * d2.x; if (d1.x * d2.y < d1.y * d2.x) { U = -U; W = -W; } U = normalize(U + 1e-12); W = normalize(W + 1e-12); mat3 E = mat3(vT.x, vM.x, vM.y, vM.x, vT.y, vM.z, vM.y, vM.z, vT.z); vec3 EU = E * U, EW = E * W; float uu = dot(U, EU), ww = dot(W, EW), uw = dot(U, EW), md = (uu + ww) * 0.5; vec4 e = vec4(uu, md + uw, ww, md - uw), amp = min(1.25 * sqrt(max(-e + 0.3 * max(e.zwxy, 0.0) - 0.08, 0.0)), 0.6);
    vec2 fu = vUv * 5.0; vec4 sl = (textureGrad(tFold, vec3(fu, 0.0), gx * 5.0, gy * 5.0) - 0.5) * 5.2 * amp, hi = (textureGrad(tFold, vec3(fu, 1.0), gx * 5.0, gy * 5.0) - 0.5) * 5.2 * amp; t -= vec2(sl.x + 0.7071 * (sl.y - sl.w), sl.z + 0.7071 * (sl.y + sl.w)); c *= 1.0 + 0.30 * clamp(dot(hi, vec4(1.0)), -1.0, 0.35); t *= 1.0 / max(1.0, length(t) / 0.90); }
  vec3 N = normalize(T * k * t.x + Bt * k * t.y + Ng * sqrt(max(0.05, 1.0 - dot(t, t))));
  if (kind == ${KIND.MOUTH}) { if (indoor(c, N, .30, .36, 0.0)) return; writeG(c * 0.8, N, 0.30, 0.0, 0.0, 0.0, 0.45); return; }
  if (vK.w == 2) { bool gold = c.r > 1.5 * c.b; c = gold ? vec3(0.83, 0.56, 0.24) : vec3(0.66, 0.65, 0.62); if (indoor(c, Ng, 0.3, 1.0, 0.0)) return; writeG(c, Ng, 0.24, 1.0, 0.0, 0.0, 1.0); return; } // a ring is plain metal
  if (vK.w == 1) { float n1 = vnoise3(vB * 60.0), n2 = vnoise3(vB * 190.0); c = mix(vec3(0.29, 0.125, 0.045), vec3(0.075, 0.048, 0.030), sat(n1 * 0.9 + n2 * 0.4 - 0.25)); if (indoor(c, Ng, 0.55, 1.0, 0.0)) return; writeG(c, Ng, 0.55, 0.0, 0.0, 0.0, 1.0); return; } // gloves, as long as nobody is near enough to see their seams (fine.js)
  if (vK.z >= 0 && (g.g > 0.30 + 0.40 * nz || kind == ${KIND.FACE} && texelFetch(tWho, ivec2(0, vK.y), 0).z < 0.5 /* hair as well, or it changes its colour at the temple */)) c = natural(c, texelFetch(tWho, ivec2(3, vK.y), 0).rgb, min(uFair[vK.z], 1.0));
  if (indoor(c, N, 0.62, 1.0, 0.0)) return;
  if (g.g > 0.30 + 0.40 * nz) { writeX(c, N, side > 0.5 ? mix(0.60, 0.36, sat(g.r * 2.2)) : mix(0.66, 0.50, sat(g.r * 1.6)), ${FLAG.SKIN}.0, pack8(Ng, rn) | uint(clamp(log2(max(vC.x, 4.0) / 4.0) / 0.45 + rn.x, 0.0, 15.0)) << 16 | uint(clamp((vC.y / 6.0 - 1.6) / 1.7 + rn.y, 0.0, 15.0)) << 20, 1.0); return; }
  if (kind == ${KIND.FACE} && texelFetch(tWho, ivec2(0, vK.y), 0).z < 0.5) { hair(c, stands(among(L, lum(c), 0.0)), Ng, 0.0, rn); return; }
  vec3 m0 = textureLod(tSC, L, 5.0).rgb; float y0 = lum(m0); m0 = 0.019 * exp(-y0 / 0.035) * mix(vec3(1.0), m0 / max(y0, 0.003), 0.6); c = c * (1.0 + 0.65 * lum(m0) / max(y0, 0.006)) + 0.35 * m0; writeG(c, N, mix(0.90, 0.40, sat(g.r * 1.6)), 0.0, ${FLAG.CLOTH}.0, 0.0, 1.0); // no dyed cloth is blacker than about three percent
}`;
const SHADE = /* glsl */`precision highp int; in vec2 vUv; flat in ivec4 vK; uniform highp sampler2DArray tSC; uniform float uFew; out vec4 o; void main() { if (vK.x == ${KIND.CARD} && texture(tSC, vec3(vUv, uFew + float(vK.y))).a < 0.5) discard; o = vec4(1.0); }`;

const _m = new THREE.Matrix4(), _f = new THREE.Frustum(), _s = new THREE.Sphere();
export const DRAW = 12; // numbers per draw: pose row, share of the pixels, body, owner's number (2 more: somebody indoors, 4 more: hands in gloves) | close slot (what somebody with slot s holds: -2 - s), close pictures, how far those have come in, lids | the light they stand in, 0
// people: { row, v: library entry, x, y, z, H, face?: Float32Array of shape weights in metres, light?: [r, g, b] of the room they are in }
// Large pictures come faster while somebody waits for a still: eight helpers at once, and the graphics card packs them (pictures.js), which would show in a moving picture. When the last of those who wait has them, or it has failed, all is as before.
async function hurried(L, work) { const p = L.pic, h = L.haste ??= { n: 0, crew: 0 }; if (!h.n++) { h.crew = p.crew; p.crew = 8; } L.rush = p.rush = true; try { await work(); } finally { if (!--h.n) { L.rush = p.rush = false; p.crew = h.crew; } } }
export class FolkDraw {
  constructor(engine, L) {
    Object.assign(this, { engine, L, list: [], cap: 0, slots: Array(SLOTS).fill(null), deformer: new Deform(engine, L), dt: 0, time: 0, reach: [5.5, 13, 36, 95, 1100], fade: .14 }); const u = v => ({ value: v }), fixed = { tPt: u(L.tPt), tBw: u(L.tBw), tWho: u(L.tWho) };
    this.visitor = new THREE.Vector4(0, 0, 0, -1); // light and pose row of whoever walks through a house with the camera (app/shoulder.js)
    const detail = {};
    for (const [i, q] of L.big.groups.entries()) { detail['tBC' + i] = u(q.C); detail['tBN' + i] = u(q.N); }
    this.shared = { ...fixed, tDraw: u(null), tPose: u(null), tPrev: u(null), tPos: u(null), tOld: u(null), tNear: u(null), tNearOld: u(null), uAnchor: u(this.deformer.anchor), uPane: u(this.panes = new Float32Array(SLOTS * 12)), uFair: u(this.fair = new Float32Array(SLOTS)), uFrom: u(this.from = Float32Array.from({ length: SLOTS * 4 }, (_, i) => ABOVE[i % 4])), tNrm: u(this.deformer.nrm.textures[0]), tStr: u(this.deformer.nrm.textures[1]), tFold: u(L.folds), tSC: u(L.small.C), tSN: u(L.small.N), uFew: L.few, ...detail, tBH: u(L.big.H) }; const mat = this.mat = gMaterial({ name: 'folk', vert: VERT, frag: FRAG, shadowFrag: SHADE, side: THREE.DoubleSide, uniforms: this.shared }); mat.shadow.uniforms = { ...mat.shadow.uniforms, tDraw: u(null) }; engine.r.extensions.has('WEBGL_multi_draw'); for (const m of [mat.main, mat.shadow]) m.vertexShader = '#extension GL_ANGLE_multi_draw : enable\n' + m.vertexShader;
    this.reads = { pairs: PAIRS, read: READ }; this.fine = new Fine(this); this.mesh = {}; for (const [k, m, scene] of [['main', mat.main, engine.opaque], ['shadow', mat.shadow, engine.casters]]) { const o = new THREE.Mesh(L.geo, m); o.frustumCulled = false; o.matrixAutoUpdate = false; o.visible = false; Object.assign(o, { isBatchedMesh: true, _colorsTexture: null, _matricesTexture: null, _indirectTexture: null, _multiDrawInstances: null, _multiDrawCount: 0 }); scene.add(o); this.mesh[k] = o; }
    // Street crowds use their own atlas. Walking alone needs just the player's pose.
    this.moves = this.mesh.shadow.moves = true; this.room(1); (engine.sets ??= []).push(this);
    // The arrays survive a lost context. Release the old handles now so
    // growing the cast later never deletes them in the restored context.
    engine.r.domElement?.addEventListener('webglcontextlost', () => this.releaseTables());
  }
  releaseTables() {
    for (const t of this.tex) t.dispose();
    for (const key in this.mesh) this.mesh[key].tex.dispose();
  }
  room(n) { // space for n people
    if (n <= this.cap) return;
    // Keep the larger first allocation for films and groups. Actors can
    // join after begin(), while the current and previous poses are in use.
    const c = this.cap = Math.max(n, this.cap === 1 ? 64 : Math.ceil(this.cap * 1.6));
    if (this.tex) this.releaseTables();
    const old = this.buf; this.buf = [new Float32Array(c * ROW), new Float32Array(c * ROW)];
    if (old) this.buf.forEach((b, i) => b.set(old[i]));
    this.tex = this.buf.map(a => data2(a, COUNT * 3, c, THREE.RGBAFormat, THREE.FloatType));
    this.k ??= 0; this.out = this.buf[this.k];
    if (old) this.poseTables();
    for (const n in this.mesh) { const o = this.mesh[n]; o._multiDrawStarts = new Int32Array(c * 3); o._multiDrawCounts = new Int32Array(c * 3); o.draws = new Float32Array(c * 3 * DRAW); o.tex = data2(o.draws, DRAW / 4, c * 3, THREE.RGBAFormat, THREE.FloatType); o.material.uniforms.tDraw.value = o.tex; }
  }
  poseTables() {
    const current = this.tex[this.k], previous = this.tex[this.k ^ 1];
    this.shared.tPose.value = this.mat.main.uniforms.tPose.value = this.mat.shadow.uniforms.tPose.value = current;
    this.shared.tPrev.value = this.mat.main.uniforms.tPrev.value = previous;
  }
  begin() { this.k ^= 1; this.out = this.buf[this.k]; this.poseTables(); this.tex[this.k].needsUpdate = true; }
  fresh(row) { const o = row * ROW; this.buf[this.k ^ 1].set(this.out.subarray(o, o + ROW), o); this.tex[this.k ^ 1].needsUpdate = true; }
  // The pose of somebody as exactly as it is known: { M, o }, three rows of [R | t] for every bone from M[o] on, in metres of the city. For whatever is laid on a body that a lens may come near to.
  pose(p) { const E = exact(p, this.out); return E ? { M: E, o: 0 } : { M: this.out, o: p.row * ROW }; }
  // Nobody can see them: they keep their last pose until they come into view again.
  hold(row) { const o = row * ROW, a = this.buf[this.k ^ 1]; this.out.set(a.subarray(o, o + ROW), o); }
  // Decide who is close enough for the full treatment, keeping places stable.
  choose(cam) {
    const e = cam.position, z = 2.1445 / cam.projectionMatrix.elements[5], far = this.reach[1] * 1.16; for (const p of this.list) { p.far = Math.hypot(p.x - e.x, p.y + p.H * .55 - e.y, p.z - e.z) * z; } const want = this.list.filter(p => p.far < far * (p.slot >= 0 ? 1.1 : 1)).sort((a, b) => a.far * (a.slot >= 0 ? .9 : 1) - b.far * (b.slot >= 0 ? .9 : 1)).slice(0, SLOTS), keep = new Set(want); this.slots.forEach((p, i) => { if (p && (!keep.has(p) || p.slot !== i)) { if (p.slot === i) p.slot = -1; this.slots[i] = null; } }); this.young = []; for (const p of want) if (!(p.slot >= 0)) { const i = this.slots.indexOf(null); if (i < 0) break; this.slots[i] = p; p.slot = i; this.young.push(p); }
    this.fine.ahead(this.list); const now = performance.now() / 1000, edge = reaches(want); for (const p of this.list) p.pic = null; for (const p of want) if (p.slot >= 0) { p.pic = closeUp(this.L, p.v.k, now, p.far < WITHIN); const t = Math.max(0, Math.min(1, edge - p.far)); p.clear = t * t * (3 - 2 * t); } // nearest first
    if (want.length && want[0].far < WITHIN) this.face();
  }
  // How much of somebody's large pictures one sees: they come in with distance, and not before they are there
  sharp(p) { return p.pic ? Math.min(1, (performance.now() - p.pic.t0) / 500) * (p.clear ?? 1) : 0; }
  // Skin, eyes and hair for a lens at arm's length, once somebody is that near. lost: they did not come.
  face() { if (this.heads || !this.L.sharp) return; const come = import('./face/index.js').then(m => { this.heads = new m.Faces(this); }, e => { console.error('[sf] near faces', e); this.heads.lost = true; }); this.heads = { settle: cam => come.then(() => this.heads.come || this.heads.settle(cam)), come }; }
  // For stills: waits until everybody near the camera has their large pictures.
  // first: everybody dressed is enough, the close-up pictures may come a moment later.
  async settle(cam, first = false) { const L = this.L; await L.dressed; if (first) return; await L.sharpen(true); await hurried(L, async () => { for (let i = 0; i < 400; i++) { this.choose(cam); L.pic.flush(true); if (!L.slots.some(s => s.busy)) break; await new Promise(r => setTimeout(r, 15)); } }); for (const s of L.slots) if (s.t0 !== undefined) s.t0 = -1e6; await this.fine.settle(this.list); await this.heads?.settle(cam); }
  // Once a frame, after the poses are written and before anything is drawn (the engine calls it).
  // Map sharpening waits for the clothing uploads, even when no one is in view.
  flush() { this.L.pic.flush(); this.fine?.tidy(); if (this.list.length) this.deform(this.engine.camera); }
  deform(cam) {
    this.choose(cam); const D = this.deformer; D.frame(this.slots.filter(Boolean), this.young, this.out, this.tex[this.k], this.tex[this.k ^ 1], this.dt, this.time); this.dt = 0;
    for (const m of [this.mat.main, this.mat.shadow]) { const u = m.uniforms; u.tPos.value = D.now; u.tOld.value = D.old; u.tNear.value = D.row; u.tNearOld.value = D.rowOld; }
  }
  // What the eyes of people indoors mirror (crowd.lit), for whoever has a close slot and is nearer than six metres. Whoever rides says it in the axes of the vehicle.
  mirror() {
    const A = this.panes; A.fill(0); for (let i = 0; i < SLOTS; i++) { const p = this.slots[i], w = p?.pane, f = p ? Math.min(1, (6 - p.far) / 1.5) : 0; if (!w || p.slot !== i || !(f > 0) || !this.light(p)) continue; const [x, y, z] = w.to, l = Math.hypot(x, z) || 1, a = w.across ?? [z / l, -x / l], o = i * 12, m = p.matrix && (p.matrix.elements ?? p.matrix()?.elements), k = m ? Math.hypot(m[0], m[1], m[2]) || 1 : 1; A[o + 3] = w.half[0]; A[o + 6] = w.half[1]; for (let c = 0; c < 3; c++) A[o + 8 + c] = w.shine[c] * f;
      if (m) { for (let c = 0; c < 3; c++) A[o + c] = (m[c] * x + m[4 + c] * y + m[8 + c] * z) / k; const u = m[0] * a[0] + m[8] * a[1], v = m[2] * a[0] + m[10] * a[1], n = Math.hypot(u, v) || 1; A[o + 4] = u / n; A[o + 5] = v / n; } else { A[o] = x; A[o + 1] = y; A[o + 2] = z; A[o + 4] = a[0]; A[o + 5] = a[1]; } }
  }
  // Which way the light of a room comes from, for whoever has a close slot: as it was measured at their place (crowd.lit, face/light.js). For everybody else most of it comes from above.
  whence() { for (let i = 0; i < SLOTS; i++) { const p = this.slots[i], w = p?.slot === i && p.light && p.room?.here?.from || ABOVE; for (let c = 0; c < 4; c++) this.from[i * 4 + c] = w[c]; } }
  // The light somebody stands in, null outdoors.
  light(p) { return p.row === this.visitor.w ? this.visitor : p.light ?? null; }
  // Goes with draw i of somebody indoors.
  bring(d, i, light) { d[i + 3] += 2; if (light === this.visitor) { d[i + 8] = light.x; d[i + 9] = light.y; d[i + 10] = light.z; } else { d[i + 8] = light[0]; d[i + 9] = light[1]; d[i + 10] = light[2]; } }
  // s: finer hands (fine.js) are drawn besides, so the body leaves its own out at the levels that know how. only: nothing but those hands of its own.
  put(o, p, l, f, light = null, s = null, only = false) { const k = o._multiDrawCount++, L = p.v.lods[l], d = o.draws, i = k * DRAW, q = p.pic, n = s && L.less ? L.less[s.leaves] : 0; o._multiDrawStarts[k] = only ? L.start + (L.count - n) * 4 : L.start; o._multiDrawCounts[k] = only ? n : L.count - n; d[i] = p.row; d[i + 1] = f; d[i + 2] = p.v.k; d[i + 3] = p.row * .137 % 1 + (p.gloves ? 4 : 0); d[i + 4] = p.slot >= 0 && l < 2 ? p.slot : -1; d[i + 5] = q ? q.z : 0; d[i + 6] = this.sharp(p); d[i + 7] = p.lids ? Math.round(p.lids[0] * 255) + Math.round(p.lids[1] * 255) * 256 : 0; if (light) this.bring(d, i, light); }
  item(o, p, d, light = null) { const h = p.thing; if (!h || !(d < 70)) return; const k = o._multiDrawCount++, L = h.lods[d < 4.5 ? 0 : 1], q = o.draws, i = k * DRAW; o._multiDrawStarts[k] = L.start; o._multiDrawCounts[k] = L.count; q[i] = p.row; q[i + 1] = 1; q[i + 2] = h.k; q[i + 3] = p.row * .137 % 1; q[i + 4] = p.slot >= 0 ? -2 - p.slot : -1; q[i + 5] = q[i + 6] = 0; q[i + 7] = p.thingMode; if (light) this.bring(q, i, light); }
  cull(cam) { _m.multiplyMatrices(cam.projectionMatrix, cam.matrixWorldInverse); _f.setFromProjectionMatrix(_m, cam.coordinateSystem, cam.reversedDepth); }
  seen(p, r = 1.2) { _s.center.set(p.x, p.y + p.H * .5, p.z); _s.radius = r; return _f.intersectsSphere(_s); }
  end(o) { o.visible = o._multiDrawCount > 0; if (o.visible) o.tex.needsUpdate = true; }
  main(cam) {
    const o = this.mesh.main, E = this.reach, last = E.length - 1; o._multiDrawCount = 0; this.mirror(); this.whence(); for (let i = 0; i < SLOTS; i++) this.fair[i] = this.slots[i]?.fair ?? 0; this.fine.begin('main'); this.cull(cam); for (const p of this.list) { const d = p.far; if (!(d < E[last]) || !this.seen(p)) continue; const at = this.light(p), s = this.fine.of(p), h = s ? this.fine.share(p, s) : 0; this.item(o, p, d, at); if (this.force != null) { this.put(o, p, this.force, 1, at, s); if (s && this.force < 2) this.fine.put('main', p, s, 1, at); continue; } let l = 0; while (d > E[l]) l++; if (l === 0 && !(p.slot >= 0)) l = 1; const t = (E[l] - d) / (E[l] * this.fade), f = t < 1 ? Math.max(.001, t) : 1; this.put(o, p, l, f, at, s); if (t < 1 && l < last) this.put(o, p, l + 1, -f, at, s); if (s && l < 2) { this.fine.put('main', p, s, h < 1 ? h : l ? f : 1, at); if (h < 1) this.put(o, p, l, -h, at, s, true); } } this.end(o); // its own hands go as the finer ones come
  }
  movers(f) { for (const p of this.list) f(p.x, p.y + p.H * .5, p.z, p.H * .6); }
  // The level at which the picture shows somebody.
  level(p) { const E = this.reach; let l = 0; while (l < E.length - 1 && p.far > E[l]) l++; return l || (p.slot >= 0 ? 0 : 1); }
  // engine.shadows.fine: the maps for a picture from very near (engine/macro.js). There the shade has to come from the very surface one sees, or edges of a coarser one stand out from it as dark patches.
  shadow(cam, eye) { const o = this.mesh.shadow, fine = this.engine.shadows?.fine; o._multiDrawCount = 0; this.fine.begin('shadow'); const w = cam.right - cam.left; if (w < 700) { this.cull(cam); for (const p of this.list) { const d = Math.hypot(p.x - eye.x, p.y + p.H * .5 - eye.y, p.z - eye.z); if ((w > 100 && d > 170) || !this.seen(p)) continue; if (w < 100) this.item(o, p, fine ? p.far : d); const l = fine ? this.level(p) : w < 30 && d < 14 ? 1 : w < 100 ? 2 : 3, q = l < 2 ? this.fine.of(p) : null, s = q && this.fine.share(p, q) > .5 ? q : null; this.put(o, p, l, 1, null, s); if (s) this.fine.put('shadow', p, s, 1); } } this.end(o); }
}
