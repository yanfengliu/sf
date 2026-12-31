// Where the fog lies (see fogbank.js): shared by the pass that draws it and by the water, which lies in its shade. Without fog the density is 0 and the textures are never read.
import * as THREE from 'three';

export const fogU = { tWay: { value: null }, tDrift: { value: null }, uWay: { value: new THREE.Vector4(0, 0, 1, 1) }, uFog: { value: new THREE.Vector4(0, 235, 0, 1) }, uMove: { value: new THREE.Vector4() } }; // uFog: reach, thickness, density per metre
export const FIELD = /* glsl */`
uniform sampler2D tWay, tDrift; uniform vec4 uWay, uFog, uMove;
// Metres of way behind the ocean; metres to the nearest fog. Beyond the map the coast runs on, south-southeast towards Half Moon Bay and northwest to Point Reyes, and the front wanders in and out; from far above it would otherwise look drawn with a ruler.
vec2 fogWay(vec2 p) {
  float s = max(p.y - 14400.0, 0.0), n = max(-13400.0 - p.y, 0.0), o = s + n;
  if (o > 0.0) p.x += n * 0.55 - s * 0.24 + (textureLod(tDrift, p / 41000.0 + 0.31, 2.0).r - 0.5) * min(o * 1.1, 15000.0) + (textureLod(tDrift, p / 13000.0, 3.0).r - 0.5) * min(o * 0.6, 4200.0);
  vec2 w = textureLod(tWay, (p - uWay.xy) * uWay.zw, 0.0).rg * 12750.0; return o > 0.0 ? vec2(w.x, w.y * 0.45) : w; }
float fogNoise(vec2 p, float size, float t) { return textureLod(tDrift, p / size, max(0.0, log2(t * 0.0022 * 256.0 / size))).r; }
// Upper side, lower side, and how far inside the front (metres). way: what fogWay says of the place. t: how coarse it may be, given as a distance. far: how far away it is
vec3 fogLayerOf(float way, vec2 p, float t, float far) {
  float a = fogNoise(p + uMove.xy, 5300.0, t), b = fogNoise(p + uMove.zw, 1450.0, t), deep = uFog.x - way + (a - 0.5) * 760.0 + (b - 0.5) * 260.0, k = 1.0 - exp(-max(deep, 0.0) / 2100.0);
  // Its upper side rises and falls by some fifty metres. Far away only the crests are left of that: whoever looks along it from the height of its top would see it as torn islands over the horizon, with dark slots between them.
  float calm = 1.0 / (1.0 + far * far / 6.4e7), top = 74.0 + (uFog.y - 74.0) * k + mix(50.0 * k, (a - 0.5) * 80.0 + (b - 0.5) * (40.0 + 62.0 * k), calm), least = 80.0 + 60.0 * k;
  // Behind the front it never sinks to the water: such a hole would show the sea, or a piece of the bridge's deck. It thins out towards the front by its density (fogEdge).
  top = least + 20.0 * log2(1.0 + exp2(clamp((top - least) / 20.0, -20.0, 20.0))); return vec3(top, mix(34.0, -8.0, smoothstep(0.0, 1500.0, deep)), deep); }
vec3 fogLayer(vec2 p, float t) { return fogLayerOf(fogWay(p).x, p, t, t); }
float fogEdge(float deep) { return smoothstep(40.0, 720.0, deep); }
// What the sun sends through the layer to a place under it.
float fogSun(vec3 p, vec3 L, float t) {
  if (uFog.z <= 0.0 || L.y < 0.01) return 1.0; float s = max(L.y, 0.12); vec2 q = p.xz + L.xz / s * max(110.0 - p.y, 0.0); if (fogWay(q).y > 300.0) return 1.0;
  vec3 l = fogLayer(q, t); return exp(-uFog.z * 0.8 * fogEdge(l.z) * max(l.x - max(l.y, p.y), 0.0) / s); }
`;
