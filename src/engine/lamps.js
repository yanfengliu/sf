// Street lamps: every one of them lights what stands around it, however many there are.
// The city is divided into squares of 16 m, each with a list of the lamps that reach it, so a pixel only looks at the handful near its own spot. Light is stopped by houses: each lamp knows how far away the first wall is in 64 directions.
// One more pass over the finished surfaces adds this light at night; by day nothing of it runs. From afar a lamp is a point that keeps its candelas however few pixels it covers.
// The lists are made by ../world/things/lamps.job.js.
import * as THREE from 'three';
import { COMMON, GAIN, Pass, compiled } from './common.js';
import { AO_AT, GBUF, VIEW } from './renderer.js';
import { AERIAL, LUX, SKY_SAMPLE } from './sky.js';
import { frame } from './materials.js';
import { dataTexture } from './batch.js';
import { AROUND, GRID, KELVIN, PHOTOCELL, REACH, WAYS } from './lamps.table.js';
import { LAMP_SHADOW, LampShadows } from './lamps.shadows.js';

// How a lamp shares out its light, as in lamps.table.js.
const SPREAD = /* glsl */`float spread(int cls, float c, float q) { return cls == 0 ? (0.42 + 0.58 * smoothstep(0.97, 0.5, c)) * smoothstep(0.03, 0.26, c) * mix(0.3, 1.0, smoothstep(-0.75, 0.25, q)) * (1.0 - 0.25 * max(q, 0.0)) + 0.010 : cls == 1 ? mix(0.22, 1.0, smoothstep(-0.92, -0.1, c)) * mix(1.0, 0.45, smoothstep(0.75, 1.0, c)) : cls == 2 ? smoothstep(-0.55, 0.0, c) * mix(1.0, 0.4, smoothstep(0.75, 1.0, c)) + 0.01 : smoothstep(-0.28, 0.22, c) * (0.6 + 0.4 * smoothstep(0.95, 0.5, c)) + 0.02; }
float sent(vec4 H, vec4 K, vec3 d) { int cls = int(K.z) & 7; float s = sqrt(max(1.0 - d.y * d.y, 1e-4)); return K.x * spread(cls, -d.y, dot(d.xz, vec2(cos(H.w), sin(H.w))) / s); } // light sent in direction d
`;
// Two numbers of four for each lamp. H: where its light comes from, where its arm points (angle from x towards z). K: strength, its light cell, manner + 8 x colour, height of the ground below.
const HEADS = /* glsl */`uniform highp sampler2D tHead; vec4 headOf(int i) { return texelFetch(tHead, ivec2((i & 1023) * 2, i >> 10), 0); } vec4 kindOf(int i) { return texelFetch(tHead, ivec2((i & 1023) * 2 + 1, i >> 10), 0); } uniform vec3 uTone[5];\n`;
const kelvin = KELVIN.map(c => { const l = c[0] * 0.2126 + c[1] * 0.7152 + c[2] * 0.0722; return new THREE.Vector3(...c.map(v => v / l)); }); // all equally bright

const LIGHT = /* glsl */`out vec4 o; uniform highp usampler2D tCell, tList, tWalls; uniform sampler2D tAround; uniform vec4 uLeaf;
${PHOTOCELL} ${SPREAD} ${HEADS} ${LAMP_SHADOW}
// Is the way from lamp i to a spot v away from it (r metres) free of houses? Between two directions the wall runs straight, and it may have bays and entrances up to its own depth.
float open(int i, vec2 v, float r) { float f = atan(v.y, v.x) * ${(WAYS / 2).toFixed(1)} / PI - 0.5; int a = int(floor(f)), k = i * ${WAYS}; ivec2 p = ivec2(k & 2047, k >> 11); float w = mix(float(texelFetch(tWalls, p + ivec2(a & ${WAYS - 1}, 0), 0).r), float(texelFetch(tWalls, p + ivec2((a + 1) & ${WAYS - 1}, 0), 0).r), fract(f)) / 32768.0, d = 1.0 / max(w, 1e-4); return 1.0 - smoothstep(d + 0.9, d + 2.7, r); }
float ggx(vec3 N, vec3 V, vec3 L, float a, float size) { float w = min(a + size, 1.0); vec3 H = normalize(V + L); float nh = sat(dot(N, H)), nl = sat(dot(N, L)), nv = abs(dot(N, V)) + 1e-4, a2 = w * w, d = nh * nh * (a2 - 1.0) + 1.0, k = 0.5 * w; return a * a / (PI * d * d) * nl * 0.25 / ((nv * (1.0 - k) + k) * (nl * (1.0 - k) + k)); }
void main() {
  float d = textureLod(tDepth, vUv, 0.0).r; if (d <= 0.0) discard; uvec4 Q = gAt(vUv); int flag = int(Q.x >> 24); if (flag == 5 || flag == 10) discard; vec3 ray = rayAt(vUv); float Z = linZ(d), rl = length(ray), dist = Z * rl; vec3 dir = ray / rl, wp = uCam + ray * Z, V = -dir;
  ivec2 c = ivec2(floor((wp.xz - vec2(${GRID.x0}.0, ${GRID.z0}.0)) / ${GRID.cell}.0)); if (c.x < 0 || c.y < 0 || c.x >= ${GRID.n} || c.y >= ${GRID.n}) discard; uint e = texelFetch(tCell, c, 0).r; int n = int(e & 127u), first = int(e >> 7);
  vec4 A = gA(Q), B = gB(Q), C = gC(Q); vec3 alb = A.rgb * A.rgb, N = octDec(B.xy); bool leaf = flag == 1, flesh = flag == 4 || flag == 7 || flag == 8; float rough = clamp(B.z, 0.045, 1.0), metal = leaf || flesh ? 0.0 : B.w, ao = min(aoAt(Z), 1.0) * C.w, thru = leaf ? C.z : 0.0; if (leaf) { float g = lum(alb); alb = max(mix(vec3(g), alb, uLeaf.x), vec3(0.0)) * uLeaf.yzw; }
  vec3 dif = alb * (1.0 - metal), f0 = mix(vec3(flag == 2 ? 0.075 : 0.04), alb, metal), tc = alb * vec3(1.9, 2.2, 1.2) * thru; float a = rough * rough, noise = ign(gl_FragCoord.xy, uFrame);
  // What streets, walls and windows all around throw back: mostly from below, so walls and eaves get more of it than roofs.
  vec3 city = textureLod(tAround, (wp.xz - vec2(${GRID.x0}.0, ${GRID.z0}.0)) / ${(AROUND.n * AROUND.cell).toFixed(1)}, 0.0).rgb, sum = city * city * ${(AROUND.full * LUX / Math.PI).toExponential(4)} * (1.0 - smoothstep(-4.4, -2.2, uDusk)) * (dif + tc * 0.5) * ao * (0.062 + 0.030 * (1.0 - N.y));
  for (int j = 0; j < n; j++) {
    int q = first + j, i = int(texelFetch(tList, ivec2(q & 2047, q >> 11), 0).r); vec4 H = headOf(i); vec3 l = H.xyz - wp; float r2 = dot(l, l); if (r2 > ${(REACH * REACH).toFixed(1)}) continue; vec4 K = kindOf(i); float on = lampOn(K.y); if (on <= 0.0) continue;
    float r = sqrt(r2), t = r2 / ${(REACH * REACH).toFixed(1)}, rh = length(l.xz); t = 1.0 - t * t; vec3 L = l / r; on *= t * t; float way = rh > 1.5 ? open(i, -l.xz, rh) : 1.0; int slot = slotOf(i); float seen = slot >= 0 ? uSlot[slot] : 0.0; if (seen > 0.0) way = mix(way, lampShade(slot, -l, leaf && dot(N, l) < 0.0 ? -N : N, int(K.z) % 8 == 1 ? 0.18 : 0.14, noise), seen); on *= way; if (on <= 0.0) continue; float shut = mix(mix(1.0, ao * ao, 0.85), mix(1.0, ao, 0.55), seen); /* lamps too far away for shadows darken what the sky's light also reaches badly, as under cars */ vec3 tone = uTone[int(K.z) >> 3] * on; float E = sent(H, K, -L) / max(r2, 0.04), nl = dot(N, L);
    if (leaf) sum += tone * E / PI * shut * (dif * sat((nl + 0.35) / 1.35) + tc * (sat(0.35 - nl * 0.75) * 0.55 + 0.5 * pow(sat(dot(dir, L)), 5.0)));
    else { sum += tone * E / PI * shut * dif * (flesh ? sat((nl + 0.2) / 1.2) : sat(nl)); if (nl > 0.0) { vec3 h = normalize(V + L); float f = pow(1.0 - sat(dot(V, h)), 5.0); sum += tone * min(E * ggx(N, V, L, a, 0.09 / r), 60.0 * K.x) * (f0 + (1.0 - f0) * f); if (flag == 3) sum += tone * min(E * ggx(N, V, L, 0.010, 0.09 / r), 60.0 * K.x) * (0.04 + 0.96 * f); } }
    // What the lit ground around the lamp throws back up, and a little from everywhere else.
    vec3 g = vec3(H.x, K.w - 0.4, H.z) + vec3(cos(H.w), 0.0, sin(H.w)) * 2.5 - wp; float g2 = dot(g, g) + 4.0; vec3 M = g * inversesqrt(g2); sum += tone * K.x * dif * ao * (0.42 * max(-M.y, 0.0) * sat(0.25 + 0.75 * dot(N, M)) / g2 + 0.05 * (0.6 + 0.4 * nl) / (r2 + 60.0)) / PI;
  }
  vec3 ins, tr; aerial(uCam, dir, dist, ins, tr); o = vec4(max(sum * uGain * tr, vec3(0.0)), 0.0);
}`;

const POINT_VERT = /* glsl */`precision highp float; precision highp int; precision highp sampler2D; uniform mat4 projectionMatrix, viewMatrix; uniform vec3 uCam; uniform float uPxW; in vec2 position; out vec2 vQ; flat out vec4 vC; flat out vec4 vP; flat out vec2 vR;
${PHOTOCELL} ${SPREAD} ${HEADS}
void main() {
  int i = gl_InstanceID; vec4 H = headOf(i), K = kindOf(i), w = viewMatrix * vec4(H.xyz, 1.0); float on = lampOn(K.y), z = -w.z; gl_Position = vec4(2, 2, 2, 1); if (on <= 0.0 || z < 0.3) return; int cls = int(K.z) & 7;
  vec3 e = uCam - H.xyz; float d = length(e), px = z * uPxW, lens = cls == 0 ? 0.13 : 0.17, wide = 2.0 * lens / px, near = 1.0 - smoothstep(3.0, 8.0, wide), r = max(lens, 0.85 * px); if (near <= 0.0) return; e /= d; float I = sent(H, K, e) * on * near;
  vC = vec4(uTone[int(K.z) >> 3] * I / (3.14159 * r * r), 1.0); vR = vec2(r, px); vP = vec4(H.xyz, 0.0); vec4 c = projectionMatrix * viewMatrix * vec4(H.xyz + e * min(0.45, d * 0.2), 1.0); vP.w = c.z / c.w; vQ = position * (r + px); w.xy += vQ; gl_Position = projectionMatrix * w;
}`;
const POINT_FRAG = /* glsl */`in vec2 vQ; flat in vec4 vC; flat in vec4 vP; flat in vec2 vR; out vec4 o;
void main() { if (texelFetch(tDepth, ivec2(gl_FragCoord.xy), 0).r > vP.w * 1.0002) discard; float cov = clamp((vR.x - length(vQ)) / vR.y + 0.5, 0.0, 1.0); if (cov <= 0.0) discard; vec3 v = vP.xyz - uCam, ins, tr; float d = length(v); aerial(uCam, v / d, d, ins, tr); vec3 c = vC.rgb * tr * uGain; c *= min(1.0, 6000.0 / max(max(c.r, max(c.g, c.b)), 1.0)) * cov; o = vec4(c, lum(c) * gl_FragCoord.w); }`;

export class Lamps {
  // data: { n, head: Float32Array, cell, list, walls }, see the job.
  constructor(engine, { n, head, cell, list, walls, around }) {
    this.engine = engine; this.n = n; const I = THREE.RedIntegerFormat, S = THREE.UnsignedShortType, shade = this.shade = new LampShadows(engine, head, n), tex = (a, w, f, t, k, s = 1) => ({ value: dataTexture(a, w, a.length / s / w, f, t, k) }), own = { tHead: tex(head, 2048, THREE.RGBAFormat, THREE.FloatType, undefined, 4), tCell: tex(cell, GRID.n, I, THREE.UnsignedIntType, 'R32UI'), tList: tex(list, 2048, I, S, 'R16UI'), tWalls: tex(walls, 2048, I, S, 'R16UI'), tAround: tex(around, AROUND.n, THREE.RGBAFormat, THREE.UnsignedByteType, undefined, 4), uTone: { value: kelvin }, uDusk: frame.uDusk, uGain: frame.uGain, uPxW: this.uPxW = { value: 0.001 } }, env = { ...engine.view, ...engine.skyU, ...engine.sky.haze };
    own.tAround.value.minFilter = own.tAround.value.magFilter = THREE.LinearFilter; this.pass = new Pass(VIEW + GBUF + SKY_SAMPLE + AERIAL + GAIN + 'in vec2 vUv;\n' + AO_AT + LIGHT, { ...env, ...engine.g, ...own, ...shade.u, tAO: { value: null }, uLeaf: engine.leaf }, { name: 'lamps', blending: THREE.CustomBlending }); Object.assign(this.pass.material, { blendSrc: THREE.OneFactor, blendDst: THREE.OneFactor });
    const g = new THREE.InstancedBufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute([-1, -1, 1, -1, 1, 1, -1, 1], 2)); g.setIndex([0, 1, 2, 0, 2, 3]); g.instanceCount = n; g.boundingSphere = new THREE.Sphere(new THREE.Vector3(), 1e5);
    const m = this.points = new THREE.Mesh(g, new THREE.RawShaderMaterial({ glslVersion: THREE.GLSL3, name: 'lamp-points', side: THREE.DoubleSide, transparent: true, depthWrite: false, depthTest: false, blending: THREE.CustomBlending, blendSrc: THREE.OneFactor, blendDst: THREE.OneFactor, blendEquation: THREE.AddEquation, uniforms: { ...env, ...own }, vertexShader: POINT_VERT, fragmentShader: COMMON + VIEW + SKY_SAMPLE + AERIAL + GAIN + POINT_FRAG })); m.name = 'lamp-points'; m.frustumCulled = false; m.renderOrder = 6; m.matrixAutoUpdate = false; m.visible = false; engine.forward.add(m); this.ready = false;
  }
  async build() { await compiled(this.engine.r, this.pass, this.points.material); this.ready = true; return this; }
  get on() { return this.ready && frame.uDusk.value < -2.2; }
  // Before the picture is drawn. The shadows are ready a little before the first lamp goes on.
  prepare(dt, all) { if (this.ready && frame.uDusk.value < -1.2) this.shade.update(dt, all); }
  // After the light of sky and sun, before everything see-through.
  render(r, to) { const e = this.engine, on = this.points.visible = this.on; if (!on) return; this.uPxW.value = 2 / (e.camera.projectionMatrix.elements[5] * e.h); this.pass.uniforms.tAO.value = e.aoB.texture; this.pass.render(r, to); }
}
