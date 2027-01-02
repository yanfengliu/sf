// Where the jet comes down: waves that run out over the basin, rings of single drops, foam, water that boils.
//   Waves: fourteen lengths between 5 and 42 centimetres, each from its own spot within the boil, each as fast as water lets waves of its length run. Where they meet they make the net of short crests close to the jet; farther out the short ones have died and long arcs are left.
//   Foam: born where the water falls in, carried outwards, torn into rafts, threads and single bubbles, gone after two or three seconds.
import { LONG } from './flight.js';
const TAU = 2 * Math.PI, G = 9.81, TENSION = 7.28e-5, chance = (s => () => (s = Math.imul(s ^ s >>> 15, 2246822519) + 0x9e3779b9 >>> 0, ((s ^ s >>> 13) >>> 0) / 4294967296))(77);
export const WAVES = Array.from({ length: 14 }, (_, i) => { const long = 0.055 * (0.42 / 0.055) ** ((i + 0.6 * (chance() - 0.5)) / 13), k = TAU / long, w0 = Math.sqrt(G * k + TENSION * k ** 3), w = Math.round(w0 * LONG / TAU) * TAU / LONG, group = (G + 3 * TENSION * k * k) / (2 * w0), a = chance() * TAU, r = 0.42 * Math.sqrt(chance()); return { k, w, group, steep: 0.047 * Math.min(1, (long / 0.10) ** 0.35) * Math.min(1, (0.26 / long) ** 0.9), fade: 0.030 + 0.75 * Math.exp(-long / 0.055), phase: chance() * TAU, x: Math.cos(a) * r, z: Math.sin(a) * r }; });
const f = (v, n = 4) => v.toFixed(n).replace(/^(-?\d+)$/, '$1.0'), list = (type, pick) => `${type}[${WAVES.length}](${WAVES.map(pick).join(', ')})`;

// Needs COMMON with NOISE, lot(), uJetNow and uJetFoot of flight.js
export const FOOT = /* glsl */`
const vec4 RING[${WAVES.length}] = ${list('vec4', w => `vec4(${f(w.k)}, ${f(w.w, 6)}, ${f(w.steep)}, ${f(w.phase)})`)}; const vec4 RINGAT[${WAVES.length}] = ${list('vec4', w => `vec4(${f(w.x)}, ${f(w.z)}, ${f(1 / w.group)}, ${f(w.fade)})`)};
// p: from the middle of the boil. Slope of the waves (xy), spread of the slopes this pixel cannot show (z), height (w)
vec4 rings(vec2 p, vec2 dx, vec2 dy, float t) {
  vec4 o = vec4(0.0); float R = uJetFoot.z; for (int i = 0; i < ${WAVES.length}; i++) { vec4 a = RING[i], b = RINGAT[i]; vec2 d = p - b.xy * R; float r = max(length(d), 1e-3); d /= r; float k = a.x, A = a.z * uJetFoot.w * sqrt(0.9 / (r + 0.45)) * exp(-b.w * r) * smoothstep(0.15, 0.9, r / R); if (A < 0.0008) continue;
    A *= 0.35 + 1.3 * vnoise(d * 1.6 + vec2(float(i) * 9.1 + 20.0, t - r * b.z)); float u = k * dot(d, dx), v = k * dot(d, dy), w = exp(-(u * u + v * v) / 24.0), q = k * r - a.y * t + a.w; o.xy += d * (A * w * cos(q)); o.z += 0.5 * A * A * (1.0 - w * w); o.w += A / k * sin(q); }
  return o; }
// Drops that hit the water by themselves, out to a few metres: each draws a small ring that opens and is gone within a second
vec3 pits(vec2 p, vec2 dx, vec2 dy, float t) {
  vec3 o = vec3(0.0); vec2 g = p / 0.31, c = floor(g); float fine = max(length(dx), length(dy)); for (int j = -1; j <= 1; j++) for (int i = -1; i <= 1; i++) { vec2 e = c + vec2(i, j); uint x = uint(int(e.x) + 512), y = uint(int(e.y) + 512); vec3 h = lot(x, y, 41u); float n = floor(150.0 + 190.0 * h.z), q = t * n / ${LONG}.0 + h.x, m = floor(q); vec3 s = lot(x + 1024u * uint(m), y, 42u); vec2 d = p - (e + 0.15 + 0.7 * s.xy) * 0.31; float far = length(e + 0.5) * 0.31; if (s.z > 0.95 * exp(-far * far / 5.0) + 0.02) continue;
    float a = (q - m) * ${LONG}.0 / n, r = max(length(d), 1e-3), R0 = 0.008 + 0.25 * a, w = 0.016 + 0.020 * a, k = 300.0 / (1.0 + 1.1 * a), z = (r - R0) / w, A = 0.55 * exp(-3.4 * a) * smoothstep(0.0, 0.04, a) * sqrt(0.02 / (R0 + 0.02)) * exp(-z * z); if (A < 0.002) continue; d /= r; vec2 f = k * vec2(dot(d, dx), dot(d, dy)); float l = exp(-dot(f, f) / 24.0); o.xy += d * (A * l * cos(k * (r - R0))); o.z += 0.5 * A * A * (1.0 - l * l); }
  return o; }
float outflow(float r) { return 0.50 * uJetFoot.w * r / (r * r + 0.18) ; } // metres a second
// Foam. x: how white, y: how thick (0 to 1, a raft stands above the water), fine: metres to a pixel
vec2 foamOf(vec2 p, vec2 dx, vec2 dy, float t, float fine) {
  float r = length(p), R = uJetFoot.z; if (r > 5.5 * R) return vec2(0.0); vec2 d = p / max(r, 1e-3); float u = outflow(r), white = 0.0, thick = 0.0; const float T = 1.6; float soft = smoothstep(0.004, 0.05, fine);
  for (int i = 0; i < 2; i++) { float q = t / T + 0.5 * float(i), n = floor(q), a = q - n, w = sin(PI * a); w *= w; vec2 h = lot(uint(n) & 1023u, uint(i), 51u).xy * 200.0, s = p - d * u * (a - 0.15) * T; s += (vec2(vnoise(s * 2.3 + h), vnoise(s * 2.3 + h.yx + 31.0)) - 0.5) * (0.10 + 0.22 * a);
    float big = vnoise(s * 2.6 + h) * 0.45 + vnoise(s * 6.1 + h.yx) * 0.33 + vnoise(s * 14.0 + h) * 0.22, rag = textureGrad(tLace, s / 0.62 + h, dx / 0.62, dy / 0.62).r, tiny = textureGrad(tLace, mat2(0.8, 0.6, -0.6, 0.8) * s / 0.23 + h.yx, dx / 0.23, dy / 0.23).r;
    float much = 1.34 - r / R * 0.60 - 0.18 * a, net = mix(mix(rag, tiny, 0.4), 0.5, soft * 0.7), over = much - (0.62 * big + 0.55 * net), e = 0.10 + 0.25 * soft, c = smoothstep(-e, e, over); white += w * c * (0.66 + 0.34 * smoothstep(0.0, 0.34, over)); thick += w * smoothstep(0.0, 0.6, over); }
  // Single bubbles and crumbs of foam that have got away
  vec2 g = (p - d * u * 0.0) / 0.055, c = floor(g); vec3 h = lot(uint(int(c.x) + 2048), uint(int(c.y) + 2048), 52u + uint(floor(t / 1.28)) * 4u), h2 = lot(uint(int(c.x) + 2048), uint(int(c.y) + 2048), 53u); float a = fract(t / 1.28 + h2.x), rad = 0.0035 + 0.0085 * h2.y * h2.y, l = length((g - c - 0.25 - 0.5 * h2.yz) * 0.055), on = step(h2.z, 0.70 * exp(-r * r / (R * R * 5.5))) * sin(PI * a); white = max(white, on * 0.85 * smoothstep(rad + max(fine, 0.001) * 0.7, rad - max(fine, 0.001) * 0.7, l) * min(1.0, rad * 2.0 / max(fine, 0.001)));
  return vec2(sat(white), sat(thick)); }
// The boil: how high the water stands there, in metres
float boil(vec2 p, float t) { float r = length(p) / uJetFoot.z, h = 0.0; if (r > 1.9) return 0.0; vec2 d = p / max(length(p), 1e-3); float u = outflow(length(p)); const float T = 0.64; for (int i = 0; i < 2; i++) { float q = t / T + 0.5 * float(i), n = floor(q), a = q - n, w = sin(PI * a); w *= w; vec2 k = lot(uint(n) & 1023u, uint(i), 54u).xy * 200.0, s = p - d * u * a * T; float b = vnoise(s * 5.0 + k), c = vnoise(s * 12.0 + k.yx), e = vnoise(s * 27.0 + k); h += w * (b * b * 0.105 + c * c * 0.075 + e * 0.034); } return uJetFoot.w * (h * exp(-r * r * 1.9) + 0.030 * exp(-r * r * 3.0)) * smoothstep(1.9, 1.3, r); }
// How much of the sun the falling water takes away from a spot on the ground. L: to the sun, high: the top of the jet
float jetShade(vec2 p, vec3 L, float high) { vec2 l = L.xz / max(length(L.xz), 1e-3); float along = -dot(p, l), side = dot(p, vec2(-l.y, l.x)), y = along * L.y / max(length(L.xz), 1e-3); if (along < 0.0 || y > high) return 0.0; float w = mix(0.50, 0.16, y / high); return 0.62 * exp(-side * side / (w * w)) * smoothstep(0.0, 0.3, along) * smoothstep(high, high * 0.9, y); }
`;
