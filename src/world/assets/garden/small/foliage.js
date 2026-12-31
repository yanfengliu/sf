// Leaves and stems of the hydrangeas nearest to the lens. From a metre or so on they take the place of the garden's own (../veg.js, nearer): the same leaves in the same places, each with its teeth, its net of veins, the dents between them and its stalk (./leaf.js), and stems with nodes, pores and old bark.
//   const f = await openFoliage(engine, store)
//   f.clear(points, r)            leaves and leafy shoots that would stand in the way of a camera on that line (or on several lines) are left out; null brings them back
//   f.spot(leaf, x, v)            where a spot of a leaf lies at rest, in the city
// The two kinds share out the pixels while one gives way to the other, so nothing is seen of it.
import * as THREE from 'three';
import { FLAG, frame, gMaterial } from '../../../../engine/materials.js';
import { compiled } from '../../../../engine/common.js';
import { trickle } from '../../../../engine/trickle.js';
import { WIND } from '../../../foliage.js';
import { lens, nearer } from '../veg.js';
import { hydrangeaLods, leaves, pairs, stemPaths } from '../hydrangea.js';
import { frame as frameAt } from '../math.js';
import { FOOT, PIC, SORTS } from './leaf.js';
import { drop, stand } from './part.js';

const { abs, max, min, sin, cos, sqrt, floor, round, hypot, tan, PI } = Math, F = x => x.toFixed(5);
const ZONE = [0.95, 1.35], WIDEST = 2.2, FINE = [0.30, 0.75], CAST = 0.62, MOST = 1500, NUMBERS = 24, ROOM = [96, 256, 640], STEMS = 288; // metres from a normal lens: where the garden's leaves begin to come back and where they are alone again; no more than so far with a long lens; up to where a leaf is drawn with the backs of its teeth, and with a bent cross-section; how far these leaves throw the shade and not the garden's. Leaves at once; numbers a leaf; room for one sort at each level; stems at once
const FOLD = 0.32, DROOPS = [0.35, 0.95, 1.6], RISE = 0.0009; // as in ../hydrangea.js, leafPiece

// A spot of a leaf in the leaf's own lengths, bent as it hangs: x across, v along, z out of the upper side. The same lines stand in the shader.
export function bend(x, v, z, droop, twist, wave) { const a = droop * v, sa = sin(a), ca = cos(a), e = x / 0.29, up = FOLD * (sqrt(x * x + RISE) - 0.03) + 0.013 * sin(v * 15 + wave * 6.2832 + (x > 0 ? 2.1 : 0)) * e * e, t = twist * v, px = x * cos(t) - (up + z) * sin(t), pu = x * sin(t) + (up + z) * cos(t); return [px, sa / droop + sa * pu, (ca - 1) / droop + ca * pu]; }
export const BEND = /* glsl */`
vec3 bend(float x, float v, float z, float droop, float twist, float wave) { float a = droop * v, sa = sin(a), ca = cos(a), e = x / 0.29, up = ${F(FOLD)} * (sqrt(x * x + ${F(RISE)}) - 0.03) + 0.013 * sin(v * 15.0 + wave * 6.2832 + (x > 0.0 ? 2.1 : 0.0)) * e * e + z, t = twist * v, ct = cos(t), st = sin(t), px = x * ct - up * st, pu = x * st + up * ct; return vec3(px, sa / droop + sa * pu, (ca - 1.0) / droop + ca * pu); }
`;
// iX, iY, iZ: rows of the leaf's frame with its place from uAt; iA: droop, twist, chance number, hue; iB: phase in the wind and daylight; iC: foot of the bush
const VERT = /* glsl */`in vec4 aA, aB, iX, iY, iZ, iA, iB, iC; uniform mat4 uClip; uniform vec3 uAt; ${WIND}${BEND}
#ifndef SHADOW
uniform mat4 uNow, uWas; out vec3 vRel; out vec2 vQ; out vec4 vE; flat out vec4 vI; flat out float vL;
#else
out float vFar;
#endif
void main() {
  float x = aA.x, v = aA.y; vec3 p = bend(x, v, aA.z, iA.x, iA.y, iA.z), rel = vec3(dot(iX.xyz, p) + iX.w, dot(iY.xyz, p) + iY.w, dot(iZ.xyz, p) + iZ.w), w = uAt + rel; float h = max(0.0, w.y - iC.y), wt = 0.35 + 0.21 * v; vec3 now = rel + windAt(w, iC.xyz, wt, iB.x, 1.0, h, uTime);
#ifndef SHADOW
  vec3 tx = bend(x + 0.002, v, 0.0, iA.x, iA.y, iA.z) - bend(x - 0.002, v, 0.0, iA.x, iA.y, iA.z), tv = bend(x, v + 0.002, 0.0, iA.x, iA.y, iA.z) - bend(x, v - 0.002, 0.0, iA.x, iA.y, iA.z), n = normalize(cross(tx, tv)); n = aA.w > 0.5 ? normalize(normalize(tx) * aB.x + n * aB.y) : n * sign(aB.w);
  vec3 was = rel + windAt(w, iC.xyz, wt, iB.x, 1.0, h, uPrevTime); vRel = now; vWorld = uAt + now; vN = normalize(vec3(dot(iX.xyz, n), dot(iY.xyz, n), dot(iZ.xyz, n))); vQ = vec2(x, v); vE = vec4(aB.w > 0.0 ? 1.0 : -1.0, aA.w, iB.y * (0.62 + 0.38 * min(1.0, v * 2.5)), aB.z); vI = vec4(iA.zw, hash12(floor(iC.xz * 5.0) + 3.0), 0.0); vL = length(vec3(iX.y, iY.y, iZ.y)) * 1000.0; vCur = uNow * vec4(now, 1.0); vPrv = uWas * vec4(was, 1.0);
#else
  vFar = distance(uAt + now, uCam);
#endif
  gl_Position = uClip * vec4(now, 1.0);
}`;
const TOOLS = /* glsl */`uniform vec3 uNear; uniform float uLens;
float dn(float f) { return fract(52.9829189 * fract(dot(gl_FragCoord.xy + 5.588238 * f, vec2(0.06711056, 0.00583715)))); }
vec3 slope(vec3 N, vec3 p, float hx, float hy, float k) { vec3 a = dFdx(p) * k, b = dFdy(p) * k, r1 = cross(b, N), r2 = cross(N, a); float d = dot(a, r1); vec3 g = sign(d) * (hx * r1 + hy * r2); return normalize(abs(d) * N - g); }
// The garden keeps the pixels that are left out here
bool gone() { float n = dn(uFrameNo), d = length(fromCam()); return n >= 1.0 - smoothstep(uNear.x, uNear.y, d) || (uMacro.w < 0.5 && n > smoothstep(0.15, 0.6, d * uLens)); }
// Keep a normal on the side that one sees, or the light finds a mirror at the edge
vec3 face(vec3 N) { vec3 V = -normalize(fromCam()); float d = dot(N, V); return d < 0.12 ? normalize(N + V * (0.12 - d)) : N; }
`;
const FRAG = /* glsl */`in vec3 vRel; in vec2 vQ; in vec4 vE; flat in vec4 vI; flat in float vL; uniform highp sampler2DArray tLeaf; uniform float uLayer; ${TOOLS}
vec2 gx, gy; // how the picture of the veins runs from pixel to pixel
// x: millimetres to the middle of the nearest vein (bared: to its edge), y: half its thickness, z: to the nearest big one, w: to the toothed edge
vec4 net(vec2 q) { vec2 s = vec2(q.x / ${F(PIC.wide)} + 0.5, q.y); return textureGrad(tLeaf, vec3(s, uLayer), gx, gy) * vec4(${F(PIC.near)}, ${F(PIC.thick)}, ${F(PIC.far)}, ${F(PIC.rim)}) * vL; }
vec4 bared(vec4 t) { t.x = max(t.x - t.y, 0.0); return t; }
// How far the upper side stands out, in millimetres: veins are sunk in, the fields between them bulge, and in the fields lie smaller ones
float relief(vec2 q, vec4 t, float px, float ch) { vec2 m = q * vL; float fine = 1.0 - smoothstep(0.10, 0.35, px); return -0.16 * exp(-t.z * t.z / 1.6) + 0.10 * (1.0 - exp(-t.x * t.x / 0.50)) * (0.5 + vnoise(m * 0.33 + ch * 40.0)) + 0.24 * (1.0 - exp(-t.z / 5.0)) + fine * (0.030 * (vnoise(m * 1.9 + 9.0) - 0.5) + 0.012 * (vnoise(m * 5.3 + 31.0) - 0.5)); }
// As ../veg.js, leafTint: most leaves drift between blue and yellow green, a few have turned
vec3 tinted(vec3 c, float hue, float plant, float vein) { float d = min(hue / 0.88, 1.0) * 2.0 - 1.0, p = plant * 2.0 - 1.0, t0 = 0.88 - 0.04 * smoothstep(0.50, 1.0, plant), turn = sat((hue - t0) / (1.0 - t0)); c *= vec3(1.0 + (0.85 * d + 0.55 * p) * 0.16, 1.0 + (0.35 * d + 0.20 * p) * 0.16, 1.0 - (0.35 * d + 0.25 * p) * 0.16); return turn > 0.0 ? mix(c, lum(c) * mix(vec3(2.35, 1.90, 0.26), vec3(1.75, 0.84, 0.32), turn), smoothstep(0.0, 0.35, turn) * (0.85 - 0.45 * vein * (1.0 - turn))) : c; }
// W: colour of the blade, lit: above 0 where the sun shines on the side one sees, pass: how much of the light goes through it. With the sun on the far side the light pass is told of that side, turned away from the eye, and of the light that arrives here: see through() in ./blooms.js.
void blade(vec3 W, vec3 N, float lit, float rough, float pass, float ao) {
  float nl = dot(N, uSunDir); if (lit >= 0.0) { if (nl < 0.03) N = normalize(N + uSunDir * (0.03 - nl)); /* a dent that turns away is still on the side of the sun */ writeG((W + 0.028) / vec3(1.06, 0.97, 0.97), face(N), rough, 0.0, ${FLAG.FOLIAGE}.0, pass, ao); return; }
  if (nl > -0.02) { N = normalize(N - uSunDir * (nl + 0.02)); nl = dot(N, uSunDir); } vec3 dir = normalize(fromCam()), R = W * sat((nl + 0.35) / 1.35) + W * vec3(2.1, 2.15, 0.9) * pass * (sat(-nl * 0.75 + 0.35) * 0.55 + pow(sat(dot(dir, uSunDir)), 5.0) * 0.9); float m = clamp(lum(R) / max(lum(W), 1e-3), 0.25, 0.98); vec3 T = -N + uSunDir * nl, M = T * (sqrt(1.0 - m * m) / max(length(T), 1e-3)) + uSunDir * m; float d = dot(M, dir); if (d < 0.33) M = normalize(M - dir * d) * 0.944 + dir * 0.33; m = max(dot(M, uSunDir), 0.15); writeG(min(R / m, vec3(0.93)), M, 0.85, 0.0, ${FLAG.SHADED}.0, 1.0, min(1.0, ao * 1.3)); }
void main() {
  if (gone()) discard; float front = gl_FrontFacing ? 1.0 : -1.0, hue = vI.y, ch = vI.x, plant = vI.z, ao = vE.z; vec3 N = normalize(vN) * front, at = vRel * 1000.0; float lit = dot(N, uSunDir);
  if (vE.y > 0.5) { float g = vnoise(vec2(vQ.x * 260.0, vQ.y * 90.0) + ch * 70.0), red = smoothstep(${F(FOOT * 1.25)}, 0.0, vQ.y) * (0.15 + 0.55 * plant); vec3 c = mix(vec3(0.150, 0.215, 0.080), vec3(0.200, 0.105, 0.075), red) * (0.82 + 0.3 * g); blade(tinted(c, hue, plant, 1.0), N, lit, 0.55, 0.18, ao); return; }
  vec2 q = vQ, dx = dFdx(q), dy = dFdy(q); gx = vec2(dx.x / ${F(PIC.wide)}, dx.y); gy = vec2(dy.x / ${F(PIC.wide)}, dy.y); bool upper = vE.x * front > 0.0; float px = max(length(dx), length(dy)) * vL, k = max(1.0, 0.12 / max(px, 1e-5)); vec4 t = bared(net(q)); float h = relief(q, t, px, ch), hx = relief(q + dx * k, bared(net(q + dx * k)), px, ch) - h, hy = relief(q + dy * k, bared(net(q + dy * k)), px, ch) - h, up = upper ? 1.0 : -1.25; N = slope(N, at, hx * up, hy * up, k);
  vec2 m = q * vL; float wide = sat(t.y / 0.35), vein = (0.26 + 0.74 * wide) * (1.0 - smoothstep(0.0, 0.05 + 0.14 * wide + 0.7 * px, t.x)), edge = exp(-t.w / 0.30), field = 1.0 - exp(-t.x * t.x / 0.8), cloudy = vnoise(m * 0.11 + ch * 33.0) - 0.5, grain = (1.0 - smoothstep(0.04, 0.12, px)) * (vnoise(m * 14.0) - 0.5), soft = (1.0 - smoothstep(0.2, 0.7, px)) * (vnoise(m * 2.3 + 60.0) - 0.5);
  vec3 W; if (upper) { W = vec3(0.080, 0.169, 0.036) * (1.0 + 0.22 * cloudy + 0.16 * soft + 0.10 * grain) * (0.88 + 0.16 * field); W = mix(W, vec3(0.170, 0.255, 0.098), vein * (0.40 + 0.25 * wide)); } else { W = vec3(0.125, 0.200, 0.086) * (1.0 + 0.12 * cloudy + 0.10 * soft + 0.16 * grain); W = mix(W, vec3(0.215, 0.285, 0.130), vein * 0.7); }
  W = tinted(W, hue, plant, vein); W = mix(W, vec3(0.19, 0.22, 0.100), 0.40 * edge);
  { // older leaves carry a few brown specks, each with a dark ring, and here and there a dry tip
    float worn = smoothstep(0.62, 1.0, fract(ch * 7.31 + plant)) * (1.0 - smoothstep(0.35, 1.2, px)); if (worn > 0.0) { vec2 c = m / 9.0, i = floor(c), r = hash22(i + floor(ch * 97.0)); float s = length((c - i - 0.25 - 0.5 * r) * vec2(1.0, 0.85)) * 9.0 + 0.5 * (vnoise(m * 1.7) - 0.5), size = 0.25 + 1.15 * r.y * r.y * r.y; if (r.x < 0.13 * worn) { W = mix(W, W * vec3(1.5, 1.05, 0.7), 0.6 * (1.0 - smoothstep(size, size * 2.2 + 0.5, s))); W = mix(W, mix(vec3(0.150, 0.100, 0.058), vec3(0.080, 0.047, 0.034), smoothstep(size * 0.35, size, s)), 1.0 - smoothstep(size * 0.85, size + 0.25 + px, s)); } }
    W = mix(W, vec3(0.170, 0.105, 0.050), edge * step(0.80, fract(ch * 3.7)) * smoothstep(0.45, 0.75, vnoise(m * 0.16 + 7.0))); }
  blade(W, N, lit, upper ? 0.46 + 0.10 * cloudy : 0.80, 0.40 * (1.0 - 0.60 * vein) * (0.85 + 0.3 * field), ao * (1.0 - (upper ? 0.16 : 0.0) * exp(-t.z * t.z / 1.5)));
}`;
const SHADE = /* glsl */`in float vFar; uniform vec3 uNear; out vec4 o; void main() { if (vFar >= uNear.z) discard; o = vec4(1.0); }`;

// ---- Stems: a round rod along the way from the ground to the tip, thicker where the leaves sit. i0 to i3: the four points of that way from uAt, with phase, daylight, kind and chance number; iC: foot of the bush and its size
const KINDS = [pairs({}), pairs({ head: true }), pairs({ young: true })].map(l => [...l.map(p => p[0] * 1.25), ...Array(6).fill(0).map((_, i) => 0.262 + 0.012 * i)].slice(0, 6)), RINGS = [7, 9, 25], SIDES = 10;
const ROD = /* glsl */`const float NODE[18] = float[18](${KINDS.flat().map(F).join(', ')});
// How far below the tip ring i of the straight part lies: before, at and behind every node, then one in between
float ringAt(float i, int kind) { int n = int(i) / 4, k = int(i) - n * 4; if (n > 5) return 0.30; float a = NODE[kind * 6 + n], b = n < 5 ? NODE[kind * 6 + n + 1] : 0.30; return min(0.30, k == 0 ? (n == 0 ? 0.0 : a - 0.004) : k == 1 ? a : k == 2 ? min(a + 0.005, mix(a, b, 0.4)) : mix(a, b, 0.6)); }
`;
const ROD_V = /* glsl */`in vec4 aR, i0, i1, i2, i3, iC; uniform mat4 uClip; uniform vec3 uAt; ${WIND}${ROD}
#ifndef SHADOW
uniform mat4 uNow, uWas; out vec3 vRel, vS; flat out vec4 vI;
#else
out float vFar;
#endif
void main() {
  int kind = int(i2.w + 0.5); float seg = aR.x, t = seg < 1.5 ? aR.y : 1.0 - ringAt(aR.y, kind) / 0.30; vec3 a = seg < 0.5 ? i0.xyz : seg < 1.5 ? i1.xyz : i2.xyz, b = seg < 0.5 ? i1.xyz : seg < 1.5 ? i2.xyz : i3.xyz, axis = normalize(i3.xyz - i2.xyz), p, d;
  if (seg > 1.5) { p = mix(a, b, t); d = axis; } else { vec3 mid = (i2.xyz - i0.xyz) * 0.5, A = seg < 0.5 ? (i1.xyz - i0.xyz) * vec3(0.7, 1.1, 0.7) : mid, B = seg < 0.5 ? mid : axis * length(i2.xyz - i1.xyz); float t2 = t * t, t3 = t2 * t; p = (2.0 * t3 - 3.0 * t2 + 1.0) * a + (t3 - 2.0 * t2 + t) * A + (3.0 * t2 - 2.0 * t3) * b + (t3 - t2) * B; d = normalize((6.0 * t2 - 6.0 * t) * (a - b) + (3.0 * t2 - 4.0 * t + 1.0) * A + (3.0 * t2 - 2.0 * t) * B); }
  float f = (seg + t) / 3.0, down = seg > 1.5 ? 0.30 * (1.0 - t) : 0.30 + (seg < 0.5 ? length(i2.xyz - i1.xyz) + length(i1.xyz - i0.xyz) * (1.0 - t) : length(i2.xyz - i1.xyz) * (1.0 - t)) / iC.w, r = mix(0.0068, 0.0034, f), knot = 0.0; if (seg > 1.5) for (int i = 0; i < 6; i++) knot = max(knot, exp(-pow((down - NODE[kind * 6 + i]) / 0.0042, 2.0)));
  vec3 u = normalize(cross(cross(i3.xyz - i0.xyz, vec3(0.31, 0.07, 0.95)), d)), n = u * aR.z + cross(d, u) * aR.w; r *= iC.w * (1.0 + 0.38 * knot * (0.75 + 0.25 * cos(2.0 * atan(aR.w, aR.z))) + 0.03 * cos(4.0 * atan(aR.w, aR.z))); vec3 rel = p + n * r, w = uAt + rel; float h = max(0.0, w.y - iC.y); vec3 now = rel + windAt(w, iC.xyz, 0.35 * f, i0.w, 0.0, h, uTime);
#ifndef SHADOW
  vec3 was = rel + windAt(w, iC.xyz, 0.35 * f, i0.w, 0.0, h, uPrevTime); vRel = now; vWorld = uAt + now; vN = n; vS = vec3(atan(aR.w, aR.z), down * 1000.0 * iC.w, f); vI = vec4(i3.w, i1.w * mix(0.40, 1.0, f), 0.0, iC.w); vCur = uNow * vec4(now, 1.0); vPrv = uWas * vec4(was, 1.0);
#else
  vFar = distance(uAt + now, uCam);
#endif
  gl_Position = uClip * vec4(now, 1.0);
}`;
const ROD_F = /* glsl */`in vec3 vRel, vS; flat in vec4 vI; ${TOOLS}
void main() {
  if (gone()) discard; vec3 N = normalize(vN), at = vRel * 1000.0; float ch = vI.x, y = vS.y, r = mix(6.8, 3.4, vS.z) * vI.w, px = max(length(dFdx(at)), length(dFdy(at))); vec2 ring = vec2(cos(vS.x), sin(vS.x)); vec3 s = vec3(ring * r, y); float old = smoothstep(0.60, 0.36, vS.z + 0.16 * (vnoise3(s * vec3(0.5, 0.5, 0.03) + ch * 50.0) - 0.5)), fine = 1.0 - smoothstep(0.15, 0.60, px);
  float a = vS.x / 6.28318 + 0.5, fibre = vnoise3(vec3(ring * r * 1.6, y * 0.05) + ch * 31.0), crack = smoothstep(0.62, 0.80, vnoise3(vec3(ring * r * 0.9, y * 0.035) + ch * 17.0)); vec2 g = vec2(a * 12.0, y * 0.30), i = floor(g), e = g - i; i.x = mod(i.x, 12.0); vec2 q = hash22(i + floor(ch * 83.0)); float spot = fine * step(q.x, 0.55) * (1.0 - smoothstep(0.10, 0.24, length((e - 0.25 - 0.5 * q.yx) * vec2(1.1, 0.50)))); // pores: small dark strokes along the green stem
  vec3 green = vec3(0.108, 0.176, 0.062) * (0.72 + 0.56 * fibre), bark = mix(vec3(0.235, 0.180, 0.120), vec3(0.125, 0.088, 0.058), crack) * (0.75 + 0.5 * fibre); green = mix(green, vec3(0.105, 0.052, 0.055), 0.75 * spot); vec3 c = mix(green, bark, old); float h = 0.10 * fibre * (0.4 + old) - 0.16 * crack * old + 0.05 * spot; vec2 dh = vec2(dFdx(h), dFdy(h)); N = slope(N, at, dh.x, dh.y, 1.0);
  writeG(c, face(N), mix(0.52, 0.90, old), 0.0, 0.0, 0.0, vI.y);
}`;

const _vp = new THREE.Matrix4(), _t = new THREE.Matrix4();
// One kind of thing drawn many times: a mesh and room for the numbers of its copies, filled anew for every picture.
class Heap {
  constructor(owner, geo, mat, scene, names, room, uniforms = null) {
    const n = names.length * 4, g = this.geo = new THREE.InstancedBufferGeometry(); this.room = room; this.step = n; this.n = 0; for (const k in geo.attributes) g.setAttribute(k, geo.attributes[k]); g.setIndex(geo.index); g.setDrawRange(0, geo.drawRange.count); g.boundingSphere = new THREE.Sphere(new THREE.Vector3(), 1e6); const b = this.buf = new THREE.InstancedInterleavedBuffer(new Float32Array(n * room), n); b.setUsage(THREE.DynamicDrawUsage); names.forEach((k, i) => g.setAttribute(k, new THREE.InterleavedBufferAttribute(b, 4, i * 4)));
    const o = this.mesh = new THREE.Mesh(g, mat); o.name = mat.name; o.matrixAutoUpdate = false; o.frustumCulled = false; o.visible = false; o.moves = true; o.onBeforeRender = (_, __, cam) => { owner.aim(cam); if (uniforms) uniforms(owner.u); mat.uniformsNeedUpdate = true; }; scene.add(o);
  }
  // Copy a row of numbers; the ones at `at` are places from the foot of the bush and are moved by (x, y, z)
  put(A, i, x, y, z, at) { if (this.n >= this.room) return false; const D = this.buf.array, o = this.n++ * this.step, a = i * this.step; for (let k = 0; k < this.step; k++) D[o + k] = A[a + k]; for (let k = 0; k < at.length; k += 3) { D[o + at[k]] += x; D[o + at[k + 1]] += y; D[o + at[k + 2]] += z; } return true; }
  end() { this.mesh.visible = this.n > 0; this.geo.instanceCount = this.n; if (this.n) { this.buf.clearUpdateRanges(); this.buf.addUpdateRange(0, this.n * this.step); this.buf.needsUpdate = true; } }
}
const LEAF = ['iX', 'iY', 'iZ', 'iA', 'iB', 'iC'], RODS = ['i0', 'i1', 'i2', 'i3', 'iC'], PLACE = [3, 7, 11], POINTS = [0, 1, 2, 4, 5, 6, 8, 9, 10, 12, 13, 14];

export class Foliage {
  constructor(engine, store) { this.engine = engine; this.store = store; this.plans = []; this.bushes = new Map(); this.left = new Map(); this.gone = []; this.on = false; this.moves = true; this.at = [0, 0, 0]; }
  get plants() { return this.store.flowers; }
  // Leaves and stems of one of the four kinds of bush, in its own lengths
  plan(v) { return this.plans[v] ??= (() => { const sk = hydrangeaLods.last[v], no = new Map(sk.S.map((s, j) => [s, j])), L = []; leaves(sk, (s, p, u, f, len, k, q) => { const c = k < 0.3 ? 0 : q.droop < 0.6 ? 1 : 2, chance = (q.phase * 7.31 + q.droop * 3.17) % 1; L.push({ shoot: no.get(s), m: frameAt(p, u, f, len, q.roll), droop: DROOPS[c], twist: (c - 1) * 0.25, chance, sort: floor(chance * SORTS * 0.9999), phase: round((s.phase + 0.13 * q.phase) % 1 * 255) / 255, hue: q.hue, ao: s.ao * (1 - 0.48 * k) }); }); return { L, S: stemPaths(sk).map(({ s, P }) => ({ P, head: !!s.head, kind: s.head ? 1 : s.young ? 2 : 0, phase: s.phase, chance: s.seed, ao: 0.75 * s.ao })) }; })(); }
  // The same for one bush of the city: rows of numbers for the graphics card with places from its foot, and the ball round every leaf
  bush(i) {
    let b = this.bushes.get(i); if (b) return b; if (this.bushes.size > 60) this.bushes.delete(this.bushes.keys().next().value); const f = this.plants[i], m = f.m, foot = [m[12], m[13], m[14]], { L, S } = this.plan(f.variant), way = (x, y, z) => [m[0] * x + m[4] * y + m[8] * z, m[1] * x + m[5] * y + m[9] * z, m[2] * x + m[6] * y + m[10] * z], size = hypot(m[4], m[5], m[6]);
    const A = new Float32Array(L.length * NUMBERS), C = new Float64Array(L.length * 4), R = new Float32Array(S.length * 20), T = []; L.forEach((l, k) => { const q = l.m, X = way(q[0], q[1], q[2]), Y = way(q[3], q[4], q[5]), Z = way(q[6], q[7], q[8]), p = way(q[9], q[10], q[11]), e = bend(0, 0.5, 0, l.droop, l.twist, 0), len = hypot(...Y); for (let r = 0; r < 3; r++) { A.set([X[r], Y[r], Z[r], p[r]], k * NUMBERS + r * 4); C[k * 4 + r] = foot[r] + p[r] + X[r] * e[0] + Y[r] * e[1] + Z[r] * e[2]; } C[k * 4 + 3] = len * 0.58; A.set([l.droop, l.twist, l.chance, l.hue, l.phase, l.ao, 0, 0, ...foot, 0], k * NUMBERS + 12); });
    S.forEach((s, k) => { const P = s.P.map(p => way(...p)); R.set([...P[0], s.phase, ...P[1], s.ao, ...P[2], s.kind, ...P[3], s.chance, ...foot, size], k * 20); T.push(P.map(p => p.map((x, r) => x + foot[r]))); }); this.bushes.set(i, b = { i, foot, L, S, A, C, R, T, size }); return b;
  }
  // Where a spot of leaf k of bush b lies at rest
  spot(b, k, x, v, z = 0) { const l = b.L[k], q = bend(x, v, z, l.droop, l.twist, l.chance), A = b.A, o = k * NUMBERS; return [0, 1, 2].map(r => b.foot[r] + A[o + r * 4] * q[0] + A[o + r * 4 + 1] * q[1] + A[o + r * 4 + 2] * q[2] + A[o + r * 4 + 3]); }
  round(p, R) { const out = [], P = this.plants; for (let i = 0; i < P.length; i++) { const m = P[i].m; if (abs(m[12] - p[0]) < R + 0.95 && abs(m[14] - p[2]) < R + 0.95 && abs(m[13] + 0.6 - p[1]) < R + 1.1) out.push(this.bush(i)); } return out; }
  clear(points, r = 0.1) {
    this.left = new Map(); this.gone = []; if (!points) return { leaves: 0, stems: 0 }; const way = []; for (const line of typeof points[0]?.[0] === 'number' ? [points] : points) for (let i = 0; i + 1 < line.length; i++) { const a = line[i], b = line[i + 1], n = Math.ceil(hypot(b[0] - a[0], b[1] - a[1], b[2] - a[2]) / 0.03); for (let k = 0; k <= n; k++) way.push(a.map((x, q) => x + (b[q] - x) * k / n)); }
    const off = p => { let d = 1e9; for (const q of way) d = min(d, hypot(q[0] - p[0], q[1] - p[1], q[2] - p[2])); return d; }, near = new Set(); for (const p of way) for (const b of this.round(p, 0.3)) near.add(b); let nl = 0, ns = 0;
    for (const b of near) {
      const stems = b.S.map((s, j) => { let d = 1e9; const P = b.T[j]; for (let k = 0; k < 3; k++) for (let q = 0; q <= 12; q++) d = min(d, off(P[k].map((x, e) => x + (P[k + 1][e] - x) * q / 12)) - 0.005); return !s.head && d < r + 0.02 ? d : 1e9; }), rows = new Uint8Array(b.L.length), rods = new Uint8Array(b.S.length);
      stems.forEach((d, j) => { if (d > 1) return; rods[j] = 1; ns++; const P = b.T[j]; for (let k = 0; k < 3; k++) { const c = P[k].map((x, e) => (x + P[k + 1][e]) / 2); this.gone.push({ at: c, r: hypot(...P[k].map((x, e) => x - P[k + 1][e])) / 2 + 0.03, phase: b.S[j].phase, d }); } });
      b.L.forEach((l, k) => { let d = stems[l.shoot]; if (d > 1) for (const [x, v] of [[0, 0], [0, 0.25], [0, 0.5], [0, 0.75], [0, 1], [0.27, 0.45], [-0.27, 0.45], [0.2, 0.7], [-0.2, 0.7]]) d = min(d, off(this.spot(b, k, x, v))); if (stems[l.shoot] > 1 && d >= r) return; rows[k] = 1; nl++; const o = k * 4; this.gone.push({ at: [b.C[o], b.C[o + 1], b.C[o + 2]], r: b.C[o + 3] + 0.03, phase: l.phase, d }); });
      this.left.set(b.i, { rows, rods });
    } this.gone.sort((a, b) => a.d - b.d); return { leaves: nl, stems: ns };
  }

  async open(got) {
    const e = this.engine, T = trickle(e), wait = [], put = (geo, name, array, size, normalized = false) => { const [b, p] = T.buffer(array, { size, normalized }); geo.setAttribute(name, b); wait.push(p); }, index = (geo, I) => { const [b, p] = T.buffer(I, { index: true }); geo.setIndex(b); geo.setDrawRange(0, I.length); wait.push(p); };
    const meshes = got.leaves.map(l => l.map(({ A, B, I }) => { const g = new THREE.BufferGeometry(); put(g, 'aA', A, 4); put(g, 'aB', B, 4, true); index(g, I); return g; })); this.count = got.leaves.map(l => l.map(m => m.I.length / 3));
    const R = [], I = [], wide = SIDES + 1; RINGS.forEach((n, s) => { for (let j = 0; j < n; j++) for (let k = 0; k <= SIDES; k++) { const a = k / SIDES * 2 * PI; R.push(s, s < 2 ? j / n : 24 - j, cos(a), sin(a)); } }); const rows = R.length / 4 / wide; for (let j = 0; j + 1 < rows; j++) for (let k = 0; k < SIDES; k++) { const a = j * wide + k, b = a + 1, c = a + wide, d = c + 1; I.push(a, c, d, a, d, b); } const rod = new THREE.BufferGeometry(); put(rod, 'aR', Float32Array.from(R), 4); index(rod, Uint16Array.from(I));
    const pic = new THREE.DataArrayTexture(got.pics, PIC.w, PIC.h, SORTS); pic.format = THREE.RGBAFormat; pic.type = THREE.UnsignedByteType; pic.minFilter = THREE.LinearMipmapLinearFilter; pic.magFilter = THREE.LinearFilter; pic.generateMipmaps = true; pic.needsUpdate = true;
    const u = this.u = { uClip: { value: new THREE.Matrix4() }, uNow: { value: new THREE.Matrix4() }, uWas: { value: new THREE.Matrix4() }, uAt: { value: new THREE.Vector3() }, uNear: nearer, uLens: lens, tLeaf: { value: pic }, uLayer: { value: 0 } }, leaf = gMaterial({ name: 'leaf', vert: VERT, frag: FRAG, shadowFrag: SHADE, uniforms: u, side: THREE.DoubleSide }), stem = gMaterial({ name: 'stem', vert: ROD_V, frag: ROD_F, shadowFrag: SHADE, uniforms: u, side: THREE.DoubleSide }); wait.push(compiled(e.r, leaf.main, leaf.shadow, stem.main, stem.shadow));
    const heap = (level, c, mat, scene) => new Heap(this, meshes[c][level], mat, scene, LEAF, ROOM[level], u => { u.uLayer.value = c; }); this.views = [0, 1, 2].map(l => Array.from({ length: SORTS }, (_, c) => heap(l, c, leaf.main, e.opaque))); this.casts = [1, 2].map(l => Array.from({ length: SORTS }, (_, c) => heap(l, c, leaf.shadow, e.casters))); this.rods = new Heap(this, rod, stem.main, e.opaque, RODS, STEMS); this.rodCasts = new Heap(this, rod, stem.shadow, e.casters, RODS, STEMS); this.all = [...this.views.flat(), ...this.casts.flat(), this.rods, this.rodCasts];
    let there = false; const all = Promise.all(wait).then(() => { there = true; }); while (!there) { T.flush(); await Promise.race([all, new Promise(ok => setTimeout(ok, 8))]); } (e.sets ??= []).push(this); this.on = true; return this;
  }
  aim(cam) { const { u } = this, [x, y, z] = this.at; _t.makeTranslation(x, y, z); u.uAt.value.set(x, y, z); u.uClip.value.multiplyMatrices(cam.projectionMatrix, cam.matrixWorldInverse).multiply(_t); u.uNow.value.multiplyMatrices(frame.uCurVP.value, _t); u.uWas.value.multiplyMatrices(frame.uPrevVP.value, _t); }
  // At the start of every picture: which leaves are near enough and in view, and which throw their shade.
  flush() {
    if (!this.on) return; const cam = this.engine.camera, c = [cam.position.x, cam.position.y, cam.position.z], k = min(1.6, tan(cam.fov * PI / 360) / tan(25 * PI / 180)); let r1 = min(ZONE[1] / k, WIDEST), near = this.round(c, r1); for (const h of this.all) h.n = 0; if (!near.length) { nearer.value.set(0, 0, 0); for (const h of this.all) h.mesh.visible = false; return; }
    for (let r = 0; r < 3; r++) this.at[r] = floor(c[r]) + 0.5; const [ax, ay, az] = this.at; cam.updateMatrixWorld(); const e = _vp.multiplyMatrices(cam.projectionMatrix, _t.copy(cam.matrixWorld).invert()).elements, S = []; for (const [q, s] of [[0, 1], [0, -1], [1, 1], [1, -1]]) { const p = [0, 1, 2, 3].map(j => e[j * 4 + 3] + s * e[j * 4 + q]), l = hypot(p[0], p[1], p[2]); S.push(p.map(x => x / l)); } const seen = (x, y, z, r) => { for (const p of S) if (p[0] * x + p[1] * y + p[2] * z + p[3] < -r) return false; return true; };
    // How far they may reach so that they do not become too many
    const bins = new Uint16Array(128), list = []; for (const b of near) { const left = this.left.get(b.i)?.rows, C = b.C; for (let i = 0; i < b.L.length; i++) { if (left?.[i]) continue; const o = i * 4, x = C[o], y = C[o + 1], z = C[o + 2], r = C[o + 3], d = hypot(x - c[0], y - c[1], z - c[2]) - r; if (d > r1) continue; const v = seen(x, y, z, r + 0.06); if (v) bins[min(127, max(0, floor(d * 50)))]++; list.push(b, i, d, v); } } let sum = 0; for (let i = 0; i < 128; i++) { sum += bins[i]; if (sum > MOST) { r1 = min(r1, max(0.2, i / 50)); break; } }
    const r0 = r1 * ZONE[0] / ZONE[1], rs = min(CAST / k, 0.9 * r0); nearer.value.set(r0, r1, rs);
    for (let q = 0; q < list.length; q += 4) { const b = list[q], i = list[q + 1], d = list[q + 2]; if (d > r1) continue; const x = b.foot[0] - ax, y = b.foot[1] - ay, z = b.foot[2] - az, s = b.L[i].sort, e = max(0, d) * k; if (list[q + 3]) { let l = e < FINE[0] ? 0 : e < FINE[1] ? 1 : 2; while (l < 3 && !this.views[l][s].put(b.A, i, x, y, z, PLACE)) l++; } if (d < rs) { const l = e < FINE[0] ? 0 : 1; if (!this.casts[l][s].put(b.A, i, x, y, z, PLACE)) this.casts[1][s].put(b.A, i, x, y, z, PLACE); } }
    for (const b of near) { const left = this.left.get(b.i)?.rods; b.T.forEach((P, j) => { if (left?.[j]) return; let d = 1e9, v = false; for (let n = 0; n < 3; n++) for (let q = 0; q < 4; q++) { const x = P[n][0] + (P[n + 1][0] - P[n][0]) * q / 3, y = P[n][1] + (P[n + 1][1] - P[n][1]) * q / 3, z = P[n][2] + (P[n + 1][2] - P[n][2]) * q / 3, w = hypot(x - c[0], y - c[1], z - c[2]) - 0.09; d = min(d, w); if (w < r1 && !v) v = seen(x, y, z, 0.12); } if (d > r1) return; const x = b.foot[0] - ax, y = b.foot[1] - ay, z = b.foot[2] - az; if (v) this.rods.put(b.R, j, x, y, z, POINTS); if (d < rs) this.rodCasts.put(b.R, j, x, y, z, POINTS); }); }
    for (const h of this.all) h.end();
  }
  main() {}
  shadow() {}
  // Out of the city again; the garden draws its own leaves up to the lens
  leave() { nearer.value.set(0, 0, 0); const A = this.all ?? []; drop(this.engine, this, { meshes: A.map(h => h.mesh), maps: [this.u?.tLeaf.value] }); }
}
export const openFoliage = (engine, store) => stand(new Foliage(engine, store), new Worker(new URL('./build.worker.js', import.meta.url), { type: 'module' }), 'leaves', 'leaves');
