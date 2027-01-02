// What the near version of a famous building knows about its surfaces beyond material.js: stone with blocks, mortar, bedding and pores, granite of single crystals, bronze with wax and patina, and what weather, hands and feet have done to them.
// It is a program of its own (material.js, finest()), loaded and built in the background when the first near version that asks for it is wanted. A visitor sees that version in the common program until this one is ready; stills and films wait for it. The far versions never see it, and a style that does not ask for it looks as it always did.
//
// A style asks with `fine` (styles.js):
//   plain('lhStone', 'stone', { joint: [1.24, 0.305, 0.008, -0.2], weather: […], more: [0, 0.08, 0, 0.5, 126.5, 1.4], fine: { of: 'stone', bed: 0.8, pit: 0.5, sand: 0.5, mortar: 0.7, soot: 0.5, grow: 0.6, lichen: 0.3, foot: [116.8, 0.5] } });
// All numbers are 0 to 1 unless it says otherwise, and 0 or left out means: nothing of that.
//
//   of: 'stone'     anything mineral: cut and cast stone, concrete, stucco, terracotta
//        bed        layers and veins that lie level, as in limestone and travertine; each block has its own. 0 for concrete
//        pit        holes: long ones along the veins where there is a bed, round pores where there is none
//        sand       the grain of 1 to 3 mm, in tone and relief
//        joint[2]   width of a joint in metres; mortar: how light it is filled, 0 = the tone that joint[3] gives it, 1 = white
//        long       length of the blocks in metres where the style itself draws only level joints (joint[0] = 0): upright joints of mortar between them
//        groove     metres: the level joints are open channels so deep, with their own shade of the sun
//        chip       how often the edges of the blocks are knocked off
//        more[1]    (styles of the kind 'stone') how much the tones of the blocks or fields differ, 0.12 = ±6 %
//        more[3]…   (kind 'stone') strength of the runs and up to four ledges [height above the sea, how far down the longest run reaches]: dirt that runs down the wall below them, dark, here and there pale with lime
//        green      how far these runs come from copper or bronze above: blue-green instead of pale and grey
//   of: 'granite'   size: millimetres of a crystal, 3 to 12; show: how much light and dark crystals differ; rub: 0 split or flamed, 1 polished; mortar, long, chip, more as above
//   of: 'bronze'    lump: how strongly the hand of the sculptor shows; green: how far the patina has gone; wax: how much it shines; hands: [height above the sea, metres] up to where people can reach and have rubbed it bright
//   of: 'copper'    a skin of sheets (fine.copper.js, which also says what its numbers mean): own: [up to eleven numbers]
//   of: 'pane'      a whole office window with its frame and the room behind it (fine.pane.js): own: [up to eleven numbers]
//   for stone, granite and bronze
//        soot       dirt in hollows and below what sticks out. A corner is a hollow as far as its `ao` is below 1 (Geo.use(colour, { ao })); undersides count by themselves
//        grow       what settles and grows on everything that faces the sky: dust, then soot-black and grey-green
//        lichen     rings and crusts of lichen, mostly on the north side and on top
//        foot       [height above the sea, metres]: splashes, scuffs and damp that come up so far from the ground; they fade out again within twice that distance below it
//
// What is smaller than a pixel fades into its mean, so that a wall keeps its tone while one walks up to it. Places are counted in whole numbers a metre (n3), from a corner that moves with the lens in steps of 256 m: so nothing swims, and the numbers stay exact to a thirtieth of a millimetre.
// The numbers are packed in fine.numbers.js, which every helper that builds a landmark loads; the program below comes only when somebody stands near one.
import { COPPER } from './fine.copper.js';
import { PANE } from './fine.pane.js';
// Loops run to a number that the compiler cannot know, and every part is written once: otherwise Direct3D lays all rounds out side by side and builds for a minute.
export const TOOLS = /* glsl */`
const mat3 TILT = mat3(0.00, 0.80, 0.60, -0.80, 0.36, -0.48, -0.60, -0.48, 0.64); // what has no grain of its own is looked up askew: cut along its own planes, as walls, floors and steps would do it, the noise shows its squares
float n3(vec3 p) { float k = floor(p.z), f = p.z - k; f *= f * (3.0 - 2.0 * f); vec2 o = k * vec2(37.0, 17.0); return mix(vnoise(p.xy + o), vnoise(p.xy + o + vec2(37.0, 17.0)), f); } // soft noise, one bump a unit
float see(float w, float n) { return sat(1.7 - 2.3 * w * n); } // how much of a pattern with n bumps a metre is left when a pixel is w metres wide
float lineOf(float d, float h, float w) { return sat((min(d + 0.5 * w, h) - max(d - 0.5 * w, -h)) / w); } // share of a pixel w wide, d from the middle of a line, that the line covers; h: half its width
vec4 rnd4(vec2 p) { return texelFetch(tNoise, ivec2(floor(p)) & 255, 0); }
// The body of a stone at p: x relief in metres, y tone (1 the mean), z warmth. b: bed, pit, sand; w: width of a pixel; own: what sets this block apart from the next
vec3 stoneBody(vec3 p, vec3 b, float w, vec3 own) {
  float h = 0.0, t = 1.0, c = 0.0; vec3 q = p + own * vec3(7.0, 3.0, 7.0), s = TILT * q; float m = n3(s * 5.0) - 0.5, g = n3(s * 19.0) - 0.5; t += 0.05 * m + 0.045 * g * see(w, 19.0); c += 0.5 * m;
  if (b.x > 0.0) {
    q.y += 0.030 * n3(q * vec3(2.0, 1.0, 2.0)) + 0.008 * g + (own.x - 0.5) * 0.10 * q.x + (own.z - 0.5) * 0.10 * q.z; /* no bed is quite level, and no two blocks were cut from the same place */
    float u = n3(q * vec3(1.0, 21.0, 1.0)) - 0.5, k = see(w, 70.0); t += b.x * 0.15 * u; c += b.x * 0.9 * u;
    if (k > 0.0) { float v = n3(q * vec3(5.0, 83.0, 5.0)) - 0.5, x = (n3(q * vec3(13.0, 260.0, 13.0)) - 0.5) * see(w, 200.0), a = see(w, 90.0), o = smoothstep(0.70, 0.84, n3(q * vec3(17.0, 128.0, 17.0)) + 0.30 * u + 0.16 * v) * a * b.y; t += b.x * (0.16 * v * k + 0.10 * x) - 0.55 * o; c += b.x * 0.5 * v * k; h += b.x * (0.0011 * v * k + 0.0005 * x) - 0.0034 * o; } // the holes that plants and bubbles left, in rows
  } else if (b.y > 0.0) { float o = smoothstep(0.80, 0.90, n3(s * 61.0) + 0.10 * m) * see(w, 61.0) * b.y; h -= 0.0030 * o; t -= 0.40 * o; }
  float f = see(w, 290.0) * b.z; if (f > 0.0) { float a = n3(s * 290.0) - 0.5, e = (n3(s * 701.0) - 0.5) * see(w, 701.0); h += f * (0.00075 * a + 0.0004 * e); t += f * (0.17 * a + 0.16 * e); }
  return vec3(h, t, c); }
// The clay that a bronze was modelled in: pressed on in pellets, drawn out with the thumb, scored with a tool
float clay(vec3 q, float w) { q = TILT * q; return 0.0034 * n3(q * 17.0) + 0.0018 * n3(q * vec3(43.0, 31.0, 43.0)) * see(w, 43.0) + 0.0008 * n3(q * 101.0) * see(w, 101.0) + 0.0003 * n3(q * 263.0) * see(w, 263.0); }
// Crystals: the nearest of the points that lie one to a cell. x, y: numbers of their own, z: distance to the next one as a share of a cell
vec3 crystal(vec2 p, int all) { vec2 i = floor(p), f = p - i, id = vec2(0.0); float a = 9.0, b = 9.0; for (int k = 0; k < all; k++) { vec2 o = vec2(float(k % 3) - 1.0, float(k / 3) - 1.0); vec4 r = rnd4((i + o) * 2.0); vec2 d = o + 0.1 + 0.8 * r.xz - f; float e = dot(d, d); if (e < a) { b = a; a = e; id = r.yw; } else if (e < b) b = e; } return vec3(id, sqrt(b) - sqrt(a)); }
// Dirt that water carries down a wall. u: along, d: below the ledge, r: how far the longest run reaches. x: dark, y: pale with lime
vec2 runs(float u, float d, float r, float w, float s) { float x = d / r, v = u + 0.020 * vnoise(vec2(d * 2.3, s)) + 0.006 * vnoise(vec2(d * 11.0, s + 3.0)), many = 0.30 + 0.70 * smoothstep(0.30, 0.68, vnoise(vec2(u * 0.37, s + 21.0))), a = vnoise(vec2(v * 1.7, s)), b = mix(0.5, vnoise(vec2(v * 7.3, s + 7.0 + d * 0.10)), see(w, 7.3)), c = mix(0.5, vnoise(vec2(v * 31.0, s + 13.0 + d * 0.25)), see(w, 31.0)), n = 0.40 * a + 0.33 * b + 0.27 * c;
  return vec2(smoothstep(0.36 + 0.50 * x, 0.60 + 0.44 * x, n) * (1.0 - x * x) * many + 0.35 * exp(-7.0 * d) * (0.5 + n), smoothstep(0.64 + 0.25 * x, 0.78 + 0.2 * x, 1.0 - 0.6 * b - 0.4 * c) * (1.0 - x) * many); }
// Everything a fine style adds. F, G, H: its twelve numbers; J, M: joints and the first of its \`more\`; fw: width of a pixel along vT, w: that of the area it covers, in metres, px: the longer of its sides
void fine(vec4 F, vec4 G, vec4 H, vec4 J, vec4 M, int id, float seed, vec2 fw, float w, float px, vec3 L, inout vec3 alb, inout vec3 N, inout float rough, inout float metal, inout float ao, inout float lit) {
  int of = int(F.x + 0.5); float brass = of < 3 ? floor(F.w * 0.5 + 0.01) / 15.0 : 0.0; if (of < 3) F.w = mod(F.w, 2.0); vec3 N0 = N, p = fromCam() + (uCam - floor(uCam / 256.0 + 0.5) * 256.0), T = normalize(vec3(N.z, 0.0, -N.x) + vec3(1e-6, 0.0, 0.0)), U = cross(N, T); float side = sat(1.0 - abs(N.y) * 1.3), up = smoothstep(0.35, 0.85, N.y), under = smoothstep(0.10, 0.70, -N.y), y = vWorld.y, e = max(0.0011, w * 0.8), low = sat(1.0 - vA), t = 1.0; vec2 g = vec2(0.0);
  // ---- which block, and how far its edges are
  bool laid = of < 3 && J.z > 0.0, open = H.x > 0.0; vec2 S = vec2(G.w > 0.0 ? G.w : J.x, J.y), u = vT, n = vec2(0.0), d = vec2(9.0), sg = vec2(0.0); float deep = 0.5 * J.z, mortar = mod(H.y, 2.0), chip = floor(H.y * 0.5 + 0.01) / 15.0; vec3 own = vec3(0.5);
  if (laid) { if (S.y > 0.0) n.y = floor(u.y / S.y); if (S.x > 0.0) { if (G.w > 0.0) u.x += S.x * (0.5 * mod(n.y, 2.0) + 0.10 * (hash12(vec2(n.y, seed + 2.0)) - 0.5)); else if (M.x > 0.0) u.x += S.x * (0.5 * mod(n.y, 2.0) + 0.24 * M.x * hash12(vec2(n.y, seed))); n.x = floor(u.x / S.x); } vec2 f = vec2(S.x > 0.0 ? (fract(u.x / S.x + 0.5) - 0.5) * S.x : 9.0, S.y > 0.0 ? (fract(u.y / S.y + 0.5) - 0.5) * S.y : 9.0); d = abs(f); sg = sign(f);
    own = vec3(hash12(n + seed), hash12(n + seed + 41.0), hash12(n + seed + 83.0)); float some = sat(1.0 - 1.4 * max(S.x > 0.0 ? fw.x / S.x : 0.0, S.y > 0.0 ? fw.y / S.y : 0.0)); alb *= 1.0 + (vec3(0.92, 1.0, 1.10) * (own.x - 0.5) + vec3(0.62, 0.56, 0.44) * step(0.955, own.z)) * M.y * some; alb *= mix(vec3(1.0), vec3(1.0 + 0.5 * M.y * (own.y - 0.5), 1.0, 1.0 - 0.9 * M.y * (own.y - 0.5)), some); } // now and then a stone was replaced
  // ---- the body, its relief from three points
  int taps = of == 2 ? 0 : px < 0.013 ? 3 : 1; float h0 = 0.0, warm = 0.0;
  for (int i = 0; i < taps; i++) { vec3 q = p; if (i == 1) q += T * e; else if (i == 2) q += U * e; vec3 a = of == 1 ? stoneBody(q, F.yzw, w, own) : vec3(clay(q, w) * F.y, 1.0, 0.0); if (i == 0) { h0 = a.x; t = a.y; warm = a.z; } else if (i == 1) g.x = (a.x - h0) / e; else g.y = (a.x - h0) / e; }
  if (of == 1) { alb *= 1.0 + vec3(0.07, 0.0, -0.10) * warm; rough = sat(rough + 0.25 * (1.0 - t)); }
  // ---- what several parts need: soft noise of six sizes
  vec3 pt = TILT * p; float n1 = n3(pt * 2.0), n2 = n3(pt * 9.0), n4 = mix(0.5, n3(pt * 41.0), see(w, 41.0)), n5 = mix(0.5, n3(pt * 173.0), see(w, 173.0));
  if (of == 2) { float k = 1.0 / F.y, f = sat(1.9 - 1.05 * mix(w, px, 0.5) * k); /* a floor seen at a flat angle loses them by the long side of a pixel, or they crawl */ vec2 q = abs(N0.y) > 0.7 ? p.xz : vec2(dot(p, T), p.y); q += own.xy * 3.0; t *= 1.0 + 0.15 * (n2 - 0.5) + 0.12 * (n4 - 0.5); /* three kinds of crystal: pale feldspar, grey quartz that is half clear, black mica in small flakes; one broad tone below them */
    if (f > 0.0) { q *= k; q += 0.35 * vec2(vnoise(q * 1.7), vnoise(q * 1.7 + 51.0)); int all = f > 0.0 ? 9 : 0; vec3 c = crystal(q, all), m = crystal(q * 1.9 + 31.0, all); float dark = step(0.80, m.x) * step(m.y, 0.80), grey = step(c.x, 0.27); vec3 o = mix(mix(vec3(1.10, 1.07, 1.02) + 0.34 * (c.y - 0.5) * vec3(1.15, 1.0, 0.85), vec3(0.80, 0.84, 0.90) + 0.22 * (c.y - 0.5), grey), vec3(0.20, 0.19, 0.19), dark); o = mix(o, vec3(1.0), 1.0 - F.z) / mix(vec3(1.0), vec3(0.888, 0.877, 0.860), F.z); alb *= mix(vec3(1.0), o, f);
      rough = mix(rough, mix(mix(0.72, 0.34, F.w), mix(0.50, 0.22, F.w), grey), 0.8 * f); N = normalize(N + (T * (c.y - 0.5) + U * (c.x - 0.5)) * mix(0.30, 0.05, F.w) * f); ao *= 1.0 - 0.25 * (1.0 - F.w) * f * smoothstep(0.16, 0.0, c.z); } }
  // ---- joints: mortar in some, open channels in others, and what has broken off beside them
  if (laid) { float a = vnoise(vec2(u.x * 47.0, n.y * 7.0 + seed)) - 0.5, b = vnoise(vec2(u.y * 47.0, n.x * 7.0 + seed + 9.0)) - 0.5, wob = 0.0016 * see(w, 90.0); vec2 c = vec2(S.x > 0.0 ? lineOf(d.x + b * wob, deep * (G.w > 0.0 && open ? 0.45 : 1.0), fw.x) : 0.0, S.y > 0.0 ? lineOf(d.y + a * wob, deep, fw.y) : 0.0);
    float line = open ? c.x * (1.0 - c.y) : max(c.x, c.y), gone = smoothstep(0.24, 0.16, vnoise(vec2(u.x * 2.3 + n.x * 5.0, u.y * 2.3 + n.y * 3.0 + seed))) * see(w, 30.0); vec3 fill = mortar > 0.0 ? mix(alb * (1.0 - J.w), vec3(0.60, 0.585, 0.55), mortar) : alb * (1.0 - J.w); fill *= (1.0 + 0.16 * (n5 - 0.5)) * (0.82 + 0.36 * n2); fill = mix(fill, alb * 0.42, gone * (mortar > 0.0 ? 0.8 : 0.0)); alb = mix(alb, fill, line); t = mix(t, 1.0, line); ao *= 1.0 - 0.3 * line * gone;
    // the edges of a block are rounded by a few millimetres, those of its joint lie a little deeper
    float r = max(0.0035, 0.7 * w), edge = sat(2.2 - w * 260.0); vec2 k = vec2(S.x > 0.0 && !(open && c.y > 0.5) ? smoothstep(deep + r, deep, d.x) * (1.0 - c.x) : 0.0, S.y > 0.0 ? smoothstep(deep + r, deep, d.y) * (1.0 - c.y) : 0.0) * edge; g -= k * sg * vec2(0.45, open ? 0.9 : 0.45);
    if (chip > 0.0) { float z = min(d.x, d.y) - deep, o = smoothstep(0.0, 0.010 + w, chip * 0.030 * smoothstep(0.80, 1.15, n3(pt * 23.0) + 0.35 * n4 + 0.15) - z) * (1.0 - line) * sat(1.6 - w * 110.0); alb *= 1.0 + 0.20 * o; g -= 1.1 * o * sg * step(d, d.yx) * step(0.0, z); ao *= 1.0 - 0.22 * o; }
    if (open && side > 0.0) { // a channel: dark at its back, its upper lip throws a shade into it, its lower one catches the light
      float v = c.y * side, high = J.z, at = sat(0.5 - sg.y * d.y / high), ln = max(dot(L, N0), 0.04), lu = dot(L, U), far = H.x * lu / ln / high, z = lu > 0.0 ? smoothstep(far - w / high - 0.02, far + w / high + 0.02, at) : 1.0; z = mix(z, sat(1.0 - abs(far)), sat(w / high * 1.6 - 0.6)); lit *= mix(1.0, z * step(0.03, dot(L, N0) + 0.03), v); ao *= 1.0 - v * mix(0.62, 0.45, at); alb *= 1.0 - v * 0.22; } }
  if (of == 3) { // ---- bronze: a skin of oxide, brown and black, that rain washes green; wax over it
    float a = n3(pt * 3.0), f = n4, b = n2, k = n5, rain = sat(N0.y * 0.8 + 0.25) * vA, wash = n3(vec3(p.x * 23.0, p.y * 2.0, p.z * 23.0)), gr = F.z * sat(smoothstep(0.40, 0.80, 0.55 * rain + 0.42 * b + 0.30 * (f - 0.5) + 0.25 * (a - 0.5)) * 0.9 + 0.9 * side * smoothstep(0.54, 0.72, wash) * smoothstep(0.30, 0.55, a)), old = F.z * smoothstep(0.75, 0.30, vA + 0.35 * (f - 0.5)) * (0.55 + 0.45 * b);
    alb *= mix(vec3(1.15, 1.10, 1.02), vec3(1.75, 1.30, 0.92), smoothstep(0.36, 0.76, 0.5 * b + 0.3 * f + 0.2 * a) * 0.7) * (0.84 + 0.32 * k); alb = mix(alb, vec3(0.105, 0.128, 0.104) * (0.70 + 0.6 * f), 0.62 * gr); alb = mix(alb, vec3(0.100, 0.165, 0.130) * (0.6 + 0.8 * k), 0.75 * old); rough = mix(mix(0.66, 0.38, F.w), 0.78, sat(0.75 * gr + old)) + 0.20 * (f - 0.5) + 0.12 * (k - 0.5) + 0.10 * (b - 0.5); metal = mix(0.42, 0.05, sat(gr + 1.3 * old));
    if (H.w > 0.0) { float o = smoothstep(H.z + H.w, H.z + 0.4 * H.w, y + 0.10 * (b - 0.5)) * smoothstep(0.70, 0.95, vA) * smoothstep(0.35, 0.6, a * 0.4 + f * 0.6 + 0.15); alb = mix(alb, vec3(0.46, 0.30, 0.155), 0.75 * o); metal = mix(metal, 0.9, o); rough = mix(rough, 0.24, o); } }
  // ---- weather, the same for all: dirt in hollows, what lies and grows on top, lichen, splashes from the ground
  if (G.x > 0.0) { float o = sat(G.x * (1.5 * smoothstep(0.05, 0.75, low + 0.30 * (n2 - 0.5) + 0.2 * (n4 - 0.5)) + 0.55 * under * (0.5 + n1))); alb = mix(alb, alb * vec3(0.34, 0.315, 0.28) + 0.006, 0.9 * o * (0.75 + 0.5 * n4)); rough = mix(rough, 0.95, o); metal *= 1.0 - o; }
  vec4 D = texelFetch(tSty, ivec2(3, id), 0); float again = D.y; /* below zero: the first two ledges come again every so many metres, storey by storey */
  if (again < 0.0 && D.w != 0.0) { vec2 o = vWorld.xz - D.xz, a = vec2(cos(D.w), -sin(D.w)), b = vec2(-a.y, a.x), q = vec2(dot(o, a), dot(o, b)), n = abs(q.y) > abs(q.x) ? b * sign(q.y) : a * sign(q.x); lit *= smoothstep(-0.005, 0.045, dot(L.xz, n) + 0.095 * L.y); } /* a square tower round D.xz, turned by D.w: where the sun stands behind a whole side, none of it gets into its hollows, which its map is too coarse to know */ int ledges = M.w > 0.0 && side > 0.3 && of < 3 ? again < 0.0 ? 2 : 4 : 0; vec2 r = vec2(0.0); for (int i = 0; i < ledges; i++) { vec4 C = texelFetch(tSty, ivec2(2 + i / 2, id), 0); if ((i & 1) == 1) C.xy = C.zw; float a = C.x - y; if (again < 0.0) a = mod(a, -again); if (a > 0.0 && a < C.y) r = max(r, runs(vT.x + 17.3 * float(i), a, C.y, w, seed * 0.71)); }
  r *= M.w * smoothstep(0.35, 0.75, side); alb *= mix(vec3(1.0), mix(vec3(0.43, 0.405, 0.365), vec3(0.36, 0.43, 0.35), brass), sat(r.x * (0.8 + 0.4 * n4))); alb = mix(alb, mix(max(alb, vec3(0.56, 0.55, 0.51)), vec3(0.170, 0.245, 0.178), brass), 0.45 * sat(r.y * (1.0 + brass)));
  if (G.y > 0.0 && up > 0.0) { float o = G.y * up * smoothstep(0.30, 0.66, 0.42 * n1 + 0.34 * n2 + 0.24 * n4 + 0.10); alb = mix(alb, mix(vec3(0.185, 0.180, 0.158), vec3(0.120, 0.128, 0.092), smoothstep(0.45, 0.7, n2 * 0.5 + n4 * 0.5)) * (0.7 + 0.6 * n5), 0.78 * o); rough = mix(rough, 0.96, o); metal *= 1.0 - o; }
  float a = G.z * sat(0.06 - 0.94 * N0.z + 0.55 * up) * (1.0 - under) * smoothstep(0.34, 0.66, n1); if (a > 0.02) { float c = 0.52 * n3(pt * 13.0 + 3.0) + 0.48 * n3(pt * 37.0), o = mix(0.22 * a, smoothstep(0.0, 0.13, c - mix(0.72, 0.46, a)), see(w, 22.0)), k = n3(pt * 4.3 + 7.0); vec3 crust = k < 0.56 ? vec3(0.300, 0.305, 0.265) : k < 0.66 ? vec3(0.075, 0.078, 0.066) : vec3(0.330, 0.240, 0.105); crust = mix(vec3(0.255, 0.250, 0.205), crust, see(w, 14.0)); alb = mix(alb, crust * (0.75 + 0.5 * n5), 0.72 * o); t = mix(t, 1.0, 0.5 * o); g *= 1.0 - 0.4 * o; } // crusts in clusters where it stays damp, mostly on the north side
  if (H.w > 0.0 && of < 3) { float z = (y - H.z) / H.w, k = z + 1.0 * (n3(vec3(p.x, p.y * 0.35, p.z) * 1.4 + 9.0) - 0.5) + 0.45 * (n2 - 0.5) + 0.20 * (n4 - 0.5), o = smoothstep(1.0, -0.1, k); o *= o * smoothstep(-2.2, -0.8, z) * side; alb *= mix(vec3(1.0), vec3(0.50, 0.465, 0.40), 0.85 * o * (0.65 + 0.35 * n2 + 0.25 * n4)); }
  alb *= t; if (taps == 3) N = normalize(N - (T * g.x + U * g.y) * sat(1.9 - px * 110.0)); rough = clamp(rough, 0.06, 1.0); }
${COPPER}${PANE}`;
