// The two tiles the white of the surf is made of, drawn once on the card when a shore is opened. Both repeat; TILE, NET: metres one of them covers.
// Skin: what thick foam looks like, soft billows with creases between them. r: height, gb: its slope, a: fine bubbles.
// Net: how foam opens. r: how much foam there has to be before it covers this place (about every value equally often, so foam of the amount 0.3 covers a third), g: the same for a second, finer net, b: bubbles, a: slow noise.
// Holes open at different moments and push the foam before them until it is a thread between two of them: cells round points of unequal weight, so that large ones and small ones lie side by side; a thread is thick where three meet.
import * as THREE from 'three';
import { Pass, rt } from '../../../engine/common.js';

export const TILE = 4, NET = 7, STEEP = 1.2; // STEEP: the slope that fills a whole channel
const TOOLS = /* glsl */`in vec2 vUv; out vec4 o;
  vec2 spot(vec2 c, float n, float e) { c = mod(c, n); uvec3 v = uvec3(uint(c.x), uint(c.y), uint(e)) * 1664525u + 1013904223u; v.x += v.y * v.z; v.y += v.z * v.x; v.z += v.x * v.y; v ^= v >> 16u; v.x += v.y * v.z; v.y += v.z * v.x; return vec2(v.xy >> 8u) / 16777216.0; }
  float wave(vec2 u, float n, float e) { vec2 q = u * n, c = floor(q), f = q - c; f = f * f * f * (f * (f * 6.0 - 15.0) + 10.0); return mix(mix(spot(c, n, e).x, spot(c + vec2(1, 0), n, e).x, f.x), mix(spot(c + vec2(0, 1), n, e).x, spot(c + 1.0, n, e).x, f.x), f.y); }
  vec2 wave2(vec2 u, float n, float e) { return vec2(wave(u, n, e), wave(u, n, e + 7.0)) - 0.5; }
  float pores(vec2 u, float n, float e) { vec2 q = u * n, c = floor(q); float d = 9.0; for (int y = -1; y < 2; y++) for (int x = -1; x < 2; x++) { vec2 g = c + vec2(x, y), z = spot(g, n, e); d = min(d, length(q - g - z) / (0.5 + 0.7 * spot(g, n, e + 3.0).x)); } return clamp(d, 0.0, 1.0); }`;
const SKIN = px => /* glsl */`${TOOLS}
  /* rounded heaps with soft creases: the nearer of their middles counts, blended where two are about as near */
  float heaps(vec2 u, float n, float e) { vec2 q = u * n, c = floor(q); float s = 0.0; for (int y = -2; y <= 2; y++) for (int x = -2; x <= 2; x++) { vec2 g = c + vec2(x, y), z = spot(g, n, e), k = spot(g, n, e + 40.0); float l = length(q - g - z); s += exp(-5.0 * (l * l / (0.60 + 0.70 * k.x) - 0.45 * k.y)); } return log(s) / 5.0 * 0.62 + 0.36; }
  float high(vec2 u) { float slow = 0.5 * wave(u, 6.0, 71.0) + 0.3 * wave(u, 13.0, 72.0) + 0.2 * wave(u, 29.0, 73.0); u += 0.060 * wave2(u, 5.0, 3.0) + 0.020 * wave2(u, 15.0, 9.0); return 0.42 * slow + 0.34 * heaps(u, 7.0, 1.0) + 0.17 * heaps(u + 0.1, 15.0, 2.0) + 0.07 * heaps(u, 34.0, 3.0); }
  void main() { const float E = 1.0 / ${px}.0; float h = high(vUv), x = high(vUv + vec2(E, 0.0)), z = high(vUv + vec2(0.0, E)); vec2 s = vec2(x - h, z - h) / (E * ${TILE}.0) * 0.20; o = vec4(h, s / ${(2 * STEEP).toFixed(2)} + 0.5, 0.5 * pores(vUv, 83.0, 5.0) + 0.5 * pores(vUv, 191.0, 6.0)); }`;
const NETS = /* glsl */`${TOOLS}
  /* how deep in a hole a place lies, 0 on the thread between two. n: holes along the tile, big: how unequal they are */
  float hole(vec2 u, float n, float e, float big) { vec2 q = u * n, c = floor(q); float D[25]; int m = 0, at = 0; for (int y = -2; y <= 2; y++) for (int x = -2; x <= 2; x++) { vec2 g = c + vec2(x, y), z = spot(g, n, e), k = spot(g, n, e + 40.0); D[m] = length(q - g - 0.5 - 0.92 * (z - 0.5)) - big * k.x * k.x * k.x; if (D[m] < D[at]) at = m; m++; } float s = 1e-3; for (int i = 0; i < 25; i++) if (i != at) { float t = D[i] - D[at] + 1e-4; s += 1.0 / (t * t); } return inversesqrt(s); }
  float need(vec2 u, float n, float e) { vec2 v = u + 0.34 / n * wave2(u, n * 0.5, e + 60.0) * 2.0 + 0.16 / n * wave2(u, n * 2.0, e + 70.0) * 2.0 + 0.06 / n * wave2(u, n * 6.0, e + 80.0) * 2.0; float a = hole(v, n, e, 0.75), b = hole(v + 0.3, n * 2.6 - mod(n * 2.6, 1.0), e + 1.0, 0.7), c = hole(v, n * 7.0, e + 2.0, 0.6); a = clamp(a * 1.35, 0.0, 1.0); float t = max(a, max(b * 1.25 * smoothstep(0.03, 0.26, a), c * 1.9 * smoothstep(0.03, 0.24, a) * smoothstep(0.38, 0.70, wave(u, n * 1.5, e + 93.0)))); return t + 0.34 * (wave(u, n * 0.75 - mod(n * 0.75, 1.0), e + 90.0) - 0.5) + 0.22 * (wave(u, n * 3.0, e + 91.0) - 0.5); }
  void main() { float a = need(vUv, 6.0, 11.0), b = need(vUv, 11.0, 31.0); o = vec4(LEVEL(a), LEVEL(b), 0.6 * pores(vUv, 71.0, 51.0) + 0.4 * pores(vUv, 167.0, 52.0), 0.6 * wave(vUv, 5.0, 41.0) + 0.4 * wave(vUv, 12.0, 42.0)); }`;
const make = (r, frag, name, px, aniso) => { const to = rt(px, px, { type: THREE.UnsignedByteType, mips: true, wrap: THREE.RepeatWrapping }), p = new Pass(frag, {}, { name }); to.texture.generateMipmaps = true; to.texture.minFilter = THREE.LinearMipmapLinearFilter; to.texture.anisotropy = aniso; return { texture: to.texture, pass: p, to, draw: () => p.render(r, to) }; };
export const LEVEL = '#define LEVEL(x) (1.0 / (1.0 + exp(-1.7 * ((x) - 0.235) / 0.155)))\n'; // about as many places at every value
export const foamSkin = (r, px = 1024) => make(r, SKIN(px), 'foam skin', px, 8), foamNet = (r, px = 1024) => make(r, LEVEL + NETS, 'foam net', px, 8);
