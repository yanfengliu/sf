// The light of every small source of the city after dark: show windows, lit signs, neon, strings of lanterns, lobbies, the lamp beside a garage door, the bulb over a door on a roof. They colour the pavement, the walls, the cars and the people near them, however far away one looks from.
// As with the street lamps (lamps.js) every square of 16 m has a list of those that reach it, so a pixel looks at its own few. A window or a sign is a line of light, not a point: its pool on the pavement is as long as the shop is wide. There are no shadows; what stands close together is darkened by the ambient occlusion.
// The table is made by ../world/things/night/small.job.js. By day nothing of it runs.
import * as THREE from 'three';
import { COMMON, GAIN, Pass, compiled } from './common.js';
import { AO_AT, GBUF, VIEW } from './renderer.js';
import { AERIAL, FOGGED, LUX, SKY_SAMPLE } from './sky.js';
import { frame } from './materials.js';
import { dataTexture } from './batch.js';
import { AROUND, CANYON, GRID, STREAK } from './lamps.table.js';
import { SPAN, UP, unpack } from './lamps.small.table.js';

const g = v => Number.isInteger(v) ? v + '.0' : String(v), START = -0.6; // degrees of sun from which on the first of them count
// One source out of its four whole numbers, see pack() in lamps.small.table.js. uWhen: share of the shops that are open, how far the signs have come on, share of the lamps at doors that still burn, strength of the shops' lamps.
export const SOURCE = /* glsl */`uniform highp usampler2D tSmall; uniform vec4 uWhen; uniform float uDusk;
uvec4 sourceOf(int i) { return texelFetch(tSmall, ivec2(i & 2047, i >> 11), 0); }
vec3 placeOf(uvec4 K) { return vec3(float(K.x >> 12), float((K.y >> 8) & 65535u), float(((K.x & 4095u) << 8) | (K.y >> 24))) * vec3(${g(SPAN / 2 ** 20)}, 0.01, ${g(SPAN / 2 ** 20)}) + vec3(${g(GRID.x0)}, ${g(UP)}, ${g(GRID.z0)}); }
vec2 facing(uvec4 K) { float a = float(K.y & 255u) * ${(2 * Math.PI / 256).toFixed(9)}; return vec2(cos(a), sin(a)); }
vec3 candelas(uvec4 K) { return vec3(float(K.z & 255u), float((K.z >> 8) & 255u), float((K.z >> 16) & 255u)) * exp2(float((K.z >> 24) & 31u) - 16.0) * ${LUX.toExponential(6)}; }
float chance(int seed, int salt) { return float((((seed * 167 + salt * 59 + 13) & 255) * 181 + 77) & 255) / 255.0; }
float burns(uint w) { int seed = int((w >> 7) & 255u), when = int((w >> 15) & 7u); if (when == 0) return chance(seed, 6) <= uWhen.x ? uWhen.w : chance(seed, 9) < 0.5 ? 0.07 * uWhen.w : 0.0; if (when == 1) return uWhen.y; float at = -1.4 - 3.4 * chance(seed, 3), on = smoothstep(at + 0.1, at - 0.1, uDusk); return when == 2 ? on * step(chance(seed, 4), uWhen.z) : on; }
// The share of its light that goes in direction d. n: which way it faces in plan.
float lobe(int k, vec2 n, vec3 d) { float c = dot(n, d.xz); return k == 0 ? max(c, 0.0) : k == 1 ? smoothstep(-0.05, 0.05, c) * (0.25 + 0.75 * max(c, 0.0)) : k == 2 ? 1.0 : k == 3 ? 0.12 + 0.88 * abs(c) : k == 4 ? smoothstep(-0.35, 0.2, c) * (0.55 + 0.45 * smoothstep(0.7, -0.2, d.y)) : k == 5 ? smoothstep(0.05, 0.75, -d.y) : 0.05 + 0.75 * max(c, 0.0) + 0.55 * max(-d.y, 0.0); }
`;
const LIGHT = /* glsl */`out vec4 o; uniform highp usampler2D tSmallCell, tSmallList; uniform sampler2D tGlow; uniform vec4 uLeaf; ${SOURCE} ${CANYON} ${STREAK}
float ggx(vec3 N, vec3 V, vec3 L, float a, float size) { float w = min(a + size, 1.0); vec3 H = normalize(V + L); float nh = sat(dot(N, H)), nl = sat(dot(N, L)), nv = abs(dot(N, V)) + 1e-4, a2 = w * w, d = nh * nh * (a2 - 1.0) + 1.0, k = 0.5 * w; return a * w / (PI * d * d) * nl * 0.25 / ((nv * (1.0 - k) + k) * (nl * (1.0 - k) + k)); }
void main() {
  float d = textureLod(tDepth, vUv, 0.0).r; if (d <= 0.0) discard; vec3 ray = rayAt(vUv); float Z = linZ(d); vec3 wp = uCam + ray * Z;
  vec2 sq = (wp.xz - vec2(${g(GRID.x0)}, ${g(GRID.z0)})) / ${g(GRID.cell)}; ivec2 c = ivec2(floor(sq)); uvec2 part = uvec2(min(fract(sq) * 8.0, 7.0)); if (c.x < 0 || c.y < 0 || c.x >= ${GRID.n} || c.y >= ${GRID.n}) discard; uint e = texelFetch(tSmallCell, c, 0).r; int n = int(e & 127u), first = int(e >> 7); vec4 glow = textureLod(tGlow, (wp.xz - vec2(${g(GRID.x0)}, ${g(GRID.z0)})) / ${g(AROUND.n * AROUND.cell)}, 0.0); bool lit = max(glow.r, glow.g) > 0.06; if (n == 0 && !lit) discard;
  uvec4 Q = gAt(vUv); int flag = int(Q.x >> 24); if (flag == 5 || flag == 10) discard; float rl = length(ray), dist = Z * rl; vec3 dir = ray / rl, V = -dir;
  vec4 A = gA(Q), B = gB(Q), C = gC(Q); vec3 alb = A.rgb * A.rgb, N = octDec(B.xy); bool leaf = flag == 1, flesh = flag == 4 || flag == 7 || flag == 8; float rough = clamp(B.z, 0.045, 1.0), metal = leaf || flesh ? 0.0 : B.w, ao = -1.0, thru = leaf ? C.z : 0.0; if (leaf) { float g = lum(alb); alb = max(mix(vec3(g), alb, uLeaf.x), vec3(0.0)) * uLeaf.yzw; }
  vec3 dif = alb * (1.0 - metal), f0 = mix(vec3(flag == 2 ? 0.075 : 0.04), alb, metal), sum = vec3(0.0), R = reflect(dir, N); float a = leaf || flesh ? rough * rough : streak(rough * rough, N, V, alb);
  // What windows and signs all around throw back from wall to wall, most of it at the feet of the houses.
  if (lit) { ao = min(aoAt(Z), 1.0) * C.w; sum = glow.rgb * glow.rgb * ${(AROUND.full * LUX / Math.PI).toExponential(4)} * (0.7 * uWhen.x * min(uWhen.w, 1.5) + 0.3 * uWhen.y) * (dif + (leaf ? alb * thru : vec3(0.0))) * ao * (0.062 + 0.030 * (1.0 - N.y)) * canyon(wp.y - glow.a * ${g(255 * AROUND.step)} + ${g(-AROUND.low)}); }
  for (int j = 0; j < n; j++) {
    int q = first + j; uint E = texelFetch(tSmallList, ivec2(q & 2047, q >> 11), 0).r; if (E > 262143u && (part.x < ((E >> 18) & 7u) || part.x > ((E >> 21) & 7u) || part.y < ((E >> 24) & 7u) || part.y > ((E >> 27) & 7u))) continue; /* it does not reach this part of the square */ uvec4 K = sourceOf(int(E & 262143u)); vec3 l = placeOf(K) - wp; float h = float(K.w & 127u) * 0.05, reach = float((K.w >> 22) & 31u) + 1.0, drop = float(K.w >> 27) * 0.5; if (l.y > drop + 0.3 || dot(l, l) > (reach + h) * (reach + h)) continue;
    vec2 f = facing(K); vec3 t = vec3(-f.y, 0.0, f.x), p = l + t * clamp(-dot(l, t), -h, h); float D2 = dot(p, p), w = D2 / (reach * reach); if (w >= 1.0) continue; float on = burns(K.w); if (on <= 0.0) continue; int k = int(K.z >> 29);
    float D = sqrt(D2), size = float((K.w >> 18) & 15u) * 0.06 + 0.04, give = lobe(k, f, -p / max(D, 1e-3)); if (k == 4) give = max(give, (0.55 + 0.45 * smoothstep(0.7, -0.2, -p.y / max(D, 1e-3))) * smoothstep(-0.34, -0.2, -dot(p.xz, f))); /* the wall it hangs at is behind it and the brightest of all */ w = 1.0 - w * w; if (ao < 0.0) ao = min(aoAt(Z), 1.0) * C.w; vec3 I = candelas(K) * (on * w * w * smoothstep(drop + 0.3, drop, l.y) * mix(1.0, ao * ao, 0.8));
    // The pavement before a window or under a sign is bright too and lights the walls above it from below: an eighth of the light, from a patch at its foot. Only what stands in front of that wall gets it.
    if (k < 2 || k > 4) { vec3 b = p + vec3(f.x * 1.7, k == 0 ? -1.6 : -3.2, f.y * 1.7); float b2 = dot(b, b) + 1.5 + h * h, ib = inversesqrt(b2); sum += I * dif * (0.125 / PI * max(-b.y * ib, 0.0) * max(dot(N, b) * ib, 0.0) * smoothstep(-1.4, -0.5, -dot(l.xz, f)) / b2); }
    if (give <= 0.0) continue; I *= give;
    // The light of a line: exact for the part of it that lies before the surface.
    vec3 L0 = l - t * h, L1 = l + t * h; float y0 = dot(N, L0), y1 = dot(N, L1); if (!leaf && !flesh && max(y0, y1) <= 0.0) continue; float d0 = length(L0), d1 = length(L1), under = d0 * d1 + dot(L0, L1) + 2.0 * size * size, nl = (y0 / max(d0, 1e-3) + y1 / max(d1, 1e-3)) / under;
    if (leaf) sum += I / PI * (dif * max(abs(nl) * 0.5 + nl * 0.5, 0.0) + alb * vec3(1.9, 2.2, 1.2) * thru * max(-nl, 0.0) * 0.6); else sum += I / PI * dif * (flesh ? max(nl * 0.85 + 0.3 / under, 0.0) : max(nl, 0.0));
    if (!leaf && !flesh) { float rt = dot(R, t), s = clamp((dot(R, l) * rt - dot(l, t)) / max(1.0 - rt * rt, 0.05), -h, h); vec3 S = l + t * s; float s2 = dot(S, S) + size * size, sd = sqrt(s2); vec3 L = S / sd; float y = dot(N, L); if (y > 0.0) { float fr = pow(1.0 - sat(dot(V, normalize(V + L))), 5.0), wide = (size + 0.5 * h) / sd; sum += I * min(ggx(N, V, L, a, wide) / s2, 40.0) * (f0 + (1.0 - f0) * fr); if (flag == 3) sum += I * min(ggx(N, V, L, 0.010, wide) / s2, 40.0) * (0.04 + 0.96 * fr); } }
  }
  if (ao < 0.0) discard; vec3 ins, tr; aerial(uCam, dir, dist, ins, tr); o = vec4(max(sum * uGain * tr, vec3(0.0)), 0.0);
}`;
// A bare lamp seen from anywhere: an opal globe close by, from afar a point that keeps its candelas.
const VERT = /* glsl */`precision highp float; precision highp int; precision highp sampler2D;
#undef FOGGY
uniform mat4 projectionMatrix, viewMatrix; uniform float uPxW, uFix; flat out vec3 vC; flat out vec4 vP; ${COMMON} ${VIEW} ${SKY_SAMPLE} ${AERIAL} ${GAIN} ${SOURCE}
void main() {
  gl_Position = vec4(2, 2, 2, 1); gl_PointSize = 1.0; uvec4 K = sourceOf(gl_VertexID); float on = burns(K.w); if (on <= 0.0) return; vec3 at = placeOf(K), e = uCam - at; vec4 w = viewMatrix * vec4(at, 1.0); if (w.z > -0.25) return; float d = length(e); e /= d; on *= lobe(int(K.z >> 29), facing(K), e); if (on <= 0.0) return;
  if (((K.w >> 18) & 15u) > 0u) { on *= smoothstep(uFix - 5.0, uFix, d); if (on <= 0.0) return; } // nearer than uFix the lamp stands there as a thing: at a wall (../world/things/night/fixtures.js), under a porch as part of the house
  float size = float((K.w >> 18) & 15u) * 0.06 + 0.04, px = -w.z * uPxW, r = max(size, 0.85 * px); vec3 ins, tr; aerial(uCam, -e, d, ins, tr); vC = candelas(K) * (on / (3.14159 * r * r)) * tr * uGain; bool porch = int(K.z >> 29) == 2 && ((K.w >> 15) & 7u) == 2u; /* it hangs in a hollow that a house seen from afar does not have */ vec4 c = projectionMatrix * viewMatrix * vec4(at + e * min(porch ? 1.0 : 0.3, d * 0.05), 1.0); gl_Position = projectionMatrix * w; vP = vec4((gl_Position.xy / gl_Position.w * 0.5 + 0.5) * uRes, c.z / c.w, r / px); gl_PointSize = 2.0 * (r / px + 1.0);
}`;
const FRAG = /* glsl */`
#ifdef FOGGY
${FOGGED} uniform vec4 uFogLayer;
#endif
flat in vec3 vC; flat in vec4 vP; out vec4 o;
void main() { float cov = clamp(vP.w - length(gl_FragCoord.xy - vP.xy) + 0.5, 0.0, 1.0); if (cov <= 0.0 || texelFetch(tDepth, ivec2(gl_FragCoord.xy), 0).r > vP.z) discard; vec3 c = vC * cov;
#ifdef FOGGY
  if (uFogLayer.x > 0.5) c *= fogFront(length(rayAt(gl_FragCoord.xy / uRes)) / gl_FragCoord.w).a; // the bank is measured along the line of sight, not along the axis of the lens
#endif
  o = vec4(c, lum(c) * gl_FragCoord.w); }`;

const smooth = (a, b, v) => { const t = Math.max(0, Math.min(1, (v - a) / (b - a))); return t * t * (3 - 2 * t); };
const chance = (seed, salt) => (((seed * 167 + salt * 59 + 13) & 255) * 181 + 77 & 255) / 255;
// How much of its light a source gives now, 0 to 1 and more. q: from unpack().
export const burns = (q, when, dusk) => { if (q.when === 0) return chance(q.seed, 6) <= when[0] ? when[3] : chance(q.seed, 9) < 0.5 ? 0.07 * when[3] : 0; if (q.when === 1) return when[1]; const at = -1.4 - 3.4 * chance(q.seed, 3), on = smooth(at + 0.1, at - 0.1, dusk); return q.when === 2 ? (chance(q.seed, 4) <= when[2] ? on : 0) : on; };

export class SmallLamps {
  // data: { n, spot, cell, list, bulbs, glow }, see the job. when(sun, dusk, night): what burns at that moment, the four numbers of uWhen (../world/things/night/small.js).
  constructor(engine, { n, spot, cell, list, bulbs, glow }, when) {
    Object.assign(this, { engine, n, spot, cell, list, bulbs, rule: when, ready: false, near: [] }); const I = THREE.RedIntegerFormat, U = THREE.UnsignedIntType, own = this.u = { tSmall: { value: dataTexture(spot, 2048, spot.length / 8192, THREE.RGBAIntegerFormat, U, 'RGBA32UI') }, uWhen: { value: new THREE.Vector4() }, uDusk: frame.uDusk, uGain: frame.uGain, uPxW: { value: 0.001 }, uFix: { value: 0 } }, env = { ...engine.view, ...engine.skyU, ...engine.sky.haze };
    this.pass = new Pass(VIEW + GBUF + SKY_SAMPLE + AERIAL + GAIN + 'in vec2 vUv;\n' + AO_AT + LIGHT, { ...env, ...engine.g, ...own, tSmallCell: { value: dataTexture(cell, GRID.n, GRID.n, I, U, 'R32UI') }, tSmallList: { value: dataTexture(list, 2048, list.length / 2048, I, U, 'R32UI') }, tGlow: { value: dataTexture(glow, AROUND.n, AROUND.n, THREE.RGBAFormat, THREE.UnsignedByteType) }, tAO: { value: null }, uLeaf: engine.leaf }, { name: 'small-lamps', blending: THREE.CustomBlending }); Object.assign(this.pass.material, { blendSrc: THREE.OneFactor, blendDst: THREE.OneFactor }); const G = this.pass.uniforms.tGlow.value; G.minFilter = G.magFilter = THREE.LinearFilter;
    const geo = new THREE.BufferGeometry(); geo.setAttribute('position', new THREE.BufferAttribute(new Uint8Array(bulbs * 4), 4)); geo.boundingSphere = new THREE.Sphere(new THREE.Vector3(), 1e5); const p = this.points = new THREE.Points(geo, new THREE.RawShaderMaterial({ glslVersion: THREE.GLSL3, name: 'small-points', transparent: true, depthWrite: false, depthTest: false, blending: THREE.CustomBlending, blendSrc: THREE.OneFactor, blendDst: THREE.OneFactor, blendEquation: THREE.AddEquation, uniforms: { ...env, ...own }, vertexShader: VERT, fragmentShader: COMMON + VIEW + FRAG })); Object.assign(p, { name: 'small-points', frustumCulled: false, renderOrder: 6, matrixAutoUpdate: false, visible: false }); engine.forward.add(p);
  }
  async build() { await compiled(this.engine.r, this.pass, this.points.material); this.ready = true; return this; }
  get on() { return this.ready && frame.uDusk.value < START; }
  // Before the picture is drawn.
  prepare() {
    const on = this.points.visible = this.on; if (!on) { if (this.near.length) this.near = []; this.things?.prepare(); return; } const e = this.engine; this.u.uWhen.value.fromArray(this.when = this.rule(e.sky.sun, frame.uDusk.value, frame.uNight.value)); this.u.uPxW.value = 2 / (e.camera.projectionMatrix.elements[5] * e.h); this.near = this.around(e.camera.position); this.things?.prepare();
  }
  // The strongest of them at a place, eight at most, for surfaces that are lit one by one: { at, dir, cd: candelas in red, green and blue as they burn now, size, reach }. dir: length 0 for those that shine to all sides.
  around({ x, y, z }, most = 8) {
    const a = Math.floor((x - GRID.x0) / GRID.cell), b = Math.floor((z - GRID.z0) / GRID.cell); if (a < 0 || b < 0 || a >= GRID.n || b >= GRID.n) return []; const e = this.cell[b * GRID.n + a], out = [];
    for (let j = 0; j < (e & 127); j++) { const q = unpack(this.spot, this.list[(e >>> 7) + j] & 262143), on = burns(q, this.when, frame.uDusk.value); if (on <= 0) continue; const t = [-Math.sin(q.facing), Math.cos(q.facing)], s = Math.max(-q.half, Math.min(q.half, (x - q.x) * t[0] + (z - q.z) * t[1])), at = [q.x + t[0] * s, q.y, q.z + t[1] * s], d = Math.hypot(at[0] - x, at[1] - y, at[2] - z); if (d > q.reach) continue; out.push({ at, dir: q.lobe === 2 ? [0, 0, 0] : q.lobe === 5 ? [0, -1, 0] : [Math.cos(q.facing), 0, Math.sin(q.facing)], cd: q.cd.map(v => v * on), size: Math.max(q.size, q.half * 0.5), reach: q.reach, w: Math.max(...q.cd) * on / (d * d + 0.3) }); }
    return out.sort((p, q) => q.w - p.w).slice(0, most);
  }
  render(r, to) { if (!this.on) return; this.pass.uniforms.tAO.value = this.engine.aoB.texture; this.pass.render(r, to); }
}
