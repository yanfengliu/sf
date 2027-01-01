// How a face looks from an arm's length: the skin of the head once more, corner by corner where the body has it (draw.js), a hair's breadth nearer to the lens. Colour and large forms come from the body's own pictures, read as draw.js reads them; what those cannot hold is added here:
// pores and fine lines (pores.js), what differs from place to place (zones.js), and the shade the head throws on itself (shade.js). All of it goes with uNear, 0 to 1: at 0 this is to the last digit what the body draws by itself.
import { AMONG, PARTED } from './edge.js';
import { FLAG } from '../../../../engine/materials.js';
import { B } from '../rig.js';
import { POINTS, WIDE, TALL, SLOTS } from '../deform.js';
import { INDOORS } from '../../../interiors/light.js';
import { TABLE as T } from '../../../interiors/cell.table.js';
import { COVERS, STEEP, LEVELS, KIND } from './pores.js';
import { SIZE } from '../leather.js';
import { NATURAL } from './tone.js';
import { FROM } from './from.js';
import { GROWN } from './who.js';
const f = x => x.toFixed(4);
export const SEATS = 8, ROWS = 24, LIFT = 9e-5, HALF = { AIR: 0, WAY: 6, WIN: 6 + T.LIGHTS, TO: 6 + T.LIGHTS * 2, LAMP: 6 + T.LIGHTS * 2 + T.LAMPS, W: 6 + (T.LIGHTS + T.LAMPS) * 2 }; // heads at once; lines of the light table, one for each of them and the rest for whoever else is close; metres the skin is moved towards the lens; what lies where in a line of the light table

// Where a corner is now: a point of the body, or the middle of two, bent out as the finest level of the body bends it (draw.js). uHead: close slot, first point of the body, share of the pixels, row in the light table
export const PLACE = /* glsl */`precision highp int; precision highp usampler2D; uniform highp sampler2D tPos, tOld, tNrm; uniform vec4 uAnchor[${SLOTS * 2}], uHead;${POINTS}
ivec2 near(int i) { return ivec2(i & ${WIDE - 1}, int(uHead.x + 0.5) * ${TALL} + (i >> 8)); }
ivec2 rest(int i) { return spot(int(uHead.y + 0.5) + i); }
void stand(vec3 w, vec3 q, vec3 n, float lift) { int s = int(uHead.x + 0.5); vec3 rel = w + relTo(uAnchor[s].xyz); rel *= 1.0 - lift / max(length(rel), 1e-3); emitRel(rel, q + uAnchor[s + ${SLOTS}].xyz, n); }
`;
// Which corner: up to three points, the first with half or more of it, and how many quarters it has of the other two (head.js). uFine 0: exactly on the finest level of the body, whose edges are bent once in the middle; 1: on a curved patch over the three points that has the same corners and the same middles and is round between them, so that chin, neck and crown have no straight pieces.
export const SKIN_VERT = PLACE + /* glsl */`in uvec4 aI; in vec2 aUv; in vec4 aS, aZ; uniform float uFine; out float vTuft, vEdge; out vec2 vUv, vC, vRim; out vec3 vB, vM, vP, vQ, vT, vXX, vXY; // vB, vM: place and direction in the body at rest, metres. vC: curvature and thickness as in draw.js. vRim: moist flesh on the edge of the lids, and how wet it is; more wet than flesh means shade of lashes (head.js). vP, vQ: how much light from right, above, front and from left, below, behind gets there. vT, vXX, vXY: which way the hair is combed, and the squares and products of that. vTuft: how much this is hair although the mask says skin (mask.js). vEdge: 1 where the skin of the body goes on (head.js)
vec3 P[3], N[3], O[3]; void point(int k, int i, float w) { ivec2 s = near(i); vec4 nc = texelFetch(tNrm, s, 0), r = texelFetch(tPt, rest(i), 0); uint b = texelFetch(tBw, rest(i), 0).w; P[k] = texelFetch(tPos, s, 0).xyz; N[k] = nc.xyz; O[k] = texelFetch(tOld, s, 0).xyz; vB += r.xyz * w; vM += unoct(r.w) * w; vC += vec2(nc.w, float(b >> 8 & 255u)) * w; vec3 t = octDec(vec2(b >> 16 & 255u, b >> 24) / 255.0 * 2.0 - 1.0); vT += t * w; vXX += t * t * w; vXY += t.xxy * t.yzz * w; }
vec3 bend(int i, int j) { vec3 g = P[j] - P[i]; return P[i] * 2.0 + P[j] - dot(g, N[i]) * N[i]; } vec3 half_(int i, int j) { vec3 g = P[j] - P[i]; return (P[i] + P[j]) * 0.5 - (dot(g, N[i]) * N[i] - dot(g, N[j]) * N[j]) * 0.125; }
void main() {
  float b = float(aI.w & 15u) * 0.25, c = float(aI.w >> 4 & 15u) * 0.25, a = 1.0 - b - c, f = (aI.w & 256u) > 0u ? 0.0 : uFine; vTuft = float(aI.w >> 9 & 15u) / 15.0; vEdge = float(aI.w >> 13) / 7.0; vB = vM = vT = vXX = vXY = vec3(0.0); vC = vec2(0.0); point(0, int(aI.x), a); vec3 w = P[0], n = N[0], o = O[0], s = w;
  if (b > 0.0) { point(1, int(aI.y), b); s = P[0] * a + P[1] * b; o = O[0] * a + O[1] * b; n = N[0] * a + N[1] * b; vec3 m = half_(0, 1), t01 = bend(0, 1), t10 = bend(1, 0); w = P[0] * (2.0 * a - 1.0) + m * (2.0 * b); vec3 r = P[0] * (a * a * a) + P[1] * (b * b * b) + t01 * (a * a * b) + t10 * (a * b * b);
    if (c > 0.0) { point(2, int(aI.z), c); s += P[2] * c; o += O[2] * c; n += N[2] * c; vec3 t02 = bend(0, 2), t20 = bend(2, 0), t12 = bend(1, 2), t21 = bend(2, 1); w += half_(0, 2) * (2.0 * c); r += P[2] * (c * c * c) + t02 * (a * a * c) + t20 * (a * c * c) + t12 * (b * b * c) + t21 * (b * c * c) + ((t01 + t10 + t02 + t20 + t12 + t21) * 0.5 - P[0] - P[1] - P[2]) * (a * b * c); }
    w = mix(w, r, f); }
  vM = normalize(vM); vUv = aUv; vP = vec3(aS.x, aS.z, aZ.x); vQ = vec3(aS.y, aS.w, aZ.y); vRim = aZ.zw; stand(w, o + w - s, normalize(n), ${LIFT}); }`;

// ---- light on somebody in a room, found once for every picture for each head (LIGHT below): 0.. what comes from six sides, then the way to each window and its light, then the way to each lamp and its light. Arriving light divided by pi, as in the rooms
export const LIGHT = INDOORS + /* glsl */`
uniform vec4 uAt[${ROWS}]; out vec4 o; // uAt: a head in the city, and the line of its room, -1 for none
vec3 sideOf(int i) { float s = (i & 1) == 0 ? 1.0 : -1.0; return i < 2 ? vec3(s, 0.0, 0.0) : i < 4 ? vec3(0.0, s, 0.0) : vec3(0.0, 0.0, s); }
void main() {
  int x = int(gl_FragCoord.x), s = int(uAt[int(gl_FragCoord.y)].w); o = vec4(0.0); if (s < 0) return; vec4 a = rT(s, 1); vec3 w = uAt[int(gl_FragCoord.y)].xyz - rT(s, 0).xyz, P = vec3(dot(w.xz, a.xy), w.y, dot(w.xz, a.zw));
  #define planOf(v) vec3(dot((v).xz, a.xy), (v).y, dot((v).xz, a.zw))
  #define cityOf(v) vec3(a.x * (v).x + a.z * (v).z, (v).y, a.y * (v).x + a.w * (v).z)
  if (x < 6) { o.rgb = air(s, P, planOf(sideOf(x)), rT(s, 2), rT(s, 0).w); return; }
  if (x < ${HALF.TO}) { int i = (x - 6) % ${T.LIGHTS}, n = int(rT(s, 3).a + 0.5); if (i >= n) return; vec3 V = vec3(0.0); float all = 0.0; const vec3 Y = vec3(0.2126, 0.7152, 0.0722);
    for (int k = 0; k < 6; k++) { vec3 m = planOf(sideOf(k)), e = windows(s, i + 1, P, m, vec4(1.0)); if (i > 0) e -= windows(s, i, P, m, vec4(1.0)); float l = dot(e, Y); V += sideOf(k) * l; all += l; }
    if (dot(V, V) < 1e-12) return; vec3 D = normalize(V); if (x < ${HALF.WIN}) { vec4 c = rT(s, ${T.LIGHT} + i * 5), b = rT(s, ${T.LIGHT + 1} + i * 5); o = vec4(D, min(0.9, sqrt(4.0 * length(b.xy) * b.z / PI) / max(distance(c.xyz, P), 0.2))); return; }
    vec3 m = planOf(D); o.rgb = windows(s, i + 1, P, m, vec4(1.0)); if (i > 0) o.rgb -= windows(s, i, P, m, vec4(1.0)); o.rgb = max(o.rgb, 0.0); return; }
  int i = (x - ${HALF.TO}) % ${T.LAMPS}, n = int(rT(s, 4).a + 0.5); if (i >= n) return; vec4 c = rT(s, ${T.LAMP} + i * 2), b = rT(s, ${T.LAMP + 1} + i * 2); if (b.w <= 0.0) return; vec3 d = c.xyz - P; float d2 = dot(d, d);
  if (x < ${HALF.LAMP}) o = vec4(normalize(cityOf(d)), min(0.9, c.w / sqrt(d2 + 1e-4))); else o.rgb = b.rgb * (b.w * uLampOn * shadeOf(c.w, d.y / sqrt(d2 + 1e-4)) * c.w * c.w / (d2 + c.w * c.w * 0.5)); }`; // shadeOf: a cap or a shade of cloth over the lamp (interiors/light.js)

// Who it is. uWho: how rough the skin is, how old (0 to 1), how oily, how easily it reddens. uMore: freckles, age spots, how dark the skin is (0 light, 1 very dark), a number of their own. uPic: line in the small pictures, layer in the large ones, how far those have come in. uLit: light of the place somebody is in, w 1 where there is one, 2 where the table knows it. uTurn: from the city to the head at rest. uTone, uBright: how the skin is in its pictures, and how bright.
export const UNIFORMS = /* glsl */`uniform highp sampler2D tLit; uniform float uNear; uniform vec4 uHead, uLit; uniform mat3 uTurn;
bool faded(float f) { float n = fract(52.9829189 * fract(dot(gl_FragCoord.xy + 5.588238 * f, vec2(0.06711056, 0.00583715)))); return n > uHead.z; }
`;
const HEAD = /* glsl */`precision highp int; in float vTuft, vEdge; in vec2 vUv, vC, vRim; in vec3 vB, vM, vP, vQ, vT, vXX, vXY; uniform highp sampler2DArray tSC, tSN, tHC, tHN; uniform highp sampler2D tWho; uniform sampler2DArray tRelief, tZone; uniform vec3 uTone; uniform float uFew, uBright, uBeard, uHair, uCap, uLost[${LEVELS * 4}]; uniform vec4 uWho, uMore, uPic, uPart;
`;
// Lights itself in a room. Every light is weakened by what of the head stands before it. S: how much gets through along a way (city).
export const ROOM = /* glsl */`
vec4 lt(int x) { return texelFetch(tLit, ivec2(x, int(uHead.w + 0.5)), 0); }
float open(vec3 d) { d = uTurn * d; vec3 g = d * d; return dot(mix(vQ, vP, step(vec3(0.0), d)), g) / max(g.x + g.y + g.z, 1e-6); }
float lobe(float c) { c = 0.5 + 0.5 * c; return c * c; }
// What comes from all round on a side facing n: the light of that side, less what the head itself takes away of it.
vec3 around(vec3 n) { vec3 w = n * n, sum = vec3(0.0); float a = 0.0, b = 1e-9; for (int i = 0; i < 6; i++) { vec3 d = vec3(0.0); float s = (i & 1) == 0 ? 1.0 : -1.0; d[i >> 1] = s; vec3 L = lt(i).rgb; float l = lum(L) * lobe(dot(n, d)); a += l * open(d); b += l; if (n[i >> 1] * s > 0.0) sum += L * w[i >> 1]; } return sum * (a / b); }
float ggx1(float nh, float a) { float a2 = a * a, d = nh * nh * (a2 - 1.0) + 1.0; return a2 / (PI * d * d); }
// One light: L the way to it, big how large it looks (sine of half its width). Light creeps a little round into the shade, red farther than blue.
void lamp(vec3 L, float big, vec3 E, vec3 N, vec3 Ns, vec3 V, float a, vec3 creep, inout vec3 dif, inout vec3 spec) {
  float o = open(L), v = smoothstep(0.12 - 0.10 * big, 0.80 + 0.15 * big, o); vec3 k = creep + big * 0.35, x = vec3(dot(normalize(mix(N, Ns, 0.8)), L), dot(normalize(mix(N, Ns, 0.5)), L), dot(normalize(mix(N, Ns, 0.2)), L)), q = (x + k) * (x + k) / (4.0 * k); q = mix(q, max(x, 0.0), step(k, abs(x))); dif += E * q * mix(vec3(v), pow(vec3(v), vec3(0.80, 0.95, 1.0)), 0.7);
  float nl = dot(N, L); if (nl <= 0.0) return; vec3 H = normalize(L + V); float nh = sat(dot(N, H)), vh = sat(dot(V, H)), nv = max(dot(N, V), 0.05), a1 = min(1.0, a * 1.35 + big * 0.4), a2 = min(1.0, a * 0.72 + big * 0.4), F = 0.028 + 0.972 * pow(1.0 - vh, 5.0); spec += E * (PI * v * nl * F * (0.55 * ggx1(nh, a1 * a1) + 0.45 * ggx1(nh, a2 * a2)) / (4.0 * mix(nl, 1.0, 0.3) * mix(nv, 1.0, 0.3))); }
void byRoom(vec3 N, vec3 Ns, vec3 V, float a, vec3 creep, out vec3 dif, out vec3 spec) {
  dif = around(normalize(mix(N, Ns, 0.5))); vec3 R = reflect(-V, N); float nv = sat(dot(N, V)); spec = around(R) * (0.028 + (1.0 - a) * 0.5 * pow(1.0 - nv, 5.0));
  for (int i = 0; i < ${T.LIGHTS}; i++) { vec3 E = lt(${HALF.WIN} + i).rgb; if (E.r + E.g + E.b < 1e-7) continue; vec4 L = lt(${HALF.WAY} + i); lamp(L.xyz, L.w, E, N, Ns, V, a, creep, dif, spec); }
  for (int i = 0; i < ${T.LAMPS}; i++) { vec3 E = lt(${HALF.LAMP} + i).rgb; if (E.r + E.g + E.b < 1e-7) continue; vec4 L = lt(${HALF.TO} + i); lamp(L.xyz, L.w, E, N, Ns, V, a, creep, dif, spec); } }
// Hair in a room, by the same rule as outdoors (engine/renderer.js, strands; after Marschner 2003): every strand is a thin rod and shines in a band across, where light and eye stand at the same angle to it. Of what falls on it about a twentieth comes back without having been inside, in the colour of the light; on black hair that is all there is to see.
// T: the way the strands run, r: how rough, lift: how far this strand stands out of the others (1 as most), shift: where along it the band lies
float bell(float b, float x) { return exp(-0.5 * x * x / (b * b)) / (2.5066 * b); }
void rod(vec3 L, float big, vec3 E, vec3 c, vec3 N, vec3 T, vec3 V, float r, float lift, float shift, inout vec3 dif, inout vec3 spec) {
  float v = smoothstep(0.12 - 0.10 * big, 0.80 + 0.15 * big, open(L)), nl = dot(N, L), tl = dot(T, L), tv = dot(T, V); dif += E * (v * sat((nl + 0.40) / 1.40)); vec3 l = L - tl * T, e = V - tv * T; float cp = dot(l, e) * inversesqrt(dot(l, l) * dot(e, e) + 1e-4), ch = sqrt(sat(0.5 + 0.5 * cp)), s = tl + tv, wide = 0.02 + 0.30 * big, a = 0.035 + 0.05 * shift;
  float f = 0.046 + 0.954 * pow(1.0 - sqrt(sat(0.5 + 0.5 * dot(V, L))), 5.0); vec3 o = vec3(bell(r * r * 1.414 * ch + wide, s + 2.0 * a) * 0.25 * ch * f) + bell(r * r * 2.0 + wide, s - 4.0 * a) * 0.05 * pow(max(c, vec3(0.002)), vec3(0.8)) * exp(17.0 * cp - 16.78); spec += E * o * (PI * v * sat(nl * 1.5 + 0.7) * min(lift * lift, 1.7) * 0.62); }
void hairByRoom(vec3 c, vec3 N, vec3 T, vec3 V, float r, float lift, float shift, out vec3 dif, out vec3 spec) {
  vec3 e = V - T * dot(V, T); dif = around(N); spec = around(normalize(N + 0.7 * e / max(length(e), 0.05))) * (0.055 * lift);
  for (int i = 0; i < ${T.LIGHTS}; i++) { vec3 E = lt(${HALF.WIN} + i).rgb; if (E.r + E.g + E.b < 1e-7) continue; vec4 L = lt(${HALF.WAY} + i); rod(L.xyz, L.w, E, c, N, T, V, r, lift, shift, dif, spec); }
  for (int i = 0; i < ${T.LAMPS}; i++) { vec3 E = lt(${HALF.LAMP} + i).rgb; if (E.r + E.g + E.b < 1e-7) continue; vec4 L = lt(${HALF.TO} + i); rod(L.xyz, L.w, E, c, N, T, V, r, lift, shift, dif, spec); } }
// Hands on what is given off as it is, like the surfaces of a room (../light.js says why the brightness goes into the scale). o: what is given off, c: its colour, E: light falling on it
void given(vec3 o, vec3 c, vec3 E, vec3 N, float rough, float r) { float high = max(max(max(o.r, E.r), max(o.g, E.g)), max(max(o.b, E.b), 1e-4)), scale = min(1.0, max(1.0, ceil(sqrt(high / 64.0) * 4095.0)) / 4095.0), aux = scale * scale * 64.0; vec3 a = max(sqrt(clamp(o / aux, 0.0, 1.0)) + (vec3(r, fract(r * 7.31 + 0.31), fract(r * 13.7 + 0.73)) - 0.5) / 255.0, 0.0); writeG(a * a, N, rough, 1.0, ${FLAG.ROOM}.0, aux, 0.0); }
${FROM}float fall(vec3 N) { return fall(N, int(uHead.x + 0.5)); }
`;
export const SKIN_FRAG = HEAD + UNIFORMS + ROOM + NATURAL + AMONG + PARTED + /* glsl */`
// All heights are millimetres. What a layer adds to the slope of the surface is counted per pixel: slope along a coordinate times how fast that runs across the picture.
vec3 bx, by, face; float sharp; vec2 G = vec2(0.0), H = vec2(0.0), Y = vec2(0.0); // H: depth in pores and lines, blotch. Y: slope lost in a picture as coarse as this, weight
const float COVER[4] = float[4](${COVERS.map(f).join(', ')});
void sheet(vec2 p, vec2 dx, vec2 dy, int kind, float deep, float much) {
  if (much < 0.015) return; float mm = COVER[kind]; vec4 t = textureGrad(tRelief, vec3(p / mm, float(kind)), dx * sharp / mm, dy * sharp / mm); vec2 s = (t.xy * 2.0 - 1.0) * (${f(STEEP)} * much * deep); G += vec2(dot(s, dx), dot(s, dy)); H += vec2(t.z * deep, t.w - 0.5) * much;
  float l = clamp(log2(max(length(dx), length(dy)) * sharp * ${SIZE}.0 / mm), 0.0, ${LEVELS - 1}.0), i = floor(l); int o = kind * ${LEVELS} + int(i); Y += vec2(mix(uLost[o], uLost[min(o + 1, kind * ${LEVELS} + ${LEVELS - 1})], l - i) * deep * deep, 1.0) * much; }
// Laid on from three sides, by where a place lies in the head at rest, so that it stays where it is whatever the face does.
void wrap(int kind, float deep, float much, vec3 move) { vec3 p = vB * 1000.0 + move; if (much < 0.015) return; sheet(p.xy, bx.xy, by.xy, kind, deep, much * face.z); sheet(p.zy, bx.zy, by.zy, kind, deep, much * face.x); sheet(p.xz, bx.xz, by.xz, kind, deep, much * face.y); }
// Freckles and the spots of age: soft dots of many sizes round scattered places, cell millimetres apart. few: how many of the places have none
float dots(vec3 p, float cell, float few, float wide) { p /= cell; vec3 i = floor(p), f = p - i; float d = 0.0; for (int k = 0; k < 8; k++) { vec3 o = vec3(k & 1, k >> 1 & 1, k >> 2), q = i + o - step(f, vec3(0.5)), h = hash33(q + 7.3); float r = wide * (0.35 + 0.65 * h.x * h.x), e = length(q + 0.25 + 0.5 * h.zxy - p) + 0.10 * (vnoise3(p * 5.0) - 0.5); if (fract(h.y * 7.7 + h.z) > few) d = max(d, smoothstep(r, r * 0.45, e) * (0.45 + 0.55 * h.z)); } return d; }
// How far a side is turned away from the sun. Next to skin a dot of the picture is half hair and half skin. Where the sun comes from ahead both are lit, and its mixed colour is right. Farther round the skin is dark, but a strand takes light from any side: pale dots counted as hair shone there like a white wire round the ear. So there hair next to skin is no lighter than twice the hair around it, and half as light as elsewhere: it lies in its own shade.
float away(vec3 n) { return uLit.w > 0.5 ? 0.0 : smoothstep(0.55, 0.10, dot(n, uSunDir)); }
// Hair that lies on the head, and hats, as the body draws them (draw.js, hair): along the way it is combed.
void cap(vec3 L, vec3 Q, float on, vec2 gx, vec2 gy, vec3 c, vec3 N, float g, float nz, vec2 r) {
  if (on > 0.0) c = mix(c, textureGrad(tHC, Q, gx, gy).rgb, on); vec4 who = texelFetch(tWho, ivec2(0, int(uPic.x)), 0);
  if (who.z >= 0.5) { vec3 m0 = textureLod(tSC, L, 5.0).rgb; float y0 = lum(m0); m0 = 0.019 * exp(-y0 / 0.035) * mix(vec3(1.0), m0 / max(y0, 0.003), 0.6); if (uLit.w > 0.5) { vec3 E = uLit.rgb * fall(N); given(c * E, c, E, N, 0.62, nz); return; } c = c * (1.0 + 0.65 * lum(m0) / max(y0, 0.006)) + 0.35 * m0; writeG(c, N, mix(0.90, 0.40, sat(g * 1.6)), 0.0, ${FLAG.CLOTH}.0, 0.0, 1.0); return; }
  c = natural(c, uTone, uNear) * mix(1.0, 0.45, uCap * uHair); // under curls that stand off it (curls.js) the cap of hair lies in their shade
  mat3 W = transpose(uTurn), M = W * mat3(vXX.x, vXY.x, vXY.y, vXY.x, vXX.y, vXY.z, vXY.y, vXY.z, vXX.z) * uTurn; float sleek = sat((texelFetch(tWho, ivec2(4, int(uPic.x)), 0).w - 0.32) / 0.32), l0 = lum(c); vec2 h0 = hairs(L, vTuft); float raw = min(1.6, stands(vec2(l0 / h0.x, h0.y))), lift = 0.8 * pow(raw, 1.6); c *= mix(1.0, 0.5 * min(1.0, 4.0 * h0.x / max(l0, 1e-4)), h0.y * uHair * away(N)); vec3 X = normalize(abs(N.y) < 0.9 ? vec3(N.z, 0.0, -N.x) : vec3(0.0, -N.z, N.y)), Y = cross(N, X), MX = M * X, MY = M * Y; float an = 0.5 * atan(2.0 * dot(X, MY), dot(X, MX) - dot(Y, MY) + 1e-6); if (dot(X * cos(an) + Y * sin(an), W * vT) < 0.0) an += PI; float shift = sat(0.5 + (raw - 1.0) * 0.9 * (1.3 - sleek));
  if (uLit.w > 0.5) { vec3 E = uLit.rgb * fall(N), o = c * E; if (uLit.w > 1.5 && uHair > 0.0) { vec3 dif, spec; hairByRoom(c, N, X * cos(an) + Y * sin(an), -normalize(fromCam()), mix(0.50, 0.30, sleek), min(lift, 2.0), shift - 0.5, dif, spec); o = mix(o, c * dif + spec, uHair); E = mix(E, dif, uHair); } given(o, c, max(o, E), N, mix(0.48, 1.0, uHair), nz); return; } // uHair: from the body's plain light to that of single windows and lamps, half a metre long, so that nothing jumps where this head takes over
  an /= 2.0 * PI; writeX(c, N, mix(0.50, 0.30, sleek), ${FLAG.HAIR}.0, uint(floor(fract(an + 1.0) * 255.0 + r.x)) & 255u | uint(clamp(sat(lift * 0.5) * 15.0 + r.y, 0.0, 15.0)) << 12 | uint(shift * 255.0) << 16, 1.0); } // lift: the sheen breaks up into the strands that stand out, or it is a grey patch
void main() {
  if (uHead.z < 0.999 && faded(uFrameNo)) discard; float nz = ign(gl_FragCoord.xy, uFrameNo), on = uPic.z; vec2 rn = vec2(nz, fract(nz * 7.31 + 0.37)), d1 = dFdx(vUv), d2 = dFdy(vUv), gx = d1 * exp2(uMipBias), gy = d2 * exp2(uMipBias); vec3 P = fromCam(), px = dFdx(P) * 1000.0, py = dFdy(P) * 1000.0, Ng = normalize(vN), V = -normalize(P); if (!gl_FrontFacing) Ng = -Ng; sharp = exp2(uMipBias); bx = dFdx(vB) * 1000.0; by = dFdy(vB) * 1000.0; // how things change from dot to dot is asked before hair and skin part: afterwards a dot next to the hair has no neighbour that answers. Hair uses all of it as well, a billionth: what only skin asks for is worked out after they have parted, whatever is written here, and a line ran along every hairline, black in a room and orange in the sun
  vec3 L = vec3(vUv, uPic.x * 2.0 + 1.0), Q = vec3(vUv, uPic.y), c = textureGrad(tSC, L, gx, gy).rgb; vec2 g = textureGrad(tSN, L + vec3(0.0, 0.0, uFew), gx, gy).rg; float skin = g.g * (1.0 - vTuft), hair = 0.0; if (uHair > 0.0 && texelFetch(tWho, ivec2(0, int(uPic.x)), 0).z < 0.5) { vec2 e = parted(L, c, skin, uPart, uHair * (1.0 - vTuft), smoothstep(60.0, 110.0, vC.y)); skin = e.x; hair = e.y; } /* a hat has no roots */ if (!(skin > 0.30 + 0.40 * nz)) { if (uNear < 1.0) discard; cap(L, Q, on, gx, gy, c, normalize(Ng + (px + py + bx + by) * 1e-9), g.r, nz, rn); return; } // hair: the body draws it as long as it still shows its own face
  float own1 = uNear * (1.0 - vEdge); // towards the edge of the head all that follows goes back to what the body shows there
  // The relief in the pictures of the body is good for forms of more than half a millimetre. What is finer there is only noise.
  float dot2 = max(length(gx), length(gy)) * 2048.0, wide = mix(1.0, max(1.0, 2.6 / max(dot2, 0.05)), own1); vec2 t = textureGrad(tSN, L, gx, gy).rg; if (on > 0.0) { c = mix(c, textureGrad(tHC, Q, gx, gy).rgb, on); t = mix(t, textureGrad(tHN, Q, gx * wide, gy * wide).rg, on); } t = t * 2.0 - 1.0; t.y = -t.y; t *= smoothstep(0.55, 0.98, textureLod(tSN, L + vec3(0.0, 0.0, uFew), 3.5).g * (1.0 - vTuft)); // beside the hair the picture has the relief of strands, up to twice as steep as that of skin: skin between roots is smooth
  if (hair > 0.0) { float l = lum(c); c = mix(c, uTone * (l / max(lum(uTone), 1e-4)), smoothstep(0.0, 0.5, hair)); } // what is half hair and is drawn as skin has the hue of skin: that of fair hair was an orange rim
  vec3 q1 = cross(py, Ng), q2 = cross(Ng, px), T = q1 * d1.x + q2 * d2.x, Bt = q1 * d1.y + q2 * d2.y; float k = inversesqrt(max(dot(T, T), dot(Bt, Bt)) + 1e-20); vec3 N = normalize(T * k * t.x + Bt * k * t.y + Ng * sqrt(max(0.05, 1.0 - dot(t, t)))); float rough = mix(0.60, 0.36, sat(g.r * 2.2)), ao = 1.0;
  vec4 z0 = textureGrad(tZone, vec3(vUv, 0.0), d1, d2), z1 = textureGrad(tZone, vec3(vUv, 1.0), d1, d2), z2 = textureGrad(tZone, vec3(vUv, 2.0), d1, d2); face = pow(abs(normalize(vM)), vec3(7.0)); face /= face.x + face.y + face.z;
  float pores = z0.r, lined = z0.b, lips = z0.a, nose = smoothstep(0.62, 0.92, pores) * (1.0 - lips), line = lined * (1.0 - nose) * (1.0 - lips), rest = (1.0 - nose - line) * (1.0 - lips); vec3 move = vec3(uMore.w * 17.0, uMore.w * 29.0, uMore.w * 11.0); float dark = uMore.z;
  wrap(${KIND.CHEEK}, uWho.x * (0.55 + 1.1 * pores), rest, move); wrap(${KIND.NOSE}, uWho.x * mix(0.8, 1.1, pores), nose, move); wrap(${KIND.LINED}, uWho.x * (0.55 + 0.75 * uWho.y), line, move);
  if (lips > 0.015) { vec2 m = vec2(vUv.y * 2048.0 * 0.23, vUv.x * 2048.0 * 0.20) + move.xy; sheet(m, vec2(d1.y * 2048.0 * 0.23, d1.x * 2048.0 * 0.20), vec2(d2.y * 2048.0 * 0.23, d2.x * 2048.0 * 0.20), ${KIND.LIPS}, 0.8, lips); } // folds run across the lips
  Y.x /= max(Y.y, 1e-3); H /= max(Y.y, 1e-3); H.x = sat(H.x); G *= own1;
  // Lashes that were painted into the pictures are thin dark strokes: the brightest of what lies around takes their place, real ones stand there now (lashes.js). The edge of a lid is a rim of moist flesh, two millimetres wide.
  if (${GROWN} && z2.b > 0.02 && own1 > 0.0) { vec3 m = c; float l = lum(c); for (int i = 0; i < 12; i++) { float a = float(i) * 2.399963, w = sqrt((float(i) + 0.7) / 12.0) * 7.0 / 2048.0; vec3 q = on > 0.5 ? textureLod(tHC, vec3(vUv + vec2(cos(a), sin(a)) * w, uPic.y), max(0.0, log2(max(dot2, 0.01)))).rgb : textureLod(tSC, vec3(vUv + vec2(cos(a), sin(a)) * w, L.z), 0.0).rgb; float k = lum(q); if (k > l) { l = k; m = q; } } c = mix(c, m * 0.94, 0.68 * z2.b * own1 * smoothstep(1.04, 1.35, l / max(lum(c), 1e-4))); } // a third of them stays, as the dark line in which lashes stand
  if (z2.g > 0.02) c *= mix(1.0, pow(clamp(lum(c) / max(lum(textureLod(tSC, L, 4.6).rgb), 0.01), 0.05, 1.0), 0.6), 0.6 * z2.g * own1); // brows are painted thin and pale, in the sun next to nothing is left of them
  if (vRim.x > 0.01) { float l = max(lum(c), uBright * 0.40); c = mix(c, l * vec3(1.46, 0.87, 0.76), vRim.x * 0.45 * own1); } c *= 1.0 - vec3(0.72, 0.76, 0.76) * max(vRim.y - vRim.x, 0.0) * own1; // and the line in which the upper lashes stand is always in their shade
  // Colour: brought to that of real skin, darker and redder where it is fine and full of blood, bluish where it is thin.
  c = natural(c, uTone, uNear); if (z2.r > 0.01) c *= mix(1.0, clamp(uBright / max(lum(textureLod(tSC, L, 4.6).rgb), 0.01), 0.7, 1.7), 0.62 * z2.r * own1); // shade that was painted into the pictures under the jaw and on the neck
  vec3 c0 = c; float big = vnoise3(vB * 130.0 + move) - 0.5, mid = vnoise3(vB * 420.0 + move) - 0.5; c *= exp(-vec3(0.05, 0.16, 0.13) * (0.8 * H.y + 0.45 * big + 0.30 * mid) * (0.35 + 0.75 * uWho.x) * (1.0 - 0.5 * dark)); c *= exp(-vec3(0.05, 0.34, 0.30) * z1.r * uWho.w * (1.0 - 0.75 * dark)) * exp(-vec3(0.03, 0.22, 0.15) * lips * (0.6 + 0.4 * uWho.w) * (1.0 - 0.6 * dark)); c *= mix(vec3(1.0), vec3(0.88, 0.93, 1.0), z1.g * (0.55 + 0.45 * uWho.y));
  if (uMore.x > 0.01) { float s = dots(vB * 1000.0 + move, 3.1, 0.62 - 0.40 * uMore.x * z1.r, 0.34) * uMore.x * (1.0 - lips) * smoothstep(0.55, 0.40, vUv.y); c *= exp(-vec3(0.26, 0.52, 0.72) * s); }
  if (uMore.y > 0.01) { float s = dots(vB * 1000.0 + move * 1.7, 11.0, 0.55, 0.33) * uMore.y * (1.0 - lips); c *= exp(-vec3(0.22, 0.40, 0.52) * s); }
  // Stubble: hairs cut off at the skin, dark dots less than a third of a millimetre wide, and the grey of those that still are under it. Where a dot of the picture is wider than they are apart only their mean is left.
  if (uBeard > 0.01 && z1.b > 0.02) { float b = uBeard * z1.b, px = max(length(bx), length(by)), see = smoothstep(0.75, 0.30, px), s = see > 0.0 ? dots(vB * 1000.0 + move * 2.3, 0.75, 0.06, 0.32) : 0.0; c *= exp(-(vec3(0.20, 0.16, 0.11) + vec3(0.95, 0.90, 0.80) * mix(0.16, s, see)) * b * mix(1.0, 0.5, dark)); }
  c *= 1.0 - vec3(0.20, 0.32, 0.34) * (H.x * mix(1.0, 0.6, dark)); c = mix(c0, c, own1);
  // Gloss: oily down the middle of the face, dry at the sides and on the neck, wet on the lips. A pore is dull.
  float r2 = mix(0.53, 0.335, sat(z0.g * uWho.z)); r2 = mix(r2, 0.36, lips); r2 += 0.05 * H.y + 0.10 * H.x + 0.03 * uWho.y; r2 = pow(pow(r2, 4.0) + 1.2 * Y.x, 0.25); r2 = mix(r2, 0.27, min(vRim.x, vRim.y)); rough = mix(rough, clamp(r2, 0.16, 1.0), own1);
  float nv = sat(dot(N, V)); rough = mix(rough, 1.0, own1 * 0.8 * pow(1.0 - nv, 4.0)); // seen along the surface its own relief hides the sky
  vec3 r1 = cross(py, N), r3 = cross(N, px); float d = dot(px, r1); if (abs(d) > 1e-9) N = normalize(abs(d) * N - sign(d) * (G.x * r1 + G.y * r3)); if (dot(N, V) < 0.02) N = normalize(N + V * (0.02 - dot(N, V)));
  vec3 vis = clamp(vec3(dot(vec3(vP.x, vP.y, vP.z), vec3(1.0 / 3.0)), dot(vec3(vQ.x, vQ.y, vQ.z), vec3(1.0 / 3.0)), 0.0), 0.0, 1.0); vec3 b2 = vM * vM; float own = dot(mix(vQ, vP, step(vec3(0.0), vM)), b2) * 0.55 + 0.225 * (vis.x + vis.y); ao = mix(1.0, own * (1.0 - 0.30 * H.x), 0.85 * own1);
  if (uLit.w > 0.5) { vec3 plain = uLit.rgb * fall(N), dif = plain, spec = vec3(0.0); if (uLit.w > 1.5) byRoom(N, Ng, V, rough, clamp(vC.x * vec3(0.0026, 0.0010, 0.0005) + vec3(0.03, 0.015, 0.01), 0.0, 0.4), dif, spec); else dif *= ao; dif = mix(plain, dif, own1); given(c * dif + spec * own1, c, dif, N, mix(0.62, 1.0, own1), nz); return; }
  writeX(c, N, rough, ${FLAG.SKIN}.0, pack8(Ng, rn) | uint(clamp(log2(max(vC.x, 4.0) / 4.0) / 0.45 + rn.x, 0.0, 15.0)) << 16 | uint(clamp((vC.y / 6.0 - 1.6) / 1.7 + rn.y, 0.0, 15.0)) << 20, ao); }`;
export const HEADBONE = B.head;
