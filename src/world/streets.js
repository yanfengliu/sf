import * as THREE from 'three';
import { gMaterial, FLAG } from '../engine/materials.js';
import { Tiles, release, softened } from '../engine/batch.js';
import { drafts } from '../engine/drafts.js';
import { GROUND as M } from './heights.js';
import { NAIP, naip, roads } from './city.js';
import { SURF, SURF_GLSL, surfaces } from './surfaces.js';
import { FREE_HOLE } from './freeways/hole.js';
import { YARD, paving } from './ground/yards.card.js'; import { LAWN, SWARD } from './ground/lawn.js'; import { SLOPES, LINED, DRIVEN, FILLED } from './ground/road.js'; import { SLABS } from './ground/walk.js';
import { UNDER_ROOMS, underRooms } from './interiors/under.js'; import { masonry } from './ground/masonry.js';

// Ground of the detailed area: one material, in pieces of 64 m that are drawn together.
export const hydeLine = { tHyde: { value: null }, uHyde: { value: new THREE.Vector3(-640, 1140, 256) }, tTone: { value: null }, tGRoad: { value: null }, tGWalk: { value: null }, tGKind: { value: null } }; // tTone: how light each block's asphalt is, tools/bake/tone.mjs; tG…: brightness and material every 0.25 m of the detailed area, tools/bake/ground.mjs

const ROAD = `m == ${M.ASPHALT} || m == ${M.PAINT} || m == ${M.PATCH}`, PAVER = `m == ${M.BRICK} || (m == ${M.WALK} && sub == 2)`, KINDS = `bool road = ${ROAD}, paver = ${PAVER};`;
// On a first visit two shaders share the ground. LITE 1 draws the roadways and LITE 2 everything else.
// Both can be ready in a fraction of the time needed to compile the whole shader (engine/drafts.js).
const HALVES = `
#ifdef LITE
  if ((${ROAD}) != (LITE == 1)) discard; const bool road = LITE == 1; bool paver = !road && (${PAVER});
#else
  ${KINDS}
#endif
 `;
const FRAG = /* glsl */`
in vec4 vG; in float vCut; flat in vec4 vT; ${NAIP} ${SURF_GLSL}
uniform sampler2D tHyde, tTone, tGRoad, tGWalk, tGKind; uniform vec3 uHyde;
${SLOPES}#ifdef GROWN
flat in float vAxis; float TC, TS; vec3 ACROSS, ALONG; // every street has its own direction
#define STREETN(n) (ACROSS * (n).x + ALONG * (n).y)
#define TILT tilt
#define PAVE0 vec3(0.50, 0.503, 0.505)
#define PAVE1 vec3(0.88, 0.886, 0.89)
uniform sampler2D tSoft, tHole; uniform vec4 uRoads, uHole;
${FREE_HOLE}${YARD}${LAWN}${SWARD}#else
const float TC = 0.986564, TS = 0.163374; // the hill's street grid is turned 9.4 degrees
#define STREETN(n) gridN(n)
#define TILT near
#define PAVE0 vec3(0.46, 0.448, 0.428)
#define PAVE1 vec3(0.86, 0.85, 0.825)
#endif
${UNDER_ROOMS}
vec2 toGrid(vec2 p) { return vec2(p.x * TC - p.y * TS, p.x * TS + p.y * TC); }
vec3 gridN(vec2 n) { return vec3(n.x * TC + n.y * TS, 0.0, -n.x * TS + n.y * TC); }
float sq(float x) { return x * x; }
// Sideways distance from the line midway between the two Hyde Street tracks.
float hydeLat(vec2 g) { float s = (g.y - uHyde.x) / uHyde.y; return s < 0.0 || s > 1.0 ? 99.0 : g.x - textureLod(tHyde, vec2(s, 0.5), 0.0).r; }
vec4 cell2(vec2 p) { vec2 i = floor(p), f = fract(p); vec4 r = vec4(9.0, 9.0, 0.0, 0.0); for (int y = -1; y <= 1; y++) for (int x = -1; x <= 1; x++) { vec2 o = vec2(x, y), h = chanced(i + o), q = o + h - f; float d = dot(q, q); if (d < r.x) { r.y = r.x; r.x = d; r.zw = h; } else if (d < r.y) r.y = d; } r.xy = sqrt(r.xy); return r; }

// Compile time matters: the Windows shader compiler copies a function at every call. So each material first picks its surface and settings,
// then the heavy functions (surf, fbm, cell2) run once, then the material finishes the look. Screen derivatives are taken once, up front.
vec2 kinks(vec2 p) { vec2 i = floor(p), f = p - i; vec4 a = texelFetch(tNoise, ivec2(i) & 255, 0), b = texelFetch(tNoise, ivec2(i + vec2(77.0, 131.0)) & 255, 0), m = mix(vec4(a.xz, b.xz), vec4(a.yw, b.yw), f.x); return mix(m.xz, m.yw, f.y); } // bends sharply, unlike vnoise
vec2 seam(vec2 p) { vec2 i = floor(p), f = fract(p), A = vec2(9.0), B = vec2(9.0), w = i; float a = 99.0, b = 99.0; for (int y = -1; y <= 1; y++) for (int x = -1; x <= 1; x++) { vec2 g = vec2(x, y), r = g + chanced(i + g) - f; float d = dot(r, r); if (d < a) { b = a; B = A; a = d; A = r; w = i + g; } else if (d < b) { b = d; B = r; } } return vec2(dot(0.5 * (A + B), normalize(B - A)), hash12(w + 3.7)); } // distance to the line halfway between the two nearest points, and a number for the nearest one
void main() {
  int m = int(vT.x + 0.5), sub = int(vT.y + 0.5); bool gone = underRoom(vWorld.xz); /* rooms below the ground (interiors/under.js) */
#ifdef GROWN
  int game = m == ${M.LOT} && sub > 1 ? sub : 0; // a court: ground/tennis.js
  if (game > 0) sub = vT.z > 0.5 ? 1 : 0;
  bool poured = sub > 15; sub &= 15; { float w = m == ${M.PAINT} || m == ${M.PATCH} ? 0.0 : vAxis; w = 0.164113 + w * 0.785398; TC = cos(w); TS = sin(w); }
  float pit = 9.0; if (m == ${M.SOIL} && sub == 2) { vec2 o = abs(vG.xy) - vec2(vT.z / 200.0, vG.w); pit = length(max(o, 0.0)) + min(max(o.x, o.y), 0.0) + 0.05 * (vnoise(vWorld.xz * 9.0) - 0.5); if (pit > 0.0) { m = ${M.WALK}; sub = 3; } } // round the pit of a tree lies the sidewalk, with what falls from the tree
  gone = gone || freeHole(vWorld.xz); { vec2 q = (vWorld.xz - uHole.xy) / uHole.zw; if (q.x > 0.0 && q.y > 0.0 && q.x < 1.0 && q.y < 1.0 && textureLod(tHole, q, 0.0).r > 0.5) gone = true; } // the wharf models bring their own ground
#endif
  if (gone) discard;
  vec3 N = normalize(vN); if (!gl_FrontFacing) N = -N;
#ifdef GROWN
  bool pave = m == ${M.PAVE}, yard = false, parking = false; vec4 P0, P1, P2, P3, P4, P5, Q, QX, QY, QF; float yt = 1.0; if (pave) { int r = int(vT.z + 0.5) + 256 * int(vT.w + 0.5) + PAVE_HAND; P0 = texelFetch(tPave, ivec2(0, r), 0); P1 = texelFetch(tPave, ivec2(1, r), 0); P2 = texelFetch(tPave, ivec2(2, r), 0); P3 = texelFetch(tPave, ivec2(3, r), 0); P4 = texelFetch(tPave, ivec2(4, r), 0); P5 = texelFetch(tPave, ivec2(5, r), 0); }
#endif
  vec2 p = vWorld.xz, g = toGrid(p), pX = dFdx(p), pY = dFdy(p), qX = toGrid(pX), qY = toGrid(pY), qW = abs(qX) + abs(qY); vec4 gX = dFdx(vG), gY = dFdy(vG), gF = abs(gX) + abs(gY) + 1e-5; float yX = dFdx(vWorld.y), yY = dFdy(vWorld.y), px = max(length(pX), length(pY)), near = sat(1.3 - px * 14.0);
  float n1 = vnoise(p * 0.6 + 3.0), n2 = vnoise(p * 2.9), n3 = vnoise(p * 9.0), n4 = vnoise(p * 38.0);

#ifdef GROWN
  Q = vG; QX = gX; QY = gY; QF = gF; int lies = -1; vec2 wob = vec2(0.0); float tilt = near; /* the look of a yard here, how ragged its edge is, and how much of the relief a pixel still shows */
  bool steep = false; if (m == ${M.LOT}) { wob = vec2(n2 - 0.5, vnoise(p * 2.9 + 31.0) - 0.5) * 0.9 + vec2(n3 - 0.5, n4 - 0.5) * (0.5 + 0.9 * near); int r = sub == 1 ? yardRow(p, int(vT.z + 0.5), yt) : yardAt(p, wob, yt); if (r >= 0) { if (sub != 1) lies = r; yard = pave = true; if (banked(r, p, N.y)) { steep = true; r |= 255; yt = 1.0; }
    P0 = texelFetch(tPave, ivec2(0, r), 0); P1 = texelFetch(tPave, ivec2(1, r), 0); P2 = texelFetch(tPave, ivec2(2, r), 0); P3 = texelFetch(tPave, ivec2(3, r), 0); P4 = texelFetch(tPave, ivec2(4, r), 0); P5 = texelFetch(tPave, ivec2(5, r), 0);
    vec2 u = vec2(cos(P5.w), sin(P5.w)); mat2 R = mat2(u.x, -u.y, u.y, u.x); Q.xy = R * p; QX.xy = R * pX; QY.xy = R * pY; QF.xy = abs(QX.xy) + abs(QY.xy) + 1e-5;
    if (int(P3.w + 0.5) >> 3 == 6) { parking = true; yard = pave = false; m = ${M.ASPHALT}; sub = 0; } /* asphalt is the same stuff as on the streets */ } }
#endif
  int L = ${SURF.CONCRETE}, frm = 1; vec2 uv = g, uX = qX, uY = qY; float fs = 0.8, spotK = 2.6, crk = 0.0, cell = 2.3, cw = 0.0045; // frm: 0 world axes, 1 grid axes, 2 upright face
  ${KINDS} vec3 photo = vec3(0.3); float green = 0.0, brown = 0.0, lot = 0.3;
  // What the laser survey saw here: how much light the ground returns, and what it is made of.
#ifdef GROWN
  const bool inG = false; const vec2 kinds = vec2(0.0); float refl = 0.27, vup = normalize(uCam - vWorld).y, street = m == ${M.PAINT} || m == ${M.PATCH} ? 1.0 + vAxis : vCut / 128.0; bool mono = road && poured; const bool planted = false; if (parking) street = lum(P0.rgb) * yt / 0.128;
#else
  const vec2 GS = vec2(590.0, 560.0); vec2 gq = (p + vec2(230.0, 360.0)) / GS, gu = vec2(gq.x, 1.0 - gq.y), gux = vec2(pX.x, -pX.y) / GS, guy = vec2(pY.x, -pY.y) / GS; bool inG = gq.x > 0.0 && gq.y > 0.0 && gq.x < 1.0 && gq.y < 1.0;
  vec2 kinds = inG ? textureGrad(tGKind, gu, gux, guy).rg : vec2(0.0); float refl = sq(road ? textureGrad(tGRoad, gu, gux, guy).r : textureGrad(tGWalk, gu, gux, guy).r), vup = normalize(uCam - vWorld).y;
  bool mono = road && kinds.r > 0.5, planted = (m == ${M.WALK} && sub != 2 || m == ${M.LOT}) && (kinds.g > (m == ${M.WALK} ? 0.46 : 0.25) || inG && m == ${M.LOT} && N.y < 0.80); // mono: a concrete roadway. Nobody pours a slab on a steep bank: those are earth and plants
#endif
  // ---- set-up
  float ahead = 99.0 /* metres to the next junction */, lat = 99.0, al = g.y, dc = 9.0, jn = 1.0, ax = 9.0, a = 9.0, wl = qW.y, ws = qW.x, rag = 0.0; int zone = 0;
  if (road) {
    if (m == ${M.ASPHALT}) { lat = vG.x; al = vG.y; dc = vG.z; jn = vG.w; ws = gF.x; wl = gF.y; }
#ifdef GROWN
    if (m == ${M.ASPHALT}) { ahead = (1.0 - jn) * 24.0; jn = smoothstep(6.0, 0.0, ahead); } if (parking) { lat = 99.0; al = Q.y; dc = 9.0; jn = 1.0; ws = QF.x; wl = QF.y; }
    ACROSS = vec3(TC, 0, -TS); if (m != ${M.ASPHALT} || lat < 90.0) { float det = pX.x * pY.y - pX.y * pY.x; vec2 a2 = vec2(gX.x * pY.y - gY.x * pX.y, gY.x * pX.x - gX.x * pY.x) * sign(det); if (dot(a2, a2) > 1e-12) ACROSS = vec3(normalize(a2), 0.0).xzy; } ALONG = vec3(-ACROSS.z, 0, ACROSS.x);
    bool hyde = m == ${M.ASPHALT} && (sub == 1 || sub == 3 && lat > 0.0);
#else
    else lat = hydeLat(g);
    bool hyde = m == ${M.ASPHALT} ? sub == 1 : abs(lat) < 3.0;
#endif
    if (m == ${M.PAINT} && vG.w > 100.0) jn = 0.0; fs = 0.085;
    if (hyde && abs(lat) < 2.7) { a = abs(lat) - 1.525; ax = abs(a); float sd = sign(lat) * 9.0 + sign(a) * 3.0; rag = mono ? 0.0 : 0.050 * (vnoise(vec2(al * 1.3, sd)) - 0.55) + 0.044 * (kinks(vec2(al * 6.5, sd)).x - 0.5) + 0.020 * (kinks(vec2(al * 29.0, sd)).x - 0.5); /* the asphalt has crumbled along the slab, or creeps over it */ zone = ax < 0.80 + rag ? 2 : a < 0.0 && jn < 0.55 && !inG && sub != 3 ? 1 : 0; }
    if (m == ${M.PATCH} && (ax < 0.80 + rag || sub < 4 && abs(lat) < 2.42)) discard; if (m == ${M.PAINT} && (ax < (sub == 5 ? 0.011 : 0.112) || abs(ax - (sub == 5 ? 0.511 : 0.545)) < (sub == 5 ? 0.024 : 0.066))) discard;
    if (zone == 0) { L = ${SURF.ASPHALT}; uv = m == ${M.PATCH} ? p + vT.w * 3.0 : p; uX = pX; uY = pY; frm = 0; spotK = 1.7;
      // Tight nets of cracks where the asphalt is tired. What runs along or across the street is in ground/road.js.
      float net = vnoise(p * 0.21 + 5.0); cell = 0.30; cw = 0.0030; crk = 0.85 * smoothstep(0.64, 0.74, net); if (inG && refl < 0.085) crk = 0.0; if (m != ${M.PATCH} && (inG || mono ? mono : sub == 2 && m == ${M.ASPHALT})) { L = mono ? ${SURF.SLAB} : ${SURF.CONCRETE}; crk = mono ? 0.0 : 0.75 * smoothstep(0.50, 0.64, vnoise(p * 0.09 + 41.0)); cell = 3.1; cw = 0.0045; fs = 0.4; if (m == ${M.ASPHALT}) { uv = vec2(lat > 90.0 ? g.x : lat, al); uX = lat > 90.0 ? qX : gX.xy; uY = lat > 90.0 ? qY : gY.xy; } else { uv = g; uX = qX; uY = qY; } } if (m == ${M.PATCH}) crk = 0.0; if (m == ${M.PAINT}) { crk = 0.0; float cz = smoothstep(0.36, 0.56, vnoise(p * 0.27 + 31.0)); if (cz > 0.0) { cell = 0.21; cw = 0.0042; crk = cz; } } }
    else { uv = vec2(lat, al); if (m == ${M.ASPHALT}) { uX = gX.xy; uY = gY.xy; } L = zone == 1 ? ${SURF.SLAB} : ${SURF.TRACK}; fs = 0.4; cell = 1.9; cw = 0.005; crk = zone == 1 ? smoothstep(0.4, 0.6, n1) : 0.55 * smoothstep(0.5, 0.7, n1); }
  } else if (planted) { photo = aerialPhotoG(p, vec2(max(px, 1.0), 0.0), vec2(0.0, max(px, 1.0))); lot = lum(photo); green = (photo.g * 2.0 - photo.r - photo.b) / (lot + 0.05) + (n2 - 0.5) * 0.16 + (n3 - 0.5) * 0.12; L = kinds.g > 0.75 || green + (n1 - 0.5) * 0.12 > 0.05 ? ${SURF.GRASS} : ${SURF.MULCH}; uv = p; uX = pX; uY = pY; frm = 0; }
  else if (m == ${M.WALK}) { dc = sub == 3 ? vG.z + vG.x : vG.z; fs = 0.7; crk = smoothstep(0.56, 0.68, vnoise(p * 0.19 + 23.0)); }
  else if (m == ${M.DRIVE}) crk = 0.8 * smoothstep(0.45, 0.6, vnoise(p * 0.3));
  else if (m == ${M.SOIL}) { L = sub == 1 ? ${SURF.SOIL} : ${SURF.MULCH}; uv = p; uX = pX; uY = pY; frm = 0; }
#ifdef GROWN
  else if (pave) { uv = Q.xy; uX = QX.xy; uY = QY.xy; L = int(P4.z + 0.5); frm = N.y < 0.6 && !yard ? 2 : 1; fs = 0.6; if (P3.x == 0.0 && L == ${SURF.ASPHALT} || L == ${SURF.CONCRETE} && P3.x > 1.2) crk = 0.8 * smoothstep(0.56, 0.68, vnoise(p * 0.19 + 23.0)); }
  // Yards and parks: how light and what colour, the aerial photo says; what it is made of, the infrared picture (lawn, soil or paving), so near and far always agree.
  else if (m == ${M.LOT}) { float w = max(px, 1.9); photo = earthy(aerialPhotoG(p, vec2(w, 0.0), vec2(0.0, w))); lot = lum(photo); w = max(w, 7.0); vec3 wide = aerialPhotoG(p, vec2(w, 0.0), vec2(0.0, w)); float lw = lum(wide); brown = smoothstep(0.02, 0.20, (wide.b - wide.r) / (lw + 0.02)) * smoothstep(0.19, 0.08, lw); /* blue and dark: a shadow in the photo */ vec2 q = (p - uRoads.xy) / uRoads.zw; float soft = q.x > 0.0 && q.y > 0.0 && q.x < 1.0 && q.y < 1.0 ? textureLod(tSoft, q, 0.0).r * 255.0 : 90.0; soft += (n2 - 0.5) * 26.0 + (n3 - 0.5) * 14.0; L = soft > 190.0 && N.y > 0.80 ? ${SURF.GRASS} : soft > 62.0 || N.y < 0.86 ? ${SURF.MULCH} : mix(lw, 0.27, brown) < 0.19 ? ${SURF.ASPHALT} : ${SURF.CONCRETE}; if (L != ${SURF.CONCRETE}) { uv = p; uX = pX; uY = pY; frm = 0; } } // nobody paves a steep bank
#endif
  else if (m == ${M.LOT}) { // yards: the aerial photo, blurred, only says what kind of ground this is; the colours are those of real lawn, earth and paving
    photo = aerialPhotoG(p, vec2(max(px, 1.0), 0.0), vec2(0.0, max(px, 1.0))); lot = lum(photo); float wob = (n2 - 0.5) * 0.16 + (n3 - 0.5) * 0.10, hi = max(photo.r, max(photo.g, photo.b)), lo = min(photo.r, min(photo.g, photo.b)); green = (photo.g * 2.0 - photo.r - photo.b) / (lot + 0.05) + wob; brown = lot - 0.17 - 0.35 * max(0.0, (hi - lo) / (hi + 0.03) - 0.25) + wob * 0.3;
    if (!inG) { if (green > 0.10 || lot < 0.045) L = ${SURF.GRASS}; else if (brown < 0.0) L = ${SURF.MULCH}; } if (L != ${SURF.CONCRETE}) { uv = p; uX = pX; uY = pY; frm = 0; } }
  else if (m == ${M.COVER}) { uv = vG.xy + vT.w; uX = gX.xy; uY = gY.xy; }
  // clay pavers, 20 x 10 cm in running bond: vG.x runs across the road, vG.y along it
  vec2 psz = vec2(0.203, 0.102), pf = vec2(0), pd = vec2(1); float pr = 0.0, pr2 = 0.0;
  if (paver) { float tone = m == ${M.BRICK} ? vT.y : vT.w; vec2 q = vG.xy / psz; float row = floor(q.y); q.x += mod(row, 2.0) * 0.5 + (hash12(vec2(row, tone)) - 0.5) * 0.09; vec2 id = vec2(floor(q.x), row); pf = fract(q) - 0.5; pd = (0.5 - abs(pf)) * psz; pr = hash12(id + tone * 0.37); pr2 = hash12(id * 1.7 + 9.1 + tone); L = ${SURF.CLAY}; uv = vG.xy + pr * 5.0; uX = gX.xy; uY = gY.xy; fs = 0.5; }

  // ---- shared heavy work
  Surf s = surf(L, uv, uX, uY); float f1 = fbm(p * fs), k = 0.0; vec4 spot = cell2(p * spotK);
  if (crk != 0.0 && px < 0.06) { // cracks wander, bend every hand's breadth and are ragged from stone to stone; here they are closed, there they have crumbled
    vec2 q = (abs(lat) < 90.0 && cell > 1.0 && L == ${SURF.ASPHALT} ? g * vec2(1.0, 0.34) : p) / cell; q += (vec2(vnoise(q * 3.1), vnoise(q * 3.1 + 19.0)) - 0.5) * (cell > 1.0 ? 0.5 : 0.12) + ((kinks(p * 9.0) - 0.5) * min(0.080, cell * 0.20) + (kinks(p * 41.0 + 5.0) - 0.5) * min(0.017, cell * 0.06)) / cell; /* bent more sharply than this the line would fold over itself and leave islands */
    float cv = cw * (0.25 + 1.5 * vnoise(p * 4.1 + 41.0)), d = seam(q).x * cell, pw = max(cv, px * 0.8); k = smoothstep(pw, pw * 0.3, d) * min(1.0, cv / pw); }
  bool lined = m == ${M.ASPHALT} && zone == 0, slabs = L != ${SURF.ASPHALT}; if (lined) k *= max(crk, 0.0);
#ifdef GROWN
  float aged = smoothstep(0.78, 1.04, street + 0.5 * (vnoise(p * 0.017 + 11.0) - 0.5)); // fresh asphalt is dark and has no cracks yet
#else
  float aged = inG ? smoothstep(0.075, 0.125, refl) : 0.8;
#endif
${LINED}

  vec3 c = s.col, nn = vec3(s.n.xy, 0.0); vec3 micro = road && L != ${SURF.ASPHALT} ? STREETN(s.n.xy) : vec3(s.n.x, 0.0, s.n.y); /* the relief of the stone as it lies on the ground */ float rough = s.rough, metal = 0.0, cav = s.cav, flag = 0.0, aux = 0.0;
  // ---- finish
  if (road) {
    if (zone == 0) {
      float ab = abs(lat);
#ifdef GROWN
      if (m == ${M.ASPHALT}) { float half2 = max(1.0, float(int(vT.w + 0.5) & 15)) * 1.65; ab = ab > half2 ? 9.0 : 1.65 + abs(mod(lat + half2, 3.3) - 1.65); } // every lane has its own two wheel tracks
      if (L == ${SURF.ASPHALT}) c *= mix(vec3(1.02, 1.0, 0.96), vec3(0.94, 0.98, 1.04), n1) * (0.99 + 0.34 * (f1 - 0.25)) * (0.97 + 0.06 * n1) * (lat < 90.0 ? 0.91 + 0.18 * mix(vnoise(vec2(lat * 1.1, al * 0.034)) * 0.65 + vnoise(vec2(lat * 4.3, al * 0.060)) * 0.35, 0.5, jn) : 1.0) /* what wears a street wears it lengthwise */ * (0.88 * mix(1.0, street, 0.55)) /* seen from an aeroplane one street is twice as light as the next, on the ground old asphalt reflects 10 to 14 parts in a hundred; city.js does the same from afar */ * roadView(vup);
      if (parking) { vec2 oc = floor(p / 2.6), oh = hash22(oc + 3.0); float od = length((fract(p / 2.6) - 0.2 - 0.6 * oh) * 2.6), big = fract(oh.y * 13.0), oil = smoothstep(0.13 + 0.38 * big * big, 0.03, od + (n3 - 0.5) * 0.26 + (n4 - 0.5) * 0.10) * step(0.965 - 0.36 * smoothstep(0.50, 0.78, vnoise(p * 0.057 + 5.0)), fract(oh.x * 17.0)); c *= (1.0 - 0.50 * oil * (0.3 + 0.7 * fract(oh.y * 7.0))) * (0.90 + 0.20 * vnoise(p * 0.23 + 9.0)); rough -= 0.10 * oil; } // oil where engines have stood: in a few corners of the lot, hardly any elsewhere
#else
      if (!inG) { if (L == ${SURF.ASPHALT}) c *= mix(vec3(1.02, 1.0, 0.96), vec3(0.94, 0.98, 1.04), n1) * (0.92 + 0.62 * (f1 - 0.25)) * (0.93 + 0.14 * n1); else c *= 0.60 * (0.7 + 0.6 * f1) * (0.95 + 0.1 * hash12(floor(g / vec2(3.6, 4.4)))); c *= texture(tTone, (p + vec2(420.0, 900.0)) / vec2(1040.0, 1320.0)).r * 1.992 * roadView(vup); }
      else if (L == ${SURF.ASPHALT}) { float fresh = smoothstep(0.10, 0.055, refl); c = mix(c / 0.1462, vec3(1.0), 0.35 * fresh) * refl * 0.87 * mix(roadView(vup), 0.92, fresh) * mix(vec3(0.985, 1.0, 1.04), vec3(0.94, 0.995, 1.09), n1) * (0.90 + 0.22 * f1); rough -= 0.06 * fresh; }
#endif
      else { // concrete roadway: poured in panels of about six metres, grooved across the slope for grip
        vec2 slab = floor(vec2(rd.x / 3.35, rd.y / 6.1)), sh = hash22(slab + 3.0); float r = sh.x, rows = vnoise(vec2(lat * 0.45, al * 4.7)) * 0.6 + vnoise(vec2(lat * 0.8 + 7.0, al * 11.0)) * 0.4;
        c = c / vec3(0.393, 0.356, 0.298) * refl * vec3(1.05, 1.0, 0.875) * mix(1.05, 0.97, smoothstep(0.1, 0.8, vup)) * (0.90 + 0.20 * r) * mix(vec3(1.0), vec3(1.03, 1.0, 0.95), sh.y) * (0.87 + 0.27 * f1) * (0.94 + 0.12 * rows); lip += (sh - 0.5) * 0.012; }
      if (m == ${M.ASPHALT}) {
${DRIVEN}${FILLED}      } else nn = micro + vec3(0.0, 0.0, 1e-5);
    } else if (zone == 1) { c *= (0.62 + 0.42 * f1) * (0.9 + 0.2 * n2) * (1.0 - 0.3 * smoothstep(0.55, 0.85, vnoise(vec2(lat * 2.0, al * 0.9)))) * (1.0 - 0.6 * k * crk); nn = STREETN(s.n.xy); }
    else { // slab, rails, slot and pulley hatches
      float sl = sign(lat), dirt = 0.5 * vnoise(vec2(lat * 3.0, al * 0.35)) + 0.5 * n2, j = abs(fract(al / 6.1) - 0.5) * 6.1; c *= vec3(0.550, 0.562, 0.592) * (inG && !mono ? 1.14 : 1.0) * (0.70 + 0.50 * dirt) * (1.0 - 0.5 * k * crk) * (0.92 + 0.16 * vnoise(vec2(lat * 9.0, al * 1.3))); nn = STREETN(s.n.xy); c *= 1.0 - 0.5 * band(3.05 - j, -0.007, 0.007, wl); c *= mix(1.0, 0.72, smoothstep(0.20, 0.08, abs(ax - 0.56)) * 0.8 + smoothstep(0.22, 0.0, ax) * 0.4);
      if (m == ${M.ASPHALT}) {
#ifdef GROWN
        const float crest = 0.0, per = 17.2; float gy = al, hv = al + 2.6 + sl * 3.1, ci = floor(hv / per); const bool lone = false;
#else
        float gy = g.y, crest = step(-70.3, g.y) * step(g.y, -62.8), per = crest > 0.5 ? 0.85 : 17.2, hv = g.y + (crest > 0.5 ? 0.0 : 2.6 + sl * 3.1), ci = floor(hv / per); // pulley hatches: side by side over the crest, a lone one now and then on the slopes
        bool lone = abs(g.y + 50.0) < 9.0;
#endif
        float ha = crest < 0.5 && lone ? gy + 50.1 + 0.1 * sl : (fract(hv / per) - 0.5) * per + (hash12(vec2(ci, 3.0 + sl)) - 0.5) * (crest > 0.5 ? 0.04 : 5.0), hx = -a - 0.286, hatch = band(hx, -0.186, 0.186, ws) * band(ha, -0.300, 0.300, wl);
        if (hatch > 0.0) { // a steel frame around a plate of raised mesh, with a star-shaped hole to lift it by
          float seam = 1.0 - band(hx, -0.181, 0.181, ws) * band(ha, -0.295, 0.295, wl), plate = band(hx, -0.148, 0.148, ws) * band(ha, -0.262, 0.262, wl), lip = plate - band(hx, -0.142, 0.142, ws) * band(ha, -0.256, 0.256, wl), fine = sat(1.7 - px * 150.0); vec2 q = vec2(hx + ha, hx - ha) * 52.0, fr = fract(q) - 0.5, rr = abs(fr); float ridge = mix(0.40, max(smoothstep(0.27, 0.42, rr.x), smoothstep(0.27, 0.42, rr.y)), fine), rust = 0.55 * n1 + 0.45 * vnoise(p * 21.0);
          vec3 iron = mix(vec3(0.120, 0.096, 0.086), vec3(0.205, 0.180, 0.165), rust), hc = mix(iron * (0.85 + 0.3 * n3), mix(vec3(0.034, 0.026, 0.021), mix(vec3(0.27, 0.235, 0.21), vec3(0.43, 0.40, 0.375), n2), ridge), plate); if (crest < 0.5) hc = mix(vec3(0.030, 0.025, 0.026), vec3(0.082, 0.069, 0.066), (0.35 + 0.65 * ridge) * (0.6 + 0.8 * rust)) * (1.0 + 0.5 * (1.0 - plate)); /* off the crest they are plain dark plates */ hc *= 1.0 - 0.85 * sat(seam + lip);
          vec2 h = vec2(hx, ha + 0.115); float star = min(length(h) - 0.020, min(max(abs(h.x) - 0.046, abs(h.y) - 0.011), max(abs(h.y) - 0.040, abs(h.x) - 0.011))); star = smoothstep(0.5 * px + 0.001, -0.5 * px - 0.001, star); hc = mix(hc, vec3(0.006), star);
          c = mix(c, hc, hatch); rough = mix(rough, 0.50 + 0.12 * rust, hatch); metal = 0.45 * hatch * (1.0 - star); vec2 sn = sign(fr) * smoothstep(0.24, 0.32, rr) * smoothstep(0.46, 0.38, rr) * plate * fine * 0.55; nn = mix(nn, STREETN(vec2(-sl * (sn.x + sn.y), sn.x - sn.y)), hatch); cav = mix(cav, 1.0 - 0.5 * plate * (1.0 - ridge) * fine, hatch); }
        // girder rail: a polished head, a deep dirty groove for the flange, a thin lip. Beside the slot two flat steel bars.
        float rail = band(ax, 0.5335, 0.598, ws), groove = band(ax, 0.488, 0.5335, ws), lip2 = band(ax, 0.476, 0.488, ws), bar = band(ax, 0.011, 0.098, ws), slot = band(ax, 0.0, 0.011, ws), edge = band(ax, 0.098, 0.103, ws) + band(ax, 0.598, 0.607, ws), s1 = vnoise(vec2(al * 0.5, ax * 260.0)), s2 = vnoise(vec2(al * 2.3 + 9.0, ax * 90.0)), r1 = vnoise(vec2(al * 0.31, sl * 4.0));
        float shine = smoothstep(0.540, 0.549, ax) * smoothstep(0.590, 0.574, ax) * (0.55 + 0.45 * s1); vec3 rc = mix(mix(vec3(0.150, 0.118, 0.096), vec3(0.235, 0.205, 0.180), s2), vec3(0.47, 0.46, 0.45), shine); c = mix(c, rc, rail); metal = mix(metal, 0.45 + 0.40 * shine, rail); rough = mix(rough, 0.52 - 0.22 * shine + 0.10 * (1.0 - s1), rail);
        vec3 bc = mix(vec3(0.026, 0.021, 0.021), vec3(0.074, 0.062, 0.058), 0.45 * s1 + 0.35 * s2 + 0.30 * r1) * (0.90 + 0.20 * n2); bc = mix(bc, vec3(0.16, 0.15, 0.145), smoothstep(0.018, 0.012, ax) * 0.4); c = mix(c, bc, bar); metal = mix(metal, 0.60, bar); rough = mix(rough, 0.40 + 0.16 * s2, bar);
        c = mix(c, vec3(0.105, 0.088, 0.078), lip2); metal = mix(metal, 0.3, lip2); rough = mix(rough, 0.45, lip2); c *= 1.0 - 0.55 * sat(edge);
        float dark = sat(groove + slot); c = mix(c, mix(vec3(0.004), vec3(0.016, 0.013, 0.010) * (0.4 + 1.2 * s2), groove), dark); rough = mix(rough, 0.95, dark); metal *= 1.0 - dark; cav *= 1.0 - 0.75 * dark; float hd = (ax - 0.566) / 0.033; nn *= 1.0 - sat(rail + bar + dark + lip2); nn += rail * sign(a) * hd * hd * hd * hd * hd * 0.34 * STREETN(vec2(1, 0)) * sl;
      }
    }
    if (ax < 1.2 && m == ${M.ASPHALT}) { // broken joint between slab and roadway, packed with sand and dry weeds
      float side = sign(lat) * 3.0 + sign(a), rough1 = vnoise(vec2(al * 46.0, side)), jw = mono ? 0.007 + 0.017 * sq(vnoise(vec2(al * 2.1, side))) + 0.011 * rough1 : 0.005 + 0.034 * sq(vnoise(vec2(al * 1.3, side))) + 0.012 * vnoise(vec2(al * 17.0, side)) * vnoise(vec2(al * 3.1, side + 5.0)), jx = ax - 0.80 - rag - (mono ? 0.0 : 0.004) + (mono ? 0.004 * (vnoise(vec2(al * 31.0, side + 3.0)) - 0.5) : 0.0), jt = band(jx, -0.002, jw, ws); vec3 sand = mix(vec3(0.255, 0.215, 0.160), vec3(0.085, 0.100, 0.040), smoothstep(0.62, 0.74, vnoise(vec2(al * 1.9, side + 2.0))) * smoothstep(8.0, 14.0, distance(p, vec2(-8.2, -55.0)))) * (0.55 + 0.8 * vnoise(vec2(al * 90.0, ax * 160.0))), jc = mix(sand, vec3(0.030, 0.027, 0.024), max(0.85 * smoothstep(0.012, 0.003, jx), smoothstep(0.62, 0.40, vnoise(vec2(al * 2.7, side + 11.0))))); if (mono) jc = mix(vec3(0.014, 0.012, 0.010), sand * 0.5, smoothstep(0.72, 0.86, vnoise(vec2(al * 5.0, side + 8.0))));
      if (mono) { float spill = smoothstep(0.075, 0.0, jx) * step(0.0, jx) * smoothstep(0.30, 0.62, vnoise(vec2(al * 1.7, side + 1.0))), bit = smoothstep(0.42, 0.62, vnoise(vec2(al * 120.0, ax * 120.0))); c = mix(c, mix(vec3(0.065, 0.050, 0.036), vec3(0.30, 0.235, 0.165), vnoise(vec2(al * 70.0, ax * 75.0))), spill * mix(0.5, bit, sat(1.6 - px * 90.0)) * 0.75); } c = mix(c, jc, jt); cav *= 1.0 - 0.3 * jt; metal *= 1.0 - jt; }
    if (m == ${M.PAINT} && sub == 3) { float e = 1.0 - abs(vG.x) / max(vG.z, 0.01), cov = smoothstep(0.0, 0.55, e) * vT.z / 255.0 * (0.55 + 0.45 * n2) * (0.72 + 0.28 * mix(s.h, 0.5, sat(px * 60.0)) * 2.0); c = mix(c, vec3(0.024), sat(cov)); rough = mix(rough, 0.62, cov); } // rubber left by tyres
#ifdef GROWN
    else if (m == ${M.PAINT} && sub == 6) { // a streetcar rail: polished head, groove for the flange, thin lip
      float rx = vG.x * (vT.w > 0.5 ? 1.0 : -1.0), head = band(rx, -0.020, 0.052, gF.x), slot = band(rx, -0.062, -0.020, gF.x), lip = band(rx, -0.074, -0.062, gF.x), s1 = vnoise(vec2(vG.y * 0.5, rx * 260.0)), s2 = vnoise(vec2(vG.y * 2.3, rx * 90.0)), shine = smoothstep(-0.016, -0.006, rx) * smoothstep(0.046, 0.030, rx) * (0.55 + 0.45 * s1), all = head + slot + lip; if (all < 0.01) discard;
      c = mix(c, mix(mix(vec3(0.150, 0.118, 0.096), vec3(0.235, 0.205, 0.180), s2), vec3(0.47, 0.46, 0.45), shine), head); c = mix(c, vec3(0.105, 0.088, 0.078), lip); c = mix(c, vec3(0.012, 0.010, 0.008), slot); metal = (0.45 + 0.40 * shine) * head; rough = mix(rough, 0.52 - 0.22 * shine, head); cav *= 1.0 - 0.75 * slot; nn *= 1.0 - sat(all); }
#endif
    else if (m == ${M.PAINT}) {
      float e = vG.z > 8.5 ? 1.0 : min(vG.z - abs(vG.x), vG.w - abs(vG.y)), pit0 = sat((1.0 - s.cav) * 1.7) * sat(1.6 - px * 90.0), inside = smoothstep(-0.5 * px - 0.002, 0.5 * px + 0.002, e + (n4 - 0.5) * 0.007 - (mono ? 0.010 * pit0 : 0.004 + 0.010 * (vnoise(p * 61.0) - 0.5))); if (inside < 0.02) discard; /* laid with a machine or along a board: its outline stays straight for as long as anything is left of it */
      // Tyres rub the paint off the tops of the stones first, so it goes thin as a fine speckle and in broad worn places, never in blots.
      // Then it dries out into a net of fine cracks and comes off flake by flake, most of all along the edges.
      vec2 fl = seam(p / 0.052 + (kinks(p * 37.0) - 0.5) * 0.7); float wr = vT.z / 255.0, top = mix(0.50 * fl.y + 0.30 * vnoise(p * 61.0) + 0.20 * sat((s.h - 0.225) * 13.0), 0.5, sat(px * 30.0 - 0.45)), rim = min(0.008 + 0.016 * vnoise(p * 1.9 + 13.0), 0.5 * min(vG.z, vG.w)), rolled = abs(vG.z - 0.30) < 0.01 ? exp(-sq((vG.x - (vT.w / 255.0 - 0.5) * 3.3) / 0.27)) : abs(vG.z - 0.15) < 0.01 ? exp(-sq((abs(mod(vG.y + 1.65, 3.3) - 1.65) - 0.80) / 0.27)) : 0.35; /* a bar of a crosswalk or a line across the lanes wears through where the wheels go */
      float gone = wr * (0.24 + 0.58 * rolled) + 0.30 * smoothstep(0.72, 1.0, wr) + (0.35 + 0.9 * rolled) * max(0.0, vnoise(p * 1.1 + vT.w * 3.0) - 0.54) + 0.30 * (vnoise(p * 5.0 + vT.w) - 0.5) + 0.40 * sat(1.0 - e / max(rim, 0.004)) + 0.55 * k * max(crk, 0.0), soft = 0.05 + min(0.4, px * 6.0), cov = (1.0 - 0.94 * smoothstep(-soft, soft, top - 1.0 + gone)) * inside * (1.0 - (mono ? 0.62 : 0.30) * pit0);
      float lw = max(0.0026, px * 0.55); cov *= 1.0 - 0.85 * smoothstep(lw, lw * 0.25, fl.x * 0.052) * min(1.0, 0.0040 / lw) * (0.35 + 0.65 * smoothstep(0.30, 0.62, vnoise(p * 0.9 + 21.0))) * step(float(sub), 1.5); vec3 pc = (sub == 1 || sub == 5 ? vec3(0.655, 0.312, 0.022) : sub == 2 ? vec3(0.030) : sub == 7 ? vec3(0.330, 0.096, 0.072) * (0.86 + 0.28 * n1) : vec3(0.66, 0.655, 0.63)) * (0.80 + 0.24 * n2); if (sub == 7) { cov = inside * (0.985 - 0.30 * smoothstep(0.45, 0.05, abs(abs(vG.x) - 0.95)) * smoothstep(0.42, 0.75, n1) * (0.4 + 0.6 * n3)); pc = mix(pc, pc * vec3(0.55, 0.62, 0.64), 0.42 * smoothstep(0.80, 0.0, abs(vG.x)) * (0.4 + 0.6 * n2)); } /* a red lane: thick coloured mortar; tyres wear two paths a little, oil darkens the middle */ if (sub == 4 ? cov < 0.15 + 0.5 * ign(gl_FragCoord.xy, uFrameNo) : sub != 5 && sub != 7 && cov < 0.03 + 0.10 * ign(gl_FragCoord.xy, uFrameNo)) discard; /* where no paint is left one sees what lies there, a repair for instance, and not the road as it is beside it */ pc = mix(pc, pc * vec3(0.55, 0.53, 0.50), smoothstep(0.55, 0.85, n1) * 0.6);
      float brink = smoothstep(0.012, 0.002, abs(e + (n4 - 0.5) * 0.007 - 0.002)) * sat(1.4 - px * 160.0) * (1.0 - vT.z / 320.0); if (sub == 5) { c *= 1.0 + 0.17 * inside * (0.6 + 0.8 * n3); cov *= 0.75; brink *= 0.0; } /* ground off: the milled scar is paler than the road */ c = mix(c, pc, cov); c *= 1.0 - 0.30 * brink; nn += STREETN(vec2(vG.z - abs(vG.x) < vG.w - abs(vG.y) ? sign(vG.x) : 0.0, vG.z - abs(vG.x) < vG.w - abs(vG.y) ? 0.0 : -sign(vG.y))) * brink * inside * 0.5; c = mix(c, vec3(0.035), 0.9 * k * crk * inside * step(0.0, crk)); rough = mix(rough, 0.62, cov); nn *= 1.0 - 0.45 * cov; cav = mix(cav, 1.0, cov * 0.7); }
    else if (m == ${M.PATCH}) { // a repair: cut with a saw and filled, or a shovelful trodden down (4, 5), or the ring round a cover (6). Finer stone still black with binder, the blacker the younger; it has settled a little, and most are sealed along the cut
      bool saw = sub < 4; float sd = vT.w / 255.0, ex = vG.z - abs(vG.x), ey = vG.w - abs(vG.y), e = (sub == 6 ? vG.z - length(vG.xy) : min(ex, ey)) + (saw ? 0.008 : 0.09) * (vnoise(p * 4.0) - 0.5) + (saw ? 0.007 * rags.x : 0.06 * bend.x + 0.03 * (n4 - 0.5)); if (e < 0.0) discard;
      vec3 tint = sub == 0 ? vec3(0.66) : sub == 1 ? vec3(0.80, 0.79, 0.78) : sub == 2 ? vec3(1.10, 1.09, 1.05) : sub == 4 ? vec3(0.50, 0.52, 0.56) : sub == 5 ? vec3(1.10, 1.12, 1.14) : vec3(0.54, 0.54, 0.55); float young = sat(1.25 - 1.1 * lum(tint)), gr = lum(s.col) / 0.1463;
      if (sub == 4) c = vec3(0.080, 0.082, 0.090) * roadView(vup) * mix(1.0, gr, 0.45) * (0.86 + 0.28 * n2); else c *= mix(tint, vec3(1), vT.z / 1020.0) * mix(1.0, 1.0 / max(gr, 0.2), 0.55 * young) * (0.93 + 0.14 * n2);
      float has = saw || sub == 6 ? step(0.34, fract(sd * 7.1 + float(sub) * 0.31)) : 0.0, rw = (0.006 + 0.040 * vnoise(vec2((vG.x + vG.y) * 2.1, sd * 90.0))) * (0.72 + 0.56 * n3), fine = max(0.005, px * 0.5), rim = has * smoothstep(rw + fine, rw - fine, e + 0.014 * (n4 - 0.5)) * min(1.0, 2.0 * rw / px) * (1.0 - 0.80 * smoothstep(0.46, 0.70, 0.45 * n1 + 0.33 * n2 + 0.22 * n3)), gap = (1.0 - has) * smoothstep(0.007, 0.001, e) * sat(1.3 - px * 160.0) * (saw ? 1.0 : 0.4);
      vec2 down = sub == 6 ? vG.xy / max(length(vG.xy), 0.01) : ex < ey ? vec2(sign(vG.x), 0.0) : vec2(0.0, -sign(vG.y)); nn = micro * (1.0 - 0.45 * young) * (1.0 - 0.75 * rim) - STREETN(down) * 0.050 * exp(-e / 0.11) + STREETN(down) * has * sat(1.0 - abs(e - rw) / 0.008) * sat(1.5 - px * 260.0) * -0.32 + vec3(0.0, 0.0, 1e-5);
      c = mix(c, vec3(0.0350, 0.0345, 0.0340) * (0.70 + 0.6 * n3) + 0.018 * sat(n1 * 1.6 - 0.5), rim * 0.95); rough = mix(rough - 0.05 * young, 0.66 + 0.20 * n2, rim); c *= 1.0 - 0.72 * gap; cav *= 1.0 - 0.4 * gap; }
  } else if ((m == ${M.WALK} && !planted || m == ${M.DRIVE}) && !paver) {
${SLABS}    }
  else if (paver) {
    float fine = sat(1.5 - px * 120.0), corner = fract(pr * 17.0 + (pf.x > 0.0 ? 0.37 : 0.0) + (pf.y > 0.0 ? 0.61 : 0.0)), chip = step(0.90, corner) * smoothstep(0.004, -0.004, length(pd) - 0.011 - 0.07 * (corner - 0.90) + 0.010 * (n4 - 0.5)) * fine; /* a corner has broken off here and there */
    float jw = 0.0030 + 0.0022 * pr2 + 0.0022 * (n4 - 0.5) * fine, j = max(1.0 - (1.0 - band(pd.x, 0.0, jw, gF.x)) * (1.0 - band(pd.y, 0.0, jw, gF.y)), chip), far = sat(max(gF.x, gF.y) * 14.0 - 0.6), worn = m == ${M.BRICK} ? 1.0 : 0.0, ab = m == ${M.BRICK} ? abs(vG.z) : 9.0, edge = m == ${M.BRICK} ? vG.w : 1.0, drift = sat(0.5 + 1.5 * (vnoise(vG.xy * 1.35 + vT.y * 0.7) - 0.5) + 0.6 * (vnoise(vG.xy * 3.4 + 7.0) - 0.5) + 0.26 * (pr - 0.5));
    vec3 b = mix(vec3(0.206, 0.099, 0.073), vec3(0.150, 0.093, 0.079), drift) * (0.87 + 0.26 * pr2) * mix(vec3(1.07, 0.98, 0.91), vec3(0.94, 1.01, 1.06), fract(pr * 7.3)); if (pr > 0.972) b *= 0.70; else if (pr < 0.030) b *= vec3(1.24, 1.14, 1.04); // burnt longer or less long in the kiln; over half a metre or so they have weathered from red to brown
    float wheel = exp(-sq((ab - 0.72) / 0.42)) * worn, oil = exp(-sq(ab / 0.34)) * worn * smoothstep(0.42, 0.78, 0.6 * vnoise(vec2(vG.y * 0.45, 3.0)) + 0.4 * n2); b = mix(b, vec3(0.124, 0.093, 0.083) * (0.84 + 0.32 * pr), wheel * (0.44 + 0.30 * n1)) * (1.0 - 0.30 * oil); b = mix(b, b * vec3(1.14, 0.97, 0.90), smoothstep(1.35, 2.0, ab) * worn * 0.8); // tyres leave two grey-brown bands and redder margins, engines a dark one between them
    float tn = 0.84 + 0.34 * f1; c = b * (s.col * 2.0) * tn; c = mix(c, mix(vec3(0.160, 0.136, 0.108), vec3(0.058, 0.050, 0.041), smoothstep(0.28, 0.72, n1 + 0.22 * (0.45 - wheel))) * (0.8 + 0.4 * n4), j * 0.86); c = mix(c, mix(vec3(0.172, 0.094, 0.074), vec3(0.124, 0.090, 0.081), wheel * 0.7) * tn, far * 0.85); c = mix(c, vec3(0.100, 0.083, 0.063), smoothstep(0.35, 0.0, edge + 0.2 * (n1 - 0.5)) * 0.55);
    { float moss = smoothstep(0.60, 0.76, vnoise(vG.xy * 0.7 + 50.0) * 0.7 + n3 * 0.3) * smoothstep(1.2, 0.1, edge) * smoothstep(jw + 0.005, jw - 0.001, min(pd.x, pd.y)) * fine; c = mix(c, vec3(0.070, 0.082, 0.032) * (0.7 + 0.6 * n4), moss * 0.7); }
    float cut = m == ${M.BRICK} ? band(vCut * 0.005 + 0.010 * (n4 - 0.5), -0.016, 0.016, px) : 0.0; c = mix(c, vec3(0.050, 0.043, 0.038) * (0.75 + 0.5 * n2), cut * 0.78); // where two panels meet
    vec2 e = sign(pf) * smoothstep(0.009, 0.0, pd - jw) * 0.20; nn = vec3((s.n.xy * 0.9 + (vec2(pr, pr2) - 0.5) * 0.045 + e) * (1.0 - far) * (1.0 - 0.7 * j), 0.0); rough = mix(mix(0.88, 0.79, max(wheel, oil)), 0.95, j); cav = mix(cav, 0.52, j * (1.0 - far)); }
#ifdef GROWN
  else if (pave) { // laid out by hand: stones of a size, a colour and a bond, with bands of a second stone (ground/made.js)
    int code = int(P3.w + 0.5), bond = code & 3, kind = code >> 3; bool both = (code & 4) != 0; vec2 sz = P3.xy, w = QF.xy, q = Q.xy, pf = vec2(0.0), e = vec2(0.0); float far = 1.0, n = 0.5, m2 = 0.5, hj = P0.w * 0.5, jo = 0.0, close = sat(1.6 - px * 9.0);
    /* the map holds the colour of a bed seen from an aeroplane, leaves and their shade included; close by they stand there themselves, and the earth between them is a good deal lighter */
    vec3 col = P0.rgb * yt, mean = textureLod(tSurfA, vec3(0.5, 0.5, L), 10.0).rgb, tx = mix(vec3(1.0), clamp(s.col / (mean * mean + 1e-3), 0.25, 2.5), P4.w);
    if (sz.x > 0.0) {
      vec2 cell, dim = sz, d; if (bond == 3) { vec2 c = seam(q / sz); d = vec2(c.x * min(sz.x, sz.y)); cell = vec2(c.y * 97.0, c.y * 31.0); }
      else if (bond == 2) { float W = sz.y; vec2 c = floor(q / W); float k = mod(c.x - c.y, 4.0); bool lie = k < 1.5; cell = k < 0.5 || k > 2.5 ? c : k < 1.5 ? c - vec2(1, 0) : c - vec2(0, 1); dim = lie ? vec2(2.0 * W, W) : vec2(W, 2.0 * W); pf = (q - cell * W) / dim - 0.5; d = (0.5 - abs(pf)) * dim; if (!lie) cell += 1000.0; }
      else { vec2 u = q / sz; if (bond == 1) { if (sz.x >= sz.y) u.x += 0.5 * mod(floor(u.y), 2.0); else u.y += kind == 12 ? hash12(vec2(floor(u.x), 5.0)) : 0.5 * mod(floor(u.x), 2.0); } cell = floor(u); pf = u - cell - 0.5; d = (0.5 - abs(pf)) * sz; }
      far = sat(max(w.x / dim.x, w.y / dim.y) * 1.6 - 0.35); m2 = hash12(cell * 1.7 + 9.1); n = mix(hash12(cell + 3.7), 0.5, far); col = mix(col, P1.rgb * yt, mix(step(m2, P1.w), P1.w, far)); m2 = fract(m2 * 7.31);
      jo = mix(1.0 - (1.0 - band(d.x, -hj, hj, w.x)) * (1.0 - band(d.y, -hj, hj, w.y)), 1.0 - (1.0 - 2.0 * hj / dim.x) * (1.0 - 2.0 * hj / dim.y), far); e = sign(pf) * smoothstep(0.010, 0.0, d - hj) * 0.34 * (1.0 - far); if (kind == 3) e += pf * 1.2 * (1.0 - far); }
    else if (P1.w > 0.0) col = mix(col, P1.rgb, mix(P1.w, step(hash12(floor(q * 260.0)), P1.w), sat(1.5 - px * 300.0)));
    if (P3.z > 0.0) { vec2 b = abs(mod(q + 0.5 * P3.z, P3.z) - 0.5 * P3.z); float bw = 0.5 * P2.w, in1 = max(band(b.x, -9.0, bw, w.x), both ? band(b.y, -9.0, bw, w.y) : 0.0); col = mix(col, P2.rgb, in1); if (sz.x > 0.0) jo = max(jo, max(band(b.x - bw, -hj, hj, w.x), both ? band(b.y - bw, -hj, hj, w.y) : 0.0)); }
    col *= (1.0 + P4.x * (n - 0.5)) * mix(vec3(1.0), mix(vec3(1.05, 1.0, 0.94), vec3(0.95, 1.0, 1.06), m2), P4.x * 0.6 * (1.0 - far));
    if (kind == 1) { float a = vnoise(q * 230.0 + m2 * 40.0), b = vnoise(q * 410.0 + 7.0); tx *= mix(1.0, (0.76 + 0.60 * a) * (1.0 - 0.62 * smoothstep(0.64, 0.78, b)), sat(1.5 - px * 240.0)); } // feldspar, quartz and black mica
    else if (kind == 12) { vec2 r = sz.y >= sz.x ? q : q.yx; tx *= mix(1.0, 0.68 + 0.36 * vnoise(vec2(r.x * 170.0, r.y * 2.2 + m2 * 50.0)) + 0.28 * vnoise(vec2(r.x * 44.0, r.y * 0.7 + m2 * 90.0)), sat(1.4 - px * 50.0)); }
    bool soft = kind > 8 && kind < 12 || kind > 13; c = col * tx * (soft ? 0.78 + 0.44 * f1 : 0.86 + 0.28 * f1); bool green = false; vec3 gc = c; vec2 lean = vec2(0.0); float grown = 0.0, deep = 0.0, share = 0.0; if (kind > 8 && kind < 12 && !steep) { vec3 bed = P0.rgb; vec4 G = lies >= 0 ? lawns(p, wob, lies, bed) : vec4(P0.rgb, float(kind == 11)); share = G.w; green = kind == 11 || share > 0.02; /* a lawn, or earth beside one: both look the same where they meet */
      if (green) { gc = sward(p, uCam - vWorld, N, G, bed, sqrt(length(pX) * length(pY)), n1, n2, n3, n4, bond == 1, grown, lean, deep) * pow(yt, 0.7) * mix(vec3(1.0), tx, 0.7) * (0.90 + 0.20 * f1) * mix(0.76, 1.0, smoothstep(1.5, 15.0, distance(vWorld, uCam))); /* close by the blades of turf.js shade it */ } }
    if (kind == 11) { c = gc; flag = 1.0; metal = 0.5; aux = 0.18 * grown; } else if (kind > 13) { float cv = wildAt(kind, p, n1, n2); vec3 lf = wildCol(kind, p, col, n1, n2) * (0.72 + 0.56 * f1) * mix(0.66, 1.0, smoothstep(3.0, 18.0, distance(vWorld, uCam))); if (kind == 15) c *= 0.62; if (cv > 0.45) { c = (c + 0.028) / vec3(1.06, 0.97, 0.97); flag = 1.0; metal = 0.5; aux = 0.30 * cv; } c = mix(c, lf, cv * 0.92); } else if (kind > 8) { float cv = coverAt(kind, n1, n2); if (bond == 1) cv *= 0.35; /* bare rock and earth of a natural place */ else if (steep) cv = max(cv, 0.92); /* a steep bank in the city is grown over */ bool weeds = kind == 9 && cv < 0.7; if (weeds) cv *= smoothstep(0.34, 0.66, n3 * 0.6 + n4 * 0.4 + (cv - 0.3) * 0.7); /* weeds on bare soil stand in tufts and thin out to the edge */ if (cv > 0.0) { vec3 lf = mix(vec3(0.022, 0.036, 0.013), vec3(0.039, 0.057, 0.020), n3) * (0.55 + 0.9 * lum(s.col) / lum(mean * mean + 1e-3)) * mix(0.55, 1.0, smoothstep(3.0, 18.0, distance(vWorld, uCam))); if (weeds) lf = lf * vec3(1.75, 1.45, 1.6) + 0.12 * c; if (kind == 10) c = (c + 0.028) / vec3(1.06, 0.97, 0.97); c = mix(c, lf, cv * 0.85); if (kind == 10 || cv > 0.7) { flag = 1.0; metal = 0.5; aux = 0.25 * cv; } /* a bed is lit as one, the earth between its leaves like the leaves themselves: else it turns black in the shade */ } }
    if (kind == 8) { vec2 b8 = p.y > 1800.0 ? p : p.x > -5000.0 ? vec2(p.y + 0.16 * p.x + 0.00125 * sq(max(0.0, -3950.0 - p.x)), p.x) : p.x > -6050.0 ? vec2(p.x + 0.43 * p.y, p.y) : vec2(p.y + 0.67 * p.x, p.x); /* across the shore and along it: the ocean's, Crissy Field's, Baker Beach's, China Beach's */ float hv = 0.50 * vnoise(vec2(b8.x * 0.052, b8.y * 0.0065) + 5.0 + 0.9 * vnoise(p * 0.017)) + 0.26 * vnoise(vec2(b8.x * 0.24, b8.y * 0.031) + 3.0) + 0.14 * n1 + 0.10 * n3; c = mix(vec3(lum(c)), c, 0.80) * mix(vec3(1.04), vec3(0.60, 0.59, 0.60), smoothstep(0.38, 0.76, hv)); } /* the wind sorts the sand: long patches of heavy dark grains along the shore */
    if (kind == 8 && px < 0.05) { // ripples a hand wide where the wind had its way, and the prints of feet where people walk
      float seen = sat(1.5 - px * 46.0), rip = smoothstep(0.44, 0.62, vnoise(p * 0.10 + 21.0)) * smoothstep(0.22, 0.55, vnoise(p * 0.8 + 9.0)) * sat(1.6 - px * 70.0), busy = smoothstep(0.30, 0.64, vnoise(p * 0.045 + 33.0)); vec2 wd = normalize(vec2(1.0, 0.35 + 0.9 * (vnoise(p * 0.021) - 0.5))); float ph = dot(p, wd) * 74.0 + 5.0 * vnoise(p * 1.9) + 2.4 * vnoise(p * 6.3), tread = 0.0;
      for (int i = 0; i < 2; i++) { vec2 fp = p / 0.52 + float(i) * vec2(0.37, 0.61), fi = floor(fp), fh = chanced(fi + float(i) * 31.0); if (fract(fh.x * 9.7 + fh.y * 3.1) > busy) continue;
        float a = fh.x * 6.283; vec2 ux = vec2(cos(a), sin(a)), uy = vec2(-ux.y, ux.x), l = (fp - fi - 0.5) * 0.52 - (fh.yx - 0.5) * 0.17, v = vec2(dot(l, ux), dot(l, uy)), rr = vec2(0.135, mix(0.036, 0.049, smoothstep(-0.05, 0.05, v.x))); float r = length(v / rr) + 0.5 * (n4 - 0.5); vec2 dn = normalize(v / (rr * rr) + 1e-4);
        e -= (ux * dn.x + uy * dn.y) * smoothstep(0.55, 0.86, r) * smoothstep(1.22, 0.96, r) * 0.42 * seen; e += (ux * dn.x + uy * dn.y) * smoothstep(1.0, 1.25, r) * smoothstep(1.6, 1.3, r) * 0.16 * seen; tread = max(tread, smoothstep(1.02, 0.70, r)); } /* the wall of a print leans inwards, the sand pushed out of it lies round it as a low rim */
      e += wd * cos(ph) * 0.15 * rip * (1.0 - tread); c *= (1.0 + 0.07 * sin(ph) * rip * (1.0 - tread)) * (1.0 - 0.15 * tread * seen); cav *= 1.0 - 0.22 * tread * seen; }
    c = mix(c, P5.rgb * (0.7 + 0.6 * n2), jo * 0.92); c *= 1.0 - 0.6 * k * crk; rough = mix(rough, 0.24, P4.y); cav = mix(cav, 0.5, jo * (1.0 - far)); nn = vec3((s.n.xy * (kind == 1 || kind == 5 ? 0.35 : 1.0) * (1.0 - 0.8 * P4.y) + (vec2(n, m2) - 0.5) * 0.04 * P4.x + e) * (1.0 - 0.7 * jo), 0.0);
    if (green) { float at = kind == 11 ? 1.0 : smoothstep(0.02, 0.48, share); if (kind != 11) { if (flag == 0.0) c = (c + 0.028) / vec3(1.06, 0.97, 0.97); c = mix(c, gc, at); flag = 1.0; metal = 0.5; aux = 0.18 * grown * at; } cav *= 1.0 + 0.5 * at * min(deep, 0.0); nn = vec3(nn.x * near + lean.x * at, 0.0, nn.y * near + lean.y * at + 1e-5); tilt = 1.0; }
    if (frm == 2) { float down = vG.w - vG.z, run = smoothstep(0.52, 0.86, 0.72 * vnoise(vec2(vG.x * 6.5, 2.0)) + 0.28 * vnoise(vec2(vG.x * 21.0, vG.y * 2.5))), len = 0.10 + 0.55 * vnoise(vec2(vG.x * 2.3, 9.0)); c *= 1.0 - 0.30 * run * smoothstep(len, 0.0, down); c = mix(c, vec3(0.085, 0.074, 0.056), smoothstep(0.20, 0.0, vG.z + 0.05 * (n3 - 0.5)) * 0.45); } // rain draws dark runs from the top, soil splashes the foot
    else if (!soft && kind < 7) { float gr = 0.014 + 0.042 * fract(spot.w * 23.0) * fract(spot.w * 23.0), gum = smoothstep(gr, gr * 0.62, spot.x) * step(0.92 - 0.62 * vnoise(p * 0.13 + 17.0), spot.z) * sat(1.5 - px * 60.0); c = mix(c, vec3(0.085, 0.082, 0.078), gum * (0.20 + 0.40 * fract(spot.z * 41.0))); c = mix(c, c * vec3(0.86, 0.80, 0.70), smoothstep(0.7, 0.1, vG.z) * 0.5); if (sub == 1) c *= 0.92 - 0.10 * n1; } }
  else if (m == ${M.LOT}) {
    vec3 mean = textureLod(tSurfA, vec3(0.5, 0.5, L), 10.0).rgb; bool paved = L == ${SURF.CONCRETE} || L == ${SURF.ASPHALT}; float k = paved ? clamp(lot, 0.13, 0.36) : clamp(lot, 0.045, 0.16), close = sat(1.4 - px * 16.0), f = 1.0; k = mix(k, paved ? 0.23 : 0.080, brown); photo = mix(photo, vec3(lot) * (paved ? vec3(1.02, 1.0, 0.96) : L == ${SURF.GRASS} ? vec3(0.95, 1.08, 0.55) : vec3(1.14, 1.0, 0.76)), close * max(brown, paved ? 0.45 : 0.30)); // up close the shadows in the photo would look like stains
    if (paved) { vec2 sz = L == ${SURF.CONCRETE} ? vec2(1.52) : vec2(99.0), sl = (0.5 - abs(fract(g / sz) - 0.5)) * sz; f = (0.88 + 0.24 * f1) * (1.0 - 0.45 * max(band(sl.x, 0.0, 0.006, qW.x), band(sl.y, 0.0, 0.006, qW.y))); } else f = 0.80 + 0.40 * f1;
    c = photo * mix(1.0, k / max(lot, 0.01), close) * mix(vec3(1.0), clamp(s.col / (mean * mean + 1e-3), 0.3, 2.2) * f, sat(1.25 - px * 9.0)); }
#endif
  else if (m == ${M.LOT} || planted) {
    if (L == ${SURF.GRASS}) { vec3 b = mix(vec3(0.026, 0.038, 0.014), vec3(0.070, 0.085, 0.030), smoothstep(0.05, 0.17, lot + (n1 - 0.5) * 0.05)); b = mix(b, vec3(0.150, 0.122, 0.062), 0.55 * smoothstep(0.52, 0.80, f1 + 0.25 * n1)); c = b * mix(1.0, lum(s.col) / 0.060, 0.75) * (0.75 + 0.5 * n2); }
    else if (L == ${SURF.MULCH}) c = mix(vec3(0.062, 0.046, 0.033), vec3(0.150, 0.120, 0.086), smoothstep(0.05, 0.19, lot)) * mix(vec3(1.0), s.col / vec3(0.0524, 0.0347, 0.0231), 0.85) * (0.7 + 0.6 * f1);
    else if (inG) { vec3 ch = photo / max(lum(photo), 0.02); float hi = max(photo.r, max(photo.g, photo.b)), lo = min(photo.r, min(photo.g, photo.b)); vec2 sl = abs(fract(g / 1.52 + hash12(floor(p / 17.0))) - 0.5) * 1.52; c = c / 0.379 * refl * mix(vec3(1.03, 1.0, 0.93), clamp(ch, 0.5, 1.7), 0.8 * smoothstep(0.30, 0.52, (hi - lo) / (hi + 0.02))) * (0.86 + 0.28 * f1) * (1.0 - 0.30 * max(band(0.76 - sl.x, 0.0, 0.006, px), band(0.76 - sl.y, 0.0, 0.006, px))); }
    else { vec2 sl = abs(fract(g / vec2(1.5, 1.2) + hash12(floor(p / 11.0))) - 0.5) * vec2(1.5, 1.2); c = vec3(0.335, 0.318, 0.290) * mix(0.62, 1.10, smoothstep(0.16, 0.55, lot)) * s.col / 0.37 * (0.72 + 0.5 * f1) * (1.0 - 0.35 * max(band(0.75 - sl.x, 0.0, 0.006, px), band(0.6 - sl.y, 0.0, 0.006, px))); } }
  else if (m == ${M.SOIL} && sub == 1) { // a trail: earth and fine gravel trodden pale in the middle, its edges frayed. vG: metres from the middle, half the width
    float e = vG.y - abs(vG.x), fine = 1.0 - smoothstep(0.12, 0.55, px); if (e < (0.16 + 0.34 * (vnoise(p * 1.3 + 9.0) - 0.35) + 0.10 * (vnoise(p * 6.1) - 0.5)) * min(1.0, vG.y * 1.1) * fine) discard;
    c = mix(vec3(0.205, 0.160, 0.110), mix(vec3(0.300, 0.246, 0.178), vec3(0.372, 0.318, 0.240), n1), smoothstep(0.10, 0.62, e / max(vG.y, 0.3) + (n2 - 0.5) * 0.35)) * mix(vec3(1.0), s.col / vec3(0.087, 0.0617, 0.0419), 0.55) * (0.84 + 0.30 * f1); }
  else if (m == ${M.SOIL}) c = s.col / vec3(0.0524, 0.0347, 0.0231) * mix(vec3(0.066, 0.043, 0.026), vec3(0.098, 0.066, 0.041), n1) * (0.80 + 0.40 * f1);
  else if (m == ${M.COVER}) {
    vec2 u = vG.xy; vec3 iron = mix(vec3(0.040, 0.034, 0.032), vec3(0.082, 0.068, 0.060), n3) * (0.8 + 0.4 * n4); metal = 0.20; rough = 0.62; nn = vec3(0); cav = 1.0;
    if (sub < 2) { float R = vG.z * 0.98, r = length(u); if (r > R) discard; float q = r / R, an = atan(u.y, u.x), pat = 0.5; if (sub == 0) { float ri = r * 24.0, ring = floor(ri), cut = max(3.0, floor(ring * 3.4)), sg = an / 6.2832 * cut + 0.5 * mod(ring, 2.0); pat = smoothstep(0.02, 0.14, 0.5 - abs(fract(ri) - 0.5) - 0.10) * smoothstep(0.02, 0.14, 0.5 - abs(fract(sg) - 0.5) - 0.09); } c = iron * mix(1.0, mix(0.30, 2.1, pat), step(q, 0.84) * sat(1.5 - px * 45.0)) * (1.0 - 0.85 * band(r, R * 0.84, R * 0.865, px)); }
    else if (sub == 2) { float bar = smoothstep(0.30, 0.22, abs(fract(u.y / 0.052) - 0.5)), o = sat(bar + step(vG.z - 0.03, abs(u.x)) + step(vG.w - 0.03, abs(u.y)) + step(abs(u.x), 0.012)); c = mix(vec3(0.006), iron * 1.1, o); metal = 0.4 * o; cav = mix(0.2, 1.0, o); }
    else { float e = min(vG.z - abs(u.x), vG.w - abs(u.y)); if (sub == 3) { c = mix(s.col * 0.62 * (0.8 + 0.4 * n3), iron, smoothstep(0.034, 0.028, length(u - vec2(0.0, 0.05)))); metal = 0.0; rough = 0.9; } else { vec2 q = u * 26.0, h = fract(vec2(q.x + q.y, q.y - q.x) * 0.707) - 0.5; c = mix(vec3(0.16, 0.155, 0.15), vec3(0.27, 0.265, 0.26), smoothstep(0.2, 0.06, min(abs(h.x), abs(h.y))) * sat(1.0 - px * 50.0)) * (0.75 + 0.5 * n3); metal = 0.5; rough = 0.48; } c *= 1.0 - 0.75 * band(e, 0.012, 0.02, px); } }
  else if (m == ${M.TILE}) { vec2 f = fract(vG.xy / 0.06) - 0.5, tl = abs(fract(vG.xy / 0.305 + 0.5) - 0.5) * 0.305; float r = length(f), nr = sat(1.0 - px * 30.0), dome = smoothstep(0.24, 0.15, r); c = vec3(0.70, 0.385, 0.030) * (0.72 + 0.3 * n2); c = mix(c, vec3(0.16, 0.13, 0.09), (0.18 + 0.35 * n1) * (1.0 - dome * nr * 0.8)) * (1.0 - 0.4 * max(band(tl.x, 0.0, 0.003, px), band(tl.y, 0.0, 0.003, px))); nn = gridN(f / max(r, 1e-3) * smoothstep(0.13, 0.19, r) * smoothstep(0.26, 0.2, r) * nr * 0.7); rough = 0.72; cav = 1.0; }
#ifdef GROWN
  if (game > 0) {
    // Integrate the actual width over a pixel. No second surface, and
    // no frame-dependent wear test on a white line seen at a distance.
    float u = abs(vG.x), v = abs(vG.y), H = vG.z, W = abs(vG.w), k = H / 11.885;
    float du = gF.x, dv = gF.y, ink;
    if (game == 2) {
    float I = vG.w < 0.0 ? W : W - 1.37 * k, S = 6.40 * k;
    float sides = band(v, W - .025, W + .025, dv);
    if (vG.w > 0.0) sides += band(v, I - .025, I + .025, dv);
    float along = sides * band(u, -H, H, du) + band(v, -.025, .025, dv) *
      (band(u, -S, S, du) + band(u, H - .12, H, du));
    float across = band(u, H - .025, H + .025, du) * band(v, -W, W, dv)
      + band(u, S - .025, S + .025, du) * band(v, -I, I, dv);
    ink = (1.0 - (1.0 - sat(along)) * (1.0 - sat(across))) * (0.88 + 0.09 * n2);
    } else {
      // The same for the other games. LINE: a stripe at a distance from the middle; RING: a circle round a place on the long axis.
#define LINE(x, at, w) band(x, (at) - .025, (at) + .025, w)
#define RING(q, r) LINE(length(q), r, (du * abs((q).x) + dv * abs((q).y)) / max(length(q), .01))
      float along = LINE(v, W, dv) * band(u, -H, H + .025, du), across = LINE(u, H, du) * band(v, -W, W + .025, dv), rings = 0.0;
      if (game == 7) { along += LINE(v, 0.0, dv) * band(u, -H, H, du); across += LINE(u, 0.0, du) * band(v, -W, W, dv); }
      else if (game == 6) across += (LINE(u, 0.0, du) + LINE(u, H / 3.0, du)) * band(v, -W, W, dv);
      else if (game == 5) { float s = H / 6.705; across += LINE(u, 2.13 * s, du) * band(v, -W, W, dv); along += LINE(v, 0.0, dv) * band(u, 2.13 * s, H, du); }
      else { // basketball, whole or half: e = metres from the end line under the basket
        float s = W / 7.62, e = game == 3 ? H - u : vG.x + H; vec2 mid = vec2(game == 3 ? vG.x : vG.x - H, vG.y), key = vec2(e - 5.79 * s, vG.y), hoop = vec2(e - 1.575 * s, vG.y);
        if (game == 3) across += LINE(u, 0.0, du) * band(v, -W, W, dv);
        across += LINE(e, 5.79 * s, du) * band(v, -2.44 * s, 2.44 * s + .025, dv);
        along += LINE(v, 2.44 * s, dv) * band(e, 0.0, 5.79 * s, du) + LINE(v, 6.02 * s, dv) * band(e, 0.0, 1.575 * s, du);
        rings = RING(mid, 1.83 * s) * (game == 3 ? 1.0 : step(mid.x, 0.0)) + RING(key, 1.83 * s) * step(0.0, key.x) + RING(hoop, 6.02 * s) * step(0.0, hoop.x);
      }
      ink = 1.0 - (1.0 - sat(along)) * (1.0 - sat(across)) * (1.0 - sat(rings));
      // Balls and shoes wear it down in broad places; close by it comes off as a fine speckle.
      if (ink > 0.0) ink *= mix(smoothstep(0.16, 0.44, 0.45 * vnoise(p * 61.0) + 0.30 * vnoise(p * 9.0 + 3.0) + 0.25 * n1), 0.84, sat(px * 30.0 - 0.45)) * (0.70 + 0.26 * n2);
    }
    c = mix(c, vec3(.66, .655, .63), ink);
    nn *= 1.0 - .45 * ink; rough = mix(rough, .62, ink);
  }
#endif
  // surface normal: flat surfaces tilt in the ground plane, upright ones in their own face
  vec3 d3; if (frm == 2) { vec3 T = normalize(cross(vec3(0, 1, 0), vec3(N.x, 0.0, N.z) + vec3(1e-4, 0, 0))); d3 = T * nn.x + vec3(0, 1, 0) * nn.y * (1.0 - N.y); } else if (frm == 0) d3 = vec3(nn.x, 0.0, nn.z == 0.0 ? nn.y : nn.z); else d3 = nn.z == 0.0 && m != ${M.WALK} && m != ${M.DRIVE} && !road && m != ${M.TILE} ? gridN(nn.xy) : vec3(nn.x, 0.0, nn.z);
  writeG(max(c, vec3(0.002)), normalize(N + d3 * 0.9 * TILT), sat(rough + 0.06 * (1.0 - near)), metal, flag, aux, mix(1.0, cav, 0.35 + 0.65 * near));
}`;

// grown: for streets grown from facts (ground/sheets.js) instead of measured ones: tHole and uHole of the terrain; the fourth byte of the normal then turns the pattern of joints into the street's own direction.
export function groundMaterial(engine, grown = null) {
  const mat = gMaterial({ name: grown ? 'grown' : 'ground', side: THREE.DoubleSide, defines: grown ? { GROWN: 1 } : {}, uniforms: { ...naip, ...surfaces(engine), ...hydeLine, ...underRooms, ...(grown ? { ...roads, ...grown, ...paving } : {}) }, frag: FRAG.replace(KINDS, HALVES), vert: /* glsl */`
    in vec3 position; in vec4 normal; in vec4 aG; in vec4 aT;
    #ifndef SHADOW
    out vec4 vG; out float vCut; flat out vec4 vT;
    #ifdef GROWN
    flat out float vAxis;
    #endif
    #elif defined(GROWN)
    out vec2 vQ;
    #endif
    void main() {
    #ifndef SHADOW
      vG = aG; vT = aT; vCut = aT.z;
    #ifdef GROWN
      vAxis = normal.w;
    #endif
    #elif defined(GROWN)
      vQ = position.xz;
    #endif
      emit(position, position, normalize(normal.xyz));
    #ifdef SHADOW
      if (aT.x > ${M.SOIL - 0.5} && aT.x < ${M.SOIL + 0.5}) gl_Position = vec4(2.0, 2.0, 2.0, 1.0); // trails and tree pits lie flat on the ground: they throw no shadow, their frayed edges would show it
    #endif
    }`, shadowFrag: grown ? `${FREE_HOLE}in vec2 vQ; out vec4 o; void main() { if (freeHole(vQ)) discard; o = vec4(1.0); }` : undefined });
  if (grown && mat.main.defines.LITE) {
    // A sheet dissolves as it comes into view, so both programs need the
    // faster start. Draw the roadway first, using the same list of visible
    // pieces and the same fade as the rest of the sheet. Keep one shadow.
    const turn = softened(mat).main;
    drafts.add(turn);
    // Both halves already discard the pixels of the other, so share
    // their dissolve programs while the full ones are being prepared.
    // A still tile reads 1 for every possible draw (Soft holds 4096).
    const { main } = mat, shown = new THREE.DataTexture(new Uint8Array(4096).fill(255), 1024, 4, THREE.RedFormat);
    shown.needsUpdate = true;
    const canvas = engine.r.domElement, lost = () => shown.dispose();
    canvas?.addEventListener('webglcontextlost', lost);
    main.userData.fullSource = { vertexShader: main.vertexShader, fragmentShader: main.fragmentShader };
    main.vertexShader = turn.vertexShader; main.fragmentShader = turn.fragmentShader;
    main.uniforms.tTurn = { value: shown };
    mat.early = new Set([turn]);
    for (const m of [mat.main, turn]) {
      const road = half(m, 1);
      mat.early.add(road);
      m.defines.LITE = 2;
      m.onBeforeRender = (r, scene, camera, geometry, object, group) => {
        road.uniformsNeedUpdate = true;
        r.renderBufferDirect(camera, scene, geometry, road, object, group);
      };
      m.userData.other = () => {
        delete m.onBeforeRender; delete m.userData.other;
        if (m === main) {
          Object.assign(m, m.userData.fullSource); delete m.userData.fullSource;
          canvas?.removeEventListener('webglcontextlost', lost);
          delete m.uniforms.tTurn; shown.dispose();
        }
        mat.early.delete(m); mat.early.delete(road); road.dispose();
      };
    }
  }
  return mat;
}
function half(m, part) {
  const { uniforms, vertexShader, fragmentShader, defines, side } = m;
  const other = new THREE.RawShaderMaterial({ glslVersion: THREE.GLSL3, uniforms, vertexShader, fragmentShader, defines: { ...defines, LITE: part }, side });
  other.name = m.name;
  return other;
}
// streets: what the `streets` job of load.worker.js returns.
export function buildStreets(engine, streets, info, tone, maps = []) {
  { const none = new THREE.DataTexture(new Uint8Array([140, 0, 0, 255]), 1, 1); none.needsUpdate = true; [hydeLine.tGRoad.value, hydeLine.tGWalk.value, hydeLine.tGKind.value] = [0, 1, 2].map(i => { const t = maps[i]; if (!t) return none; t.format = i < 2 ? THREE.RedFormat : THREE.RGFormat; return t; }); }
  { const t = new THREE.DataTexture(tone.data.tone.array, tone.W, tone.H, THREE.RedFormat); t.minFilter = t.magFilter = THREE.LinearFilter; t.unpackAlignment = 1; t.needsUpdate = true; hydeLine.tTone.value = t; }
  // Table of the Hyde Street centreline in grid axes, so paint can stop at the rails.
  const n = 256, d = new Float32Array(n), C = 0.986564, S = 0.163374, g = info.median.map(p => [p[0] * C - p[2] * S, p[0] * S + p[2] * C]).sort((a, b) => a[1] - b[1]);
  for (let i = 0, k = 0; i < n; i++) { const v = hydeLine.uHyde.value.x + (i + 0.5) / n * hydeLine.uHyde.value.y; while (k < g.length - 2 && g[k + 1][1] < v) k++; const t = (v - g[k][1]) / (g[k + 1][1] - g[k][1]); d[i] = t < -20 || t > 20 ? 999 : g[k][0] + (g[k + 1][0] - g[k][0]) * t; }
  const t = new THREE.DataTexture(d, n, 1, THREE.RedFormat, THREE.FloatType); t.minFilter = t.magFilter = THREE.LinearFilter; t.needsUpdate = true; hydeLine.tHyde.value = t;
  const m = groundMaterial(engine); for (const [o, mat, name] of [[streets, m, 'ground'], [streets.up, masonry(engine), 'ground walls']]) { const geo = new THREE.BufferGeometry(); for (const [k, size, norm] of [['position', 3, false], ['normal', 4, true], ['aG', 4, false], ['aT', 4, false]]) geo.setAttribute(k, new THREE.BufferAttribute(o[k], size, norm)); geo.setIndex(new THREE.BufferAttribute(o.index, 1)); new Tiles(engine, mat, { geo, start: o.start, count: o.count }, o.ball, { name }); if (mat.main.defines.LITE && mat === m) { const rest = half(m.main, 2); const T = new Tiles(engine, { main: rest }, { geo, start: o.start, count: o.count }, o.ball, { name, shadow: false }); m.main.userData.other = () => { for (const q of T.meshes) q.removeFromParent(); rest.dispose(); }; } release(geo); } return { material: m };
}

