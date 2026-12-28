import * as THREE from 'three';
import { gMaterial } from '../../../src/engine/materials.js';
import { SLOPE } from './plan.js';
import { movingTime, PITCH, PERIOD } from './rise.js';

// The sign of iAxis.w carries direction. Upward flights keep their original
// positive drop. Reversing both phases keeps the previous frame aligned.
// Positions of the tread and the upright just below it. The treads level out
// under both combs and shorten where they slip under the plates. At the end
// of a period the first one is gone and a new one comes out at the foot.
const VERT = /* glsl */`
in vec3 position;
in vec4 iPlace, iAxis, iStep;
uniform vec2 uSteps;
#ifndef SHADOW
out vec4 vStep;
#endif
const float pitch = ${PITCH}, slope = ${SLOPE};
float midAt(float phase) { return iStep.x - (iAxis.w < 0.0 ? 1.0 - phase : phase) * pitch; }
vec3 atStep(float phase) {
  float mid = midAt(phase);
  float u = clamp(mid + position.x * pitch, iStep.y, iStep.z);
  float d = clamp((mid + position.z * pitch - iStep.w) * slope, 0.0, abs(iAxis.w));
  vec2 p = iPlace.xy + u * iAxis.xy + (iPlace.w + position.y * iAxis.z) * vec2(-iAxis.y, iAxis.x);
  return vec3(p.x, iPlace.z - d, p.y);
}
void main() {
  bool front = gl_VertexID >= 4;
  vec3 n = front ? vec3(iAxis.x, 0.0, iAxis.y) : vec3(0.0, 1.0, 0.0);
#ifndef SHADOW
  float edge = min(iStep.z, midAt(uSteps.x) + 0.5 * pitch);
  float u = clamp(midAt(uSteps.x) + position.x * pitch, iStep.y, iStep.z);
  vStep = vec4(edge - u, position.y * iAxis.z, iAxis.z, front ? 1.0 : 0.0);
#endif
  emit(atStep(uSteps.x), atStep(uSteps.y), n);
}`;
const FRAG = /* glsl */`
in vec4 vStep;
void main() {
  float x = vStep.x, v = vStep.y, w = vStep.z, face = vStep.w;
  float px = max(0.001, max(fwidth(v), fwidth(x)));
  float edge = min(x - 0.039, min(v, w - v) - 0.025);
  float yellow = (1.0 - smoothstep(-px, px, edge)) * (1.0 - face);
  yellow = mix(yellow, 0.127 * (1.0 - face), smoothstep(0.04, 0.19, px));
  float groove = cos(v * 185.0) * (1.0 - smoothstep(0.006, 0.03, px));
  vec3 c = mix(vec3(0.042, 0.044, 0.047) * (1.0 - 0.46 * face + 0.22 * groove), vec3(0.485, 0.32, 0.029), yellow);
  writeG(c, vN, 0.61, 0.28, 0.0, 0.0, 0.80 - 0.23 * face);
}`;
const clocks = new WeakMap();
function motion(e) {
  let mat = clocks.get(e); if (mat) return mat;
  const uSteps = { value: new THREE.Vector2() }; let last;
  function flush() {
    const t = movingTime(globalThis.sf) / PERIOD, phase = t - Math.floor(t), dt = t - last;
    uSteps.value.set(phase, phase - (Math.abs(dt) < 0.25 ? dt : 0)); last = t;
  }
  flush(); e.sets.push({ main() {}, shadow() {}, flush });
  mat = gMaterial({ name: 'moving stairs', vert: VERT, frag: FRAG, uniforms: { uSteps } });
  clocks.set(e, mat); return mat;
}

// One pair of faces per tread. Close and distant entrances use the same
// heights, yellow nosings and silhouette.
export function movingSteps(ctx, name, flights) {
  const g = new THREE.InstancedBufferGeometry(), places = [], axes = [], steps = [];
  g.setAttribute('position', new THREE.Float32BufferAttribute([-.5,1,0, .5,1,0, .5,0,0, -.5,0,0, .5,0,0, .5,1,0, .5,1,1, .5,0,1], 3));
  g.setIndex([0,1,2,0,2,3,4,5,6,4,6,7]);
  // Keep the entrances of one station together in a single draw.
  g.boundingSphere = new THREE.Sphere();
  for (const f of flights) {
    const axis = f.turn * Math.PI / 180, c = Math.cos(axis), s = Math.sin(axis);
    for (let i = 0; i < f.count + 2; i++) {
      places.push(f.x, f.z, f.y, f.left); axes.push(c, s, f.right - f.left, f.down ? -f.drop : f.drop);
      steps.push(f.top + i * PITCH, f.top, f.foot, f.start);
    }
    const u = (f.top + f.foot) / 2, v = (f.left + f.right) / 2;
    const center = new THREE.Vector3(f.x + c * u - s * v, f.y - f.drop / 2, f.z + s * u + c * v);
    g.boundingSphere.union(new THREE.Sphere(center, Math.hypot(f.foot - f.top, f.drop, f.right - f.left) / 2 + 0.01));
  }
  g.instanceCount = steps.length / 4;
  for (const [key, data] of [['iPlace', places], ['iAxis', axes], ['iStep', steps]]) g.setAttribute(key, new THREE.InstancedBufferAttribute(Float32Array.from(data), 4));
  return ctx.put(name, g, { mat: motion(ctx.e), shadow: false });
}
