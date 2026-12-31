import * as THREE from 'three';
import { gMaterial, FLAG } from '../../../../engine/materials.js';
import { LMSUN, sunU } from '../material.js';
import { styleTexture } from '../styles.js';
import { TAGS } from '../tags.js';
import { CELL, DECK, STRUTS } from './plan.js';

// The steel of the Golden Gate Bridge from close by: plates and their seams, rows of rivets, paint that is renewed all the time. With uIn at 0 it paints what the material of all landmarks (../material.js) paints, to the last digit of the weather, so it can take that one's place without anybody seeing it; every line and every rivet is averaged over the pixel and so comes in by itself as one gets nearer.
//   as it is      the towers: corners in metres of the city, u and v as body.js writes them
//   PLACED        fittings of a tower: corners in metres from its foot, the mesh stands where the tower stands
//   MANY          pieces that come again and again along a cable: iO where, and how much longer than drawn; iA the way along it, and a number of its own; iB level across it, and how much higher than drawn
export const steelU = { uIn: { value: 0 } };
const VERT = /* glsl */`
in vec3 position; in vec4 normal; in vec2 uv; in vec4 aCol, aTag;
#ifdef MANY
in vec4 iO, iA, iB;
#endif
#ifndef SHADOW
out vec4 vC; out vec2 vT; flat out vec4 vS; out float vA;
#endif
void main() {
#ifndef SHADOW
  vC = aCol; vT = uv; vS = aTag; vA = normal.w;
#endif
#ifdef PLACED
  vec3 r = relTo(modelMatrix[3].xyz) + mat3(modelMatrix) * position; emitRel(r, uCam + (r + uCamLo), mat3(modelMatrix) * normal.xyz);
#elif defined(MANY)
  vec3 a = iA.xyz, b = iB.xyz, c = cross(b, a), r = relTo(iO.xyz) + a * (position.x * iO.w) + c * (position.y * iB.w) + b * position.z; emitRel(r, uCam + (r + uCamLo), normalize(a * (normal.x / iO.w) + c * (normal.y / iB.w) + b * normal.z));
#ifndef SHADOW
  vT.x *= iO.w; vS.z = iA.w;
#endif
#else
  emit(position, position, normal.xyz);
#endif
}`;
const FRAG = /* glsl */`
in vec4 vC; in vec2 vT; flat in vec4 vS; in float vA; uniform sampler2D tSty; uniform float uIn, uTile; ${LMSUN} ${TAGS}
vec3 lin(vec3 c) { return c * (c * (c * 0.305306011 + 0.682171111) + 0.012522878); }
float I(float x, float a, float b) { return floor(x) * (b - a) + clamp(fract(x), a, b) - a; }
float cov(float x, float w, float a, float b) { if (b <= a) return 0.0; return mix((I(x + 0.5 * w, a, b) - I(x - 0.5 * w, a, b)) / w, b - a, smoothstep(0.55, 1.25, w)); }
float bars(float x, float w, float t) { return cov(x + 0.5, w, 0.5 - 0.5 * t, 0.5 + 0.5 * t); }
// Share of a pixel w wide that a single line t wide covers, x away from it.
float line(float x, float t, float w) { return clamp((0.5 * (t + w) - abs(x)) / w, 0.0, min(t / w, 1.0)); }
// ---- rivets ----
// A head is 37 mm wide and 16 high. As a bump it is blurred by the pixel, so it tilts the paint less and less the smaller it gets; the shade it throws is a longer spot beside it, blurred the same way. gS: slope of the paint, gK: how much sun is left, gO: how much light of the sky is gone.
const float RV = 8.6e-6, RS = 8.5e-5; // half the volume of a head, and the width of its bump, squared
vec2 gS, gR, gL; vec3 gQ; float gK, gA, gD, gO;
void rivet(vec2 d, float m) {
  vec2 q = d * d / gR; float e = exp(-0.5 * (q.x + q.y)) / (6.2832 * sqrt(gR.x * gR.y)); gS += m * RV * e * d / gR; gO += m * 1.7e-4 * e; // it also takes a little light from the sky off the plate round it
  vec2 c = d - gL * 0.5; gK *= 1.0 - m * min(gA / (6.2832 * sqrt(gD)) * exp(-0.5 * (gQ.z * c.x * c.x - 2.0 * gQ.y * c.x * c.y + gQ.x * c.y * c.y) / gD), 0.9); }
// Rows: x across the row, y along it, p from rivet to rivet. up: the row runs upwards, along: it runs along u.
void up(float x, float y, float p, float m) { float f = 1.0 - smoothstep(0.24, 0.42, sqrt(gR.y) / p); if (f * m > 0.0 && abs(x) < 0.16) rivet(vec2(x, (fract(y / p) - 0.5) * p), f * m); }
void along(float x, float y, float p, float m) { float f = 1.0 - smoothstep(0.24, 0.42, sqrt(gR.x) / p); if (f * m > 0.0 && abs(x) < 0.16) rivet(vec2((fract(y / p) - 0.5) * p, x), f * m); }
// Where somebody has been over the paint again with brush or roller: patches with ragged edges, most of them along the plates. p: metres on the wall, c: how large the squares are that hold one at most, many: in what share of them there is one. x: how far this spot belongs to a patch, y: which shade it has.
vec2 touched(vec2 p, vec2 c, float many, float id, float w) {
  vec2 i = floor(p / c), f = p - i * c; float h = hash12(i * 1.71 + id), q = hash12(i * 0.93 + id + 5.7), r = (vnoise(p * 9.0 + id) - 0.5) * 0.09 + (vnoise(p * vec2(31.0, 5.0)) - 0.5) * 0.03; vec2 a = c * vec2(0.42 * hash12(i + id + 1.3), 0.5 * hash12(i + id + 2.9)), b = c * (1.0 - vec2(0.42 * hash12(i + id + 4.1), 0.35 * hash12(i + id + 6.7))), e = min(f - a, b - f) + r; return vec2(step(h, many) * smoothstep(-w - 0.01, w + 0.01, min(e.x, e.y)), q); }
// Runs below a seam or a ledge, down: metres below it. x: across. Each is a finger wide and as long as chance wills.
float runs(float x, float down, float many, float len, float id, float w) { float c = x / 0.075, i = floor(c), h = hash12(vec2(i, id)), l = len * (0.25 + hash12(vec2(i, id + 3.3))), t = (c - i - 0.5) * 0.075 + 0.012 * sin(down * 5.0 + h * 40.0); return down < 0.0 ? 0.0 : step(h, many) * line(t, 0.022 + 0.02 * h, w) * exp(-down / l) * smoothstep(0.0, 0.02, down); }
const float C = ${CELL};
const vec4 ST[5] = vec4[](vec4(0.0), ${STRUTS.map(s => `vec4(${[s.lip - 0.57, s.to + 0.13, s.from - 0.13, s.foot + 0.8 * s.k].map(v => v.toFixed(3)).join(', ')})`).join(', ')}); // where rows run along a strut
const float SW[5] = float[](1.0, ${STRUTS.map(s => (2 * s.wide / s.folds).toFixed(4)).join(', ')});
void main() {
#ifdef SHOWN
  if (uIn < 1.0 && ign(gl_FragCoord.xy, uFrameNo) > uIn) discard;
#endif
  vec3 N = normalize(vN), L = uSunDir, nx = dFdx(N), ny = dFdy(N); int id, tile; float seed; tags(vS, id, tile, seed);
#if defined(PLACED) || defined(MANY)
  tile = int(uTile + 0.5);
#endif
  vec2 dx = dFdx(vT), dy = dFdy(vT), fw = max(sqrt(dx * dx + dy * dy), vec2(1e-5)); vec3 e1 = dFdx(fromCam()), e2 = dFdy(fromCam()); float px = sqrt(max(dot(e1, e1), dot(e2, e2)));
  vec4 W = texelFetch(tSty, ivec2(8, id), 0), J = texelFetch(tSty, ivec2(7, id), 0);
  vec3 base = lin(vC.rgb), q3 = vWorld + seed * 13.7; float rough = vC.a, ao = vA, side = sat(1.0 - abs(N.y) * 1.3), lit = 1.0;
  float n1 = vnoise3(q3 * 0.085), n2 = vnoise3(q3 * vec3(0.75, 0.035, 0.75)), f2 = sat(1.4 - px * 0.9), f3 = sat(1.3 - px * 3.0); base *= 1.0 + W.x * (n1 * 1.3 - 0.65 + (vnoise3(q3 * 0.31) - 0.5) * sat(1.5 - px * 0.3));
  base *= 1.0 - W.y * side * mix(0.4, smoothstep(0.35, 0.95, n2 * 0.75 + n1 * 0.35), f2); if (f3 > 0.0) base *= 1.0 + W.z * f3 * (vnoise3(q3 * 2.7) + vnoise3(q3 * 9.1) - 1.0);
  float k = uIn * (1.0 - smoothstep(0.24, 0.42, px)), j = 0.0; if (J.z > 0.0) { if (J.x > 0.0) j = bars(vT.x / J.x, fw.x / J.x, J.z / J.x); if (J.y > 0.0) j = 1.0 - (1.0 - j) * (1.0 - bars(vT.y / J.y, fw.y / J.y, J.z / J.y)); base *= 1.0 - J.w * j * (1.0 - k); }
  if (k > 0.0) {
    vec3 q1 = cross(e2, N), q2 = cross(N, e1), T = q1 * dx.x + q2 * dy.x, U = q1 * dx.y + q2 * dy.y; float s = inversesqrt(max(dot(T, T), dot(U, U)) + 1e-20); T *= s; U *= s;
    gS = vec2(0.0); gK = 1.0; gO = 0.0; gR = RS + fw * fw / 12.0; gL = -vec2(dot(L, T), dot(L, U)) / max(dot(L, N), 0.1) * 0.012; gL *= min(1.0, 0.075 / max(length(gL), 1e-4)); gQ = vec3(gR.x + gL.x * gL.x / 12.0, gL.x * gL.y / 12.0, gR.y + gL.y * gL.y / 12.0); gD = gQ.x * gQ.z - gQ.y * gQ.y; gA = 0.034 * length(gL);
    float seam = 0.0, tone = floor(seed / 16.0), n = seed - tone * 16.0, wall = step(abs(N.y), 0.3); vec2 plate = vec2(0.0); float rust = 0.0, dirt = 0.0, salt = 0.0; // plate: which one this is
    if (J.y > 0.0 && J.y < 0.1) { // wire wound round a cable: under the paint it shows as fine rings; on top, where the men walk, the paint is scuffed
      float w = J.y, u = fract(vT.x / w) - 0.5, f = 1.0 - smoothstep(0.22, 0.45, fw.x / w), top = smoothstep(0.30, 0.12, abs(vT.y)); gS.x += f * 1.1 * u; seam += 0.5 * f * smoothstep(0.36, 0.5, abs(u)); plate = vec2(floor(vT.x / 7.6), seed + 3.0); dirt = 0.7 * top * (0.5 + 0.5 * vnoise(vT * vec2(2.1, 9.0) + seed)); rust = 0.6 * smoothstep(0.83, 0.92, vnoise(vT * vec2(1.7, 6.0) + seed * 3.0)); rough += 0.06 * f;
    } else if (J.y > 0.0) {
      // A leg. Cells of 3 feet 6 inches lie side by side, each has plates of its own; on every wall between two cells stand four rows of rivets, and level rows where plates meet and where a stiffener lies behind them, changing from cell to cell.
      if (n > 0.5) {
        float c = vT.x / C, b = floor(c + 0.5), x = (c - b) * C, i = clamp(floor(c), 0.0, n - 1.0), m = (vT.x - (i + 0.5) * C), y = vT.y + 2.286 * mod(i + tone, 2.0), r = floor(y / 4.572 + 0.5), v = y - r * 4.572, l = sign(x); plate = vec2(i + n * 5.0, r);
        if (b < 0.5 || b > n - 0.5) { float o = b < 0.5 ? 1.0 : -1.0; up(x - o * 0.035, vT.y, 0.15, 1.0); up(x - o * 0.155, vT.y + 0.075, 0.15, 1.0); float e = line(x - o * 0.11, 0.013, fw.x); gS.x += o * e; seam += 0.35 * e; } // an angle covers the corner, thicker than the plates
        else { up(x - l * 0.1, vT.y, 0.15, 1.0); up(x - l * 0.174, vT.y + 0.075, 0.15, 1.0); seam += line(x - 0.137, 0.006, fw.x); }
        float in1 = step(abs(m), 0.355), at = v < 0.0 ? -0.05 : v < 0.085 ? 0.05 : v < 0.155 ? 0.12 : 0.19; if (in1 > 0.0) { along(v - at, m + 0.071 * step(0.1, abs(at - 0.12) + 0.04), 0.142, 1.0); along(abs(v) - 2.286, m, 0.142, 1.0); } seam += line(v, 0.006, fw.y) * step(abs(m), 0.5 * C);
        gS += vec2(0.006 * m, 0.0025 * sin(v * 2.75)); // plates are never quite flat
        // Below a ledge the rain leaves its streaks, below a seam now and then a little rust.
        float led = min(min(vT.y > 194.6 ? ${(DECK - 0.3).toFixed(1)} - vT.y : 99.0, vT.y < 193.4 && vT.y > 162.7 ? 193.4 - vT.y : 99.0), vT.y < 161.2 && vT.y > 123.7 ? 161.2 - vT.y : 99.0), under = v < 0.0 ? -v : 4.572 - v, id = plate.x * 3.7 + plate.y; if (led > 0.0) dirt = exp(-led * 0.32) * smoothstep(0.35, 0.85, vnoise(vec2(vT.x * 5.3 + n, led * 0.13 + tone)) * 0.7 + vnoise(vec2(vT.x * 17.0, led * 0.3)) * 0.3);
        rust = runs(vT.x, under, 0.06, 0.6, id, fw.x) + runs(vT.x + 0.031, led, 0.24, 2.2, n, fw.x); salt = runs(vT.x + 7.0, under, 0.05, 0.7, id + 9.0, fw.x);
      }
    } else if (J.x > 0.0) {
      // A strut: smooth plates two ribs wide, with a row of rivets along each band.
      if (tone < 0.5) { int t = int(n + 0.5); if (wall > 0.5) { vec4 R = ST[t]; float w = 2.0 * SW[t], u = vT.x / w, x = (fract(u + 0.5) - 0.5) * w; plate = vec2(floor(u + 0.5), n + 40.0 * step(vT.y, 0.5 * (R.y + R.z))); along(vT.y - R.x, vT.x, 0.15, 1.0); along(vT.y - R.y, vT.x, 0.15, 1.0); along(vT.y - R.z, vT.x, 0.15, 1.0); along(vT.y - R.w, vT.x, 0.15, 1.0); up(abs(x) - 0.06, vT.y, 0.15, step(0.5, step(R.y - 0.1, vT.y) + step(vT.y, R.z + 0.1))); seam += line(x, 0.006, fw.x); gS.x += 0.0035 * sin(vT.x * 6.2832 / w); }
        else { float x = (fract(vT.x / 2.5) - 0.5) * 2.5; plate = vec2(floor(vT.x / 2.5), n + 90.0); up(abs(x) - 0.055, vT.y, 0.15, 1.0); seam += line(x, 0.007, fw.x); } }
      else if (tone < 1.5) { float w = 2.0 * length(vec2(0.5 * SW[int(n + 0.5)], 0.32)), x = min(vT.x, w - vT.x); plate = vec2(floor(vT.x / (0.5 * w)) + 7.0, n + 60.0); up(x - 0.05, vT.y, 0.3, wall); } // a folded rib
      else { plate = vec2(floor(vT.y / 2.3), n + 70.0); up(vT.x - 1.6 * sign(vT.x), vT.y, 0.15, 1.0); up(vT.x - 0.8 * sign(vT.x), vT.y, 0.15, 0.6); }
    }
    // Every plate has taken the paint a little differently and stands a hair out of true. Here and there it is new, richer and still glossy; what has stood in the sun for years has gone chalky and pale.
    vec2 f = floor(N.xz * 3.0 + 0.5); float side_ = dot(f, vec2(3.0, 7.0)), h = hash12(plate * vec2(3.17, 1.31) + f * 7.7 + tone * 31.0), rub = vnoise3(q3 * 1.3 + 9.0), old = smoothstep(0.35, 0.75, n1 * 0.6 + n2 * 0.4) * (0.35 + 0.65 * sat(dot(N, vec3(0.25, 0.45, 0.85)))), pw = max(fw.x, fw.y);
    vec2 t1 = touched(vT, vec2(C, 2.286), 0.16, side_ + n, pw), t2 = touched(vT + 13.0, vec2(0.62, 0.9), 0.07, side_ + 4.0, pw); vec3 tint = vec3(1.0) + (h - 0.5) * vec3(0.10, 0.08, 0.07); tint *= mix(vec3(1.0), vec3(1.02, 1.10, 1.16), old);
    tint *= mix(vec3(1.0), t1.y < 0.45 ? vec3(1.09, 0.96, 0.78) : t1.y < 0.85 ? vec3(0.84, 0.77, 0.72) : vec3(1.01, 1.12, 1.12), 0.85 * t1.x); tint *= mix(vec3(1.0), t2.y < 0.6 ? vec3(1.10, 0.97, 0.80) : vec3(0.82, 0.72, 0.68), 0.8 * t2.x); rough += (h - 0.5) * 0.07 + (rub - 0.5) * 0.08 + 0.06 * old - 0.10 * max(t1.x * step(t1.y, 0.8), t2.x);
    gS += (vec2(hash12(plate + 3.3 + f), hash12(plate + 8.8 + f)) - 0.5) * 0.013 * step(0.001, dot(plate, plate));
    // Seams are dark; at a few of them salt has bloomed or a little rust has run.
    float near = sat(1.4 - px * 9.0); seam = min(seam, 1.0); if (rust + dirt == 0.0) { float s3 = smoothstep(0.80, 0.90, vnoise3(q3 * vec3(3.1, 0.9, 3.1) + 70.0)); rust = 0.45 * s3; }
    base *= mix(vec3(1.0), tint, k); base *= 1.0 - k * (0.62 * seam + 0.27 * dirt) * (1.0 - 0.5 * seam * dirt); base = mix(base, vec3(0.44, 0.37, 0.31), k * (0.09 * smoothstep(0.68, 0.90, vnoise3(q3 * vec3(6.3, 0.5, 6.3) + 20.0)) * side + 0.26 * min(salt, 1.0))); base = mix(base, vec3(0.110, 0.040, 0.017), 0.5 * k * near * min(rust, 1.0) * side);
    ao *= 1.0 - (0.3 * seam + min(gO, 0.45)) * k; lit = mix(1.0, gK, k); N = normalize(N + (T * gS.x + U * gS.y) * k);
  }
  // Round things a few pixels thick before a low sun: only a sliver along their edge is lit, but that one shines like a mirror. The pixel takes the mean of the part of it that the sun reaches, and as much less of the sun.
  { float nl = dot(N, L), w = length(vec2(dot(nx, L), dot(ny, L))); if (w > 0.02 && abs(nl) < 0.5 * w) { float f = (nl + 0.5 * w) / w; N = normalize(N + L * (0.5 * f * w - nl)); lit *= f; } }
  writeG(base, N, clamp(rough, 0.2, 1.0), 0.0, ${FLAG.GLASS}.0, lit * mix(lmSun(tile, vWorld, N, L), 1.0, fineHere()), ao);
}`;
// kind: '', 'PLACED' or 'MANY'. shown: fades in from nothing, pixel by pixel (what was not there before), instead of only its details.
export function steel(kind = '', shown = !!kind) {
  return gMaterial({ name: 'gg-steel' + (kind && '-' + kind.toLowerCase()), vert: VERT, frag: FRAG, uniforms: { tSty: { value: styleTexture() }, uTile: { value: 0 }, ...sunU, ...steelU }, defines: { ...(kind && { [kind]: 1 }), ...(shown && { SHOWN: 1 }) }, shadowSide: THREE.DoubleSide });
}
