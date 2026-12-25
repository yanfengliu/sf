import { gMaterial } from '../../engine/materials.js';
import { MADE } from './shape.js';
import * as THREE from 'three';

// Wire mesh and iron bars on the bridges of the streets, and the rails in them: sheets without thickness that cover of each pixel as much as the wires do in reality, so they neither flicker nor vanish with distance.
// aUv: metres along the sheet and up it. aTag: MADE.wire (chain link, two inches from wire to wire) or MADE.picket (upright bars), style 1: painted tan, 2: dark green; or MADE.track (metres along it and to the right of its middle), style 0 a cable car's: a slab with rails and slot, 1 rails alone. They look like those of the streets (src/world/streets.js).
const VERT = /* glsl */`
in vec3 position; in vec4 normal, aTag; in vec2 aUv; out vec2 vU; flat out ivec4 vT;
void main() { vU = aUv; vT = ivec4(aTag + 0.5); vec3 p = (modelMatrix * vec4(position, 1.0)).xyz; emit(p, p, normal.xyz); }`;
const FRAG = /* glsl */`
in vec2 vU; flat in ivec4 vT;
// The share of a pixel w wide that lies on lines one unit apart, each reaching h to both sides of the whole numbers.
float past(float x, float h) { return 2.0 * h * floor(x + 0.5) + clamp(fract(x + 0.5) - 0.5, -h, h); }
float lines(float x, float h, float w) { w = max(w, 1e-4); return clamp((past(x + 0.5 * w, h) - past(x - 0.5 * w, h)) / w, 0.0, 1.0); }
float band(float x, float a, float b, float w) { w = max(w, 1e-5); return clamp((min(x + 0.5 * w, b) - max(x - 0.5 * w, a)) / w, 0.0, 1.0); }
void main() {
  vec2 u = vU, a = vec2(u.x + u.y, u.x - u.y) * (0.7071 / 0.0508); float wu = fwidth(u.x), wv = fwidth(u.y), cover; vec2 wa = fwidth(a); vec3 N = normalize(vN), c; if (!gl_FrontFacing) N = -N; float rough = 0.55, metal = 0.35, n = vnoise(u * vec2(0.6, 1.7));
  if (vT.x == ${MADE.track}) {
    bool cable = vT.w == 0; float x = abs(u.y), s1 = vnoise(vec2(u.x * 0.5, u.y * 260.0)), s2 = vnoise(vec2(u.x * 2.3 + 9.0, u.y * 90.0)), h0 = cable ? 0.5335 : 0.7325, h1 = cable ? 0.598 : 0.8045, g0 = cable ? 0.488 : 0.6905, p0 = cable ? 0.476 : 0.6785, head = band(x, h0, h1, wv), groove = band(x, g0, h0, wv), lip = band(x, p0, g0, wv), all = head + groove + lip, shine = smoothstep(h0 + 0.006, h0 + 0.015, x) * smoothstep(h1 - 0.006, h1 - 0.022, x) * (0.55 + 0.45 * s1);
    c = mix(mix(vec3(0.150, 0.118, 0.096), vec3(0.235, 0.205, 0.180), s2), vec3(0.47, 0.46, 0.45), shine) * head + vec3(0.012, 0.010, 0.008) * groove + vec3(0.105, 0.088, 0.078) * lip; metal = (0.45 + 0.40 * shine) * head; rough = 0.92 * (1.0 - head) + (0.52 - 0.22 * shine) * head;
    if (cable) { float bar = band(x, 0.011, 0.098, wv), slot = band(x, -1.0, 0.011, wv), rest = max(0.0, 1.0 - all - bar - slot), dirt = 0.5 * vnoise(vec2(u.y * 3.0, u.x * 0.35)) + 0.5 * n, j = abs(fract(u.x / 6.1) - 0.5) * 6.1; vec3 slab = vec3(0.300, 0.290, 0.268) * (0.70 + 0.50 * dirt) * (0.92 + 0.16 * vnoise(vec2(u.y * 9.0, u.x * 1.3))) * (1.0 - 0.5 * band(3.05 - j, -0.007, 0.007, wu)) * mix(1.0, 0.72, smoothstep(0.20, 0.08, abs(x - 0.56)) * 0.8 + smoothstep(0.22, 0.0, x) * 0.4);
      c += slab * rest + mix(vec3(0.026, 0.021, 0.021), vec3(0.074, 0.062, 0.058), 0.5 * s1 + 0.5 * s2) * bar + vec3(0.004) * slot; metal += 0.6 * bar; rough = mix(rough, 0.86, rest); rough = mix(rough, 0.46, bar); cover = 1.0; }
    else { cover = all; c /= max(all, 1e-4); metal /= max(all, 1e-4); } }
  else if (vT.x == ${MADE.picket}) { float x = u.x / 0.127; cover = lines(x, 0.088, wu / 0.127); c = (vT.w == 1 ? vec3(0.335, 0.262, 0.160) : vT.w == 2 ? vec3(0.018, 0.052, 0.036) : vec3(0.120, 0.125, 0.130)) * (0.85 + 0.3 * n); float r = clamp((fract(x + 0.5) - 0.5) / 0.088, -1.0, 1.0); N = normalize(N + cross(N, vec3(0, 1, 0)) * r * 0.8 * smoothstep(0.3, 0.05, wu / 0.127)); metal = 0.0; }
  else { float p = lines(a.x, 0.040, wa.x), q = lines(a.y, 0.040, wa.y); cover = 1.0 - (1.0 - p) * (1.0 - q); c = vec3(0.330, 0.335, 0.335) * (0.78 + 0.4 * n); c = mix(c, vec3(0.200, 0.120, 0.070), 0.35 * smoothstep(0.62, 0.9, vnoise(u * vec2(0.23, 0.5) + 9.0))); }
  if (cover < 1.0 && ign(gl_FragCoord.xy, uFrameNo) > cover) discard;
  writeG(c, N, rough, metal, 0.0, 0.0, 0.9);
}`;
export function wireMaterial() { return gMaterial({ vert: VERT, frag: FRAG, uniforms: {}, side: THREE.DoubleSide, name: 'freeway-wire' }); }
