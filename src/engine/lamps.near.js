// The street lamps' lists, and their light on bars and ropes: what is thinner than a few pixels is drawn over the finished picture, so the pass in lamps.js never sees it.
// Worked out in the vertex shader at both ends of every bar. The uniforms are here from the start (empty until dusk), because the shaders that read them are built with the page.
import * as THREE from 'three';
import { frame } from './materials.js';
import { dataTexture } from './batch.js';
import { GRID, KELVIN, PHOTOCELL, REACH } from './lamps.table.js';

// How a lamp shares out its light, as in lamps.table.js.
export const SPREAD = /* glsl */`float spread(int cls, float c, float q) { return cls == 0 ? (0.42 + 0.58 * smoothstep(0.97, 0.5, c)) * smoothstep(0.03, 0.26, c) * mix(0.3, 1.0, smoothstep(-0.75, 0.25, q)) * (1.0 - 0.25 * max(q, 0.0)) + 0.010 + 0.030 * smoothstep(-0.35, 0.05, c) : cls == 1 ? mix(0.22, 1.0, smoothstep(-0.92, -0.1, c)) * mix(1.0, 0.45, smoothstep(0.75, 1.0, c)) : cls == 2 ? smoothstep(-0.55, 0.0, c) * mix(1.0, 0.4, smoothstep(0.75, 1.0, c)) + 0.01 : smoothstep(-0.28, 0.22, c) * (0.6 + 0.4 * smoothstep(0.95, 0.5, c)) + 0.02; }
float sent(vec4 H, vec4 K, vec3 d) { int cls = int(K.z) & 7; float s = sqrt(max(1.0 - d.y * d.y, 1e-4)); return K.x * spread(cls, -d.y, dot(d.xz, vec2(cos(H.w), sin(H.w))) / s); } // light sent in direction d
`;
// Two numbers of four for each lamp. H: where its light comes from, where its arm points (angle from x towards z). K: strength, its light cell, manner + 8 x colour, height of the ground below.
export const HEADS = /* glsl */`uniform highp sampler2D tHead; vec4 headOf(int i) { return texelFetch(tHead, ivec2((i & 1023) * 2, i >> 10), 0); } vec4 kindOf(int i) { return texelFetch(tHead, ivec2((i & 1023) * 2 + 1, i >> 10), 0); } uniform vec3 uTone[5];\n`;

const kelvin = KELVIN.map(c => { const l = c[0] * 0.2126 + c[1] * 0.7152 + c[2] * 0.0722; return new THREE.Vector3(...c.map(v => v / l)); }), I = THREE.RedIntegerFormat; // all equally bright
export const lampU = { tHead: { value: dataTexture(new Float32Array(4), 1, 1, THREE.RGBAFormat, THREE.FloatType) }, tLampCell: { value: dataTexture(new Uint32Array(1), 1, 1, I, THREE.UnsignedIntType, 'R32UI') }, tLampList: { value: dataTexture(new Uint16Array(1), 1, 1, I, THREE.UnsignedShortType, 'R16UI') }, uTone: { value: kelvin }, uLamps: { value: 0 }, uDusk: frame.uDusk };
// p: a place on the bar, T: its direction, V: towards the eye. Multiply by its colour and uGain. Houses do not stop this light.
export const ON_BAR = PHOTOCELL + SPREAD + HEADS + /* glsl */`
uniform highp usampler2D tLampCell, tLampList; uniform float uLamps;
vec3 lampsOnBar(vec3 p, vec3 T, vec3 V) {
  vec3 sum = vec3(0.0); if (uLamps < 0.5 || uDusk > -2.2) return sum; ivec2 c = ivec2(floor((p.xz - vec2(${GRID.x0}.0, ${GRID.z0}.0)) / ${GRID.cell}.0)); if (c.x < 0 || c.y < 0 || c.x >= ${GRID.n} || c.y >= ${GRID.n}) return sum;
  uint e = texelFetch(tLampCell, c, 0).r; int n = min(int(e & 127u), 20), first = int(e >> 7); vec3 vp = V - T * dot(T, V); float lv = max(length(vp), 1e-3);
  for (int j = 0; j < n; j++) { int q = first + j, i = int(texelFetch(tLampList, ivec2(q & 2047, q >> 11), 0).r); vec4 H = headOf(i); vec3 l = H.xyz - p; float r2 = dot(l, l); if (r2 > ${(REACH * REACH).toFixed(1)}) continue; vec4 K = kindOf(i); float on = lampOn(K.y); if (on <= 0.0) continue;
    float t = r2 / ${(REACH * REACH).toFixed(1)}; t = 1.0 - t * t; vec3 L = l * inversesqrt(max(r2, 1e-4)), lp = L - T * dot(T, L); float ll = max(length(lp), 1e-3), ph = acos(clamp(dot(vp, lp) / (lv * ll), -1.0, 1.0)); // a round bar shows the eye as much of its lit side as the moon does
    sum += uTone[int(K.z) >> 3] * (on * t * t * sent(H, K, -L) / max(r2, 0.25) * ll * 0.25 * ((3.14159265 - ph) * cos(ph) + sin(ph))); }
  return sum / 3.14159265; }
`;
