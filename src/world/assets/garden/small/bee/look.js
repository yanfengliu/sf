// How a bee looks: the shell, the fur and the wings, as shaders. Shape and bones: ./shape.js, ./rig.js; who is drawn when: ./draw.js.
// Places are metres from a point near the bee (ORIGIN in draw.js), so nothing steps however close the lens comes. Bones come from a picture of numbers: a row for this moment, a row for the one before, three numbers' rows to a bone.
import { FLAG } from '../../../../../engine/materials.js';
import { BONE, SORT, SPAN, WPIC } from './shape.js';

const BONES = /* glsl */`uniform highp sampler2D tBone; uniform float uRow; uniform mat4 uClip;
void bone(int b, int row, out mat3 R, out vec3 at) { vec4 x = texelFetch(tBone, ivec2(b * 3, row), 0), y = texelFetch(tBone, ivec2(b * 3 + 1, row), 0), z = texelFetch(tBone, ivec2(b * 3 + 2, row), 0); R = mat3(x.xyz, y.xyz, z.xyz); at = vec3(x.w, y.w, z.w); }
`;
export const BODY_VERT = /* glsl */`precision highp int; in vec4 aP, aN, aU, aS; uniform vec4 uLoad; ${BONES}
#ifndef SHADOW
uniform mat4 uNow, uWas; uniform vec3 uAt; out vec3 vQ, vRel; out vec4 vU; out float vAo; flat out vec4 vS;
#endif
void main() {
  int b = int(aS.x + 0.5), row = int(uRow + 0.5) * 3; mat3 R; vec3 at, q = aP.xyz * ${SPAN}.0; if (aS.w > 1.0) q = uLoad.xyz + (q - uLoad.xyz) * uLoad.w; // a small load is the big one drawn together towards the middle of the basket
  bone(b, row, R, at); vec3 p = R * q + at;
#ifndef SHADOW
  mat3 R0; vec3 at0; bone(b, row + 1, R0, at0); vQ = q; vU = aU; vAo = aN.w; vS = aS; vRel = p; vN = normalize(R * aN.xyz); vWorld = uAt + p; vCur = uNow * vec4(p, 1.0); vPrv = uWas * vec4(R0 * q + at0, 1.0);
#endif
  gl_Position = uClip * vec4(p, 1.0);
}`;
const SLOPE = /* glsl */`vec3 slope(vec3 N, vec3 p, float hx, float hy, float k) { vec3 a = dFdx(p) * k, b = dFdy(p) * k, r1 = cross(b, N), r2 = cross(N, a); float d = dot(a, r1); vec3 g = sign(d) * (hx * r1 + hy * r2); return normalize(abs(d) * N - g); }
vec3 cell3(vec3 p) { vec3 i = floor(p), f = p - i; float a = 9.0, b = 9.0, who = 0.0; for (int z = -1; z <= 1; z++) for (int y = -1; y <= 1; y++) for (int x = -1; x <= 1; x++) { vec3 c = vec3(x, y, z), r = hash33(i + c), d = c + 0.15 + 0.7 * r - f; float q = dot(d, d); if (q < a) { b = a; a = q; who = r.x; } else if (q < b) b = q; } return vec3(sqrt(a), sqrt(b) - sqrt(a), who); }
`;
export const BODY_FRAG = /* glsl */`in vec3 vQ, vRel; in vec4 vU; in float vAo; flat in vec4 vS; uniform float uFade, uBig;
${SLOPE}
float dn(float f) { return fract(52.9829189 * fract(dot(gl_FragCoord.xy + 5.588238 * f, vec2(0.06711056, 0.00583715)))); }
// Six-sided facets on the eye: x how high a spot of its little dome stands, 0 at the seam; y its number
vec2 facet(vec2 p) { const vec2 s = vec2(1.0, 1.7320508); vec2 a = mod(p, s) - s * 0.5, b = mod(p - s * 0.5, s) - s * 0.5, g = dot(a, a) < dot(b, b) ? a : b, id = p - g; vec2 q = abs(g); float d = max(q.x, dot(q, vec2(0.5, 0.8660254))); return vec2(1.0 - 4.0 * d * d, hash12(id * 7.3)); }
// The horny shell: fine scales and the pits the bristles stand in. h in millimetres
float shell(vec3 q, float px) { float f = 1.0 - smoothstep(0.012, 0.05, px), g = 1.0 - smoothstep(0.03, 0.12, px); return 0.0016 * f * (vnoise(q.xz * 41.0 + q.y * 23.0) - 0.5) + 0.0035 * g * (vnoise(q.xy * 13.0 + q.z * 17.0) - 0.5); }
void main() {
  if (dn(uFrameNo) > uFade) discard; int sort = int(vS.y + 0.5); vec3 N = normalize(vN), q = vQ, qx = dFdx(q), qy = dFdy(q), at = vRel * 1000.0, c = vec3(0.03, 0.022, 0.016); float px = max(length(qx), length(qy)), k = max(1.0, 0.012 / max(px, 1e-5)), rough = 0.40, ao = vAo, chance = vS.z / 255.0; if (!gl_FrontFacing) N = -N;
  float g = vnoise(q.xy * 3.1 + q.z * 2.3); bool plain = true;
  if (sort == ${SORT.EYE}) { // brown-black, a mosaic of lenses 24 micrometres wide
    vec2 e = vU.xy * ${(SPAN / 4).toFixed(2)} * vec2(1.0, 1.0) / 0.024; float near = 1.0 - smoothstep(0.008, 0.020, px); vec2 f = facet(e); vec2 fx = facet(e + dFdx(e) * k), fy = facet(e + dFdy(e) * k); c = mix(vec3(0.020, 0.012, 0.009), vec3(0.045, 0.024, 0.014), 0.5 + 0.5 * near * (f.y - 0.5)); c *= mix(1.0, 0.55 + 0.6 * smoothstep(0.0, 0.25, f.x), near); N = slope(N, at, (fx.x - f.x) * 0.0042 * near, (fy.x - f.x) * 0.0042 * near, k); rough = mix(0.34, 0.24, near); plain = false; }
  else if (sort == ${SORT.OCELLUS}) { c = vec3(0.014, 0.009, 0.007); rough = 0.21; plain = false; }
  else if (sort == ${SORT.THORAX}) { c = mix(vec3(0.040, 0.023, 0.012), vec3(0.075, 0.042, 0.018), g); rough = 0.60; }
  else if (sort == ${SORT.HEAD}) { c = mix(vec3(0.018, 0.014, 0.012), vec3(0.036, 0.024, 0.017), g); float lip = smoothstep(-0.7, -1.1, q.y + 0.34) * (1.0 - smoothstep(0.5, 0.9, abs(q.x))); c = mix(c, vec3(0.055, 0.028, 0.016), lip * 0.6); rough = 0.38; }
  else if (sort == ${SORT.RING}) { // amber in front, each ring dark at its rear edge, the last three dark all over; the belly paler
    float s = vU.x * ${SPAN}.0, t = clamp(vU.y * 2.0, 0.0, 1.0), top = vU.z, ring = floor(vU.w * 8.0 + 0.5), wob = 0.10 * (vnoise(vec2(q.x * 1.7, ring * 7.0)) - 0.5) + 0.05 * (g - 0.5), edge = smoothstep(0.52 + wob, 0.80 + wob, t), low = smoothstep(-0.10, -0.42, top); vec3 amber = vec3(0.40, 0.165, 0.036) * (0.75 + 0.5 * vnoise(q.xy * 1.3 + s)), dark = vec3(0.030, 0.018, 0.012);
    vec3 back = ring < 0.5 ? mix(dark, amber * 0.7, 0.45) : ring < 2.5 ? mix(amber, dark, edge) : mix(mix(dark, amber, 0.30 * (1.0 - smoothstep(0.10, 0.34, t)) * step(ring, 4.5)), dark, edge); vec3 belly = mix(vec3(0.30, 0.150, 0.050), dark, 0.55 * smoothstep(0.45, 0.95, t) + 0.10 * ring); c = uBig > 0.5 ? vec3(0.016, 0.013, 0.012) : mix(back, belly, low); c = mix(c, c * 1.5 + vec3(0.02, 0.012, 0.006), smoothstep(0.955, 0.995, t) * 0.5); rough = 0.36; ao *= mix(1.0, 0.45, smoothstep(0.12, 0.0, t) * step(0.5, ring)); }
  else if (sort == ${SORT.LEG}) { bool flatOne = vU.z > 0.75; c = mix(vec3(0.030, 0.018, 0.013), vec3(0.085, 0.040, 0.020), smoothstep(0.5, 1.0, vU.y) * 0.6 + 0.3 * g); if (vU.z == 0.0 && abs(vU.y - 0.5) < 0.001) c = vec3(0.125, 0.058, 0.026); rough = flatOne ? 0.27 : 0.36; }
  else if (sort == ${SORT.FEELER}) { c = vec3(0.034, 0.024, 0.018); if (vU.z > 0.5) { float f = vU.y; c = mix(vec3(0.050, 0.032, 0.022), vec3(0.030, 0.021, 0.016), f); rough = 0.62; } else rough = 0.42; }
  else if (sort == ${SORT.JAW}) { c = mix(vec3(0.085, 0.040, 0.020), vec3(0.030, 0.017, 0.012), smoothstep(0.6, 1.0, vU.y)); rough = 0.30; }
  else if (sort == ${SORT.TONGUE}) { c = mix(vec3(0.16, 0.070, 0.026), vec3(0.32, 0.145, 0.050), chance); rough = 0.30; }
  else if (sort == ${SORT.SCALE}) { c = vec3(0.095, 0.050, 0.024); rough = 0.28; }
  else if (sort == ${SORT.CLAW}) { c = mix(vec3(0.090, 0.045, 0.022), vec3(0.022, 0.014, 0.011), vU.y); rough = 0.26; }
  else if (sort == ${SORT.PAD}) { c = vec3(0.34, 0.27, 0.20); rough = 0.40; }
  else if (sort == ${SORT.POLLEN}) { // grains of 35 micrometres, pressed together with a little nectar
    float near = 1.0 - smoothstep(0.012, 0.035, px); vec3 u = q * 27.0; vec3 a = cell3(u), ax = cell3(u + qx * k * 27.0), ay = cell3(u + qy * k * 27.0); float lump = vnoise(q.xy * 3.0 + q.z * 4.0); vec3 w = q * 7.0, b = cell3(w), bx = cell3(w + qx * k * 7.0), by = cell3(w + qy * k * 7.0); c = mix(vec3(0.70, 0.235, 0.012), vec3(0.88, 0.440, 0.055), 0.45 * lump + 0.30 * b.z + 0.25 * mix(0.5, a.z, near)) * mix(0.62, 1.05, smoothstep(0.0, 0.30, b.y)); c *= mix(1.0, 0.50 + 0.75 * smoothstep(0.0, 0.35, a.y), near); N = slope(N, at, -(ax.x - a.x) * 0.030 * near - (bx.x - b.x) * 0.075, -(ay.x - a.x) * 0.030 * near - (by.x - b.x) * 0.075, k); rough = 0.86; plain = false; }
  if (uBig > 0.5 && sort != ${SORT.POLLEN} && sort != ${SORT.TONGUE} && sort != ${SORT.PAD}) c *= 0.62;
  if (plain) { float h = shell(q, px); N = slope(N, at, shell(q + qx * k, px) - h, shell(q + qy * k, px) - h, k); }
  writeG(c, N, max(rough, 0.21), 0.0, 0.0, 0.0, ao);
}`;
export const SOLID = /* glsl */`out vec4 o; void main() { o = vec4(1.0); }`;

// ---- Fur. Each hair is a ribbon of three pieces that turns its broad side to whoever looks. Where it is thinner than a pixel it is drawn a pixel wide and left out in as many pictures as it is too wide.
export const HAIR_VERT = /* glsl */`precision highp int; in vec4 aR, aD, aS, aC; ${BONES} uniform vec3 uEye; uniform float uPix; out float vT, vW; out vec3 vDir; out vec2 vSide; flat out vec4 vK; flat out vec3 vRoot;
#ifndef SHADOW
uniform mat4 uNow, uWas; uniform vec3 uAt;
#endif
void main() {
  int b = int(aS.x + 0.5), row = int(uRow + 0.5) * 3, k = gl_VertexID & 7; float t = float(k >> 1) / 3.0, side = float(k & 1) * 2.0 - 1.0, L = aD.w * 2.0, w = aR.w * 0.1; mat3 R; vec3 at; bone(b, row, R, at); vec3 q = aR.xyz * ${SPAN}.0 + aD.xyz * L * t + aC.xyz * L * t * t * 0.5, d = normalize(R * (aD.xyz + aC.xyz * t)), p = R * q + at;
#ifndef SHADOW
  vec3 e = uEye - p; float far = length(e), px = uPix * far; vec3 s = normalize(cross(d, e) + vec3(1e-7, 0.0, 0.0));
#else
  vec3 s = normalize(cross(d, uBeam.w > 0.5 ? vec3(0.3, 0.8, 0.5) : uBeam.xyz) + vec3(1e-7, 0.0, 0.0)); float px = uPix;
#endif
  float fluff = aS.w / 255.0, broad = w * 0.001 * (1.0 + 2.4 * fluff) * mix(1.0, aS.y > 5.5 ? 1.0 : 0.30, t * t), wide = max(broad, 0.60 * px); vW = broad / wide; vSide = vec2(side, L * t); vT = t; vDir = d; vK = vec4(aS.yzw, aC.w); p += s * side * wide;
#ifdef SHADOW
  vRoot = vec3(0.0);
#else
  mat3 R0; vec3 at0; bone(b, row + 1, R0, at0); vRoot = normalize(R * normalize(aR.xyz + vec3(0.0, 0.0, 1e-4))); vN = vRoot; vWorld = uAt + p; vCur = uNow * vec4(p, 1.0); vPrv = uWas * vec4(R0 * q + at0 + s * side * wide, 1.0);
#endif
  gl_Position = uClip * vec4(p, 1.0);
}`;
const STRAND = /* glsl */`in float vT, vW; in vec3 vDir; in vec2 vSide; flat in vec4 vK; flat in vec3 vRoot; // vK: colour (6: pollen), chance, how feathery, light at its root
// A bee's hair is a feather: a thin shaft with short side twigs all along. How much of the ribbon is there at this spot
float strand() { float f = vK.z / 255.0, x = abs(vSide.x), shaft = 1.0 - smoothstep(0.26, 0.42, x), twigs = f * 0.62 * step(0.42, fract(vSide.y * 26.0 - x * 0.55 + vK.y * 0.37)) * (1.0 - 0.55 * x); return vW * mix(1.0, max(shaft, twigs), smoothstep(0.02, 0.15, f)); }
`;
export const HAIR_FRAG = /* glsl */`${STRAND} uniform float uFade;
void main() {
  float r = fract(ign(gl_FragCoord.xy, 0.0) + 0.618034 * uFrameNo + vK.y * 0.0137), r2 = fract(r * 7.31 + 0.37); if (strand() < r || r2 > uFade) discard;
  if (vK.x > 5.5) { // a grain of pollen that hangs in the fur: a ball
    vec2 b = vec2(vSide.x, vT * 2.0 - 1.0); float q = dot(b, b); if (q > 1.0) discard; vec3 V1 = -normalize(fromCam()), T1 = normalize(vDir - V1 * dot(vDir, V1)); writeG(mix(vec3(0.66, 0.36, 0.045), vec3(0.88, 0.66, 0.20), vK.y / 255.0), normalize(V1 * sqrt(1.0 - q) + T1 * b.y + cross(T1, V1) * b.x), 0.62, 0.0, 0.0, 0.0, 0.9); return; }
  int tone = int(vK.x + 0.5); float ch = vK.y / 255.0, t = vT; vec3 c = tone == 0 ? mix(vec3(0.072, 0.032, 0.010), vec3(0.185, 0.100, 0.032), 0.70 * t + 0.30 * ch) : tone == 1 ? mix(vec3(0.120, 0.078, 0.036), vec3(0.215, 0.154, 0.080), t) : tone == 2 ? vec3(0.040, 0.026, 0.018) : tone == 3 ? mix(vec3(0.105, 0.048, 0.014), vec3(0.200, 0.108, 0.035), t) : tone == 4 ? mix(vec3(0.62, 0.450, 0.070), vec3(0.80, 0.680, 0.230), t) : vec3(0.016, 0.013, 0.012); c *= 0.80 + 0.35 * ch;
  vec3 T = normalize(vDir), V = normalize(uCam - vWorld), N = normalize(vRoot * 1.0 + V * 0.35 + T * 0.35); N = normalize(N - T * dot(N, T) * 0.8); vec3 X = normalize(abs(N.y) < 0.9 ? vec3(N.z, 0.0, -N.x) : vec3(0.0, -N.z, N.y)), Y = cross(N, X); T -= N * dot(N, T); float an = atan(dot(T, Y), dot(T, X)) / (2.0 * PI), thin = tone == 2 || tone == 5 ? 0.35 : 0.95, lift = mix(0.50, 1.28, t);
  writeX(c, N, 0.42, ${FLAG.HAIR}.0, uint(floor(fract(an + 1.0) * 255.0 + r)) & 255u | uint(thin * 15.0 + 0.5) << 8 | uint(clamp(sat(lift * 0.5) * 15.0 + r2, 0.0, 15.0)) << 12 | uint(sat(0.35 + 0.3 * ch) * 255.0) << 16, mix(0.22, 1.0, t) * vK.w);
}`;
export const HAIR_SHADE = /* glsl */`${STRAND} uniform float uFrameNo; out vec4 o; void main() { if (strand() < hash12(gl_FragCoord.xy + 13.7 * mod(uFrameNo, 61.0) + vK.y)) discard; o = vec4(1.0); }`;

// ---- Wings: skins two thousandths of a millimetre thick between brown veins. What they mirror shimmers in colours because light from their front and from their back meets; the rest goes through.
// Several copies stand for one picture: the places the wing has been while the picture was open (draw.js). uWings: how many, and their line of numbers. A wing at rest, or in a picture made of many moments, has its veins in the depth of the picture too, so a lens knows how far away they are.
const SHEET = /* glsl */`in vec4 aV; uniform vec2 uWings;
void sheet(int copy, out vec3 p, out vec3 n, out mat3 R, out vec3 q, out float l, out vec4 m) { int w = int(aV.w + 0.5), x = copy * 16 + w * 4, row = int(uWings.y + 0.5); vec4 a = texelFetch(tBone, ivec2(x, row), 0), b = texelFetch(tBone, ivec2(x + 1, row), 0), c = texelFetch(tBone, ivec2(x + 2, row), 0); m = texelFetch(tBone, ivec2(x + 3, row), 0); R = mat3(a.xyz, b.xyz, c.xyz);
  l = aV.x / m.w; float tw = m.x * l * l, ct = cos(tw), st = sin(tw), up = m.y * (l * l * m.w * 0.30) + 0.050 * sin(aV.z * 9.4) * (1.0 - l); q = vec3(aV.x, aV.y * ct - up * st, aV.y * st + up * ct); n = normalize(R * vec3(0.0, -st, ct)); p = R * q + vec3(a.w, b.w, c.w); }
`;
// p: place on the wing of a honeybee in millimetres. g: how far the nearest vein is, and how broad it is
const WEB = /* glsl */`uniform sampler2D tWing; uniform vec4 uTone; // uTone: tint of the skin, size of this wing against the one in the picture
vec2 webAt(vec2 p, float hind) { return vec2(p.x / ${WPIC.wide.toFixed(1)}, clamp((p.y - ${WPIC.y0.toFixed(2)}) / ${WPIC.tall.toFixed(1)}, 0.003, 0.997) * 0.5 + 0.5 * hind); }
float veinAt(vec2 g, float px) { return (1.0 - smoothstep(0.0, 0.004 + px * 0.8, g.r * ${WPIC.near.toFixed(2)})) * min(1.0, (g.g * 0.2 + 0.006) / max(px, 0.004)); }
`;
export const VEIN_VERT = /* glsl */`precision highp int; ${BONES}${SHEET} out vec2 vP; flat out float vWho;
#ifndef SHADOW
uniform mat4 uNow, uWas; uniform vec3 uAt; out vec3 vRel, vAy;
#endif
void main() { vec3 p, n, q; mat3 R; float l; vec4 m; sheet(0, p, n, R, q, l, m); vP = aV.xy; vWho = aV.w;
#ifndef SHADOW
  mat3 R0; vec3 at0; bone(${BONE.WING} + int(aV.w + 0.5), int(uRow + 0.5) * 3 + 1, R0, at0); vRel = p; vAy = R[1]; vN = n; vWorld = uAt + p; vCur = uNow * vec4(p, 1.0); vPrv = uWas * vec4(R0 * q + at0, 1.0);
#endif
  gl_Position = uClip * vec4(p, 1.0); }`;
export const VEIN_FRAG = /* glsl */`${WEB} in vec2 vP; in vec3 vRel, vAy; flat in float vWho; uniform float uFade;
void main() { vec2 p = vP / uTone.w, uv = webAt(p, step(1.5, vWho)), g = texture(tWing, uv).rg; float px = max(length(dFdx(p)), length(dFdy(p))), n = fract(ign(gl_FragCoord.xy, 0.0) + 0.618034 * uFrameNo); if (veinAt(g, px) * uFade < n * 0.98 + 0.01) discard;
  float e = 0.5 / ${WPIC.h}.0, r = clamp((texture(tWing, uv + vec2(0.0, e)).r - texture(tWing, uv - vec2(0.0, e)).r) * 6.0, -1.0, 1.0); vec3 N = normalize(normalize(vN) * (gl_FrontFacing ? 1.0 : -1.0) + normalize(vAy) * r * 0.6); writeG(mix(vec3(0.105, 0.048, 0.018), vec3(0.030, 0.016, 0.009), g.g), N, 0.66, 0.0, 0.0, 0.0, 1.0); }`;
export const WING_SHADE = /* glsl */`${WEB} in vec2 vP; flat in float vWho; uniform float uFrameNo; out vec4 o; void main() { vec2 p = vP / uTone.w, g = texture(tWing, webAt(p, step(1.5, vWho))).rg; if (hash12(gl_FragCoord.xy + 13.7 * mod(uFrameNo, 61.0) + vWho * 5.0) > mix(0.15, 1.0, veinAt(g, length(fwidth(p)) * 0.7))) discard; o = vec4(1.0); }`;
export const WING_VERT = /* glsl */`precision highp float; precision highp int; uniform highp sampler2D tBone; uniform mat4 uClip; ${SHEET} out vec3 vRel, vN, vAx, vAy; out vec2 vP; out float vX; flat out vec2 vWho;
void main() { vec3 p, n, q; mat3 R; float l; vec4 m; sheet(gl_InstanceID, p, n, R, q, l, m); vRel = p; vN = n; vAx = R[0]; vAy = R[1]; vP = aV.xy; vX = l; vWho = vec2(aV.w, m.z); gl_Position = float(gl_InstanceID) < uWings.x - 0.5 ? uClip * vec4(p, 1.0) : vec4(2.0, 2.0, 2.0, 1.0); }`;
export const WING_FRAG = /* glsl */`${WEB} in vec3 vRel, vN, vAx, vAy; in vec2 vP; in float vX; flat in vec2 vWho; out vec4 o; uniform sampler2D tEnv; uniform vec3 uAt, uEye; uniform float uFade;
vec3 film(float d, float ct) { // light of three broad bands off a skin d micrometres thick
  vec3 s = vec3(0.0); for (int i = -1; i <= 1; i++) s += 0.5 - 0.5 * cos(12.566371 * 1.57 * d * ct / (vec3(0.610, 0.545, 0.455) + float(i) * vec3(0.030, 0.024, 0.020))); return s / 3.0; }
void main() {
  float z = texelFetch(tDepth, ivec2(gl_FragCoord.xy), 0).r; if (z > gl_FragCoord.z * 1.0002) discard; vec3 v = vRel - uEye; float dist = length(v); vec3 V = -v / dist, N = normalize(vN), Nw = N; float hind = step(1.5, vWho.x); vec2 p = vP / uTone.w, uv = webAt(p, hind);
  vec2 g = texture(tWing, uv).rg, e = vec2(1.0 / ${WPIC.w}.0, 0.5 / ${WPIC.h}.0); float px = max(length(dFdx(p)), length(dFdy(p))), vein = veinAt(g, px), thick = g.g;
  vec2 slope = vec2(texture(tWing, uv + vec2(e.x, 0.0)).r - texture(tWing, uv - vec2(e.x, 0.0)).r, texture(tWing, uv + vec2(0.0, e.y)).r - texture(tWing, uv - vec2(0.0, e.y)).r); float crease = vnoise(p * vec2(1.1, 2.7) + 7.0) - 0.5, fine = vnoise(p * vec2(9.0, 21.0)) - 0.5, fold = vnoise(p * vec2(0.7, 3.9) + 31.0) - 0.5; N = normalize(N + normalize(vAx) * (slope.x * 0.40 + 0.18 * crease + 0.03 * fine) + normalize(vAy) * (slope.y * 0.40 + 0.30 * fold + 0.03 * fine)); if (dot(N, V) < 0.0) N = -N;
  float nv = max(dot(N, V), 0.02), F = 0.049 + 0.951 * pow(1.0 - nv, 5.0), ct = sqrt(1.0 - (1.0 - nv * nv) / 2.465), dk = 0.62 - 0.30 * vX + 0.13 * crease + 0.10 * (1.0 - g.r) + 0.03 * fine; vec3 R = reflect(-V, N), bands = film(dk, ct), rf = 4.0 * F * mix(vec3(dot(bands, vec3(0.33))), bands, 0.46) * 0.25; rf /= 1.0 + rf;
  vec3 env = textureLod(tEnv, vec2(atan(R.z, R.x) / (2.0 * PI), asin(clamp(abs(R.y) * 0.9 + 0.02, 0.0, 1.0)) / PI + 0.5), 2.0).rgb; if (R.y < 0.05) env *= mix(0.25, 1.0, sat(R.y * 8.0 + 0.6)); vec3 W = uAt + vRel, L = uSun, H = normalize(V + L); float sh = sunShadow(W + V * 0.0004, N, L, ign(gl_FragCoord.xy, uFrame)), nl = dot(N, L), nh = sat(dot(N, H)), a2 = 0.0022, dg = a2 / (PI * pow(nh * nh * (a2 - 1.0) + 1.0, 2.0)); vec3 sun = uSunCol * sh, sky = skyIrr(N);
  vec3 c = rf * env + rf * sun * min(dg, 7.0) * sat(nl) * 0.10; // the sky in it, and the sun: it flashes in a few folds only, the rest of the wing stays clear
  float far = dot(Nw, V) * dot(Nw, L) < 0.0 ? 1.0 : 0.0; // 1: the sun shines on the side that one does not see
  vec3 brown = mix(vec3(0.120, 0.052, 0.018), vec3(0.030, 0.016, 0.009), thick), lit = brown * (sun * abs(nl) / PI * (1.0 - far) + sky) + vec3(0.60, 0.30, 0.10) * brown * sun * abs(nl) * far * 0.55; float many = 0.020 + 0.035 * (1.0 - vX) + 0.02 * fine; // the skin itself: a breath of brown, and tiny hairs that scatter
  c = mix(c + vec3(0.50, 0.42, 0.30) * uTone.rgb * many * (sun * abs(nl) / PI * 0.8 + sky), lit, vein * 0.92); float through = mix((1.0 - max(rf.r, max(rf.g, rf.b)) * 0.8) * (0.93 - many), 0.10 + 0.25 * (1.0 - thick), vein * 0.92);
  float k = vWho.y * uFade; o = vec4(c * k, 1.0 - k * (1.0 - through)); }`;
