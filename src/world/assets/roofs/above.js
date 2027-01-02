// The roofs of the city as one sees them from a hill or from the air, drawn by the far houses themselves (../../town/material.js). Nothing is stored but one card a house, 16 bytes, which massing.js writes after the walls: see card().
// Everything lies where the near version (skin.js, cover.js) has it: the same sheets with the same tone, the same patches, hollows and bands of tar, the part that was coated at another time. Walls, steps and sheds of the house are read from the very pieces they are drawn from; they give the dirt along the edges, the sheet metal on top of a parapet, whose breadth the walls do not have, and the shade it throws.
// Lines and bands are measured exactly over the width of a pixel, noises fade before they get finer than one. So nothing shimmers, and a roof keeps its tone at every distance.
import { clamp } from '../../buildings/geo.js';
import { COAT } from './coat.js';

const box = v => clamp(Math.round(v * 8), -1024, 1023) & 2047; // 1/8 m, up to 128 m from the middle
// The card of a house in four words. b: the box of its roof [u0, v0, u1, v1]; a: its turn; t: traitsOf(); rd: the second tone (from bit 4 its share in 1/30, below that half stops); way: where the roof falls to, 0 +u, 1 -u, 2 +v, 3 -v; n: how many pieces before the card stand on its roof; id: number of the house and kind of the piece.
// The mark in the third word says that this is no piece of a roof.
export const card = (b, a, t, rd, way, n, id) => [
  (box(b[0]) | box(b[1]) << 11 | t.s << 22) >>> 0, (box(b[2]) | box(b[3]) << 11 | (t.waves & 1023) << 22) >>> 0,
  ((Math.round(a / (2 * Math.PI) * 2048) & 2047) | t.h << 11 | (rd & 511) << 19 | 1 << 29 | way << 30) >>> 0, (id & 0x1FFFFF | Math.min(127, n) << 21 | t.old << 28) >>> 0];
export const MARK = 0x8000, BACK = 255, EDGES = 127; // the mark as the vertex shader sees it; how far back a piece may find its card; how many pieces a card can tell of

// For the vertex shader: E are the 18 bits of a piece, q its number. vR: the card; vW: the first wall, what the piece says of itself (from bit 0 the covering, from bit 3 which level).
export const ABOVE_VERT = /* glsl */`
void cardOf(uint E, int q) { uint back = E >> 2 & 255u; vR = uvec4(0u); vW = ivec2(0); if (back > 0u) { int o = q - int(back); vR = texelFetch(tQuad, ivec2(o & 4095, o >> 12), 0); vW = ivec2(o - int(vR.w >> 21 & 127u), int(E >> 10 & 31u)); } }`;

// The covering itself, asked for by both versions: by the far houses always, by the surface near the eye (cover.js) as soon as its pixels are broader than a hand. So a roof does not change when one takes over from the other.
// mean: its tone in the pictures from the air, all of it together; p: metres in the axes of the house, f: how broad a pixel is along both; s, h, old: traitsOf(); e: metres to the nearest edge; low: how low the place lies, and from which value on rain stands there; rd, b: second tone and the box of the roof.
export const ROOFED = /* glsl */`
float rh(float n) { return fract(sin(n * 12.9898) * 43758.5453); }
float rbar(float x, float a, float b, float w) { return clamp((min(x + 0.5 * w, b) - max(x - 0.5 * w, a)) / w, 0.0, 1.0); } // share of a pixel of width w around x that a bar from a to b covers, and the same of a row of bars every P metres
float rrow(float x, float P, float a, float b, float w) { vec2 X = vec2(x - 0.5 * w, x + 0.5 * w), f = floor(X / P), I = f * (b - a) + clamp(X - f * P, a, b); return (I.y - I.x) / w; }
float finer(float size, float w) { return clamp(1.7 - 1.1 * w / size, 0.0, 1.0); } // grain of this size, as long as pixels are smaller
float broad(vec2 f) { return mix(min(f.x, f.y), max(f.x, f.y), 0.75); }
vec2 spots(vec2 p, float s, float h) { return p + vec2(61.0, 37.0) * (s + h * 3.0); }
// The part that was laid at another time: the back, a side, a corner or a band (as in ../../buildings/material.js). seed: the last byte of the house's number over 255
vec3 mended(vec3 mean, vec2 p, float px, float wild, uint rd, vec4 b, float seed) {
  if (rd < 16u) return mean; vec2 size = max(b.zw - b.xy, vec2(1.0)), o = (p + wild - b.xy) / size; if (fract(seed * 3.1) > 0.5) o.x = 1.0 - o.x; if (fract(seed * 11.9) > 0.5) o.y = 1.0 - o.y;
  float sh = float(rd >> 4) / 30.0, how = fract(seed * 7.7 + 0.13), at = how < 0.40 ? o.y : how < 0.55 ? o.x : how < 0.85 ? max(o.x, o.y) * sqrt(sh) : abs(o.y - 0.35 - 0.3 * how) * 2.0, other = exp2((float(rd & 15u) - 8.0) * 0.5); return mean * mix(1.0, other, clamp((sh - at) * min(size.x, size.y) / px + 0.5, 0.0, 1.0)) / (1.0 - sh + sh * other);
}
#define SHEET_(i) (rh(i * 6.1 + s * 130.0) * 0.62 + rh(i * 5.3 + floor((q.y + len * rh(i * 3.1 + s * 90.0)) / len) * 11.7 + s * 200.0) * 0.38) // mostly the row, seen as one long stripe, and a little the single sheet
vec3 roofed(int coat, vec3 mean, vec2 p, vec2 f, float s, float h, float old, bool turn, float e, float low, float T0, uint rd, vec4 box_, float seed, out float rough, out float metal) {
  float px = broad(f); bool white = coat == ${COAT.WHITE} || coat == ${COAT.FOIL}; vec2 z = spots(p, s, h); float n0 = vnoise(z * 0.17 + 3.0), n1 = mix(0.5, vnoise(z * 0.83), finer(0.6, px)), n2 = mix(0.5, vnoise(z * 2.7 + 9.0), finer(0.19, px)); vec3 tone = mended(mean, p, px, (n2 - 0.5) * (white ? 0.7 : 0.3) + (n1 - 0.5) * (white ? 0.5 : 0.0), rd, box_, seed);
  // the sheets: a tone for each, two of them may share a pixel; the laps between them; bands of tar somebody has drawn over a lap
  float W = coat == ${COAT.FOIL} ? 1.86 : coat == ${COAT.SMOOTH} ? 3.05 : 0.93, len = coat == ${COAT.SMOOTH} ? 15.0 : 9.6; vec2 q = turn ? p.yx : p, fq = turn ? f.yx : f; float i0 = floor((q.x - 0.5 * fq.x) / W), i1 = floor((q.x + 0.5 * fq.x) / W), share = i1 > i0 ? clamp((q.x + 0.5 * fq.x - i1 * W) / fq.x, 0.0, 1.0) : 0.0, lot = clamp(1.7 - fq.x / W, 0.0, 1.0), i = floor(q.x / W), dx = q.x - i * W;
  float id = mix(0.5, mix(SHEET_(i0), SHEET_(i1), share), lot), own = mix(0.68, 0.35 + 0.65 * smoothstep(0.2, 0.75, vnoise(vec2(q.y * 0.9 + 40.0, i * 3.3 + s * 70.0)) * 0.6 + rh(i * 2.3 + s * 33.0) * 0.4), lot), lap = rrow(q.x, W, 0.0, 0.034, fq.x), yb = q.y / 13.0 + rh(i * 4.1 + s * 12.0) * 5.0, kb = floor(yb), hb = rh(i * 8.7 + kb * 3.3 + s * 23.0), lb = 0.8 + 3.4 * rh(hb * 71.0), tar = hb < 0.10 + 0.26 * old ? (rbar(dx, 0.0, 0.060, fq.x) + rbar(dx, W - 0.060, W, fq.x)) * rbar((yb - kb - 0.5) * 13.0, -lb, lb, fq.y) * lot : 0.0;
  // patches over old leaks
  vec2 g = floor(z / 3.3), b = z - (g + 0.5) * 3.3; float r1 = rh(g.x * 11.0 + g.y * 19.0 + s * 70.0), r2 = rh(g.x * 7.0 + g.y * 13.0 + 3.0), r3 = rh(g.x * 17.0 + g.y * 5.0 + 9.0); b += (vec2(r2, r3) - 0.5) * 1.5; vec2 hw = r2 > 0.86 ? vec2(0.11 + 0.15 * r3) : vec2(0.20 + 0.55 * r3, 0.16 + 0.34 * r2); float mend = 0.0, hem = 0.0, piece = rh(r1 * 91.0); if (r1 < 0.10 + 0.20 * old) { mend = rbar(b.x, -hw.x, hw.x, f.x) * rbar(b.y, -hw.y, hw.y, f.y); hem = rbar(b.x, -hw.x - 0.05, hw.x + 0.05, f.x) * rbar(b.y, -hw.y - 0.05, hw.y + 0.05, f.y) - mend; }
  // where rain stands, and the line of silt where it ended
  low += 0.075 * (n1 - 0.5); float blur = 0.11 * px, pond = smoothstep(T0 - blur, T0 + 0.045 + blur, low), deep = smoothstep(T0 + 0.05 - blur, T0 + 0.18 + blur, low), rim = clamp((0.026 + blur * 0.5 - abs(low - T0 - 0.018)) / (0.016 + blur), 0.0, 1.0) * 0.035 / (0.035 + blur) * smoothstep(0.46, 0.74, vnoise(z * 0.47 + 21.0)); // it stays only here and there
  float foot = exp(-max(e, 0.0) / (0.10 + 0.32 * n1)) * (0.25 + 0.75 * n2), age = smoothstep(0.42, 0.85, n1 * 0.55 + n2 * 0.30 + 0.075) * (0.35 + 0.65 * old); rough = 0.9; metal = 0.0; vec3 c = tone, silt = vec3(0.172, 0.150, 0.115), pitch = vec3(0.034, 0.032, 0.030);
  if (white) {
    c = min(tone * 1.15 + 0.012, vec3(0.57, 0.56, 0.54)) * 1.10; c = mix(c, c * vec3(0.74, 0.71, 0.65), 0.42 * age); c *= 1.0 - 0.10 * n0 * old; c = mix(c, c * vec3(0.68, 0.65, 0.59), smoothstep(0.30, 0.68, low + 0.3 * (n1 - 0.5)) * (0.24 + 0.28 * old)); c *= 1.0 - (coat == ${COAT.WHITE} ? 0.34 + 0.46 * old : 0.30) * own * lap;
    c = mix(c, silt * 1.3, pond * (0.08 + 0.10 * old) + deep * (0.20 + 0.18 * old)); c = mix(c, vec3(0.22, 0.195, 0.155), rim * (0.26 + 0.24 * old)); c = mix(c, vec3(0.15, 0.144, 0.134), tar * 0.55 + smoothstep(0.84, 0.95, n2 * 0.6 + n1 * 0.4 + 0.06 * old) * 0.45 * old); c = mix(c, c * vec3(0.50, 0.47, 0.41), foot * (0.55 + 0.35 * old)); c = mix(c, piece > 0.45 ? tone * 1.25 : vec3(0.14, 0.135, 0.128), mend * 0.8); c *= 1.0 - 0.6 * hem; rough = 0.72;
  } else if (coat == ${COAT.SILVER}) {
    float wear = smoothstep(0.50, 0.84, n1 * 0.42 + n2 * 0.30 + n0 * 0.28 + 0.16 * old); c = min(tone * 1.14, vec3(0.46)) * (0.86 + 0.28 * id) * (0.93 + 0.14 * vnoise(vec2(q.x * 1.3, q.y * 0.3 + s * 40.0))); c = mix(c, vec3(0.150, 0.143, 0.130), 0.50 * wear * (0.3 + 0.7 * old)); c = mix(c, pitch * 1.4, clamp(lap * own * 1.2 + tar, 0.0, 1.0)); c = mix(c, silt, pond * 0.22 + deep * 0.24 + rim * 0.3); c = mix(c, pitch * 1.5, foot * 0.6); c = mix(c, vec3(0.08), mend * 0.7); c *= 1.0 - 0.5 * hem; metal = 0.16 * (1.0 - max(wear * old, max(foot, pond * 0.5))); rough = mix(0.85, 0.62, metal / 0.16);
  } else if (coat == ${COAT.SHEET}) {
    c *= 1.08 * (0.90 + 0.20 * id) * (0.94 + 0.12 * n2) * (0.88 + 0.24 * n0) * (0.95 + 0.10 * n1); c = mix(c, pitch * 0.8, lap * own * 0.75); c *= 1.0 - 0.20 * age; c = mix(c, c * 0.62 + silt * 0.30, pond * 0.42 + deep * 0.30); c = mix(c, silt * 1.1 + c * 0.35, rim * 0.34); float edge_ = fract(h * 7.3) > 0.35 ? clamp((0.05 + 0.24 * n1 * n2 + 0.03 - e) / px + 0.5, 0.0, 1.0) : 0.0; c = mix(c, pitch, max(edge_ * 0.8, tar * 0.85)); c = mix(c, c * 0.78 + 0.02, foot * 0.5); c = mix(c, piece > 0.5 ? tone * 1.4 + 0.015 : vec3(0.05), mend * 0.85); c = mix(c, pitch, hem * 0.8); rough = mix(0.9, 0.6, max(edge_, tar) * 0.6);
  } else if (coat == ${COAT.SMOOTH}) {
    c = min(tone, vec3(0.07)) * (0.84 + 0.2 * id); c = mix(c, silt, 0.13 * age + 0.13 * pond + 0.14 * deep + 0.16 * rim); c = mix(c, vec3(0.10, 0.092, 0.076), foot * 0.6); c *= 1.0 - 0.5 * lap; c = mix(c, vec3(0.05), mend * 0.6); rough = 0.66;
  } else {
    c *= 1.06 * (0.84 + 0.32 * n2) * (0.84 + 0.32 * n0) * (0.90 + 0.20 * n1); float lane = smoothstep(0.58, 0.80, vnoise(vec2(q.x * 0.42 + 13.0, q.y * 0.055 + s * 50.0))) * (0.3 + 0.7 * n1), bare = max(lane * (0.35 + 0.65 * old), smoothstep(0.60, 0.84, n0 * 0.30 + n1 * 0.36 + n2 * 0.18 + 0.08 + 0.05 * old + 0.27 * smoothstep(0.60, 0.05, e))); /* lanes worn by those who walk here, and where the wind has blown the gravel away along the edges */ c = mix(c, pitch * 1.3, bare * 0.46); c = mix(c, c * 0.72 + silt * 0.10, pond * 0.35 + deep * 0.3); c = mix(c, silt * 1.3, rim * 0.25); c = mix(c, c * vec3(0.62, 0.59, 0.53), foot * 0.5); c = mix(c, vec3(0.05), mend * 0.5);
  }
  return c;
}`;

// For the fragment shader of the far houses, whose bar(), row(), rgb() and lin() it uses.
export const ABOVE = (ROOF, LID) => /* glsl */`
uniform highp usampler2D tQuad; flat in uvec4 vR; flat in ivec2 vW;
${ROOFED}
#ifndef LITE
vec2 corner(uint a) { return vec2(float(int(a << 19) >> 19), float(int(a << 6) >> 19)) * 0.0625; }
// The hollows in which rain stands: the noise of skin.js, number for number.
float grain(ivec2 c, int s) { uint h = uint(c.x) * 374761393u ^ uint(c.y) * 668265263u ^ uint(s) * 1274126177u; h = (h ^ h >> 13) * 1274126177u; return float(h ^ h >> 16) / 4294967296.0; }
float wave(vec2 p, int s) { vec2 i = floor(p), f = p - i; f *= f * (3.0 - 2.0 * f); ivec2 c = ivec2(i); return mix(mix(grain(c, s), grain(c + ivec2(1, 0), s), f.x), mix(grain(c + ivec2(0, 1), s), grain(c + ivec2(1, 1), s), f.x), f.y); }
// What stands along the edges. P: metres from the middle of the house, gx, gy: how they change from pixel to pixel, y: height of the roof. e: metres to the nearest edge; dark: how much of the sun it takes away; cap: how much of the pixel is the sheet metal on a parapet, which as seen from here stands before the roof.
void along(vec2 P, vec2 gx, vec2 gy, float y, out float e, out float dark, out float cap) {
  e = 9.0; dark = cap = 0.0; vec3 V = normalize(vWorld - uCam); float flat_ = max(length(uSunDir.xz), 1e-3), k = max(uSunDir.y, 0.0) / flat_, pull = V.y < -0.03 ? 1.0 / V.y : 0.0; vec2 S = uSunDir.xz / flat_; float ws = length(vec2(dot(gx, S), dot(gy, S))); int n = int(vR.w >> 21 & 127u);
  for (int i = 0; i < ${EDGES}; i++) {
    if (i >= n) break; int q = vW.x + i; uvec4 Q = texelFetch(tQuad, ivec2(q & 4095, q >> 12), 0); uint kind = Q.w >> 18 & 7u; if (kind == ${ROOF}u || kind == ${LID}u) continue;
    vec2 a = corner(Q.x), d = corner(Q.y) - a; float L = max(length(d), 1e-3); d /= L; vec2 N = vec2(d.y, -d.x), r = P - a; uint E = Q.x >> 26 | (Q.y >> 26) << 6 | (Q.z >> 26) << 12; float s0 = L * float(E & 255u) / 255.0, s1 = L * float(E >> 8 & 255u) / 255.0, t0 = float(Q.z & 8191u) * 0.0625 - 2.0 - y, t1 = float(Q.z >> 13 & 8191u) * 0.0625 - 2.0 - y, al = dot(r, d), within = -dot(r, N);
    if (max(t0, t1) < 0.06) continue; float sl = (t1 - t0) / max(s1 - s0, 0.01), near = clamp(al, s0, s1), top = t0 + sl * (near - s0), D = length(vec2(al - near, within)), wd = max(length(vec2(dot(gx, d), dot(gy, d))), 1e-3);
    if (top > 0.06) e = min(e, D);
    // The flat top of a parapet lies higher than the roof: where does the look pass its height?
    if (kind < 4u && (E >> 16 & 1u) != 0u && top > 0.06 && top < 2.6 && pull < 0.0) { vec2 v = r + V.xz * (top * pull); float in_ = -dot(v, N), a2 = dot(v, d), wn = max(length(vec2(dot(gx, N), dot(gy, N))), 1e-3); cap += bar(in_, -0.03, top < 0.24 ? 0.15 : 0.23, wn) * bar(a2, s0, s1, wd); }
    // The way to the sun: how far is it to the line of this wall, and how high does it stand where the ray passes?
    float to = dot(S, N), t = within / (abs(to) < 1e-4 ? 1e-4 : to); if (t > 0.0 && k > 0.005) { float a3 = al + t * dot(S, d), h = t0 + sl * (clamp(a3, s0, s1) - s0), soft = ws + h * 0.0093 * (1.0 + 1.0 / (k * k)); dark += clamp((h / k - t) / max(soft, 1e-3) + 0.5, 0.0, 1.0) * bar(a3, s0, s1, wd + t * 0.0093) * step(0.06, h); }
  }
  cap = min(cap, 1.0); dark = min(dark, 1.0);
}
// A level roof in the shade of something keeps its tone and loses the sun: its face leans away from it by just so much.
vec3 shady(vec3 N, float dark) { float up = clamp(uSunDir.y, 0.0, 0.999), a = asin(up) - asin(up * (1.0 - dark)); vec2 S = uSunDir.xz / max(length(uSunDir.xz), 1e-3); return N.y < 0.9 ? N : normalize(vec3(-S.x * sin(a), cos(a), -S.y * sin(a))); }
#endif
// The sheet metal on top of a wall: bare zinc, painted like the trim or like the house, or dark, with a joint every three metres and dust that rain has left.
vec3 capping(vec3 side, vec3 trim, vec3 tone, float h, float at, float w) { vec3 c = sqrt(side) * 0.45 + sqrt(trim) * 0.25 + sqrt(tone) * 0.30; c *= c * 0.80; float kind = fract(h * 5.1); if (kind < 0.42) c = mix(vec3(0.33, 0.335, 0.33), c, 0.3); else if (kind < 0.66) c = trim * 0.86; else if (kind > 0.84) c = mix(vec3(0.060, 0.062, 0.064), vec3(0.105, 0.078, 0.058), fract(h * 9.7)); return c * (0.86 + 0.20 * rh(floor(at / 3.05) * 3.7 + h * 60.0)) * (1.0 - 0.5 * row(at, 3.05, 0.0, 0.05, w)); }
// The back of a wall that stands higher than the roof behind it. d: metres below its top.
void inner(vec2 p, vec2 w, float d, vec3 side, vec3 trim, vec3 tone, float h, bool level, vec3 N, float flag) {
  vec3 V = normalize(vWorld - uCam); float deep = level && V.y < 0.0 ? 0.20 * -V.y / max(abs(dot(V.xz, N.xz)), 0.02) : 0.0, cap = bar(d, -1.0, deep, w.y), n = vnoise(vec2(p.x * 1.3 + h * 50.0, p.y * 0.8));
  vec3 c = mix(side * 0.80, tone * 0.72, 0.35 + 0.4 * fract(h * 3.3)) * (0.80 + 0.30 * n) * (1.0 - 0.28 * smoothstep(0.45, 0.8, vnoise(vec2(p.x * 4.7, p.y * 0.5 + h * 9.0)))); c = mix(c, capping(side, trim, tone, h, p.x, w.x), cap);
  writeG(c, normalize(mix(-N, vec3(0, 1, 0), cap)), 0.9, 0.0, 0.0, 0.0, mix(0.82, 1.0, cap));
}
// A level roof. mean: its tone in the pictures from the air, all of it together. A first visit opens with that tone alone; the rest takes the driver some seconds to build and comes in softly once the picture stands (src/engine/drafts.js).
void above(vec2 P, vec2 gx, vec2 gy, vec3 mean, vec3 side, vec3 trim, float seed, float y) {
  vec3 plain = mean * (0.90 + 0.20 * vnoise(vWorld.xz * 0.21 + seed * 50.0));
#ifdef LITE
  writeG(plain, vec3(0, 1, 0), 0.9, 0.0, 0.0, 0.0, 1.0);
#else
  float a = float(vR.z & 2047u) * ${(2 * Math.PI / 2048).toFixed(10)}, co = cos(a), si = sin(a), h = float(vR.z >> 11 & 255u) / 255.0, old = float(vR.w >> 28 & 15u) / 15.0, s = fract(float(vR.x >> 22) / 1023.0 + 0.381966 * float(vW.y >> 3)); mat2 R = mat2(co, si, -si, co); int coat = vW.y & 7, way = int(vR.z >> 30), hollow = int(vR.y >> 22);
  vec2 p = R * P, ux = R * gx, uy = R * gy, f = max(sqrt(ux * ux + uy * uy), vec2(1e-3)); float px = broad(f), few = min(length(gx), length(gy)), e = 9.0, dark = 0.0, cap = 0.0, rough, metal; if (few < 0.5) { along(P, gx, gy, y, e, dark, cap); float on = smoothstep(0.5, 0.36, few); dark *= on; cap *= on; e = mix(9.0, e, on); }
  float low = 0.5 * wave(p / 4.6 + vec2(31.0, 0.0), hollow) + 0.3 * wave(p / 1.9 + vec2(0.0, 17.0), hollow + 1) + 0.2 * mix(0.5, wave(p / 0.8, hollow + 2), finer(0.6, px)) - 0.10 * exp(-e / 0.35);
  vec3 c = roofed(coat, mean, p, f, s, h, old, way > 1, e, low, 0.625 - 0.055 * old, vR.z >> 19 & 511u, vec4(float(int(vR.x << 21) >> 21), float(int(vR.x << 10) >> 21), float(int(vR.y << 21) >> 21), float(int(vR.y << 10) >> 21)) * 0.125, seed, rough, metal);
  if (cap > 0.0) c = mix(c, capping(side, trim, mean, h, dot(p, vec2(1.0)), px), cap);
  writeG(mix(plain, clamp(c, 0.0, 0.64), uFull), shady(vec3(0, 1, 0), dark * (1.0 - cap) * uFull), mix(0.9, rough, uFull), metal * (1.0 - cap) * uFull, 0.0, 0.0, mix(1.0, mix(0.88 + 0.12 * smoothstep(0.02, 0.30, e), 1.0, cap), uFull));
#endif
}
// A terrace of boards, grey from rain or stained: each board a little different, the gaps between them only from near.
vec3 planks(vec2 P, vec2 gx, vec2 gy, float seed) { float a = float(vR.z & 2047u) * ${(2 * Math.PI / 2048).toFixed(10)}, co = cos(a), si = sin(a); mat2 R = mat2(co, si, -si, co); vec2 p = R * P, ux = R * gx, uy = R * gy, f = max(sqrt(ux * ux + uy * uy), vec2(1e-3)); if (fract(seed * 5.3) > 0.5) { p = p.yx; f = f.yx; } float worn = vnoise(p * vec2(0.9, 0.5) + seed * 40.0), board = mix(0.5, rh(floor(p.x / 0.145) * 1.7 + floor(p.y / 3.6 + rh(floor(p.x / 0.145))) * 9.1), finer(0.15, f.x)); return vec3(0.80 + 0.34 * worn) * (0.80 + 0.40 * board) * (1.0 - 0.75 * row(p.x, 0.145, 0.0, 0.008, f.x)) * (1.0 - 0.25 * row(p.y, 1.2, 0.0, 0.05, f.y)); }
// Solar panels as rears.js sets them up: modules of 1.04 m by one in thin frames, a gap after every row through which one sees the roof. First number: the frames, second: the gaps. how: bit 0 the rows run along v, above it where the first one begins, in sixteenths.
vec2 modules(vec2 P, vec2 gx, vec2 gy, int how) { float a = float(vR.z & 2047u) * ${(2 * Math.PI / 2048).toFixed(10)}, co = cos(a), si = sin(a); mat2 R = mat2(co, si, -si, co); vec2 p = R * P, ux = R * gx, uy = R * gy, f = max(sqrt(ux * ux + uy * uy), vec2(1e-3)); if ((how & 1) != 0) { p = p.yx; f = f.yx; } float y = p.y - float(how >> 1) * 0.078125; return vec2(max(row(p.x, 1.04, 0.0, 0.05, f.x), row(y, 1.25, 0.10, 0.145, f.y) + row(y, 1.25, 1.055, 1.10, f.y)), 1.0 - row(y, 1.25, 0.10, 1.10, f.y)); }
// A slope. x: metres along the eaves, y: metres up the slope. Shingles that were laid in batches, dark runs that rain leaves, a few pieces put in later; tiles show their troughs.
vec3 pitched(vec3 tone, vec2 p, vec2 w, float s1, float s2) {
  float px = mix(min(w.x, w.y), max(w.x, w.y), 0.75), old = fract(s1 * 7.3 + s2 * 3.1), lot = mix(0.5, vnoise(vec2(p.x * 1.1 + s1 * 70.0, p.y * 2.9)), finer(0.4, px)), few = mix(0.5, vnoise(vec2(p.x * 3.3 + s2 * 50.0, p.y * 7.0)), finer(0.15, px)), wide = vnoise(p * 0.23 + s1 * 90.0), run = vnoise(vec2(p.x * 1.9 + s2 * 40.0, p.y * 0.13)) * 0.6 + 0.4 * mix(0.5, vnoise(vec2(p.x * 6.1, p.y * 0.4)), finer(0.16, w.x)); bool clay = tone.r > 1.55 * tone.b;
  vec3 c = tone * (clay ? 1.18 : 1.05) * (0.84 + 0.20 * lot + 0.12 * few) * (0.88 + 0.24 * wide); c = mix(c, c * vec3(0.56, 0.56, 0.52), smoothstep(0.42, 0.78, run) * (0.25 + 0.55 * old)); if (clay) c *= 1.0 - 0.42 * row(p.x, 0.235, 0.0, 0.085, w.x); c *= 1.0 - (clay ? 0.18 : 0.30) * row(p.y, clay ? 0.37 : 0.143, 0.0, clay ? 0.06 : 0.03, w.y);
  vec2 g = floor(p / vec2(2.3, 0.86)), b = p - g * vec2(2.3, 0.86); float r1 = rh(g.x * 9.1 + g.y * 5.7 + s1 * 41.0), r2 = rh(r1 * 57.0); if (r1 < 0.03 + 0.09 * old) c *= mix(1.0, r2 > 0.5 ? 1.32 : 0.70, bar(b.x, 0.3, 0.9 + r2, w.x) * bar(b.y, 0.14, 0.57 + 0.143 * floor(r2 * 2.0), w.y)); return c;
}`;
