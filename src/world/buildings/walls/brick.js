// Bricks one could touch, from half a metre to about ten: laid as laid.js says, every one with worn edges, chips, creases and pores of its own, set a little deeper or prouder than the next, in joints of real depth. A look into a joint ends at the side of the next brick or at the mortar, and light that rakes along the wall leaves the joints in shadow: the sun's goes to the light pass as a share (FLAG.SHADED), that of lamps and windows into the cavity.
// Nothing here is a picture: all of it follows from the place on the wall and the seed of the house, so it is as sharp as the lens.
import { gMaterial } from '../../../engine/materials.js';
import { surfaces, SURF, SURF_GLSL } from '../../surfaces.js';
import { KEPT } from '../brickwork.js';
import { FLASH, flashOf } from '../flash.js';
import { LAID, TONES } from './laid.js';
import { TOUCH_FRAG, TOUCH_VERT, own } from './touch.js';

// aSd: seed; 0 to 3 the bond, + 4 painted over, + 8 the ghost of a painted sign, whose colour comes as vTint, + 16 lime that has run down; half of a joint and its depth in tenths of a millimetre. vW: worn, even (0..1).
const FRAG = /* glsl */`${SURF_GLSL} ${TOUCH_FRAG} ${FLASH} ${TONES} ${LAID}
struct Brick { vec2 m, b; float z; vec3 a; }; // its middle, half its size, how far its face lies behind the outermost, its chance numbers
int S, bond; vec2 run; float G, J, W; // seed; bond; stretch of wall; half a joint; how uneven the work is, metres; how worn, 0..1
Brick brickOf(Cell c) {
  Brick q; q.a = rnd(c.id, S); vec3 e = rnd(c.id, S + 101) - 0.5; vec2 lo = c.lo + G + e.xy * J, hi = c.hi - G + (fract(e.yx * 7.3 + 0.5) - 0.5) * J; if (c.lo.x < run.x + 1e-4) lo.x = run.x; if (c.hi.x > run.y - 1e-4) hi.x = run.y;
  q.m = 0.5 * (lo + hi); q.b = 0.5 * (hi - lo); q.z = J * (0.1 + 5.2 * e.z * e.z); return q;
}
// How far its edge has gone back at this spot: rough from the mould, here and there a chip.
float worn(vec2 p, float s) { return W * (0.0030 * (vnoise(p * 71.0 + s) - 0.40) + 0.0012 * (vnoise(p * 240.0 + s) - 0.5) + 0.0075 * smoothstep(0.76, 0.93, vnoise(p * 31.0 + s * 1.7))); }
float outline(vec2 q, vec2 b, float r) { vec2 d = abs(q) - b + r; return length(max(d, 0.0)) + min(max(d.x, d.y), 0.0) - r; }
// Way along v until the box m, b begins: its length, and which side is met (0 upright, 1 level).
vec2 enter(vec2 p, vec2 iv, vec2 m, vec2 b) { vec2 s = (m - b - p) * iv, t = (m + b - p) * iv, a = min(s, t), z = max(s, t); float e = max(a.x, a.y); return e < min(z.x, z.y) && e > 0.0 ? vec2(e, a.x > a.y ? 0.0 : 1.0) : vec2(1e9, 0.0); }
// From p along v, metres along the wall for every metre into it or out of it: the first brick in the way (it becomes q), how deep that is, and its side.
vec2 meet(vec2 p, vec2 v, float back, inout Brick q) {
  vec2 iv = 1.0 / mix(v, vec2(1e-6), vec2(lessThan(abs(v), vec2(1e-6)))); Cell c = lay(p, bond, run); q = brickOf(c); vec2 e = enter(p, iv, q.m, q.b - back), b = (mix(c.lo, c.hi, step(0.0, v)) - p) * iv, w = p + v * min(b.x, b.y) + (b.x < b.y ? vec2(sign(v.x), 0.0) : vec2(0.0, sign(v.y))) * 4e-4;
  Brick n = brickOf(lay(w, bond, run)); vec2 f = enter(p, iv, n.m, n.b - back); if (f.x < e.x) { q = n; return f; } return e;
}
// Share of the light from L (in the axes of the wall) that reaches a spot p, t behind the outermost bricks. px: metres a pixel.
float open(vec2 p, float t, vec3 L, float px) { if (L.z < 0.012) return 0.0; vec2 v = L.xy / max(L.z, 0.03); Brick q; float u = meet(p, v, 0.0004, q).x, w = 0.0004 + 0.7 * px / max(length(v), 0.4); return 1.0 - smoothstep(-w, w, t - u - q.z - 0.0007); }
// A small hole somewhere in every so many squares: the slope of its side, and how deep one is in it. share: how many squares have one.
vec3 pit(vec2 p, float share, int s) { vec2 i = floor(p); vec3 r = rnd(ivec2(i), s); if (r.z > share) return vec3(0.0); vec2 d = p - i - 0.5 - (r.xy - 0.5) * 0.44; float R = 0.05 + 0.24 * pow(fract(r.z / share * 7.0), 2.5), l = length(d) + 0.10 * (vnoise(p * 3.1) - 0.5), k = l / R; return k > 1.0 ? vec3(0.0) : vec3(d / max(l, 0.02) * -k * (1.0 - k * k) * 2.2, 1.0 - k * k); }
// A grain of sand in its square: how much of the pixel it covers, and two chance numbers.
vec3 grain(vec2 p, int s) { vec2 i = floor(p); vec3 r = rnd(ivec2(i), s); vec2 d = p - i - 0.5 - (r.xy - 0.5) * 0.5; d *= 1.0 + 0.5 * (r.yz - 0.5); return vec3(1.0 - smoothstep(0.22 + 0.22 * r.z, 0.34 + 0.22 * r.z, length(d)), fract(r.z * 17.0), fract(r.x * 31.0 + r.y * 7.0)); }
// A piece of wall that somebody has mended with other bricks. m: middle of a brick.
bool mended(vec2 m) { vec2 k = m / vec2(2.3, 1.5) + float(S) * 0.37; ivec2 i = ivec2(floor(k)); vec3 r = rnd(i, S + 7); vec2 f = abs(fract(k) - 0.5 - (r.yz - 0.5) * 0.4); return r.x < 0.10 * W && f.x < 0.10 + 0.22 * r.y && f.y < 0.10 + 0.22 * r.z; }
// Lime that has come out of a joint and run down the bricks below it.
float ran(vec2 p) { ivec2 i = ivec2(floor(p / vec2(0.19, 1.15))); vec3 r = rnd(i, S + 31); if (r.x > 0.13) return 0.0; float top = floor((float(i.y) + 0.55 + 0.42 * r.y) * 1.15 / BY) * BY, t = (top - p.y) / (0.10 + 0.44 * r.z * r.z); if (t < 0.0 || t > 1.0) return 0.0; float x = p.x - (float(i.x) + 0.25 + 0.5 * fract(r.x * 97.0)) * 0.19 - 0.007 * (vnoise(vec2(p.y * 11.0, r.y * 50.0)) - 0.5), w = mix(0.013, 0.003, sqrt(t)) * (0.5 + vnoise(p * vec2(47.0, 19.0))); return (1.0 - smoothstep(0.35 * w, w, abs(x))) * (1.0 - t * t) * (0.55 + 0.45 * vnoise(p * vec2(160.0, 37.0))); }
void main() {
  vec3 rel = fromCam(); float dist = length(rel); if (ign(gl_FragCoord.xy, uFrameNo) < max(smoothstep(uReach * 0.70, uReach, dist), 1.0 - uBorn)) discard;
  vec3 N = normalize(vN), V = rel / dist, d = vec3(dot(V, vTan), dot(V, vBin), dot(V, N)); vec2 p = vUv.xy, gx = dFdx(p) * uKeen, gy = dFdy(p) * uKeen; vec2 pxy = vec2(length(vec2(gx.x, gy.x)), length(vec2(gx.y, gy.y))); float px = max(pxy.x, pxy.y), seed = vS.x / 255.0;
  int how = int(vS.y + 0.5); bond = how & 3; bool paint = (how & 4) != 0; S = int(vS.x + 0.5); run = vR.xy; G = vS.z * 1e-4; W = vW.x; float deep = vS.w * 1e-4, even = vW.y, near = 1.0 - smoothstep(0.0040, 0.0085, px), fine = 1.0 - smoothstep(0.0012, 0.0032, px), micro = 1.0 - smoothstep(0.0006, 0.0018, px); /* joints are drawn as such while they are wider than a pixel or two; holes and grain, which are smaller, go earlier */ J = mix(0.0042, 0.0010, even) * (0.6 + 0.6 * W);
  vec3 wall = weathered(lin(vCol)), lime_ = lime(seed); float light = smoothstep(0.20, 0.42, lum(wall));

  // ---- what the look meets: 0 the face of a brick, 1 its side in the joint, 2 the mortar
  Brick q = brickOf(lay(p, bond, run)); float rc = mix(0.0050, 0.0018, even), D = deep * (0.62 + 0.76 * vnoise(p * 7.0 + seed * 90.0)) + 0.008 * W * smoothstep(0.80, 0.95, vnoise(p * vec2(17.0, 19.0) + seed * 50.0)), t = q.z * near, back = worn(p, q.a.x * 91.0); vec2 v = d.xy / max(-d.z, 0.10) * near, P = p + v * t, side = vec2(0.0); int part = 0;
  bool new_ = mended(q.m) || q.a.z > 0.984; if (new_) { D = 0.0018; back *= 0.3; }
  if (outline(P - q.m, q.b, rc) + back > 0.0) { Brick w = q; vec2 e = meet(p, v, max(back, 0.0), w); if (e.x < D) { part = 1; t = e.x; q = w; side = e.y < 0.5 ? vec2(-sign(v.x), 0.0) : vec2(0.0, -sign(v.y)); } else { part = 2; t = D; } P = p + v * t; if (part == 2) q = brickOf(lay(P, bond, run)); new_ = mended(q.m) || q.a.z > 0.984; if (part > 0) back = worn(P, q.a.x * 91.0); }

  // ---- its colour, and the slope of what is rough on it
  vec2 at = P - q.m, k = abs(at) - q.b + rc, out_ = k.x > 0.0 && k.y > 0.0 ? normalize(k) * sign(at) : k.x > k.y ? vec2(sign(at.x), 0.0) : vec2(0.0, sign(at.y)); float o = outline(at, q.b, rc) + back; vec2 tl = vec2(0.0); float cav = 1.0, rough = 0.90;
  const vec3 EVEN = vec3(0.5, 0.0, 0.0); vec3 s1 = mix(EVEN, slope(P * 71.0 + q.a.x * 91.0), near), s2 = mix(EVEN, slope(P * 240.0 + q.a.x * 91.0), fine), s3 = mix(EVEN, slope(P * 790.0 + 5.0), micro), s4 = mix(EVEN, slope(P * 1700.0 + 9.0), micro); vec3 clay = fired(wall, q.a, light, new_ ? 0.6 : even), c;
  if (new_) clay *= mix(vec3(1.34, 1.22, 1.12), vec3(1.10), light);
  if (part < 2) { // clay: darker towards one end where it stood in the fire, clouds from the flames, creases from the mould and pits where a pebble or a straw has burnt out, the drag of the wire on bricks that were cut
    float cloud = vnoise(P * vec2(17.0, 29.0) + q.a.yz * 77.0), cutBy = smoothstep(0.45, 0.60, even), drag = vnoise(vec2(P.x * 830.0 + q.a.x * 50.0, P.y * 27.0)); c = clay * (1.0 - 0.20 * (1.0 - even) * smoothstep(-0.3, 1.0, at.x / q.b.x * sign(q.a.y - 0.5))) * (0.80 + 0.40 * mix(cloud, s1.x, 0.35)); c *= mix(vec3(1.06, 0.99, 0.93), vec3(0.93, 1.01, 1.08), cloud);
    float swarm = smoothstep(0.50, 0.86, vnoise(P * vec2(19.0, 27.0) + q.a.zx * 60.0)); vec3 h1_ = fine > 0.0 ? fine * pit(P * vec2(88.0, 105.0) + s1.yz * 0.8, 0.006 + W * swarm * (0.05 + 0.30 * q.a.x * q.a.x), S + 11) : vec3(0.0), h2_ = fine > 0.0 ? fine * pit(P * vec2(24.0, 118.0) + q.a.xy * 9.0, (0.02 + 0.09 * step(0.72, q.a.y)) * W, S + 12) : vec3(0.0), h3_ = near > 0.0 ? pit(P * 27.0 + q.a.yx * 5.0, 0.022 * W, S + 13) : vec3(0.0); float hole = max(max(h1_.z, h2_.z), h3_.z);
    c *= (0.84 + 0.32 * s2.x) * (1.0 + 0.30 * (s4.x - 0.5)) * (1.0 - 0.48 * hole * near) * mix(1.0, 0.86 + 0.28 * drag, cutBy * micro); c = mix(c, vec3(0.50, 0.47, 0.41), 0.6 * near * fine * smoothstep(0.965, 0.985, vnoise(P * 290.0 + 31.0)) * (1.0 - even));
    cav *= 1.0 - 0.38 * hole * near; tl -= (s1.yz * 0.060 * W + s2.yz * 0.090 + s3.yz * 0.11 + s4.yz * 0.13) * mix(1.0, 0.55, even); tl += (h1_.xy + h2_.xy * vec2(0.35, 1.0) + h3_.xy) * 0.9 * near + vec2((drag - 0.5) * 0.35 * cutBy * micro, 0.0) + (q.a.yx - 0.5) * 0.045 * W;
    float edge_ = rc * 0.9, b = sat((o + edge_) / edge_); if (part == 0) { tl += out_ * near * b / sqrt(1.06 - b * b); cav *= 1.0 - 0.22 * near * b; c = mix(c, lime_ * 0.85, near * (paint ? 0.0 : 0.55) * (1.0 - smoothstep(0.0, 0.006, -o)) * smoothstep(0.42, 0.72, vnoise(P * 47.0 + 3.0))); }
    else { c = mix(c * 0.8, lime_ * 0.8, 0.5 * s1.x); tl = tl * 0.6 + side * 3.2 * sat(1.4 - (t - q.z) / 0.004) + side * 1.6; cav *= mix(0.80, 0.34, sat((t - q.z) / max(deep, 0.003))); } }
  else { // mortar: sand of many colours in lime, lumpy, rising towards the bricks, crumbled out in places
    vec3 m = new_ ? vec3(0.30, 0.295, 0.28) : lime_, g1 = grain(P * 980.0, S + 21), g2 = grain(P * 470.0 + 7.0, S + 22); float sand = 1.0 - smoothstep(0.00035, 0.0010, px); c = m * (0.72 + 0.30 * s2.x + 0.26 * s3.x); c = mix(c, c * (g1.y > 0.72 ? vec3(1.55, 1.49, 1.38) : g1.y > 0.44 ? vec3(1.14, 1.02, 0.86) : vec3(0.50, 0.48, 0.48)), sand * g1.x * 0.8); c = mix(c, g2.y > 0.6 ? vec3(0.44, 0.41, 0.36) : g2.y > 0.3 ? vec3(0.25, 0.17, 0.11) : vec3(0.085, 0.082, 0.085), micro * g2.x * step(g2.z, 0.20) * 0.85);
    tl -= s1.yz * 0.10 + s2.yz * 0.18 + s3.yz * 0.20 + s4.yz * 0.16; tl -= out_ * 0.9 * (1.0 - smoothstep(0.0005, 0.0040, o)) * near; cav = mix(1.0, mix(0.50, 0.72, sat(o / 0.005)), sat(D / 0.007)); rough = 0.95; }

  // ---- seen from farther away the joints are thinner than a pixel: their share of it, their colour and their shade
  ivec2 id_; vec3 at_; float body = courses(p, bond, G, pxy, id_, at_);
  c = mix(mix(lime_, clay, body), c, near); cav = mix(0.70 + 0.30 * body, cav, near);
  if (paint) { // one paint over bricks and joints; where it has come off the brick shows
    float off = near * smoothstep(0.60, 0.66, vnoise(P * 4.3 + seed * 30.0) * 0.55 + vnoise(P * 23.0) * 0.35 + vnoise(P * 90.0) * 0.18 + 0.10 * W - 0.10); vec3 coat = wall * (1.01 + 0.06 * q.a.x) * mix(0.80 + 0.20 * body, part == 0 ? 1.0 : 0.86, near) * (1.0 + 0.05 * (s1.x - 0.5)); c = mix(coat, fired(vec3(0.262, 0.105, 0.066), q.a, 0.0, 0.0) * (0.75 + 0.5 * s2.x), off * step(float(part), 1.5)); rough = mix(0.62, 0.90, off); tl *= mix(0.72, 1.0, off); }

  bool sign = (how & 8) != 0; if ((how & 16) != 0) { float k = sat((lum(vTint) - lum(wall)) / 0.42), f = 0.5 * vnoise(P * vec2(61.0, 17.0) + 3.0) + 0.3 * s1.x + 0.2 * vnoise(P * vec2(210.0, 60.0)); k *= smoothstep(0.62 - 0.55 * k, 0.80 - 0.40 * k, f) * (part == 1 ? 0.6 : 1.0); c = mix(c, SALT * (0.80 + 0.30 * s2.x), 0.88 * k); rough = 0.92; tl *= 1.0 - 0.3 * k; } // lime that has run down over bricks and joints alike
  else if (sign) { // an old paint that sun and rain have taken: gone from the edges of the bricks first, from some bricks altogether, kept longest in the pores and in the lee of the joints
    float keep = 0.44 * vnoise(p * vec2(2.7, 1.9) + seed * 20.0) + 0.34 * vnoise(P * vec2(17.0, 23.0) + 4.0) + 0.22 * s1.x + 0.30 * (q.a.y - 0.5) + 0.16 * (s2.x - 0.5) + (part == 0 ? -0.30 * smoothstep(-0.011, -0.001, o) : 0.03) - 0.10 * W, cover = mix(${KEPT}, 0.88 * smoothstep(0.24, 0.58, keep), near); c = mix(c, vTint * (0.84 + 0.32 * s2.x) * (part == 1 ? 0.75 : 1.0), cover); rough = mix(rough, 0.80, cover); }

  // ---- years: salt that water has carried out of the wall, rain, dirt, and what drips from sills and irons
  if (near > 0.0 && !paint) c = mix(c, SALT, 0.62 * near * ran(P) * smoothstep(0.15, 0.80, 0.7 * s1.x + 0.3 * vnoise(P * vec2(90.0, 23.0))));
  c = mix(c, SALT, (paint ? 0.0 : BLOOM) * salt(p, seed) * mix(0.75, part == 2 ? 1.0 : 0.25 + 0.75 * smoothstep(-0.018, 0.0, o) * (0.5 + s1.x), near));
  c = aged(c, p, vUv.zw, seed); if (!sign) c *= mix(vec3(1.0), vTint, sat(0.62 + 0.9 * (s1.x - 0.5) + 0.5 * (vnoise(P * vec2(26.0, 5.0)) - 0.5)));
  Surf f = surf(${SURF.CLAY}, P, gx, gy); c = min(c * mix(vec3(1.0), clamp(f.col / 0.44, 0.35, 1.9), mix(0.45, 0.22, near)), vec3(0.86)); tl += f.n.xy * 0.8 * (1.0 - 0.7 * near); cav *= mix(1.0, f.cav, mix(1.0, 0.3, near)); // the picture of clay strews its spots too evenly for a near look

  // ---- light: how much of the sun the bricks around let through, the same for what comes from a lit window or a lamp
  vec3 L = vec3(dot(uSunDir, vTan), dot(uSunDir, vBin), dot(uSunDir, N)), n = normalize(N + vTan * tl.x + vBin * tl.y); float flag = SHADED, aux = 1.0;
  float joints = 1.0 - body, far_ = 1.0 - joints * sat(length(L.xy) / max(L.z, 0.03) * deep / (2.0 * G)); aux = L.z > 0.0 ? near > 0.0 ? mix(far_, open(P, t, L, px), near) : far_ : 1.0;
  if (uNight > 0.0) { vec3 from, tone; windows(rel, N, from, tone); float e = length(from); vec3 l = from / max(e, 1e-9), w = vec3(dot(l, vTan), dot(l, vBin), dot(l, N)); float lit = max(dot(n, from), 0.0); if (lit > 0.0 && near > 0.0) lit *= mix(1.0, open(P, t, w, px), near); glow(c, flag, aux, tone * lit * mix(1.0, cav, 0.5));
    vec3 r = vec3(dot(uRake.xyz, vTan), dot(uRake.xyz, vBin), dot(uRake.xyz, N)); if (uRake.w > 0.0 && r.z > 0.0 && near > 0.0) cav *= mix(1.0, 0.30 + 0.70 * open(P, t, r, px), uRake.w * near); }
  writeG(c, n, rough, 0.0, flag, aux, vAo * cav);
}`;
let mat = null;
export const brickMaterial = engine => mat ??= gMaterial({ name: 'wall-brick', vert: TOUCH_VERT, frag: FRAG, uniforms: { ...surfaces(engine), ...own, ...flashOf(engine) } });
