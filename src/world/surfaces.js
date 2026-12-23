import * as THREE from 'three';
import { COMMON, compiled, Pass } from '../engine/common.js';

// Close-range surface detail, computed on the GPU once at load and shared by streets and buildings.
// Two texture arrays: colour (square-root encoded linear albedo) with height, and normal with roughness and cavity. Every layer tiles.
export const SURF = { ASPHALT: 0, CONCRETE: 1, SLAB: 2, CLAY: 3, SOIL: 4, GRASS: 5, STUCCO: 6, PAINTED: 7, GRAVEL: 8, MULCH: 9, TRACK: 10 };
export const SURF_SIZE = [1.1, 1.6, 1.3, 0.9, 1.4, 1.5, 1.3, 1.2, 1.2, 1.3, 1.4]; // metres covered by one tile
const N = SURF_SIZE.length, SIZE = 1024;

const NOISE = /* glsl */`
vec2 wrap(vec2 p, float n) { return mod(p, n); }
float pn(vec2 p, float n) { vec2 i = floor(p), f = fract(p); f = f * f * (3.0 - 2.0 * f); return mix(mix(hash12(wrap(i, n)), hash12(wrap(i + vec2(1, 0), n)), f.x), mix(hash12(wrap(i + vec2(0, 1), n)), hash12(wrap(i + vec2(1, 1), n)), f.x), f.y); }
float pn2(vec2 p, vec2 n) { vec2 i = floor(p), f = fract(p); f = f * f * (3.0 - 2.0 * f); return mix(mix(hash12(mod(i, n)), hash12(mod(i + vec2(1, 0), n)), f.x), mix(hash12(mod(i + vec2(0, 1), n)), hash12(mod(i + vec2(1, 1), n)), f.x), f.y); }
float pf(vec2 u, float n, int o) { float a = 0.5, s = 0.0, t = 0.0; for (int i = 0; i < o; i++) { s += a * pn(u * n, n); t += a; n *= 2.0; a *= 0.5; } return s / t; }
// Nearest and second-nearest cell point, with an id for the winner.
vec4 cells(vec2 u, float n, float jit) { vec2 p = u * n, i = floor(p), f = fract(p); vec4 r = vec4(9.0, 9.0, 0.0, 0.0); for (int y = -1; y <= 1; y++) for (int x = -1; x <= 1; x++) { vec2 g = vec2(x, y), c = wrap(i + g, n), q = g + 0.5 + (hash22(c + 7.3) - 0.5) * jit - f; float d = dot(q, q); if (d < r.x) { r.y = r.x; r.x = d; r.zw = hash22(c + 91.7); } else if (d < r.y) r.y = d; } r.xy = sqrt(r.xy); return r; }
`;
// Each layer returns height in metres and, on request, albedo, roughness and cavity.
const LAYERS = /* glsl */`
float surface(int L, vec2 u, out vec3 col, out float rough, out float cav) {
  col = vec3(0.5); rough = 0.9; cav = 1.0; float h = 0.0;
  if (L == 0) { // aged asphalt: crushed stone of two sizes, worn level, in a dark binder that has crumbled back between the stones
    u += (vec2(pn(u * 23.0, 23.0), pn(u * 23.0 + 5.0, 23.0)) - 0.5) * 0.02; vec4 a = cells(u, 84.0, 1.0), b = cells(u + 0.37, 172.0, 1.0), q = cells(u + 0.71, 44.0, 1.0); float wear = pf(u, 5.0, 4), grit = pn(u * 420.0, 420.0), sa = smoothstep(0.07, 0.24, a.y - a.x + (grit - 0.5) * 0.14) * step(0.34, a.w), sb = smoothstep(0.08, 0.30, b.y - b.x) * (1.0 - sa) * step(0.24, b.w), s = max(sa, sb * 0.85), pit = smoothstep(0.24, 0.10, q.x) * step(0.80, q.z);
    float t = mix(b.z, a.z, step(0.01, sa)); vec3 stone = mix(vec3(0.118, 0.115, 0.109), vec3(0.262, 0.250, 0.228), t * t * 0.6 + t * 0.4); if (a.w > 0.93) stone = mix(stone, vec3(0.41, 0.385, 0.34), sa * 0.8); else if (a.w < 0.42) stone = mix(stone, vec3(0.215, 0.155, 0.125), sa * 0.6);
    vec3 bind = vec3(0.056, 0.055, 0.054) * (0.70 + 0.60 * grit); col = mix(bind, stone, s * (0.72 + 0.28 * smoothstep(0.25, 0.65, wear))); col *= (0.92 + 0.16 * grit) * (1.0 - 0.75 * pit) * vec3(1.165, 1.175, 1.20); h = sa * 0.0016 + sb * 0.0009 + grit * 0.0003 - pit * 0.0016; rough = mix(0.92, 0.80, s); cav = (0.72 + 0.28 * s) * (1.0 - 0.55 * pit);
  } else if (L == 1) { // float-finished sidewalk: sand grain, a faint broom, pinholes
    float g = pn(u * 512.0, 512.0), g2 = pn(u * 256.0 + 9.0, 256.0), br = pn2(u * vec2(16.0, 340.0), vec2(16.0, 340.0)) * 0.5 + pn2(u * vec2(34.0, 512.0) + 5.0, vec2(34.0, 512.0)) * 0.5, m = pf(u, 6.0, 5); vec4 p = cells(u, 64.0, 1.0); float pit = smoothstep(0.12, 0.05, p.x) * step(0.72, p.z); vec4 q = cells(u, 190.0, 1.0); float gr = smoothstep(0.32, 0.18, q.x) * step(0.66, q.z);
    col = vec3(0.41, 0.395, 0.365) * (0.84 + 0.26 * m) * (0.90 + 0.20 * g) * (0.96 + 0.08 * br); col = mix(col, vec3(0.20, 0.185, 0.165), gr * 0.45 * q.w); col *= 1.0 - 0.55 * pit; h = g * 0.00032 + g2 * 0.0002 + br * 0.00035 - pit * 0.0014; rough = 0.90; cav = 1.0 - 0.6 * pit;
  } else if (L == 2) { // concrete roadway, raked across while wet: broken grooves with crumbled lips, pits, fine stones worn level (u.y runs along the street)
    float g = pn(u * 480.0, 480.0), g2 = pn(u * 230.0 + 7.0, 230.0), m = pf(u, 5.0, 5), jag = pn2(u * vec2(210.0, 104.0) + 3.0, vec2(210.0, 104.0)), row = u.y * 64.0 + (pn2(u * vec2(3.0, 16.0), vec2(3.0, 16.0)) - 0.5) * 0.9, id = mod(floor(row), 64.0), k0 = hash12(vec2(id, 4.7)), d = abs(fract(row) - 0.5) + (jag - 0.5) * 0.20 + (g - 0.5) * 0.10;
    float on = 0.45 * pn2(vec2(u.x * 14.0, id * 7.0 + 0.5), vec2(14.0, 1024.0)) + 0.35 * pn2(vec2(u.x * 61.0, id * 11.0 + 0.5), vec2(61.0, 1024.0)) + 0.20 * pn2(vec2(u.x * 170.0, id * 13.0 + 0.5), vec2(170.0, 1024.0)) + 0.26 * (k0 - 0.5), groove = smoothstep(0.17 + 0.10 * k0, 0.03, d) * smoothstep(0.44, 0.58, on);
    // pits of every size, stretched across the street the way the rake dragged them
    float pit = 0.0; for (int k = 0; k < 2; k++) { float n = k == 0 ? 40.0 : 84.0; vec2 q = u * n, i = floor(q), f = fract(q); for (int y = -1; y <= 1; y++) for (int x = -1; x <= 1; x++) { vec2 c = vec2(x, y), w = wrap(i + c, n) + float(k) * 71.0, r = hash22(w), t = hash22(w + 33.1); if (t.y < 0.45) continue; vec2 e = f - c - r; float an = (t.x - 0.5) * 1.5; e = mat2(cos(an), -sin(an), sin(an), cos(an)) * e; pit = max(pit, smoothstep(1.2, 0.5, length(e / vec2(0.10 + 0.26 * r.x * t.y, 0.05 + 0.09 * r.y)) + (g - 0.5) * 0.9 + (jag - 0.5) * 0.6)); } }
    vec4 b = cells(u + 0.21, 150.0, 0.95); float wear = smoothstep(0.35, 0.65, pf(u + 0.6, 7.0, 3)), sb = smoothstep(0.08, 0.26, b.y - b.x) * step(0.50, b.z), low = max(groove, pit);
    col = vec3(0.442, 0.402, 0.336) * (0.82 + 0.34 * m) * (0.80 + 0.26 * g + 0.14 * g2); col = mix(col, mix(vec3(0.175, 0.152, 0.128), vec3(0.51, 0.455, 0.38), b.w), sb * (0.22 + 0.42 * wear)); col *= 1.0 - 0.52 * low; h = g * 0.0004 + sb * 0.0005 - groove * 0.0020 - pit * 0.0022; rough = 0.92; cav = 1.0 - 0.42 * low;
  } else if (L == 3) { // fired clay
    float m = pf(u, 9.0, 5), g = pn(u * 460.0, 460.0); vec4 p = cells(u, 90.0, 1.0); float pit = smoothstep(0.22, 0.08, p.x) * step(0.62, p.z), st = pn2(u * vec2(24.0, 200.0), vec2(24.0, 200.0)); col = vec3(0.5) * (0.72 + 0.44 * m) * (0.88 + 0.24 * g) * (1.0 - 0.35 * pit) * (0.94 + 0.12 * st); h = m * 0.0012 + g * 0.0003 - pit * 0.0012; rough = 0.86; cav = 1.0 - 0.4 * pit;
  } else if (L == 4) { // garden soil
    u += (vec2(pn(u * 9.0, 9.0), pn(u * 9.0 + 5.0, 9.0)) - 0.5) * 0.09 + (vec2(pn(u * 31.0, 31.0), pn(u * 31.0 + 3.0, 31.0)) - 0.5) * 0.026; // bend the noise lattice so no rows show
    float m = pf(u, 7.0, 6), c = pf(u + 0.3, 40.0, 4); vec4 a = cells(u, 46.0, 1.0), b = cells(u + 0.5, 120.0, 1.0); float cl = smoothstep(0.55, 0.2, a.x) * a.z; col = mix(vec3(0.052, 0.036, 0.024), vec3(0.115, 0.082, 0.056), c) * (0.7 + 0.6 * m); col = mix(col, vec3(0.19, 0.15, 0.11), smoothstep(0.25, 0.1, b.x) * step(0.86, b.z)); h = m * 0.010 + cl * 0.008 + c * 0.004; rough = 0.95; cav = 0.55 + 0.45 * sat(cl + c * 0.6);
  } else if (L == 5) { // mown grass seen from above
    float m = pf(u, 6.0, 4); vec2 w = u + (vec2(pn(u * 30.0, 30.0), pn(u * 30.0 + 7.0, 30.0)) - 0.5) * 0.03; float a = pn2(w * vec2(40.0, 300.0), vec2(40.0, 300.0)), b = pn2((w.yx + 0.3) * vec2(46.0, 330.0), vec2(46.0, 330.0)), c = pn2((w + w.yx) * vec2(180.0, 60.0), vec2(180.0, 60.0)), bl = max(max(a, b), c); col = mix(vec3(0.022, 0.034, 0.010), vec3(0.105, 0.145, 0.042), smoothstep(0.35, 0.95, bl)) * (0.75 + 0.5 * m); col = mix(col, vec3(0.20, 0.17, 0.085), smoothstep(0.62, 0.9, pn2(u * vec2(200.0, 50.0) + 4.0, vec2(200.0, 50.0))) * 0.6); h = bl * 0.014; rough = 0.85; cav = 0.45 + 0.55 * bl;
  } else if (L == 6) { // sprayed and troweled stucco
    u += (vec2(pn(u * 13.0, 13.0), pn(u * 13.0 + 5.0, 13.0)) - 0.5) * 0.05;
    float a = pf(u, 34.0, 4), b = pf(u + 0.4, 90.0, 3), m = pf(u, 5.0, 4), k = smoothstep(0.46, 0.62, a); col = vec3(0.5) * (0.90 + 0.16 * m) * (0.95 + 0.10 * b); h = k * 0.0007 + b * 0.0009; rough = 0.93; cav = 0.94 + 0.06 * k;
  } else if (L == 7) { // painted timber and smooth render
    float gr = pn2(u * vec2(8.0, 220.0), vec2(8.0, 220.0)) * 0.6 + pn2(u * vec2(20.0, 500.0), vec2(20.0, 500.0)) * 0.4, m = pf(u, 5.0, 4); col = vec3(0.5) * (0.94 + 0.10 * m) * (0.97 + 0.06 * gr); h = gr * 0.00035 + m * 0.0004; rough = 0.62; cav = 1.0;
  } else if (L == 8) { // roof gravel
    vec4 a = cells(u, 74.0, 0.95), b = cells(u + 0.3, 130.0, 0.95); float sa = smoothstep(0.56, 0.2, a.x); col = mix(vec3(0.20), mix(vec3(0.38, 0.36, 0.33), vec3(0.72, 0.69, 0.63), a.z), sa) * (0.85 + 0.3 * b.z); h = sa * 0.006 + smoothstep(0.5, 0.2, b.x) * 0.002; rough = 0.95; cav = 0.5 + 0.5 * sa;
  } else if (L == 10) { // slab around the cable car rails: trowelled concrete whose skin is broken by small dark nicks lying at any angle
    float g = pn(u * 500.0, 500.0), m = pf(u, 5.0, 5), nick = 0.0; for (int k = 0; k < 3; k++) { float n = k == 0 ? 27.0 : k == 1 ? 46.0 : 78.0; vec2 q = u * n, i = floor(q), f = fract(q); for (int y = -1; y <= 1; y++) for (int x = -1; x <= 1; x++) { vec2 c = vec2(x, y), w = wrap(i + c, n) + float(k) * 71.0, r = hash22(w), t = hash22(w + 33.1); if (t.y < 0.36) continue; vec2 d = f - c - r; float an = t.x * 6.283; d = mat2(cos(an), -sin(an), sin(an), cos(an)) * d; float sz = 0.55 + 1.5 * t.y * t.y * r.x, lx = 0.16 * sz * (0.6 + r.y), ly = 0.055 * sz; nick = max(nick, smoothstep(1.25, 0.55, length(d / vec2(lx, ly)) + (g - 0.5) * 0.7)); } }
    vec4 b = cells(u + 0.21, 160.0, 0.95); float sb = smoothstep(0.08, 0.26, b.y - b.x) * step(0.74, b.z); col = vec3(0.421, 0.404, 0.372) * (0.84 + 0.30 * m) * (0.88 + 0.24 * g); col = mix(col, mix(vec3(0.20, 0.18, 0.155), vec3(0.50, 0.46, 0.40), b.w), sb * 0.45); col *= 1.0 - 0.78 * nick; h = g * 0.0004 - nick * 0.0024; rough = 0.90; cav = 1.0 - 0.6 * nick;
  } else { // bark mulch and leaf litter
    // Chips lie anywhere and at any angle, the highest one wins; a jittered grid of them would show as rows.
    vec3 c = vec3(0.040, 0.031, 0.024) * (0.6 + 0.8 * pf(u, 12.0, 4)); float top = 0.0; for (int k = 0; k < 4; k++) { float n = k == 0 ? 17.0 : k == 1 ? 26.0 : k == 2 ? 38.0 : 57.0; vec2 q = u * n, i = floor(q), f = fract(q); for (int y = -1; y <= 1; y++) for (int x = -1; x <= 1; x++) { vec2 g = vec2(x, y), w = wrap(i + g, n) + float(k) * 71.0, r = hash22(w), t = hash22(w + 33.1); if (r.y < 0.12) continue; vec2 d = f - g - r; float an = t.x * 6.283; d = mat2(cos(an), -sin(an), sin(an), cos(an)) * d; d.y += d.x * d.x * (t.y - 0.5) * 0.8;
      float lx = 0.30 + 0.45 * t.y, ly = 0.07 + 0.13 * r.x, e = pow(pow(abs(d.x) / lx, 3.0) + pow(abs(d.y) / ly, 3.0), 0.333) + (pn(d * 9.0 + w, 1024.0) - 0.5) * 0.35, z = 0.15 + 0.85 * hash12(w + 7.7) + d.x * 0.25; float on = smoothstep(1.0, 0.8, e); if (on > 0.4 && z > top) { top = z; vec3 wood = mix(vec3(0.062, 0.046, 0.035), vec3(0.150, 0.115, 0.085), t.y); wood = mix(wood, vec3(0.185, 0.165, 0.145), step(0.72, hash12(w + 3.3)) * 0.8); c = wood * (0.72 + 0.5 * pn(d * vec2(6.0, 40.0) + w, 1024.0)) * (0.45 + 0.55 * z); } } } col = c; h = top * 0.009; rough = 0.94; cav = 0.35 + 0.65 * top;
  }
  return h;
}`;

let cache = null;
export function surfaces(engine) {
  if (cache) return cache; const r = engine.r;
  const make = () => { const t = new THREE.WebGLArrayRenderTarget(SIZE, SIZE, N, { type: THREE.UnsignedByteType, format: THREE.RGBAFormat, depthBuffer: false, generateMipmaps: false, colorSpace: THREE.NoColorSpace }); const x = t.texture; x.wrapS = x.wrapT = THREE.RepeatWrapping; x.minFilter = THREE.LinearMipmapLinearFilter; x.magFilter = THREE.LinearFilter; x.anisotropy = 12; return t; };
  // Two steps so the long layer code is compiled once: colour and height, then roughness and cavity (one after the other, because on Windows a shader with two outputs is compiled a second time at its first draw, while everybody waits), then normals from the height.
  const A = make(), B = make(), T = [0, 1].map(() => new THREE.WebGLRenderTarget(SIZE, SIZE, { type: THREE.FloatType, format: THREE.RGBAFormat, minFilter: THREE.NearestFilter, magFilter: THREE.NearestFilter, wrapS: THREE.RepeatWrapping, wrapT: THREE.RepeatWrapping, depthBuffer: false, colorSpace: THREE.NoColorSpace }));
  const p = new Pass(NOISE + LAYERS + /* glsl */`in vec2 vUv; out vec4 o; uniform int uL, uPart; void main() { vec3 c; float r, a, h = surface(uL, vUv, c, r, a); o = uPart == 0 ? vec4(sqrt(sat(c)), h) : vec4(r, a, 0, 1); }`, { uL: { value: 0 }, uPart: { value: 0 } }, { name: 'surfaces' });
  const f = new Pass(/* glsl */`in vec2 vUv; out vec4 o; uniform sampler2D t0, t1; uniform float uM, uOut; float H(ivec2 d) { return texelFetch(t0, (ivec2(gl_FragCoord.xy) + d + ${SIZE}) % ${SIZE}, 0).a; } void main() { vec4 c = texelFetch(t0, ivec2(gl_FragCoord.xy), 0), q = texelFetch(t1, ivec2(gl_FragCoord.xy), 0); float k = ${SIZE}.0 / (2.0 * uM); vec3 n = normalize(vec3(-(H(ivec2(1, 0)) - H(ivec2(-1, 0))) * k, -(H(ivec2(0, 1)) - H(ivec2(0, -1))) * k, 1.0)); o = uOut < 0.5 ? vec4(c.rgb, sat(c.a * 60.0 + 0.2)) : vec4(n.xy * 0.5 + 0.5, q.xy); }`, { t0: { value: T[0].texture }, t1: { value: T[1].texture }, uM: { value: 1 }, uOut: { value: 0 } }, { name: 'surfaces-n' });
  (engine.baking ??= []).push(compiled(r, p, f).then(() => { for (let i = 0; i < N; i++) { p.uniforms.uL.value = i; T.forEach((t, k) => { p.uniforms.uPart.value = k; p.render(r, t); }); f.uniforms.uM.value = SURF_SIZE[i]; for (const [t, k] of [[A, 0], [B, 1]]) { f.uniforms.uOut.value = k; t.texture.generateMipmaps = i === N - 1; f.render(r, t, i); } } r.setRenderTarget(null); for (const q of [p, f]) { q.material.dispose(); Pass.all.delete(q); } T.forEach(t => t.dispose()); })); // blank until then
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
