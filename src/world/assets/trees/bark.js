import * as THREE from 'three';
import { compiled, Pass } from '../../../engine/common.js';
import { hex } from './util.js';

// Bark of each species, painted once into tiling texture arrays: colour + height, then normal + roughness + cavity. One tile covers `tile` metres of trunk.
// depth: metres from the bottom of a furrow to the top of a ridge; grain: 1 for a bark that tears along the stem, 0 for one that breaks into pieces; crust: how much lichen stays on it (BARK_F in shaders.js).
export const BARK = {
  plane: { style: 0, crust: 0.15, rough: 0.74, c: ['#a39c84', '#86856f', '#746e60', '#94937b'], depth: 0.0016 },
  pollard: { style: 1, rough: 0.90, c: ['#716a5e', '#4d463d', '#8d8674', '#5f584d'], depth: 0.0048 },
  ficus: { style: 2, grain: 0.6, crust: 0.6, rough: 0.68, c: ['#928c80', '#7d766a', '#a59f92', '#696355'], depth: 0.0018 },
  olive: { style: 3, rough: 0.93, c: ['#87817a', '#57524b', '#9c968d', '#706b63'], depth: 0.012, freq: [5, 2] },
  furrow: { style: 3, rough: 0.93, c: ['#6f675b', '#403a32', '#857d6f', '#5b5348'], depth: 0.007, freq: [8, 2] },
  pine: { style: 4, crust: 0.4, rough: 0.93, c: ['#7b6656', '#2f2620', '#93806f', '#604c3e'], depth: 0.018 },
  cypress: { style: 3, grain: 0.6, crust: 0.6, rough: 0.93, c: ['#837a6e', '#4a4036', '#978f83', '#6a5c4f'], depth: 0.008, freq: [11, 2] },
  arbutus: { style: 5, rough: 0.5, grain: 1, crust: 0, c: ['#6f4537', '#93694c', '#58372c', '#93805d'], depth: 0.0022 },
  lophostemon: { style: 5, grain: 0.7, crust: 0.1, rough: 0.62, c: ['#8a6e5b', '#a58e76', '#6f594b', '#928d72'], depth: 0.0022 },
  plum: { style: 6, rough: 0.6, c: ['#4f443e', '#382f2b', '#6b5f57', '#443a35'], depth: 0.0026 },
  eucalyptus: { style: 7, grain: 1, crust: 0, rough: 0.66, c: ['#b0a898', '#868176', '#c2bbab', '#84694f'], depth: 0.0026 },
  phoenix: { style: 8, crust: 0.2, rough: 0.94, c: ['#ab9a87', '#42372f', '#d3c6b4', '#8f7f70'], depth: 0.015, freq: [5, 14] }, phoenixcut: { style: 8, crust: 0, rough: 0.92, c: ['#9c8568', '#5e4b36', '#d6c196', '#866f56'], depth: 0.005, freq: [0, 0] }, // the second one is for the stumps under the crown (u below 0, grow.js) and has to follow the first
  cordyline: { style: 3, rough: 0.93, c: ['#857b6c', '#4d453b', '#988f7f', '#6d6457'], depth: 0.010, freq: [7, 5] },
  stringy: { style: 3, grain: 0.6, rough: 0.93, c: ['#6d5443', '#3b2c23', '#846a57', '#59432f'], depth: 0.009, freq: [12, 2] },
};
export const BARKS = Object.keys(BARK);

const PAINT = /* glsl */`
in vec2 vUv; out vec4 o; uniform vec3 uC[4]; uniform vec2 uF; uniform float uSeed; uniform int uOctaves;
float ph(vec2 i, vec2 p) { return hash12(mod(i, p) + uSeed * 7.0 + 0.5); }
float pn(vec2 q, vec2 p) { vec2 i = floor(q), f = fract(q); f = f * f * (3.0 - 2.0 * f); return mix(mix(ph(i, p), ph(i + vec2(1, 0), p), f.x), mix(ph(i + vec2(0, 1), p), ph(i + vec2(1, 1), p), f.x), f.y); }
float pf(vec2 u, vec2 p) { float a = 0.5, s = 0.0; for (int i = 0; i < uOctaves; i++) { s += a * pn(u * p, p); p *= 2.0; a *= 0.5; u += 0.0; } return s / 0.97; }
// Nearest and second nearest cell point, and the cell's own random number.
vec3 pv(vec2 q, vec2 p) { vec2 i = floor(q), f = fract(q); float a = 9.0, b = 9.0, id = 0.0; for (int y = -1; y <= 1; y++) for (int x = -1; x <= 1; x++) { vec2 g = vec2(x, y), c = i + g, o = vec2(ph(c, p), ph(c + 17.3, p)); float d = length(g + 0.15 + 0.7 * o - f); if (d < a) { b = a; a = d; id = ph(c + 5.7, p); } else if (d < b) b = d; } return vec3(a, b, id); }
// Interlacing ridges running along the trunk.
float ridges(vec2 u, vec2 p, float warp) { float w = pf(u, vec2(3.0, 2.0)) * warp; float n = pn(vec2(u.x + w, u.y) * p, p), m = pn(vec2(u.x - w * 0.7, u.y + 0.37) * p * vec2(2.0, 2.0), p * 2.0); return 1.0 - abs(n * 2.0 - 1.0) * 0.65 - abs(m * 2.0 - 1.0) * 0.35; }
// Cells whose borders wander: nearest, second nearest, number of the cell. warp: how far, in tiles.
vec3 pieces(vec2 u, vec2 p, vec2 warp) { vec2 w = u + (vec2(pf(u + 0.13, vec2(6.0, 5.0)), pf(u + 0.57, vec2(5.0, 6.0))) - 0.5) * warp; return pv(w * p, p); }
// The same with a fourth number: 1 where the border runs along the stem, 0 where it lies across it. Bark tears along the stem; across it only thin cracks.
vec4 plates(vec2 u, vec2 p, vec2 warp) { vec2 q = (u + (vec2(pf(u + 0.13, vec2(6.0, 5.0)), pf(u + 0.57, vec2(5.0, 6.0))) - 0.5) * warp) * p, i = floor(q), f = fract(q), v = vec2(0.0), w = v; float a = 9.0, b = 9.0, id = 0.0; for (int y = -1; y <= 1; y++) for (int x = -1; x <= 1; x++) { vec2 g = vec2(x, y), c = i + g, o = g + 0.12 + 0.76 * vec2(ph(c, p), ph(c + 17.3, p)); float d = length(o - f); if (d < a) { b = a; w = v; a = d; v = o; id = ph(c + 5.7, p); } else if (d < b) { b = d; w = o; } } vec2 e = abs(w - v) / p; return vec4(a, b, id, e.x / (e.x + e.y + 1e-4)); }
void main() {
  vec2 u = vUv; float h = 0.5; vec3 c = uC[0]; float fine = pf(u, vec2(48.0)), mid = pf(u + 0.31, vec2(9.0)), big = pf(u + 0.77, vec2(3.0));
  vec2 wu = u + (vec2(pf(u, vec2(7.0)), pf(u + 0.5, vec2(7.0))) - 0.5) * 0.09;
#if STYLE == 0 // plane: thin plates come off in jigsaw patches; below lies cream, then yellow-green, which turns olive and grey with the years
    vec3 A = pieces(u, vec2(5.0, 4.0), vec2(0.30, 0.26)), B = pieces(u + 0.37, vec2(9.0, 7.0), vec2(0.20, 0.18)), C = pieces(u + 0.71, vec2(17.0, 13.0), vec2(0.10, 0.09)); float e1 = A.y - A.x, e2 = B.y - B.x, e3 = C.y - C.x, on2 = step(0.52, B.z) * step(0.30, A.z), on3 = step(0.80, C.z + 0.25 * (mid - 0.5)), age = mix(A.z, B.z * 0.55 + 0.45, on2);
    vec3 young = mix(uC[0], uC[3], smoothstep(0.15, 0.45, age)), old = mix(uC[1], uC[2], smoothstep(0.66, 0.96, age)); c = mix(young, old, smoothstep(0.44, 0.52, age)); c = mix(c, uC[2] * 0.86, on3 * 0.85); float edge = mix(e1, min(e1 * 1.4, e2), on2), rim = smoothstep(0.0, 0.05, edge) * mix(1.0, smoothstep(0.0, 0.08, e3), on3);
    float dots = smoothstep(0.80, 0.93, pn(u * vec2(61.0, 47.0), vec2(61.0, 47.0))); c *= 0.80 + 0.40 * pf(u + 0.4, vec2(11.0, 9.0)); c *= 0.90 + 0.20 * fine; c = mix(c, c * 0.62, dots * 0.5); c *= mix(0.55, 1.0, rim); h = 0.10 + 0.42 * age * smoothstep(0.0, 0.10, edge) + 0.30 * on3 * smoothstep(0.0, 0.14, e3) + 0.10 * fine + 0.05 * dots;
#elif STYLE == 1 // old pollard: thin grey scales on a brown ground, longer than wide, wrinkled across the stem, pale where one has just come off
    vec4 A = plates(u, vec2(12.0, 9.0), vec2(0.16, 0.16)); vec3 B = pieces(u + 0.41, vec2(21.0, 19.0), vec2(0.08, 0.08)); float e = A.y - A.x, e2 = B.y - B.x, w1 = pf(u, vec2(4.0, 5.0)), ring = pn(vec2(u.x * 5.0 + w1 * 2.0, u.y * 29.0 + pf(u + 0.3, vec2(5.0, 3.0)) * 6.0), vec2(5.0, 29.0)), wide = 0.03 + 0.22 * A.w * smoothstep(0.35, 0.7, pf(u + 0.8, vec2(5.0, 4.0))), up = smoothstep(0.0, wide, e), bald = step(0.80, A.z), small = step(0.45, B.z) * (1.0 - bald), fib = pn(vec2(u.x * 43.0 + mid * 4.0, u.y * 13.0), vec2(43.0, 13.0));
    c = mix(uC[0], uC[3], smoothstep(0.1, 0.8, A.z)); c = mix(c, uC[2], bald * 0.75); c = mix(c, uC[0] * 0.82, small * 0.5); c *= 0.72 + 0.34 * pf(u + 0.2, vec2(13.0, 15.0)) + 0.26 * fib; c *= mix(1.0, 0.70 + 0.30 * smoothstep(0.0, 0.08, e2), small); c = mix(uC[1] * 0.8, c, 0.25 + 0.75 * up); c *= 0.84 + 0.26 * ring; h = (0.25 + 0.75 * up) * (0.30 + 0.24 * A.z * (1.0 - bald)) + 0.16 * small * smoothstep(0.0, 0.14, e2) + 0.14 * ring + 0.10 * fib + 0.05 * fine;
#elif STYLE == 2 // fig: smooth grey skin, stained along the stem, with fine wrinkles across it and swarms of pale corky dots
    float st = pf(u + 0.2, vec2(7.0, 1.0)), wr = pn(vec2(u.x * 7.0 + mid * 1.5, u.y * 53.0 + mid * 5.0), vec2(7.0, 53.0)), wr2 = pn(vec2(u.x * 13.0, u.y * 101.0 + big * 9.0), vec2(13.0, 101.0)), col = floor(u.x * 29.0 + 1.5 * mid); vec2 p = vec2(29.0, 41.0), q = vec2(u.x * p.x + 1.5 * mid, u.y * p.y + 7.0 * ph(vec2(col, 3.0), p) + 2.0 * mid), id = floor(q), f = fract(q) - 0.5 - 0.5 * (vec2(ph(id + 3.3, p), ph(id + 9.1, p)) - 0.5); float on = step(0.62, 0.55 * ph(id, p) + 0.75 * pf(u + 0.9, vec2(4.0, 7.0))), dot_ = on * smoothstep(0.26, 0.10, length(f * vec2(0.5 + 0.7 * ph(id + 1.7, p), 1.3)));
    c = mix(uC[0], uC[1], smoothstep(0.40, 0.66, st)); c = mix(c, uC[2], smoothstep(0.52, 0.74, mid) * 0.7); c = mix(c, uC[3], smoothstep(0.56, 0.74, big) * 0.45); c = mix(c, uC[3] * 0.9, smoothstep(0.60, 0.72, pf(u + 0.6, vec2(15.0, 2.0))) * 0.5); c *= 0.92 + 0.16 * fine; c *= 0.86 + 0.18 * wr + 0.10 * wr2; c = mix(c, uC[2], dot_ * 0.45); h = 0.35 + 0.18 * mid + 0.14 * wr + 0.08 * wr2 + 0.26 * dot_ + 0.04 * fine;
#elif STYLE == 3 // furrows: long ridges that part and meet again, uF.x across and uF.y along a tile, frayed on their backs, with thin cracks across
    vec4 A = plates(u, uF, vec2(0.13, 0.26)), B = plates(u + 0.29, uF * vec2(2.0, 3.0), vec2(0.09, 0.14)); float e = A.y - A.x, e2 = B.y - B.x, wide = 0.05 + (0.10 + 0.42 * pf(u + 0.6, vec2(4.0, 2.0))) * smoothstep(0.35, 0.75, A.w), up = smoothstep(0.0, wide, e) * mix(0.6 + 0.4 * smoothstep(0.0, 0.05, e), 1.0, A.w), wide2 = 0.03 + 0.20 * smoothstep(0.4, 0.8, B.w), crack = smoothstep(0.0, wide2, e2), fib = pn(vec2(u.x * 47.0 + mid * 5.0, u.y * 7.0), vec2(47.0, 7.0)), fib2 = pn(vec2(u.x * 97.0 + mid * 8.0, u.y * 17.0), vec2(97.0, 17.0));
    h = up * (0.46 + 0.12 * A.z) + 0.18 * crack * up + 0.16 * fib * (0.3 + 0.7 * up) + 0.08 * fib2; c = mix(uC[0], uC[3], smoothstep(0.25, 0.75, 0.5 * A.z + 0.5 * B.z)); c = mix(c, uC[2], smoothstep(0.50, 0.95, up * (0.35 + 0.65 * fib)) * 0.75); c *= 0.62 + 0.46 * fib + 0.28 * fib2; c *= mix(0.70, 1.0, crack); c = mix(uC[1] * (0.55 + 0.6 * fib), c, smoothstep(0.0, 0.8, up)); c *= 0.84 + 0.32 * mid;
#elif STYLE == 4 // pine: long plates of thin scales that lie on each other like slates, split along the stem by deep dark furrows
    vec4 A = plates(u, vec2(6.0, 2.0), vec2(0.17, 0.26)), B = plates(u + 0.3, vec2(12.0, 11.0), vec2(0.11, 0.09)); vec3 C = pieces(u + 0.8, vec2(25.0, 27.0), vec2(0.05, 0.05)); float e = A.y - A.x, wide = 0.05 + (0.16 + 0.60 * smoothstep(0.3, 0.7, pf(u + 0.4, vec2(5.0, 2.0)))) * smoothstep(0.30, 0.70, A.w), t = smoothstep(0.0, wide, e), e2 = B.y - B.x, s = smoothstep(0.0, 0.05 + 0.10 * B.w, e2), s3 = smoothstep(0.0, 0.10, C.y - C.x);
    h = t * (0.46 + 0.10 * A.z + 0.26 * B.z * s + 0.10 * C.z * s3) + 0.06 * fine; c = mix(uC[0], uC[3], B.z); c = mix(c, uC[2], smoothstep(0.55, 0.95, C.z * 0.5 + B.z * 0.5) * 0.8); c *= 0.72 + 0.52 * fine; c *= mix(0.66, 1.0, s) * mix(0.86, 1.0, s3); c = mix(uC[1] * (0.5 + 0.8 * fine), c, smoothstep(0.05, 0.85, t));
#elif STYLE == 5 // smooth skin that peels: thin brown sheets tear along the stem, curl off and leave a paler one, which darkens again
    vec2 w = u + (vec2(pf(u + 0.1, vec2(5.0, 4.0)), pf(u + 0.6, vec2(6.0, 4.0))) - 0.5) * vec2(0.12, 0.42); float tear = 0.05 * (pn(vec2(u.x * 23.0, u.y * 31.0), vec2(23.0, 31.0)) - 0.5), a = pf(w + 0.13, vec2(7.0, 2.0)) + tear, b = pf(w + 0.55, vec2(11.0, 3.0)) + tear, old = smoothstep(0.482, 0.490, a), old2 = smoothstep(0.535, 0.543, b) * old, lift = old * smoothstep(0.530, 0.490, a), lift2 = old2 * smoothstep(0.580, 0.543, b), under = (1.0 - old) * smoothstep(0.455, 0.482, a), grain = pn(vec2(u.x * 31.0, u.y * 9.0 + mid * 2.0), vec2(31.0, 9.0)), split = smoothstep(0.90, 0.97, pn(vec2(u.x * 9.0, u.y * 37.0 + mid * 6.0), vec2(9.0, 37.0))) * old;
    c = mix(uC[3], uC[1], smoothstep(0.28, 0.46, a + 0.12 * (mid - 0.5))); c = mix(c, uC[0], old); c = mix(c, uC[2], old2); c *= 0.78 + 0.40 * mid; c *= 0.90 + 0.20 * grain; c = mix(c, c * 1.3 + 0.01, (lift + lift2) * 0.45); c *= (1.0 - 0.45 * under) * (1.0 - 0.5 * split); h = 0.22 + 0.24 * old + 0.20 * old2 + 0.22 * lift + 0.18 * lift2 - 0.2 * split + 0.05 * grain + 0.04 * fine;
#elif STYLE == 6 // plum: dark glossy skin with rows of corky dashes across it
    vec2 q = vec2(u.x * 9.0 + mid, u.y * 47.0 + mid * 2.0), id = floor(q); float r1 = ph(id, vec2(9.0, 47.0)), on = step(0.74, r1 * 0.8 + 0.4 * pf(u + 0.2, vec2(5.0, 9.0))), long_ = 0.12 + 0.34 * ph(id + 7.7, vec2(9.0, 47.0)); vec2 f = fract(q) - 0.5; float d = on * smoothstep(long_, long_ * 0.6, abs(f.x)) * smoothstep(0.30, 0.10, abs(f.y + 0.10 * sin(f.x * 6.0))), wr = pn(vec2(u.x * 6.0 + mid, u.y * 83.0), vec2(6.0, 83.0)); c = mix(uC[0], uC[1], smoothstep(0.35, 0.65, mid)); c = mix(c, uC[3], smoothstep(0.5, 0.7, big) * 0.6); c *= 0.84 + 0.24 * wr; c = mix(c, uC[2], d * 0.6); c *= 0.88 + 0.24 * fine; h = 0.36 + 0.34 * d + 0.16 * mid + 0.12 * wr;
#elif STYLE == 7 // blue gum: smooth, long stains of cream, grey and blue-grey along the stem; last year's grey sheet still sticks in patches with ragged ends, brown ribbons of it hang loose
    vec2 w = u + (vec2(pf(u + 0.1, vec2(5.0, 2.0)), pf(u + 0.6, vec2(4.0, 2.0))) - 0.5) * vec2(0.10, 0.34); float s = pf(w + 0.2, vec2(9.0, 1.0)), s2 = pf(w + 0.7, vec2(17.0, 2.0)), a = pf(w + 0.45, vec2(6.0, 1.0)), sheet = smoothstep(0.520, 0.530, a), lift = sheet * smoothstep(0.570, 0.530, a), under = (1.0 - sheet) * smoothstep(0.500, 0.520, a), fibre = pn(vec2(u.x * 71.0 + mid * 3.0, u.y * 5.0), vec2(71.0, 5.0)); float r = pf(w + 0.33, vec2(11.0, 1.0)), rib = smoothstep(0.648, 0.656, r), rl = rib * smoothstep(0.685, 0.656, r);
    c = mix(uC[0], uC[2], smoothstep(0.40, 0.60, s)); c = mix(c, uC[1], smoothstep(0.50, 0.66, s2) * 0.75); c = mix(c, uC[1] * vec3(0.82, 0.90, 1.0), smoothstep(0.55, 0.70, big) * 0.6); c = mix(c, uC[1] * vec3(0.70, 0.68, 0.66), sheet * 0.85); c = mix(c, uC[3], rib * 0.9); c *= 0.90 + 0.20 * mix(mid, fibre, 0.5); c *= mix(1.0, 0.80 + 0.40 * fibre, max(sheet, rib) * 0.7); c = mix(c, c * 1.3, (lift + rl) * 0.4); c *= 1.0 - 0.5 * under; h = 0.20 + 0.18 * sheet + 0.16 * lift + 0.34 * rib + 0.20 * rl + 0.06 * fibre * max(sheet, rib) + 0.04 * mid;
#else // date palm
    if (uF.x > 0.5) { // the stem: worn scars of old fronds, wide and low, uF.x across and uF.y rows (an even number) to a tile, every second row half a scar on. Torn flakes lie across it; dark slits gape above and below a scar, hardly any at its sides
      vec2 w = vec2(u.x * uF.x + mid - 0.5 + (fine - 0.5) * 0.2, u.y * uF.y + (mid - 0.5) * 1.6 + (big - 0.5) * 1.2 + (fine - 0.5) * 0.42), i0 = floor(w), v = vec2(0.0); float a = 9.0, b = 9.0, id = 0.0;
      for (int y = -1; y <= 1; y++) for (int x = -1; x <= 1; x++) { vec2 e = i0 + vec2(x, y), q = w - e - vec2(0.15 + 0.7 * ph(e, uF) + 0.5 * mod(e.y, 2.0), 0.22 + 0.56 * ph(e + 17.0, uF)); float d = length(q); if (d < a) { b = a; a = d; v = q; id = ph(e + 5.0, uF); } else b = min(b, d); }
      float y = u.y + (mid - 0.5) * 0.06 + (big - 0.5) * 0.05, flake = 0.55 * pn(vec2(u.x * 8.0 + mid * 3.0, y * 64.0), vec2(8.0, 64.0)) + 0.45 * pn(vec2(u.x * 21.0 + mid * 4.0, y * 140.0), vec2(21.0, 140.0)), grit = pn(u * 128.0, vec2(128.0));
      float open = smoothstep(0.22, 0.56, pf(u + 0.4, vec2(6.0, 11.0))), up = sat(v.y * 1.3 + 0.5), across = smoothstep(0.34, 0.80, abs(v.y) / (abs(v.x) + abs(v.y) + 1e-3)), t = 1.0 - (1.0 - smoothstep(0.0, 0.14 + 0.50 * open, b - a)) * across * (0.4 + 0.6 * open), lip = smoothstep(0.45, 0.95, up) * across * smoothstep(0.0, 0.5, t);
      h = 0.08 + 0.44 * t + 0.22 * up * t + 0.32 * (flake - 0.5) + 0.10 * (grit - 0.5); c = mix(uC[0], uC[3], id); c = mix(c, uC[2], sat(lip * 0.8 * smoothstep(0.25, 0.7, id * 0.5 + mid * 0.5) + 0.6 * smoothstep(0.60, 0.84, flake) * smoothstep(0.36, 0.66, mid))); c *= (0.46 + 1.08 * flake) * (0.86 + 0.28 * grit) * (0.70 + 0.60 * big); c = mix(uC[1] * (0.7 + 0.6 * flake), c, t);
    } else { // a stump cut in the last years: brown fibre along its sides, a pale sawn end full of pores
      float face = step(0.80, u.y), fib = pn(vec2(u.x * 46.0, u.y * 5.0), vec2(46.0, 5.0)), pore = smoothstep(0.52, 0.80, pn(u * vec2(52.0, 230.0), vec2(52.0, 230.0))); c = mix(mix(uC[1], uC[0], smoothstep(0.05, 0.75, u.y + 0.5 * (fib - 0.5))), uC[2] * (1.0 - 0.45 * pore), face); c = mix(c, uC[3], (1.0 - face) * smoothstep(0.45, 0.7, mid) * 0.6); c *= 0.80 + 0.4 * fine; h = 0.4 + (1.0 - face) * 0.5 * fib - face * 0.25 * pore;
    }
#endif
  o = vec4(sqrt(sat(c)), sat(h));
}`;
const RELIEF = /* glsl */`in vec2 vUv; layout(location = 0) out vec4 oA; layout(location = 1) out vec4 oB; uniform sampler2D tA; uniform float uD, uN, uRough;
float H(vec2 o) { return texture(tA, vUv + o / uN).a; }
void main() { vec4 a = texture(tA, vUv); vec2 g = vec2(H(vec2(1, 0)) - H(vec2(-1, 0)), H(vec2(0, 1)) - H(vec2(0, -1))) * 0.5 * uN * uD; float s = 0.0; for (int i = 0; i < 12; i++) { float k = float(i) * 2.4, q = 2.0 + float(i) * 1.1; s += H(vec2(cos(k), sin(k)) * q); } float cav = sat(0.80 + (a.a - s / 12.0) * 1.8 * sat(uD * 120.0)); vec3 n = normalize(vec3(-g, 1.0)); oA = a; oB = vec4(n.xy * 0.5 + 0.5, uRough, cav); }`;

export async function bakeBark(engine, ArrayRT, size = 512) {
  // Roughness is constant across each tile. Only colour and height need painting.
  const r = engine.r, gl = r.getContext(), dst = new ArrayRT(size, BARKS.length, { wrap: THREE.RepeatWrapping, aniso: 8 }), opt = { type: THREE.UnsignedByteType, minFilter: THREE.LinearFilter, magFilter: THREE.LinearFilter, wrapS: THREE.RepeatWrapping, wrapT: THREE.RepeatWrapping, depthBuffer: false, colorSpace: THREE.NoColorSpace }, tmp = new THREE.WebGLRenderTarget(size, size, opt);
  const paints = new Map(); for (const { style: STYLE } of Object.values(BARK)) if (!paints.has(STYLE)) paints.set(STYLE, new Pass(PAINT, { uC: { value: [0, 1, 2, 3].map(() => new THREE.Vector3()) }, uF: { value: new THREE.Vector2() }, uSeed: { value: 0 }, uOctaves: { value: 5 } }, { name: 'bark-paint', defines: { STYLE } })); // a program for each: the driver builds them side by side
  const relief = new Pass(RELIEF, { tA: { value: tmp.texture }, uRough: { value: 0 }, uD: { value: 0 }, uN: { value: size } }, { name: 'bark-relief' }); await compiled(r, ...paints.values(), relief);
  BARKS.forEach((k, i) => {
    const b = BARK[k], paint = paints.get(b.style), u = paint.uniforms;
    b.c.forEach((c, j) => u.uC.value[j].set(...hex(c))); u.uF.value.set(...(b.freq ?? [8, 2])); u.uSeed.value = i; paint.render(r, tmp);
    relief.uniforms.uD.value = b.depth / 0.6; relief.uniforms.uRough.value = b.rough; relief.render(r, dst, i);
  });
  r.setRenderTarget(null); for (const t of dst.textures) { r.state.bindTexture(gl.TEXTURE_2D_ARRAY, r.properties.get(t).__webglTexture); gl.generateMipmap(gl.TEXTURE_2D_ARRAY); } r.state.unbindTexture();
  tmp.dispose(); for (const q of [...paints.values(), relief]) { q.material.dispose(); Pass.all.delete(q); }
  return dst;
}
