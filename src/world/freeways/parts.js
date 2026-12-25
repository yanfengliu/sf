import { gMaterial } from '../../engine/materials.js';
import { SURF, SURF_GLSL, surfaces } from '../surfaces.js';
import { NAIP, naip, roads } from '../city.js';
import { MADE } from './shape.js';
import { YARD, paving } from '../ground/yards.card.js';
import { INSIDE } from './inside.js';
import * as THREE from 'three';

// Everything of a freeway that is not its deck: parapets, girders, columns, walls. Cast concrete of sixty years with boards and joints, rain streaks below every edge, black from tyres at the foot;
// steel in the paint of its viaduct, with stiffeners, rust where the joints let water through.
// aTag: what it is (MADE), height above the ground in decimetres (steel: how open it lies), a number of its own, style (tone | coat << 2 | parapet << 4 | plain << 7).
const VERT = /* glsl */`
in vec3 position; in vec4 normal, aTag; in vec2 aUv; out vec2 vU; flat out ivec4 vT; out float vUp;
void main() { vU = aUv; vT = ivec4(aTag + 0.5); vUp = aTag.y * 0.1; vec3 p = (modelMatrix * vec4(position, 1.0)).xyz; emit(p, p, normal.xyz); }`;
const FRAG = /* glsl */`
in vec2 vU; flat in ivec4 vT; in float vUp; ${NAIP} ${SURF_GLSL} ${INSIDE} ${YARD} uniform sampler2D tSoft; uniform vec4 uRoads;
const vec3 TONE[4] = vec3[4](vec3(0.330, 0.322, 0.302), vec3(0.420, 0.378, 0.312), vec3(0.435, 0.425, 0.400), vec3(0.275, 0.268, 0.250)), COAT[5] = vec3[5](vec3(0.33, 0.32, 0.30), vec3(0.310, 0.430, 0.372), vec3(0.074, 0.092, 0.112), vec3(0.055, 0.205, 0.135), vec3(0.040, 0.125, 0.320));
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
    vec3 paint = COAT[min(vT.w >> 2 & 7, 4)]; float open = vUp * 0.04, lum = dot(paint, vec3(0.3, 0.6, 0.1)), chalk = 0.10 + 0.30 * n1; vec3 c = mix(paint, vec3(lum * 1.18), chalk) * (0.93 + 0.14 * n1); float rough = 0.52 + 0.14 * n2, ao = mix(0.68, 1.0, open), fine = vnoise(u * vec2(7.0, 9.0) + seed) * 0.55 + vnoise(u * vec2(19.0, 23.0)) * 0.45, fade = sat(1.25 - px * 9.0);
    if (!plain) { float st = band(line(u.x, 1.52), -0.010, 0.010, wu); c *= 1.0 + 0.12 * st; c *= 1.0 - 0.20 * band(line(u.x, 1.52) - 0.03, -0.012, 0.016, wu); c *= 1.0 - 0.13 * smoothstep(0.50, 0.85, streak); } // stiffeners, and what ran down the web
    float wet = exp(-u.x * 1.1) * 0.55 + (plain ? 0.10 : 0.0) + 0.20 * smoothstep(0.62, 0.9, vnoise(u * vec2(0.13, 0.4) + seed * 5.0)), rust = smoothstep(0.80 - 0.42 * wet, 0.92 - 0.30 * wet, mix(0.5, fine, fade)); c = mix(c, vec3(0.150, 0.072, 0.036), rust * 0.62); rough = mix(rough, 0.88, rust); // at the ends of the girders, below the joints
    c *= 1.0 - 0.18 * smoothstep(0.35, 0.95, vnoise(u * vec2(0.27, 0.9) + 11.0)) * (1.0 - open * 0.5); c *= mix(0.74, 1.0, sat(open * 1.3)); // soot where no rain gets to
    writeG(c, N, rough, 0.0, 0.0, 0.0, ao); return; }
  if (k >= ${MADE.tube} && k < ${MADE.walk} && k != ${MADE.paint}) { // ---- inside a tunnel, and what is painted red
    int kind = vT.w >> 4 & 3; float d = vUp * 10.0 - 17.0; vec2 light = k == ${MADE.red} && vT.y == 0 ? vec2(1.0, 0.0) : inside(d, kind); vec3 hue = lampHue(light, kind);
    if (k == ${MADE.red}) { writeG(vec3(0.262, 0.045, 0.028) * (0.86 + 0.28 * n1) * hue, N, 0.55, 0.0, 0.0, light.y, light.x); return; }
    if (k == ${MADE.lamp}) { // seed 0: burns always, 1: only by day, 2: painted steel, 3: the dark of a drum
      if (vT.z > 1) { writeG((vT.z == 2 ? vec3(0.34, 0.34, 0.33) : vec3(0.03)) * (0.9 + 0.2 * n1) * hue, N, 0.6, 0.0, 0.0, light.y, light.x); return; }
      float on = plain ? band(u.y - 0.21, -0.17, 0.17, wv) * band(line(u.x, 0.75), 0.03, 9.0, wu) * (vT.z == 1 ? 1.0 - uNight : 1.0) : 0.0; vec3 own = kind == 0 ? vec3(1.0, 0.50, 0.12) : kind == 1 ? vec3(1.0, 0.80, 0.52) : vec3(1.0, 0.66, 0.30); writeG(on > 0.02 ? own : vec3(0.18) * hue, N, 0.5, 0.0, 0.0, mix(light.y, mix(3.2, 0.10, uNight), on), light.x); return; }
    Surf q = surf(${SURF.CONCRETE}, u, uX, uY); vec3 c = mix(vec3(1.0), q.col / vec3(0.40, 0.386, 0.357), near) * tone; float shine = 1.0;
    if (k == ${MADE.tube}) { // joints of the formwork, water that came through them, dirt from tyres at the foot, soot under the crown of the old bore
      float gap = kind == 1 ? 7.62 : 6.1, jt = band(line(u.x, gap), -0.012, 0.012, wu), wet = exp(-line(u.x, gap) * 2.2) * smoothstep(0.45, 0.8, vnoise(vec2(floor(u.x / gap + 0.5) * 7.3, u.y * 0.5))), pan = kind == 0 ? band(line(u.y, 2.44), -0.006, 0.006, wv) : 0.0; shine = (0.84 + 0.26 * n1) * (1.0 - 0.55 * jt) * (1.0 - 0.18 * pan) * (1.0 - 0.32 * wet) * (1.0 - 0.18 * smoothstep(0.42, 0.85, streak)) * (1.0 - 0.45 * exp(-max(u.y - 0.1, 0.0) * 1.1) * (0.6 + 0.8 * n2)); if (kind == 1) shine *= mix(1.0, 0.42, smoothstep(-0.45, -0.95, N.y)); } // N.y: the ceiling looks down
    else shine = (0.90 + 0.20 * n1) * (1.0 - 0.38 * exp(-u.y * 5.0) * (0.5 + n2)) * (1.0 - 0.6 * band(line(u.x, 6.1), -0.006, 0.006, wu));
    N = normalize(N + (T * q.n.x + B * q.n.y) * near * 0.7); writeG(c * shine * hue, N, q.rough, 0.0, 0.0, light.y, light.x * mix(1.0, q.cav, near)); return; }
  Surf q = surf(${SURF.CONCRETE}, u, uX, uY); vec3 c = mix(vec3(1.0), q.col / vec3(0.40, 0.386, 0.357), near) * tone; float light = 1.0, rough = q.rough, ao = 1.0; vec2 tilt = q.n.xy * near * 0.7;
  if (k == ${MADE.barrier}) { light = (0.90 + 0.20 * n1) * (1.0 - 0.34 * drip(u.x, 0.95 - u.y, wu, 1.0)) * (1.0 - 0.10 * smoothstep(0.45, 0.8, streak)) * (1.0 - 0.38 * exp(-u.y * 5.0) * (0.5 + n2)); float jt = band(line(u.x, make == 2 ? 2.03 : 6.1), -0.006, 0.006, wu); light *= 1.0 - 0.6 * jt; if (hash12(vec2(floor(u.x / 6.1), seed)) > 0.86) light *= 0.86 + 0.10 * n2; } // some lengths are painted over in another grey
  else if (k == ${MADE.fascia}) { // outside: u.y is the height above the deck's edge
    light = (0.90 + 0.22 * n1) * (1.0 - 0.46 * drip(u.x, u.y > -0.02 ? 0.85 - u.y : 0.35 - u.y, wu, 2.0)) * (1.0 - 0.10 * smoothstep(0.45, 0.8, streak)); float jt = band(line(u.x, make == 2 ? 2.03 : 6.1), -0.007, 0.007, wu); light *= 1.0 - 0.55 * jt;
    if (make == 1) { float a = (fract(u.x / 1.83) - 0.5) * 1.83, inx = band(a, -0.72, 0.72, wu), iny = band(u.y, 0.06, 0.66, wv), hole = inx * iny, top = inx * band(u.y, 0.55, 0.66, wv), left = band(a, -0.72, -0.66, wu) * iny; light *= 1.0 - 0.10 * hole - 0.42 * top - 0.20 * left; } }
  else if (k == ${MADE.beam}) light = (0.88 + 0.22 * n1) * (1.0 - 0.30 * drip(u.x, u.y, wu, 3.0)) * (1.0 - 0.12 * smoothstep(0.45, 0.85, streak)) * (1.0 - 0.35 * band(line(u.x, 30.5), -0.01, 0.01, wu));
  else if (k == ${MADE.soffit}) { float bd = band(line(u.y, 1.22), -0.004, 0.004, wv), bx = band(line(u.x, 2.44), -0.004, 0.004, wu); light = (0.80 + 0.22 * n1) * (1.0 - 0.25 * max(bd, bx)); light *= 1.0 - 0.35 * smoothstep(0.62, 0.85, vnoise(u * vec2(0.19, 0.6) + 5.0)); if (vT.z == 1) { light *= 0.62; } else { float v = length(vec2((fract(u.x / 9.1) - 0.5) * 9.1, (fract(u.y / 3.0) - 0.5) * 3.0)); light *= 1.0 - 0.9 * band(v, -9.0, 0.055, max(wu, wv)); } } // vents of the hollow boxes
  else if (k == ${MADE.column}) { float bd = band(line(u.y, 2.44), -0.006, 0.006, wv); light = (0.89 + 0.22 * n1) * (1.0 - 0.26 * smoothstep(0.48, 0.88, streak)) * (1.0 - 0.30 * bd) * (1.0 - 0.28 * exp(-vUp * 1.6)); float old = hash12(vec2(seed, 3.0)), over = old > 0.45 ? smoothstep(-0.05, 0.05, 2.35 + 0.5 * old - u.y + 0.04 * n2) : 0.0; light *= mix(1.0, 1.16, over); } // grey paint over graffiti, as high as an arm reaches
  else if (k == ${MADE.wall}) { float row = floor(u.y / 0.203), bd = band(line(u.y, 0.203), -0.005, 0.005, wv), ed = band((0.5 - abs(fract(u.x / 0.406 + 0.5 * row) - 0.5)) * 0.406, -0.005, 0.005, wu), pier = band((0.5 - abs(fract(u.x / 4.88) - 0.5)) * 4.88, -9.0, 0.21, wu); light = 0.92 * (0.88 + 0.24 * n1) * (1.0 - 0.22 * max(bd, ed)) * (1.0 + 0.06 * pier) * (1.0 - 0.2 * smoothstep(0.5, 0.8, streak)); c *= vec3(1.08, 1.0, 0.88); }
  else if (k == ${MADE.walk}) { // a street's walk: slabs scored every three feet, some of them patched, dark spots of gum
    vec2 g = u / 0.914, id = floor(g), e = (0.5 - abs(fract(g) - 0.5)) * 0.914; float r = hash12(id + seed), ln = hash12(floor(u / 7.3 + 0.13)), jt = max(band(e.x, -0.0045, 0.0045, wu), band(e.y, -0.0045, 0.0045, wv)), rim = max(smoothstep(0.03, 0.0, e.x), smoothstep(0.03, 0.0, e.y)) * near; light = (0.90 + 0.14 * n1) * mix(0.90, 1.08, ln) * (r > 0.965 ? 1.16 : r < 0.03 ? 0.82 : 0.95 + 0.10 * r) * (1.0 - 0.50 * jt) * (1.0 - 0.10 * rim) * (1.0 - 0.12 * smoothstep(0.55, 0.85, n2)); c = mix(c, q.col * 0.92, 0.6);
    if (near > 0.0) { vec2 p = u * 2.3, i = floor(p); float h = hash12(i + 5.0), d = length(fract(p) - 0.3 - 0.4 * vec2(h, hash12(i + 11.0))) / 2.3; light *= 1.0 - 0.45 * near * step(0.62, h) * smoothstep(0.020, 0.014, d); } }
  else if (k == ${MADE.kerb}) { float jt = band(line(u.x, 3.05), -0.005, 0.005, wu); light = (0.84 + 0.20 * n1) * (1.0 - 0.5 * jt) * (1.0 - 0.30 * exp(-u.y * 14.0) * (0.6 + n2)) * (1.0 - 0.16 * smoothstep(0.5, 0.85, streak)); }
  else if (k == ${MADE.cap}) light = (0.88 + 0.22 * n1) * (1.0 - 0.34 * smoothstep(0.46, 0.88, streak));
  else if (k == ${MADE.hold}) { float jt = band(line(u.x, 7.32), -0.012, 0.012, wu), rib = band(line(u.y, 1.22), -0.005, 0.005, wv); if (plain) c *= vec3(0.350, 0.545, 0.500) * 1.04 / tone; light = (0.87 + 0.24 * n1) * (1.0 - 0.30 * smoothstep(0.46, 0.86, streak)) * (1.0 - 0.5 * jt) * (1.0 - 0.18 * rib); }
  else if (k == ${MADE.bank}) { // soil behind the walls, made of what the ground around it is made of (streets.js): lawn, bed or bare soil where a map of yards says so, otherwise what the photos tell
    vec2 p = vWorld.xz, o = u, gx = dFdx(p), gy = dFdy(p); /* o: the place just behind the strip */ float g = max(length(gx), length(gy)), m1 = vnoise(p * 0.6 + 3.0), m2 = vnoise(p * 2.9), m3 = vnoise(p * 9.0), f1 = fbm(p * 0.6), yt; int row = yardAt(o, ragged(p), yt), kind = row < 0 ? 0 : int(texelFetch(tPave, ivec2(3, row), 0).w + 0.5) >> 3, L = kind == 11 ? ${SURF.GRASS} : kind == 9 ? ${SURF.SOIL} : ${SURF.MULCH}; Surf m; vec3 mean;
    if (kind > 8 && kind < 12) { m = surf(L, p, gx, gy); mean = textureLod(tSurfA, vec3(0.5, 0.5, L), 10.0).rgb; c = texelFetch(tPave, ivec2(0, row), 0).rgb * yt * clamp(m.col / (mean * mean + 1e-3), 0.25, 2.5) * (0.79 + 0.42 * f1);
      if (kind == 11) c = mix(c * mix(vec3(1.10, 1.0, 0.84), vec3(0.90, 1.0, 1.05), m2), c * vec3(1.42, 1.10, 0.92), dryness(vnoise(p * 0.11 + 60.0), m1, m2) * 0.55); else c = mix(c, mix(vec3(0.030, 0.052, 0.016), vec3(0.052, 0.082, 0.024), m3) * (0.55 + 0.9 * lum(m.col) / lum(mean * mean + 1e-3)), coverAt(kind, m1, m2) * 0.85); }
    else { float w = max(g, 1.9); vec3 photo = earthy(aerialPhotoG(o, vec2(w, 0.0), vec2(0.0, w))); float lot = lum(photo); w = max(w, 7.0); vec3 wide = aerialPhotoG(o, vec2(w, 0.0), vec2(0.0, w)); float lw = lum(wide), brown = smoothstep(0.02, 0.20, (wide.b - wide.r) / (lw + 0.02)) * smoothstep(0.19, 0.08, lw); vec2 r = (o - uRoads.xy) / uRoads.zw; float soft = r.x > 0.0 && r.y > 0.0 && r.x < 1.0 && r.y < 1.0 ? textureLod(tSoft, r, 0.0).r * 255.0 : 90.0; if (soft + (m2 - 0.5) * 26.0 + (m3 - 0.5) * 14.0 > 190.0) L = ${SURF.GRASS};
      m = surf(L, p, gx, gy); mean = textureLod(tSurfA, vec3(0.5, 0.5, L), 10.0).rgb; float close = sat(1.4 - g * 16.0), want = mix(clamp(lot, 0.045, 0.16), 0.080, brown); photo = mix(photo, vec3(lot) * (L == ${SURF.GRASS} ? vec3(0.95, 1.08, 0.55) : vec3(1.14, 1.0, 0.76)), close * max(brown, 0.30)); c = photo * mix(1.0, want / max(lot, 0.01), close) * mix(vec3(1.0), clamp(m.col / (mean * mean + 1e-3), 0.3, 2.2) * (0.80 + 0.40 * f1), sat(1.25 - g * 9.0)); }
    rough = 0.95; q.cav = m.cav; tilt = m.n.xy * near * 0.8; }
  else if (k == ${MADE.paint}) { // the headwalls of the MacArthur Tunnel: turquoise, and beige and blue where somebody painted over what somebody had painted
    vec2 a = floor(u * vec2(0.42, 0.62) + seed), f = fract(u * vec2(0.42, 0.62) + seed); float h = hash12(a), g = hash12(a + 37.0), in_ = smoothstep(0.03, 0.05, min(min(f.x, 1.0 - f.x) / 0.42, min(f.y, 1.0 - f.y) / 0.62) - 0.12 * g) * step(0.62, h) * step(u.y, 3.4); vec3 sea = vec3(0.350, 0.545, 0.500), over = g < 0.4 ? vec3(0.50, 0.44, 0.33) : g < 0.75 ? vec3(0.20, 0.42, 0.50) : vec3(0.32, 0.55, 0.52); c *= ((vT.w & 3) == 1 ? vec3(0.62, 0.57, 0.45) : mix(sea, over, in_ * 0.9)) / tone; light = (0.86 + 0.26 * n1) * (1.0 - 0.30 * smoothstep(0.42, 0.85, streak)) * (1.0 - 0.25 * exp(-vUp * 1.4)); }
  else light = (0.84 + 0.28 * n1) * (1.0 - 0.25 * smoothstep(0.45, 0.8, streak)) * (1.0 - 0.25 * exp(-vUp * 2.0));
  c *= light; N = normalize(N + T * tilt.x + B * tilt.y); writeG(c, N, rough, 0.0, 0.0, 0.0, ao * mix(1.0, q.cav, near));
}`;
export function partMaterial(engine) { return gMaterial({ vert: VERT, frag: FRAG, uniforms: { ...naip, ...roads, ...paving, ...surfaces(engine) }, side: THREE.DoubleSide, name: 'freeway-parts' }); }
