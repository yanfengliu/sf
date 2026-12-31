// The finish of things a lens comes within a hand's breadth of (fine.js makes them): leather with its creases, weave, stitches, brushed metal, brass, oak under old varnish, screens, dust.
// All of it is worked out from where a spot lies on its piece, in metres, so nothing gets coarse up close and nothing swims when the piece moves. A detail smaller than a point of the picture fades and leaves its share in the roughness.
//   const mat = closeMaterial(sheet, bends)      sheet: the texture with everything printed (labels.js); goes into a Part as { mat }. bends: for a piece whose corners move by themselves; it brings where they were (before)
import * as THREE from 'three';
import { gMaterial, FLAG } from '../../../engine/materials.js';
import { LUX } from '../../../engine/sky.js';
import { F } from './fine.js';

const VERT = /* glsl */`
in vec3 position; in vec4 normal; in vec3 aLoc;
#ifdef BENDS
in vec3 before; // where this corner was one picture ago, in the metres of the piece
#else
#define before position
#endif
 in vec4 aCol; in vec4 aMat; in vec2 aUv; uniform mat4 uPrevModel, modelViewMatrix; uniform vec4 uTint;
#ifndef SHADOW
out vec3 vObj, vNo, vLoc; out vec4 vCol; flat out vec4 vMat; out float vWear; out vec2 vUv;
#endif
flat out float vFade;
void main() {
  vec4 p = vec4(position, 1.0); vFade = uTint.a; emitRel(mat3(modelMatrix) * position + relTo(modelMatrix[3].xyz), (uPrevModel * vec4(before, 1.0)).xyz, normalize(mat3(modelMatrix) * normal.xyz));
  gl_Position = projectionMatrix * modelViewMatrix * p; // by way of the city's metres the last tenth of a millimetre would get lost, a whole point of the picture at 20 cm
#if defined(BENDS) && !defined(SHADOW)
  { float z = min((modelViewMatrix * p).z + 0.007, -0.021); gl_Position.z = (projectionMatrix[2][2] * z + projectionMatrix[3][2]) / -z * gl_Position.w; } // cloth swings a little further than worn.js can know: a strap still lies on top of it
#endif
#ifndef SHADOW
  vObj = position; vNo = normal.xyz; vLoc = aLoc; vCol = aCol; vMat = aMat; vWear = normal.w; vUv = aUv;
#endif
}`;

// Turning, and where a finger has been: also for the polish over it (polish.js).
export const HAND = /* glsl */`vec2 spin(vec2 p, float a) { float c = cos(a), s = sin(a); return vec2(c * p.x - s * p.y, s * p.x + c * p.y); }
float touch(vec2 p) { vec2 g = p / 0.034, c = floor(g), o = hash22(c + 11.0); if (hash12(c + 4.0) < 0.55) return 0.0; vec2 d = spin((g - c - 0.3 - 0.4 * o) * 0.034, o.x * 6.28) / vec2(0.0062, 0.0088); float r = length(d), w = 0.5 + 0.5 * cos((length(d * vec2(6.2, 8.8) + vec2(2.0, 5.0) + 0.8 * vnoise(p * 300.0))) * 6.28 / 0.47); return (1.0 - smoothstep(0.7, 1.0, r)) * (0.35 + 0.65 * w); }
`;
// What oak looks like, also for the outside of the cable car (../cablecar/enamel.js). seen: 1 while something of this size is wider than a point of the picture
export const OAKEN = /* glsl */`float seen(float size, float px) { return 1.0 - smoothstep(size * 0.3, size * 1.0, px); }
float streak(vec2 p, float l, float w) { return vnoise(vec2(p.x / l, p.y / w)); }
// Oak. q: x along the grain. Rings of a tree whose heart lies outside the board, vessels as fine dark strokes, and the flecks of the rays.
vec4 oak(vec3 q, float px) { float way = q.y + 0.71 * q.z, big = vnoise(vec2(q.x * 3.1, way * 9.0)) - 0.5; vec2 d = q.yz + vec2(0.031, 0.093) + 0.010 * big + 0.0016 * vec2(vnoise(vec2(q.x * 21.0, way * 60.0)), vnoise(vec2(q.x * 17.0 + 9.0, way * 70.0))); float R = length(d) / 0.0033; R += 2.6 * vnoise(vec2(R * 0.27, 5.0)) + 0.9 * vnoise(vec2(R * 0.83, 9.0)); /* good years and lean ones */ float n = floor(R), f = R - n, early = (1.0 - smoothstep(0.10, 0.62, f + 0.18 * hash12(vec2(n, 3.0)))) * (0.35 + 0.65 * hash12(vec2(n, 8.0)));
  float ves = seen(0.00035, px) * smoothstep(0.60, 0.80, streak(vec2(q.x + n * 0.37, way), 0.0065, 0.00023)) * (0.18 + 0.82 * early), fib = streak(vec2(q.x, way), 0.02, 0.00042), ray = smoothstep(0.74, 0.86, streak(vec2(q.x + 3.0, way + 0.7), 0.0035, 0.0011)) * smoothstep(0.35, 0.75, vnoise(vec2(q.x * 14.0, way * 40.0))); return vec4(early, ves, fib, ray); }
`;
const FRAG = /* glsl */`
in vec3 vObj, vNo, vLoc; in vec4 vCol; flat in vec4 vMat; in float vWear; in vec2 vUv; flat in float vFade; uniform sampler2D tSheet; uniform mat4 modelMatrix;
bool faded(float f) { float n = fract(52.9829189 * fract(dot(gl_FragCoord.xy + 5.588238 * f, vec2(0.06711056, 0.00583715)))); return vFade > 0.0 ? n > vFade : n < -vFade; }
vec3 lin(vec3 c) { return c * (c * (c * 0.305306011 + 0.682171111) + 0.012522878); }
${OAKEN}vec3 cell(vec2 p) { vec2 i = floor(p), f = p - i; float a = 8.0, b = 8.0, id = 0.0; for (int y = -1; y <= 1; y++) for (int x = -1; x <= 1; x++) { vec2 g = vec2(x, y), r = g + 0.12 + 0.76 * hash22(i + g) - f; float d = dot(r, r); if (d < a) { b = a; a = d; id = hash12(i + g + 7.7); } else if (d < b) b = d; } return vec3(sqrt(a), sqrt(b), id); }
${HAND}// One flock of short hairs lying every way
float hairs(vec2 p, float w) { return max(max(streak(spin(p, 0.4), w * 14.0, w), streak(spin(p, 1.5), w * 11.0, w)), streak(spin(p, 2.5), w * 17.0, w)); }
// Cloth of yarns over and under each other: x height, y number of the yarn on top, z 1 where the one along x is
vec3 weave(vec2 p) { vec2 i = floor(p), f = p - i - 0.5; float over = mod(i.x + i.y, 2.0), hx = sqrt(max(0.0, 1.0 - 3.6 * f.y * f.y)) * (0.45 + 0.55 * cos(PI * f.x)), hy = sqrt(max(0.0, 1.0 - 3.6 * f.x * f.x)) * (0.45 + 0.55 * cos(PI * f.y)), h = over > 0.5 ? max(hx, hy * 0.45) : max(hy, hx * 0.45); bool x = over > 0.5 ? hx > hy * 0.45 : hx * 0.45 > hy; return vec3(h, x ? i.y + 311.0 : i.x, x ? 1.0 : 0.0); }
// Knitted cloth: rows of small loops, each a V of two round legs. 0 in the furrow between two rows, 1 on a leg
float knit(vec2 p) { vec2 g = p / vec2(0.00105, 0.00082); float x = abs(fract(g.x) - 0.5) * 2.0, l = 2.0 * x - 1.0, y = fract(g.y - 0.85 * x + 0.5 * mod(floor(g.x), 2.0)); return (1.0 - l * l) * (0.50 + 0.50 * smoothstep(0.0, 0.28, y) * smoothstep(1.0, 0.72, y)); }
float bareness(vec3 q, float wear, float a) { vec2 p = vec2(q.x, q.y + 0.71 * q.z); float n = 0.5 * vnoise(p * vec2(60.0, 210.0)) + 0.32 * vnoise(p * vec2(300.0, 900.0)) + 0.18 * vnoise(p * vec2(1500.0, 2600.0)); return wear * (0.35 + 0.65 * a) + 0.42 * a * vnoise(p * vec2(7.0, 19.0)) - 0.16 - n * 0.98; } // from 0 on the varnish is gone, a little below it is thin and dull
float chips(vec2 p, float wear, float a) { float n = 0.26 * vnoise(p * 97.0) + 0.36 * vnoise(p * 270.0) + 0.24 * vnoise(p * 760.0) + 0.14 * vnoise(p * 2300.0), few = vnoise(p * 17.0 + 4.0); return smoothstep(-0.03, 0.03, (wear * 1.15 + 0.10) * a * (0.35 + 1.45 * few * few + 0.35 * vnoise(p * 53.0)) - n); } // in clusters, here a few and there none
float grain(vec2 p, float s, float px) { float v = seen(s, px); if (v <= 0.0) return 0.0; vec2 q = p / s; q += 0.6 * vec2(vnoise(q * 0.43 + 3.1), vnoise(q * 0.43 + 19.7)); vec3 c = cell(q); return v * s * (0.075 * smoothstep(0.02, 0.40, c.y - c.x) - 0.035 * c.x * c.x); }

// How far a spot stands out, in metres
float high(int k, vec3 q, float px, float a, float wear) {
  vec2 p = q.xy + q.z * 0.61;
  if (k == ${F.SOFT}) return grain(p, 0.0010 + 0.0012 * a, px) * 0.62 + 0.000006 * seen(0.0002, px) * vnoise(p / 0.00016);
  if (k == ${F.LEATHER} || k == ${F.HOLES}) { float h = grain(p, 0.0005 + 0.0016 * a, px) * (1.0 - 0.55 * wear) + 0.00010 * smoothstep(0.55, 0.9, vnoise(p * vec2(95.0, 330.0))) * wear; if (k == ${F.HOLES}) { vec2 g = p / 0.0030; g.x += 0.5 * mod(floor(g.y), 2.0); g = (fract(g) - 0.5) * 0.0030; h -= 0.00035 * (1.0 - smoothstep(0.00042, 0.00072, length(g))) * seen(0.0012, px); } return h; }
  if (k == ${F.WEAVE}) { float y = 0.0007 + 0.0012 * a; vec2 g = p / y; return y * 0.30 * seen(y, px) * weave(g).x + 0.00004 * seen(0.00025, px) * hairs(p, 0.00012); }
  if (k == ${F.FELT}) return 0.00014 * seen(0.0004, px) * hairs(p, 0.00016) + 0.00006 * seen(0.0012, px) * vnoise(p * 900.0);
  if (k == ${F.KNIT}) return 0.00011 * seen(0.00048, px) * knit(p) + 0.00001 * seen(0.0002, px) * hairs(p, 0.00009);
  if (k == ${F.CARPET}) { vec3 c = cell(p / 0.0021 + 0.7 * vnoise(p * 300.0)); return 0.0011 * seen(0.0021, px) * (1.0 - c.x) + 0.0002 * seen(0.0004, px) * hairs(p, 0.00018); }
  if (k == ${F.HARD}) return 0.000022 * seen(0.0005, px) * vnoise(p / 0.00042) + 0.000012 * seen(0.00025, px) * vnoise(p / 0.0002 + 7.0);
  if (k == ${F.BRUSHED}) return 0.0000030 * seen(0.00012, px) * streak(p, 0.030, 0.00010) + 0.0000060 * seen(0.0003, px) * streak(p + 0.3, 0.055, 0.00026);
  if (k == ${F.CHROME}) return 0.0000012 * seen(0.0003, px) * vnoise(p / 0.0012);
  if (k == ${F.BRASS}) return 0.0000022 * seen(0.00025, px) * (streak(p, 0.013, 0.00016) + streak(spin(p, 1.1), 0.019, 0.00019) + streak(spin(p, 2.0), 0.011, 0.00022)) + 0.000014 * vnoise(p * 260.0);
  if (k == ${F.IRON}) { float c = chips(p, wear, a); return -0.00011 * c * seen(0.0006, px) + mix(0.000016 * vnoise(p * vec2(90.0, 600.0)) + 0.000010 * vnoise(p * 1500.0), 0.00005 * vnoise(p * 2300.0), c); }
  if (k == ${F.OAK}) { float b = smoothstep(-0.035, 0.035, bareness(q, wear, a)), v = seen(0.0008, px); vec4 w = oak(q, px); return v * (-0.00008 * b - w.y * mix(0.000014, 0.00016, b) + 0.00003 * b * w.z) + mix(0.000030 * vnoise(vec2(q.x * 110.0, (q.y + 0.71 * q.z) * 170.0)), 0.0, b); }
  if (k == ${F.RUBBER}) return 0.000022 * seen(0.0003, px) * vnoise(p / 0.00026) + 0.00003 * vnoise(p * 900.0);
  if (k == ${F.WEB}) { float s = mod(floor(q.y / 0.0047 + 100.5), 2.0) * 2.0 - 1.0, e = abs(fract(q.y / 0.0047 + 100.5) - 0.5), d = (q.x + s * q.y * 1.1) / 0.00105; return seen(0.00105, px) * (0.00013 * (0.5 + 0.5 * cos(2.0 * PI * d)) - 0.00010 * smoothstep(0.40, 0.5, e)) + 0.00001 * seen(0.0002, px) * hairs(p, 0.00009); }
  if (k == ${F.THREAD}) return 0.00007 * seen(0.0005, px) * abs(sin(PI * (q.x + q.y * 0.9) / 0.00062)) + 0.000012 * seen(0.0001, px) * vnoise(p / 0.00007);
  if (k == ${F.PRINT}) return a > 0.5 ? 0.0 : 0.000014 * seen(0.0003, px) * hairs(p, 0.00015);
  if (k == ${F.CRUMB}) return 0.0009 * vnoise(p * 900.0) + 0.0004 * vnoise(p * 2600.0);
  return 0.0;
}
// Dust: a veil, grains, now and then a fibre. How much of the surface it covers
float dust(vec2 p, float px) { float d = 0.018 + 0.030 * smoothstep(0.30, 0.80, vnoise(p * 9.0) * 0.5 + vnoise(p * 41.0) * 0.3 + vnoise(p * 190.0) * 0.2); for (int i = 0; i < 2; i++) { float s = i == 0 ? 0.0042 : 0.0017; vec2 g = p / s + float(i) * 17.3, c = floor(g), o = hash22(c); float r = (0.10 + 0.16 * hash12(c + 5.0)) * (i == 0 ? 0.35 : 0.42), on = step(0.62, hash12(c + 9.0)); d = max(d, on * seen(0.0009, px) * (1.0 - smoothstep(r * 0.6, r, length((g - c - 0.25 - 0.5 * o) * vec2(1.0, 0.7 + 0.6 * o.x))))); }
  vec2 g = p / 0.021, c = floor(g), o = hash22(c + 3.0), l = spin(g - c - 0.5, o.x * 6.28); if (o.y > 0.70) { float b = l.y - 0.10 * sin(l.x * 9.0 + o.x * 40.0); d = max(d, seen(0.00035, px) * step(abs(l.x), 0.13 + 0.13 * o.x) * (1.0 - smoothstep(0.0016, 0.0045, abs(b)))); } return d; }

// Light on the lining that comes from below. Wet stones, waxy leaves and varnish beside the road throw the low sun up through the window on its side: spots with bright rims, cut out by the frame of the window, that stay with the road and so wander over the cloth as the car rolls. And round the seat on which the sun falls the cloth glows a little. o: a place in the metres of the car, s: where the sun is there -> what the light pass takes for light of its own
float upward(vec3 o, vec3 s) { float side = sign(s.x), high_ = smoothstep(0.06, 0.25, s.y); if (high_ <= 0.0 || abs(s.x) < 0.2) return 0.0;
  vec3 r = vec3(-s.x, s.y, -s.z), w = o - r * ((o.x - side * 0.80) / r.x), q = o - r * (o.y / r.y); vec2 g = (modelMatrix * vec4(q, 1.0)).xz, d = o.xz - vec2(side * 0.30, 0.24);
  float open = smoothstep(1.035, 1.075, w.y) * (1.0 - smoothstep(1.375, 1.43, w.y)) * max(smoothstep(-0.66, -0.58, w.z) * (1.0 - smoothstep(0.15, 0.20, w.z)), 0.6 * smoothstep(0.32, 0.37, w.z) * (1.0 - smoothstep(0.84, 0.92, w.z))), spots = 0.0;
  if (open > 0.0) { g += 0.16 * (vec2(vnoise(g * 2.9 + 3.1), vnoise(g * 2.9 + 11.7)) - 0.5); float a = 1.0 - abs(2.0 * vnoise(g * 4.3) - 1.0), b = smoothstep(0.38, 0.80, vnoise(g * 2.1 + 7.3)); a *= a; spots = b * (0.55 + 1.25 * a * a) + 0.10; }
  return high_ * (open * spots * ${(2600 * LUX / Math.PI).toFixed(6)} + exp(-dot(d, d) / 0.11) * ${(700 * LUX / Math.PI).toFixed(6)}); }
void main() {
  if (vFade < 0.999 && faded(uFrameNo)) discard;
  int k = int(vMat.z + 0.5); float rough = vMat.x / 255.0, metal = vMat.y / 255.0, a = vMat.w / 255.0, wear = sat(vWear), ao = vCol.a, glow = 0.0; vec3 n = normalize(vNo); if (!gl_FrontFacing) n = -n;
  vec3 c = lin(vCol.rgb), q = vLoc, dx = dFdx(vLoc), dy = dFdy(vLoc), ox = dFdx(vObj), oy = dFdy(vObj); vec2 p = q.xy + q.z * 0.61, tx = dFdx(vUv), ty = dFdy(vUv); float px = max(length(ox), length(oy)), up = sat((mat3(modelMatrix) * n).y), slope = 0.0; vec3 fn = abs(fwidth(n));
  if (k == ${F.PRINT}) { vec4 t = textureGrad(tSheet, vUv, tx * 0.6, ty * 0.6); if (t.a < 0.03 + 0.94 * ign(gl_FragCoord.xy, uFrameNo)) discard; c = min(t.rgb / max(t.a, 0.06), vec3(1.0)) * c / max(max(c.r, max(c.g, c.b)), 0.05); c *= 0.94 + 0.10 * vnoise(p * 70.0); }

  if (k == ${F.WEAVE} && vUv.x > 0.0) { vec4 t = textureGrad(tSheet, vUv, tx * 0.6, ty * 0.6); c = mix(c, min(t.rgb / max(t.a, 0.06), vec3(1.0)), t.a * (0.80 + 0.20 * vnoise(p * 640.0))); } // printed on the cloth: its threads go on in the print

  float h0 = high(k, q, px, a, wear); { float h1 = high(k, q + dx, px, a, wear), h2 = high(k, q + dy, px, a, wear); vec3 r1 = cross(oy, n), r2 = cross(n, ox); float det = dot(ox, r1); if (abs(det) > 1e-16) n = normalize(abs(det) * n - sign(det) * ((h1 - h0) * r1 + (h2 - h0) * r2)); }

  float big = vnoise(p * 23.0), mid = vnoise(p * 140.0);
  if (k == ${F.SOFT}) { float s = 0.0010 + 0.0012 * a, g = grain(p, s, px) / s; c *= (0.93 + 0.12 * big) * mix(1.0, 0.75 + 5.0 * g, seen(s, px)); rough = sat(rough + 0.10 * (mid - 0.5) - 0.10 * wear); slope = 0.10 * (1.0 - seen(s, px)); }
  else if (k == ${F.LEATHER} || k == ${F.HOLES}) { float s = 0.0005 + 0.0016 * a, g = grain(p, s, px) / s; c *= (0.90 + 0.18 * big) * mix(1.0, 0.70 + 6.0 * g, seen(s, px)); c = mix(c, c * vec3(1.35, 1.25, 1.12) + vec3(0.006, 0.004, 0.002), wear * (0.35 + 0.5 * mid)); rough = sat(rough + 0.12 * (mid - 0.5) - 0.16 * wear * big); if (k == ${F.HOLES}) { vec2 g2 = p / 0.0030; g2.x += 0.5 * mod(floor(g2.y), 2.0); g2 = (fract(g2) - 0.5) * 0.0030; float hole = 1.0 - smoothstep(0.00042, 0.00056, length(g2)); c *= mix(0.90, 1.0 - 0.97 * hole, seen(0.0014, px)); } }
  else if (k == ${F.WEAVE}) { float y = 0.0007 + 0.0012 * a, v = seen(y, px); vec3 w = weave(p / y); float r = hash12(vec2(w.y, w.z * 7.0)), len = w.z > 0.5 ? p.x : p.y; c *= mix(0.86 + 0.14 * big, (0.45 + 0.62 * w.x) * (0.72 + 0.50 * r) * (0.86 + 0.28 * vnoise(vec2(len / 0.0021, w.y * 3.1))), v); rough = 0.94; ao *= mix(1.0, 0.70 + 0.30 * w.x, v); }
  else if (k == ${F.FELT}) { float f = hairs(p, 0.00016); c *= (0.97 + 0.05 * big) * mix(1.0, 0.74 + 0.42 * f, seen(0.0004, px)); rough = 0.96; }
  else if (k == ${F.KNIT}) { float s = knit(p), v = seen(0.00048, px) /* gone before two points of the picture meet one loop, or the rows and the points make stripes together */; c *= mix(0.93, 0.70 + 0.40 * s, v) * (0.965 + 0.045 * vnoise(p * vec2(330.0, 110.0)) + 0.025 * vnoise(p * vec2(90.0, 55.0))); /* the same everywhere: a lining has no patches */ rough = 0.96; ao *= mix(1.0, 0.80 + 0.20 * s, v); if (vNo.y < -0.5) glow = upward(vObj, uSunDir * mat3(modelMatrix)) * (1.0 - uNight); }
  else if (k == ${F.CARPET}) { vec3 t = cell(p / 0.0021 + 0.7 * vnoise(p * 300.0)); float v = seen(0.0021, px); c *= mix(0.62, (1.25 - 1.15 * t.x) * (0.70 + 0.6 * t.z), v) * (0.8 + 0.4 * big); float s = step(0.965, hash12(floor(p / 0.0011) + 3.0)) * seen(0.0011, px) * step(0.45, big); c = mix(c, vec3(0.30, 0.26, 0.20), s * 0.6); rough = 0.97; ao *= mix(1.0, 1.0 - 0.6 * t.x, v); }
  else if (k == ${F.HARD}) { c *= 0.94 + 0.10 * big; float s = smoothstep(0.80, 0.92, streak(spin(p, big * 0.9), 0.012, 0.00022)) * smoothstep(0.55, 0.8, mid); c = mix(c, c * 1.5 + 0.01, s * 0.5 * (0.3 + wear)); rough = sat(rough + 0.08 * (mid - 0.5)); }
  else if (k == ${F.GLOSS}) { float t = touch(p); rough = sat(rough + 0.16 * t + 0.03 * mid + 0.10 * smoothstep(0.88, 0.96, streak(spin(p, 0.5 + big), 0.02, 0.00014)) * seen(0.00025, px)); c += 0.004 * t; }
  else if (k == ${F.BRUSHED}) { c *= 0.90 + 0.16 * streak(p, 0.03, 0.00022) * seen(0.0003, px) + 0.05 * big; rough = sat(rough + 0.10 * (mid - 0.5) + 0.05 * touch(p)); slope = 0.05; }
  else if (k == ${F.CHROME}) { rough = sat(rough + 0.10 * touch(p) + 0.05 * big * mid); }
  else if (k == ${F.BRASS}) { float t = sat(a * 1.25 + 0.75 * (big - 0.5) + 0.30 * (mid - 0.5) - 1.1 * wear + 0.10); c = mix(c, c * vec3(0.30, 0.24, 0.20) + vec3(0.012, 0.008, 0.004), t * 0.85); float f = touch(p); c = mix(c, c * vec3(0.72, 0.62, 0.50), f * 0.5 * (1.0 - t)); rough = sat(mix(rough, 0.55, t) + 0.14 * f + 0.06 * (mid - 0.5)); metal *= 1.0 - 0.35 * t; }
  else if (k == ${F.IRON}) { bool wood = metal > 0.5; /* the same paint on a board */ float b = chips(p, wear, a), rim = b * (1.0 - smoothstep(0.55, 0.98, chips(p, wear * 0.93, a))); vec3 bare = wood ? vec3(0.37, 0.275, 0.185) * (0.62 + 0.60 * streak(p, 0.02, 0.0006)) : mix(vec3(0.115, 0.105, 0.098), vec3(0.17, 0.075, 0.03), smoothstep(0.35, 0.75, vnoise(p * 410.0))); c = mix(c * (0.92 + 0.14 * big), bare, b); c = mix(c, wood ? vec3(0.46, 0.41, 0.34) : vec3(0.20, 0.17, 0.13), rim * 0.7); rough = mix(sat(rough + 0.10 * (mid - 0.5)), wood ? 0.86 : 0.52, b); metal = wood ? 0.0 : mix(metal, 0.65, b); }
  else if (k == ${F.OAK}) { vec4 w = oak(q, px); float bn = bareness(q, wear, a), b = smoothstep(-0.035, 0.035, bn), thin = 0.35 * smoothstep(-0.46, -0.08, bn) + 0.65 * smoothstep(-0.17, 0.0, bn), fib = w.z - 0.5, way = q.y + 0.71 * q.z, band = vnoise(vec2(q.x * 1.9, way * 44.0)) - 0.5; vec3 v = c * (1.10 - 0.40 * w.x + 0.36 * fib + 0.24 * w.w + 0.34 * band) * (0.86 + 0.28 * big); v *= 1.0 - 0.72 * w.y; v = mix(v, dot(v, vec3(0.45, 0.45, 0.10)) * vec3(1.62, 1.36, 1.06), thin * 0.62); /* where hands go the varnish is thin, pale and dull */ vec3 g = mix(vec3(0.420, 0.270, 0.145), vec3(0.310, 0.215, 0.130), 0.15 + 0.7 * big) * (1.06 - 0.26 * w.x + 0.36 * fib) * (1.0 - 0.40 * w.y); /* bare oak is pale */ float rim = b * (1.0 - smoothstep(0.02, 0.09, bn)); c = mix(v, g, b); c = mix(c, c * 0.70, rim * 0.45 * seen(0.0015, px)); rough = mix(sat(rough + 0.16 * (mid - 0.5) + 0.12 * w.y + 0.10 * touch(p) + 0.22 * thin), 0.86, b); }
  else if (k == ${F.RUBBER}) { c *= 0.88 + 0.2 * big; c = mix(c, vec3(0.13, 0.125, 0.115), 0.16 * mid + 0.22 * wear * big); rough = sat(rough + 0.08 * (mid - 0.5)); }
  else if (k == ${F.WEB}) { float s = mod(floor(q.y / 0.0047 + 100.5), 2.0) * 2.0 - 1.0, d = (q.x + s * q.y * 1.1) / 0.00105, v = seen(0.00105, px); c *= mix(0.92, 0.72 + 0.36 * (0.5 + 0.5 * cos(2.0 * PI * d)), v) * (0.92 + 0.14 * vnoise(vec2(q.x * 60.0, q.y * 2100.0))); rough = 0.9; }
  else if (k == ${F.THREAD}) { float t = abs(sin(PI * (q.x + q.y * 0.9) / 0.00062)); c *= mix(0.95, 0.60 + 0.50 * t, seen(0.0005, px)) * (0.88 + 0.24 * hash12(vec2(floor(q.z * 97.0), 2.0))); rough = 0.60; }
  else if (k == ${F.SCREEN}) { // aux: how bright; metal: its glass is cracked. What shines is stored as a dark colour times a large number, so that daylight does not make the picture white.
    vec3 t = textureGrad(tSheet, vUv, tx * 0.6, ty * 0.6).rgb; float f = touch(p), crack = 0.0; if (metal > 0.5) { vec2 u = vUv + vec2(${(384 / 2048).toFixed(6)}, 0.0); float e = 1.0 / 2048.0; crack = textureGrad(tSheet, u, tx, ty).r; vec2 s = vec2(textureGrad(tSheet, u + vec2(e, 0.0), tx, ty).r - textureGrad(tSheet, u - vec2(e, 0.0), tx, ty).r, textureGrad(tSheet, u - vec2(0.0, e), tx, ty).r - textureGrad(tSheet, u + vec2(0.0, e), tx, ty).r); vec3 T = ox * ty.y - oy * tx.y; if (dot(T, T) > 1e-24) { T = normalize(T); n = normalize(n - 0.55 * (s.x * T + s.y * cross(n, T)) + (hash12(vec2(cell(p / 0.011).z * 91.0, 1.0)) - 0.5) * 0.010 * T); } }
    metal = 0.0; rough = 0.045 + 0.17 * f + 0.03 * mid; vec3 e = t * (1.0 - 0.6 * crack) * a * a * ${(3000 * LUX).toFixed(5)}; float m = max(max(e.r, max(e.g, e.b)), 1e-5); c = 0.03 * e / m; c = sqrt(c) + (ign(gl_FragCoord.yx + 5.0, uFrameNo) - 0.5) / 255.0; c = max(c, vec3(0.0)); c *= c; glow = m / 0.03; if (crack > 0.02) { c = mix(c, vec3(0.62, 0.66, 0.66), crack * 0.85); glow *= (1.0 - crack) * (1.0 - crack); rough = mix(rough, 0.35, crack); } }
  else if (k == ${F.EDGE}) { c *= 0.8 + 0.4 * vnoise(p * vec2(40.0, 900.0)); rough = 0.13 + 0.10 * mid; }
  else if (k == ${F.CRUMB}) { c *= 0.55 + 0.9 * vnoise(p * 1300.0); rough = 0.9; }
  else if (k == ${F.MIRROR}) { rough = 0.03 + 0.10 * touch(p); }
  else if (k == ${F.DARK}) { c = vec3(0.004); ao = 0.0; rough = 0.95; }

  if (k == ${F.SOFT} || k == ${F.HARD} || k == ${F.GLOSS} || k == ${F.RUBBER} || k == ${F.IRON} || k == ${F.SCREEN}) { float d = dust(p + 0.013, px) * smoothstep(0.35, 0.9, up) * sat(vCol.a * 3.0); c = mix(c, vec3(0.30, 0.285, 0.26), d); rough = mix(rough, 0.9, d); metal *= 1.0 - d; glow *= 1.0 - d; }
  rough = sqrt(sat(rough * rough + slope * slope + min(0.25 * dot(fn, fn), 0.12))); // a sharp edge or a thread less than a point wide has light from many sides
  writeG(c, normalize(mat3(modelMatrix) * n), rough, metal, k == ${F.WEB} ? ${FLAG.CLOTH}.0 : ${FLAG.DEFAULT}.0, glow, ao); // a belt is cloth: grey in the sun and the same grey in the shade, without a shine of its own
}`;

const kept = new WeakMap(), BLANK = {}; // forget() in closeup.js gives back a sheet together with its materials. Those without a sheet stay for good
export function closeMaterial(sheet, bends = false) { const k = sheet ?? BLANK, L = kept.get(k) ?? kept.set(k, []).get(k); return L[+bends] ??= gMaterial({ name: bends ? 'close-soft' : 'close', defines: bends ? { BENDS: 1 } : {}, vert: VERT, frag: FRAG, side: THREE.DoubleSide, uniforms: { tSheet: { value: sheet }, uPrevModel: { value: new THREE.Matrix4() }, uTint: { value: new THREE.Vector4(1, 1, 1, 1) } } }); }
