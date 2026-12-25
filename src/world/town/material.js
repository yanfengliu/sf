import { gMaterial, FLAG } from '../../engine/materials.js';
import * as THREE from 'three';
import { PIECE, FLAGS } from './massing.js';
import { LAMP_HOME, LAMP_OFFICE, LAMP_SHOP, LIGHTS } from '../buildings/lights.js';

// Far houses. No vertex data at all: a corner's number says which piece of which house it belongs to, and both are read from two textures.
// Everything drawn on the walls is measured exactly over the width of a pixel, so patterns fade to their true average with distance instead of shimmering.
export const town = { tQuad: { value: null }, tHome: { value: null } };
const VERT = /* glsl */`
uniform highp usampler2D tQuad, tHome;
#ifndef SHADOW
flat out uvec4 vC, vD, vE; flat out vec4 vF, vG, vL, vS; flat out int vK; out vec2 vP;
#endif
vec2 pt(uint a) { return vec2(float(int(a << 19) >> 19), float(int(a << 6) >> 19)) * 0.0625; } // see put() in massing.js
void main() {
  int q = gl_VertexID >> 2, c = gl_VertexID & 3; uvec4 Q = texelFetch(tQuad, ivec2(q & 4095, q >> 12), 0); int b = int(Q.w & 0x3FFFFu), k = int(Q.w >> 18 & 7u); ivec2 t = ivec2((b & 1023) * 5, b >> 10); vec4 A = uintBitsToFloat(texelFetch(tHome, t, 0));
  uint E = Q.x >> 26 | (Q.y >> 26) << 6 | (Q.z >> 26) << 12; vec2 p0 = pt(Q.x), p1 = pt(Q.y), p; float y = float(Q.w >> 21) * 0.125 - 2.0, u = 0.0, L = 1.0, hi = 0.0; vec3 N = vec3(0, 1, 0); vec4 line = vec4(0);
  if (k == ${PIECE.ROOF} || k == ${PIECE.LID}) {
    p = c == 0 ? p0 : c == 1 ? p1 : pt(Q.z); y += float(E >> 16) * 0.03125; u = p.x; hi = p.y;
    if (k == ${PIECE.ROOF}) { float S = float(E & 127u) * 0.02, a = float(E >> 7 & 511u) * 0.01227184630; vec2 d = vec2(cos(a), sin(a)); y += S * dot(p - p0, d); N = vec3(-d.x * S, 1.0, -d.y * S); u = dot(p, vec2(-d.y, d.x)); hi = y * sqrt(1.0 + S * S) / S; } else k |= int(E & 3u) << 3; // rises by S towards d; hi: metres up the slope
  } else { vec2 d = p1 - p0; L = max(length(d), 1e-3); float s0 = float(E & 255u) / 255.0, s1 = float(E >> 8 & 255u) / 255.0; bool far = c == 0 || c == 3; float s = far ? s1 : s0; p = p0 + d * s; u = L * s; line = vec4(L * s0, L * s1, float(Q.z & 8191u) * 0.0625 - 2.0, float(Q.z >> 13 & 8191u) * 0.0625 - 2.0); if (c > 1) y = far ? line.w : line.z; N = vec3(d.y, 0.0, -d.x); k |= int(E >> 16 & 3u) << 3; }
  vec3 w = vec3(A.x + p.x, A.z + y, A.y + p.y);
#ifndef SHADOW
  vC = texelFetch(tHome, t + ivec2(1, 0), 0); vD = texelFetch(tHome, t + ivec2(3, 0), 0); vE = texelFetch(tHome, t + ivec2(4, 0), 0); uvec4 S = texelFetch(tHome, t + ivec2(2, 0), 0); vF = vec4(unpackHalf2x16(S.x), unpackHalf2x16(S.y)); vG = vec4(unpackHalf2x16(S.z), unpackHalf2x16(S.w)); vL = vec4(L, A.w, float(Q.w >> 21) * 0.125 - 2.0, float(q & 1023)); vS = line; vK = k; vP = vec2(u, k == ${PIECE.ROOF} || k == ${PIECE.LID} ? hi : y);
#endif
  emit(w, w, normalize(N));
}`;
const FRAG = /* glsl */`
${LIGHTS}
flat in uvec4 vC, vD, vE; flat in vec4 vF, vG, vL, vS; flat in int vK; in vec2 vP;
vec3 lin(vec3 c) { return c * (c * (c * 0.305306011 + 0.682171111) + 0.012522878); }
vec3 rgb(uint c) { return lin(vec3(c & 255u, c >> 8 & 255u, c >> 16 & 255u) / 255.0); }
// Share of a pixel of width w around x that is covered by a bar from a to b, and by a row of such bars repeating every P.
float bar(float x, float a, float b, float w) { return sat((min(x + 0.5 * w, b) - max(x - 0.5 * w, a)) / w); }
float row(float x, float P, float a, float b, float w) { vec2 X = vec2(x - 0.5 * w, x + 0.5 * w), f = floor(X / P), I = f * (b - a) + clamp(X - f * P, a, b); return (I.y - I.x) / w; }
// Lamps behind windows that have run together in one pixel. Groups of 1, 4, 16 ... windows have a chance of their own to be lit and just so much light that the mean and the scatter of all the single lamps are kept, so a far street still twinkles and never gets brighter or darker.
float lamps(vec2 id, float p, float l, vec2 salt) { float n = exp2(2.0 * l), q = p * n / (p * n + 1.0 - p); return step(hash22(floor(id / exp2(l)) * vec2(3.1, 1.7) + salt + l * 17.0).x, q) * p / q; }
const float HIGH[15] = float[15](0.13, 0.15, 0.18, 0.36, 0.36, 0.80, 0.80, 0.62, 1.75, 1.45, 1.00, 0.60, 0.80, 0.70, 0.0), OUT[15] = float[15](0.03, 0.06, 0.62, 0.20, 0.20, 0.54, 0.54, 0.44, 0.10, 1.05, 0.62, 0.16, 0.45, 1.00, 0.0); // cornices: how high, how far out
bool has(uint f, int b) { return (f & uint(b)) != 0u; }
void main() {
  int K = vK & 7; bool level = (vK & 8) != 0; vec3 N = normalize(vN); vec2 p = vP, gx = dFdx(p), gy = dFdy(p), w = max(vec2(length(vec2(gx.x, gy.x)), length(vec2(gx.y, gy.y))), 1e-3), wx = dFdx(vWorld.xz), wy = dFdy(vWorld.xz); float s1 = float(vC.y >> 24) / 255.0, s2 = float(vC.w >> 24) / 255.0;
  if (K == ${PIECE.ROOF} || K == ${PIECE.LID}) {
    int lies = K == ${PIECE.LID} ? vK >> 3 : 0; // 1 the mouth of a light well: mostly the shade in it, 2 a terrace of boards, 3 solar panels, whose rows leave a third of the roof free
    vec3 c = lies == 1 ? mix(rgb(vC.y), vec3(0.75), 0.3) * 0.26 : lies == 2 ? (int(vC.y >> 24) % 3 == 1 ? vec3(0.216, 0.122, 0.065) : vec3(0.270, 0.246, 0.209)) : lies == 3 ? mix(vec3(0.008, 0.011, 0.026), rgb(vE.y), 0.2) : rgb(K == ${PIECE.ROOF} && vD.w >> 31 != 0u ? vD.w : vE.y); c *= 0.84 + 0.16 * vnoise(vWorld.xz * 0.21 + s1 * 50.0) + 0.12 * vnoise(vWorld.xz * 0.83 + s2 * 90.0); // read off the aerial photographs where the roof really lies in them (tools/bake/houses/tones.mjs)
    if (K == ${PIECE.ROOF}) c *= 1.0 - 0.22 * row(p.y, 0.29, 0.0, 0.05, w.y); bool glass = lies == 3; writeG(c, N, glass ? 0.06 : 0.9, 0.0, glass ? ${FLAG.GLASS}.0 : 0.0, glass ? 0.3 : 0.0, lies == 1 ? 0.5 : 1.0); return; }
  uint flags = vC.z >> 24; int style = int(vC.x >> 24 & 15u), crown = int(vC.x >> 28); bool main = K == ${PIECE.MAIN}, front = main || K == ${PIECE.FRONT}, old = style < 3; vec3 wall = rgb(front ? vC.x : vC.y), second = rgb(vD.z); uint paints = vD.z >> 24 & 7u, plan = vE.x & 0xFFFFFFFu;
  if (!gl_FrontFacing) { writeG(rgb(vC.y) * 0.85, -N, 0.9, 0.0, 0.0, 0.0, 0.8); return; }
  wall *= 0.90 + 0.10 * vnoise(vec2(p.x * 0.45 + s1 * 70.0, p.y * 0.16)) + 0.08 * vnoise(vec2(p.x * 2.1, p.y * 0.35) + s2 * 40.0);
  if (K == ${PIECE.PARTY} || K == ${PIECE.BOX}) { writeG(wall * (1.0 - 0.10 * row(p.y, 2.9, 0.0, 0.12, w.y)), N, 0.9, 0.0, 0.0, 0.0, 1.0); return; }

  float G = vF.x, fh = vF.y, ww = vF.z, wh = vF.w, sill = vG.x, gap = vG.y, gf = vG.z, L = vL.x, y = p.y, yy = y - G, x = p.x, fk = floor(yy / fh), lean = (vS.w - vS.z) / max(vS.y - vS.x, 0.01), top = vS.z + lean * (x - vS.x), nf = vG.w; bool gable = abs(lean) > 0.03; // top: height of the wall here
  if (nf > 0.5) nf = gable ? min(nf, floor((top - 0.28 - G) / fh)) : max(0.0, floor((top - 0.28 - G) / fh + 0.02)); // parts of other heights have other numbers of floors
  // Sunlight along the wall: how far something that stands out by one metre throws its shade down and sideways.
  vec3 T = vec3(-N.z, 0.0, N.x); float sn = dot(uSunDir, N), dn = sn > 0.03 ? min(uSunDir.y / sn, 5.0) : 0.0, dt = sn > 0.03 ? clamp(-dot(uSunDir, T) / sn, -4.0, 4.0) : 0.0, shade = 0.0; bool lit = sn > 0.03;
  float storeys = bar(yy, 0.0, nf * fh, w.y), cols = 0.0, frames = 0.0, slant = 0.0, prob = 1.0, tw = float(vD.y >> 24) / 255.0, cell = L, colId = 0.0; vec3 trim = rgb(vD.x), sash = rgb(vD.y); bool bays = false; float shop = 0.0, pier = 0.0;
  if (!front) { ww = old ? 0.78 : min(1.5, ww); wh = old ? 1.5 : min(1.4, wh); sill = max(0.8, sill); bool open = K == ${PIECE.REAR}; gap = !open ? 3.4 : (vK & 16) != 0 ? 0.95 : 1.35; prob = open ? 0.86 : 0.5; if (nf > 5.5) { ww = vF.z; wh = vF.w; sill = vG.x; gap = max(1.6, vG.y * 1.3); prob = 0.94; } if (has(flags, ${FLAGS.CURTAIN})) { ww = vF.z; wh = vF.w; sill = vG.x; gap = vG.y; prob = 1.0; } if (has(flags, ${FLAGS.SHED})) { ww = 1.6; gap = 7.0; prob = 0.4; } }
  if (!front || (vE.x >> 30 & 1u) != 0u) storeys = bar(yy, min(0.0, ceil((vL.z + 1.4 - G - sill) / fh)) * fh, nf * fh, w.y); // on a tower (../buildings/towers.js), behind and beside the house the ground may lie lower than the street: floors down to it (a wall starts one metre below its ground)
  wh = min(wh, fh - 0.28 - sill); float m = front ? 0.34 : nf > 5.5 ? 0.7 : 0.5, use = L - 2.0 * m;
  if (front && plan != 0u && L > 3.6 && (main || (plan >> 27 & 1u) != 0u)) { // bays and front halves hung from the first floor up, where baysOf in buildings/levels.js puts them
    bays = true; float nb = float(plan & 31u), bw = float(plan >> 5 & 127u) * 0.0625, c0 = float(plan >> 12 & 255u) / 255.0 * L, k = float(plan >> 20 & 7u) * 0.15, dp = 0.3 + 0.1 * float(plan >> 23 & 7u); if (!main) { nb = max(1.0, floor(L / (bw * 1.9) + 0.5)); c0 = 0.5 * L / nb; }
    float M = nb > 1.5 ? (L - 2.0 * c0) / (nb - 1.0) : 2.0 * L, i = clamp(floor((x - c0) / M + 0.5), 0.0, nb - 1.0), d = x - c0 - i * M, a = 0.5 * bw, f = a - k, r = d > 0.0 ? (i > nb - 1.5 ? L - c0 - i * M - a : M - bw) : i < 0.5 ? c0 - a : M - bw, z = abs(d) - a; // z: metres from the bay, r: how wide the wall beside it is
    cell = clamp(ww + gap, 1.5, 4.0); colId = i * 7.0 + floor(d / 1.1 + 3.0); bool one = (plan >> 26 & 1u) != 0u && f > 0.95; float o = one ? min(1.2, f - 0.25) : min(ww, 2.0 * f - 0.3) * 0.5, q = !one && f > 0.95 ? 0.5 * f : 0.0; if (q > 0.0) o = min(o, f - 0.22) * 0.62; float c1 = max(1.0, floor((r - 0.5 + gap) / (ww + gap))), P1 = max(r, 0.1) / c1, o1 = 0.5 * min(ww, r - 0.5), beside = r > 1.1 ? 1.0 : 0.0;
    #define COLS(e) ((q > 0.0 ? bar(d, q - o - e, q + o + e, w.x) + bar(d, -q - o - e, -q + o + e, w.x) : bar(d, -o - e, o + e, w.x)) + (k > 0.25 ? bar(d, f + 0.09 - e * 0.5, a - 0.10 + e * 0.5, w.x) + bar(d, -a + 0.10 - e * 0.5, -f - 0.09 + e * 0.5, w.x) : 0.0) + beside * bar(z, 0.0, r, w.x) * row(z, P1, 0.5 * P1 - o1 - e, 0.5 * P1 + o1 + e, w.x))
    cols = min(COLS(0.0), 1.0); frames = min(COLS(tw), 1.0); k = max(k, 0.05); slant = (bar(d, f, a, w.x) - bar(d, -a, -f, w.x)) * bar(yy, 0.0, top - G, w.y); float inBay = bar(d, -a, a, w.x), over = bar(yy, 0.0, top - G, w.y);
    if (paints == 3u) wall = mix(wall, second, inBay * over); if (lit) { float sx = dt * dp, e = dt > 0.0 ? bar(d, a, f + max(k, sx), w.x) : bar(d, -f + min(-k, sx), -a, w.x); shade = max(shade, e * over); shade = max(shade, inBay * bar(y, G - dp * dn, G, w.y)); }
    N = normalize(N + T * slant * min(dp / k, 1.3)); wall *= 1.0 - 0.10 * bar(abs(abs(d) - a), 0.0, 0.05, w.x) * over;
  } else if (use > min(ww, 0.55)) { float c = clamp(floor((use + gap) / (ww + gap)), 1.0, 99.0); if (front && vD.w != 0u && vD.w >> 31 == 0u) { // piers, and windows in each field between them
      float P = float(vD.w & 2047u) * 0.05, pw = float(vD.w >> 11 & 511u) * 0.02, pd = float(vD.w >> 20 & 63u) * 0.02, k = max(1.0, floor(L / P + 0.5)); if (L > P * 0.8) { P = L / k; pier = row(x + 0.5 * pw, P, 0.0, pw, w.x) * bar(yy, 0.0, top - G, w.y); if (pw >= 0.25) c = k * max(1.0, floor((P - pw - 0.1 + gap) / (ww + gap))); if (lit) { float e = min(abs(dt) * pd, P - pw); shade = row(x + (dt > 0.0 ? -0.5 * pw : 0.5 * pw + e), P, 0.0, e, w.x) * bar(yy, 0.0, top - G, w.y); } } }
    if (gap < 0.2) ww = L / c - gap; float P = L / c, o = 0.5 * (c < 1.5 ? min(ww, use) : ww); cell = P; colId = floor(x / P); cols = row(x, P, 0.5 * P - o, 0.5 * P + o, w.x) * bar(x, 0.0, L, w.x); float e = min(tw, 0.5 * P - o); frames = row(x, P, 0.5 * P - o - e, 0.5 * P + o + e, w.x) * bar(x, 0.0, L, w.x); }
  float near = sat(1.7 - 1.4 * max(w.x / max(ww, 0.6), w.y / max(wh, 0.8))); vec2 h = hash22(vec2(colId + s1 * 211.0, fk + vL.w * 0.37)), h2 = hash22(vec2(colId * 1.7 + s2 * 97.0, fk * 3.1 + s1 * 31.0));
  float there = mix(prob, step(h.x, prob), near), rows = row(yy, fh, sill, sill + wh, w.y) * storeys, win = cols * rows * there, fr = max(frames * row(yy, fh, sill - tw * 1.3, sill + wh + tw, w.y) * storeys * there - win, 0.0);
  // What shows in a window: a dark room, or blinds and curtains part of the way down
  float fy = yy - fk * fh, drawn = h2.x < 0.34 ? 0.15 + 0.65 * h2.y : 0.0, cover = mix(0.16, step(sill + wh * (1.0 - drawn), fy), near); vec3 pane = mix(vec3(0.020, 0.023, 0.027), mix(vec3(0.30, 0.28, 0.24), vec3(0.40, 0.39, 0.37), h.y), cover * 0.7); if (has(flags, ${FLAGS.CURTAIN})) pane = mix(vec3(0.03, 0.045, 0.055), wall * 0.6, 0.35);
  pane = mix(pane, sash, 0.08); vec3 c = mix(wall, trim, sat(fr)); if (paints == 2u && front) c = mix(c, second, sat(cols * (storeys - rows))); if (paints == 1u && front && (vK & 16) != 0) c = mix(c, second, bar(y, min(vS.z, vS.w), 99.0, w.y) * (1.0 - fr)); win *= 1.0 - pier; c = mix(c, wall, pier); c = mix(c, pane, win); if (lit) shade = max(shade, cols * there * storeys * row(yy, fh, sill + wh - 0.10 * dn, sill + wh, w.y) * 0.8);
  if (has(flags, ${FLAGS.BALCONY}) && L > 2.6 && front && (paints < 4u || main)) { float a = bar(x, 0.06 * L, 0.94 * L, w.x) * bar(yy, paints == 5u ? (nf - 1.0) * fh - 0.2 : -0.2, nf * fh, w.y), solid = has(flags, ${FLAGS.SOLID}) ? 1.0 : 0.38, b = a * row(yy + 0.2, fh, 0.0, 1.2, w.y) * solid; c = mix(c, has(flags, ${FLAGS.SOLID}) ? mix(wall, trim, 0.5) : paints > 3u ? second : vec3(0.05), b); win *= 1.0 - b; shade *= 1.0 - b; if (lit) { float d = min(1.0 * dn, fh - 1.3); shade = max(shade, a * row(yy + 0.2, fh, fh - d, fh, w.y)); } c *= 1.0 - 0.3 * a * row(yy + 0.2, fh, 1.2, fh, w.y); }
  if (has(flags, ${FLAGS.ESCAPE}) && front && L > 3.2) { float d = abs(x - 0.5 * L), a = bar(d, 0.0, 1.5, w.x) * storeys, e = a * (row(yy, fh, 0.30, 0.42, w.y) * 0.9 + row(yy, fh, 0.42, 1.35, w.y) * 0.20 + 0.06); c = mix(c, paints == 6u ? second : vec3(0.03), sat(e)); if (lit) shade = max(shade, a * row(yy + 0.9 * dn, fh, 0.30, 0.55, w.y) * 0.7); }
  if (K == ${PIECE.REAR} && (vK & 16) != 0 && vD.x >> 25 != 0u) { // what stands at the back, see ../buildings/rears.js: 1 a stair with its landings at one end and its turns, half a storey lower, at the other, 2 a deck, 4 an iron fire escape
    uint u = vD.x >> 24, tone = vE.x >> 28 & 3u; int what = int(u >> 1 & 7u); bool far = (u >> 4 & 1u) != 0u; float wide = 2.0 + 0.7 * float(u >> 5), e = min(0.25, 0.5 * (L - wide)), s = what == 4 ? L * (far ? 0.62 : 0.38) - 0.5 * wide : far ? L - wide - e : e, q = far ? s + wide - x : x - s, a = bar(q, 0.0, wide, w.x), up = a * bar(yy, -9.0, (nf - 1.0) * fh + 1.0, w.y), cov = 0.0; vec3 wood = tone == 0u ? vec3(0.270, 0.246, 0.209) : tone == 1u ? vec3(0.216, 0.122, 0.065) : tone == 2u ? vec3(0.491, 0.479, 0.445) : rgb(vC.y) * 0.92;
    if (what == 1) { cov = up * (bar(q, 0.0, 1.1, w.x) * (row(yy + 0.24, fh, 0.0, 0.24, w.y) + 0.6 * row(yy, fh, 0.0, 1.0, w.y)) + bar(q, 3.1, 4.1, w.x) * (row(yy + 0.5 * fh + 0.24, fh, 0.0, 0.24, w.y) + 0.6 * row(yy + 0.5 * fh, fh, 0.0, 1.0, w.y)) + bar(q, 1.1, 3.1, w.x) * 0.72); wood *= 1.15; }
    if (what == 2) cov = a * (bar(yy, -0.25, 0.02, w.y) + 0.30 * bar(yy, 0.02, 1.02, w.y)); if (what == 4) { wood = vec3(0.03); cov = up * (0.06 + 0.9 * row(yy, fh, 0.30, 0.42, w.y) + 0.2 * row(yy, fh, 0.42, 1.35, w.y)); }
    c = mix(c, wood, sat(cov)); win *= 1.0 - 0.8 * sat(cov); if (lit) shade = max(shade, what == 2 ? a * bar(yy, -min(2.6 * dn, 4.0), -0.25, w.y) : (what == 1 ? 0.5 * (1.0 - 0.6 * sat(cov)) : 0.25) * up); }

  if (has(flags, ${FLAGS.BROW}) && main) { float e = bar(yy, 0.02, 0.50, w.y); c = mix(c, paints == 7u ? second : rgb(vC.z), e); win *= 1.0 - e; shade *= 1.0 - e; } // a low roof of tiles over the shops
  if (front && y < G + w.y) { // the street floor: garage doors, entrances, shop fronts
    float g = y - gf, gh = G - gf, under = bar(yy, -90.0, 0.0, w.y);
    if (has(flags, ${FLAGS.SHOP})) { if (main && gh > 2.6 && (vE.z >> 30 | vE.w >> 30) != 0u) { // shops in their real order: base, glass, sign or awning in the colours of the near version
      float n = max(1.0, floor(L / (float(vE.y >> 24) * 0.1) + 0.5)), P = L / n, i = clamp(floor(x / P), 0.0, n - 1.0); uint c0 = vE.z >> 30 | (vE.w >> 30) << 2; int j = c0 > 0u ? int(uint(i) % c0) : 0; uint u = (j < 3 ? vE.z >> uint(j * 10) : vE.w >> uint(j * 10 - 30)) & 1023u; int kind = int(u >> 8); vec3 sg = lin(vec3(u >> 5 & 7u, u >> 2 & 7u, u & 3u) / vec3(7.0, 7.0, 3.0)); vec2 r = hash22(vec2(i + s1 * 77.0, s2 * 19.0));
      float e = row(x, P, 0.20, P - 0.20, w.x) * under, gl = e * bar(g, 0.52, gh - 0.95, w.y), lo = e * bar(g, -1.5, 0.52, w.y), post = row(x, P / max(1.0, floor(P / 1.6 + 0.5)), 0.0, 0.07, w.x); vec3 frame = r.x < 0.5 ? vec3(0.03, 0.035, 0.03) : r.x < 0.75 ? vec3(0.36, 0.35, 0.32) : vec3(0.10, 0.07, 0.05);
      c = mix(c, mix(frame, vec3(0.10, 0.09, 0.08), r.y), lo); c = mix(c, mix(vec3(0.060, 0.055, 0.050), frame, 0.10 + 0.5 * post), gl); shop = gl; win = max(win * (1.0 - e), gl); if (kind == 1 || kind == 2) c = mix(c, sg, e * bar(g, gh - 0.86, gh - 0.25, w.y));
      if (kind > 1) { float a0 = kind == 3 ? max(2.22, gh - 1.62) : max(2.2, gh - 1.85), a1 = kind == 3 ? gh - 0.25 : gh - 0.88, aw = e * bar(g, a0, a1, w.y); c = mix(c, sg * (kind == 2 ? 1.15 : 1.0), aw); win *= 1.0 - aw; shop *= 1.0 - aw; if (lit) shade = max(shade * (1.0 - aw), e * bar(g, a0 - 0.95 * dn, a0, w.y)); } } }
    else if (main) { vec4 q = vec4(unpackHalf2x16(vE.z), unpackHalf2x16(vE.w)); float hi = min(2.2, gh - 0.2); vec3 door = rgb(vC.w); for (int i = 0; i < 2; i++) { vec2 z = i == 0 ? q.xy : q.zw; if (z.y < 0.5) continue; float a = bar(x, z.x - 0.5 * z.y, z.x + 0.5 * z.y, w.x) * under, b = a * bar(g, -2.0, hi, w.y); c = mix(c, door * (1.0 - 0.25 * row(g, 0.55, 0.0, 0.03, w.y)), b); if (lit) shade = max(shade, a * bar(g, hi - 0.28 * dn, hi, w.y)); }
      float e = q.x > 0.5 * L ? 1.1 : L - 1.1; if (L > 4.4 && gh > 1.0) { float b = bar(x, e - 0.62, e + 0.62, w.x) * bar(g, -1.0, 2.55, w.y); c = mix(c, mix(wall * 0.45, vec3(0.05, 0.035, 0.028), 0.5), b); shade = max(shade, b * 0.75); win *= 1.0 - b; } }
    if (old && gh > 1.6) { float b = bar(yy, -0.16, 0.10, w.y); c = mix(c, trim, b); if (lit) shade = max(shade, bar(yy, -0.16 - 0.10 * dn, -0.16, w.y)); } }

  float d = top - y; if (!level) { float e = bar(d, -0.05, 0.16 * (gable ? 1.3 : 1.0), w.y); c = mix(c, rgb(vC.z), e); win *= 1.0 - e; shade *= 1.0 - e; if (lit) shade = max(shade, bar(d, 0.16, 0.16 + (gable ? 0.2 : 0.38) * dn, w.y)); } // edge of a pitched roof
  else if (front) { // cornice and the shade below it
    float bh = crown == 12 ? float(vD.z >> 27) * 0.1 : crown == 14 ? float(vD.z >> 27) * 0.5 : HIGH[crown], pr = OUT[crown], a = bar(d, 0.0, bh, w.y); vec3 cc = crown == 11 ? wall * 0.92 : crown == 14 ? wall : rgb(vC.z); /* 14: the bare wall above the last windows of a tower */ if (crown > 4 && crown < 7 || crown == 9 || crown == 10) cc *= 1.0 - 0.45 * bar(d, 0.30, 0.42, w.y); c = mix(c, cc, a); win *= 1.0 - a; shade *= 1.0 - a; if (lit) shade = max(shade, bar(d, bh, bh + pr * dn, w.y)); }
  else c = mix(c, rgb(vC.z) * 0.85, bar(d, 0.0, 0.10, w.y));
  if (uNight > 0.0) { // lamps behind the windows: single ones up close, their share of all from afar
    vec2 salt = vec2(s2 * 53.0, s1 * 171.0); float size = clamp(log2(1.3 * max(w.x / clamp(cell, 0.8, 6.0), w.y / max(fh, 1.0))), 0.0, 9.0), some = homesLit(), on = shop > 0.02 ? shop * shopsLit() : win * mix(lamps(vec2(colId, fk), some, floor(size), salt), lamps(vec2(colId, fk), some, floor(size) + 1.0, salt), smoothstep(0.2, 0.8, fract(size))); bool office = vE.x >> 31 != 0u && shop < 0.02; if (office) { float up = clamp(log2(1.3 * w.y / max(fh, 1.0)) + 1.0, 0.0, 7.0), q = officeLit(false), f = up < 1.0 ? mix(lateFloor(s1, fk) ? 1.0 : 0.0, lamps(vec2(0.0, fk), 0.2, 1.0, salt), up) : mix(lamps(vec2(0.0, fk), 0.2, floor(up), salt), lamps(vec2(0.0, fk), 0.2, floor(up) + 1.0, salt), fract(up)); on = win * mix(lamps(vec2(colId, fk), q, floor(size), salt), f > 0.0 && size < 1.0 ? mix(step(h.y, 0.92), 0.92, size) : 0.92, min(f, 1.0)) * max(f, 1.0); } float at = office ? 0.60 * ${LAMP_OFFICE} : 0.35 * ${LAMP_HOME}; vec3 warm = shop > 0.02 ? 0.16 * SHOPLAMP : office ? 0.16 * OFFICELAMP : 0.16 * mix(vec3(1.80, 0.84, 0.27), lampOf(hash22(vec2(fk * 5.3 + s2 * 91.0, colId * 7.7 + s1 * 37.0)).x), near); writeG(mix(min(c, vec3(0.85)), warm, sat(on * 2.5)), N, 0.8, 0.0, 0.0, uNight * (shop > 0.02 ? ${LAMP_SHOP} : at) * on, 1.0); return; }
  bool glass = win > 0.5 && near > 0.35; writeG(min(c, vec3(0.85)), N, glass ? 0.05 : mix(0.88, 0.45, win), 0.0, glass ? ${FLAG.GLASS}.0 : ${FLAG.SHADED}.0, glass ? mix(0.9, 0.15, shade) : 1.0 - 0.94 * shade, 1.0);
}`;
export const townMaterial = () => gMaterial({ name: 'town', side: THREE.DoubleSide, vert: VERT, frag: FRAG, uniforms: { ...town } });
