import * as THREE from 'three';
import { compiled, Pass } from '../../../engine/common.js';
import { hex } from './util.js';

// Bark of each species, painted once into tiling texture arrays: colour + height, then normal + roughness + cavity. One tile covers `tile` metres of trunk.
export const BARK = {
  plane: { style: 0, rough: 0.74, c: ['#a39c84', '#86856f', '#746e60', '#94937b'], depth: 0.0016 },
  pollard: { style: 1, rough: 0.90, c: ['#716a5e', '#4d463d', '#8d8674', '#5f584d'], depth: 0.0048 },
  ficus: { style: 2, rough: 0.68, c: ['#98938a', '#7f7a70', '#aaa59a', '#6c675d'], depth: 0.0018 },
  olive: { style: 3, rough: 0.93, c: ['#87817a', '#57524b', '#9c968d', '#706b63'], depth: 0.012, freq: [5, 2] },
  furrow: { style: 3, rough: 0.93, c: ['#6f675b', '#403a32', '#857d6f', '#5b5348'], depth: 0.007, freq: [8, 2] },
  pine: { style: 4, rough: 0.93, c: ['#7b6656', '#2f2620', '#93806f', '#604c3e'], depth: 0.018 },
  cypress: { style: 3, rough: 0.93, c: ['#837a6e', '#4a4036', '#978f83', '#6a5c4f'], depth: 0.008, freq: [11, 1] },
  arbutus: { style: 5, rough: 0.55, c: ['#83472f', '#9b6947', '#65392a', '#a08b66'], depth: 0.0022 },
  lophostemon: { style: 5, rough: 0.55, c: ['#9a7d68', '#b09a80', '#7d6352', '#8d8a70'], depth: 0.0022 },
  plum: { style: 6, rough: 0.6, c: ['#4f443e', '#382f2b', '#6b5f57', '#443a35'], depth: 0.0026 },
  eucalyptus: { style: 7, rough: 0.66, c: ['#b3aa98', '#8d8576', '#c4bcab', '#8b6f55'], depth: 0.0026 },
  phoenix: { style: 8, rough: 0.94, c: ['#ab9a87', '#42372f', '#d3c6b4', '#8f7f70'], depth: 0.015, freq: [5, 14] }, phoenixcut: { style: 8, rough: 0.92, c: ['#9c8568', '#5e4b36', '#d6c196', '#866f56'], depth: 0.005, freq: [0, 0] }, // the second one is for the stumps under the crown (u below 0, grow.js) and has to follow the first
  cordyline: { style: 3, rough: 0.93, c: ['#857b6c', '#4d453b', '#988f7f', '#6d6457'], depth: 0.010, freq: [7, 5] },
  stringy: { style: 3, rough: 0.93, c: ['#6d5443', '#3b2c23', '#846a57', '#59432f'], depth: 0.007, freq: [13, 1] },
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
void main() {
  vec2 u = vUv; float h = 0.5; vec3 c = uC[0]; float fine = pf(u, vec2(48.0)), mid = pf(u + 0.31, vec2(9.0)), big = pf(u + 0.77, vec2(3.0));
  vec2 wu = u + (vec2(pf(u, vec2(7.0)), pf(u + 0.5, vec2(7.0))) - 0.5) * 0.09;
#if STYLE == 0 // plane: thin plates come off in jigsaw patches and leave cream, olive and grey
    vec2 q = u + (vec2(pf(u + 0.2, vec2(5.0)), pf(u + 0.7, vec2(5.0))) - 0.5) * 0.16; float n1 = pf(q + 0.11, vec2(6.0, 4.0)), n2 = pf(q + 0.43, vec2(9.0, 6.0)), n3 = pf(q + 0.71, vec2(13.0, 9.0)), a = smoothstep(0.485, 0.50, n1), b = smoothstep(0.535, 0.55, n2), d = smoothstep(0.585, 0.60, n3), e = smoothstep(0.50, 0.485, abs(n1 - 0.4925) + 0.485) ;
    c = mix(uC[0], uC[3], a); c = mix(c, uC[1], b * (0.45 + 0.55 * mid)); c = mix(c, uC[2], d * (0.35 + 0.65 * big)); c = mix(c, (uC[0] + uC[1] + uC[3]) / 3.0, 0.22 + 0.3 * pn(u * vec2(23.0, 31.0), vec2(23.0, 31.0))); c *= 0.84 + 0.32 * mid; c *= 0.86 + 0.28 * fine; h = 0.15 + 0.22 * a + 0.25 * b + 0.28 * d + 0.08 * fine;
#elif STYLE == 1 // old pollard: skin wrinkled across the stem, fine flakes, faint paler patches
    float w1 = pf(u, vec2(4.0, 5.0)), ring = pn(vec2(u.x * 4.0 + w1 * 2.0, u.y * 23.0 + pf(u + 0.3, vec2(5.0, 3.0)) * 7.0), vec2(4.0, 23.0)), ring2 = pn(vec2(u.x * 7.0, u.y * 61.0 + w1 * 9.0), vec2(7.0, 61.0)), fl = pf(wu + 0.6, vec2(19.0, 25.0)), blot = smoothstep(0.44, 0.66, pf(wu + 0.2, vec2(5.0, 4.0)));
    h = 0.40 * ring + 0.18 * ring2 + 0.32 * smoothstep(0.36, 0.64, fl) + 0.10 * fine; c = mix(uC[1], uC[0], smoothstep(0.15, 0.62, h)); c = mix(c, uC[2], blot * 0.5); c = mix(c, uC[3], smoothstep(0.45, 0.70, big) * 0.45); c *= 0.84 + 0.32 * mix(fine, mid, 0.4);
#elif STYLE == 2 // fig: smooth pale skin with rows of corky dots
    float s = pn(vec2(u.x * 9.0, u.y * 70.0 + mid * 4.0), vec2(9.0, 70.0)), d = smoothstep(0.74, 0.92, s) * smoothstep(0.35, 0.6, pn(u * vec2(23.0, 40.0), vec2(23.0, 40.0))); c = mix(uC[0], uC[1], smoothstep(0.35, 0.75, mid)); c = mix(c, uC[2], smoothstep(0.5, 0.75, big) * 0.6); c = mix(c, uC[3], d * 0.55); c *= 0.92 + 0.16 * fine; h = 0.45 + 0.35 * d + 0.2 * mid + 0.08 * pn(vec2(u.x * 5.0, u.y * 13.0), vec2(5.0, 13.0));
#elif STYLE == 3
    float a = ridges(u, uF * vec2(1.0, 1.0), 0.10), b = ridges(u + 0.21, uF * 2.0, 0.06), t = smoothstep(0.30, 0.82, a * 0.72 + b * 0.28); h = t * 0.85 + 0.15 * fine; c = mix(uC[1], uC[0], t); c = mix(c, uC[2], smoothstep(0.72, 1.0, a) * 0.55); c = mix(c, uC[3], smoothstep(0.5, 0.75, big) * 0.45); c *= 0.80 + 0.4 * fine;
#elif STYLE == 4 // pine: long flat-topped plates of thin scales, split by dark furrows that open and close
    vec2 w = u + (vec2(pf(u, vec2(6.0, 4.0)), pf(u + 0.5, vec2(5.0))) - 0.5) * vec2(0.16, 0.10), p = vec2(6.0, 2.0); vec3 a = pv(w * p, p), b = pv(w * vec2(13.0, 11.0) + 0.3, vec2(13.0, 11.0)); float open = smoothstep(0.30, 0.62, pf(u + 0.4, vec2(7.0, 3.0))), t = smoothstep(0.02, 0.10 + 0.34 * open, a.y - a.x), rg = ridges(u + 0.13, vec2(7.0, 2.0), 0.12); t = mix(t, smoothstep(0.25, 0.7, rg), 0.45); float q = smoothstep(0.0, 0.35, b.y - b.x);
    h = t * (0.62 + 0.20 * a.z) + 0.20 * q * t * b.z; c = mix(uC[1], mix(uC[0], uC[3], a.z), smoothstep(0.1, 0.9, t)); c = mix(c, uC[2], smoothstep(0.55, 0.95, b.z) * t * 0.5); c *= 0.78 + 0.44 * fine;
#elif STYLE == 5 // smooth skin that peels in curls
    float p1 = pf(wu * vec2(1.0, 1.0) + 0.13, vec2(5.0, 3.0)), e = smoothstep(0.50, 0.53, p1), f = smoothstep(0.62, 0.64, pf(wu + 0.6, vec2(9.0, 5.0))); c = mix(uC[0], uC[1], e * (0.5 + 0.5 * mid)); c = mix(c, uC[3], smoothstep(0.66, 0.74, p1) * 0.8); c = mix(c, uC[2], f); c *= 0.88 + 0.24 * mid; c *= 0.95 + 0.10 * fine; h = 0.45 - 0.3 * e + 0.45 * f + 0.05 * fine;
#elif STYLE == 6
    float l = pn(vec2(u.x * 5.0 + mid, u.y * 60.0), vec2(5.0, 60.0)), d = smoothstep(0.68, 0.85, l) * smoothstep(0.35, 0.55, pn(u * vec2(7.0, 20.0), vec2(7.0, 20.0))); c = mix(uC[0], uC[1], mid); c = mix(c, uC[2], d * 0.8); c *= 0.85 + 0.3 * fine; h = 0.4 + 0.4 * d + 0.2 * mid;
#elif STYLE == 7 // gum: smooth, streaked cream and grey, with hanging brown ribbons
    float s = pf(u + 0.2, vec2(11.0, 1.0)), t = pf(wu + 0.2, vec2(6.0, 2.0)); c = mix(uC[0], uC[1], smoothstep(0.38, 0.66, s)); c = mix(c, uC[2], smoothstep(0.52, 0.70, t) * 0.7); float st = smoothstep(0.62, 0.67, pf(u + 0.4, vec2(10.0, 1.0))); c = mix(c, uC[3], st * 0.6); c *= 0.93 + 0.14 * fine; h = 0.4 + 0.45 * st + 0.12 * s;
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
