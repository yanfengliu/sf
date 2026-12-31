// Draws the butterflies: wings that turn about their hinges, bend and are swept, with a picture that tells how many scales of each colour lie in a place (./shape.js); body, feelers and legs in two postures.
//   const d = await openButterflies(engine, got)     got: { mesh, pictures }, built by ../build.worker.js
//   d.draw([{ fade, now, was }])                      now and was: { C, A, air, W } this moment and one picture ago, see ./flight.js
import * as THREE from 'three';
import { FLAG, gMaterial } from '../../../../../engine/materials.js';
import { compiled } from '../../../../../engine/common.js';
import { Flock, body, placed } from '../flock.js';
import { FRAME, HINGE, PIC, SPAN } from './shape.js';
import { SIZE } from './flight.js';

const v = (...a) => `vec${a.length}(${a.map(x => (+x).toFixed(4)).join(', ')})`, SHARE = (SPAN * SIZE / 1000).toFixed(6);
const VERT = /* glsl */`
in vec4 aP, aQ, aN, aM, aC, iC, iY, iZ, iW, jC, jY, jZ, jW; uniform mat4 uClip, uNow, uWas; uniform vec3 uAt; out vec3 vTint, vAt, vThere, vSpan; out vec2 vPlane; out float vShow; flat out float vPart, vHalf;
// q: a place in the plane of a wing, x outwards and y forwards; W: how far fore and hind wing are raised, how far the tip lags, how far it is swept
vec3 wing(vec2 q, vec4 W, float hind, float s, out vec3 n, out vec3 along) {
  float r = clamp(length(q) / ${(34 / SPAN).toFixed(4)}, 0.0, 1.2), up = mix(W.x, W.y, hind) + W.z * r * r, w = W.w * (1.0 - 0.6 * hind), c = cos(w), e = sin(w); vec2 p = vec2(q.x * c - q.y * e, q.x * e + q.y * c); float chord = 0.07 * (hind > 0.5 ? 1.0 : -0.4) * W.z;
  vec3 hinge = mix(${v(...HINGE.fore.map(x => x / SPAN))}, ${v(...HINGE.hind.map(x => x / SPAN))}, hind), a = vec3(cos(up), sin(up), 0.0), b = vec3(0.0, chord, -1.0), o = hinge + a * p.x + b * p.y + vec3(-a.y, a.x, 0.0) * 0.035 * r * (1.0 - r) * (1.0 - 0.4 * hind); // slightly arched
  n = normalize(cross(b, a)); if (n.x * -a.y + n.y * a.x < 0.0) n = -n; along = a; vec3 m = vec3(s, 1.0, 1.0); n *= m; along *= m; return o * m;
}
void main() {
  float part = floor(aP.w * 4.0 + 0.5), hind = part - 1.0, s = aQ.w < 0.0 ? -1.0 : 1.0; vec3 q, w, n, m, t = vec3(0.0), t2;
  if (part > 0.5) { q = wing(aP.xy, iW, hind, s, n, t); w = wing(aP.xy, jW, hind, s, m, t2); } else { q = mix(aP.xyz, aQ.xyz, iY.w); w = mix(aP.xyz, aQ.xyz, jY.w); n = normalize(mix(aN.xyz, aM.xyz, iY.w)); }
  vec3 X = cross(iY.xyz, iZ.xyz), p = iC.xyz + (X * q.x + iY.xyz * q.y + iZ.xyz * q.z) * ${SHARE}, was = jC.xyz + (cross(jY.xyz, jZ.xyz) * w.x + jY.xyz * w.y + jZ.xyz * w.z) * ${SHARE};
  vTint = aC.rgb * aC.rgb; vAt = q * ${SPAN}.0; vPlane = aP.xy * ${SPAN}.0; vPart = part; vHalf = s; vShow = iC.w; vThere = p; vSpan = X * t.x + iY.xyz * t.y + iZ.xyz * t.z;
#ifdef SHADOW
  p -= toLight(uAt + p) * 0.002; /* a little below itself, or a wing would lie in its own shade */
#else
  vWorld = uAt + p; vN = X * n.x + iY.xyz * n.y + iZ.xyz * n.z; vCur = uNow * vec4(p, 1.0); vPrv = uWas * vec4(was, 1.0);
#endif
  gl_Position = uClip * vec4(p, 1.0);
}`;
const FRAG = /* glsl */`
in vec3 vTint, vAt, vThere, vSpan; in vec2 vPlane; in float vShow; flat in float vPart, vHalf; uniform vec3 uEye; uniform highp sampler2DArray tWings;
float dn(float f) { return fract(52.9829189 * fract(dot(gl_FragCoord.xy + 5.588238 * f, vec2(0.06711056, 0.00583715)))); }
float h2(vec2 p) { vec3 q = fract(vec3(p.xyx) * 0.1031); q += dot(q, q.yzx + 33.33); return fract((q.x + q.y) * q.z); }
const vec3 YELLOW = vec3(0.80, 0.585, 0.150), CREAM = vec3(0.79, 0.690, 0.400), BLUE = vec3(0.105, 0.200, 0.530), ORANGE = vec3(0.800, 0.235, 0.028), DARK = vec3(0.020, 0.0145, 0.0110);
void main() {
  if (dn(uFrameNo) >= vShow) discard; vec3 V = normalize(uEye - vThere), N = normalize(vN); float front = gl_FrontFacing ? 1.0 : 0.0;
  if (vPart < 0.5) { if (dot(N, V) < 0.0) N = -N; vec3 q = vAt; float px = length(fwidth(q)), f = h2(floor(vec2(atan(q.x, q.y) * 9.0, q.z * 3.0))) - 0.5, chest = smoothstep(3.6, 2.6, abs(q.z + 0.2)); writeG(vTint * (1.0 + (0.5 + 0.5 * chest) * f * (1.0 - smoothstep(0.1, 0.5, px))), N, mix(0.62, 0.92, chest), 0.0, 0.0, 0.0, clamp(0.72 + 0.16 * q.y, 0.35, 1.0)); return; }
  // which side one sees: the normal of the shape points to the upper one
  float below = dot(N, V) < 0.0 ? 1.0 : 0.0; if (below > 0.5) N = -N; float hind = vPart - 1.0, layer = hind * 2.0 + below; vec4 F = hind > 0.5 ? ${v(...FRAME.hind)} : ${v(...FRAME.fore)};
  vec2 uv = (vPlane - F.xy) / F.zw, dx = dFdx(uv), dy = dFdy(uv); float px = max(length(dFdx(vPlane)), length(dFdy(vPlane))); vec4 T = textureGrad(tWings, vec3(uv, layer), dx, dy), O = textureGrad(tWings, vec3(uv, hind * 2.0 + 1.0 - below), dx, dy); vec3 pale = below > 0.5 ? CREAM : YELLOW;
  float black = max(0.0, 1.0 - T.r - T.g - T.b), near = 1.0 - smoothstep(0.045, 0.13, px); vec3 c = pale * T.r + BLUE * T.g + ORANGE * T.b + DARK * black, G = vec3(0.0);
  if (near > 0.0) { // scales: rows like tiles on a roof, a tenth of a millimetre wide and twice as long, each of one colour and tilted a little by itself
    float a = hind > 0.5 ? -0.95 : 0.45; vec2 e = vec2(cos(a), sin(a)), g = vec2(dot(vPlane, e), dot(vPlane, vec2(-e.y, e.x))).yx / vec2(0.105, 0.19); float row = floor(g.y); g.x += 0.5 * mod(row, 2.0) + 0.35 * h2(vec2(row, 3.0)); vec2 k = vec2(floor(g.x), row), j = g - k; float r = h2(k + 17.0 * layer), r2 = h2(k + 91.0);
    vec2 mid = (vec2(k.x + 0.5 - 0.5 * mod(row, 2.0) - 0.35 * h2(vec2(row, 3.0)), row + 0.5) * vec2(0.105, 0.19)).yx, at = e * mid.x + vec2(-e.y, e.x) * mid.y; vec4 S = textureLod(tWings, vec3((at - F.xy) / F.zw, layer), 0.0); vec3 one = r < S.r ? pale : r < S.r + S.g ? BLUE * 1.25 : r < S.r + S.g + S.b ? ORANGE : DARK;
    float round_ = abs(j.x - 0.5) * 2.0, end = smoothstep(0.62, 1.0, j.y + 0.25 * round_ * round_), edge = smoothstep(0.75, 1.0, round_); c = mix(c, one * (0.82 + 0.36 * r2) * (1.0 - 0.35 * end) * (1.0 - 0.18 * edge), near); G = (vec3(r - 0.5, r2 - 0.5, 0.0) * 0.16) * near; }
  float vein = T.a; c = mix(c, DARK, 0.92 * vein); float ridge = clamp((textureGrad(tWings, vec3(uv + vec2(0.0, 0.0035), layer), dx, dy).a - textureGrad(tWings, vec3(uv - vec2(0.0, 0.0035), layer), dx, dy).a) * 0.45, -0.4, 0.4); vec3 S = normalize(vSpan), B = normalize(cross(N, S)); N = normalize(N + B * (ridge + G.x) + S * G.y);
  // the light that comes through: yellow scales let a third of it pass, black ones nothing
  float sun = dot(N, uSunDir), thin = min(T.r + 0.6 * T.b, O.r + 0.6 * O.b) * (1.0 - vein); if (sun < 0.0) {
    vec3 dir = -V, M = -N; float nl = -sun, d = dot(M, dir), dim = max(nl, 0.0); if (d < 0.33) M = normalize(M - dir * d) * 0.944 + dir * 0.33; float m = dot(M, uSunDir); if (m < 0.2) { M = normalize(M + uSunDir * (0.2 - m)); m = max(dot(M, uSunDir), 0.12); }
    writeG(min(mix(c * 0.06, pale * pale * vec3(0.62, 0.60, 0.50), thin) * (0.12 + 0.88 * dim) / m, vec3(0.93)), M, 0.8, 0.0, ${FLAG.SHADED}.0, 1.0, 1.0); return; }
  float back = dot(N, V); if (back < 0.12) N = normalize(N + V * (0.12 - back)); writeG(c, N, mix(0.90, 0.80, black), 0.0, ${FLAG.SHADED}.0, 1.0, 0.94);
}`;

// Yellow and orange scales let a third of the light through
const SHADE = /* glsl */`in vec2 vPlane; in float vShow; flat in float vPart; uniform float uFrameNo; uniform highp sampler2DArray tWings; out vec4 o;
void main() { float h = hash12(gl_FragCoord.xy + 13.7 * mod(uFrameNo, 61.0)); if (h >= vShow) discard; if (vPart > 0.5) { float hind = vPart - 1.0; vec4 F = hind > 0.5 ? ${v(...FRAME.hind)} : ${v(...FRAME.fore)}, T = textureLod(tWings, vec3((vPlane - F.xy) / F.zw, hind * 2.0), 2.0); if (h < 0.33 * (T.r + 0.6 * T.b) * (1.0 - T.a)) discard; } o = vec4(1.0); }`;

class Butterflies {
  async open(engine, { mesh: s, pictures }) {
    const t = this.tex = new THREE.DataArrayTexture(pictures, PIC.w, PIC.h, 4); t.format = THREE.RGBAFormat; t.type = THREE.UnsignedByteType; t.minFilter = THREE.LinearMipmapLinearFilter; t.magFilter = THREE.LinearFilter; t.generateMipmaps = true; t.anisotropy = 8; t.needsUpdate = true;
    const uniforms = { ...placed(), tWings: { value: t } }, { main: mat, shadow: shade } = gMaterial({ name: 'butterfly', vert: VERT, frag: FRAG, shadowFrag: SHADE, uniforms, side: THREE.DoubleSide }), ready = compiled(engine.r, mat, shade); engine.r.initTexture(t);
    this.all = await new Flock(engine, { name: 'butterfly', most: 4, rows: ['iC', 'iY', 'iZ', 'iW', 'jC', 'jY', 'jZ', 'jW'], mat, shade, uniforms }).open({ attributes: { aP: [s.P, 4, true], aQ: [s.Q, 4, true], aN: [s.N, 4, true], aM: [s.M, 4, true], aC: [s.C, 4, true] }, index: s.I }); await ready; return this;
  }
  draw(list) { this.all.draw(list, (D, i, b, O) => { for (const q of [b.now, b.was]) { body(D, i, q, O, b.fade, q.air, 0); D.set(q.W, i + 12); i += 16; } }); }
  casts(near) { this.all.casts(near); }
  hide() { this.all.hide(); }
}
export const openButterflies = (engine, got) => new Butterflies().open(engine, got);
