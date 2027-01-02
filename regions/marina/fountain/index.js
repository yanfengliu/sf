// The jet in the lagoon of the Palace of Fine Arts, and any other jet like it: many thin things in layers and no cone of smoke.
//   flight.js   how every drop flies              light.js   how sun and sky look in it
// A round for every moment: one small pass works out where all drops are (a texel each), then they are drawn: those behind the stream, the stream itself, those before it, the mist. Each drop is as long as it moves while the shutter is open, and never thinner than a pixel: what it is drawn too wide it gives back in strength. So a film, which adds up many moments, and the page, which shows one, have the same amount of water.
import * as THREE from 'three';
import { COMMON, Pass, SHLIGHT, compiled, rt, tNoise } from '../../../src/engine/common.js';
import { frame, gMaterial } from '../../../src/engine/materials.js';
import { SHADOW } from '../../../src/engine/shadows.js';
import { FLIGHT, LONG, ROUND, STRAND, numbers } from './flight.js';
import { WET } from './light.js';

const WIDE = 512, V = (...v) => ({ value: new THREE.Vector4(...v) }), val = v => ({ value: v });
const SIZE = { film: [10880, 65536, 620], page: [2200, 12288, 130] }; // strands of ${STRAND} drops, drops of the splash, puffs of mist

// Where all drops are. o0: place from the jet's foot, sunlight (whole: 0 to 255) and crowd (rest). o1: speed, metres across (0: not there)
const SWARM = /* glsl */`
layout(location = 0) out vec4 o0; layout(location = 1) out vec4 o1; uniform vec3 uJetAt; uniform vec3 uSun; uniform int uJetFirst;
void main() {
  int i = int(gl_FragCoord.y) * ${WIDE} + int(gl_FragCoord.x), all = int(uJetNow.w) * ${STRAND}; bool splash = i >= uJetFirst; o0 = vec4(0.0); o1 = vec4(0.0); if (!splash && i >= all) return;
  Drop d; if (splash) d = splashOf(i - uJetFirst); else d = dropOf(i); if (!d.there) return; vec3 L = uSun; float sun = L.y > -0.01 ? sunShadow(uJetAt + d.p, L, L, 0.37) : 0.0, r = length(d.p.xz), R = 0.10 + 0.055 * max(uJetGo.x * 0.5 - d.p.y, 0.0);
  // What lies between it and the sun: the stream in the middle, the falling veil round it. So the jet has a lit side and glowing edges, and a darker middle when the sun stands behind it
  { vec2 l = L.xz / max(length(L.xz), 1e-3), q = d.p.xz - uJetFoot.xy * (1.0 - min(d.p.y * 19.62 / (uJetGo.x * uJetGo.x), 1.0)); float k = min(d.p.y * 19.62 / (uJetGo.x * uJetGo.x), 1.0), s = dot(q, l), b = dot(q, vec2(-l.y, l.x)), w1 = 0.045 + 0.17 * k, w2 = mix(0.42, 0.20, k); sun *= exp(-0.5 * (1.9 * exp(-b * b / (w1 * w1)) * (1.0 - tanh(1.2 * s / w1)) + 1.5 * exp(-b * b / (w2 * w2)) * (1.0 - tanh(1.2 * s / w2)))); }
  o0 = vec4(d.p, floor(sat(sun) * 255.0) + min(d.crowd * exp(-r * r / (R * R * 7.0)), 0.99)); o1 = vec4(d.v, d.big * (0.9 + 0.2 * d.luck)); }`;

const HEAD = /* glsl */`uniform mat4 projectionMatrix, viewMatrix; uniform vec3 uJetRel; uniform vec2 uJetPx, uJetEye; uniform float uJetSide; // the jet's foot from the camera; width of a pixel one metre away and its share of the picture; level way from the jet to the eye; 1: only what lies before the stream, -1: behind it
#ifdef CARD
uniform vec3 uJetLow; uniform vec4 uJetCard; // the eye as the water mirrors it, from the jet's foot; the card's right (x, z), half its width, its height
// Where a spot stands on the card as that eye sees it (xy), how much larger it looks there than it is (z)
vec3 onCard(vec3 p) { vec2 f = vec2(uJetCard.y, -uJetCard.x); vec3 d = p - uJetLow; float s = -dot(uJetLow.xz, f) / max(dot(d.xz, f), 0.05); vec3 h = uJetLow + d * s; return vec3(dot(h.xz, uJetCard.xy), h.y, s); }
#endif
`;
const DROPS_V = COMMON + SHLIGHT + HEAD + /* glsl */`
in vec2 position; uniform highp sampler2D tJetP, tJetV; uniform vec4 uJetNow; uniform float uJetMore; uniform sampler2D tJetSun; out vec4 vQ; flat out vec4 vL; ${WET}
void main() {
  gl_Position = vec4(2.0, 2.0, 2.0, 1.0); ivec2 at = ivec2(gl_InstanceID % ${WIDE}, gl_InstanceID / ${WIDE}); vec4 P = texelFetch(tJetP, at, 0), S = texelFetch(tJetV, at, 0); if (S.w <= 0.0) return; if (uJetSide * dot(P.xyz.xz, uJetEye) < 0.0) return;
#ifdef CARD
  vec3 rel = P.xyz - uJetLow, k = onCard(P.xyz); float px = 2.0 * uJetCard.z / CARD / k.z; vec2 run = vec2(dot(S.xz, uJetCard.xy), S.y);
#else
  vec3 rel = uJetRel + P.xyz, c = mat3(viewMatrix) * rel, w = mat3(viewMatrix) * S.xyz; float Z = -c.z; if (Z < 0.2) return; float px = Z * uJetPx.x; vec2 run = w.xy + c.xy * (w.z / Z);
#endif
  float l = length(run), h = 0.5 * l * uJetNow.y / px, R = 0.5 * S.w * uJetMore / px, D = max(R, 0.60); vec2 u = l > 1e-4 ? run / l : vec2(0.0, 1.0);
  float a = R * R * PI / (PI * D * D + 4.0 * h * D); vec2 q = position * vec2(h + D + 0.8, D + 0.8), o = u * q.x + vec2(-u.y, u.x) * q.y; vQ = vec4(q, h, D);
#ifdef CARD
  o = (k.xy + o * px * k.z) / vec2(uJetCard.z, uJetCard.w * 0.5); gl_Position = vec4(o.x, o.y - 1.0, 0.0, 1.0);
#else
  gl_Position = projectionMatrix * vec4(c.xy + o * px, c.z, 1.0);
#endif
  float luck = fract(float(gl_InstanceID) * 0.7548777), crowd = fract(P.w), sun = floor(P.w) / 255.0; vec3 way = normalize(rel); // those by themselves differ much, and now and then one throws the sun right into the eye; in the thick of it they run together
  float mark = uJetNow.x * 24.0 + luck * 61.0, blink = hash12(vec2(float(gl_InstanceID % 4093) + 0.5, mod(floor(mark), 509.0) + float(gl_InstanceID / 4093) * 3.7)) > 0.955 ? sin(PI * fract(mark)) : 0.0, tone = mix(0.48 + 0.92 * luck * luck + (luck > 0.92 ? 0.8 : 0.0), 0.80 + 0.38 * luck, smoothstep(0.25, 0.75, crowd));
  vL = vec4(wet(way, sun, textureLod(tJetSun, vec2((P.y + 0.1) / 8.0, 0.5), 0.0).r, crowd) * tone + uSunCol * sun * 0.42 * blink * blink, min(a * uJetNow.z, 1.0)); vQ.y *= sign((-u.y) * dot(mat3(viewMatrix)[0] * uSun.x + mat3(viewMatrix)[1] * uSun.y + mat3(viewMatrix)[2] * uSun.z, vec3(1.0, 0.0, 0.0)) + 1e-5); // the side of a drop that is towards the sun
}`;
// What stands before the water hides it: there is no depth buffer where this is drawn
const HID = '\n#ifndef CARD\n  if (texelFetch(tDepth, ivec2(gl_FragCoord.xy), 0).r > gl_FragCoord.z * 1.0002) discard;\n#endif\n';
const DROPS_F = COMMON + /* glsl */`in vec4 vQ; flat in vec4 vL; out vec4 o; uniform highp sampler2D tDepth; void main() { ${HID} float d = vQ.w - length(vec2(max(abs(vQ.x) - vQ.z, 0.0), vQ.y)), a = sat(d + 0.5) * vL.a; if (a < 0.002) discard; float x = vQ.y / vQ.w, s = (x - 0.45) / 0.30, glass = smoothstep(1.1, 2.6, vQ.w); o = vec4(vL.rgb * mix(1.0, 0.86 + 0.85 * exp(-s * s) - 0.30 * x * x, glass) * a, 1.0 - a); }`;

// The stream from the mouth to where it comes apart: a band that follows its middle and faces the eye, lit as if it were round. Its marks belong to the water, not to the place: they shoot up with it, long at the mouth and crowded together higher up
const OLD = 0.90, STREAM_V = COMMON + SHLIGHT + HEAD + FLIGHT + /* glsl */`
in vec2 position; out vec4 vS; out vec3 vRel; out vec3 vAcross; flat out vec3 vEye;
void main() {
  float a = position.y * ${OLD.toFixed(2)} * uJetGo.x / GR; vec3 v, p = stream(a, v);
#ifdef CARD
  vec3 rel = p - uJetLow;
#else
  vec3 rel = uJetRel + p;
#endif
  vec3 u = normalize(v + vec3(0.0, 0.3, 0.0)), e = normalize(rel), s = normalize(cross(u, e)); float r = uJetGo.y * inversesqrt(max(v.y / uJetGo.x, 0.10)) + 0.135 * a * uJetGo.w; vS = vec4(position.x * 1.5, a, r, p.y); rel += s * position.x * 1.5 * r; vRel = rel; vAcross = s;
#ifdef CARD
  vec3 k = onCard(p); vec2 o = vec2(k.x + position.x * 1.5 * r * k.z, k.y) / vec2(uJetCard.z, uJetCard.w * 0.5); gl_Position = vec4(o.x, o.y - 1.0, 0.0, 1.0);
#else
  gl_Position = projectionMatrix * vec4(mat3(viewMatrix) * rel, 1.0);
#endif
}`;
const STREAM_F = COMMON + SHLIGHT + FLIGHT + WET + /* glsl */`
in vec4 vS; in vec3 vRel, vAcross; out vec4 o; uniform sampler2D tJetSun; uniform highp sampler2D tDepth; uniform vec2 uJetPx;
void main() { ${HID}  float a = vS.y, born = uJetNow.x - a, x = vS.x, top = uJetGo.x / GR, k = a / top, side = x < 0.0 ? 0.0 : 37.0; vec3 d = normalize(vRel);
  // Ragged edge: fingers that the air tears off, finer near the mouth
  float e1 = vnoise(vec2(born * 64.0, side)), e2 = vnoise(vec2(born * 171.0, side + 5.0)), e3 = vnoise(vec2(born * 23.0, side + 9.0)), rag = mix(0.05, 0.40, smoothstep(0.03, 0.45, k)), edge = 1.0 - rag * 0.55 + rag * (e1 * 0.55 + e2 * 0.40 + e3 * 0.35 - 0.25), X = abs(x) / edge, w = max(fwidth(x) * 0.8, 0.02 + 0.10 * k); float a0 = smoothstep(1.0 + w, 1.0 - w, X);
  float ang = asin(clamp(x / edge, -1.0, 1.0)), s1 = vnoise(vec2(ang * 7.0 + 3.0, born * 11.0)), s2 = vnoise(vec2(ang * 19.0 + 40.0, born * 17.0)), s3 = vnoise(vec2(ang * 43.0, born * 29.0 + 9.0)), lump = vnoise(vec2(ang * 2.6 + 70.0, born * 46.0)), strand = s1 * 0.40 + s2 * 0.35 + s3 * 0.25;
  float gone = smoothstep(0.50, 0.98, k + (strand - 0.5) * 0.5); float al = a0 * (1.0 - gone) * mix(0.97, 0.80, smoothstep(0.0, 0.6, k)) * mix(1.0, 0.72 + 0.28 * smoothstep(0.30, 0.55, strand), smoothstep(0.1, 0.6, k)); if (al < 0.004) discard;
  vec3 back = normalize(vec3(-d.x, 0.0, -d.z)), N = normalize(vAcross * (x / edge + (s2 - 0.5) * 0.5) + back * sqrt(max(1.0 - min(X * X, 1.0), 0.0)) + vec3(0.0, (lump - 0.5) * 0.9, 0.0)); float sun = textureLod(tJetSun, vec2((vS.w + 0.1) / 8.0, 0.5), 0.0).r, nl = dot(N, uSun), c = dot(d, uSun), thin = 1.0 - min(X * X, 1.0);
  // White water: what comes back on the side of the sun, what gets through to the other one, and at the thin edges the drops' own glow against the sun
  float ridge = s2 * 0.45 + s3 * 0.25 + lump * 0.30, white = mix(0.60, 1.0, smoothstep(0.0, 0.25, k)) * (0.36 + 1.15 * smoothstep(0.24, 0.72, ridge)), back_ = mix(0.26, 0.40, smoothstep(-0.05, -0.80, c)) * sat(nl * 0.75 + 0.25), through = 0.070 * (1.0 - 0.45 * thin) * sat(0.55 - 0.45 * nl), rim = drop1(c) * 0.60 * exp(-3.6 * thin) * (0.3 + 1.2 * s2);
  vec3 L = uSunCol * sun * ((back_ + through) * white + rim) + (skyIrr(N) * 0.62 + skyIrr(vec3(0.0, 1.0, 0.0)) * 0.22) * (0.66 + 0.42 * strand) * vec3(0.965, 1.0, 0.99); o = vec4(L * al, 1.0 - al); }`;

// Mist: what is too fine to be seen as drops. Puffs that come off the crown and the falling veil, go with every breath of the wind, open and thin out. Seen against the sun they shine.
const MIST_V = COMMON + SHLIGHT + HEAD + FLIGHT + WET + /* glsl */`
in vec2 position; uniform sampler2D tJetSun; uniform float uJetMist; out vec4 vM; flat out vec4 vT;
float haze(float c) { return 0.55 * 0.0795775 * (1.0 - 0.7225) / pow(1.7225 - 1.7 * c, 1.5) + 0.45 * 0.0795775 * 0.96 / pow(1.04 - 0.4 * c, 1.5); }
void main() {
  gl_Position = vec4(2.0, 2.0, 2.0, 1.0); uint i = uint(gl_InstanceID); float u = fract(float(gl_InstanceID) * 0.61803399 + 0.13), q = uJetNow.x / ${(2 * ROUND).toFixed(2)} + u, c0 = floor(q), t = (q - c0) * ${(2 * ROUND).toFixed(2)}; uint C = uint(int(c0) % ${Math.round(LONG / ROUND / 2)}); vec3 h = lot(i, C, 21u), g = lot(i, C, 22u), m = lot(i, C, 23u); float life = 1.1 + 2.6 * h.x, s = uJetNow.x - t; if (t > life) return;
  float y = uJetGo.z + (uJetGo.x * uJetGo.x / (2.0 * GR)) * (h.y < 0.55 ? 1.02 - 0.5 * h.z * h.z : 0.9 * h.z), turn = g.x * 6.2831853, r = (0.10 + 0.42 * (1.0 - h.z)) * sqrt(g.y); vec3 p = vec3(cos(turn) * r, y, sin(turn) * r), v = vec3(cos(turn) * 0.25, 0.2 - 1.6 * g.z * step(0.55, h.y), sin(turn) * 0.25); vec2 w, way; float tau = 0.05 + 0.12 * m.x; loose(p, v, s, t, tau); p.y = max(p.y, 0.04 + 0.1 * m.y); { vec3 b = sway(s + t * 0.6, 0.75, 30u + i % 7u); p += b * vec3(0.10, 0.06, 0.10) * t; }
  float size = (0.10 + 0.13 * m.y) * (1.0 + 1.15 * t), k = t / life, thick = smoothstep(0.0, 0.12, k) * (1.0 - k) * (1.0 - k); vec3 rel = uJetRel + p, c = mat3(viewMatrix) * rel; float Z = -c.z; if (Z < 0.35) return; thick *= smoothstep(0.35, 1.6, Z);
  float a = turn * 3.0 + t * (m.z - 0.5) * 1.5, ca = cos(a), sa = sin(a); vec2 o = position * size; vM = vec4(position, mat2(ca, sa, -sa, ca) * position * 0.9 + vec2(float(i % 61u) * 3.7, h.z * 50.0)); c.xy += o; gl_Position = projectionMatrix * vec4(c, 1.0); vec3 d = normalize(rel); float sun = textureLod(tJetSun, vec2((p.y + 0.1) / 8.0, 0.5), 0.0).r;
  vT = vec4(uSunCol * sun * haze(dot(d, uSun)) + around(d) * 0.55, thick * 0.0016 * uJetMist / (size * size)); }`;
const MIST_F = COMMON + /* glsl */`in vec4 vM; flat in vec4 vT; out vec4 o; uniform highp sampler2D tDepth; void main() { ${HID} float r = dot(vM.xy, vM.xy); if (r > 1.0) discard; float n = vnoise(vM.zw * 2.2) * 0.55 + vnoise(vM.zw * 5.1 + 9.0) * 0.30 + vnoise(vM.zw * 11.7 + 4.0) * 0.15, a = (1.0 - r) * (1.0 - r) * smoothstep(0.22, 0.80, n + 0.16 * (1.0 - r)) * vT.a; a = 1.0 - exp(-a); if (a < 0.0015) discard; o = vec4(vT.rgb * a, 1.0 - a); }`;

// Sunlight on the axis, a texel every quarter of a metre: for the stream and the mist, which are soft
const SHINE = /* glsl */`in vec2 vUv; out vec4 o; uniform vec3 uJetAt, uSun; void main() { vec3 p = uJetAt + vec3(0.0, vUv.x * 8.0 - 0.1, 0.0); o = vec4(uSun.y > -0.01 ? sunShadow(p, uSun, uSun, 0.5) : 0.0); }`;

// The nozzle: a bronze bottle with a narrow neck, dull with lime and algae
const PROFILE = [[0.050, -0.30], [0.052, 0.02], [0.060, 0.06], [0.064, 0.11], [0.060, 0.155], [0.046, 0.19], [0.033, 0.215], [0.029, 0.245], [0.030, 0.270], [0.041, 0.276], [0.042, 0.300], [0.038, 0.306], [0.037, 0.328], [0.031, 0.332], [0.029, 0.318]];
const NOZZLE_V = 'in vec3 position, normal; out vec3 vO; void main() { vO = position; vec3 p = (modelMatrix * vec4(position, 1.0)).xyz; emit(p, p, normal); }';
const NOZZLE_F = /* glsl */`in vec3 vO; void main() { float a = atan(vO.z, vO.x), n = vnoise(vec2(a * 3.0, vO.y * 30.0)) * 0.6 + vnoise(vec2(a * 9.0, vO.y * 110.0)) * 0.4, run = smoothstep(0.45, 0.75, vnoise(vec2(a * 6.0, vO.y * 5.0))), slime = smoothstep(0.16, 0.0, vO.y + 0.05 * n); vec3 c = mix(vec3(0.055, 0.048, 0.030), vec3(0.030, 0.040, 0.016), slime); c = mix(c, vec3(0.17, 0.165, 0.14), 0.55 * run * smoothstep(0.35, 0.65, n)); writeG(c, normalize(normalize(vN) + vec3(n - 0.5, 0.0, 0.5 - n) * 0.25), mix(0.16, 0.38, n), 0.0, 0.0, 0.0, 1.0); }`;

// How the jet looks from the water, for whoever follows mirrored rays (engine.mirrors): what it adds to them, and how much of what lies behind gets through
const SEEN = /* glsl */`uniform sampler2D tJetCard; uniform vec3 uJetAt; uniform vec4 uJetCard;
vec4 jetSeen(vec3 from, vec3 dir, float far) { vec2 f = vec2(uJetCard.y, -uJetCard.x); float k = dot(dir.xz, f); if (k < 0.05) return vec4(0.0, 0.0, 0.0, 1.0); float t = dot(uJetAt.xz - from.xz, f) / k; if (t < 0.0 || t > far) return vec4(0.0, 0.0, 0.0, 1.0); vec3 h = from + dir * t - uJetAt; vec2 u = vec2(dot(h.xz, uJetCard.xy) / uJetCard.z * 0.5 + 0.5, h.y / uJetCard.w); return u.x < 0.0 || u.x > 1.0 || u.y < 0.0 || u.y > 1.0 ? vec4(0.0, 0.0, 0.0, 1.0) : textureLod(tJetCard, u, 0.0); }`;
const CARD = [640, 1536], OLD_CLEAR = new THREE.Color(), BALL = new THREE.Sphere(), FRUSTUM = new THREE.Frustum(), SEES = new THREE.Matrix4();

const forward = (name, uniforms, vertexShader, fragmentShader, defines = {}) => new THREE.RawShaderMaterial({ glslVersion: THREE.GLSL3, name, side: THREE.DoubleSide, transparent: true, depthTest: false, depthWrite: false, blending: THREE.CustomBlending, blendSrc: THREE.OneFactor, blendDst: THREE.SrcAlphaFactor, blendEquation: THREE.AddEquation, blendSrcAlpha: THREE.ZeroFactor, blendDstAlpha: THREE.SrcAlphaFactor, blendEquationAlpha: THREE.AddEquation, uniforms, vertexShader, fragmentShader, defines: { NOISE: 1, ...defines } });
const quad = count => { const g = new THREE.InstancedBufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(new Float32Array([-1, -1, 1, -1, 1, 1, -1, 1]), 2)); g.setIndex([0, 1, 2, 0, 2, 3]); g.instanceCount = count; g.boundingSphere = new THREE.Sphere(new THREE.Vector3(), 1e5); return g; };

export default class Fountain {
  // f: entry of jets.list.js. at: [x, z], water: its level; jet: numbers for flight.js
  constructor(engine, f) { this.e = engine; this.f = f; this.at = new THREE.Vector3(f.at[0], f.water, f.at[1]); this.on = false; this.rows = {}; this.parts = []; }
  open() { return this.ready ??= this.build().catch(err => { console.error('[sf] fountain', err); }); }
  async build() {
    const e = this.e, n = numbers(this.f.jet), g = n.gusts.map(v => new THREE.Vector4(...v));
    const u = this.u = { ...e.view, ...e.skyU, ...e.ambient, tNoise, uJetNow: V(0, 0.01, 1, 1), uJetGo: V(...n.go), uJetAir: V(...n.air), uJetGust: val(g), uJetAt: val(this.at), uJetFoot: V(...n.foot), uJetRel: val(new THREE.Vector3()), uJetPx: val(new THREE.Vector2(1, 1)), uJetEye: val(new THREE.Vector2(1, 0)), uJetMore: val(1), uJetMist: val(1), uJetFirst: val(0), tJetP: val(null), tJetV: val(null), tJetSun: val(null), tJetCard: val(null), uJetLow: val(new THREE.Vector3()), uJetCard: V(1, 0, 1.5, n.go[0] ** 2 / 19.62 + 0.9) };
    this.swarm = new Pass(SHADOW + FLIGHT + SWARM, { ...e.shadows.uniforms, ...u }, { name: 'jet-swarm' }); this.shine = new Pass(SHADOW + SHINE, { ...e.shadows.uniforms, ...u }, { name: 'jet-sun' }); this.sun = rt(32, 1); u.tJetSun.value = this.sun.texture;
    const sided = s => ({ ...u, uJetSide: val(s) }), far = forward('jet-drops', sided(-1), DROPS_V, DROPS_F), near = forward('jet-drops', sided(1), DROPS_V, DROPS_F), stream = forward('jet-stream', { ...u, uJetSide: val(0) }, STREAM_V, STREAM_F), mist = forward('jet-mist', { ...u, uJetSide: val(0) }, MIST_V, MIST_F);
    const band = new THREE.BufferGeometry(), P = [], I = []; for (let j = 0; j <= 96; j++) { P.push(-1, j / 96, 1, j / 96); if (j) { const a = j * 2 - 2; I.push(a, a + 1, a + 3, a, a + 3, a + 2); } } band.setAttribute('position', new THREE.BufferAttribute(new Float32Array(P), 2)); band.setIndex(I); band.boundingSphere = new THREE.Sphere(new THREE.Vector3(), 1e5);
    const on = { CARD: CARD[0].toFixed(1) }, low = [forward('jet-card', sided(-1), DROPS_V, DROPS_F, on), forward('jet-card-stream', { ...u, uJetSide: val(0) }, STREAM_V, STREAM_F, on), forward('jet-card', sided(1), DROPS_V, DROPS_F, on)];
    const bronze = gMaterial({ name: 'jet-nozzle', vert: NOZZLE_V, frag: NOZZLE_F }).main; await compiled(e.r, this.swarm, this.shine, far, near, stream, mist, bronze, ...low);
    const put = (geo, mat, order) => { const m = new THREE.Mesh(geo, mat); m.name = mat.name; m.frustumCulled = false; m.matrixAutoUpdate = false; m.visible = false; m.renderOrder = order; e.forward.add(m); return m; }; this.drops = quad(0); this.puffs = quad(0); this.meshes = [put(this.drops, far, 20), put(band, stream, 21), put(this.drops, near, 22), put(this.puffs, mist, 23)];
    const lathe = new THREE.LatheGeometry(PROFILE.map(([x, y]) => new THREE.Vector2(x, y)), 40), nozzle = new THREE.Mesh(lathe, bronze); nozzle.name = 'jet-nozzle'; nozzle.position.copy(this.at); nozzle.position.y += n.go[2] - 0.332; nozzle.updateMatrixWorld(true); nozzle.visible = false; nozzle.geometry.computeBoundingSphere(); e.opaque.add(nozzle); this.nozzle = nozzle; this.low = new THREE.Scene(); this.low.matrixWorldAutoUpdate = false; for (const [i, m] of low.entries()) { const o = new THREE.Mesh(i === 1 ? band : this.drops, m); o.frustumCulled = false; o.matrixAutoUpdate = false; o.renderOrder = i; this.low.add(o); } { const list = e.mirrors ??= [], n = list.length || '', own = s => s.replace(/\b(jetSeen|tJetCard|uJetAt|uJetCard)\b/g, `$1${n}`); list.push({ name: own('jetSeen'), glsl: own(SEEN), uniforms: { [own('tJetCard')]: u.tJetCard, [own('uJetAt')]: u.uJetAt, [own('uJetCard')]: u.uJetCard } }); } // all of them stand in one shader: each jet has names of its own
    this.top = n.go[0] ** 2 / 19.62; (e.sets ??= []).push(this); this.on = true;
  }
  // As many drops as the picture is worth
  crowd(kind) { if (this.kind === kind) return; this.kind = kind; const [strands, splash, puffs] = SIZE[kind], first = Math.ceil(strands * STRAND / WIDE) * WIDE, h = (first + splash) / WIDE; this.rows[kind] ??= rt(WIDE, h, { type: THREE.FloatType, filter: THREE.NearestFilter, count: 2 }); const t = this.rows[kind], u = this.u; u.tJetP.value = t.textures[0]; u.tJetV.value = t.textures[1]; u.uJetFirst.value = first; u.uJetNow.value.w = strands; this.drops.instanceCount = first + splash; this.puffs.instanceCount = puffs; const more = SIZE.film[0] / strands; u.uJetMore.value = more ** 0.30; u.uJetNow.value.z = more ** 0.40; u.uJetMist.value = SIZE.film[2] / puffs; for (const k in this.rows) if (k !== kind && kind === 'page') { this.rows[k].dispose(); delete this.rows[k]; } }
  show(on) { this.shown = on; if (this.on) for (const m of [...this.meshes, this.nozzle, ...this.parts]) m.visible = on; }
  // The engine asks before it draws anything (e.sets): the camera stands and the sun's shade is up to date by then
  main(cam) {
    if (!this.on || !this.shown) return; const e = this.e, u = this.u, s = e.shutter, r = e.r, was = r.getRenderTarget(), time = frame.uTime.value; this.crowd(s ? 'film' : 'page');
    { BALL.center.copy(this.at); BALL.center.y += 2.5; BALL.radius = this.top + 2; const seen = !!s || e.mirrored || FRUSTUM.setFromProjectionMatrix(SEES.multiplyMatrices(cam.projectionMatrix, cam.matrixWorldInverse)).intersectsSphere(BALL); for (const m of this.meshes) m.visible = seen; if (!seen) return; }
    if (!s) { const [strands] = SIZE.page, d = this.at.distanceTo(cam.position), few = Math.min(1, 45 / d), n = Math.max(240, Math.round(strands * few)), more = SIZE.film[0] / n; u.uJetNow.value.w = n; this.drops.instanceCount = d > 70 ? n * STRAND : u.uJetFirst.value + SIZE.page[1]; u.uJetMore.value = more ** 0.30; u.uJetNow.value.z = more ** 0.40; this.meshes[3].visible = d < 160; }
    u.uJetNow.value.x = (time % LONG + LONG) % LONG; u.uJetNow.value.y = s ? s.dt * s.share / (s.raw ? s.n : 1) : 1 / 80; u.uJetRel.value.subVectors(this.at, cam.position); u.uJetPx.value.set(2 * Math.tan(cam.fov * Math.PI / 360) / e.h, 2 / e.h); { const q = u.uJetRel.value, l = Math.hypot(q.x, q.z) || 1; u.uJetEye.value.set(-q.x / l, -q.z / l); }
    this.shine.render(r, this.sun); this.swarm.render(r, this.rows[this.kind]);
    if (s?.raw || e.mirrored) { // the jet as the water sees it
      const q = u.uJetEye.value, was = r.getClearAlpha(); r.getClearColor(OLD_CLEAR); u.uJetLow.value.copy(u.uJetRel.value).negate(); u.uJetLow.value.y *= -1; u.uJetCard.value.x = q.y; u.uJetCard.value.y = -q.x; const c = this.card ??= rt(...CARD); u.tJetCard.value = c.texture; r.setRenderTarget(c); r.setClearColor(0, 1); r.clear(true, false, false); r.render(this.low, cam); r.setClearColor(OLD_CLEAR, was);
    }
    r.setRenderTarget(was);
  }
  shadow() {}
}
