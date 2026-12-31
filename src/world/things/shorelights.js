// The lamps on the other shores of the bay at night, 73,000 of them (tools/bake/things/shorelights.mjs). From the city none of them covers a pixel: each is a point that keeps its candelas, like the street lamps (engine/lamps.js).
// The hills hide them as they should; the ground there is only good to a few metres, so a lamp may lie a little behind it.
import * as THREE from 'three';
import { COMMON, GAIN, compiled } from '../../engine/common.js';
import { VIEW } from '../../engine/renderer.js';
import { AERIAL, FOGGED, LUX, SKY_SAMPLE } from '../../engine/sky.js';
import { frame } from '../../engine/materials.js';
import { KELVIN, PHOTOCELL } from '../../engine/lamps.table.js';

// What reaches the city from each of them, a glance along the ground: home, lane, street, avenue, yard, high mast. Candelas.
const CANDELA = [14, 75, 140, 260, 700, 4200];
const VERT = /* glsl */`precision highp float; precision highp int; precision highp sampler2D;
#undef FOGGY
uniform mat4 projectionMatrix, viewMatrix; uniform float uPxW, uCd[${CANDELA.length}]; uniform vec3 uTone[${KELVIN.length}];
in vec2 position; in vec4 aLamp; out vec2 vQ; flat out vec3 vC; flat out vec2 vP; ${COMMON} ${VIEW} ${SKY_SAMPLE} ${AERIAL} ${GAIN} ${PHOTOCELL}
void main() {
  gl_Position = vec4(2, 2, 2, 1); int k = int(aLamp.w + 0.5), cls = k >> 3; float on = cls == 0 ? smoothstep(0.5, -3.0, uDusk) : lampOn(aLamp.xy); if (on <= 0.0) return; // homes light up one by one, but nobody can tell from here
  vec3 p = vec3(aLamp.x, aLamp.z * 0.25, aLamp.y); float sink = max(distance(p.xz, uCam.xz) - 8000.0, 0.0); p.y -= sink * sink / 1.46e7; vec3 v = p - uCam; float d = length(v); on *= smoothstep(150.0, 500.0, d); vec4 w = viewMatrix * vec4(p, 1.0); float px = -w.z * uPxW, r = 0.85 * px; if (w.z > -1.0 || on <= 0.0) return;
  vec3 ins, tr; aerial(uCam, v / d, d, ins, tr); vC = uTone[k & 7] * (uCd[cls] * ${LUX.toExponential(5)} * on / (3.14159 * r * r)) * tr * uGain; vec4 c = projectionMatrix * w; vP = vec2(c.z / c.w, px); vQ = position * 1.85; w.xy += vQ * px; gl_Position = projectionMatrix * w;
}`;
const FRAG = /* glsl */`
#ifdef FOGGY
${FOGGED} uniform vec4 uFogLayer;
#endif
in vec2 vQ; flat in vec3 vC; flat in vec2 vP; out vec4 o;
void main() { float cov = clamp(1.35 - length(vQ), 0.0, 1.0); if (cov <= 0.0 || texelFetch(tDepth, ivec2(gl_FragCoord.xy), 0).r > vP.x * 1.012) discard; vec3 c = vC * cov;
#ifdef FOGGY
  if (uFogLayer.x > 0.5) c *= fogFront(length(rayAt(gl_FragCoord.xy / uRes)) / gl_FragCoord.w).a; // the bank is measured along the line of sight, not along the axis of the lens
#endif
  o = vec4(c, lum(c) * gl_FragCoord.w); }`;

export class ShoreLights {
  // it: the item of nightlights.bin
  constructor(engine, it) {
    this.engine = engine; const n = this.n = it.n, { at: { array: at }, up: { array: up }, kind: { array: kind } } = it.data, a = new Int16Array(n * 4); for (let i = 0; i < n; i++) { a[i * 4] = at[i * 2]; a[i * 4 + 1] = at[i * 2 + 1]; a[i * 4 + 2] = up[i]; a[i * 4 + 3] = kind[i]; }
    const g = new THREE.InstancedBufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute([-1, -1, 1, -1, 1, 1, -1, 1], 2)); g.setAttribute('aLamp', new THREE.InstancedBufferAttribute(a, 4)); g.setIndex([0, 1, 2, 0, 2, 3]); g.instanceCount = n; g.boundingSphere = new THREE.Sphere(new THREE.Vector3(), 1e5);
    const m = this.mesh = new THREE.Mesh(g, new THREE.RawShaderMaterial({ glslVersion: THREE.GLSL3, name: 'shore-lights', side: THREE.DoubleSide, transparent: true, depthWrite: false, depthTest: false, blending: THREE.CustomBlending, blendSrc: THREE.OneFactor, blendDst: THREE.OneFactor, blendEquation: THREE.AddEquation, uniforms: { ...engine.view, ...engine.skyU, ...engine.sky.haze, uGain: frame.uGain, uDusk: frame.uDusk, uPxW: this.uPxW = { value: 0.001 }, uTone: { value: KELVIN.map(c => new THREE.Vector3(...c)) }, uCd: { value: CANDELA } }, vertexShader: VERT, fragmentShader: COMMON + VIEW + FRAG }));
    m.name = 'shore-lights'; m.frustumCulled = false; m.renderOrder = 6; m.matrixAutoUpdate = false; m.visible = false; engine.forward.add(m); this.ready = false;
  }
  async build() { await compiled(this.engine.r, this.mesh.material); this.ready = true; return this; }
  prepare() { const e = this.engine; if (this.mesh.visible = this.ready && frame.uDusk.value < 0.5) this.uPxW.value = 2 / (e.camera.projectionMatrix.elements[5] * e.h); }
}
