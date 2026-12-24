import { gMaterial } from '../../engine/materials.js';
import { SURF, SURF_GLSL, surfaces } from '../surfaces.js';
import { NAIP, naip } from '../city.js';
import { MADE } from './shape.js';
import * as THREE from 'three';

// Everything of a freeway that is not its deck: parapets, girders, columns, walls. Cast concrete of sixty years with boards and joints, rain streaks below every edge, black from tyres at the foot;
// steel in the paint of its viaduct, with stiffeners, rust where the joints let water through.
// aTag: what it is (MADE), height above the ground in decimetres (steel: how open it lies), a number of its own, style (tone | coat << 2 | parapet << 4 | plain << 7).
const VERT = /* glsl */`
in vec3 position; in vec4 normal, aTag; in vec2 aUv; out vec2 vU; flat out ivec4 vT; out float vUp;
void main() { vU = aUv; vT = ivec4(aTag + 0.5); vUp = aTag.y * 0.1; vec3 p = (modelMatrix * vec4(position, 1.0)).xyz; emit(p, p, normal.xyz); }`;
const FRAG = /* glsl */`
in vec2 vU; flat in ivec4 vT; in float vUp; ${NAIP} ${SURF_GLSL}
const vec3 TONE[4] = vec3[4](vec3(0.330, 0.322, 0.302), vec3(0.420, 0.378, 0.312), vec3(0.435, 0.425, 0.400), vec3(0.275, 0.268, 0.250)), COAT[4] = vec3[4](vec3(0.33, 0.32, 0.30), vec3(0.310, 0.430, 0.372), vec3(0.074, 0.092, 0.112), vec3(0.055, 0.205, 0.135));
// distance to the nearest of many lines that lie gap apart
float line(float x, float gap) { return (0.5 - abs(fract(x / gap) - 0.5)) * gap; }
// Rain streaks on an upright face. x: along it, y: metres below the edge the water drips from, w: the width of a pixel. Every streak has a place, a width and a length of its own.
float drip(float x, float y, float w, float seed) {
  float a = 0.0; for (int i = 0; i < 3; i++) { float f = i == 0 ? 0.62 : i == 1 ? 1.9 : 4.7, q = x * f + seed * 3.7 + float(i) * 17.3 + 0.35 * (vnoise(vec2(x * f * 2.0, y * 1.3 + seed)) - 0.5), c = floor(q), h = hash12(vec2(c, seed + float(i) * 7.0)), g = hash12(vec2(c + 0.5, seed + 3.0)), half_ = 0.14 + 0.30 * g, len = 0.15 + 2.4 * h * h, at = abs(fract(q) - 0.5);
    float on = (1.0 - smoothstep(half_ * 0.35, half_, at)) * exp(-max(y, 0.0) / len) * smoothstep(0.35, 0.95, h); a += mix(0.16, on, sat(1.4 - w * f * 1.6)) * (i == 0 ? 0.55 : i == 1 ? 0.5 : 0.35); }
  return sat(a); }
void main() {
  int k = vT.x; vec2 u = vU, uX = dFdx(u), uY = dFdy(u); float px = max(length(uX), length(uY)), near = sat(1.3 - px * 14.0), wu = abs(uX.x) + abs(uY.x) + 1e-5, wv = abs(uX.y) + abs(uY.y) + 1e-5, seed = float(vT.z); vec3 N = normalize(vN); if (!gl_FrontFacing) N = -N;
  vec3 tone = TONE[vT.w & 3], T = normalize(cross(abs(N.y) < 0.9 ? vec3(0, 1, 0) : vec3(1, 0, 0), N)), B = cross(N, T); int make = vT.w >> 4 & 3; bool plain = vT.w > 127, steel = k == ${MADE.steel};
  float n1 = vnoise(u * vec2(0.11, 0.7) + seed), n2 = vnoise(u * vec2(1.6, 0.5) + 7.0 + seed), wx = u.x + 0.06 * vnoise(u * vec2(1.1, 0.9) + seed), streak = vnoise(vec2(wx * 1.7 + seed, u.y * 0.16 + 3.0)) * 0.45 + vnoise(vec2(wx * 5.3, u.y * 0.21 + seed)) * 0.33 + vnoise(vec2(wx * 14.0, u.y * 0.34 + seed)) * 0.22;
  if (steel) { // ---- painted plate
    vec3 paint = COAT[vT.w >> 2 & 3]; float open = vUp * 0.04, lum = dot(paint, vec3(0.3, 0.6, 0.1)), chalk = 0.10 + 0.30 * n1; vec3 c = mix(paint, vec3(lum * 1.18), chalk) * (0.93 + 0.14 * n1); float rough = 0.52 + 0.14 * n2, ao = mix(0.68, 1.0, open), fine = vnoise(u * vec2(7.0, 9.0) + seed) * 0.55 + vnoise(u * vec2(19.0, 23.0)) * 0.45, fade = sat(1.25 - px * 9.0);
    if (!plain) { float st = band(line(u.x, 1.52), -0.010, 0.010, wu); c *= 1.0 + 0.12 * st; c *= 1.0 - 0.20 * band(line(u.x, 1.52) - 0.03, -0.012, 0.016, wu); c *= 1.0 - 0.13 * smoothstep(0.50, 0.85, streak); } // stiffeners, and what ran down the web
    float wet = exp(-u.x * 1.1) * 0.55 + (plain ? 0.10 : 0.0) + 0.20 * smoothstep(0.62, 0.9, vnoise(u * vec2(0.13, 0.4) + seed * 5.0)), rust = smoothstep(0.80 - 0.42 * wet, 0.92 - 0.30 * wet, mix(0.5, fine, fade)); c = mix(c, vec3(0.150, 0.072, 0.036), rust * 0.62); rough = mix(rough, 0.88, rust); // at the ends of the girders, below the joints
    c *= 1.0 - 0.18 * smoothstep(0.35, 0.95, vnoise(u * vec2(0.27, 0.9) + 11.0)) * (1.0 - open * 0.5); c *= mix(0.74, 1.0, sat(open * 1.3)); // soot where no rain gets to
    writeG(c, N, rough, 0.0, 0.0, 0.0, ao); return; }
  Surf q = surf(${SURF.CONCRETE}, u, uX, uY); vec3 c = mix(vec3(1.0), q.col / vec3(0.40, 0.386, 0.357), near) * tone; float light = 1.0, rough = q.rough, ao = 1.0; vec2 tilt = q.n.xy * near * 0.7;
  if (k == ${MADE.barrier}) { light = (0.90 + 0.20 * n1) * (1.0 - 0.34 * drip(u.x, 0.95 - u.y, wu, 1.0)) * (1.0 - 0.10 * smoothstep(0.45, 0.8, streak)) * (1.0 - 0.38 * exp(-u.y * 5.0) * (0.5 + n2)); float jt = band(line(u.x, make == 2 ? 2.03 : 6.1), -0.006, 0.006, wu); light *= 1.0 - 0.6 * jt; if (hash12(vec2(floor(u.x / 6.1), seed)) > 0.86) light *= 0.86 + 0.10 * n2; } // some lengths are painted over in another grey
  else if (k == ${MADE.fascia}) { // outside: u.y is the height above the deck's edge
    light = (0.90 + 0.22 * n1) * (1.0 - 0.46 * drip(u.x, u.y > -0.02 ? 0.85 - u.y : 0.35 - u.y, wu, 2.0)) * (1.0 - 0.10 * smoothstep(0.45, 0.8, streak)); float jt = band(line(u.x, make == 2 ? 2.03 : 6.1), -0.007, 0.007, wu); light *= 1.0 - 0.55 * jt;
    if (make == 1) { float a = (fract(u.x / 1.83) - 0.5) * 1.83, inx = band(a, -0.72, 0.72, wu), iny = band(u.y, 0.06, 0.66, wv), hole = inx * iny, top = inx * band(u.y, 0.55, 0.66, wv), left = band(a, -0.72, -0.66, wu) * iny; light *= 1.0 - 0.10 * hole - 0.42 * top - 0.20 * left; } }
  else if (k == ${MADE.beam}) light = (0.88 + 0.22 * n1) * (1.0 - 0.30 * drip(u.x, u.y, wu, 3.0)) * (1.0 - 0.12 * smoothstep(0.45, 0.85, streak)) * (1.0 - 0.35 * band(line(u.x, 30.5), -0.01, 0.01, wu));
  else if (k == ${MADE.soffit}) { float bd = band(line(u.y, 1.22), -0.004, 0.004, wv), bx = band(line(u.x, 2.44), -0.004, 0.004, wu); light = (0.80 + 0.22 * n1) * (1.0 - 0.25 * max(bd, bx)); light *= 1.0 - 0.35 * smoothstep(0.62, 0.85, vnoise(u * vec2(0.19, 0.6) + 5.0)); if (vT.z == 1) { light *= 0.62; } else { float v = length(vec2((fract(u.x / 9.1) - 0.5) * 9.1, (fract(u.y / 3.0) - 0.5) * 3.0)); light *= 1.0 - 0.9 * band(v, -9.0, 0.055, max(wu, wv)); } } // vents of the hollow boxes
  else if (k == ${MADE.column}) { float bd = band(line(u.y, 2.44), -0.006, 0.006, wv); light = (0.89 + 0.22 * n1) * (1.0 - 0.26 * smoothstep(0.48, 0.88, streak)) * (1.0 - 0.30 * bd) * (1.0 - 0.28 * exp(-vUp * 1.6)); float old = hash12(vec2(seed, 3.0)), over = old > 0.45 ? smoothstep(-0.05, 0.05, 2.35 + 0.5 * old - u.y + 0.04 * n2) : 0.0; light *= mix(1.0, 1.16, over); } // grey paint over graffiti, as high as an arm reaches
  else if (k == ${MADE.wall}) { float row = floor(u.y / 0.203), bd = band(line(u.y, 0.203), -0.005, 0.005, wv), ed = band((0.5 - abs(fract(u.x / 0.406 + 0.5 * row) - 0.5)) * 0.406, -0.005, 0.005, wu), pier = band((0.5 - abs(fract(u.x / 4.88) - 0.5)) * 4.88, -9.0, 0.21, wu); light = 0.92 * (0.88 + 0.24 * n1) * (1.0 - 0.22 * max(bd, ed)) * (1.0 + 0.06 * pier) * (1.0 - 0.2 * smoothstep(0.5, 0.8, streak)); c *= vec3(1.08, 1.0, 0.88); }
  else if (k == ${MADE.cap}) light = (0.88 + 0.22 * n1) * (1.0 - 0.34 * smoothstep(0.46, 0.88, streak));
  else if (k == ${MADE.hold}) { float jt = band(line(u.x, 7.32), -0.012, 0.012, wu), rib = band(line(u.y, 1.22), -0.005, 0.005, wv); light = (0.87 + 0.24 * n1) * (1.0 - 0.30 * smoothstep(0.46, 0.86, streak)) * (1.0 - 0.5 * jt) * (1.0 - 0.18 * rib); }
  else if (k == ${MADE.bank}) { vec2 p = vWorld.xz, gx = dFdx(p), gy = dFdy(p); c = earthy(aerialPhotoG(p, abs(gx.x) + abs(gx.y) > 3.0 ? gx : vec2(3.0, 0.0), abs(gy.x) + abs(gy.y) > 3.0 ? gy : vec2(0.0, 3.0))); Surf m = surf(${SURF.MULCH}, p, gx, gy); vec3 mean = textureLod(tSurfA, vec3(0.5, 0.5, ${SURF.MULCH}), 10.0).rgb; c *= mix(vec3(1.0), clamp(m.col / (mean * mean + 1e-3), 0.3, 2.2), near); rough = 0.95; q.cav = m.cav; tilt = m.n.xy * near * 0.8; }
  else light = (0.84 + 0.28 * n1) * (1.0 - 0.25 * smoothstep(0.45, 0.8, streak)) * (1.0 - 0.25 * exp(-vUp * 2.0));
  c *= light; N = normalize(N + T * tilt.x + B * tilt.y); writeG(c, N, rough, 0.0, 0.0, 0.0, ao * mix(1.0, q.cav, near));
}`;
export function partMaterial(engine) { return gMaterial({ vert: VERT, frag: FRAG, uniforms: { ...naip, ...surfaces(engine) }, side: THREE.DoubleSide, name: 'freeway-parts' }); }
