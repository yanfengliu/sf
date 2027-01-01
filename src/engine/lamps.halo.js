// Street lamps in the fog: the drops around a lamp catch its light, so it stands in a ball of glow, and one with a hood over a cone that reaches down to the street. fogbank.js knows how much light all the lamps of a neighbourhood give the fog; this is what the single ones near the camera do to it.
// Each of them is a square around the lamp. Along every line of sight in it a few places are asked how much light the lamp sends there and how much of that the drops send on to the eye: most of it goes straight on, so the glow is brightest close to the lamp. Houses and whatever stands in front cut it off.
// Nothing of it runs by day, nor where no fog is near: then one look at the map of the fog is all it costs.
import * as THREE from 'three';
import { COMMON, GAIN, compiled } from './common.js';
import { VIEW } from './renderer.js';
import { FOGGED } from './sky.js';
import { frame } from './materials.js';
import { FIELD, fogU } from './fogfield.js';
import { PHOTOCELL, WAYS } from './lamps.table.js';
import { HEADS, SPREAD, lampU } from './lamps.near.js';

export const HALO = { MOST: 64, FAR: 120, BALL: 9, STEPS: 6, AHEAD: 0.9, WALK: 250 }; const { MOST, FAR, BALL, STEPS, AHEAD, WALK } = HALO; // so many lamps at once, metres as far as they go, the radius of the glow, places along a line of sight, how much of the light goes on ahead (0 to all sides alike, 1 all of it), metres the camera goes before all lamps of the city are looked through again
const g = v => Number.isInteger(v) ? v + '.0' : String(v);
// The light that comes from the drops along a line of sight, for a fog that takes away b of it per metre. x: from the line's nearest place to the lamp over to the lamp, dir: along the line. from, to: the piece of it that counts, in metres from that place. n: 0 to 1, where in each step it looks.
export const GLOW = /* glsl */`
float glowAlong(vec4 H, vec4 K, vec3 x, vec3 dir, float from, float to, float b, float n) {
  float h = max(length(x), 0.16), p0 = atan(from / h), p1 = atan(to / h), sum = 0.0;
  for (int i = 0; i < ${STEPS}; i++) { float u = (float(i) + n) / ${g(STEPS)}, p = p0 + (p1 - p0) * u * u /* close steps where the light goes straight on */, c = cos(p), r = h / c, s = h * tan(p), k = 1.0 + ${g(AHEAD)} * s / r, w = max(1.0 - r * r / ${g(BALL * BALL)}, 0.0); sum += sent(H, K, (dir * s - x) / r) * ${g(+(1 - AHEAD * AHEAD).toFixed(4))} / (k * k) * exp(-b * r) * w * w * u; }
  return sum * 2.0 * (p1 - p0) / ${g(STEPS)} * b / (12.566371 * h); }
`;
const VERT = /* glsl */`precision highp float; precision highp int; precision highp sampler2D; uniform mat4 projectionMatrix, viewMatrix; uniform vec3 uCam; uniform float uFar; in vec2 position; in float aLamp; flat out vec4 vH, vK, vC; flat out int vI;
${PHOTOCELL} ${SPREAD} ${HEADS} ${FIELD}
void main() {
  gl_Position = vec4(2, 2, 2, 1); vI = int(aLamp); vH = headOf(vI); vK = kindOf(vI); float on = lampOn(vK.y); if (on <= 0.0) return; float d = distance(uCam, vH.xyz); on *= smoothstep(uFar, uFar * 0.7, d); if (on <= 0.0) return;
  vec3 l = fogLayer(vH.xz, d); float b = uFog.z * fogEdge(l.z) * smoothstep(-16.0, 16.0, vH.y - l.y) * smoothstep(8.0, -40.0, vH.y - l.x); if (b < 2e-4) return; vC = vec4(uTone[int(vK.z) >> 3] * on, b);
  vec4 w = viewMatrix * vec4(vH.xyz, 1.0); if (w.z > ${g(BALL)}) return; if (d < ${g(BALL * 1.05)} || -w.z < 0.5 * d) { gl_Position = vec4(position, 0.0, 1.0); return; } // from inside the ball, or far aside, it may be anywhere in the picture
  w.xy += position * (${g(BALL * 1.12)} * d * d / (sqrt(d * d - ${g(BALL * BALL)}) * -w.z)); gl_Position = projectionMatrix * w;
}`;
const FRAG = /* glsl */`
#ifdef FOGGY
${FOGGED} uniform vec4 uFogLayer;
#endif
uniform highp usampler2D tWalls; flat in vec4 vH, vK, vC; flat in int vI; out vec4 o; ${SPREAD} ${GLOW}
float wallAt(vec2 v) { float f = atan(v.y, v.x) * ${g(WAYS / 2)} / PI - 0.5; int a = int(floor(f)), k = vI * ${WAYS}; ivec2 p = ivec2(k & 2047, k >> 11); return 1.0 / max(mix(float(texelFetch(tWalls, p + ivec2(a & ${WAYS - 1}, 0), 0).r), float(texelFetch(tWalls, p + ivec2((a + 1) & ${WAYS - 1}, 0), 0).r), fract(f)) / 32768.0, 1e-4); }
void main() {
  vec3 ray = rayAt(gl_FragCoord.xy / uRes), e = vH.xyz - uCam; float rl = length(ray); vec3 dir = ray / rl; float s0 = dot(e, dir); vec3 x = e - dir * s0; float h2 = dot(x, x); if (h2 >= ${g(BALL * BALL - 0.1)}) discard;
  float z = texelFetch(tDepth, ivec2(gl_FragCoord.xy), 0).r, end = z <= 0.0 ? 1e5 : linZ(z) * rl, half1 = sqrt(${g(BALL * BALL)} - h2), from = max(-s0, -half1), to = min(end - s0, half1); if (to <= from) discard;
  vec2 v = (dir * clamp(0.0, from, to) - x).xz; float r = length(v), way = 1.0; if (r > 1.5) { float d = wallAt(v); way = 1.0 - smoothstep(d + 0.9, d + 2.7, r); if (way <= 0.0) discard; }
  vec3 c = vC.rgb * (glowAlong(vH, vK, x, dir, from, to, vC.a, ign(gl_FragCoord.xy, uFrame)) * way * uGain);
#ifdef FOGGY
  if (uFogLayer.x > 0.5) c *= fogFront(max(s0, 0.0)).a;
#endif
  o = vec4(c, lum(c) / max(s0, 1.0)); }`;

export class LampHalos {
  constructor(engine, lamps) {
    Object.assign(this, { engine, lamps, at: new THREE.Vector3(1e9, 0, 0), hub: new THREE.Vector3(1e9, 0, 0), about: [], far: { value: FAR } }); const geo = new THREE.InstancedBufferGeometry(), no = this.no = new THREE.InstancedBufferAttribute(new Float32Array(MOST), 1); no.setUsage(THREE.DynamicDrawUsage);
    geo.setAttribute('position', new THREE.Float32BufferAttribute([-1, -1, 1, -1, 1, 1, -1, 1], 2)); geo.setIndex([0, 1, 2, 0, 2, 3]); geo.setAttribute('aLamp', no); geo.instanceCount = 0; geo.boundingSphere = new THREE.Sphere(new THREE.Vector3(), 1e5);
    const m = this.mesh = new THREE.Mesh(geo, new THREE.RawShaderMaterial({ glslVersion: THREE.GLSL3, name: 'lamp-halos', side: THREE.DoubleSide, transparent: true, depthWrite: false, depthTest: false, blending: THREE.CustomBlending, blendSrc: THREE.OneFactor, blendDst: THREE.OneFactor, blendEquation: THREE.AddEquation, uniforms: { ...engine.view, ...lampU, ...fogU, tFogA: engine.sky.haze.tFogA, tFogB: engine.sky.haze.tFogB, uFogLayer: engine.sky.haze.uFogLayer, tWalls: lamps.pass.uniforms.tWalls, uGain: frame.uGain, uFar: this.far }, vertexShader: VERT, fragmentShader: COMMON + VIEW + GAIN + FRAG }));
    Object.assign(m, { name: 'lamp-halos', frustumCulled: false, renderOrder: 5, matrixAutoUpdate: false, visible: false });
  }
  // Fog within reach of the camera?
  get foggy() { const f = this.engine.fog, p = this.engine.camera.position; if (!f || f.at === null || f.off || p.y > 420) return false; const { W, H, x0, z0, res } = f.field, i = Math.floor((p.x - x0) / res), k = Math.floor((p.z - z0) / res); return i >= 0 && k >= 0 && i < W && k < H && f.bytes[(k * W + i) * 2 + 1] * 50 < FAR; }
  // At dusk, with the other lights of the night: a still picture or a film that begins in the fog waits for that, and has the glow at once.
  async build() { this.engine.forward.add(this.mesh); await compiled(this.engine.r, this.mesh.material); return this; }
  prepare() { this.mesh.visible = this.lamps.on && this.foggy; const p = this.engine.camera.position; if (this.mesh.visible && this.at.distanceToSquared(p) > 36) this.choose(p); }
  // The lamps nearest to the camera, out of the few hundred in the quarter around it. When there are more than there is room for, the last ones fade out before they drop from the list.
  choose(p) {
    this.at.copy(p); const { shade: { head }, n } = this.lamps, near = [], R = FAR + 6 + WALK;
    if (Math.abs(p.x - this.hub.x) > WALK || Math.abs(p.z - this.hub.z) > WALK) { this.hub.copy(p); this.about = []; for (let i = 0, k = 0; i < n; i++, k += 8) if (Math.abs(head[k] - p.x) < R && Math.abs(head[k + 2] - p.z) < R) this.about.push(i); }
    for (const i of this.about) { const k = i * 8, d = Math.hypot(head[k] - p.x, head[k + 1] - p.y, head[k + 2] - p.z); if (d < FAR + 6) near.push([d, i]); } near.sort((a, b) => a[0] - b[0]);
    const N = Math.min(near.length, MOST); this.far.value = near.length > MOST ? Math.max(near[MOST][0] - 6, 20) : FAR; for (let i = 0; i < N; i++) this.no.array[i] = near[i][1]; this.no.needsUpdate = true; this.mesh.geometry.instanceCount = N;
  }
}
