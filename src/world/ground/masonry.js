// Everything of the streets that stands upright or is laid in steps: curbs, retaining walls, stairs. A shader of its own for the detailed area and the grown sheets alike, so that the big one for roadway, sidewalks and yards stays quick to build.
//   CURB  aG [along, 0…1 up, step, 0]                      sub: paint 0 none, 1 red, 2 yellow, 3 white, 4 blue, 5 green
//   WALL  aG [along, height above the foot, full height]    a low edge between two levels
//   KERB  the same, a wall somebody built                    sub 0…3 shades of cast concrete, 4 a pier in the bay, 8 + kind a lot's wall behind the sidewalk (WALLS); aT.z: which of its colours
//   STAIR aG [across, from the edge | up, tread | riser, paving + 1]   sub 0 concrete, 1 brick, 2 reddish, 3 wood, 4 granite; aT.z 0 tread, 1 riser, 2 cheek
import * as THREE from 'three';
import { gMaterial } from '../../engine/materials.js';
import { FREE_HOLE, freeHoles } from '../freeways/hole.js';
import { UNDER_ROOMS, underRooms } from '../interiors/under.js';
import { GROUND as M } from '../heights.js';
import { SURF, SURF_GLSL, surfaces } from '../surfaces.js';
import { WALLS } from './facts.js';
import { PAVED, paving } from './yards.card.js';

const K = Object.fromEntries(Object.entries(WALLS).map(([n, v]) => [n, v + 8]));
// House paint for stucco walls, as San Francisco wears it: much cream and grey, some tan, a little of everything else. Linear light.
const PAINTS = [[0.62, 0.57, 0.46], [0.70, 0.68, 0.62], [0.44, 0.44, 0.42], [0.53, 0.45, 0.33], [0.58, 0.51, 0.38], [0.66, 0.59, 0.41], [0.52, 0.38, 0.30], [0.34, 0.38, 0.40], [0.40, 0.43, 0.35], [0.17, 0.175, 0.18], [0.27, 0.21, 0.155], [0.74, 0.73, 0.70]];
const vec3 = v => `vec3(${v.map(q => q.toFixed(3)).join(', ')})`;

const FRAG = /* glsl */`
in vec4 vG; flat in vec4 vT; flat in float vAxis; ${SURF_GLSL}
uniform sampler2D tPave, tHole; uniform vec4 uHole; uniform float uGrown;
${FREE_HOLE}${UNDER_ROOMS}
const vec3 PAINT[${PAINTS.length}] = vec3[${PAINTS.length}](${PAINTS.map(vec3).join(', ')});
void main() {
  int m = int(vT.x + 0.5), sub = int(vT.y + 0.5); vec2 p = vWorld.xz; bool gone = underRoom(p);
  if (uGrown > 0.5) { gone = gone || freeHole(p); vec2 q = (p - uHole.xy) / uHole.zw; if (q.x > 0.0 && q.y > 0.0 && q.x < 1.0 && q.y < 1.0 && textureLod(tHole, q, 0.0).r > 0.5) gone = true; }
  if (gone) discard;
  vec3 N = normalize(vN), wX = dFdx(vWorld), wY = dFdy(vWorld); if (!gl_FrontFacing) N = -N; vec4 gX = dFdx(vG), gY = dFdy(vG); float px = max(length(wX), length(wY)), near = sat(1.3 - px * 14.0);
  bool curb = m == ${M.CURB}, stair = m == ${M.STAIR}, up = stair ? vT.z > 0.5 : curb || N.y < 0.6; int kind = m == ${M.KERB} ? sub : 0; bool brick = stair && sub == 1 || up && kind == ${K.BRICK};
  int L = ${SURF.CONCRETE}; vec2 uv = p, uX = wX.xz, uY = wY.xz; float fs = stair ? 1.3 : 0.8, al = vG.x; if (up) { uv = vG.xy; uX = gX.xy; uY = gY.xy; }
  if (curb) { uv.y += vWorld.y * 1.3; uX.y += wX.y * 1.3; uY.y += wY.y * 1.3; }
  float style = hash12(floor(p / 9.0)); if (kind == ${K.STUCCO} || m == ${M.WALL} && style > 0.45) L = ${SURF.STUCCO};

  // what is laid stone by stone: bricks in running bond, rough stone in courses, concrete blocks. pd: how far it is to the joint, r1 and r2: numbers of the stone
  vec2 sz = brick ? vec2(0.203, stair ? up ? 0.075 : 0.102 : 0.0675) : kind == ${K.STONE} ? vec2(0.42, 0.225) : vec2(0.406, 0.203), pd = vec2(1.0), pf = vec2(0.0); float r1 = 0.5, r2 = 0.5; bool laid = brick || up && (kind == ${K.STONE} || kind == ${K.BLOCK});
  if (laid) { vec2 q = vG.xy / sz; float tone = stair ? vT.w : vT.z, row = floor(q.y); q.x += mod(row, 2.0) * 0.5 + (hash12(vec2(row, tone)) - 0.5) * (kind == ${K.STONE} ? 0.8 : 0.09);
    float id = floor(q.x), f = q.x - id, a = 0.0, b = 1.0; if (kind == ${K.STONE}) { a = 0.55 * hash12(vec2(id, row + tone)); if (f < a) { id -= 1.0; f += 1.0; b = 1.0 + a; a = 0.55 * hash12(vec2(id, row + tone)); } else b = 1.0 + 0.55 * hash12(vec2(id + 1.0, row + tone)); }
    float y = fract(q.y); pf = vec2((f - a) / (b - a), y) - 0.5; pd = vec2(min(f - a, b - f), min(y, 1.0 - y)) * sz; r1 = hash12(vec2(id, row) + tone * 0.37); r2 = hash12(vec2(id, row) * 1.7 + 9.1 + tone); L = brick ? ${SURF.CLAY} : ${SURF.CONCRETE}; uv = vG.xy + r1 * 5.0; fs = 0.5; }

  Surf s = surf(L, uv, uX, uY); float f1 = fbm(p * fs + vec2(vWorld.y * 0.7 * float(up)) + vT.w * 0.3 * float(stair)), n2 = vnoise(p * 2.9), n3 = vnoise(p * 9.0), rough = s.rough, cav = s.cav; vec3 c = s.col, nn = vec3(s.n.xy, 0.0);
  float joint = 0.0; if (laid) { float w = kind == ${K.STONE} ? 0.011 : 0.005, e = min(pd.x, pd.y); joint = band(e, -1.0, w, px); vec2 lean = -sign(pf) * smoothstep(w + 0.007, w * 0.6, pd) * near; nn.xy = mix(nn.xy, nn.xy * 0.6 + lean * 0.55, near); cav *= 1.0 - 0.5 * joint * near; }

  if (curb) {
    // vG.y runs round it: 0 the foot, 5 cm down in the gutter, 0.85 the edge of the face, 0.95 the nose, 1 where the sidewalk begins. back: metres behind the nose, rise: metres above the gutter.
    float back = sat((vG.y - 0.95) / 0.05) * 0.137, rise = min(vG.y / 0.85, 1.0) * (vG.z + 0.03) - 0.05, a1 = vnoise(vec2(al * 0.7, 3.0)); bool lies = vG.y > 0.95; vec2 q = vec2(al, rise + sat((vG.y - 0.85) * 10.0) * 0.035 + back) /* on round the nose without a break, or the grain hangs there in pleats */; float a2 = vnoise(q * vec2(6.0, 9.0)), a3 = vnoise(q * vec2(33.0, 47.0)), rub = vnoise(vec2(al * 3.1, rise * 95.0 + 7.0)), wa = abs(gX.x) + abs(gY.x) + 1e-5, nose = lies ? smoothstep(0.022, 0.004, back) : smoothstep(0.030, 0.006, vG.z - rise);
    // In the old city many streets have kept their curbs of granite: shorter pieces, grey and speckled, smooth where a century of heels has passed.
    bool granite = vWorld.x > -1900.0 && vWorld.z < 4700.0 && vnoise(p * 0.0055 + 70.0) + 0.10 * hash12(vec2(floor(al / 2.1), 8.0)) > 0.66; float len = granite ? 2.10 : 3.05, piece = hash12(vec2(floor(al / len + 0.5), 5.0)), j = abs(al / len - floor(al / len + 0.5)) * len;
    c *= (granite ? vec3(0.66, 0.665, 0.68) * (0.90 + 0.20 * piece) * mix(1.0, 0.62 + 0.76 * vnoise(q * 260.0), sat(1.5 - px * 300.0)) : vec3(0.84, 0.82, 0.77) * (0.90 + 0.16 * piece)) * (0.80 + 0.24 * a1) * (0.90 + 0.20 * a2) * (1.0 + 0.12 * nose);
    if (sub > 0) { vec3 pc = sub == 1 ? vec3(0.30, 0.040, 0.030) : sub == 2 ? vec3(0.60, 0.37, 0.035) : sub == 3 ? vec3(0.58, 0.58, 0.55) : sub == 5 ? vec3(0.035, 0.19, 0.06) : vec3(0.03, 0.09, 0.29); float left = 0.46 * a2 + 0.34 * a3 + 0.20 * a1 + 0.20 * (piece - 0.5) - 0.17 * nose - (lies ? 0.0 : 0.16 * smoothstep(0.52, 0.80, rub)); c = mix(c, pc * (0.74 + 0.30 * a2 + 0.12 * a3) + 0.012 * n2, smoothstep(0.235, 0.275, left) * 0.95); rough -= 0.10 * smoothstep(0.235, 0.275, left); } /* it flakes off at the nose and where tyres rub along the face */
    c *= 1.0 - 0.40 * smoothstep(0.50, 0.92, rub + 0.34 * (a3 - 0.5)) * smoothstep(0.38, 0.66, vnoise(vec2(al * 0.43, 21.0))) * (lies ? 0.0 : smoothstep(0.02, 0.05, rise)) /* black of tyres, here and there, and only on what stands out of the rough face */; c *= 1.0 - 0.62 * band(j, -1.0, granite ? 0.0055 : 0.0040, wa); c *= 1.0 - 0.20 * smoothstep(0.35, 0.8, n2) * (lies ? 0.5 : 1.0);
    c = mix(c, vec3(0.066, 0.057, 0.045), lies ? 0.55 * smoothstep(0.122, 0.137, back) : 0.78 * smoothstep(0.050, 0.004, rise + 0.030 * (n3 - 0.5)));
  } else if (stair) {
    if (sub == 1) c *= mix(vec3(0.206, 0.099, 0.073), vec3(0.150, 0.093, 0.079), r1) * (0.87 + 0.26 * r2) * 2.0 * (0.80 + 0.42 * f1);
    else if (vG.w > 0.5) c = texelFetch(tPave, ivec2(0, int(vG.w + 0.5) - 1 + ${PAVED}), 0).rgb * (c / vec3(0.3978, 0.3831, 0.3539)) * (0.80 + 0.4 * f1);
    else { c *= (sub == 2 ? vec3(0.60, 0.40, 0.37) : sub == 3 ? vec3(0.42, 0.33, 0.25) : sub == 4 ? vec3(0.92, 0.94, 0.98) : vec3(0.78)) * (0.75 + 0.4 * f1); if (sub == 4) c *= mix(1.0, (0.76 + 0.60 * vnoise(uv * 230.0)) * (1.0 - 0.62 * smoothstep(0.64, 0.78, vnoise(uv * 410.0 + 7.0))), sat(1.5 - px * 240.0)); }
    if (sub == 1) c = mix(c, mix(vec3(0.232, 0.205, 0.172), vec3(0.074, 0.064, 0.051), smoothstep(0.28, 0.72, n2)), joint * 0.85);
    if (vT.z < 0.5) { c *= (1.0 + (sub == 1 ? -0.14 : 0.18) * smoothstep(0.035, 0.0, vG.z - vG.y)) * (0.72 + 0.28 * smoothstep(0.0, 0.12, vG.y)); if (sub == 1) nn = vec3(0.0); } else if (vT.z < 1.5) { float edge = 1.0 - smoothstep(0.008, 0.024, vG.z - vG.y); c *= 0.84 * (0.58 + 0.42 * smoothstep(0.0, 0.075, vG.y)) * (1.0 + 0.34 * edge); } /* dirt and shade in the corner at its foot, a worn nose at its top: seen from below a flight is nothing but risers */
  } else {
    // Walls that have stood outside for decades: sections of poured concrete differ a little in tone, rain has drawn dark runs from the top edge, soil splashes the foot, lichen dulls the level parts.
    bool poured = m == ${M.KERB}; float H = poured ? vG.z : 9.0, down = H - vG.y, part = floor(al / 2.4), broad = vnoise(vec2(al * 0.55, vG.y * 0.8 + 3.0)), seams = 0.62; int v = int(vT.z + 0.5);
    if (kind == ${K.STUCCO}) { c = c / 0.4969 * PAINT[v % ${PAINTS.length}] * (0.86 + 0.16 * f1 + 0.08 * broad); seams = 0.0; float worn = smoothstep(0.60, 0.74, vnoise(vec2(al * 1.7, vG.y * 2.3) + float(v)) * 0.7 + 0.3 * n3) * smoothstep(0.55, 0.0, vG.y); c = mix(c, vec3(0.30, 0.285, 0.26), worn * 0.7); }
    else if (brick) { vec3 clay = v % 5 == 4 ? vec3(0.60, 0.575, 0.52) : v % 5 == 3 ? mix(vec3(0.115, 0.048, 0.037), vec3(0.19, 0.075, 0.052), r1) : mix(vec3(0.20, 0.070, 0.045), vec3(0.34, 0.150, 0.095), r1); c = c / 0.4762 * clay * (0.74 + 0.5 * r2) * (0.88 + 0.2 * broad); c = mix(c, (v % 5 == 4 ? clay * 0.86 : vec3(0.34, 0.32, 0.285)) * (0.8 + 0.3 * f1), joint * 0.85); seams = 0.0; }
    else if (laid && kind == ${K.STONE}) { vec3 rock = v % 3 == 0 ? mix(vec3(0.095, 0.093, 0.090), vec3(0.20, 0.195, 0.185), r1) : v % 3 == 1 ? mix(vec3(0.24, 0.195, 0.135), vec3(0.44, 0.375, 0.275), r1) : mix(vec3(0.17, 0.175, 0.155), vec3(0.33, 0.315, 0.27), r1); c = c / 0.379 * rock * (0.72 + 0.55 * r2) * (0.78 + 0.45 * vnoise(vG.xy * 13.0 + r1 * 40.0)); nn.xy += (vec2(vnoise(vG.xy * 9.0 + r2 * 30.0), vnoise(vG.xy * 9.0 + 17.0 + r2 * 30.0)) - 0.5) * 0.7; c = mix(c, vec3(0.33, 0.31, 0.275) * (0.8 + 0.3 * f1), joint * 0.8); seams = 0.0; }
    else if (laid) { c *= mix(vec3(0.86, 0.84, 0.79), vec3(1.0, 0.96, 0.88), r1) * (0.80 + 0.2 * f1 + 0.10 * broad); c *= 1.0 - 0.36 * joint; seams = 0.0; }
    else c *= (poured ? (sub == 1 ? vec3(0.66, 0.615, 0.545) : sub == 2 ? vec3(0.84, 0.80, 0.72) : sub == 3 ? mix(vec3(0.70, 0.680, 0.630), vec3(0.545, 0.550, 0.545), vT.w) : v % 3 == 1 ? vec3(0.70, 0.675, 0.625) : v % 3 == 2 ? vec3(0.60, 0.555, 0.480) : vec3(0.80, 0.765, 0.69)) * (0.93 + 0.14 * hash12(vec2(part, 3.0))) : L == ${SURF.CONCRETE} ? vec3(0.76, 0.735, 0.68) : mix(vec3(1.25, 1.18, 1.02), vec3(0.82, 0.80, 0.76), fract(style * 17.0))) * (0.80 + 0.24 * f1 + 0.12 * broad);
    if (up && kind == ${K.BOARDS}) { float bd = vG.y / 0.142, rb = hash12(vec2(floor(bd), part)), e = (0.5 - abs(fract(bd) - 0.5)) * 0.142; c *= (0.86 + 0.24 * rb) * (1.0 - 0.45 * band(e, -1.0, 0.004, px)); nn.y += (fract(bd) - 0.5) * 0.22 * near; }
    if (up) {
      float run = smoothstep(0.52, 0.86, vnoise(vec2(al * 6.5, 2.0)) * 0.72 + 0.28 * vnoise(vec2(al * 21.0, vG.y * 2.5))), len = 0.10 + 0.55 * vnoise(vec2(al * 2.3, 9.0)); if (poured) c *= 1.0 - 0.40 * run * smoothstep(len, 0.0, down) - 0.16 * smoothstep(0.07, 0.0, down); else c *= 1.0 - 0.18 * run;
      c = mix(c, vec3(0.085, 0.074, 0.056), smoothstep(poured ? 0.13 : 0.22, 0.0, vG.y + 0.05 * (n3 - 0.5)) * 0.5); if (poured) c *= 1.0 - seams * band((0.5 - abs(fract(al / 2.4) - 0.5)) * 2.4, 0.0, 0.0065, px);
      if (poured && sub == 4) { /* a pier: under the beam of the deck stand its piles, dark below high water, and between them it is night */ float pile = band(abs(fract(al / 3.4) - 0.5) * 3.4, -0.22, 0.22, px), under = band(down, 0.78, 99.0, px); c = mix(c, mix(vec3(0.010, 0.012, 0.012), mix(vec3(0.040, 0.043, 0.032), vec3(0.21, 0.19, 0.16), smoothstep(1.5, 2.4, vWorld.y)), pile), under); } }
    else c = mix(c, vec3(0.115, 0.108, 0.078), 0.42 * smoothstep(0.42, 0.78, 0.6 * n2 + 0.4 * n3)); }
  vec3 d3 = vec3(nn.x, 0.0, nn.y); if (up) { vec3 T = normalize(cross(vec3(0, 1, 0), vec3(N.x, 0.0, N.z) + vec3(1e-4, 0, 0))); d3 = T * nn.x + vec3(0, 1, 0) * nn.y * (1.0 - N.y); }
  writeG(max(c, vec3(0.002)), normalize(N + d3 * 0.9 * near), sat(rough + 0.06 * (1.0 - near)), 0.0, 0.0, 0.0, mix(1.0, cav, 0.35 + 0.65 * near));
}`;

const none = new THREE.DataTexture(new Uint8Array(1), 1, 1, THREE.RedFormat); none.needsUpdate = true;
// holes: tHole and uHole of the terrain, for the grown sheets.
export function masonry(engine, holes = null) {
  return gMaterial({ name: 'masonry', side: THREE.DoubleSide, uniforms: { ...surfaces(engine), ...freeHoles, ...underRooms, ...paving, ...(holes ?? { tHole: { value: none }, uHole: { value: new THREE.Vector4(0, 0, 1, 1) } }), uGrown: { value: holes ? 1 : 0 } }, frag: FRAG,
    vert: /* glsl */`
    in vec3 position; in vec4 normal; in vec4 aG; in vec4 aT;
    #ifndef SHADOW
    out vec4 vG; flat out vec4 vT; flat out float vAxis;
    #else
    out vec2 vQ;
    #endif
    void main() {
    #ifndef SHADOW
      vG = aG; vT = aT; vAxis = normal.w;
    #else
      vQ = position.xz;
    #endif
      emit(position, position, normalize(normal.xyz)); }`,
    shadowFrag: `uniform float uGrown; ${FREE_HOLE}in vec2 vQ; out vec4 o; void main() { if (uGrown > 0.5 && freeHole(vQ)) discard; o = vec4(1.0); }` });
}
