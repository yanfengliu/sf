// Lights that move or reach far: headlamps, floodlights on towers, lamps inside cable cars, beacons.
// A beam lights the finished surfaces inside a hull of its own, so it costs as much as it covers. The lamp itself is a disc that keeps its candelas however few pixels it covers, like the street lamps (lamps.js).
// Whoever owns lights gives a source: a function that is asked once a frame and hands its lights to beam() and disc(). Candelas throughout; colours are for a brightness of one.
import * as THREE from 'three';
import { COMMON, GAIN, compiled } from './common.js';
import { GBUF, VIEW } from './renderer.js';
import { AERIAL, LUX, SKY_SAMPLE } from './sky.js';
import { frame } from './materials.js';
import { dataTexture } from './batch.js';

export const CONE = 0, DIPPED = 1, ROUND = 2, BACK = 3; // manner of a beam: a cone with soft edges, a car's dipped headlamp, the same in all directions, only to the side it faces
export const ANY = 0, HEAD = 1, TAIL = 2; // lobe of a disc: seen the same from all sides, as bright as a headlamp straight ahead, a rear lamp

const BEAM_VERT = /* glsl */`precision highp float; precision highp int; precision highp sampler2D; uniform mat4 projectionMatrix, viewMatrix; uniform sampler2D tBeam; in vec3 position; flat out vec4 vA, vB, vC;
void main() { // the hull is turned inside out: its far faces are the ones that get drawn, so it also works with the camera inside
  vA = texelFetch(tBeam, ivec2(0, gl_InstanceID), 0); vB = texelFetch(tBeam, ivec2(1, gl_InstanceID), 0); vC = texelFetch(tBeam, ivec2(2, gl_InstanceID), 0); vec3 p; float R = vA.w;
  if (vB.w > 1.5) p = vA.xyz + vec3(-position.x, position.y, position.z * 2.0 - 1.0) * R;
  else {
    vec3 d = vB.xyz, s = normalize(cross(d, abs(d.y) > 0.95 ? vec3(1, 0, 0) : vec3(0, 1, 0))), u = cross(s, d); float t = position.z, w = vC.w, k = w;
    if (vB.w > 0.5 && w <= 0.0) p = vA.xyz + d * t * R + s * position.x * (3.5 + t * R * 0.14) + u * (position.y > 0.0 ? 0.3 : -2.6); // a car far away: of its light only the pool on the road, in a hull as flat as that
    else { if (vB.w > 0.5) { w = 0.80; k = position.y > 0.0 ? 0.12 : 0.36; } p = vA.xyz + d * (t * R - (1.0 - t) * 0.2) + s * position.x * (0.5 + t * R * w) + u * position.y * (0.8 * (1.0 - t) + t * R * k + 0.1); }
  }
  gl_Position = projectionMatrix * viewMatrix * vec4(p, 1.0);
}`;
const BEAM_FRAG = /* glsl */`flat in vec4 vA, vB, vC; uniform vec4 uLeaf; out vec4 o;
float ggx(vec3 N, vec3 V, vec3 L, float a, float size) { float w = min(a + size, 1.0); vec3 H = normalize(V + L); float nh = sat(dot(N, H)), nl = sat(dot(N, L)), nv = abs(dot(N, V)) + 1e-4, a2 = w * w, d = nh * nh * (a2 - 1.0) + 1.0, k = 0.5 * w; return a * a / (PI * d * d) * nl * 0.25 / ((nv * (1.0 - k) + k) * (nl * (1.0 - k) + k)); }
// Share of the greatest candelas that a dipped headlamp sends v: a hot spot just under the horizon, a wide low carpet, next to nothing above.
float dipped(vec3 v) { vec3 s = normalize(cross(vB.xyz, vec3(0, 1, 0))), u = cross(s, vB.xyz); float f = dot(v, vB.xyz); if (f < 0.05) return 0.0; float a = degrees(atan(dot(v, s), f)), e = -degrees(asin(clamp(dot(v, u), -1.0, 1.0))), q = max(e - 1.3, 0.0), g = max(e - 2.0, 0.0); return exp(-a * a / 80.0) * smoothstep(-0.4, 0.9, e) * exp(-q * q / 5.0) + 0.26 * exp(-a * a / 620.0) * smoothstep(-0.3, 1.6, e) * exp(-g * g / 70.0) + 0.006 * smoothstep(60.0, 20.0, abs(a)); }
void main() {
  float d = texelFetch(tDepth, ivec2(gl_FragCoord.xy), 0).r; if (d <= 0.0) discard; vec2 uv = gl_FragCoord.xy / uRes; uvec4 Q = gAt(uv); int flag = int(Q.x >> 24); if (flag == 5 || flag == 10) discard; vec3 ray = rayAt(uv); float Z = linZ(d), rl = length(ray), dist = Z * rl; vec3 dir = ray / rl, wp = uCam + ray * Z, l = vA.xyz - wp; float r2 = dot(l, l), t = r2 / (vA.w * vA.w); if (t > 1.0) discard; float r = sqrt(r2); vec3 L = l / max(r, 1e-3), V = -dir; t = 1.0 - t * t; t *= t;
  float I = vB.w < 0.5 ? smoothstep(inversesqrt(1.0 + vC.w * vC.w), inversesqrt(1.0 + 0.16 * vC.w * vC.w), dot(-L, vB.xyz)) : vB.w < 1.5 ? dipped(-L) : vB.w < 2.5 ? 1.0 : smoothstep(0.0, 0.35, dot(-L, vB.xyz)); I *= t / max(r2, 0.03); if (I <= 0.0) discard;
  vec4 A = gA(Q), B = gB(Q), C = gC(Q); vec3 alb = A.rgb * A.rgb, N = octDec(B.xy); bool leaf = flag == 1, flesh = flag == 4 || flag == 7 || flag == 8; float rough = clamp(B.z, 0.045, 1.0), metal = leaf || flesh ? 0.0 : B.w, thru = leaf ? C.z : 0.0; if (leaf) { float g = lum(alb); alb = max(mix(vec3(g), alb, uLeaf.x), vec3(0.0)) * uLeaf.yzw; }
  vec3 dif = alb * (1.0 - metal), f0 = mix(vec3(flag == 2 ? 0.075 : 0.04), alb, metal), sum; float nl = dot(N, L), a = rough * rough;
  if (leaf) sum = (dif * sat((nl + 0.35) / 1.35) + alb * vec3(1.9, 2.2, 1.2) * thru * (sat(0.35 - nl * 0.75) * 0.55 + 0.5 * pow(sat(dot(dir, L)), 5.0))) / PI; else { sum = dif * (flesh ? sat((nl + 0.2) / 1.2) : sat(nl)) / PI; if (nl > 0.0) { float f = pow(1.0 - sat(dot(V, normalize(V + L))), 5.0); sum += min(ggx(N, V, L, a, 0.08 / r), 40.0) * (f0 + (1.0 - f0) * f); if (flag == 3) sum += min(ggx(N, V, L, 0.010, 0.08 / r), 40.0) * (0.04 + 0.96 * f); } }
  vec3 ins, tr; aerial(uCam, dir, dist, ins, tr); o = vec4(max(sum * vC.rgb * I * C.w * uGain * tr, vec3(0.0)), 0.0);
}`;
// Which share of its candelas a dipped headlamp and a rear lamp send towards e; d: where they point. lift: a dipped beam dazzles only below its edge.
export const LOBES = /* glsl */`
float headLobe(vec3 e, vec3 d) { float c = dot(e, d); if (c <= 0.0) return 0.0; float a = degrees(acos(min(c, 1.0))), lift = degrees(asin(clamp(e.y, -1.0, 1.0)) - asin(clamp(d.y, -1.0, 1.0))); return (0.75 * exp(-a * a / 70.0) * smoothstep(1.4, -1.2, lift) + 0.10 * exp(-a * a / 700.0) + 0.012) * smoothstep(0.0, 0.15, c); }
float tailLobe(vec3 e, vec3 d) { float c = dot(e, d); return mix(0.25, 1.0, smoothstep(0.3, 0.95, c)) * smoothstep(0.0, 0.2, c); }
`;
const DISC_VERT = /* glsl */`precision highp float; precision highp int; precision highp sampler2D; uniform mat4 projectionMatrix, viewMatrix; uniform vec3 uCam; uniform float uPxW, uTime; uniform sampler2D tDisc; in vec2 position; out vec2 vQ; flat out vec3 vC; flat out vec4 vP; flat out vec2 vR; ${LOBES}
void main() {
  vec4 A = texelFetch(tDisc, ivec2(0, gl_InstanceID), 0), B = texelFetch(tDisc, ivec2(1, gl_InstanceID), 0), C = texelFetch(tDisc, ivec2(2, gl_InstanceID), 0), w = viewMatrix * vec4(A.xyz, 1.0); float z = -w.z; gl_Position = vec4(2, 2, 2, 1); if (z < 0.2 || A.w <= 0.0) return; vec3 e = uCam - A.xyz; float d = length(e), px = z * uPxW, r = max(A.w, 0.85 * px), f = 1.0; e /= d;
  if (B.w > 0.5) { f = B.w < 1.5 ? headLobe(e, B.xyz) : tailLobe(e, B.xyz); if (f <= 0.0) return; }
  if (C.w > 0.0) { float q = fract(uTime / C.w + fract(dot(A.xz, vec2(0.371, 0.713)))); f *= smoothstep(0.0, 0.10, q) * (1.0 - smoothstep(0.56, 0.72, q)); } // C.w: seconds from one flash to the next, 0 burns steadily. A beacon is dark for about half as long as it burns, and its filament glows on for a moment
  vC = C.rgb * f / (3.14159 * r * r); vR = vec2(r, px); vec4 c = projectionMatrix * viewMatrix * vec4(A.xyz + e * max(min(0.12 + A.w, d * 0.2), min(3.0, d * 0.003)) /* from afar a body is coarse and a pixel wide: the lamp must not sink into it */, 1.0); vP = vec4(A.xyz, c.z / c.w); vQ = position * (r + px); w.xy += vQ; gl_Position = projectionMatrix * w;
}`;
const DISC_FRAG = /* glsl */`in vec2 vQ; flat in vec3 vC; flat in vec4 vP; flat in vec2 vR; out vec4 o;
void main() { if (texelFetch(tDepth, ivec2(gl_FragCoord.xy), 0).r > vP.w * 1.0002) discard; float cov = clamp((vR.x - length(vQ)) / vR.y + 0.5, 0.0, 1.0); if (cov <= 0.0) discard; vec3 v = vP.xyz - uCam, ins, tr; float d = length(v); aerial(uCam, v / d, d, ins, tr); vec3 c = vC * tr * uGain; c *= min(1.0, 6000.0 / max(max(c.r, max(c.g, c.b)), 1.0)) * cov; o = vec4(c, lum(c) * gl_FragCoord.w); }`;

export class Beams {
  constructor(engine, { beams = 768, discs = 4096 } = {}) {
    Object.assign(this, { engine, sources: [], ready: false, nB: 0, nD: 0 }); this.B = new Float32Array(beams * 12); this.D = new Float32Array(discs * 12); this.tB = dataTexture(this.B, 3, beams, THREE.RGBAFormat, THREE.FloatType); this.tD = dataTexture(this.D, 3, discs, THREE.RGBAFormat, THREE.FloatType);
    const env = { ...engine.view, ...engine.skyU, ...engine.sky.haze, uGain: frame.uGain }, make = (name, g, order, uniforms, vertexShader, fragmentShader, side) => { g.instanceCount = 0; g.boundingSphere = new THREE.Sphere(new THREE.Vector3(), 1e5); const m = new THREE.Mesh(g, new THREE.RawShaderMaterial({ glslVersion: THREE.GLSL3, name, side, transparent: true, depthWrite: false, depthTest: false, blending: THREE.CustomBlending, blendSrc: THREE.OneFactor, blendDst: THREE.OneFactor, blendEquation: THREE.AddEquation, uniforms: { ...env, ...uniforms }, vertexShader, fragmentShader })); m.name = name; m.frustumCulled = false; m.renderOrder = order; m.matrixAutoUpdate = false; m.visible = false; engine.forward.add(m); return m; };
    const box = new THREE.InstancedBufferGeometry(); box.setAttribute('position', new THREE.Float32BufferAttribute([-1, -1, 0, 1, -1, 0, 1, 1, 0, -1, 1, 0, -1, -1, 1, 1, -1, 1, 1, 1, 1, -1, 1, 1], 3)); box.setIndex([0, 2, 1, 0, 3, 2, 4, 5, 6, 4, 6, 7, 0, 1, 5, 0, 5, 4, 3, 7, 6, 3, 6, 2, 0, 4, 7, 0, 7, 3, 1, 2, 6, 1, 6, 5]); // seen from outside, counterclockwise with z towards the viewer
    this.beams = make('beams', box, -3, { ...engine.g, uLeaf: engine.leaf, tBeam: { value: this.tB } }, BEAM_VERT, COMMON + VIEW + GBUF + SKY_SAMPLE + AERIAL + GAIN + BEAM_FRAG, THREE.FrontSide);
    const quad = new THREE.InstancedBufferGeometry(); quad.setAttribute('position', new THREE.Float32BufferAttribute([-1, -1, 1, -1, 1, 1, -1, 1], 2)); quad.setIndex([0, 1, 2, 0, 2, 3]); this.discs = make('beam-lamps', quad, 7, { uPxW: this.uPxW = { value: 0.001 }, uTime: frame.uTime, tDisc: { value: this.tD } }, DISC_VERT, COMMON + VIEW + SKY_SAMPLE + AERIAL + GAIN + DISC_FRAG, THREE.DoubleSide);
  }
  async build() { await compiled(this.engine.r, this.beams.material, this.discs.material); this.ready = true; return this; }
  // x, y, z: the lamp. dx, dy, dz: where it points (length one). cd: candelas on its axis. tone: colour. reach: metres. wide: tangent of half the opening of a cone; 0 for a dipped headlamp of which only the pool on the road is seen.
  beam(x, y, z, dx, dy, dz, manner, reach, cd, tone, wide = 0.4) { const { B } = this, o = this.nB * 12; if (o >= B.length || cd <= 0) return; this.nB++; const k = cd * LUX; B[o] = x; B[o + 1] = y; B[o + 2] = z; B[o + 3] = reach; B[o + 4] = dx; B[o + 5] = dy; B[o + 6] = dz; B[o + 7] = manner; B[o + 8] = tone[0] * k; B[o + 9] = tone[1] * k; B[o + 10] = tone[2] * k; B[o + 11] = wide; }
  // size: radius of the glass. every: seconds between two flashes.
  disc(x, y, z, dx, dy, dz, lobe, size, cd, tone, every = 0) { const { D } = this, o = this.nD * 12; if (o >= D.length || cd <= 0) return; this.nD++; const k = cd * LUX; D[o] = x; D[o + 1] = y; D[o + 2] = z; D[o + 3] = size; D[o + 4] = dx; D[o + 5] = dy; D[o + 6] = dz; D[o + 7] = lobe; D[o + 8] = tone[0] * k; D[o + 9] = tone[1] * k; D[o + 10] = tone[2] * k; D[o + 11] = every; }
  // Before the picture is drawn.
  prepare(dt) {
    const on = this.ready && frame.uDusk.value < 4; this.nB = this.nD = 0; if (on) for (const s of this.sources) s(this, frame.uDusk.value, dt); const e = this.engine; this.uPxW.value = 2 / (e.camera.projectionMatrix.elements[5] * e.h);
    for (const [m, n, t] of [[this.beams, this.nB, this.tB], [this.discs, this.nD, this.tD]]) { m.visible = n > 0; m.geometry.instanceCount = n; if (n) t.needsUpdate = true; }
  }
}
