// Who wears what: everybody of one body has the same picture of clothes; here top and trousers get colours of their own, a person's for a day.
//   const C = new Clothes(ids, heights)   the bodies in the order of the drawing (crowd.A.items)   C.data, C.wide, C.high: the table for the shader, see DYE
//   C.pick(body, id, day, uniform)        → number for the shader: 1 + top + 64 · lower part + 4096 · how light or dark; 0: as the picture has it
//   C.hair(body, id)                      → number for the shader: 0 as the picture has it, else a shade of MANES; the same every day
//   DYE                                   GLSL: vec3 dyed(vec3 colour, inout vec3 mean, int body, int pick, float up)   up: metres above the hem of the top
// WORN comes from tools/bake/life/clothes.mjs: height of the hem as a share of the body's height, main colour of the top, main colour below it. Some hems are corrected by eye (dyesheet.mjs). A fourth number: a belt, half as wide as that share of the height, which keeps its colour.
import { roll } from '../../life/rand.js';

const WORN = {
  Female_Adult_01: [0.527, '#c26d7a', '#3b515d'], Female_Adult_02: [0.540, '#b6b9b0', '#263238'], Female_Adult_03: [0.471, '#833a7f', '#1d1e19'], Female_Adult_04: [0.527, '#402921', '#625944'], Female_Adult_05: [0.562, '#dca9a0', '#35505c'], Female_Adult_06: [0.493, '#716039', '#635430'],
  Female_Adult_07: [0.530, '#30201a', '#505558'], Female_Adult_08: [0.516, '#807f79', '#354553'], Female_Adult_09: [0.415, '#594e42', '#26231c'], Female_Adult_11: [0.683, '#34231a', '#231610'], Female_Adult_12: [0.310, '#1d2121', '#595959'], Female_Adult_13: [0.526, '#43423e', '#313e4c'],
  Female_Adult_14: [0.538, '#847a6b', '#1f2627'], Female_Adult_15: [0.511, '#454964', '#100f0d'], Female_Adult_17: [0.537, '#619e78', '#819ca7'], Female_Party_02: [0.654, '#382d2b', '#1d1817'], Business_Female_01: [0.574, '#1b1b1b', '#171719'], Business_Female_02: [0.598, '#49231f', '#201711'],
  Business_Female_04: [0.569, '#252622', '#1d1d19'], Sports_Female_02: [0.580, '#8d8d8d', '#191c1e'], Male_Adult_01: [0.542, '#c6bcb2', '#9b8965'], Male_Adult_02: [0.498, '#a7947e', '#25221b'], Male_Adult_03: [0.482, '#504a41', '#181818'], Male_Adult_04: [0.487, '#252520', '#3b3326'],
  Male_Adult_05: [0.500, '#bfa078', '#3f3125'], Male_Adult_06: [0.481, '#a12e2b', '#262e2e'], Male_Adult_07: [0.465, '#3b3833', '#2a3a42'], Male_Adult_08: [0.504, '#879eb4', '#26292f'], Male_Adult_09: [0.477, '#242328', '#606c6f'], Male_Adult_10: [0.502, '#6d2220', '#272727'],
  Male_Adult_11: [0.489, '#2e2b22', '#51646f'], Male_Adult_12: [0.527, '#373d45', '#5c6972'], Male_Adult_13: [0.497, '#5a5a5a', '#364246'], Male_Adult_14: [0.540, '#6d6d65', '#978466', 0.0195], Male_Adult_16: [0.487, '#425973', '#54626b'], Male_Adult_17: [0.686, '#022e6b', '#293436'],
  Male_Adult_18: [0.487, '#757065', '#1b1b1b'], Male_Adult_20: [0.477, '#36261e', '#2b2e31'], Business_Male_02: [0.537, '#2b2c35', '#23242a'], Business_Male_04: [0.476, '#3d3d37', '#1e1c18'], Business_Male_06: [0.565, '#dadada', '#141414'], Business_Male_07: [0.540, '#c9cad2', '#4d5b5f'],
  Delivery_Male_01: [0.580, '#882525', '#556166'], Sports_Male_04: [0.488, '#183663', '#bbbcbc'], Wood_Male_01: [0.560, '#93a2a7', '#51687a'], Female_Child_01: [0.521, '#b807a0', '#99a5b0'], Female_Child_02: [0.478, '#4c5d47', '#394634'], Male_Child_01: [0.493, '#1b588c', '#66767c'], Male_Child_02: [0.460, '#9c5336', '#484138'],
};
const WHOLE = new Set(['Female_Adult_06', 'Female_Adult_11', 'Female_Adult_12', 'Female_Party_02', 'Business_Female_01', 'Business_Female_02', 'Business_Female_04', 'Business_Male_02', 'Female_Child_02']); // one piece, or jacket and trousers of one cloth

// Hair: how light it is in the picture on the head and in the loose strands (clothes.mjs --hair; 0: none), and which list of shades suits that body. Whoever wears a cap or a scarf is left out.
const HAIR = {
  Female_Adult_01: [0.1289, 0.1946, 'fair'], Female_Adult_02: [0.0088, 0.0127, 'mid'], Female_Adult_03: [0.0071, 0.0072, 'black'], Female_Adult_04: [0.3354, 0.37, 'fair'], Female_Adult_05: [0.0085, 0.0089, 'black'], Female_Adult_07: [0.0183, 0.02, 'dark'], Female_Adult_08: [0.0134, 0.0203, 'black'],
  Female_Adult_09: [0.0317, 0.0381, 'old'], Female_Adult_11: [0.0167, 0.0085, 'black'], Female_Adult_12: [0.0154, 0.0197, 'black'], Female_Adult_13: [0.3025, 0.3076, 'fair'], Female_Adult_14: [0.0333, 0.0521, 'mid'], Female_Adult_15: [0.0596, 0.054, 'dark'], Female_Adult_17: [0.1731, 0.2105, 'fair'],
  Female_Party_02: [0.0124, 0.0113, 'black'], Business_Female_01: [0.0084, 0.0085, 'black'], Business_Female_02: [0.0639, 0.1283, 'old'], Business_Female_04: [0.0134, 0.0158, 'black'], Sports_Female_02: [0.0083, 0.0056, 'black'], Male_Adult_01: [0.0147, 0.0134, 'dark'], Male_Adult_02: [0.0125, 0.0119, 'black'],
  Male_Adult_03: [0.1391, 0.1735, 'grey'], Male_Adult_04: [0.0105, 0.0113, 'black'], Male_Adult_05: [0.02, 0.0182, 'old'], Male_Adult_06: [0.0324, 0.0242, 'dark'], Male_Adult_07: [0.0113, 0.0057, 'dark'], Male_Adult_08: [0.032, 0.0178, 'dark'], Male_Adult_09: [0.0209, 0.0106, 'black'],
  Male_Adult_10: [0.005, 0.0048, 'black'], Male_Adult_11: [0.0588, 0, 'dark'], Male_Adult_12: [0.0065, 0, 'black'], Male_Adult_13: [0.0423, 0, 'mid'], Male_Adult_14: [0.0523, 0, 'old'], Male_Adult_16: [0.2624, 0, 'fair'], Male_Adult_20: [0.0189, 0, 'dark'],
  Business_Male_02: [0.0072, 0.0059, 'black'], Business_Male_06: [0.0112, 0, 'black'], Business_Male_07: [0.3518, 0, 'grey'], Sports_Male_04: [0.025, 0, 'dark'], Female_Child_01: [0.1237, 0, 'fair'], Male_Child_01: [0.01, 0, 'dark'], Male_Child_02: [0.0108, 0, 'black'],
};
// Shades, and how often each comes among those of one kind, first of all the one in the picture. My guess, by family and age of the bodies (tools/bake/life/looks.mjs).
const MANES = ['#17120f', '#2a1d15', '#432e1f', '#5b412b', '#77583a', '#8f7049', '#6e3d26', '#5a5551', '#827d78', '#aca8a2'], KINDS = { fair: [16, 0, 4, 18, 20, 20, 14, 8, 0, 0, 0], dark: [34, 8, 18, 24, 12, 0, 0, 4, 0, 0, 0], black: [44, 32, 21, 3, 0, 0, 0, 0, 0, 0, 0], mid: [30, 5, 12, 16, 10, 0, 0, 2, 11, 10, 4], old: [22, 1, 3, 8, 6, 0, 0, 0, 17, 25, 18], grey: [40, 0, 0, 0, 0, 0, 0, 0, 14, 22, 24] };

// Colours people in San Francisco wear in summer, and how often: of women, men, children. Much black, grey and navy, a jacket's colours more than a beach's.
const TOPS = [['#1c1c1e', 14, 15, 4], ['#36383b', 8, 11, 4], ['#6f7276', 6, 9, 7], ['#9a9c9d', 6, 7, 7], ['#d2d0ca', 11, 9, 9], ['#c8bda8', 6, 3, 3], ['#1f2a41', 10, 14, 9], ['#3c5a80', 5, 8, 11], ['#8fa9c2', 5, 6, 6], ['#2f5f63', 3, 2, 5], ['#3d5a41', 2, 4, 5], ['#59573a', 3, 5, 2], ['#5a2229', 5, 4, 3], ['#9a2e2c', 3, 3, 8], ['#a4552f', 2, 2, 5], ['#b98b35', 2, 1, 5], ['#553e2e', 4, 4, 2], ['#a58d6c', 5, 4, 2], ['#c98f95', 5, 1, 6], ['#8d7ca0', 3, 0, 5], ['#4b345c', 3, 1, 4], ['#7d3b52', 3, 0, 4]];
const LOWS = [['#27344a', 16, 17, 16], ['#46607a', 14, 14, 18], ['#7b93a6', 6, 5, 9], ['#18191b', 24, 17, 9], ['#33363a', 7, 9, 9], ['#6a6d70', 5, 6, 9], ['#a08f6d', 5, 11, 10], ['#b9ab90', 4, 5, 4], ['#4b3a2b', 4, 4, 3], ['#4f4f38', 4, 5, 6], ['#20283a', 6, 7, 6], ['#c6c3ba', 4, 0, 1], ['#5a2f38', 1, 0, 1]];
const SUITS = [['#1b1c1f', 26, 24, 0], ['#303338', 18, 24, 0], ['#1d2536', 20, 28, 0], ['#54575b', 10, 13, 0], ['#4a3b30', 7, 5, 0], ['#8d8069', 7, 4, 0], ['#5a2229', 6, 0, 0], ['#33463f', 6, 2, 0]], MUNI = [['#1d2536', 1, 1, 0]] /* whoever drives for Muni: my guess at the uniform */, SHIRTS = [['#d6d6d4', 0, 40, 0], ['#b2c3d8', 0, 30, 0], ['#d9cfc0', 0, 8, 0], ['#c9b4b8', 0, 7, 0], ['#8a9bb0', 0, 8, 0], ['#a9acae', 0, 7, 0]];
const ALL = [TOPS, LOWS, SUITS, SHIRTS, MUNI], AT = [0, 22, 35, 43, 49], MOST = 3.4; // MOST: how much lighter than the picture a cloth may get before its weave turns to noise
export const linear = h => [1, 3, 5].map(i => { const c = parseInt(h.slice(i, i + 2), 16) / 255; return c <= 0.04045 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4; });
const lum = c => 0.2126 * c[0] + 0.7152 * c[1] + 0.0722 * c[2], SHADES = ALL.flat().map(q => linear(q[0]));

export class Clothes {
  constructor(ids, heights) {
    this.ids = ids; this.wide = 64; this.high = ids.length + 1; const D = this.data = new Float32Array(this.wide * this.high * 4); SHADES.forEach((c, i) => D.set([...c, 0], i * 4));
    this.worn = ids.map((id, k) => { const w = WORN[id]; if (!w) return null; const top = linear(w[1]), low = linear(WHOLE.has(id) ? w[1] : w[2]), o = (k + 1) * this.wide * 4; D.set([...top.map(Math.sqrt), w[0] * heights[k]], o); D.set([...low.map(Math.sqrt), (w[3] ?? 0) * heights[k]], o + 4); const who = /Child/.test(id) ? 3 : /Female/.test(id) ? 1 : 2, suit = /^Business/.test(id), whole = WHOLE.has(id); return { whole, top: this.some(suit ? whole || lum(top) < 0.2 ? 2 : 3 : 0, who, lum(top)), low: this.some(suit ? 2 : 1, who, lum(low)) }; });
    MANES.forEach((c, i) => D.set([...linear(c), 0], (SHADES.length + i) * 4)); this.manes = ids.map((id, k) => { const h = HAIR[id]; if (!h) return null; D.set([h[0], h[1] || h[0], 0, 0], ((k + 1) * this.wide + 2) * 4); let n = 0; return { at: 0, sum: KINDS[h[2]].map(v => n += v) }; });
  }
  hair(body, id) { const m = this.manes[body]; return m ? Math.max(0, this.one(m, roll(0, 'hair', 1, id))) : 0; }
  // The colours of a list for somebody (who: column of the weights) whose picture there is as light as `from`: { at, sum: weights added up }.
  some(list, who, from) { let n = 0; return { at: AT[list], sum: ALL[list].map((q, i) => { const l = lum(SHADES[AT[list] + i]) / from; return n += l > MOST || l < 0.03 ? 0 : q[who]; }) }; }
  one({ at, sum }, u) { u *= sum[sum.length - 1]; for (let i = 0; i < sum.length; i++) if (u < sum[i]) return at + i; return -1; }
  pick(body, id, day = 0, uniform = false) { const w = this.worn[body]; if (!w) return 0; if (uniform) return 1 + AT[4] + 64 * AT[4] + 4096 * 6; const top = this.one(w.top, roll(day, 'clothes', 1, id)), low = w.whole ? top : this.one(w.low, roll(day, 'clothes', 2, id)); return top < 0 || low < 0 ? 0 : 1 + top + 64 * low + 4096 * Math.floor(roll(day, 'clothes', 3, id) * 16); }
}

// Cloth keeps its folds, seams and weave: only its colour changes. Around the hem the colour decides what belongs to the top; what looks quite unlike the rest (a shirt under a jacket, a print, a belt) stays as it is.
export const DYE = /* glsl */`
float unlike(vec3 q, float l, vec3 m) { float k = dot(m, vec3(0.30, 0.55, 0.15)); return length(q / (l + 0.06) - m / (k + 0.06)) * 0.30 + abs(l - k) * 0.85; }
vec3 dyed(vec3 c, inout vec3 mean, int body, int pick, float up) {
  vec4 A = texelFetch(tDye, ivec2(0, body + 1), 0), B = texelFetch(tDye, ivec2(1, body + 1), 0); vec3 q = sqrt(c); float l = dot(q, vec3(0.30, 0.55, 0.15)), da = unlike(q, l, A.rgb), db = unlike(q, l, B.rgb), top = smoothstep(-0.2, 0.2, clamp(up * 10.0, -1.0, 1.0) + 0.8 * clamp((db - da) / 0.15, -1.0, 1.0)), w = (1.0 - smoothstep(0.26, 0.42, mix(db, da, top))) * smoothstep(0.07, 0.11, up + A.w) * (B.w > 0.0 ? smoothstep(B.w, B.w + 0.012, abs(up)) : 1.0); // shoes stay as they are, and a belt
  int p = pick - 1; vec3 to = mix(texelFetch(tDye, ivec2(p >> 6 & 63, 0), 0).rgb, texelFetch(tDye, ivec2(p & 63, 0), 0).rgb, top) * (0.80 + 0.027 * float(p >> 12)) / lum(mix(B.rgb * B.rgb, A.rgb * A.rgb, top)); mean = mix(mean, to * lum(mean), w); return mix(c, to * lum(c), w);
}`;
// Hair of another shade keeps its strands; which are lighter than the rest and by how much is softened, so that dark hair turned grey does not get speckled. loose: 1 a loose strand, 0 on the head
export const MANE = /* glsl */`
vec3 maned(vec3 c, int body, int shade, float loose) { vec4 h = texelFetch(tDye, ivec2(2, body + 1), 0); float own = mix(h.x, h.y, loose); if (own <= 0.0) return c; vec3 m = texelFetch(tDye, ivec2(${SHADES.length - 1} + shade, 0), 0).rgb * pow(clamp(lum(c) / own, 0.02, 8.0), 0.78); float l = lum(m); return m / sqrt(1.0 + l * l / 0.4225); }`; // no strand is whiter than 0.65
// The same for one colour in plain JavaScript, for looking at it without a page.
export function dyed(C, c, body, pick, up) {
  const D = C.data, o = (body + 1) * C.wide * 4, clamp = v => v < -1 ? -1 : v > 1 ? 1 : v, step = (a, b, v) => { const t = Math.max(0, Math.min(1, (v - a) / (b - a))); return t * t * (3 - 2 * t); }, q = c.map(Math.sqrt), g = v => 0.3 * v[0] + 0.55 * v[1] + 0.15 * v[2], l = g(q), un = m => { const k = g(m); return Math.hypot(...m.map((v, i) => q[i] / (l + 0.06) - v / (k + 0.06))) * 0.3 + Math.abs(l - k) * 0.85; };
  const A = [D[o], D[o + 1], D[o + 2]], B = [D[o + 4], D[o + 5], D[o + 6]], da = un(A), db = un(B), top = step(-0.2, 0.2, clamp(up * 10) + 0.8 * clamp((db - da) / 0.15)), w = (1 - step(0.26, 0.42, db + (da - db) * top)) * step(0.07, 0.11, up + D[o + 3]) * (D[o + 7] > 0 ? step(D[o + 7], D[o + 7] + 0.012, Math.abs(up)) : 1), p = pick - 1, at = i => [D[i * 4], D[i * 4 + 1], D[i * 4 + 2]], a = at(p & 63), b = at(p >> 6 & 63), s = (0.8 + 0.027 * (p >> 12)) / lum(A.map((v, i) => B[i] * B[i] + (v * v - B[i] * B[i]) * top)); return c.map((v, i) => v + ((b[i] + (a[i] - b[i]) * top) * s * lum(c) - v) * w);
}
