// What one sees of a street lamp at dusk is not its glass, a hand wide, but the small ball of light that air and lens make of it. The city draws the glass with its true brightness, and against a sky that is still bright that is a pale dot.
// In the fog of a film (film.js) each lamp of the bridge gets that ball, as strong as on photographs that were exposed for dusk, and so do the red lights on top of its towers. They are the lamps whose light stands in the fog, in the same order, so a row that comes on is seen to come on.
import * as THREE from 'three';
import { COMMON } from '../common.js';
import { VIEW } from '../renderer.js';
import { AERIAL, SKY_SAMPLE } from '../sky.js';
import { GG, LG, TL } from '../../world/assets/landmarks/bridge/plan.js';

const MOST = 176, HALF = 0.014, CORE = 6, FROM = 640, PEAK = 1.5; // how many at most; half its square in shares of the height of the picture, and how many times smaller its bright middle is; from so many metres away its middle is so bright (white is 0.8). Farther away it is dimmer, but less than the lamp itself: the eye does the same.
const TOPS = [0, LG].map(s => [GG.X(s, TL), 230.05, GG.Z(s, TL)]), RED = [3.4, 0.28, 0.1];
const VERT = /* glsl */`precision highp float; precision highp int; precision highp sampler2D; uniform sampler2D tDepth; uniform vec2 uDz, uRes; uniform vec3 uCam; uniform mat4 projectionMatrix, viewMatrix; in vec2 position; in vec4 aAt; in vec3 aTone; out vec2 vQ; flat out vec3 vC; flat out vec3 vP;
void main() {
  gl_Position = vec4(2.0, 2.0, 2.0, 1.0); vQ = position; vP = aAt.xyz; vC = vec3(0.0); if (aAt.w <= 0.0) return; vec4 w = viewMatrix * vec4(aAt.xyz, 1.0), c = projectionMatrix * w; vec2 n = c.xy / c.w; if (w.z > -1.0 || max(abs(n.x), abs(n.y)) > 1.04) return;
  // How much of it is free: nine looks at what stands nearest about its middle. Its own glass and arm do not count.
  ivec2 at = ivec2((n * 0.5 + 0.5) * uRes); float free = 0.0; for (int i = 0; i < 9; i++) { float d = texelFetch(tDepth, clamp(at + ivec2(i % 3 - 1, i / 3 - 1), ivec2(0), ivec2(uRes) - 1), 0).r; free += d <= 0.0 || uDz.x / (d + uDz.y) > -w.z - 2.5 ? 1.0 : 0.0; } if (free == 0.0) return;
  vC = aTone * (aAt.w * free / 9.0 * ${PEAK.toFixed(2)} * min(${FROM.toFixed(1)} / length(aAt.xyz - uCam), 3.0)); gl_Position = vec4(n + position * ${(2 * HALF).toFixed(4)} * vec2(uRes.y / uRes.x, 1.0), 0.5, 1.0); }`;
const FRAG = /* glsl */`in vec2 vQ; flat in vec3 vC; flat in vec3 vP; out vec4 o;
void main() { float r = dot(vQ, vQ); if (r >= 1.0) discard; float g = pow(1.0 + r * ${(CORE * CORE).toFixed(1)}, -1.5) * (1.0 - r) * (1.0 - r); vec3 v = vP - uCam, ins, tr; float d = length(v); aerial(uCam, v / d, d, ins, tr); vec3 c = vC * tr * g; o = vec4(c, lum(c) / d); }`;
export class Glare {
  constructor(engine) {
    this.e = engine; const g = new THREE.InstancedBufferGeometry(), put = (name, k) => { const a = new THREE.InstancedBufferAttribute(new Float32Array(MOST * k), k); a.setUsage(THREE.DynamicDrawUsage); g.setAttribute(name, a); return a; }; this.at = put('aAt', 4); this.tone = put('aTone', 3);
    g.setAttribute('position', new THREE.Float32BufferAttribute([-1, -1, 1, -1, 1, 1, -1, 1], 2)); g.setIndex([0, 1, 2, 0, 2, 3]); g.instanceCount = 0; g.boundingSphere = new THREE.Sphere(new THREE.Vector3(), 1e5);
    const m = this.mesh = new THREE.Mesh(g, new THREE.RawShaderMaterial({ glslVersion: THREE.GLSL3, name: 'fog film glare', side: THREE.DoubleSide, transparent: true, depthWrite: false, depthTest: false, blending: THREE.CustomBlending, blendSrc: THREE.OneFactor, blendDst: THREE.OneFactor, blendEquation: THREE.AddEquation, uniforms: { ...engine.view, ...engine.skyU, ...engine.sky.haze }, vertexShader: VERT, fragmentShader: COMMON + VIEW + SKY_SAMPLE + AERIAL + FRAG }));
    Object.assign(m, { name: 'fog film glare', frustumCulled: false, renderOrder: 7, matrixAutoUpdate: false }); engine.forward.add(m); // the forward scene tells the shader that fog lies before it
  }
  // lamps: [x, y, z, how far it has come on], tone: red, green and blue of all of them, of brightness one. dusk: how high the sun stands for the lamps.
  set(lamps, tone, dusk) {
    const { at, tone: c } = this, red = THREE.MathUtils.smoothstep(0.6 - dusk, 0, 0.8); let n = 0; const put = (l, on, t) => { if (on > 0 && n < MOST) { at.array.set([l[0], l[1], l[2], on], n * 4); c.array.set(t, n * 3); n++; } };
    for (const l of lamps) put(l, l[3], tone); for (const l of TOPS) put(l, red * 0.8, RED); at.needsUpdate = c.needsUpdate = true; this.mesh.geometry.instanceCount = n; return n;
  }
  dispose() { this.e.forward.remove(this.mesh); this.mesh.geometry.dispose(); this.mesh.material.dispose(); }
}
