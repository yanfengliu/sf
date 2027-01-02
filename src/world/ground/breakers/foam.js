// The skin of dense foam, a tile that repeats every TILE metres, made once on the card: heaps on heaps of bubbles, as broken water has them. r: height, gb: its slope, a: where it tears first.
import * as THREE from 'three';
import { Pass, rt } from '../../../engine/common.js';

export const TILE = 4, STEEP = 2.2; // the slope that fills a whole channel
export function foamSkin(r, px = 1024) {
  const to = rt(px, px, { type: THREE.UnsignedByteType, mips: true, wrap: THREE.RepeatWrapping }), p = new Pass(/* glsl */`in vec2 vUv; out vec4 o;
    vec2 spot(vec2 c, float n, float e) { c = mod(c, n); uvec3 v = uvec3(uint(c.x), uint(c.y), uint(e)) * 1664525u + 1013904223u; v.x += v.y * v.z; v.y += v.z * v.x; v.z += v.x * v.y; v ^= v >> 16u; v.x += v.y * v.z; v.y += v.z * v.x; return vec2(v.xy >> 8u) / 16777216.0; }
    float heaps(vec2 u, float n, float e) { vec2 q = u * n, c = floor(q); float h = 0.0; for (int y = -1; y < 2; y++) for (int x = -1; x < 2; x++) { vec2 g = c + vec2(x, y), z = spot(g, n, e), k = spot(g, n, e + 40.0); float R = 0.45 + 0.55 * k.x * k.x + 0.1, l = length(q - g - z) / R; h = max(h, sqrt(max(0.0, 1.0 - l * l)) * (0.5 + 0.5 * k.y)); } return h; }
    float wave(vec2 u, float n, float e) { vec2 q = u * n, c = floor(q), f = q - c; f = f * f * (3.0 - 2.0 * f); return mix(mix(spot(c, n, e).x, spot(c + vec2(1, 0), n, e).x, f.x), mix(spot(c + vec2(0, 1), n, e).x, spot(c + 1.0, n, e).x, f.x), f.y); }
    float high(vec2 u) { u += 0.030 * (vec2(wave(u, 7.0, 3.0), wave(u, 7.0, 9.0)) - 0.5); float a = heaps(u, 5.0, 1.0), b = heaps(u + 0.1, 12.0, 2.0), c = heaps(u, 27.0, 3.0), d = heaps(u, 61.0, 4.0), e = heaps(u, 131.0, 5.0); return 0.40 * a + 0.27 * b * (0.45 + 0.55 * a) + 0.17 * c * (0.4 + 0.6 * b) + 0.10 * d + 0.06 * e; }
    void main() { const float E = 1.0 / ${px}.0; float h = high(vUv), x = high(vUv + vec2(E, 0.0)), z = high(vUv + vec2(0.0, E)); vec2 s = vec2(x - h, z - h) / (E * ${TILE}.0) * 0.42; o = vec4(h, s / ${(2 * STEEP).toFixed(2)} + 0.5, 0.55 * wave(vUv, 9.0, 21.0) + 0.3 * wave(vUv, 23.0, 22.0) + 0.15 * wave(vUv, 61.0, 23.0)); }`, {}, { name: 'foam skin' });
  to.texture.generateMipmaps = true; to.texture.minFilter = THREE.LinearMipmapLinearFilter; to.texture.anisotropy = 8; return { texture: to.texture, pass: p, draw: () => p.render(r, to) };
}
