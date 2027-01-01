// The outside of a vehicle for a lens at arm's length: paint under clear varnish, black gloss, chrome and panes that mirror the street they stand in (around.js), dust above the sills, scratches of parking, wiped screens.
//   const S = shellOf(engine, around, { axles: [z, z], dust, seed })    ->  { mat, coat, pane } for a Part: mat goes to the G-buffer, coat is the varnish drawn over it once it is lit, pane the glass. wheel: the material of a wheel, stand: see there
// Varnish and paint are two things. The colour lies below and is lit like any other matt surface; the varnish above mirrors a twenty-fifth of what is straight ahead of it and nearly all of what is seen at a flat angle, and lets through the rest. Without pictures of the surroundings (around.on(false)) the paint has the finish of the city's cars and the varnish is not drawn.
import * as THREE from 'three';
import { gMaterial, FLAG, frame } from '../../../engine/materials.js';
import { COMMON, SHLIGHT, GAIN } from '../../../engine/common.js';
import { VIEW } from '../../../engine/renderer.js';
import { SKY_SAMPLE, AERIAL } from '../../../engine/sky.js';
import { FINE } from '../../../engine/macro.js';
import { KIND } from '../../kit.js';
import { decalTexture } from '../../decals.js';
import { MIRRORED } from './around.js';

const VERT = /* glsl */`
in vec3 position; in vec4 normal; in vec4 aCol; in vec4 aMat; in vec3 aUv; uniform mat4 uPrevModel, modelViewMatrix; uniform vec4 uTint;
#ifndef SHADOW
out vec4 vCol; flat out vec4 vMat; out vec3 vUv, vObj, vObjN;
#endif
flat out float vFade;
#ifdef WHEEL
uniform vec4 uStand; uniform vec3 uTyre; // what is up in the city and how far the road presses the tyre in; radius of the tyre, of the rim, half the width
// How far the wall of the tyre stands out beside the place it rests on, and where a place of it goes under the load. p: in the wheel's own metres, u: up, seen from the wheel
float belly(vec3 p, vec3 u) { float r = length(p.yz); return r < uTyre.y ? 0.0 : 0.75 * uStand.w * smoothstep(0.76, 0.985, -dot(p.yz, u.yz) / r) * sin(3.1416 * pow(min((r - uTyre.y) / (uTyre.x - uTyre.y), 1.0), 0.85)); }
vec3 pressed(vec3 p, mat3 M, inout vec3 n) { vec3 u = uStand.xyz * M; float r = length(p.yz); if (r <= uTyre.y) return p; float b = belly(p, u), s = sign(p.x) * smoothstep(0.45, 0.85, abs(p.x) / uTyre.z), e = 0.004; n = normalize(n - vec3(0.0, belly(p + vec3(0.0, e, 0.0), u) - b, belly(p + vec3(0.0, 0.0, e), u) - b) / e * abs(n.x) * abs(s)); return p + vec3(s * b, 0.0, 0.0) + u * max(0.0, uStand.w - uTyre.x * (1.0 + dot(p.yz, u.yz) / r)) * pow(min((r - uTyre.y) / (uTyre.x - uTyre.y), 1.0), 1.3); }
#endif
void main() { vFade = uTint.a; vec3 p = position, q = position, n = normal.xyz;
#ifdef WHEEL
  q = pressed(position, mat3(uPrevModel), n); n = normal.xyz; p = pressed(position, mat3(modelMatrix), n);
#endif
  emitRel(mat3(modelMatrix) * p + relTo(modelMatrix[3].xyz), (uPrevModel * vec4(q, 1.0)).xyz, normalize(mat3(modelMatrix) * n)); gl_Position = projectionMatrix * modelViewMatrix * vec4(p, 1.0);
#ifndef SHADOW
  vCol = aCol; vMat = aMat; vUv = aUv; vObj = position; vObjN = normal.xyz; if (aUv.z > 0.25) { float k = floor(hash12(uTint.rg * 91.7 + uTint.b * 13.1) * 32.0); vUv.xy += vec2(mod(k, 8.0), -floor(k / 8.0)) * vec2(192.0, 96.0) / 4096.0; } // a licence plate: one of 32, as in ../../assets.js
#endif
}`;
const FADED = /* glsl */`bool faded(float a, float f) { float n = fract(52.9829189 * fract(dot(gl_FragCoord.xy + 5.588238 * f, vec2(0.06711056, 0.00583715)))); return a > 0.0 ? n > a : n < -a; }
vec3 lin(vec3 c) { return c * (c * (c * 0.305306011 + 0.682171111) + 0.012522878); }
// How a surface of the kit mirrors: 1 varnish, 2 an opaque pane, 3 chrome, 4 smooth plastic, 0 not
int shineOf(vec4 m) { int k = int(m.z + 0.5); return k == ${KIND.PAINT} ? 1 : k == ${KIND.GLASS} ? 2 : m.y > 200.0 && m.x < 64.0 ? 3 : k == ${KIND.PLAIN} && m.x < 80.0 ? 4 : 0; }
`;
// What a car has picked up. Everything is worked out from the place on the car, in metres.
const WORN = /* glsl */`uniform vec4 uGrime; // how much dust, z of the front wheels, of the rear ones, a number of its own
float seen(float size, float px) { return 1.0 - smoothstep(size * 0.3, size, px); }
const vec4 SCAR[6] = vec4[6](vec4(0.985, 0.655, 0.115, 0.05), vec4(1.06, 0.617, 0.060, 0.09), vec4(-1.80, 0.475, 0.060, -0.10), vec4(1.93, 0.520, 0.100, 0.07), vec4(1.86, 0.462, 0.055, 0.12), vec4(0.40, 0.742, 0.050, -0.30)); // z, y, half its length, how it slopes
const vec4 DEEP[6] = vec4[6](vec4(0.0075, 0.22, -1.0, 3.1), vec4(0.0060, 0.08, -1.0, 7.7), vec4(0.0062, 0.36, -1.0, 1.3), vec4(0.0080, 0.48, 1.0, 5.9), vec4(0.0060, 0.30, 1.0, 9.1), vec4(0.0012, 0.55, -1.0, 2.2)); // half its width, how much of it goes down to the primer, side, a number of its own
// x: how much of the spot dust covers, y: how much of the paint is gone, z: fine scratches in the varnish
vec3 grime(vec3 o, vec3 n, float px) {
  float up = sat(n.y), s = uGrime.w, flank = smoothstep(0.35, 0.75, abs(n.x)); vec2 p = up > 0.7 ? o.xz : mix(o.xy, o.zy, step(0.5, flank)); float a = vnoise(p * 2.3 + s), run = vnoise(vec2(p.x * 38.0 + s, p.y * 3.1)) * 0.6 + vnoise(vec2(p.x * 115.0, p.y * 7.0 + s)) * 0.4, low = smoothstep(0.80, 0.22, o.y);
  float d = 0.018 + 0.05 * up * (0.4 + a) + 0.045 * smoothstep(0.75, 0.97, n.y) * (0.35 + run) + low * low * (0.07 + 0.12 * a + 0.16 * low * low) * (0.78 + 0.42 * run) * (1.0 - up); for (int i = 0; i < 2; i++) { float k = o.z - (i == 0 ? uGrime.y : uGrime.z); d += 0.34 * smoothstep(0.30, 0.42, k) * smoothstep(1.05, 0.45, k) * smoothstep(0.62, 0.22, o.y) * (0.45 + 0.9 * vnoise(p * vec2(17.0, 23.0))) * flank; } d *= uGrime.x;
  for (int i = 0; i < 2; i++) { float c = i == 0 ? 0.0066 : 0.0021; vec2 g = p / c + float(i) * 13.7, f = floor(g), r = hash22(f + s); float h = hash12(f + 3.3), w = 0.06 + 0.24 * h * h * h; d += seen(c * 0.45, px) * step(1.0 - 1.1 * d, hash12(f + 8.1)) * (0.20 + 0.35 * r.x) * (0.2 + 0.8 * low) * (1.0 - smoothstep(w * 0.5, w, length((g - f - 0.3 - 0.4 * r) * vec2(1.0, 0.8 + 0.4 * r.y)))); } // splashes and grains, thickest where there is most
  float gone = 0.0, fine = 0.0; for (int i = 0; i < 6; i++) { vec4 S = SCAR[i], D = DEEP[i]; if (D.z * o.x < 0.5) continue; vec2 q = vec2(o.z - S.x, o.y - S.y); float c = cos(S.w), e = sin(S.w); q = vec2(c * q.x + e * q.y, c * q.y - e * q.x); float u = q.x / S.z, w = q.y / D.x; if (abs(u) > 1.25 || abs(w) > 1.6) continue;
    float hair = vnoise(vec2(q.y / 0.00055 + D.w * 31.0, u * 2.6 + D.w)), rough = vnoise(vec2(q.y / 0.0021 + D.w * 7.0, u * 4.1)), k = (1.0 - smoothstep(0.55, 1.15, abs(u) + 0.35 * (rough - 0.5))) * (1.0 - smoothstep(0.5, 1.3, abs(w) + 0.5 * (rough - 0.5))); if (D.x < 0.002) { gone = max(gone, (1.0 - smoothstep(0.4, 1.0, abs(w))) * step(abs(u), 1.0) * D.y); continue; }
    fine = max(fine, k * mix(0.45, smoothstep(0.42, 0.70, hair), seen(0.0010, px))); gone = max(gone, k * smoothstep(1.02 - D.y * 0.62, 1.10 - D.y * 0.62, 0.62 * rough + 0.38 * hair + 0.10)); }
  return vec3(sat(d), gone, fine); }
`;
// The same of a wheel: dust of the road on the tyre, thickest at its foot and in the grooves, dust of the brakes on the rim.
const TROD = /* glsl */`uniform vec3 uTyre;
vec3 grime(vec3 o, vec3 n, float px) { float r = length(o.yz), a = atan(o.z, o.y), s = uGrime.w, k = sat((r - uTyre.y) / (uTyre.x - uTyre.y)), n1 = vnoise(vec2(a * 5.0 + s, r * 30.0)), n2 = vnoise(vec2(a * 46.0, r * 210.0 + s)), n3 = vnoise(vec2(a * 19.0 + s, r * 60.0));
  if (r < uTyre.y + 0.006) return vec3(sat((0.05 + 0.10 * n1 + 0.10 * smoothstep(0.30, 0.0, n.x) + 0.12 * smoothstep(0.10, 0.05, r) * n3) * uGrime.x), 0.0, 0.0); return vec3(sat((0.07 + 0.11 * n1 + 0.07 * n2 + 0.13 * smoothstep(0.16, 0.0, k) + 0.10 * smoothstep(0.80, 0.97, k) * n3) * uGrime.x), 0.0, 0.0); }
// How deep in shade a place of the tread or the wall lies: blocks with slanted cuts, two fine rings, ribs below the shoulder
float carved(vec3 o, float px) { float r = length(o.yz), a = atan(o.z, o.y), x = o.x / uTyre.z, ax = abs(x), d = 1.0; if (r > uTyre.x - 0.0125 && ax < 0.93) { float t = a * uTyre.x / 0.0245 + (ax > 0.56 ? 0.75 * sign(x) + 0.55 * x : ax > 0.19 ? 1.9 * x : 0.0), f = abs(fract(t) - 0.5), w = 0.0008 / 0.0245; if (ax > 0.19) d *= mix(1.0, smoothstep(w, w * 2.2, f), 0.75 * seen(0.0030, px)); d *= mix(1.0, 0.55, smoothstep(uTyre.x - 0.002, uTyre.x - 0.007, r)); } else if (r > uTyre.y + 0.004) { float k = (r - uTyre.y) / (uTyre.x - uTyre.y); for (int i = 0; i < 3; i++) d *= 1.0 - 0.45 * seen(0.0016, px) * (1.0 - smoothstep(0.0004, 0.0009, abs(k - vec3(0.20, 0.235, 0.80)[i]) * (uTyre.x - uTyre.y))); d *= 1.0 - 0.30 * seen(0.0022, px) * smoothstep(0.81, 0.83, k) * smoothstep(0.93, 0.91, k) * smoothstep(0.25, 0.45, abs(fract(a * 72.0) - 0.5)); } return d; }
`;
const DUST = 'vec3(0.300, 0.262, 0.212)';
const HULL = /* glsl */`uniform mat4 modelMatrix;
// Which way the car as a whole looks at a place: its sides, its roof, its ends. An edge in a gap on the side away from the sun may well face the sun; no map of the shade is fine enough to know that the door is before it. And what such an edge mirrors, seen along it, is the other side of the gap and not the sky.
vec3 hull(vec3 o) { return normalize(vec3(o.x / 0.757, (o.y - 0.78) / 0.548, o.z / 4.41)); } // an egg 1.74 m wide, 1.48 high and 4.2 long
float rolled(vec3 n, float px) { return smoothstep(60.0, 160.0, max(length(dFdx(n)), length(dFdy(n))) / max(px, 1e-5)); } // 1 where it turns within a centimetre
`;

const FRAG = FADED + '#ifdef WHEEL\n' + 'uniform vec4 uGrime; float seen(float size, float px) { return 1.0 - smoothstep(size * 0.3, size, px); }\n' + TROD + '#else\n' + WORN + HULL + '#endif\n' + /* glsl */`
in vec4 vCol; flat in vec4 vMat; in vec3 vUv, vObj, vObjN; flat in float vFade; uniform sampler2D tDecal; uniform vec4 uTint, uRound;
void main() {
  if (vFade < 0.999 && faded(vFade, uFrameNo)) discard;
  int kind = int(vMat.z + 0.5), shine = shineOf(vMat); float rough = vMat.x / 255.0, metal = vMat.y / 255.0, aux = vMat.w / 255.0, flag = 0.0, oaux = 0.0, ao = 1.0, px = max(length(dFdx(vObj)), length(dFdy(vObj))); bool coat = uRound.x > 0.5; vec3 N = normalize(vN), n = normalize(vObjN), dn = abs(dFdx(n)) + abs(dFdy(n)); if (!gl_FrontFacing) { N = -N; n = -n; }
  vec3 c = lin(mix(vCol.rgb, uTint.rgb, vCol.a)); if (vUv.z > -0.5) { vec4 t = texture(tDecal, vUv.xy, uMipBias); c = mix(c, t.rgb, t.a); } vec3 g = grime(vObj, n, px); float n1 = vnoise3(vObj * 5.1 + uGrime.w), dark = 1.0 - smoothstep(0.02, 0.06, lum(c));
#ifdef WHEEL
  if (kind == ${KIND.PAINT}) rough = 0.40; else if (kind == ${KIND.RUBBER} || length(vObj.yz) > uTyre.y + 0.006) { c = vec3(0.0165, 0.0158, 0.0150) * (0.9 + 0.2 * n1); rough = 0.86; ao = carved(vObj, px); }
#else
  if (kind == ${KIND.PAINT}) { bool body = vCol.a > 0.5; if (body) { float open = sat((vCol.a - 0.5) * 2.0); c = lin(uTint.rgb) * (0.35 + 0.65 * open); ao = 0.10 + 0.90 * open * open; } c *= 0.985 + 0.03 * n1; rough = body ? 0.42 : coat ? 0.60 : 0.42; if (body) { c = mix(c, c * 1.12 + 0.012, g.z * 0.8); c = mix(c, mix(vec3(0.33, 0.33, 0.32), vec3(0.055, 0.052, 0.050), step(vObj.y, 0.56) * step(1.55, abs(vObj.z))), g.y); /* the bumpers are plastic, the doors have a grey primer */ } metal *= (1.0 - g.y) * (1.0 - g.x); flag = coat ? ${FLAG.DEFAULT}.0 : ${FLAG.PAINT}.0; }
  else if (kind == ${KIND.GLASS}) { flag = coat ? ${FLAG.DEFAULT}.0 : ${FLAG.GLASS}.0; rough = coat ? 0.6 : 0.04; }
  else if (kind == ${KIND.RUBBER}) { c *= vec3(1.10, 1.0, 0.88) * (0.85 + 0.35 * n1); rough = 0.88; g.x = max(g.x, 0.02 + 0.04 * n1); }
  else if (kind == ${KIND.LIGHT}) { oaux = aux * 24.0; rough = 0.3; }
  else if (kind == ${KIND.INTERIOR}) ao = 0.24;
  else { c *= 0.95 + 0.10 * n1; if (metal < 0.5) { c *= mix(vec3(1.0), vec3(1.10, 1.0, 0.88), dark); rough = sat(rough + 0.10 * (n1 - 0.5)); g.x = max(g.x, dark * (0.015 + 0.03 * n1)); } } // black plastic outdoors is grey and rather warm: the sky makes it blue enough
#endif
  if (shine == 3 && coat) { c = vec3(0.01); metal = 0.0; rough = 0.8; } // the coat draws all of it
  if (kind != ${KIND.INTERIOR}) { c = mix(c, ${DUST}, g.x); rough = mix(rough, 0.92, g.x); }
  { float al = rough * rough; rough = sqrt(sqrt(min(1.0, al * al + 0.5 * dot(dn, dn)))); } // a rolled edge narrower than a point of the picture faces every way at once: without this the sun makes a chain of beads of it
#ifndef WHEEL
  if (coat && flag == 0.0 && kind != ${KIND.LIGHT}) { float roll = rolled(n, px), sun = 1.0 - roll * (1.0 - smoothstep(0.0, 0.25, dot(mat3(modelMatrix) * hull(vObj), uSunDir))); if (sun < 0.98) { flag = ${FLAG.SHADED}.0; oaux = sun; } } // the rolled edges of doors and roof on the side away from the sun: what the map of the shade lets through there are single points, a dotted line along every gap
#endif
  writeG(c, N, rough, metal, flag, oaux, ao);
}`;

// ---- what is drawn over the lit picture
const OVER = /* glsl */`precision highp float; in vec3 position; in vec4 normal; in vec4 aCol; in vec4 aMat; uniform mat4 projectionMatrix, modelMatrix, modelViewMatrix; uniform vec4 uTint, uRound; out vec3 vW, vN, vObj, vObjN; out vec4 vCol; flat out vec4 vMat; flat out float vFade;
void main() { vW = (modelMatrix * vec4(position, 1.0)).xyz; vN = mat3(modelMatrix) * normal.xyz; vObj = position; vObjN = normal.xyz; vCol = aCol; vMat = aMat; vFade = uTint.a; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
#ifdef COAT
  if (uRound.x < 0.5) gl_Position = vec4(2.0, 2.0, 2.0, 1.0); // no pictures of the surroundings, no coat. What does not mirror is left out point by point, never corner by corner: where varnish meets rubber a triangle has corners of both, and with one of them thrown out of the picture it is a ramp up to the lens, which shows as a row of white points on whatever stands before it
#endif
}`;
export const LIT = COMMON + VIEW + SKY_SAMPLE + AERIAL + FINE + SHLIGHT + GAIN + FADED + MIRRORED + /* glsl */`in vec3 vW, vN, vObj, vObjN; in vec4 vCol; flat in vec4 vMat; flat in float vFade; out vec4 o; uniform vec4 uMacro, uTint; uniform mat3 uRay; uniform float uFrameNo; uniform sampler2D tEnv;
// The sun in varnish or glass: its disc, as wide as it is, and wider where the surface bends within a point of the picture; round it the haze of the fine scratches that every washed car has
float sunIn(vec3 N, vec3 V, float a, float haze) { vec3 H = normalize(V + uSun), x = cross(N, H); float s = dot(x, x), a2 = a * a, d = s + a2 * (1.0 - s), h2 = 0.0036, e = s + h2 * (1.0 - s), lh = sat(dot(H, uSun)); return dot(N, uSun) <= 0.0 ? 0.0 : min(mix(a2 / (PI * d * d), h2 / (PI * e * e), haze) * 0.25 / max(lh * lh, 0.1) * sat(dot(N, uSun) * 20.0), 9000.0); }
// Without pictures of the surroundings: the sky alone
vec3 skyIn(vec3 R) { vec3 r = textureLod(tEnv, vec2(atan(R.z, R.x) / (2.0 * PI), asin(clamp(abs(R.y) * 0.9 + 0.02, 0.0, 1.0)) / PI + 0.5), 1.0).rgb; return R.y < 0.05 ? r * mix(0.25, 1.0, sat(R.y * 8.0 + 0.6)) : r; }
vec3 bumps(vec3 q) { const float e = 0.35; float h = vnoise3(q); return vec3(vnoise3(q + vec3(e, 0.0, 0.0)), vnoise3(q + vec3(0.0, e, 0.0)), vnoise3(q + vec3(0.0, 0.0, e))) - h; }
// How much more a face mirrors when it is seen along: 0 from the front, 1 along it. bend: how far the mirrored ray turns from one point of the picture to the next, squared. Where that is much it is the mean over the turn, or a rolled edge would catch a spark in one point and none in the next.
float graze(float nv, float bend) { float t = 0.25 * sqrt(bend), a = max(nv - t, 0.0), b = min(nv + t, 1.0) + 0.002, p = 1.0 - a, q = max(1.0 - b, 0.0); p *= p * p; q *= q * q; return (p * p - q * q) / (6.0 * (b - a)); }
vec3 wayTo() { return uMacro.w > 0.5 ? uRay * vec3(gl_FragCoord.xy, 1.0) / gl_FragCoord.w : vW - uCam; }
`;
const COAT = WORN + HULL + /* glsl */`void main() {
  int shine = shineOf(vMat); if (shine == 0) discard; float d = texelFetch(tDepth, ivec2(gl_FragCoord.xy), 0).r; if (abs(d - gl_FragCoord.z) > gl_FragCoord.z * 5e-4 || (vFade < 0.999 && faded(vFade, uFrameNo))) discard;
  vec3 v = wayTo(), vx = dFdx(v), vy = dFdy(v), n = normalize(vObjN); float dist = length(v), px = max(length(vx), length(vy)), side = gl_FrontFacing ? 1.0 : -1.0; vec3 V = -v / dist, whole = mat3(modelMatrix) * hull(vObj); float roll = rolled(n, px), thin = 1.0 - 0.85 * roll * smoothstep(0.0005, 0.0013, px); /* an edge narrower than a point of the picture is hit by some of its samples and missed by others: as bright as it is it would be a string of pearls */ n *= side; vec3 g = grime(vObj, n, px);
  vec3 b = shine == 1 ? 0.0060 * seen(0.005, px) * bumps(vObj / 0.0058) + 0.0044 * seen(0.016, px) * bumps(vObj / 0.021 + 7.0) + 0.0030 * bumps(vObj / 0.110 + 3.0) : vec3(0.0); // varnish is never quite even: orange peel
  vec3 N = normalize(mat3(modelMatrix) * normalize(n + b)); float nv = max(dot(N, V), 0.0); if (nv <= 0.0) { N = normalize(N - V * dot(N, V)); } vec3 R = reflect(-V, N), Rx = dFdx(R), Ry = dFdy(R); float bend = max(dot(Rx, Rx), dot(Ry, Ry)); if (bend > 0.49) { float k = 0.7 / sqrt(bend); Rx *= k; Ry *= k; } // the rolled edge of a door is narrower than a point of the picture: it mirrors all of the street at once and no single glint
  float lies = shine != 3 ? smoothstep(0.80, 0.95, N.y) * (1.0 - smoothstep(0.42, 0.72, nv)) : 0.0; if (lies > 0.0) { vec3 T = normalize(N - R * dot(N, R)), S = cross(R, T); vec2 e = max(abs(vec2(dot(Rx, S), dot(Rx, T))), abs(vec2(dot(Ry, S), dot(Ry, T)))); Rx = S * length(vec2(e.x, 0.026 * lies)); Ry = T * length(vec2(e.y, 0.22 * lies)); } // roof and bonnet seen along them: each small wave of the varnish moves what they mirror far up and down and hardly sideways. So it lies there long and soft, as lights do on a wet street
  float F = 0.043 + 0.957 * graze(nv, bend), open = shine == 1 && vCol.a > 0.5 ? sat((vCol.a - 0.5) * 2.0) : 1.0, clean = (1.0 - 0.92 * g.x) * (1.0 - 0.8 * g.y) * open * open, soft = 0.0012 + 0.05 * g.x + 0.012 * g.z; if (shine == 2) F = 2.0 * F / (1.0 + F); bool trim = shine == 1 && vCol.a < 0.5 && abs(n.x) > 0.55; if (shine == 4) { soft += 0.05; F *= 0.8; } if (trim) { soft += 0.05; F *= 0.5; }
  vec3 m = mirrored(uCam + v, R, vx, vy, Rx, Ry, soft) * uGain * (1.0 - 0.92 * roll * (1.0 - smoothstep(-0.10, 0.30, dot(whole, R)))) * thin, f = vec3(F); if (trim) m = mix(m, vec3(lum(m)), 0.8); if (shine == 3) f = mix(vec3(0.60, 0.61, 0.62), vec3(1.0), graze(nv, bend));
  float a = sqrt(sat(2.0e-5 + 0.09 * min(bend, 4.0) + soft * soft * 0.25)), sp = sunIn(N, V, a, 0.03 + 0.05 * g.z + 0.05 * g.x); vec3 c = m * f; if (sp * F > 1e-3) { float sh = sunNear(v, vec3(0.0), N, 0.0, false, uCam + v, N, uSun, ign(gl_FragCoord.xy, uFrame)).b * (1.0 - roll * (1.0 - smoothstep(-0.12, 0.12, dot(whole, uSun)))) * thin; c += uSunCol * sh * sp * f; }
  if (shine == 1 && vCol.a > 0.5) { vec3 q = vObj / 0.00042, i = floor(q), r = hash33(i); vec3 t = normalize(N + 0.55 * (r - 0.5)), H = normalize(V + uSun); float k = pow(sat(dot(t, H)), 900.0) * step(0.80, r.x) * seen(0.0011, px) * (1.0 - smoothstep(0.25, 0.42, length(q - i - 0.5))); if (k > 0.01) c += uSunCol * k * 0.9 * (1.0 - F) * sat(dot(N, uSun)) * lin(uTint.rgb); } // flakes of metal in the paint
  vec3 ins, tr; aerial(uCam, -V, dist, ins, tr); o = vec4(c * tr * clean, shine == 3 ? 1.0 - clean : 1.0 - F * clean);
}`;
// Panes. Two faces mirror; dust and what the wipers leave over catch the light.
const PANE = WORN + /* glsl */`uniform mat4 modelMatrix; uniform vec4 uWipe[2]; // where the wipers turn (x, y, z), how far they reach
// Small hands on the window of the back seat: finger tips with their ridges, a thumb, the ball of the hand. p: metres from the middle of the palm
const vec4 HANDS[3] = vec4[3](vec4(0.60, 1.150, 0.30, 1.0), vec4(0.745, 1.205, -0.25, 0.8), vec4(0.93, 1.140, 0.10, 0.5)); // z, y, turned by, how fresh
float fingers(vec2 p, float px) { const vec3 T[5] = vec3[5](vec3(-0.021, 0.038, 0.14), vec3(-0.007, 0.047, 0.03), vec3(0.008, 0.045, -0.07), vec3(0.022, 0.034, -0.20), vec3(-0.037, 0.004, 0.95)); float s = 0.0; for (int i = 0; i < 5; i++) { vec2 d = p - T[i].xy; float c = cos(T[i].z), e = sin(T[i].z); d = vec2(c * d.x + e * d.y, c * d.y - e * d.x); float r = length(d / vec2(0.0048, 0.0072)), w = 0.5 + 0.5 * cos(length(d * vec2(1.0, 0.72) + vec2(0.0016, 0.0042) + 0.0004 * vnoise(p * 900.0)) * 6.2832 / 0.00047); s = max(s, (1.0 - smoothstep(0.70, 1.05, r)) * mix(0.55, w, 0.85 * seen(0.00047, px))); s = max(s, 0.30 * step(d.y, 0.0) * (1.0 - smoothstep(0.6, 1.0, abs(d.x) / 0.0040)) * smoothstep(-0.026, -0.004, d.y) * vnoise(vec2(d.x * 2600.0, d.y * 90.0))); } return max(s, 0.55 * (1.0 - smoothstep(0.65, 1.1, length((p + vec2(0.0, 0.006)) / vec2(0.025, 0.021)))) * smoothstep(0.25, 0.75, vnoise(p * 330.0))); }
void main() {
  float d = texelFetch(tDepth, ivec2(gl_FragCoord.xy), 0).r; if (d > gl_FragCoord.z * 1.0002 || (vFade < 0.999 && faded(vFade, uFrameNo))) discard;
  vec3 v = wayTo(), vx = dFdx(v), vy = dFdy(v), n = normalize(vObjN); float dist = length(v), px = max(length(vx), length(vy)); vec3 V = -v / dist, N = normalize(mat3(modelMatrix) * normalize(n + 0.0016 * bumps(vObj / 0.045))); bool out_ = dot(N, V) > 0.0; if (!out_) N = -N;
  vec3 R = reflect(-V, N), Rx = dFdx(R), Ry = dFdy(R); float nv = max(dot(N, V), 1e-3), bend = max(dot(Rx, Rx), dot(Ry, Ry)); if (bend > 0.04) { float k = 0.2 / sqrt(bend); Rx *= k; Ry *= k; } float F = 0.043 + 0.957 * pow(1.0 - nv, 5.0); F = 2.0 * F / (1.0 + F);
  // Dust: a veil, thicker below and in the corners; on the windscreen the wipers have left two arcs, with their stripes
  vec2 p = abs(n.x) > 0.6 ? vObj.zy : vObj.xy; float a = vnoise(p * 6.0 + uGrime.w), t = 0.010 + 0.020 * a * a + 0.018 * vnoise(p * 55.0) * a, wipe = 0.0; bool screen = n.z < -0.2 && n.y > 0.25; vec3 H = normalize(V + uSun), h = H * mat3(modelMatrix); float beam = 0.0; if (screen) { t *= 1.5; for (int i = 0; i < 2; i++) { vec3 q = vObj - uWipe[i].xyz; float r = length(q), e = r / uWipe[i].w; if (e > 0.18 && e < 1.0 && q.y > -0.02) { wipe = 1.0; vec3 T = normalize(cross(n, q)); float s = dot(h, T), off = length(cross(n, h)); beam += exp(-s * s / 1.1e-4) / (1.0 + off * off * 330.0) * (0.25 + 0.75 * smoothstep(0.35, 0.8, vnoise(vec2(r * 620.0, 3.0 + float(i))))); /* fine scratches along the arcs draw the sun out across them */ float w = atan(q.x, q.y); t *= 0.24 + 0.34 * smoothstep(0.50, 0.85, vnoise(vec2(r * 260.0, w * 2.3 + 3.0 * float(i)))) * vnoise(vec2(r * 9.0, w * 1.7)) + 1.3 * smoothstep(0.985, 1.0, e); } } }
  for (int i = 0; i < 2; i++) { float c = i == 0 ? 0.0075 : 0.0028; vec2 g = p / c + float(i) * 5.7, f = floor(g), r = hash22(f + 1.0); float w = 0.08 + 0.22 * hash12(f + 4.4); t += seen(c * 0.4, px) * step(0.90 - 2.0 * t, hash12(f + 6.1)) * 0.10 * (1.0 - 0.8 * wipe) * (1.0 - smoothstep(w * 0.55, w, length(g - f - 0.3 - 0.4 * r))); } t = sat(t * uGrime.x);
  if (vObj.x > 0.5) for (int i = 0; i < 3; i++) { vec2 q = vec2(HANDS[i].x - vObj.z, vObj.y - HANDS[i].y); if (dot(q, q) < 0.0045) { float c = cos(HANDS[i].z), e = sin(HANDS[i].z); t = sat(t + 0.15 * HANDS[i].w * fingers(vec2(c * q.x + e * q.y, c * q.y - e * q.x), px)); } }
  vec3 m = uRound.x > 0.5 ? mirrored(uCam + v, R, vx, vy, Rx, Ry, 0.0008 + 0.6 * t) * uGain : skyIn(R); float sp = sunIn(N, V, sqrt(2.0e-5 + 0.06 * min(bend, 6.0)), 0.0012) + 1.6 * beam; if (screen) F *= 0.62; /* as through the filter a camera wears against just this */ float sh = sunNear(v, vec3(0.0), N, 0.0, false, uCam + v, N, uSun, ign(gl_FragCoord.xy, uFrame)).b;
  float through_ = sat(dot(v / dist, uSun)), lit = abs(dot(N, uSun)) * (0.22 + 0.9 * through_ * through_ * through_); vec3 veil = ${DUST} * (uSunCol * sh * lit + 0.5 * (skyIrr(N) + skyIrr(-N)));
  vec3 c = m * F + uSunCol * sh * sp * F, ins, tr; c = mix(c, veil, t); aerial(uCam, -V, dist, ins, tr); float T = mix(0.10, 0.74, vCol.g) * (1.0 - F) * (1.0 - t); o = vec4(c * tr, T);
}`;

export function shellOf(engine, around, { axles = [-1.3, 1.3], dust = 1, seed = 1, wipers = [], tyre = [0.33, 0.22, 0.11] } = {}) {
  const own = { ...around.uniforms, uGrime: { value: new THREE.Vector4(dust, axles[0], axles[1], seed * 3.7 % 29) }, uPrevModel: { value: new THREE.Matrix4() }, uTint: { value: new THREE.Vector4(1, 1, 1, 1) } }, mat = gMaterial({ name: 'shell', vert: VERT, frag: FRAG, side: THREE.DoubleSide, uniforms: { ...own, tDecal: { value: decalTexture() } } });
  const over = (name, defines, text) => new THREE.RawShaderMaterial({ glslVersion: THREE.GLSL3, name, side: THREE.DoubleSide, transparent: true, depthWrite: false, depthTest: false, blending: THREE.CustomBlending, blendSrc: THREE.OneFactor, blendDst: THREE.SrcAlphaFactor, blendEquation: THREE.AddEquation, defines, vertexShader: OVER, fragmentShader: LIT + text, uniforms: { ...engine.view, ...engine.skyU, ...engine.sky.haze, ...engine.shadows.uniforms, ...engine.nearby, uSH: engine.ambient.uSH, uGain: frame.uGain, uFrameNo: frame.uFrameNo, tEnv: { value: engine.sky.env.texture }, ...own, uPrevModel: { value: new THREE.Matrix4() }, uTint: { value: new THREE.Vector4(1, 1, 1, 1) }, uWipe: { value: [0, 1].map(i => new THREE.Vector4(...wipers[i] ?? [0, -9, 0, 0.01])) } } });
  // Wheels: `stand` is up in the city (x, y, z) and how far the road presses the tyre in (w); whoever moves them keeps it up to date.
  const stand = new THREE.Vector4(0, 1, 0, 0), wheel = gMaterial({ name: 'wheel', vert: VERT, frag: FRAG, side: THREE.DoubleSide, defines: { WHEEL: 1 }, uniforms: { ...own, uStand: { value: stand }, uTyre: { value: new THREE.Vector3(...tyre) }, tDecal: { value: decalTexture() } } });
  return { mat, wheel, stand, coat: over('coat', { COAT: 1 }, COAT), pane: over('pane', {}, PANE) };
}
