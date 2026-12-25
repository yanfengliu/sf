import * as THREE from 'three';
import { gMaterial } from '../../engine/materials.js';
import { SURF, SURF_GLSL, surfaces } from '../surfaces.js';
import { INSIDE, eyes } from './inside.js';
import { LETTERS } from '../things/letters.js';

// The surface of the decks. A table tells for every station (4 m) where the painted lines run, where the edge lines are and how light the deck is; the shader reads the two stations around a place.
// Asphalt and concrete are told apart by the laser (tools/bake/freeways/stone.mjs), how light they are by the aerial photo: young asphalt reflects 0.13 to 0.22 there, old one up to 0.35, concrete 0.35 to 0.45.
export const LINE = [0, 0.15, 0.15, 0.15, 0.15, 0.15]; // metres wide, by kind
const VERT = /* glsl */`
in vec3 position, aRoad; in vec4 normal; out vec2 vR; flat out float vFirst;
void main() { vR = aRoad.xy; vFirst = aRoad.z; emit((modelMatrix * vec4(position, 1.0)).xyz, (modelMatrix * vec4(position, 1.0)).xyz, normal.xyz); }`;
const FRAG = /* glsl */`
in vec2 vR; flat in float vFirst; uniform highp usampler2D tTable; uniform highp int uMarks; ${SURF_GLSL} ${INSIDE} ${LETTERS}
uvec4 at(int i) { return texelFetch(tTable, ivec2(i & 1023, i >> 10), 0); }
float off(uint v) { return float(int(v & 8191u) - 4096) * 0.01; }
float sq(float x) { return x * x; }
void main() {
  float s = vR.x, l = vR.y, f = max(0.0, s * 0.25); int i = int(f), A = (int(vFirst + 0.5) + i) * 3; float t = f - float(i);
  vec2 dl = vec2(dFdx(l), dFdy(l)), ds = vec2(dFdx(s), dFdy(s)), pX = dFdx(vWorld.xz), pY = dFdy(vWorld.xz); float wl = abs(dl.x) + abs(dl.y) + 1e-5, ws = abs(ds.x) + abs(ds.y) + 1e-5, px = max(length(pX), length(pY));
  vec3 N = normalize(vN), V = normalize(uCam - vWorld);
  uvec4 a0 = at(A), a1 = at(A + 1), a2 = at(A + 2), b0 = at(A + 3), b1 = at(A + 4), b2 = at(A + 5); if ((a2.y & 7u) != (b2.y & 7u) && (b2.y & 4u) != 0u) b2 = a2;
  bool last = (a2.y >> 30 & 1u) > 0u; if (last) { b0 = a0; b1 = a1; b2 = a2; } // behind the last station the table goes on with another road
  float e0 = mix(off(a2.x), off(b2.x), t), e1 = mix(off(a2.x >> 13), off(b2.x >> 13), t);
  // ---- the lines: how much of this pixel is painted, and between which two of them it lies
  float paint = 0.0, gold = 0.0, knob = 0.0, tape = 0.0; bool taped = (a2.y >> 19 & 1u) > 0u; float L0 = -99.0, L1 = 99.0; int lane = 0;
  for (int k = 0; k < 8; k++) {
    uint a = k < 4 ? a0[k] : a1[k - 4], b = k < 4 ? b0[k] : b1[k - 4]; if ((a >> 24 & 1u) == 0u && !last || (b >> 25 & 1u) == 0u) continue; float x = mix(off(a), off(b), t), d = l - x; uint kind = a >> 13 & 7u; if (d >= 0.0 && x > L0) { L0 = x; lane = k; } if (d < 0.0 && x < L1) L1 = x;
    float w = 0.5 * wl + 0.09; if (kind == 0u || abs(d) > w) continue; float on = band(d, -0.075, 0.075, wl);
    if (kind > 1u) { float beat = kind == 2u ? 14.63 : kind == 3u ? 7.32 : kind == 4u ? 4.57 : 3.66, len = kind == 2u ? 3.66 : kind == 3u ? 2.6 : 0.91, go = 4.0 / beat, qa = float(a >> 16 & 255u) / 256.0, qb = float(b >> 16 & 255u) / 256.0, step1 = !last && (b >> 13 & 7u) == kind ? go + fract(qb - qa - go + 0.5) - 0.5 : go, q = qa + step1 * t, u = (fract(q + 0.5) - 0.5) * beat; float W = min(ws, beat); if (kind == 2u && taped) tape = max(tape, band(d, -0.07, 0.07, wl) * mix(band(u + 3.75, -1.83, 1.83, W), 0.25, smoothstep(beat * 0.45, beat * 0.9, ws))); /* new concrete: a black strip behind every white one */ if (kind == 2u) knob = max(knob, band(d, -0.05, 0.05, wl) * band(abs(abs(u) - beat * 0.5), -9.0, 0.05, W)); on *= mix(band(abs(u), -9.0, len * 0.5, W), len / beat, smoothstep(beat * 0.45, beat * 0.9, ws)); }
    if (on > paint) { paint = on; gold = float(a >> 26 & 1u); }
  }
  // ---- what else is painted: trapezoids and words, the ones of this station (marks.js)
  uint mk = a2.w >> 10; int mq = int(mk >> 16 & 15u), mw = int(mk >> 20 & 3u), m0 = uMarks + int(mk & 65535u) * 2;
  for (int k = 0; k < mq + mw; k++) {
    vec4 q0 = uintBitsToFloat(at(m0 + k * 2)), q1 = uintBitsToFloat(at(m0 + k * 2 + 1)); float y = 0.0, on;
    if (k < mq) { y = q0.x > 500.0 ? 1.0 : 0.0; vec2 p = vec2(l - q0.x + 1000.0 * y, s - q0.y), a = q0.zw, b = q1.xy; float det = a.x * b.y - a.y * b.x, u = (p.x * b.y - p.y * b.x) / det, v = (a.x * p.y - a.y * p.x) / det; det = abs(det);
      float wu = (abs(dl.x * b.y - ds.x * b.x) + abs(dl.y * b.y - ds.y * b.x)) / det + 1e-5, wv = (abs(a.x * ds.x - a.y * dl.x) + abs(a.x * ds.y - a.y * dl.y)) / det + 1e-5, w = mix(q1.z, q1.w, sat(v * 0.5 + 0.5)); on = band(u, -w, w, wu) * band(v, -1.0, 1.0, wv); }
    else on = letters(wordAt(int(q1.x)), (vec2(l, s) - q0.xy) / q0.zw, vec2(dl.x, ds.x) / q0.zw, vec2(dl.y, ds.y) / q0.zw);
    if (on > paint) { paint = on; gold = y; } }
  // ---- the deck itself
  vec3 ta = vec3(a2.zzz >> uvec3(0, 8, 16) & 255u), tb = vec3(b2.zzz >> uvec3(0, 8, 16) & 255u), tn = mix(ta, tb, t) / 400.0; float across = sat((l - e0) / max(1.0, e1 - e0)), tone = across < 0.5 ? mix(tn.x, tn.y, across * 2.0) : mix(tn.y, tn.z, across * 2.0 - 1.0);
  bool stone = (a2.y & 16u) > 0u, up = (a2.y & 3u) == 1u;
  vec2 uv = vec2(l, s), uX = vec2(dl.x, ds.x), uY = vec2(dl.y, ds.y); float near = sat(1.3 - px * 14.0), n1 = vnoise(vWorld.xz * 0.23), n2 = vnoise(vec2(l * 1.7, s * 0.31) + vFirst), n3 = vnoise(vec2(l * 6.0, s * 1.1));
  Surf q = surf(stone ? ${SURF.SLAB} : ${SURF.ASPHALT}, uv, uX, uY); vec3 c = q.col / (stone ? vec3(0.393, 0.356, 0.298) : vec3(0.146)); float rough = q.rough, cav = q.cav;
  float light = tone * (stone ? 0.52 : mix(0.78, 0.43, smoothstep(0.15, 0.36, tone))); c = mix(vec3(1.0), c, near) * light * (stone ? vec3(1.02, 1.0, 0.95) : vec3(1.0, 1.0, 1.015)) * (0.94 + 0.12 * n1);
  // wheel tracks and the drip line of every lane; the shoulders are paler and dirtier towards the barrier
  float wide = L1 - L0, in1 = l > e0 && l < e1 ? 1.0 : 0.0, u = wide > 2.2 && wide < 5.5 ? (l - L0) / wide * 3.66 - 1.83 : 9.0, wheel = exp(-sq((abs(u) - 0.90) / 0.30)), oil = exp(-sq(u / 0.42)); float own = hash12(vec2(float(lane), floor(s / 90.0) + vFirst));
  c *= 1.0 + in1 * (stone ? -0.10 * wheel * (0.6 + 0.8 * n2) - 0.16 * oil * (0.4 + 1.2 * n2) : 0.09 * wheel * (0.5 + n2) - 0.15 * oil * (0.3 + 1.2 * n2)) + (own - 0.5) * 0.05;
  float side = l < e0 ? e0 - l : l > e1 ? l - e1 : 0.0; c *= 1.0 - 0.16 * smoothstep(0.7, 2.6, side) * (0.5 + n3);
  if (stone) { // panels: a joint every 4.6 m and along the lane lines; on viaducts the deck is one sheet with a seal at every other column
    float cj = up ? 9.0 : (0.5 - abs(fract(s / 4.57) - 0.5)) * 4.57, lj = up ? 9.0 : min(l - L0, L1 - l), jt = max(band(cj, -0.004, 0.004, ws), band(lj, -0.004, 0.004, wl)); c *= 1.0 - 0.72 * jt; if (!up) c *= 0.965 + 0.07 * hash12(vec2(floor(s / 4.57), float(lane) + vFirst)); }
  else { // cracks poured full of tar: some run across a lane, some along it
    vec2 cell = vec2(float(lane), floor(s / 11.0)); float h1 = hash12(cell + vFirst), h2 = hash12(cell * 1.7 + 31.0), at0 = (0.15 + 0.7 * h2) * 11.0 + 0.5 * (vnoise(vec2(l * 0.9, h1 * 90.0)) - 0.5) + 0.12 * vnoise(vec2(l * 5.0, h2 * 50.0)), dc = abs(s - cell.y * 11.0 - at0), dw = abs(l - L0 - (0.2 + 0.6 * h1) * 3.6 - 0.4 * (vnoise(vec2(s * 0.35, h2 * 70.0)) - 0.5) - 0.07 * vnoise(vec2(s * 3.0, 4.0))); float old = smoothstep(0.24, 0.33, tone), fat = 0.028 + 0.045 * old * vnoise(vec2(l * 2.0, s * 0.8)); float tar = in1 * max(h1 < 0.22 + 0.30 * old ? band(dc, -9.0, fat, ws) : 0.0, h2 > 0.80 - 0.35 * old ? band(dw, -9.0, fat, wl) : 0.0); c *= 1.0 - 0.58 * tar; rough = mix(rough, 0.42, tar); }
  // ---- joints of the viaducts: a seal in a narrow gap, between strips of younger concrete
  if ((a2.w & 255u) > 0u) { float dj = abs((float(a2.w & 255u) - 1.0) / 254.0 * 4.0 - (s - float(i) * 4.0)), wide = (a2.w >> 8 & 3u) > 1u ? 0.055 : 0.022; c *= 1.0 + (0.10 + 0.25 * (n3 - 0.5)) * band(dj, -9.0, (a2.w >> 8 & 3u) > 1u ? 0.42 : 0.24, ws); c = mix(c, vec3(0.03), 0.85 * band(dj, -9.0, wide, ws)); }
  // ---- paint: thermoplastic with glass beads, worn where wheels cross it. The left edge of a one-way road is yellow.
  float worn = smoothstep(0.30, 0.75, vnoise(vec2(l * 40.0, s * 9.0)) * 0.55 + n3 * 0.45 + 0.10); vec3 white = mix(vec3(0.66, 0.655, 0.63), vec3(0.60, 0.35, 0.055), gold) * (0.86 + 0.14 * n1); c = mix(c, vec3(0.030), tape * (1.0 - 0.45 * worn)); paint = max(paint, knob); paint *= mix(0.90, 0.72 + 0.28 * worn, near); c = mix(c, white, paint); rough = mix(rough, 0.62, paint * 0.8);
  vec3 nn = normalize(N + (vec3(q.n.x, 0.0, q.n.y)) * near * (1.0 - 0.7 * paint) * 0.8); float open = mix(1.0, cav, near * (1.0 - paint * 0.6)), aux = 0.0;
  if ((a2.y | b2.y) >> 8 > 0u) { uint ua = a2.y >> 8 & 255u, ub = b2.y >> 8 & 255u; int kind = int((ua > 0u ? a2.y : b2.y) >> 16 & 7u); float da = ua > 0u ? float(ua) - 17.0 : -12.0, db = ub > 0u ? float(ub) - 17.0 : -12.0; vec2 light = inside(mix(da, db, t), kind); c *= lampHue(light, kind); aux = light.y * (kind > 2 ? 2.0 : 1.0); open *= light.x; } // in a tunnel. The lamps of the old ones hang over the road and shine straight down on it
  writeG(c, nn, rough, 0.0, 0.0, aux, open);
}`;
export function deckMaterial(engine, table, words) { const t = new THREE.DataTexture(table.data, table.W, table.H, THREE.RGBAIntegerFormat, THREE.UnsignedIntType); t.internalFormat = 'RGBA32UI'; t.minFilter = t.magFilter = THREE.NearestFilter; t.needsUpdate = true; const u = { ...surfaces(engine), tTable: { value: t }, uMarks: { value: table.marks }, ...words, ...eyes }; return Object.assign(gMaterial({ vert: VERT, frag: FRAG, uniforms: u, side: THREE.FrontSide, shadowSide: THREE.DoubleSide, name: 'freeway' }), { table: t }); }
