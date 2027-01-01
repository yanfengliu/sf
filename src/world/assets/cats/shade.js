// The shade a cat lays on what it lies on: a chair, a window seat, the floor beside it. The light of a room is worked out without knowing who is in it, so the lit picture is made darker here: for every dot near the cat,
// how much of the light of that place the body keeps away, window by window and from all round. The body is a cloud of distances that comes with the cat (cloud() in grow.js). Costs nothing where no such cat is in the picture.
import * as THREE from 'three';
import { COMMON } from '../../../engine/common.js';
import { GBUF, VIEW } from '../../../engine/renderer.js';
import { LIT } from './look.js';

const ROUND = 260; // mm round the body that its shade reaches
const VERT = /* glsl */`precision highp float; uniform mat4 projectionMatrix, viewMatrix; uniform mat3 uTurn; uniform vec3 uFrom, uLow, uHigh; in vec3 position;
void main() { gl_Position = projectionMatrix * vec4(mat3(viewMatrix) * (uTurn * (mix(uLow, uHigh, position) * 0.001) + uFrom), 1.0); gl_Position.z = gl_Position.w * 0.5; }`; // never too near or too far: the lens may stand inside the box
const FRAG = COMMON + VIEW + GBUF + LIT + /* glsl */`
uniform sampler3D tBody; uniform vec4 uTail[10]; uniform mat3 uTurn; uniform vec3 uFrom, uLow, uHigh, uFirst, uMany; uniform float uCell; out vec4 o;
const float COAT = 5.0; // mm of hair that let no light through
float body(vec3 p) { vec3 q = (p - uFirst) / uCell, c = clamp(q, vec3(0.0), uMany - 1.0); return textureLod(tBody, (c + 0.5) / uMany, 0.0).r + length(q - c) * uCell - COAT; }
// How much of a light a place sees past the body. wide: tangent of half the angle under which it stands there
float past(vec3 p, vec3 L, float wide, float t, float least) { float v = 1.0; for (int i = 0; i < 16; i++) { float d = body(p + L * t); v = min(v, 0.5 + 0.5 * d / (t * wide + 1.5)); if (v <= 0.0 || t > 420.0) break; t += max(least, abs(d) * 0.85); } return smoothstep(0.0, 1.0, v); }
void main() {
  ivec2 at = ivec2(gl_FragCoord.xy); float z = texelFetch(tDepth, at, 0).r; if (z <= 0.0) discard; uvec4 Q = texelFetch(tG, at, 0); if ((Q.x >> 24) != 10u || gB(Q).a > 0.5) discard; // only what belongs to the room, not the cat itself and nobody who sits there
  vec3 p = (rayAt(gl_FragCoord.xy / uRes) * linZ(z) - uFrom) * uTurn * (1000.0 / dot(uTurn[1], uTurn[1])), edge = min(p - uLow, uHigh - p); float inside = min(edge.x, min(edge.y, edge.z)); if (inside <= 0.0) discard;
  vec3 n = normalize(octDec(gOct(Q)) * uTurn), a = normalize(abs(n.y) < 0.9 ? cross(n, vec3(0.0, 1.0, 0.0)) : cross(n, vec3(1.0, 0.0, 0.0))), b = cross(n, a), all = vec3(0.0), come = vec3(0.0), L, c; float e = endOf(p.z), r = ign(gl_FragCoord.xy, uFrame); p += n * 2.0;
  for (int i = 0; i < 7; i++) { float w = i == 6 ? 0.22 : 0.13, f = (float(i) + r) * 1.0472; L = i == 6 ? n : n * 0.56 + (a * cos(f) + b * sin(f)) * 0.8285; c = around(L, vec3(1.0), vec3(1.0), e) * w; all += c; come += c * past(p, L, 0.55, 3.0 + 3.0 * r, 9.0); }
  for (int i = 0; i < 6; i++) { if (!window(i, e, L, c)) continue; c *= max(dot(n, L), 0.0); if (c.g < 1e-6) continue; all += c; come += c * past(p, L, 0.24, 2.0 + 4.0 * r, 5.0); }
  // the tail: a round rod before the cloth hides the more of the half ball the nearer it hangs
  float tail = 1.0; for (int i = 0; i < 9; i++) { vec3 a = uTail[i].xyz, d = uTail[i + 1].xyz - a, v = p - a; float h = sat(dot(v, d) / dot(d, d)); v -= d * h; float l = length(v), q = mix(uTail[i].w, uTail[i + 1].w, h) + 3.0; tail = min(tail, 1.0 - 0.6366 * asin(min(1.0, q / max(l, q))) * sat(0.35 - dot(v, n) / l * 0.9)); }
  o = vec4(mix(vec3(1.0), come / max(all, vec3(1e-7)) * tail, smoothstep(0.0, 90.0, inside)), 1.0);
}`;
const corners = [], sides = [0, 2, 1, 1, 2, 3, 4, 5, 6, 5, 7, 6, 0, 1, 4, 1, 5, 4, 2, 6, 3, 3, 6, 7, 0, 4, 2, 2, 4, 6, 1, 3, 5, 3, 7, 5]; for (let i = 0; i < 8; i++) corners.push(i & 1, i >> 1 & 1, i >> 2);
// engine, the cloud of the cat and the numbers its other shaders use already -> a mesh for engine.forward
export function shade(engine, { at, cell, n, d }, { uTurn, uFrom, tLight, uTail }) {
  const t = new THREE.Data3DTexture(d, ...n); t.format = THREE.RedFormat; t.type = THREE.HalfFloatType; t.minFilter = t.magFilter = THREE.LinearFilter; t.unpackAlignment = 1; t.needsUpdate = true;
  const V = (p, more = 0) => ({ value: new THREE.Vector3(...p.map(v => v + more)) }), m = new THREE.RawShaderMaterial({ glslVersion: THREE.GLSL3, name: 'cat-shade', side: THREE.BackSide, transparent: true, depthTest: false, depthWrite: false, blending: THREE.CustomBlending, blendEquation: THREE.AddEquation, blendSrc: THREE.ZeroFactor, blendDst: THREE.SrcColorFactor, blendSrcAlpha: THREE.ZeroFactor, blendDstAlpha: THREE.OneFactor, vertexShader: VERT, fragmentShader: FRAG,
    uniforms: { ...engine.view, ...engine.g, uTurn, uFrom, tLight, uTail, tBody: { value: t }, uCell: { value: cell }, uFirst: V(at), uMany: V(n), uLow: V(at, -ROUND), uHigh: V(at.map((v, k) => v + (n[k] - 1) * cell), ROUND) } });
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(new Float32Array(corners), 3)); g.setIndex(sides); g.boundingSphere = new THREE.Sphere(new THREE.Vector3(), 1e6); m.addEventListener('dispose', () => t.dispose()); return { g, m };
}
