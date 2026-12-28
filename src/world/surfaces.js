import * as THREE from 'three';
import { COMMON, compiled, Pass } from '../engine/common.js';

// Close-range surface detail, computed on the GPU once at load and shared by streets and buildings.
// Two texture arrays: colour (square-root encoded linear albedo) with height, and normal with roughness and cavity. Every layer tiles.
export const SURF = { ASPHALT: 0, CONCRETE: 1, SLAB: 2, CLAY: 3, SOIL: 4, GRASS: 5, STUCCO: 6, PAINTED: 7, GRAVEL: 8, MULCH: 9, TRACK: 10, SAND: 11 };
export const SURF_SIZE = [1.1, 1.6, 1.3, 0.9, 1.4, 1.5, 1.3, 1.2, 1.2, 1.3, 1.4, 3.2]; // metres covered by one tile
const N = SURF_SIZE.length, SIZE = 1024;

const NOISE = /* glsl */`
vec2 wrap(vec2 p, float n) { return mod(p, n); }
float pn(vec2 p, float n) { vec2 i = floor(p), f = fract(p); f = f * f * (3.0 - 2.0 * f); return mix(mix(hash12(wrap(i, n)), hash12(wrap(i + vec2(1, 0), n)), f.x), mix(hash12(wrap(i + vec2(0, 1), n)), hash12(wrap(i + vec2(1, 1), n)), f.x), f.y); }
float pn2(vec2 p, vec2 n) { vec2 i = floor(p), f = fract(p); f = f * f * (3.0 - 2.0 * f); return mix(mix(hash12(mod(i, n)), hash12(mod(i + vec2(1, 0), n)), f.x), mix(hash12(mod(i + vec2(0, 1), n)), hash12(mod(i + vec2(1, 1), n)), f.x), f.y); }
float pf(vec2 u, float n, int o) { float a = 0.5, s = 0.0, t = 0.0; for (int i = 0; i < o; i++) { s += a * pn(u * n, n); t += a; n *= 2.0; a *= 0.5; } return s / t; }
// Nearest and second-nearest cell point, with an id for the winner.
vec4 cells(vec2 u, float n, float jit) { vec2 p = u * n, i = floor(p), f = fract(p); vec4 r = vec4(9.0, 9.0, 0.0, 0.0); for (int y = -1; y <= 1; y++) for (int x = -1; x <= 1; x++) { vec2 g = vec2(x, y), c = wrap(i + g, n), q = g + 0.5 + (hash22(c + 7.3) - 0.5) * jit - f; float d = dot(q, q); if (d < r.x) { r.y = r.x; r.x = d; r.zw = hash22(c + 91.7); } else if (d < r.y) r.y = d; } r.xy = sqrt(r.xy); return r; }
`;
// Each layer returns height in metres, albedo, roughness and cavity. Every layer is a program of its own (LAYER): the driver builds them side by side in a fraction of a second each. As one program that chose by number they took it almost six.
const LAYERS = /* glsl */`
const vec3 ASPH = vec3(1.196, 1.197, 1.204); // brings the finished layer to the average the street shader divides by
const vec3 GRASSY = vec3(1.201, 1.255, 1.286); // the same for grass
const vec3 EARTHY = vec3(1.019, 1.018, 1.009); // and for earth
float surface(vec2 u, out vec3 col, out float rough, out float cav) {
  col = vec3(0.5); rough = 0.9; cav = 1.0; float h = 0.0;
#if LAYER == 0 // aged asphalt: crushed stone of two sizes, worn level, in a dark binder that has crumbled back between the stones
    // Seen from a man's height it is a calm grey: the stones are small, hardly lighter than the binder, and only here and there is one missing.
    u += (vec2(pn(u * 23.0, 23.0), pn(u * 23.0 + 5.0, 23.0)) - 0.5) * 0.02; vec4 a = cells(u, 138.0, 1.0), b = cells(u + 0.37, 276.0, 1.0), q = cells(u + 0.71, 84.0, 1.0); float wear = pf(u, 5.0, 4), grit = pn(u * 420.0, 420.0), sa = smoothstep(0.05, 0.20, a.y - a.x + (grit - 0.5) * 0.16) * step(0.42, a.w), sb = smoothstep(0.08, 0.30, b.y - b.x) * (1.0 - sa) * step(0.24, b.w), s = max(sa, sb * 0.85), lump = pf(u + 0.43, 22.0, 3), pit = smoothstep(0.36, 0.16, q.x + (grit - 0.5) * 0.30 + (lump - 0.5) * 0.30) * step(0.86, q.z);
    float t = mix(b.z, a.z, step(0.01, sa)); vec3 stone = mix(vec3(0.118, 0.118, 0.114), vec3(0.176, 0.174, 0.168), t); if (a.w > 0.965) stone = mix(stone, vec3(0.30, 0.294, 0.278), sa * 0.8); else if (a.w < 0.46) stone = mix(stone, vec3(0.176, 0.150, 0.132), sa * 0.5); if (b.w > 0.97) stone = mix(stone, vec3(0.28, 0.274, 0.260), sb * 0.8);
    vec3 bind = vec3(0.086, 0.0854, 0.0842) * (0.76 + 0.48 * grit); col = mix(bind, stone, s * (0.72 + 0.28 * smoothstep(0.25, 0.65, wear))); col *= (0.93 + 0.14 * grit) * (0.95 + 0.10 * lump) * (1.0 - 0.60 * pit) * ASPH; h = sa * 0.0008 + sb * 0.0005 + grit * 0.0002 - pit * 0.0012; rough = mix(0.92, 0.80, s); cav = (0.72 + 0.28 * s) * (1.0 - 0.55 * pit);
#elif LAYER == 1 // float-finished sidewalk: sand grain, a faint broom, pinholes
    float g = pn(u * 512.0, 512.0), g2 = pn(u * 256.0 + 9.0, 256.0), br = pn2(u * vec2(16.0, 340.0), vec2(16.0, 340.0)) * 0.5 + pn2(u * vec2(34.0, 512.0) + 5.0, vec2(34.0, 512.0)) * 0.5, m = pf(u, 6.0, 5); vec4 p = cells(u, 64.0, 1.0); float pit = smoothstep(0.12, 0.05, p.x) * step(0.72, p.z); vec4 q = cells(u, 190.0, 1.0); float gr = smoothstep(0.32, 0.18, q.x) * step(0.66, q.z);
    col = vec3(0.41, 0.395, 0.365) * (0.84 + 0.26 * m) * (0.90 + 0.20 * g) * (0.96 + 0.08 * br); col = mix(col, vec3(0.20, 0.185, 0.165), gr * 0.45 * q.w); col *= 1.0 - 0.55 * pit; h = g * 0.00032 + g2 * 0.0002 + br * 0.00035 - pit * 0.0014; rough = 0.90; cav = 1.0 - 0.6 * pit;
#elif LAYER == 2 // concrete roadway, raked across while wet: broken grooves with crumbled lips, pits, fine stones worn level (u.y runs along the street)
    float g = pn(u * 480.0, 480.0), g2 = pn(u * 230.0 + 7.0, 230.0), m = pf(u, 5.0, 5), jag = pn2(u * vec2(210.0, 104.0) + 3.0, vec2(210.0, 104.0)), row = u.y * 64.0 + (pn2(u * vec2(3.0, 16.0), vec2(3.0, 16.0)) - 0.5) * 0.9, id = mod(floor(row), 64.0), k0 = hash12(vec2(id, 4.7)), d = abs(fract(row) - 0.5) + (jag - 0.5) * 0.20 + (g - 0.5) * 0.10;
    float on = 0.45 * pn2(vec2(u.x * 14.0, id * 7.0 + 0.5), vec2(14.0, 1024.0)) + 0.35 * pn2(vec2(u.x * 61.0, id * 11.0 + 0.5), vec2(61.0, 1024.0)) + 0.20 * pn2(vec2(u.x * 170.0, id * 13.0 + 0.5), vec2(170.0, 1024.0)) + 0.26 * (k0 - 0.5), groove = smoothstep(0.17 + 0.10 * k0, 0.03, d) * smoothstep(0.44, 0.58, on);
    // pits of every size, stretched across the street the way the rake dragged them
    float pit = 0.0; for (int k = 0; k < 2; k++) { float n = k == 0 ? 40.0 : 84.0; vec2 q = u * n, i = floor(q), f = fract(q); for (int y = -1; y <= 1; y++) for (int x = -1; x <= 1; x++) { vec2 c = vec2(x, y), w = wrap(i + c, n) + float(k) * 71.0, r = hash22(w), t = hash22(w + 33.1); if (t.y < 0.45) continue; vec2 e = f - c - r; float an = (t.x - 0.5) * 1.5; e = mat2(cos(an), -sin(an), sin(an), cos(an)) * e; pit = max(pit, smoothstep(1.2, 0.5, length(e / vec2(0.10 + 0.26 * r.x * t.y, 0.05 + 0.09 * r.y)) + (g - 0.5) * 0.9 + (jag - 0.5) * 0.6)); } }
    vec4 b = cells(u + 0.21, 150.0, 0.95); float wear = smoothstep(0.35, 0.65, pf(u + 0.6, 7.0, 3)), sb = smoothstep(0.08, 0.26, b.y - b.x) * step(0.50, b.z), low = max(groove, pit);
    col = vec3(0.442, 0.402, 0.336) * (0.82 + 0.34 * m) * (0.80 + 0.26 * g + 0.14 * g2); col = mix(col, mix(vec3(0.175, 0.152, 0.128), vec3(0.51, 0.455, 0.38), b.w), sb * (0.22 + 0.42 * wear)); col *= 1.0 - 0.52 * low; h = g * 0.0004 + sb * 0.0005 - groove * 0.0020 - pit * 0.0022; rough = 0.92; cav = 1.0 - 0.42 * low;
#elif LAYER == 3 // fired clay
    float m = pf(u, 9.0, 5), g = pn(u * 460.0, 460.0); vec4 p = cells(u, 90.0, 1.0); float pit = smoothstep(0.22, 0.08, p.x) * step(0.62, p.z), st = pn2(u * vec2(24.0, 200.0), vec2(24.0, 200.0)); col = vec3(0.5) * (0.72 + 0.44 * m) * (0.88 + 0.24 * g) * (1.0 - 0.35 * pit) * (0.94 + 0.12 * st); h = m * 0.0012 + g * 0.0003 - pit * 0.0012; rough = 0.86; cav = 1.0 - 0.4 * pit;
#elif LAYER == 4 // earth, loose or trodden: crumbs of three sizes in finer grit, a few small stones
    float g = pn(u * 512.0, 512.0), g2 = pn(u * 233.0 + 7.0, 233.0), m = pf(u, 5.0, 5), lump = pf(u + 0.3, 13.0, 5); vec2 w = u + (vec2(pn(u * 47.0, 47.0), pn(u * 47.0 + 5.0, 47.0)) - 0.5) * 0.009; vec4 a = cells(w, 37.0, 1.0), b = cells(w + 0.5, 79.0, 1.0), d = cells(w + 0.21, 163.0, 1.0);
    float ca = smoothstep(0.46, 0.14, a.x + (g2 - 0.5) * 0.30) * step(0.70, a.z), cb = smoothstep(0.50, 0.16, b.x + (g - 0.5) * 0.30) * step(0.52, b.z), cd = smoothstep(0.52, 0.18, d.x) * step(0.30, d.z), st = 0.0, sk = 0.0;
    for (int k = 0; k < 2; k++) { float n = k == 0 ? 31.0 : 67.0; vec2 z = u * n, i = floor(z), f = fract(z); for (int y = -1; y <= 1; y++) for (int x = -1; x <= 1; x++) { vec2 e = vec2(x, y), c = wrap(i + e, n) + float(k) * 71.0, r = hash22(c), t = hash22(c + 33.1), v = hash22(c + 57.7); if (t.y < 0.84) continue; vec2 o = f - e - r; float an = t.x * 6.283, big = 0.07 + 0.20 * v.x * v.x, l = 0.0; o = mat2(cos(an), -sin(an), sin(an), cos(an)) * o * vec2(1.0, 1.0 + 0.7 * v.y); for (int j = 0; j < 6; j++) { float a2 = float(j) * 1.0472 + (hash12(c + float(j) * 3.7) - 0.5) * 0.8; l = max(l, dot(o, vec2(cos(a2), sin(a2))) * (0.86 + 0.34 * hash12(c + float(j) * 5.1))); } float on = smoothstep(big, big * 0.72, l + (g - 0.5) * 0.03); if (on > st) { st = on; sk = fract(v.x * 7.3 + v.y); } } } // small stones, broken edges
    col = mix(vec3(0.052, 0.036, 0.024), vec3(0.122, 0.087, 0.060), 0.40 * lump + 0.32 * g2 + 0.28 * g) * (0.74 + 0.52 * m) * (1.0 + 0.30 * ca * (a.w - 0.4) + 0.26 * cb * (b.w - 0.4) + 0.16 * (cd - 0.4)); col *= 0.80 + 0.34 * sat(0.5 * lump + 0.45 * cb + 0.40 * ca + 0.12 * cd); col = mix(col, mix(vec3(0.088, 0.072, 0.056), vec3(0.200, 0.172, 0.138), sk) * (0.8 + 0.4 * g2), st * 0.85) * EARTHY;
    h = lump * 0.0050 + m * 0.0030 + ca * 0.0030 * a.w + cb * 0.0021 + cd * 0.0010 + g * 0.0004 + st * 0.0026; rough = 0.95; cav = 0.70 + 0.30 * sat(0.5 * lump + 0.35 * cb + 0.35 * ca + 0.15 * cd);
#elif LAYER == 5 // mown grass seen from above: blades in every direction lying over one another, clippings and shade between them
    float m = pf(u, 6.0, 4), g = pn(u * 400.0, 400.0), top = 0.10 + 0.06 * g; vec3 c = mix(vec3(0.026, 0.030, 0.011), vec3(0.060, 0.056, 0.024), g * g); h = 0.0015 * g;
    for (int k = 0; k < 13; k++) { float n = 33.0 + 2.0 * float(k); vec2 q = u * n, i = floor(q), f = fract(q);
      for (int y = -1; y <= 1; y++) for (int x = -1; x <= 1; x++) { vec2 e = vec2(x, y), w = wrap(i + e, n) + float(k) * 71.0, r = hash22(w), t = hash22(w + 33.1), v = hash22(w + 57.7), d = f - e - r; float an = t.x * 6.2831853, len = 0.34 + 0.34 * t.y; d = mat2(cos(an), -sin(an), sin(an), cos(an)) * d; float s = d.x / len * 0.5 + 0.5, wide = (0.040 + 0.030 * v.x) * (s > 0.0 && s < 1.0 ? smoothstep(-0.25, 0.25, s) * sqrt(1.0 - s * s * s) : 0.0); d.y += (v.y - 0.5) * 0.9 * d.x * d.x / len;
        float z = 0.18 + (0.25 + 0.57 * v.y) * (0.35 + 0.65 * s); if (abs(d.y) < wide && z > top) { top = z; float a = hash12(w + 7.7), fold = d.y / wide; c = mix(vec3(0.050, 0.078, 0.018), vec3(0.128, 0.160, 0.046), a) * (0.58 + 0.52 * z) * (0.93 + 0.14 * fold); if (a > 0.95) c = vec3(0.180, 0.158, 0.082) * (0.5 + 0.5 * z); h = z * 0.012 + 0.0012 * (1.0 - fold * fold); } } }
    col = c * (0.80 + 0.4 * m) * GRASSY; rough = 0.80; cav = 0.34 + 0.66 * sat(top * 1.25);
#elif LAYER == 6 // sprayed and troweled stucco
    u += (vec2(pn(u * 13.0, 13.0), pn(u * 13.0 + 5.0, 13.0)) - 0.5) * 0.05;
    float a = pf(u, 34.0, 4), b = pf(u + 0.4, 90.0, 3), m = pf(u, 5.0, 4), k = smoothstep(0.46, 0.62, a); col = vec3(0.5) * (0.90 + 0.16 * m) * (0.95 + 0.10 * b); h = k * 0.0007 + b * 0.0009; rough = 0.93; cav = 0.94 + 0.06 * k;
#elif LAYER == 7 // painted timber and smooth render
    float gr = pn2(u * vec2(8.0, 220.0), vec2(8.0, 220.0)) * 0.6 + pn2(u * vec2(20.0, 500.0), vec2(20.0, 500.0)) * 0.4, m = pf(u, 5.0, 4); col = vec3(0.5) * (0.94 + 0.10 * m) * (0.97 + 0.06 * gr); h = gr * 0.00035 + m * 0.0004; rough = 0.62; cav = 1.0;
#elif LAYER == 8 // roof gravel
    vec4 a = cells(u, 74.0, 0.95), b = cells(u + 0.3, 130.0, 0.95); float sa = smoothstep(0.56, 0.2, a.x); col = mix(vec3(0.20), mix(vec3(0.38, 0.36, 0.33), vec3(0.72, 0.69, 0.63), a.z), sa) * (0.85 + 0.3 * b.z); h = sa * 0.006 + smoothstep(0.5, 0.2, b.x) * 0.002; rough = 0.95; cav = 0.5 + 0.5 * sa;
#elif LAYER == 10 // slab around the cable car rails: the skin has worn off, so sand and small tan, grey and white stones show, with dark nicks where some came out
    float g = pn(u * 500.0, 500.0), m = pf(u, 5.0, 5), nick = 0.0; for (int k = 0; k < 3; k++) { float n = k == 0 ? 27.0 : k == 1 ? 46.0 : 78.0; vec2 q = u * n, i = floor(q), f = fract(q); for (int y = -1; y <= 1; y++) for (int x = -1; x <= 1; x++) { vec2 c = vec2(x, y), w = wrap(i + c, n) + float(k) * 71.0, r = hash22(w), t = hash22(w + 33.1); if (t.y < 0.52) continue; vec2 d = f - c - r; float an = t.x * 6.283; d = mat2(cos(an), -sin(an), sin(an), cos(an)) * d; float sz = 0.45 + 1.3 * t.y * t.y * r.x, lx = 0.16 * sz * (0.6 + r.y), ly = 0.055 * sz; nick = max(nick, smoothstep(1.25, 0.55, length(d / vec2(lx, ly)) + (g - 0.5) * 0.7)); } }
    vec4 a = cells(u + 0.13, 132.0, 1.0), b = cells(u + 0.21, 262.0, 1.0); float sa = smoothstep(0.06, 0.22, a.y - a.x + (g - 0.5) * 0.16) * step(0.30, a.w), sb = smoothstep(0.08, 0.30, b.y - b.x) * (1.0 - sa) * step(0.25, b.w), t = mix(b.z, a.z, step(0.01, sa));
    vec3 st = mix(vec3(0.270, 0.240, 0.198), vec3(0.560, 0.518, 0.440), t); if (a.w > 0.90) st = mix(st, vec3(0.78, 0.75, 0.69), sa * 0.8); else if (a.w < 0.42) st = mix(st, vec3(0.155, 0.138, 0.128), sa * 0.75);
    col = vec3(0.385, 0.352, 0.296) * (0.72 + 0.56 * g); col = mix(col, st, max(sa, sb * 0.75) * 0.78) * (0.84 + 0.32 * m) * (1.0 - 0.80 * nick) * vec3(0.985, 1.0, 1.045); h = g * 0.0004 + sa * 0.0009 + sb * 0.0005 - nick * 0.0024; rough = 0.90; cav = (0.86 + 0.14 * sa) * (1.0 - 0.6 * nick);
#elif LAYER == 11 // dry sand that many feet have crossed: hollow beside hollow with a soft crest between them, here and there a print that is still sharp; ripples of the wind where nobody walked
    float g = pn(u * 512.0, 512.0), g2 = pn(u * 256.0 + 9.0, 256.0), m = pf(u, 4.0, 4), lo = 0.0, calm = smoothstep(0.55, 0.68, pf(u + 0.7, 3.0, 2)); vec2 b = u + (vec2(pn(u * 6.0, 6.0), pn(u * 6.0 + 3.0, 6.0)) - 0.5) * 0.10 + (vec2(pn(u * 17.0, 17.0), pn(u * 17.0 + 3.0, 17.0)) - 0.5) * 0.02, v2 = u + (vec2(pn(u * 13.0, 13.0), pn(u * 13.0 + 5.0, 13.0)) - 0.5) * 0.045 + (vec2(pn(u * 40.0, 40.0), pn(u * 40.0 + 5.0, 40.0)) - 0.5) * 0.010; float rp = fract(b.x * 38.0); rp = rp < 0.68 ? rp / 0.68 : (1.0 - rp) / 0.32;
    float c1 = cells(v2, 11.0, 1.0).x, c2 = cells(v2 + 0.37, 18.0, 1.0).x, tread = min(c1 * c1, 0.62) * 0.074 + min(c2 * c2, 0.62) * 0.030; lo = (1.0 - calm) * smoothstep(0.45, 0.05, c1) * 0.7;
    h = (pf(u + 0.3, 3.0, 4) - 0.5) * 0.045 + (pf(u + 0.1, 24.0, 2) - 0.5) * 0.006 + (1.0 - 0.94 * calm) * tread + calm * 0.0050 * rp * rp;
    for (int k = 0; k < 3; k++) { float n = 8.0 + float(k); vec2 q = u * n, i = floor(q), f = fract(q); for (int y = -1; y <= 1; y++) for (int x = -1; x <= 1; x++) { vec2 c = vec2(x, y), w = wrap(i + c, n) + float(k) * 71.0, r = hash22(w), t = hash22(w + 33.1), v = hash22(w + 57.7); float keep = smoothstep(-0.07, 0.07, mix(0.36, 0.14, calm) - v.x); if (keep <= 0.0) continue; // wind fills the prints at the edge of a calm place bit by bit
      vec2 d = (f - c - r) / n * 3.2; float an = 1.5708 + (t.x - 0.5) * (t.y < 0.6 ? 1.6 : 6.2832) + (v.y < 0.5 ? 3.1416 : 0.0), age = sqrt(fract(t.y * 7.3)) * 0.85, size = 0.82 + 0.30 * fract(v.y * 9.1); d = mat2(cos(an), -sin(an), sin(an), cos(an)) * d / size; d += (vec2(pn(u * 43.0, 43.0), pn(u * 43.0 + 5.0, 43.0)) - 0.5) * 0.05 * (0.3 + age);
      float a = d.x / 0.135, wide = 0.047 + 0.012 * smoothstep(-0.1, 0.6, a) - 0.010 * exp(-14.0 * (a + 0.12) * (a + 0.12)) + 0.012 * age, e = length(vec2(a, d.y / wide)), in_ = keep * smoothstep(1.05 + 0.35 * age, 0.95 - 0.70 * age, e), rim = keep * exp(-(e - 1.38) * (e - 1.38) / 0.07), deep = mix(0.032, 0.020, age) * (0.7 + 0.6 * r.x) * (1.0 + 0.25 * smoothstep(0.2, 0.9, abs(a)));
      h = mix(h, h * 0.35 + 0.010, in_) - deep * in_ + deep * 0.34 * rim; lo = max(lo * (1.0 - 0.6 * rim), in_ * (1.0 - 0.5 * age)); } }
    vec4 s = cells(u, 210.0, 1.0), t = cells(v2 + 0.4, 160.0, 1.0); col = vec3(0.5) * (0.88 + 0.20 * m) * (0.84 + 0.22 * g + 0.10 * g2) * (1.0 - 0.17 * lo); col = mix(col, vec3(0.84, 0.82, 0.78), smoothstep(0.28, 0.12, s.x + (g - 0.5) * 0.12) * step(0.990, s.z)); col = mix(col, vec3(0.16, 0.13, 0.10), smoothstep(0.10 + 0.20 * t.w, 0.04, t.x + (g - 0.5) * 0.16) * step(0.986, t.z)); h += g * 0.0007 + g2 * 0.0005; rough = 0.95; cav = 1.0 - 0.36 * lo;
#else // bark mulch with fallen leaves and twigs: split chips with straight sides and broken ends, lying over one another
    float g = pn(u * 420.0, 420.0), m = pf(u, 13.0, 4), top = 0.08 + 0.10 * m; vec3 c = vec3(0.050, 0.034, 0.023) * (0.35 + 0.6 * m + 0.5 * g); h = 0.002 * m + 0.0008 * g;
    for (int k = 0; k < 7; k++) { float n = k == 0 ? 97.0 : k == 1 ? 73.0 : k == 2 ? 55.0 : k == 3 ? 41.0 : k == 4 ? 31.0 : k == 5 ? 21.0 : 12.0, fill = k < 2 ? 0.80 : k < 5 ? 0.62 : k == 5 ? 0.30 : 0.34; vec2 q = u * n, i = floor(q), f = fract(q);
      for (int y = -1; y <= 1; y++) for (int x = -1; x <= 1; x++) {
        vec2 e = vec2(x, y), w = wrap(i + e, n) + float(k) * 71.0, r = hash22(w), t = hash22(w + 33.1), v = hash22(w + 57.7); if (v.x > fill) continue; vec2 d = f - e - r; float an = t.x * 6.283, on, z = 0.12 + 0.80 * hash12(w + 7.7); d = mat2(cos(an), -sin(an), sin(an), cos(an)) * d; vec3 wood; float fib = pn(vec2(d.x * 5.0, d.y * 70.0) + w * 3.0, 4096.0);
        if (k < 6) { float lx = 0.28 + 0.24 * t.y, ly = 0.075 + 0.10 * r.x * r.x; vec2 s = abs(vec2(d.x + d.y * (v.y - 0.5) * 1.6, d.y + d.x * (r.y - 0.5) * 0.30)) - vec2(lx, ly); on = smoothstep(0.012, -0.022, max(s.x + 0.10 * (fib - 0.5), s.y + 0.02 * (fib - 0.5))); z += d.x * (t.y - 0.5) * 0.7; float a = hash12(w + 3.3); wood = mix(vec3(0.044, 0.027, 0.018), vec3(0.150, 0.092, 0.055), a * a) * (0.66 + 0.68 * fib); if (a > 0.92) wood = vec3(0.118, 0.096, 0.078) * (0.7 + 0.6 * fib); }
        else if (v.y > 0.55) { float lx = 0.20 + 0.10 * t.y, w2 = 1.0 - d.x * d.x / (lx * lx); d.y += d.x * d.x * 0.5; on = w2 > 0.0 ? smoothstep(1.0, 0.86, abs(d.y) / (lx * (0.30 + 0.16 * r.x) * w2)) : 0.0; z = 0.62 + 0.35 * r.y + d.y * (t.y - 0.5) * 2.0; wood = mix(vec3(0.115, 0.078, 0.042), vec3(0.205, 0.165, 0.105), r.x) * (0.86 + 0.28 * g) * (1.0 - 0.35 * smoothstep(0.012, 0.0, abs(d.y))); }
        else { d.y += 0.10 * sin(d.x * 5.0 + r.x * 6.0) * d.x; on = smoothstep(0.016, 0.008, abs(d.y)) * step(abs(d.x), 0.46); z = 0.80 + 0.2 * r.y; wood = mix(vec3(0.070, 0.052, 0.038), vec3(0.165, 0.140, 0.115), r.x); }
        if (on > 0.45 && z > top) { top = z; c = wood * (0.40 + 0.62 * z); h = z * 0.010; } } }
    col = c; rough = 0.94; cav = 0.36 + 0.64 * sat(top);
#endif
  return h;
}`;

let cache = null;
export function surfaces(engine) {
  if (cache) return cache; const r = engine.r;
  const make = () => { const t = new THREE.WebGLArrayRenderTarget(SIZE, SIZE, N, { type: THREE.UnsignedByteType, format: THREE.RGBAFormat, depthBuffer: false, generateMipmaps: false, colorSpace: THREE.NoColorSpace }); const x = t.texture; x.wrapS = x.wrapT = THREE.RepeatWrapping; x.minFilter = THREE.LinearMipmapLinearFilter; x.magFilter = THREE.LinearFilter; x.anisotropy = 12; return t; };
  // One temporary image for both steps. Height must remain a float for the
  // normal calculation. Store it and cavity unchanged in the last two words.
  const A = make(), B = make(), T = new THREE.WebGLRenderTarget(SIZE, SIZE, { type: THREE.UnsignedIntType, format: THREE.RGBAIntegerFormat, internalFormat: 'RGBA32UI', minFilter: THREE.NearestFilter, magFilter: THREE.NearestFilter, wrapS: THREE.RepeatWrapping, wrapT: THREE.RepeatWrapping, depthBuffer: false, colorSpace: THREE.NoColorSpace });
  // Colour and roughness end up as bytes. Keep the first 15 fractional
  // bits and one bit for values just above a rounding boundary. This keeps
  // both fixed-point and round-to-nearest conversions on the same side.
  const P = SURF_SIZE.map((_, LAYER) => new Pass(NOISE + LAYERS + /* glsl */`
    in vec2 vUv; out highp uvec4 o;
    void main() {
      vec3 c; float r, a, h = surface(vUv, c, r, a);
      vec4 v = vec4(sqrt(sat(c)), sat(r)), lo = min(floor(v * 32768.0), 32767.0);
      vec4 up = roundEven(v * 255.0) - roundEven(lo * (255.0 / 32768.0));
      uvec4 p = uvec4(2.0 * lo + up);
      o = uvec4(p.xy | (p.zw << 16u), floatBitsToUint(a), floatBitsToUint(h));
    }`, {}, { name: 'surfaces', defines: { LAYER } }));
  const f = new Pass(/* glsl */`
    in vec2 vUv; out vec4 o; uniform highp usampler2D t0; uniform float uM, uOut;
    float H(ivec2 d) { return uintBitsToFloat(texelFetch(t0, (ivec2(gl_FragCoord.xy) + d + ${SIZE}) % ${SIZE}, 0).a); }
    void main() {
      uvec4 c = texelFetch(t0, ivec2(gl_FragCoord.xy), 0), p = uvec4(c.xy & 65535u, c.xy >> 16u);
      vec4 lo = vec4(p >> 1u) / 32768.0;
      // The last float before the next interval is still in the same interval.
      vec4 hi = uintBitsToFloat(floatBitsToUint(lo + 1.0 / 32768.0) - 1u);
      vec4 v = mix(lo, hi, vec4(p & 1u));
      float k = ${SIZE}.0 / (2.0 * uM);
      vec3 n = normalize(vec3(-(H(ivec2(1, 0)) - H(ivec2(-1, 0))) * k, -(H(ivec2(0, 1)) - H(ivec2(0, -1))) * k, 1.0));
      o = uOut < 0.5 ? vec4(v.xyz, sat(uintBitsToFloat(c.a) * 60.0 + 0.2)) : vec4(n.xy * 0.5 + 0.5, v.w, uintBitsToFloat(c.z));
    }`, { t0: { value: T.texture }, uM: { value: 1 }, uOut: { value: 0 } }, { name: 'surfaces-n' });
  (engine.baking ??= []).push(compiled(r, ...P, f).then(() => {
    for (let i = 0; i < N; i++) {
      P[i].render(r, T); f.uniforms.uM.value = SURF_SIZE[i];
      for (const [t, k] of [[A, 0], [B, 1]]) { f.uniforms.uOut.value = k; t.texture.generateMipmaps = i === N - 1; f.render(r, t, i); }
    }
    r.setRenderTarget(null); for (const q of [...P, f]) { q.material.dispose(); Pass.all.delete(q); } T.dispose();
  }));
  return cache = { tSurfA: { value: A.texture }, tSurfN: { value: B.texture } };
}
// Derivatives are passed in, never taken here: the Windows shader compiler evaluates every branch that contains one.
// surf(layer, metres, d/dx, d/dy): colour, tangent-space normal, roughness and cavity, blended between two shifted copies so the tile never shows.
export const SURF_GLSL = /* glsl */`
// Old asphalt is pale stone in a dark binder: seen flat along the street the stones hide the pits between them, from above the pits show.
float roadView(float up) { return mix(1.02, 0.80, smoothstep(0.10, 0.80, up)); }
uniform sampler2DArray tSurfA, tSurfN; const float SURF_M[${N}] = float[${N}](${SURF_SIZE.map(v => v.toFixed(3)).join(', ')});
struct Surf { vec3 col; vec3 n; float rough; float cav; float h; };
Surf surf(int L, vec2 p, vec2 gx, vec2 gy) {
  float im = 1.0 / SURF_M[L]; vec2 uv = p * im, dx = gx * (0.72 * im), dy = gy * (0.72 * im); float k = vnoise(p * 0.83 + float(L) * 7.0) * 7.0, i = floor(k), w = smoothstep(0.35, 0.65, fract(k)); vec2 a = fract(sin(vec2(3.1, 7.3) * (i + 1.0)) * 43.7), b = fract(sin(vec2(3.1, 7.3) * (i + 2.0)) * 43.7);
  vec4 c = mix(textureGrad(tSurfA, vec3(uv + a, L), dx, dy), textureGrad(tSurfA, vec3(uv + b, L), dx, dy), w), n = mix(textureGrad(tSurfN, vec3(uv + a, L), dx, dy), textureGrad(tSurfN, vec3(uv + b, L), dx, dy), w);
  Surf s; s.col = c.rgb * c.rgb; s.h = c.a; vec2 t = n.xy * 2.0 - 1.0; s.n = vec3(t, sqrt(max(0.05, 1.0 - dot(t, t)))); s.rough = n.z; s.cav = n.w; return s;
}
// Coverage of the interval [a, b] by a pixel of width w centred on x: thin lines fade instead of flickering.
float band(float x, float a, float b, float w) { w = max(w, 1e-5); return sat((min(x + 0.5 * w, b) - max(x - 0.5 * w, a)) / w); }
`;
