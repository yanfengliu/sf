// What the fog of a film is made of (film.js): a block of cloud, 128 x 128 x 128, without seams to any side, worked out once by the graphics card.
// r: heads, round above, with creases between them, in three sizes. g: threads, drawn out and curled as the wind leaves them at a torn edge. b, a: how far to either side whatever is smaller is carried by the eddies of this size.
import * as THREE from 'three';
import { Pass } from '../common.js';

const N = 128;
const FRAG = /* glsl */`
uniform float uZ; in vec2 vUv; out vec4 o;
uvec3 pcg(uvec3 v) { v = v * 1664525u + 1013904223u; v.x += v.y * v.z; v.y += v.z * v.x; v.z += v.x * v.y; v ^= v >> 16u; v.x += v.y * v.z; v.y += v.z * v.x; v.z += v.x * v.y; return v; }
vec3 rnd(ivec3 c, int P, int s) { c = ((c % P) + P) % P; return vec3(pcg(uvec3(c.x + 131 * s, c.y + 57 * s, c.z + 911 * s))) / 4294967295.0; }
// Smooth noise around 0 that repeats after P cells.
float smoothly(vec3 p, int P, int s) { vec3 i = floor(p), f = p - i, u = f * f * f * (f * (f * 6.0 - 15.0) + 10.0); ivec3 c = ivec3(i); float r = 0.0;
  for (int k = 0; k < 8; k++) { ivec3 d = ivec3(k & 1, (k >> 1) & 1, k >> 2); vec3 w = mix(1.0 - u, u, vec3(d)); r += w.x * w.y * w.z * dot(rnd(c + d, P, s) * 2.0 - 1.0, f - vec3(d)); } return r * 1.25; }
vec3 three(vec3 p, int P, int s) { return vec3(smoothly(p, P, s), smoothly(p, P, s + 1), smoothly(p, P, s + 2)); }
// Eddies: what a thread in the air follows. It neither gathers nor thins out anywhere.
vec3 curl(vec3 p, int P, int s) { const float e = 0.08; vec3 x = three(p + vec3(e, 0, 0), P, s) - three(p - vec3(e, 0, 0), P, s), y = three(p + vec3(0, e, 0), P, s) - three(p - vec3(0, e, 0), P, s), z = three(p + vec3(0, 0, e), P, s) - three(p - vec3(0, 0, e), P, s); return vec3(y.z - z.y, z.x - x.z, x.y - y.x) / (2.0 * e); }
// Heads: of the scattered balls the highest at each place, less the one below it, so that valleys are left between them.
float heads(vec3 p, int P, int s) { ivec3 c = ivec3(floor(p)); float a = 0.0, b = 0.0; for (int z = -1; z < 2; z++) for (int y = -1; y < 2; y++) for (int x = -1; x < 2; x++) { ivec3 q = c + ivec3(x, y, z); vec3 h = rnd(q, P, s), m = vec3(q) + 0.5 + 0.86 * (h - 0.5); float l = distance(p, m), v = (0.45 + 0.55 * rnd(q, P, s + 7).x) * smoothstep(1.12, 0.0, l); if (v > a) { b = a; a = v; } else b = max(b, v); } return a - 0.42 * b; }
void main() {
  vec3 p = vec3(vUv, uZ); vec3 e = curl(p * 4.0, 4, 3) / 4.0, e2 = curl(p * 9.0, 9, 21) / 9.0; vec3 q = p + e * 0.085 + e2 * 0.045;
  float h = 0.56 * heads(q * 4.0, 4, 11) + 0.29 * heads(q * 8.0 + 0.3, 8, 13) + 0.15 * heads(q * 17.0 + 0.7, 17, 17);
  vec3 f = p + e * 0.19 + e2 * 0.11; float w = 0.0, k = 0.5; for (int i = 0; i < 4; i++) { int P = i == 0 ? 5 : i == 1 ? 10 : i == 2 ? 21 : 41; float v = 1.0 - abs(smoothly(f * float(P), P, 41 + i)) * 2.4; w += k * v * v; k *= 0.55; }
  o = vec4(h * 1.42 - 0.02, w * 0.92, 0.5 + 0.30 * e.x + 0.12 * e2.x, 0.5 + 0.30 * e.z + 0.12 * e2.z);
}`;
export function cloudBlock(r) {
  const t = new THREE.WebGL3DRenderTarget(N, N, N, { format: THREE.RGBAFormat, type: THREE.HalfFloatType /* with 256 steps the heads stood in terraces of twelve centimetres, which one saw as fine lines like grain in wood */, minFilter: THREE.LinearMipmapLinearFilter, magFilter: THREE.LinearFilter, wrapS: THREE.RepeatWrapping, wrapT: THREE.RepeatWrapping, generateMipmaps: true, depthBuffer: false }); t.texture.wrapR = THREE.RepeatWrapping; t.texture.colorSpace = THREE.NoColorSpace;
  const p = new Pass(FRAG, { uZ: { value: 0 } }, { name: 'fog film block' }); for (let z = 0; z < N; z++) { p.uniforms.uZ.value = (z + 0.5) / N; t.texture.generateMipmaps = z === 0 || z === N - 1; /* the chain is made with the first and filled after the last */ p.render(r, t, z); } r.setRenderTarget(null); Pass.all.delete(p); return t;
}
