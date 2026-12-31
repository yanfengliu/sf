// Steam and smoke: flues and kitchen hoods on the roofs, vents, laundries, manholes over the steam mains downtown. Where the puffs are: plume.js. Here they are drawn.
// No sheets that turn to the camera. Every ray goes through the plume in steps as long as the plume is wide there, asks at each how thick the droplets hang and how much light they send its way. One may stand beside it, over it or in it.
// The droplets are drawn where the air is that carries them: a spot of the plume knows from where in the mouth its air came and when it left. Billows therefore move with the wind, open as they rise and never slide. They grow with the plume: one size of eddies gives way to the next larger one (level).
// Steam ends where the air has swallowed it: what is thinner than that is gone, not faint. So a plume frays into wisps and has no outline.
//   const s = new Steam(engine); await s.open(soft); const mine = s.add([{ at: [x, y, z], kind: 'flue' }, …]); … s.update(hour, day, eye) before every picture; s.remove(mine)
import * as THREE from 'three';
import { dataTexture } from '../../../engine/batch.js';
import { COMMON, GAIN, Pass, SHLIGHT, compiled, rt } from '../../../engine/common.js';
import { HEADS, SPREAD, lampU } from '../../../engine/lamps.near.js';
import * as SMALL from '../../../engine/lamps.small.js';
import { AROUND, GRID, PHOTOCELL, REACH } from '../../../engine/lamps.table.js';
import { frame, gMaterial } from '../../../engine/materials.js';
import { VIEW } from '../../../engine/renderer.js';
import { SHADOW } from '../../../engine/shadows.js';
import { AERIAL, LUX, SKY_SAMPLE } from '../../../engine/sky.js';
import { guard } from './guard.js';
import { NODES, Plume, SPAN, ball, chill, hull, working } from './plume.js';

export const MOST = 56, REACHES = 420; // plumes in one picture; metres from which the largest are drawn
const WIDE = 32, HEAD = NODES + 2, HULL = HEAD + 3, ROUND = HULL + 8, LEVELS = 10, FIRST = 1 / 64, num = v => (Number.isInteger(v) ? v + '.0' : String(v)); // tPlume, two rows for each plume. First row: a place before the mouth, NODES places with their radius, one after the end; three texels for the plume as a whole; the eight corners of its hull; a ball round all of it. Second row: how thick it is at each place
// Billows without seams, 64 x 64 x 64: r rounded heads with creases between them, g the same finer, b and a two ways aside
const BILLOWS = /* glsl */`
in vec2 vUv; out vec4 o; uniform float uLayer; const float N = 64.0;
uvec3 mixed(uvec3 v) { v = v * 1664525u + 1013904223u; v.x += v.y * v.z; v.y += v.z * v.x; v.z += v.x * v.y; v ^= v >> 16u; v.x += v.y * v.z; v.y += v.z * v.x; v.z += v.x * v.y; return v; }
vec3 lots(ivec3 i, int P, int s) { i = ((i % P) + P) % P; return vec3(mixed(uvec3(i + ivec3(s * 31, s * 57, s * 13))) >> 8u) / 16777216.0; }
float waves(vec3 x, int P, int s) { ivec3 i = ivec3(floor(x)); vec3 f = fract(x), u = f * f * f * (f * (f * 6.0 - 15.0) + 10.0); float c[8]; for (int k = 0; k < 8; k++) { ivec3 d = ivec3(k & 1, (k >> 1) & 1, k >> 2); vec3 g = lots(i + d, P, s) * 2.0 - 1.0; c[k] = dot(normalize(g + 1e-4), f - vec3(d)); } return mix(mix(mix(c[0], c[1], u.x), mix(c[2], c[3], u.x), u.y), mix(mix(c[4], c[5], u.x), mix(c[6], c[7], u.x), u.y), u.z); }
float cells(vec3 x, int P, int s) { ivec3 i = ivec3(floor(x)); vec3 f = fract(x); float m = 9.0; for (int k = 0; k < 27; k++) { ivec3 d = ivec3(k % 3, (k / 3) % 3, k / 9) - 1; vec3 q = vec3(d) + lots(i + d, P, s) - f; m = min(m, dot(q, q)); } return sqrt(m); }
void main() {
  vec3 p = vec3(gl_FragCoord.xy, uLayer + 0.5) / N; float w = waves(p * 4.0, 4, 1) + 0.5 * waves(p * 8.0, 8, 2) + 0.25 * waves(p * 16.0, 16, 3), h = 1.0 - (cells(p * 4.0, 4, 4) * 0.62 + cells(p * 8.0, 8, 5) * 0.26 + cells(p * 16.0, 16, 6) * 0.12);
  float a = sat(0.5 + (w * 0.62 + (h - 0.44) * 1.25)), b = sat(0.5 + ((1.0 - (cells(p * 8.0, 8, 7) * 0.6 + cells(p * 16.0, 16, 8) * 0.4)) - 0.44) * 1.7 + waves(p * 12.0, 12, 9) * 0.35);
  o = vec4(a, b, sat(0.5 + waves(p * 3.0, 3, 10) * 0.75 + waves(p * 6.0, 6, 11) * 0.38), sat(0.5 + waves(p * 3.0, 3, 12) * 0.75 + waves(p * 6.0, 6, 13) * 0.38)); }`;

// The small lamps as the steam sees them (engine/lamps.small.js): show windows, lit signs, awnings, lanterns. Each is a line of light, and a spot in the air is lit from all sides alike
const SMALLER = SMALL.SOURCE ? SMALL.SOURCE.replace('uniform float uDusk;', '') + /* glsl */`uniform highp usampler2D tSmallCell, tSmallList; uniform float uSmall;
void smaller(vec3 p, inout vec3 sum, inout vec3 way, inout float all) {
  if (uSmall < 0.5) return; ivec2 c = ivec2(floor((p.xz - vec2(${GRID.x0}.0, ${GRID.z0}.0)) / ${GRID.cell}.0)); if (c.x < 0 || c.y < 0 || c.x >= ${GRID.n} || c.y >= ${GRID.n}) return; uint e = texelFetch(tSmallCell, c, 0).r; int n = int(e & 127u), first = int(e >> 7);
  for (int j = 0; j < n; j++) { int q = first + j, i = int(texelFetch(tSmallList, ivec2(q & 2047, q >> 11), 0).r & 262143u); uvec4 K = sourceOf(i); /* the higher bits say which part of the square it reaches */ vec3 l = placeOf(K) - p; float h = float(K.w & 127u) * 0.05, reach = float((K.w >> 22) & 31u) + 1.0, drop = float(K.w >> 27) * 0.5; if (l.y > drop + 0.3 || dot(l, l) > (reach + h) * (reach + h)) continue;
    vec2 f = facing(K); vec3 t = vec3(-f.y, 0.0, f.x), b = l + t * clamp(-dot(l, t), -h, h); float D2 = dot(b, b), w = D2 / (reach * reach); if (w >= 1.0) continue; float on = burns(K.w), D = sqrt(D2); if (on > 0.0) on *= lobe(int(K.z >> 29), f, -b / max(D, 1e-3)); if (on <= 0.0) continue; w = 1.0 - w * w;
    vec3 I = candelas(K) * (on * w * w / (D * sqrt(D2 + h * h) + 0.12)); float E = lum(I); sum += I; way += b / max(D, 1e-3) * E; all += E; } }
` : '';
// Light at every place of every plume, once a picture: how much of the sun gets there; what lamps send, and from where
const SHINE = GAIN + PHOTOCELL + SPREAD + HEADS + SMALLER + /* glsl */`
uniform highp sampler2D tPlume; uniform highp usampler2D tLampCell, tLampList; uniform float uLamps; uniform vec3 uSun, uSunCol; layout(location = 0) out vec4 o0; layout(location = 1) out vec4 o1; layout(location = 2) out vec4 o2;
void main() {
  ivec2 q = ivec2(gl_FragCoord.xy); vec3 p = texelFetch(tPlume, ivec2(${HEAD}, q.y * 2), 0).xyz + texelFetch(tPlume, ivec2(q.x + 1, q.y * 2), 0).xyz; o0 = vec4(uSunCol * (uSun.y > -0.01 ? sunShadow(p, uSun, uSun, 0.5) : 0.0), 1.0); vec3 sum = vec3(0.0), way = vec3(0.0); float all = 0.0;
  if (uLamps > 0.5 && uDusk < -2.2) { ivec2 c = ivec2(floor((p.xz - vec2(${GRID.x0}.0, ${GRID.z0}.0)) / ${GRID.cell}.0)); if (c.x >= 0 && c.y >= 0 && c.x < ${GRID.n} && c.y < ${GRID.n}) { uint e = texelFetch(tLampCell, c, 0).r; int n = min(int(e & 127u), 24), first = int(e >> 7);
    for (int j = 0; j < n; j++) { int k = first + j, i = int(texelFetch(tLampList, ivec2(k & 2047, k >> 11), 0).r); vec4 H = headOf(i); vec3 l = H.xyz - p; float r2 = dot(l, l), t = r2 / ${num(REACH * REACH)}; if (t > 1.0) continue; vec4 K = kindOf(i); float on = lampOn(K.y); if (on <= 0.0) continue; t = 1.0 - t * t; vec3 L = l * inversesqrt(max(r2, 1e-4)); float E = on * t * t * sent(H, K, -L) / max(r2, 0.4); sum += uTone[int(K.z) >> 3] * E; way += L * E; all += E; } } }
${SMALLER ? '  smaller(p, sum, way, all);\n' : ''}  o1 = vec4(sum * uGain, 1.0); o2 = vec4(all > 0.0 ? way / all : vec3(0.0), 1.0); }`;

const VERT = /* glsl */`precision highp float; precision highp int; precision highp sampler2D; in vec3 position; uniform mat4 projectionMatrix, viewMatrix; uniform vec3 uCam; uniform sampler2D tPlume; flat out int vRow; flat out float vNear; void main() { vRow = gl_InstanceID; vec4 b = texelFetch(tPlume, ivec2(${ROUND}, gl_InstanceID * 2), 0); vNear = length(b.xyz - uCam) - b.w; gl_Position = projectionMatrix * viewMatrix * vec4(texelFetch(tPlume, ivec2(${HULL} + gl_VertexID, gl_InstanceID * 2), 0).xyz + position * 0.0, 1.0); }`;
const FRAG = COMMON + GAIN + VIEW + SKY_SAMPLE + AERIAL + SHLIGHT + /* glsl */`
flat in int vRow; flat in float vNear; out vec4 o; uniform highp sampler2D tPlume; uniform sampler2D tSun, tLamp, tWay, tAround; uniform sampler3D tBillow; uniform float uPhase[${LEVELS}]; uniform vec2 uDrift; uniform float uPx, uDusk; // uPhase: how far each size of eddies has come at the mouth; uDrift: where the wind blows; uPx: width of a pixel one metre away
const float LAST = ${num(NODES - 1)}, ACROSS = 2.3, ON = 0.5; // so many radii to one cube of billows; half of the light that droplets turn aside goes on so nearly straight that it still counts as what lies behind: a light wall loses its lines behind steam, it does not turn dark. Only the light of one direction that is turned aside once is reckoned without that half; what comes from all sides, or has been turned aside many times, is not: a thick cloud is as bright as white paint
float ahead(float c, float g) { float g2 = g * g; return (1.0 - g2) * 0.0795775 / pow(max(1.0 + g2 - 2.0 * g * c, 1e-3), 1.5); }
float phase(float c) { return 0.55 * ahead(c, 0.80) + 0.45 * ahead(c, 0.12); } // droplets send most of the light on nearly straight: against the sun and before a lamp steam shines
// The billows a spot is in. a: where in the mouth its air came from, t: seconds since it left, f: how many cubes of billows pass there in a second. Two sizes of eddies, the finer one giving way as the plume opens and slows down. Whatever moves with the air keeps its place in them
vec4 billows(vec2 a, float t, float f, float lod, float seed) { float l = clamp(log2(f * ${num(1 / FIRST)}) - 0.6, 0.0, ${num(LEVELS - 1.001)}); int k = int(l); float w = smoothstep(0.0, 1.0, l - float(k)), g = ${num(FIRST)} * exp2(float(k)); vec2 s = a + vec2(0.37, 0.61) * float(k) + seed; vec4 p = textureLod(tBillow, vec3(s, uPhase[k] - t * g + seed), lod), q = textureLod(tBillow, vec3(s + vec2(0.37, 0.61), uPhase[k + 1] - t * g * 2.0 + seed), lod);
  return 0.5 + (mix(p, q, w) - 0.5) * inversesqrt(w * w + (1.0 - w) * (1.0 - w)); }
float form(float r, float g, float torn) { return max(0.0, 1.0 + torn * (r * 0.72 + g * 0.44 - 0.58)); }
// How much of it can be seen. The thinner it has become, the more of it the air has swallowed; nowhere does it end with an edge
float seen(float x, float gone) { return x * x / (x + gone + 1e-5); }
void main() {
  // A: middle of the mouth, seconds the plume lasts. B: droplets (what stops light, a metre), what the air swallows, chance number, radius of the mouth. C: metres until it turns white, share of the sky, how much of it is shown, length of a step in radii
  int row = vRow * 2; vec4 A = texelFetch(tPlume, ivec2(${HEAD}, row), 0), B = texelFetch(tPlume, ivec2(${HEAD + 1}, row), 0), C = texelFetch(tPlume, ivec2(${HEAD + 2}, row), 0);
  vec2 uv = gl_FragCoord.xy / uRes; vec3 ray = rayAt(uv); float rl = length(ray); vec3 d = ray / rl, eye = uCam - A.xyz; float z = texelFetch(tDepth, ivec2(gl_FragCoord.xy), 0).r, end = z > 0.0 ? linZ(z) * rl : 1e6; if (end < vNear) discard; /* a house stands before all of it */
  // From where to where the ray can meet it: the balls round its places
  vec2 s = vec2(1e6, 0.0); for (int i = 1; i <= ${NODES}; i++) { vec4 n = texelFetch(tPlume, ivec2(i, row), 0); vec3 m = eye - n.xyz; float b = dot(m, d), h = b * b - dot(m, m) + n.w * n.w * 1.21; if (h > 0.0) { h = sqrt(h); s = vec2(min(s.x, -b - h), max(s.y, -b + h)); } }
  s = vec2(max(s.x, 0.0), min(s.y, end)); if (s.y <= s.x) discard;
  // The place of the plume next to where the ray comes in
  float u = 0.0; { float near = 1e9; vec3 p = eye + d * s.x; for (int i = 1; i <= ${NODES}; i++) { vec4 n = texelFetch(tPlume, ivec2(i, row), 0); float q = length(p - n.xyz) - n.w; if (q < near) { near = q; u = float(i - 1); } } }
  float T = 1.0, t = s.x, sunny = phase(dot(d, uSun)), at = 0.0, sum = 0.0; vec3 L = vec3(0.0), up = skyIrr(vec3(0.0, 1.0, 0.0)) * C.y, low = mix(up * 0.35, skyIrr(vec3(0.0, -1.0, 0.0)), 0.5), side = vec3(-uDrift.y, 0.0, uDrift.x);
  { vec3 city = textureLod(tAround, (A.xz - vec2(${GRID.x0}.0, ${GRID.z0}.0)) / ${num(AROUND.n * AROUND.cell)}, 0.0).rgb; low += city * city * ${(AROUND.full * LUX / Math.PI).toExponential(4)} * (1.0 - smoothstep(-4.4, -2.2, uDusk)) * uGain; }
  for (int n = 0; n < 48; n++) {
    // Where on the way of the plume this spot is: one step along it towards the nearest point
    vec3 p = eye + d * t; float i0 = clamp(floor(u + 0.5), 0.0, LAST), f = u - i0; int i = int(i0) + 1; vec3 w = vec3(0.5 * (0.5 - f) * (0.5 - f), 0.75 - f * f, 0.5 * (0.5 + f) * (0.5 + f)), v = vec3(f - 0.5, -2.0 * f, f + 0.5);
    vec4 a = texelFetch(tPlume, ivec2(i - 1, row), 0), b = texelFetch(tPlume, ivec2(i, row), 0), c = texelFetch(tPlume, ivec2(i + 1, row), 0), P = a * w.x + b * w.y + c * w.z, D = a * v.x + b * v.y + c * v.z;
    vec3 q = p - P.xyz; float dd = max(dot(D.xyz, D.xyz), 1e-8), du = clamp(dot(q, D.xyz) / dd, -1.2, 1.2), ul = clamp(u + du, 0.0, LAST), len = sqrt(dd); vec3 X = D.xyz / len, away = q - X * dot(q, X); float R = max(P.w + D.w * du, 1e-3), r = length(away) / R, dt = R * C.w;
    if (n == 0) { t += dt * ign(gl_FragCoord.xy, uFrame); u = ul; if (t > s.y) break; continue; }
    if (r < 1.0) {
      float m0 = texelFetch(tPlume, ivec2(i - 1, row + 1), 0).r, m1 = texelFetch(tPlume, ivec2(i, row + 1), 0).r, m2 = texelFetch(tPlume, ivec2(i + 1, row + 1), 0).r, thick = m0 * (w.x + v.x * du) + m1 * (w.y + v.y * du) + m2 * (w.z + v.z * du), g = 1.0 - r * r, off = (u + du) * len; /* metres from the mouth, along the plume: right only near it, where it is asked for */
      g *= g * smoothstep(C.x - 0.4 * B.w, C.x + 1.5 * B.w, off);
      if (g * thick > 1e-4) {
        float k = ul / LAST, age = A.w * pow(k, ${num(SPAN)}), size = ACROSS * R, f1 = len * LAST / (A.w * ${num(SPAN)} * pow(max(k, 0.02), ${num(SPAN - 1)})) / size, lod = log2(max(t * uPx, 0.12 * dt) * 64.0 / size); age *= 1.0 + 0.16 * r * r; // the rim is older than the middle: billows roll outward
        vec3 e1 = side - X * dot(side, X); e1 /= max(length(e1), 1e-3); vec3 e2 = cross(X, e1); vec2 m = vec2(dot(away, e1), dot(away, e2)) / size; vec4 h = billows(m, age, f1, max(lod, 0.0), B.z); float fine = lod < 3.0 ? billows(m * 2.0 + (h.ba - 0.5) * 0.5, age, f1 * 2.0, max(lod + 1.0, 0.0), B.z + 0.31).g : 0.5, young = age / A.w, torn = 1.7 + 2.3 * young, old = 1.0 - smoothstep(0.25, 1.0, young), body = seen(thick * g * form(h.r, fine, torn), B.y) * old;
        if (body > 1e-4) {
          // What stands between here and the sun: the way out of the plume, and the next billow on it
          vec2 l = vec2(dot(uSun, e1), dot(uSun, e2)), c1 = m * ACROSS; float sl = length(l); l /= max(sl, 1e-3); float cl = dot(c1, l), out_ = sqrt(max(cl * cl - dot(c1, c1) + 1.0, 0.0)) - cl, next = billows(m + l * 0.20, age, f1, max(lod, 0.0) + 1.0, B.z).r;
          float K = B.x * body, shade = 0.7 * B.x * (0.3 * body + 0.7 * seen(thick * max(g, 0.25) * form(next, 0.5, torn), B.y) * old) * out_ * R * 0.62 / max(sl, 0.4), a1 = 1.0 - exp(-ON * K * dt), many = 0.06 + 0.15 * (1.0 - exp(-K * R));
          vec2 lu = vec2((ul + 0.5) / 16.0, (float(vRow) + 0.5) / ${num(MOST)}); vec3 S = textureLod(tSun, lu, 0.0).rgb, G = textureLod(tLamp, lu, 0.0).rgb, Y = textureLod(tWay, lu, 0.0).rgb; float yl = length(Y);
          L += T * a1 * (S * (sunny / ON * exp(-shade) + many * exp(-0.6 * shade)) + mix(low, up, 0.5 + 0.5 * clamp(away.y / R, -1.0, 1.0)) * 0.5 * (1.0 + exp(-0.5 * shade)) + G * (mix(0.0795775, phase(dot(d, Y / max(yl, 1e-3))) / ON, yl) + many));
          at += T * a1 * t; sum += T * a1; T *= 1.0 - a1; if (T < 0.01) { T = 0.0; break; } } } }
    float go = r > 1.0 ? max(dt, (r - 1.0) * R * 0.75) : dt; t += go; if (t > s.y) break; u = clamp(ul + go * dot(d, X) / len, 0.0, LAST); }
  if (sum < 1e-4) discard; vec3 ins, tr; aerial(uCam, d, at / sum, ins, tr); o = vec4((L * tr + ins * (1.0 - T)) * C.z, mix(1.0, T, C.z)); } // FOGGY: drawn after the bank of fog, it fades in it by itself
`;

const BALL = new THREE.Sphere(), SEEN = new THREE.Frustum(), M4 = new THREE.Matrix4(), CELL = 64;
export class Steam {
  constructor(engine) { this.e = engine; this.known = new Map(); this.turn = 0; this.cells = new Map(); this.n = 0; this.on = false; this.moves = undefined; this.clear(); guard(this, 'steam', ['follow', 'update', 'flush', 'main']); }
  // Nothing is drawn until the next update
  clear() { this.active = []; this.count = 0; this.near = null; if (this.mesh) { this.mesh.visible = false; this.geo.instanceCount = 0; } }
  // soft: somebody is looking around already, so the billows are drawn a few layers at a time
  async open(soft = false) {
    const e = this.e, N = 64, V = this.volume = new THREE.WebGL3DRenderTarget(N, N, N, { type: THREE.UnsignedByteType, format: THREE.RGBAFormat, minFilter: THREE.LinearMipmapLinearFilter, magFilter: THREE.LinearFilter, wrapS: THREE.RepeatWrapping, wrapT: THREE.RepeatWrapping, generateMipmaps: false, depthBuffer: false, stencilBuffer: false, colorSpace: THREE.NoColorSpace }); V.texture.wrapR = THREE.RepeatWrapping;
    const t = this.table = new THREE.DataTexture(new Float32Array(WIDE * MOST * 2 * 4), WIDE, MOST * 2, THREE.RGBAFormat, THREE.FloatType); t.needsUpdate = true; this.shine = rt(16, MOST, { count: 3 }); this.uPhase = { value: new Float32Array(LEVELS) }; this.uPx = { value: 0.001 }; this.wind = { value: new THREE.Vector2(1, 0) }; const none = this.none = new THREE.DataTexture(new Uint8Array(4), 1, 1); none.needsUpdate = true; this.around = { value: none }; const U = THREE.UnsignedIntType, one = (n, f, i) => ({ value: dataTexture(new Uint32Array(n), 1, 1, f, U, i) }); this.small = { tSmall: one(4, THREE.RGBAIntegerFormat, 'RGBA32UI'), tSmallCell: one(1, THREE.RedIntegerFormat, 'R32UI'), tSmallList: one(1, THREE.RedIntegerFormat, 'R32UI'), uWhen: { value: new THREE.Vector4() }, uSmall: { value: 0 } };
    this.pBillow = new Pass(BILLOWS, { uLayer: { value: 0 } }, { name: 'steam-billows' }); this.pShine = new Pass(SHADOW + SHINE, { ...e.shadows.uniforms, ...lampU, ...this.small, tPlume: { value: t }, uSun: e.skyU.uSun, uSunCol: e.skyU.uSunCol, uGain: frame.uGain }, { name: 'steam-light' });
    const g = this.geo = new THREE.InstancedBufferGeometry(), I = [0, 3, 2, 0, 2, 1, 4, 5, 6, 4, 6, 7]; for (let k = 0; k < 4; k++) { const q = (k + 1) % 4; I.push(k, q, q + 4, k, q + 4, k + 4); } g.setAttribute('position', new THREE.BufferAttribute(new Float32Array(24), 3)); g.setIndex(I); g.instanceCount = 0;
    const m = this.mat = new THREE.RawShaderMaterial({ glslVersion: THREE.GLSL3, name: 'steam', side: THREE.BackSide, transparent: true, depthTest: false, depthWrite: false, blending: THREE.CustomBlending, blendSrc: THREE.OneFactor, blendDst: THREE.SrcAlphaFactor, blendEquation: THREE.AddEquation, vertexShader: VERT, fragmentShader: FRAG, uniforms: { ...e.view, ...e.skyU, ...e.sky.haze, ...e.ambient, uGain: frame.uGain, uDusk: frame.uDusk, tPlume: { value: t }, tBillow: { value: V.texture }, tSun: { value: this.shine.textures[0] }, tLamp: { value: this.shine.textures[1] }, tWay: { value: this.shine.textures[2] }, tAround: this.around, uPhase: this.uPhase, uPx: this.uPx, uDrift: this.wind } });
    const o = this.mesh = new THREE.Mesh(g, m); o.name = 'steam'; o.frustumCulled = false; o.matrixAutoUpdate = false; o.renderOrder = 8; o.visible = false; e.forward.add(o); await compiled(e.r, this.pBillow, this.pShine, m);
    const r = e.r; for (let k = 0; k < N;) { const was = r.getRenderTarget(); for (const to = soft ? Math.min(N, k + 4) : N; k < to; k++) { V.texture.generateMipmaps = k === N - 1; this.pBillow.uniforms.uLayer.value = k; this.pBillow.render(r, V, k); } r.setRenderTarget(was); if (soft) await new Promise(ok => setTimeout(ok, 12)); } Pass.all.delete(this.pBillow); (e.sets ??= []).push(this); return this.on = true;
  }
  // Where steam comes from: [{ at: [x, y, z] middle of the mouth, kind (plume.js, KINDS), r?, dir?, much?, hours?, … }] in metres of the city. The answer is for remove()
  add(list) { const own = list.map(s => { const p = new Plume(s, s.seed ?? Math.abs(Math.round(s.at[0] * 7.3 + s.at[2] * 131.7 + s.at[1] * 17.1)) % 99991 + 1), k = Math.floor(s.at[0] / CELL) + ',' + Math.floor(s.at[2] / CELL); p.cell = k; /* how far it is seen, and a ball that holds it in any weather */ p.far = Math.min(REACHES, 90 + 500 * p.r + 40 * p.thick); const [, h, , R] = p.free(p.life); p.mid = s.at[1] + h / 2; p.long = Math.max(h, 2.6 * p.calm * p.life * 1.3) + R; if (!this.cells.has(k)) this.cells.set(k, new Set()); this.cells.get(k).add(p); return p; }); this.n += own.length; this.near = null; return own; }
  remove(own) { if (!own.length) return; for (const p of own) if (this.cells.get(p.cell)?.delete(p)) this.n--; this.near = null; }
  // What the roofs bring: blocks of houses by their key, each with the list of its flues and fans (block.steam, assets/roofs/places.js). A new block brings its sources, one that is gone takes them away. Looked at now and then, blocks come seldom
  follow(blocks, now) {
    if (!blocks || !now && blocks.size === this.known.size && this.turn++ % 16) return; for (const [k, { b, own }] of this.known) if (blocks.get(k) !== b) { this.remove(own); this.known.delete(k); }
    for (const [k, b] of blocks) if (b && !this.known.has(k)) this.known.set(k, { b, own: b.steam?.length ? this.add(b.steam) : [] });
  }
  // Before every picture: which plumes are seen. hour, day: of the city; eye: where the camera is
  update(hour = 12, day = 179, eye = this.e.camera.position) {
    if (!this.on) return; const e = this.e, c = e.camera, px = this.uPx.value = 2 * Math.tan(c.fov * Math.PI / 360) / (e.h ?? 1080); if (!this.near || this.seat.distanceToSquared(eye) > 64) { this.seat = (this.seat ?? new THREE.Vector3()).copy(eye); this.near = []; const k = Math.ceil(REACHES / CELL), i0 = Math.floor(eye.x / CELL), j0 = Math.floor(eye.z / CELL); for (let i = -k; i <= k; i++) for (let j = -k; j <= k; j++) for (const p of this.cells.get((i0 + i) + ',' + (j0 + j)) ?? []) { const x = p.at[0] - eye.x, y = p.at[1] - eye.y, z = p.at[2] - eye.z, d = p.far + 8.1; if (!p.idle && x * x + y * y + z * z < d * d) this.near.push(p); } }
    c.updateMatrixWorld(); SEEN.setFromProjectionMatrix(M4.multiplyMatrices(c.projectionMatrix, c.matrixWorldInverse)); const cold = chill(hour), list = this.active; list.length = 0;
    for (const p of this.near) { const [x, y, z] = p.at, dx = x - eye.x, dy = y - eye.y, dz = z - eye.z, d = Math.sqrt(dx * dx + dy * dy + dz * dz), far = p.far; if (d > far) continue; BALL.center.set(x, p.mid, z); BALL.radius = p.long; if (!SEEN.intersectsSphere(BALL)) continue; const w = working(p, hour) * p.much * (p.cool > 0.8 ? Math.min(1, Math.max(0, (cold - 0.3) / 0.5)) : 1); if (w < 0.02) continue; p.set(cold); const [, h, , R] = p.free(p.T), long = Math.max(h, 2.6 * p.calm * p.T * 1.3) + R; BALL.center.set(x, y + h / 2, z); BALL.radius = long; if (!SEEN.intersectsSphere(BALL)) continue; p.d = d; p.show = w * Math.min(1, 6 * (1 - d / far)); p.grain = d; list.push(p); }
    list.sort((a, b) => a.d - b.d); if (list.length > MOST) { const D = list[MOST].d; list.length = MOST; for (const p of list) p.show *= Math.min(1, 5 * (1 - p.d / D)); } /* more than there is room for: the farthest fade out, nothing vanishes */ list.reverse();
  }
  // With every picture before anything is drawn: the puffs of this second
  flush() {
    if (!this.on) return; const list = this.active, n = this.count = list.length; this.geo.instanceCount = n; this.mesh.visible = n > 0; if (!n) return; const t = frame.uTime.value, W = frame.uWind.value, a = this.table.image.data, P = this.uPhase.value; this.wind.value.set(W.x, W.y).normalize(); for (let k = 0; k < LEVELS; k++) { const u = t * FIRST * 2 ** k; P[k] = u - Math.floor(u); }
    this.around.value = this.e.lamps?.pass?.uniforms.tAround?.value ?? this.none;
    list.forEach((p, i) => {
      const o = i * 2 * WIDE * 4, q = o + WIDE * 4, N = NODES; p.nodes(t, W, a, o + 4, q + 4); for (const b of [o, q]) for (let k = 0; k < 4; k++) { a[b + k] = 2 * a[b + 4 + k] - a[b + 8 + k]; a[b + (N + 1) * 4 + k] = 2 * a[b + N * 4 + k] - a[b + (N - 1) * 4 + k]; } a[o + 3] = Math.max(0.5 * a[o + 7], a[o + 3]);
      const h = o + HEAD * 4, step = Math.min(0.62, 0.27 + 0.0045 * p.d); a.set([...p.at, p.T, p.thick * p.wet / (2 * p.r), p.gone * 1.6 / 1.0, (p.seed * 0.618034) % 1, p.r, p.clear, p.sky, Math.min(1, p.show), step], h); hull(a, o + 4, o + HULL * 4, p.at); ball(a, o + 4, o + ROUND * 4, p.at);
    }); this.table.needsUpdate = true;
  }
  // After the shadows of this picture are drawn, before anything else
  main() { if (!this.on || !this.count) return; const e = this.e, r = e.r, was = r.getRenderTarget(), l = e.lamps?.small, u = this.small; if (u.uSmall.value = l?.on === true ? 1 : 0) { for (const k of ['tSmall', 'tSmallCell', 'tSmallList']) u[k].value = l.pass.uniforms[k].value; u.uWhen.value.fromArray(l.rule(e.sky.sun, frame.uDusk.value, frame.uNight.value)); } this.pShine.render(r, this.shine); r.setRenderTarget(was); }
  shadow() {}
}

// The test page: /stage.html?asset=yards&steam. One source of each kind on a dark roof before a dark wall, from left to right: two flues, a hood, a bakery, a vent and a laundry in the wall, a manhole
export async function stage(sf, engine) {
  const s = sf.steam = new Steam(engine); await s.open(); const list = [{ at: [-9, 1.3, 0], kind: 'flue', always: true }, { at: [-7.6, 1.5, -0.6], kind: 'flue', always: true, r: 0.05 }, { at: [-4.6, 1.2, 0], kind: 'hood' }, { at: [-1.4, 1.4, 0], kind: 'bakery' }, { at: [1.6, 2.6, -3.9], kind: 'vent', dir: [0, 0, 1] }, { at: [4.4, 2.2, -3.9], kind: 'laundry', dir: [0, -0.35, 1] }, { at: [8.4, 0.02, 0], kind: 'manhole' }]; sf.sources = s.add(list);
  const m = gMaterial({ name: 'steam-stage', vert: 'in vec3 position, normal; void main() { emit(position, position, normal); }', frag: 'void main() { float k = fbm(vWorld.xz * 1.3 + vWorld.y); writeG(vec3(0.075, 0.072, 0.070) * (0.7 + 0.6 * k), normalize(vN), 0.9, 0.0, 0.0, 0.0, 1.0); }' }), put = g => { for (const [scene, mat] of [[engine.opaque, m.main], [engine.casters, m.shadow]]) { const o = new THREE.Mesh(g, mat); o.frustumCulled = false; scene.add(o); } };
  put(new THREE.BoxGeometry(40, 0.4, 24).translate(0, -0.2, 6)); put(new THREE.BoxGeometry(40, 9, 0.4).translate(0, 4.5, -4.2)); for (const { at: [x, y, z], kind, r = s.cells && undefined, dir } of list) { const w = r ?? { flue: 0.075, hood: 0.24, bakery: 0.16, vent: 0.075, laundry: 0.085, manhole: 0.34 }[kind]; if (kind === 'manhole') continue; put(dir ? new THREE.CylinderGeometry(w * 1.12, w * 1.12, 0.2, 24).rotateX(Math.PI / 2).translate(x, y, z - 0.1) : new THREE.CylinderGeometry(w * 1.12, w * 1.12, y, 24).translate(x, y / 2, z)); }
  sf.tick = () => s.update(sf.time, sf.day, engine.camera.position); s.update(8, 179, engine.camera.position); const v = (at, look, fov = 50) => ({ at: [at[0], at[2]], y: at[1], look, fov }); sf.views = { all: v([0, 3.4, 15], [0, 2.4, 0], 62), left: v([-6.6, 2.2, 6.5], [-6.2, 2.4, 0], 55), right: v([4, 2.4, 7.5], [4.4, 2.3, -1], 62), above: v([-6, 14, 9], [-5, 1, 0], 50), near: v([-7.4, 2.6, 2.4], [-8.4, 2.6, 0], 60), through: v([-8.2, 2.3, 0.4], [-9.4, 2.4, -0.2], 70) };
}
