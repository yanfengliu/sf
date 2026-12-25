// Where the fog lies (see fogbank.js): shared by the pass that draws it and by the water, which lies in its shade. Without fog the density is 0 and the textures are never read.
import * as THREE from 'three';

export const fogU = { tWay: { value: null }, tDrift: { value: null }, uWay: { value: new THREE.Vector4(0, 0, 1, 1) }, uFog: { value: new THREE.Vector4(0, 235, 0, 1) }, uMove: { value: new THREE.Vector4() } }; // uFog: reach, thickness, density per metre
export const FIELD = /* glsl */`
uniform sampler2D tWay, tDrift; uniform vec4 uWay, uFog, uMove;
vec2 fogWay(vec2 p) { return textureLod(tWay, (p - uWay.xy) * uWay.zw, 0.0).rg * 12750.0; } // metres of way behind the ocean; metres to the nearest fog
float fogNoise(vec2 p, float size, float t) { return textureLod(tDrift, p / size, max(0.0, log2(t * 0.0022 * 256.0 / size))).r; }
// Upper side, lower side, and how far inside the front (metres).
vec3 fogLayer(vec2 p, float t) {
  float a = fogNoise(p + uMove.xy, 5300.0, t), b = fogNoise(p + uMove.zw, 1450.0, t), deep = uFog.x - fogWay(p).x + (a - 0.5) * 760.0 + (b - 0.5) * 260.0, k = 1.0 - exp(-max(deep, 0.0) / 2100.0);
  return vec3(74.0 + (uFog.y - 74.0) * k + (a - 0.5) * 80.0 + (b - 0.5) * (40.0 + 62.0 * k), mix(34.0, -8.0, smoothstep(0.0, 1500.0, deep)), deep); }
float fogEdge(float deep) { return smoothstep(40.0, 720.0, deep); }
// What the sun sends through the layer to a place under it.
float fogSun(vec3 p, vec3 L, float t) {
  if (uFog.z <= 0.0 || L.y < 0.01) return 1.0; float s = max(L.y, 0.12); vec2 q = p.xz + L.xz / s * max(110.0 - p.y, 0.0); if (fogWay(q).y > 300.0) return 1.0;
  vec3 l = fogLayer(q, t); return exp(-uFog.z * 0.8 * fogEdge(l.z) * max(l.x - max(l.y, p.y), 0.0) / s); }
`;
