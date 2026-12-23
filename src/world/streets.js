import * as THREE from 'three';
import { gMaterial, FLAG } from '../engine/materials.js';
import { gather } from '../engine/batch.js';
import { NAIP, naip } from './city.js';
import { SURF, SURF_GLSL, surfaces } from './surfaces.js';

// Ground of the detailed area: one material, in pieces of 64 m that are drawn together. Codes match MAT in tools/bake/streets.mjs.
const M = { ASPHALT: 0, WALK: 1, LOT: 2, BRICK: 3, SOIL: 4, DRIVE: 5, STAIR: 6, CURB: 7, WALL: 8, PAINT: 9, PATCH: 10, COVER: 11, TILE: 12, TERRACE: 13, KERB: 14 };
export const hydeLine = { tHyde: { value: null }, uHyde: { value: new THREE.Vector3(-640, 1140, 256) }, tTone: { value: null }, tGRoad: { value: null }, tGWalk: { value: null }, tGKind: { value: null } }; // tTone: how light each block's asphalt is, tools/bake/tone.mjs; tG…: brightness and material every 0.25 m of the detailed area, tools/bake/ground.mjs

const FRAG = /* glsl */`
in vec4 vG; in float vCut; flat in vec4 vT; ${NAIP} ${SURF_GLSL}
uniform sampler2D tHyde, tTone, tGRoad, tGWalk, tGKind; uniform vec3 uHyde;
const float TC = 0.986564, TS = 0.163374; // the hill's street grid is turned 9.4 degrees
vec2 toGrid(vec2 p) { return vec2(p.x * TC - p.y * TS, p.x * TS + p.y * TC); }
vec3 gridN(vec2 n) { return vec3(n.x * TC + n.y * TS, 0.0, -n.x * TS + n.y * TC); }
float sq(float x) { return x * x; }
// Sideways distance from the line midway between the two Hyde Street tracks.
float hydeLat(vec2 g) { float s = (g.y - uHyde.x) / uHyde.y; return s < 0.0 || s > 1.0 ? 99.0 : g.x - textureLod(tHyde, vec2(s, 0.5), 0.0).r; }
vec4 cell2(vec2 p) { vec2 i = floor(p), f = fract(p); vec4 r = vec4(9.0, 9.0, 0.0, 0.0); for (int y = -1; y <= 1; y++) for (int x = -1; x <= 1; x++) { vec2 o = vec2(x, y), h = hash22(i + o), q = o + h - f; float d = dot(q, q); if (d < r.x) { r.y = r.x; r.x = d; r.zw = h; } else if (d < r.y) r.y = d; } r.xy = sqrt(r.xy); return r; }

// Compile time matters: the Windows shader compiler copies a function at every call. So each material first picks its surface and settings,
// then the heavy functions (surf, fbm, cell2) run once, then the material finishes the look. Screen derivatives are taken once, up front.
void main() {
  int m = int(vT.x + 0.5), sub = int(vT.y + 0.5); vec3 N = normalize(vN); if (!gl_FrontFacing) N = -N;
  vec2 p = vWorld.xz, g = toGrid(p), pX = dFdx(p), pY = dFdy(p), qX = toGrid(pX), qY = toGrid(pY), qW = abs(qX) + abs(qY); vec4 gX = dFdx(vG), gY = dFdy(vG), gF = abs(gX) + abs(gY) + 1e-5; float yX = dFdx(vWorld.y), yY = dFdy(vWorld.y), px = max(length(pX), length(pY)), near = sat(1.3 - px * 14.0);
  float n1 = vnoise(p * 0.6 + 3.0), n2 = vnoise(p * 2.9), n3 = vnoise(p * 9.0), n4 = vnoise(p * 38.0);

  int L = ${SURF.CONCRETE}, frm = 1; vec2 uv = g, uX = qX, uY = qY; float fs = 0.8, spotK = 1.8, crk = 0.0, cell = 2.3, cw = 0.0045; // frm: 0 world axes, 1 grid axes, 2 upright face
  bool road = m == ${M.ASPHALT} || m == ${M.PAINT} || m == ${M.PATCH}, paver = m == ${M.BRICK} || (m == ${M.STAIR} && sub == 1) || (m == ${M.WALK} && sub == 2); vec3 photo = vec3(0.3); float green = 0.0, brown = 0.0, lot = 0.3;
  // What the laser survey saw here: how much light the ground returns, and what it is made of.
  const vec2 GS = vec2(590.0, 560.0); vec2 gq = (p + vec2(230.0, 360.0)) / GS, gu = vec2(gq.x, 1.0 - gq.y), gux = vec2(pX.x, -pX.y) / GS, guy = vec2(pY.x, -pY.y) / GS; bool inG = gq.x > 0.0 && gq.y > 0.0 && gq.x < 1.0 && gq.y < 1.0;
  vec2 kinds = inG ? textureGrad(tGKind, gu, gux, guy).rg : vec2(0.0); float refl = sq(road ? textureGrad(tGRoad, gu, gux, guy).r : textureGrad(tGWalk, gu, gux, guy).r), vup = normalize(uCam - vWorld).y;
  bool mono = road && kinds.r > 0.5, planted = (m == ${M.WALK} && sub != 2 || m == ${M.LOT}) && (kinds.g > 0.25 || inG && m == ${M.LOT} && N.y < 0.80); // mono: a concrete roadway. Nobody pours a slab on a steep bank: those are earth and plants
  // ---- set-up
  float lat = 99.0, al = g.y, dc = 9.0, jn = 1.0, ax = 9.0, a = 9.0, wl = qW.y, ws = qW.x, rag = 0.0; int zone = 0;
  if (road) {
    if (m == ${M.ASPHALT}) { lat = vG.x; al = vG.y; dc = vG.z; jn = vG.w; ws = gF.x; wl = gF.y; } else lat = hydeLat(g);
    bool hyde = m == ${M.ASPHALT} ? sub == 1 : abs(lat) < 3.0; if (m == ${M.PAINT} && vG.w > 100.0) jn = 0.0; fs = 0.085;
    if (hyde && abs(lat) < 2.7) { a = abs(lat) - 1.525; ax = abs(a); rag = -0.026 * smoothstep(0.80, 0.93, vnoise(vec2(al * 1.9, sign(lat) * 9.0 + a * 3.0))); if (mono) rag = 0.0; zone = ax < 0.80 + rag ? 2 : a < 0.0 && jn < 0.55 && !inG ? 1 : 0; }
    if (m == ${M.PATCH} && abs(lat) < 2.42) discard; if (m == ${M.PAINT} && (ax < 0.112 || abs(ax - 0.545) < 0.066)) discard;
    if (zone == 0) { L = ${SURF.ASPHALT}; uv = m == ${M.PATCH} ? p + vT.w * 3.0 : p; uX = pX; uY = pY; frm = 0; spotK = 1.7;
      // hairline cracks over much of the street, tight nets in tired spots, wide tar seals in others
      float net = vnoise(p * 0.21 + 5.0), tar = vnoise(p * 0.05 + 77.0); if (tar > 0.63) { cell = 3.4; cw = 0.035; crk = -1.0; } else if (net > 0.66) { cell = 0.42; cw = 0.0035; crk = 0.8 * smoothstep(0.66, 0.74, net); } else { cell = 2.6; cw = 0.0065; crk = smoothstep(0.46, 0.66, vnoise(p * 0.07 + 11.0)); } if (inG && refl < 0.085) crk = 0.0; if (inG ? mono : sub == 2 && m == ${M.ASPHALT}) { L = mono ? ${SURF.SLAB} : ${SURF.CONCRETE}; crk = 0.75 * smoothstep(0.50, 0.64, vnoise(p * 0.09 + 41.0)); cell = 3.1; cw = 0.0045; fs = 0.4; if (m == ${M.ASPHALT}) { uv = vec2(lat > 90.0 ? g.x : lat, al); uX = lat > 90.0 ? qX : gX.xy; uY = lat > 90.0 ? qY : gY.xy; } else { uv = g; uX = qX; uY = qY; } } if (m == ${M.PATCH}) crk = 0.0; if (m == ${M.PAINT}) { crk = 0.0; float cz = smoothstep(0.42, 0.56, vnoise(p * 0.27 + 31.0)); if (cz > 0.0) { cell = 0.25; cw = 0.0035; crk = cz; } } }
    else { uv = vec2(lat, al); if (m == ${M.ASPHALT}) { uX = gX.xy; uY = gY.xy; } L = zone == 1 ? ${SURF.SLAB} : ${SURF.TRACK}; fs = 0.4; cell = 1.9; cw = 0.005; crk = zone == 1 ? smoothstep(0.4, 0.6, n1) : 0.55 * smoothstep(0.5, 0.7, n1); }
  } else if (planted) { photo = aerialPhotoG(p, vec2(max(px, 1.0), 0.0), vec2(0.0, max(px, 1.0))); lot = lum(photo); green = (photo.g * 2.0 - photo.r - photo.b) / (lot + 0.05) + (n2 - 0.5) * 0.16 + (n3 - 0.5) * 0.12; L = kinds.g > 0.75 || green + (n1 - 0.5) * 0.12 > 0.05 ? ${SURF.GRASS} : ${SURF.MULCH}; uv = p; uX = pX; uY = pY; frm = 0; }
  else if (m == ${M.WALK}) { dc = vG.z; fs = 0.7; crk = smoothstep(0.56, 0.68, vnoise(p * 0.19 + 23.0)); }
  else if (m == ${M.DRIVE}) crk = 0.8 * smoothstep(0.45, 0.6, vnoise(p * 0.3));
  else if (m == ${M.SOIL}) { L = n1 > 0.52 ? ${SURF.MULCH} : ${SURF.SOIL}; uv = p; uX = pX; uY = pY; frm = 0; }
  else if (m == ${M.LOT}) { // yards: the aerial photo, blurred, only says what kind of ground this is; the colours are those of real lawn, earth and paving
    photo = aerialPhotoG(p, vec2(max(px, 1.0), 0.0), vec2(0.0, max(px, 1.0))); lot = lum(photo); float wob = (n2 - 0.5) * 0.16 + (n3 - 0.5) * 0.10, hi = max(photo.r, max(photo.g, photo.b)), lo = min(photo.r, min(photo.g, photo.b)); green = (photo.g * 2.0 - photo.r - photo.b) / (lot + 0.05) + wob; brown = lot - 0.17 - 0.35 * max(0.0, (hi - lo) / (hi + 0.03) - 0.25) + wob * 0.3;
    if (!inG) { if (green > 0.10 || lot < 0.045) L = ${SURF.GRASS}; else if (brown < 0.0) L = ${SURF.MULCH}; } if (L != ${SURF.CONCRETE}) { uv = p; uX = pX; uY = pY; frm = 0; } }
  else if (m == ${M.STAIR}) { if (vT.z > 0.5) { uv = vG.xy; uX = gX.xy; uY = gY.xy; frm = 2; } fs = 1.3; }
  else if (m == ${M.CURB}) { uv = vec2(vG.x, vWorld.y * 1.3 + vG.y); uX = vec2(gX.x, yX * 1.3 + gX.y); uY = vec2(gY.x, yY * 1.3 + gY.y); frm = 2; }
  else if (m == ${M.WALL} || m == ${M.KERB}) { fs = 0.9; if (N.y < 0.6) { uv = vG.xy; uX = gX.xy; uY = gY.xy; frm = 2; } if (m == ${M.WALL} && hash12(floor(p / 9.0)) > 0.45) L = ${SURF.STUCCO}; }
  else if (m == ${M.COVER}) { uv = vG.xy + vT.w; uX = gX.xy; uY = gY.xy; }
  // clay pavers, 20 x 10 cm in running bond: vG.x runs across the road, vG.y along it
  vec2 psz = vec2(0.203, 0.102), pf = vec2(0), pd = vec2(1); float pr = 0.0, pr2 = 0.0;
  if (paver) { if (m == ${M.STAIR} && vT.z > 0.5) psz.y = 0.075; float tone = m == ${M.BRICK} ? vT.y : vT.w; vec2 q = vG.xy / psz; float row = floor(q.y); q.x += mod(row, 2.0) * 0.5 + (hash12(vec2(row, tone)) - 0.5) * 0.09; vec2 id = vec2(floor(q.x), row); pf = fract(q) - 0.5; pd = (0.5 - abs(pf)) * psz; pr = hash12(id + tone * 0.37); pr2 = hash12(id * 1.7 + 9.1 + tone); L = ${SURF.CLAY}; uv = vG.xy + pr * 5.0; uX = gX.xy; uY = gY.xy; fs = 0.5; }

  // ---- shared heavy work
  Surf s = surf(L, uv, uX, uY); float f1 = fbm(p * fs + vT.w * 0.3 * float(m == ${M.STAIR})), k = 0.0; vec4 spot = cell2(p * spotK);
  if (crk != 0.0 && px < 0.05) { vec2 q = p / cell; q += (vec2(vnoise(q * 3.1), vnoise(q * 3.1 + 19.0)) - 0.5) * 0.55 + (vec2(n3, vnoise(p * 9.0 + 7.0)) - 0.5) * 0.05 / cell; vec4 c = cell2(q); float d = (c.y - c.x) * cell * 0.62, pw = max(cw, px * 0.8); k = smoothstep(pw, pw * 0.3, d) * min(1.0, cw / pw); }

  vec3 c = s.col, nn = vec3(s.n.xy, 0.0); float rough = s.rough, metal = 0.0, cav = s.cav, flag = 0.0, aux = 0.0;
  // ---- finish
  if (road) {
    if (zone == 0) {
      float ab = abs(lat), mid = (lat > 90.0 ? 0.0 : 1.0 - jn) * (inG ? 0.55 : 1.0);
      if (!inG) { if (L == ${SURF.ASPHALT}) c *= mix(vec3(1.02, 1.0, 0.96), vec3(0.94, 0.98, 1.04), n1) * (0.92 + 0.62 * (f1 - 0.25)) * (0.93 + 0.14 * n1); else c *= 0.60 * (0.7 + 0.6 * f1) * (0.95 + 0.1 * hash12(floor(g / vec2(3.6, 4.4)))); c *= texture(tTone, (p + vec2(420.0, 900.0)) / vec2(1040.0, 1320.0)).r * 1.992 * roadView(vup); }
      else if (L == ${SURF.ASPHALT}) { float fresh = smoothstep(0.10, 0.055, refl); c = mix(c / 0.1462, vec3(1.0), 0.35 * fresh) * refl * 1.25 * mix(roadView(vup), 0.92, fresh) * mix(vec3(1.025, 1.0, 0.95), vec3(0.955, 0.985, 1.03), n1) * (0.90 + 0.22 * f1); rough -= 0.06 * fresh; }
      else { // concrete roadway: poured in panels of about six metres, grooved across the slope for grip
        float r = hash12(vec2(floor(al / 6.1), floor(lat / 3.0) + 7.0)), pj = (0.5 - abs(fract(al / 6.1) - 0.5)) * 6.1, lj = lat > 90.0 ? 9.0 : abs(ab - 3.35), jw = 0.005 + 0.008 * vnoise(vec2(al * 13.0, lat * 13.0)), jt = max(band(pj, -0.001, jw, wl), band(lj, -0.001, jw, ws)), rows = vnoise(vec2(lat * 0.45, al * 4.7)) * 0.6 + vnoise(vec2(lat * 0.8 + 7.0, al * 11.0)) * 0.4;
        c = c / vec3(0.361, 0.327, 0.273) * refl * vec3(1.05, 1.0, 0.875) * mix(1.05, 0.97, smoothstep(0.1, 0.8, vup)) * (0.97 + 0.06 * r) * (0.87 + 0.27 * f1) * (0.93 + 0.14 * rows); c = mix(c, vec3(0.030, 0.027, 0.023), jt * 0.75); cav *= 1.0 - 0.4 * jt; }
      float wheel = exp(-sq((ab - 0.85) / 0.3)) + exp(-sq((ab - 2.45) / 0.3)), oil = exp(-sq((ab - 1.65) / 0.32)); c *= 1.0 + mid * (0.10 * wheel * (n1 - 0.1) - 0.24 * oil * smoothstep(0.38, 0.8, n2 * 0.4 + n1 * 0.6) * (mono ? 1.4 : 1.0));
      float park = smoothstep(2.4, 1.6, dc) * smoothstep(0.5, 0.9, dc); c *= 1.0 - park * 0.42 * smoothstep(0.24, 0.05, spot.x) * step(0.62, spot.z); // drips under parked cars
      c = mix(c, vec3(0.088, 0.074, 0.056) * (0.65 + 0.7 * n2), smoothstep(0.75, 0.0, dc + 0.5 * (n1 - 0.4)) * 0.6); // grit washed to the curb
      if (crk < 0.0) { float t = k * smoothstep(0.63, 0.68, vnoise(p * 0.05 + 77.0)); c = mix(c, vec3(0.024), t * 0.85); rough = mix(rough, 0.42, t); nn *= 1.0 - t; } else { c *= 1.0 - 0.72 * k * crk; cav *= 1.0 - 0.6 * k * crk; } rough -= 0.05 * mid * wheel; if (L != ${SURF.ASPHALT}) nn = gridN(s.n.xy);
    } else if (zone == 1) { c *= (0.62 + 0.42 * f1) * (0.9 + 0.2 * n2) * (1.0 - 0.3 * smoothstep(0.55, 0.85, vnoise(vec2(lat * 2.0, al * 0.9)))) * (1.0 - 0.6 * k * crk); nn = gridN(s.n.xy); }
    else { // slab, rails, slot and pulley hatches
      float sl = sign(lat), dirt = 0.5 * vnoise(vec2(lat * 3.0, al * 0.35)) + 0.5 * n2, j = abs(fract(al / 6.1) - 0.5) * 6.1; c *= vec3(0.592, 0.578, 0.552) * (inG && !mono ? 1.14 : 1.0) * (0.70 + 0.50 * dirt) * (1.0 - 0.5 * k * crk) * (0.92 + 0.16 * vnoise(vec2(lat * 9.0, al * 1.3))); nn = gridN(s.n.xy); c *= 1.0 - 0.5 * band(3.05 - j, -0.007, 0.007, wl); c *= mix(1.0, 0.72, smoothstep(0.20, 0.08, abs(ax - 0.56)) * 0.8 + smoothstep(0.22, 0.0, ax) * 0.4);
      if (m == ${M.ASPHALT}) {
        float crest = step(-70.3, g.y) * step(g.y, -62.8), per = crest > 0.5 ? 0.85 : 17.2, hv = g.y + (crest > 0.5 ? 0.0 : 2.6 + sl * 3.1), ci = floor(hv / per); // pulley hatches: side by side over the crest, a lone one now and then on the slopes
        float ha = (fract(hv / per) - 0.5) * per + (hash12(vec2(ci, 3.0 + sl)) - 0.5) * (crest > 0.5 ? 0.04 : 5.0), hx = -a - 0.286, hatch = band(hx, -0.186, 0.186, ws) * band(ha, -0.300, 0.300, wl);
        if (hatch > 0.0) { // a steel frame around a plate of raised mesh, with a star-shaped hole to lift it by
          float seam = 1.0 - band(hx, -0.181, 0.181, ws) * band(ha, -0.295, 0.295, wl), plate = band(hx, -0.148, 0.148, ws) * band(ha, -0.262, 0.262, wl), lip = plate - band(hx, -0.142, 0.142, ws) * band(ha, -0.256, 0.256, wl), fine = sat(1.7 - px * 150.0); vec2 q = vec2(hx + ha, hx - ha) * 52.0, fr = fract(q) - 0.5, rr = abs(fr); float ridge = mix(0.40, max(smoothstep(0.27, 0.42, rr.x), smoothstep(0.27, 0.42, rr.y)), fine), rust = 0.55 * n1 + 0.45 * vnoise(p * 21.0);
          vec3 iron = mix(vec3(0.120, 0.096, 0.086), vec3(0.205, 0.180, 0.165), rust), hc = mix(iron * (0.85 + 0.3 * n3), mix(vec3(0.034, 0.026, 0.021), mix(vec3(0.27, 0.235, 0.21), vec3(0.43, 0.40, 0.375), n2), ridge), plate); hc *= 1.0 - 0.85 * sat(seam + lip);
          vec2 h = vec2(hx, ha + 0.115); float star = min(length(h) - 0.020, min(max(abs(h.x) - 0.046, abs(h.y) - 0.011), max(abs(h.y) - 0.040, abs(h.x) - 0.011))); star = smoothstep(0.5 * px + 0.001, -0.5 * px - 0.001, star); hc = mix(hc, vec3(0.006), star);
          c = mix(c, hc, hatch); rough = mix(rough, 0.50 + 0.12 * rust, hatch); metal = 0.45 * hatch * (1.0 - star); vec2 sn = sign(fr) * smoothstep(0.24, 0.32, rr) * smoothstep(0.46, 0.38, rr) * plate * fine * 0.55; nn = mix(nn, gridN(vec2(-sl * (sn.x + sn.y), sn.x - sn.y)), hatch); cav = mix(cav, 1.0 - 0.5 * plate * (1.0 - ridge) * fine, hatch); }
        // girder rail: a polished head, a deep dirty groove for the flange, a thin lip. Beside the slot two flat steel bars.
        float rail = band(ax, 0.5335, 0.598, ws), groove = band(ax, 0.488, 0.5335, ws), lip2 = band(ax, 0.476, 0.488, ws), bar = band(ax, 0.011, 0.098, ws), slot = band(ax, 0.0, 0.011, ws), edge = band(ax, 0.098, 0.103, ws) + band(ax, 0.598, 0.607, ws), s1 = vnoise(vec2(al * 0.5, ax * 260.0)), s2 = vnoise(vec2(al * 2.3 + 9.0, ax * 90.0)), r1 = vnoise(vec2(al * 0.31, sl * 4.0));
        float shine = smoothstep(0.540, 0.549, ax) * smoothstep(0.590, 0.574, ax) * (0.55 + 0.45 * s1); vec3 rc = mix(mix(vec3(0.150, 0.118, 0.096), vec3(0.235, 0.205, 0.180), s2), vec3(0.47, 0.46, 0.45), shine); c = mix(c, rc, rail); metal = mix(metal, 0.45 + 0.40 * shine, rail); rough = mix(rough, 0.52 - 0.22 * shine + 0.10 * (1.0 - s1), rail);
        vec3 bc = mix(vec3(0.135, 0.108, 0.094), vec3(0.265, 0.238, 0.215), 0.45 * s1 + 0.35 * s2 + 0.30 * r1) * (0.90 + 0.20 * n2); bc = mix(bc, vec3(0.45, 0.44, 0.43), smoothstep(0.022, 0.012, ax) * 0.7); c = mix(c, bc, bar); metal = mix(metal, 0.55, bar); rough = mix(rough, 0.40 + 0.16 * s2, bar);
        c = mix(c, vec3(0.30, 0.28, 0.26), lip2); metal = mix(metal, 0.6, lip2); rough = mix(rough, 0.45, lip2); c *= 1.0 - 0.55 * sat(edge);
        float dark = sat(groove + slot); c = mix(c, mix(vec3(0.004), vec3(0.016, 0.013, 0.010) * (0.4 + 1.2 * s2), groove), dark); rough = mix(rough, 0.95, dark); metal *= 1.0 - dark; cav *= 1.0 - 0.75 * dark; float hd = (ax - 0.566) / 0.033; nn *= 1.0 - sat(rail + bar + dark + lip2); nn += rail * sign(a) * hd * hd * hd * hd * hd * 0.34 * vec3(TC, 0, -TS) * sl;
      }
    }
    if (ax < 1.2 && m == ${M.ASPHALT}) { // broken joint between slab and roadway, packed with sand and dry weeds
      float side = sign(lat) * 3.0 + sign(a), rough1 = vnoise(vec2(al * 46.0, side)), jw = mono ? 0.007 + 0.017 * sq(vnoise(vec2(al * 2.1, side))) + 0.011 * rough1 : 0.005 + 0.034 * sq(vnoise(vec2(al * 1.3, side))) + 0.012 * vnoise(vec2(al * 17.0, side)) * vnoise(vec2(al * 3.1, side + 5.0)), jx = ax - 0.80 - rag + (mono ? 0.004 * (vnoise(vec2(al * 31.0, side + 3.0)) - 0.5) : 0.0), jt = band(jx, -0.002, jw, ws); vec3 sand = mix(vec3(0.255, 0.215, 0.160), vec3(0.085, 0.100, 0.040), smoothstep(0.62, 0.74, vnoise(vec2(al * 1.9, side + 2.0)))) * (0.55 + 0.8 * vnoise(vec2(al * 90.0, ax * 160.0))), jc = mix(sand, vec3(0.045, 0.040, 0.034), 0.75 * smoothstep(0.010, 0.002, jx)); if (mono) jc = mix(vec3(0.014, 0.012, 0.010), sand * 0.5, smoothstep(0.72, 0.86, vnoise(vec2(al * 5.0, side + 8.0))));
      if (mono) { float spill = smoothstep(0.075, 0.0, jx) * step(0.0, jx) * smoothstep(0.30, 0.62, vnoise(vec2(al * 1.7, side + 1.0))), bit = smoothstep(0.42, 0.62, vnoise(vec2(al * 120.0, ax * 120.0))); c = mix(c, mix(vec3(0.065, 0.050, 0.036), vec3(0.30, 0.235, 0.165), vnoise(vec2(al * 70.0, ax * 75.0))), spill * mix(0.5, bit, sat(1.6 - px * 90.0)) * 0.75); } c = mix(c, jc, jt); cav *= 1.0 - 0.3 * jt; metal *= 1.0 - jt; }
    if (m == ${M.PAINT} && sub == 3) { float e = 1.0 - abs(vG.x) / max(vG.z, 0.01), cov = smoothstep(0.0, 0.55, e) * vT.z / 255.0 * (0.55 + 0.45 * n2) * (0.72 + 0.28 * mix(s.h, 0.5, sat(px * 60.0)) * 2.0); c = mix(c, vec3(0.024), sat(cov)); rough = mix(rough, 0.62, cov); } // rubber left by tyres
    else if (m == ${M.PAINT}) {
      float e = vG.z > 8.5 ? 1.0 : min(vG.z - abs(vG.x), vG.w - abs(vG.y)), pit0 = sat((1.0 - s.cav) * 1.7) * sat(1.6 - px * 90.0), inside = smoothstep(-0.5 * px - 0.002, 0.5 * px + 0.002, e + (n4 - 0.5) * 0.020 + (n3 - 0.5) * 0.014 - (mono ? 0.016 * pit0 : 0.0)); if (inside < 0.02) discard;
      // Tyres rub the paint off the tops of the stones first, so it goes thin as a fine speckle and in broad worn places, never in blots.
      float top = mix(sat((s.h - 0.225) * 13.0), 0.5, sat(px * 70.0)) * 0.55 + 0.45 * mix(vnoise(p * 47.0), 0.5, sat(px * 25.0)), gone = vT.z / 255.0 * 0.42 + 0.30 * smoothstep(0.72, 1.0, vT.z / 255.0) + 1.1 * max(0.0, vnoise(p * 1.1 + vT.w * 3.0) - 0.56) + 0.30 * (vnoise(p * 5.0 + vT.w) - 0.5), soft = 0.10 + min(0.4, px * 10.0), cov = (1.0 - 0.92 * smoothstep(-soft, soft, top - 1.0 + gone)) * inside * (1.0 - (mono ? 0.62 : 0.30) * pit0); vec3 pc = (sub == 1 ? vec3(0.655, 0.312, 0.022) : sub == 2 ? vec3(0.030) : vec3(0.66, 0.655, 0.63)) * (0.80 + 0.24 * n2); if (sub == 4 && cov < 0.15 + 0.5 * ign(gl_FragCoord.xy, uFrameNo)) discard; pc = mix(pc, pc * vec3(0.55, 0.53, 0.50), smoothstep(0.55, 0.85, n1) * 0.6);
      float brink = smoothstep(0.012, 0.002, abs(e + (n4 - 0.5) * 0.020 + (n3 - 0.5) * 0.014 - 0.002)) * sat(1.4 - px * 160.0) * (1.0 - vT.z / 320.0); c = mix(c, pc, cov); c *= 1.0 - 0.45 * brink; c = mix(c, vec3(0.035), 0.9 * k * crk * inside * step(0.0, crk)); rough = mix(rough, 0.62, cov); nn *= 1.0 - 0.45 * cov; cav = mix(cav, 1.0, cov * 0.7); }
    else if (m == ${M.PATCH}) { float e = min(vG.z - abs(vG.x), vG.w - abs(vG.y)) + (vnoise(p * 4.0) - 0.5) * 0.024; if (e < 0.0) discard; vec3 tint = sub == 0 ? vec3(0.66) : sub == 1 ? vec3(0.80, 0.79, 0.78) : sub == 2 ? vec3(1.16, 1.14, 1.08) : vec3(0.52, 0.52, 0.53); c *= mix(tint, vec3(1), vT.z / 1020.0); float seam = smoothstep(0.035, 0.012, e + (n4 - 0.5) * 0.012); c = mix(c, vec3(0.022), seam * 0.75); rough = mix(rough, 0.5, seam); }
  } else if ((m == ${M.WALK} && !planted || m == ${M.DRIVE}) && !paver) {
    vec2 sz = m == ${M.WALK} ? vec2(0.914) : vec2(1.5, 1.9), cl = g / sz, id = floor(cl), d = (0.5 - abs(fract(cl) - 0.5)) * sz; float ln = hash12(floor(g / 7.62 + 0.13)), r = hash12(id + 3.7), line = max(band(d.x, 0.0, 0.0045, qW.x), band(d.y, 0.0, 0.0045, qW.y)), soft = max(smoothstep(0.03, 0.0, d.x), smoothstep(0.03, 0.0, d.y));
    if (inG) c = c / 0.379 * refl * mix(vec3(1.03, 1.0, 0.915), vec3(1.0, 1.0, 0.96), smoothstep(0.36, 0.5, refl)) * 1.06;
    if (m == ${M.WALK} && inG) { c *= (0.95 + 0.10 * r) * (r > 0.975 ? 1.10 : r < 0.02 ? 0.88 : 1.0); c = mix(c, c * vec3(0.88, 0.83, 0.74), smoothstep(0.6, 0.1, dc) * 0.4); } else if (m == ${M.WALK}) { c *= mix(vec3(0.70, 0.69, 0.66), vec3(1.10, 1.09, 1.05), ln * ln) * mix(vec3(1.03, 1.0, 0.95), vec3(0.97, 1.0, 1.02), fract(ln * 13.0)) * (1.0 - 0.08 * step(0.5, vT.y)); c *= r > 0.965 ? 1.22 : r < 0.03 ? 0.78 : 0.94 + 0.12 * r; c = mix(c, c * vec3(0.86, 0.80, 0.70), smoothstep(0.7, 0.1, dc) * 0.5); } else if (sub == 1) { c *= inG ? vec3(0.93, 0.95, 0.97) : vec3(0.86, 0.87, 0.88); line = soft = 0.0; } else c *= inG ? vec3(0.95 + 0.08 * r) : vec3((0.76 + 0.2 * r) * 0.9);
    c *= (1.0 - 0.62 * line) * (1.0 - 0.10 * soft * n2) * (1.0 - (m == ${M.DRIVE} ? 0.06 : inG ? 0.13 : 0.34) * smoothstep(0.42, 0.75, f1) * (0.5 + 0.5 * n2)); float gum = smoothstep(0.045, 0.03, spot.x) * step(0.45, spot.z) * sat(1.5 - px * 40.0); c = mix(c, vec3(0.075, 0.072, 0.068), gum * 0.62); c *= 1.0 - 0.6 * k * crk; nn = gridN(s.n.xy) * 0.8; cav *= 1.0 - 0.4 * line; }
  else if (paver) {
    float jw = 0.0048 + 0.003 * pr2, j = 1.0 - (1.0 - band(pd.x, 0.0, jw, gF.x)) * (1.0 - band(pd.y, 0.0, jw, gF.y)), far = sat(max(gF.x, gF.y) * 14.0 - 0.6), worn = m == ${M.BRICK} ? 1.0 : 0.0, ab = m == ${M.BRICK} ? abs(vG.z) : 9.0, edge = m == ${M.BRICK} ? vG.w : 1.0; float drift = sat(0.5 + 1.5 * (vnoise(vG.xy * 1.35 + vT.y * 0.7) - 0.5) + 0.6 * (vnoise(vG.xy * 3.4 + 7.0) - 0.5) + 0.26 * (pr - 0.5)); vec3 b = mix(vec3(0.182, 0.094, 0.080), vec3(0.132, 0.087, 0.086), drift) * (0.93 + 0.14 * pr2); if (pr > 0.985) b *= 1.22; else if (pr < 0.012) b *= 0.74; // one brick is much like the next: what changes, over half a metre or so, is how far they have weathered from red to mauve
    float wheel = exp(-sq((ab - 0.72) / 0.42)) * worn; b = mix(b, vec3(0.110, 0.084, 0.094) * (0.8 + 0.4 * pr), wheel * (0.50 + 0.35 * n1)); b = mix(b, b * vec3(1.18, 0.95, 0.88), smoothstep(1.35, 2.0, ab) * worn * 0.8); // tyres leave two purple-grey bands and redder margins
    float tn = 0.80 + 0.42 * f1; c = b * (s.col * 2.0) * tn; c = mix(c, mix(vec3(0.232, 0.205, 0.172), vec3(0.074, 0.064, 0.051), smoothstep(0.28, 0.72, n1 + 0.22 * (0.45 - wheel))), j * 0.85); c = mix(c, mix(vec3(0.156, 0.092, 0.084), vec3(0.117, 0.086, 0.094), wheel * 0.8) * tn, far * 0.85); c = mix(c, vec3(0.10, 0.082, 0.062), smoothstep(0.35, 0.0, edge + 0.2 * (n1 - 0.5)) * 0.55);
    float cut = m == ${M.BRICK} ? band(vCut * 0.005 + 0.010 * (n4 - 0.5), -0.021, 0.021, px) : 0.0; c = mix(c, vec3(0.050, 0.043, 0.040) * (0.75 + 0.5 * n2), cut * 0.82); // where two panels meet
    vec2 e = sign(pf) * smoothstep(0.012, 0.0, pd - jw) * 0.38; nn = vec3((s.n.xy + (vec2(pr, pr2) - 0.5) * 0.05 + e) * (1.0 - far), 0.0); rough = mix(mix(0.84, 0.70, wheel), 0.95, j); cav = mix(cav, 0.45, j * (1.0 - far)); }
  else if (m == ${M.LOT} || planted) {
    if (L == ${SURF.GRASS}) { vec3 b = mix(vec3(0.026, 0.038, 0.014), vec3(0.070, 0.085, 0.030), smoothstep(0.05, 0.17, lot + (n1 - 0.5) * 0.05)); b = mix(b, vec3(0.150, 0.122, 0.062), 0.55 * smoothstep(0.52, 0.80, f1 + 0.25 * n1)); c = b * mix(1.0, lum(s.col) / 0.060, 0.75) * (0.75 + 0.5 * n2); }
    else if (L == ${SURF.MULCH}) c = mix(vec3(0.062, 0.046, 0.033), vec3(0.150, 0.120, 0.086), smoothstep(0.05, 0.19, lot)) * mix(vec3(1.0), s.col / 0.075, 0.8) * (0.7 + 0.6 * f1);
    else if (inG) { vec3 ch = photo / max(lum(photo), 0.02); float hi = max(photo.r, max(photo.g, photo.b)), lo = min(photo.r, min(photo.g, photo.b)); vec2 sl = abs(fract(g / 1.52 + hash12(floor(p / 17.0))) - 0.5) * 1.52; c = c / 0.379 * refl * mix(vec3(1.03, 1.0, 0.93), clamp(ch, 0.5, 1.7), 0.8 * smoothstep(0.30, 0.52, (hi - lo) / (hi + 0.02))) * (0.86 + 0.28 * f1) * (1.0 - 0.30 * max(band(0.76 - sl.x, 0.0, 0.006, px), band(0.76 - sl.y, 0.0, 0.006, px))); }
    else { vec2 sl = abs(fract(g / vec2(1.5, 1.2) + hash12(floor(p / 11.0))) - 0.5) * vec2(1.5, 1.2); c = vec3(0.335, 0.318, 0.290) * mix(0.62, 1.10, smoothstep(0.16, 0.55, lot)) * s.col / 0.37 * (0.72 + 0.5 * f1) * (1.0 - 0.35 * max(band(0.75 - sl.x, 0.0, 0.006, px), band(0.6 - sl.y, 0.0, 0.006, px))); } }
  else if (m == ${M.CURB}) {
    float a1 = vnoise(vec2(vG.x * 0.7, 3.0)), a2 = vnoise(vec2(vG.x * 6.0, vG.y * 5.0)), a3 = vnoise(vec2(vG.x * 26.0, vG.y * 14.0)); c *= vec3(0.84, 0.82, 0.77) * (0.70 + 0.4 * a1) * (0.86 + 0.28 * a2); float j = abs(fract(vG.x / 3.05) - 0.5) * 3.05; c *= 1.0 - 0.5 * band(1.525 - j, -0.005, 0.005, gF.x);
    if (sub > 0) { vec3 pc = sub == 1 ? vec3(0.30, 0.036, 0.028) : sub == 2 ? vec3(0.62, 0.38, 0.03) : sub == 3 ? vec3(0.60, 0.60, 0.57) : vec3(0.03, 0.09, 0.30); c = mix(c, pc * (0.7 + 0.4 * a2), smoothstep(0.18, 0.40, 0.55 * a2 + 0.45 * a3 + 0.25 * (a1 - 0.4)) * 0.9); }
    c *= 1.0 - smoothstep(0.55, 0.25, vG.y) * 0.42 * smoothstep(0.35, 0.8, n2); c = mix(c, vec3(0.052, 0.046, 0.038), smoothstep(0.26, 0.0, vG.y) * 0.75); }
  else if (m == ${M.WALL} || m == ${M.KERB}) {
    // Cast concrete that has stood outside for decades. The sections differ a little in tone, rain has drawn dark runs from the top edge, soil splashes the foot, lichen dulls the level parts. vG: along, height above the ground, full height.
    bool poured = m == ${M.KERB}; float style = hash12(floor(p / 9.0)), al = vG.x, H = poured ? vG.z : 9.0, down = H - vG.y, part = floor(al / 2.4), broad = vnoise(vec2(al * 0.55, vG.y * 0.8 + 3.0));
    c *= (poured ? (sub == 1 ? vec3(0.66, 0.615, 0.545) : sub == 2 ? vec3(0.84, 0.80, 0.72) : sub == 3 ? mix(vec3(0.74, 0.715, 0.655), vec3(0.60, 0.635, 0.665), step(0.55, hash12(vec2(floor(al / 7.2), 8.0)))) : vec3(0.80, 0.765, 0.69)) * (0.93 + 0.14 * hash12(vec2(part, 3.0))) : L == ${SURF.CONCRETE} ? vec3(0.76, 0.735, 0.68) : mix(vec3(1.25, 1.18, 1.02), vec3(0.82, 0.80, 0.76), fract(style * 17.0))) * (0.80 + 0.24 * f1 + 0.12 * broad);
    if (frm == 2) {
      float run = smoothstep(0.52, 0.86, vnoise(vec2(al * 6.5, 2.0)) * 0.72 + 0.28 * vnoise(vec2(al * 21.0, vG.y * 2.5))), len = 0.10 + 0.55 * vnoise(vec2(al * 2.3, 9.0)); c *= 1.0 - (poured ? 0.40 : 0.30) * run * smoothstep(len, 0.0, down) * (poured ? 1.0 : 0.0) - (poured ? 0.16 * smoothstep(0.07, 0.0, down) : 0.18 * run);
      c = mix(c, vec3(0.085, 0.074, 0.056), smoothstep(poured ? 0.13 : 0.22, 0.0, vG.y + 0.05 * (n3 - 0.5)) * 0.5); if (poured) c *= 1.0 - 0.62 * band((0.5 - abs(fract(al / 2.4) - 0.5)) * 2.4, 0.0, 0.0065, px); }
    else c = mix(c, vec3(0.115, 0.108, 0.078), 0.42 * smoothstep(0.42, 0.78, 0.6 * n2 + 0.4 * n3)); }
  else if (m == ${M.STAIR}) c *= (sub == 2 ? vec3(0.60, 0.40, 0.37) : vec3(0.78)) * (0.75 + 0.4 * f1);
  else if (m == ${M.COVER}) {
    vec2 u = vG.xy; vec3 iron = mix(vec3(0.058, 0.050, 0.045), vec3(0.120, 0.098, 0.082), n3) * (0.8 + 0.4 * n4); metal = 0.45; rough = 0.55; nn = vec3(0); cav = 1.0;
    if (sub < 2) { float R = vG.z * 0.98, r = length(u); if (r > R) discard; float q = r / R, an = atan(u.y, u.x), pat = sub == 0 ? smoothstep(0.35, 0.5, abs(fract(r * 17.0) - 0.5) * 2.0) * smoothstep(0.25, 0.4, abs(fract(an * 4.0 / PI + step(0.5, fract(r * 8.5)) * 0.5) - 0.5) * 2.0) : 0.5; c = iron * (0.72 + 0.6 * pat * step(q, 0.8) * sat(1.0 - px * 40.0) + 0.25 * step(0.83, q)) * (1.0 - 0.8 * band(r, R * 0.80, R * 0.83, px)); }
    else if (sub == 2) { float bar = smoothstep(0.30, 0.22, abs(fract(u.y / 0.052) - 0.5)), o = sat(bar + step(vG.z - 0.03, abs(u.x)) + step(vG.w - 0.03, abs(u.y)) + step(abs(u.x), 0.012)); c = mix(vec3(0.006), iron * 1.1, o); metal = 0.4 * o; cav = mix(0.2, 1.0, o); }
    else { float e = min(vG.z - abs(u.x), vG.w - abs(u.y)); if (sub == 3) { c = mix(s.col * 0.62 * (0.8 + 0.4 * n3), iron, smoothstep(0.034, 0.028, length(u - vec2(0.0, 0.05)))); metal = 0.0; rough = 0.9; } else { vec2 q = u * 26.0, h = fract(vec2(q.x + q.y, q.y - q.x) * 0.707) - 0.5; c = mix(vec3(0.16, 0.155, 0.15), vec3(0.27, 0.265, 0.26), smoothstep(0.2, 0.06, min(abs(h.x), abs(h.y))) * sat(1.0 - px * 50.0)) * (0.75 + 0.5 * n3); metal = 0.5; rough = 0.48; } c *= 1.0 - 0.75 * band(e, 0.012, 0.02, px); } }
  else if (m == ${M.TILE}) { vec2 f = fract(vG.xy / 0.06) - 0.5, tl = abs(fract(vG.xy / 0.305 + 0.5) - 0.5) * 0.305; float r = length(f), nr = sat(1.0 - px * 30.0), dome = smoothstep(0.24, 0.15, r); c = vec3(0.70, 0.385, 0.030) * (0.72 + 0.3 * n2); c = mix(c, vec3(0.16, 0.13, 0.09), (0.18 + 0.35 * n1) * (1.0 - dome * nr * 0.8)) * (1.0 - 0.4 * max(band(tl.x, 0.0, 0.003, px), band(tl.y, 0.0, 0.003, px))); nn = gridN(f / max(r, 1e-3) * smoothstep(0.13, 0.19, r) * smoothstep(0.26, 0.2, r) * nr * 0.7); rough = 0.72; cav = 1.0; }
  if (m == ${M.STAIR}) { float part = vT.z; if (part < 0.5) c *= (1.0 + (sub == 1 ? -0.14 : 0.18) * smoothstep(0.035, 0.0, vG.z - vG.y)) * (0.72 + 0.28 * smoothstep(0.0, 0.12, vG.y)); else if (part < 1.5) c *= 0.82; if (paver && part < 0.5) nn = vec3(0); }
  // surface normal: flat surfaces tilt in the ground plane, upright ones in their own face
  vec3 d3; if (frm == 2) { vec3 T = normalize(cross(vec3(0, 1, 0), vec3(N.x, 0.0, N.z) + vec3(1e-4, 0, 0))); d3 = T * nn.x + vec3(0, 1, 0) * nn.y * (1.0 - N.y); } else if (frm == 0) d3 = vec3(nn.x, 0.0, nn.z == 0.0 ? nn.y : nn.z); else d3 = nn.z == 0.0 && m != ${M.WALK} && m != ${M.DRIVE} && !road && m != ${M.TILE} ? gridN(nn.xy) : vec3(nn.x, 0.0, nn.z);
  writeG(max(c, vec3(0.002)), normalize(N + d3 * 0.9 * near), sat(rough + 0.06 * (1.0 - near)), metal, flag, aux, mix(1.0, cav, 0.35 + 0.65 * near));
}`;

export function groundMaterial(engine) {
  return gMaterial({ name: 'ground', side: THREE.DoubleSide, uniforms: { ...naip, ...surfaces(engine), ...hydeLine }, frag: FRAG, vert: /* glsl */`
    in vec3 position; in vec4 normal; in vec4 aG; in vec4 aT;
    #ifndef SHADOW
    out vec4 vG; out float vCut; flat out vec4 vT;
    #endif
    void main() {
    #ifndef SHADOW
      vG = aG; vT = aT; vCut = aT.z;
    #endif
      emit(position, position, normalize(normal.xyz)); }` });
}
export function buildStreets(engine, items, info, tone, maps = []) {
  { const none = new THREE.DataTexture(new Uint8Array([140, 0, 0, 255]), 1, 1); none.needsUpdate = true; [hydeLine.tGRoad.value, hydeLine.tGWalk.value, hydeLine.tGKind.value] = [0, 1, 2].map(i => { const t = maps[i]; if (!t) return none; t.format = i < 2 ? THREE.RedFormat : THREE.RGFormat; return t; }); }
  { const ok = tone?.byteLength === 416 * 528, t = new THREE.DataTexture(ok ? new Uint8Array(tone) : new Uint8Array([128]), ok ? 416 : 1, ok ? 528 : 1, THREE.RedFormat); t.minFilter = t.magFilter = THREE.LinearFilter; t.unpackAlignment = 1; t.needsUpdate = true; hydeLine.tTone.value = t; }
  // Table of the Hyde Street centreline in grid axes, so paint can stop at the rails.
  const n = 256, d = new Float32Array(n), C = 0.986564, S = 0.163374, g = info.median.map(p => [p[0] * C - p[2] * S, p[0] * S + p[2] * C]).sort((a, b) => a[1] - b[1]);
  for (let i = 0, k = 0; i < n; i++) { const v = hydeLine.uHyde.value.x + (i + 0.5) / n * hydeLine.uHyde.value.y; while (k < g.length - 2 && g[k + 1][1] < v) k++; const t = (v - g[k][1]) / (g[k + 1][1] - g[k][1]); d[i] = t < -20 || t > 20 ? 999 : g[k][0] + (g[k + 1][0] - g[k][0]) * t; }
  const t = new THREE.DataTexture(d, n, 1, THREE.RedFormat, THREE.FloatType); t.minFilter = t.magFilter = THREE.LinearFilter; t.needsUpdate = true; hydeLine.tHyde.value = t;
  const m = groundMaterial(engine), geo = items.map(it => { const b = new THREE.BufferGeometry(), a = it.data; b.setAttribute('position', new THREE.BufferAttribute(a.position.array, 3)); b.setAttribute('normal', new THREE.BufferAttribute(a.normal.array, 4, true)); b.setAttribute('aG', new THREE.BufferAttribute(a.aG.array, 4)); b.setAttribute('aT', new THREE.BufferAttribute(a.aT.array, 4, false)); b.setIndex(new THREE.BufferAttribute(a.index.array, 1)); return b; });
  for (const g of geo) gather(engine, m, g); return { material: m };
}
// Walking heights: the ground meshes drawn into a grid, so people, cars and trees stand on what is actually there.
export function heightGrid(items, box, res) {
  const W = Math.round((box[2] - box[0]) / res), H = Math.round((box[3] - box[1]) / res), h = new Float32Array(W * H).fill(-1e4), c = new Uint8Array(W * H).fill(255);
  for (const it of items) { const p = it.data.position.array, t = it.data.aT.array, ix = it.data.index.array; for (let q = 0; q < ix.length; q += 3) {
    const a = ix[q], b = ix[q + 1], d = ix[q + 2], m = t[a * 4]; if (m === M.WALL || m >= M.PAINT && m !== M.KERB) continue; const ax = p[a * 3], ay = p[a * 3 + 1], az = p[a * 3 + 2], bx = p[b * 3], by = p[b * 3 + 1], bz = p[b * 3 + 2], cx = p[d * 3], cy = p[d * 3 + 1], cz = p[d * 3 + 2], w = (bz - cz) * (ax - cx) + (cx - bx) * (az - cz); if (Math.abs(w) < 1e-7) continue;
    const i0 = Math.max(0, Math.ceil((Math.min(ax, bx, cx) - box[0]) / res - 0.5)), i1 = Math.min(W - 1, Math.floor((Math.max(ax, bx, cx) - box[0]) / res - 0.5)), k0 = Math.max(0, Math.ceil((Math.min(az, bz, cz) - box[1]) / res - 0.5)), k1 = Math.min(H - 1, Math.floor((Math.max(az, bz, cz) - box[1]) / res - 0.5));
    for (let k = k0; k <= k1; k++) { const z = box[1] + (k + 0.5) * res; for (let i = i0; i <= i1; i++) { const x = box[0] + (i + 0.5) * res, u = ((bz - cz) * (x - cx) + (cx - bx) * (z - cz)) / w, v = ((cz - az) * (x - cx) + (ax - cx) * (z - cz)) / w; if (u < -1e-4 || v < -1e-4 || u + v > 1.0001) continue; const y = u * ay + v * by + (1 - u - v) * cy, o = k * W + i; if (y > h[o]) { h[o] = y; c[o] = m; } } }
  } }
  return { box, res, W, H, h, c, at(x, z) { // smooth between samples, except across ledges, where the nearer side wins
    const fx = (x - box[0]) / res - 0.5, fz = (z - box[1]) / res - 0.5, i = Math.floor(fx), k = Math.floor(fz); if (i < 0 || k < 0 || i >= W - 1 || k >= H - 1) return null; const u = fx - i, v = fz - k, o = k * W + i, a = h[o], b = h[o + 1], c0 = h[o + W], d = h[o + W + 1], near = h[(v > 0.5 ? o + W : o) + (u > 0.5 ? 1 : 0)];
    if (near < -9e3) return null; if (Math.max(a, b, c0, d) - Math.min(a, b, c0, d) > 0.3) return near; return (a * (1 - u) + b * u) * (1 - v) + (c0 * (1 - u) + d * u) * v; }, kind(x, z) { const i = Math.floor((x - box[0]) / res), k = Math.floor((z - box[1]) / res); return i < 0 || k < 0 || i >= W || k >= H ? 255 : c[k * W + i]; } };
}
export { M as GROUND };
