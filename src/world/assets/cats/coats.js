// The coats of cats: which colour a hair has at its foot, in its middle and at its tip, told from where it stands on the cat. No three.js.
// Places are those of the standing cat (bones.js, millimetres), so that a stripe stays where it is whatever the cat does.
import { B, EYE, EYES, REST, TILT, undeep } from './bones.js';

const { sin, cos, abs, min, max, floor, hypot, exp, sqrt } = Math, sat = x => x < 0 ? 0 : x > 1 ? 1 : x, step = (a, b, x) => { const t = sat((x - a) / (b - a)); return t * t * (3 - 2 * t); }, bell = (x, w) => exp(-x * x / (w * w));
export const hash = (a, b = 0, c = 0, d = 0) => { let h = Math.imul(a ^ 0x9e3779b9, 0x85ebca6b) ^ Math.imul(b ^ 0xc2b2ae35, 0x27d4eb2f) ^ Math.imul(c ^ 0x165667b1, 0x9e3779b1) ^ Math.imul(d ^ 0x7f4a7c15, 0x5bd1e995); h ^= h >>> 15; h = Math.imul(h, 0x2c1b3c6d); h ^= h >>> 12; h = Math.imul(h, 0x297a2d39); h ^= h >>> 15; return (h >>> 0) / 4294967296; };
// Soft noise, -1 .. 1
export function noise(x, y, z, s = 0) { const X = floor(x), Y = floor(y), Z = floor(z), f = x - X, g = y - Y, h = z - Z, u = f * f * (3 - 2 * f), v = g * g * (3 - 2 * g), w = h * h * (3 - 2 * h); let r = 0; for (let k = 0; k < 2; k++) for (let j = 0; j < 2; j++) for (let i = 0; i < 2; i++) r += hash(X + i, Y + j, Z + k, s) * (i ? u : 1 - u) * (j ? v : 1 - v) * (k ? w : 1 - w); return r * 2 - 1; }
const rough = (x, y, z, s) => noise(x, y, z, s) * 0.62 + noise(x * 2.1 + 7, y * 2.1, z * 2.1, s + 1) * 0.28 + noise(x * 4.3, y * 4.3 + 3, z * 4.3, s + 2) * 0.14;
const lin = v => { v /= 255; return v < 0.04045 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4; }, rgb = (r, g, b) => [lin(r), lin(g), lin(b)], WHITE = { foot: rgb(238, 234, 228), mid: rgb(248, 246, 242), tip: rgb(250, 249, 246) };

// foot, mid, tip: a hair of the ground; dark: a hair of the stripes; white: how much of the cat is white (0 none, 0.3 paws, bib and muzzle, 0.6 half of it); how: 'plain', 'tabby', 'torn' (two colours in rags), 'point' (dark where it is cool)
// leather of the nose, its outline and the lids, pads, iris (outer edge, middle, round the pupil), skin in the ear
export const COATS = {
  orange: { how: 'tabby', white: 0.34, socks: 0.34, ground: { foot: rgb(238, 206, 160), mid: rgb(228, 160, 90), tip: rgb(222, 146, 76) }, dark: { foot: rgb(212, 146, 84), mid: rgb(184, 94, 36), tip: rgb(168, 79, 28) }, pale: { foot: rgb(244, 222, 188), mid: rgb(246, 212, 162), tip: rgb(246, 214, 168) }, line: rgb(156, 84, 44), nose: rgb(208, 132, 120), rim: rgb(66, 38, 32), pads: rgb(226, 170, 158), iris: [rgb(150, 82, 16), rgb(234, 154, 38), rgb(216, 188, 78)], ear: rgb(218, 160, 144) },
  tabby: { how: 'tabby', white: 0, ground: { foot: rgb(92, 84, 76), mid: rgb(146, 130, 108), tip: rgb(118, 104, 86) }, dark: { foot: rgb(66, 58, 52), mid: rgb(48, 40, 35), tip: rgb(36, 30, 26) }, pale: { foot: rgb(136, 125, 110), mid: rgb(182, 167, 142), tip: rgb(190, 176, 153) }, cream: { foot: rgb(146, 135, 119), mid: rgb(194, 181, 156), tip: rgb(204, 192, 169) }, line: rgb(34, 28, 25), nose: rgb(110, 73, 66), lined: 0.85, rim: rgb(34, 27, 25), pads: rgb(58, 46, 43), iris: [rgb(70, 86, 34), rgb(148, 158, 70), rgb(182, 176, 86)], ear: rgb(150, 120, 110) },
  tabbywhite: { base: 'tabby', white: 0.42, pads: rgb(204, 154, 146), nose: rgb(190, 130, 119) },
  black: { how: 'plain', white: 0, ground: { foot: rgb(62, 52, 47), mid: rgb(38, 33, 31), tip: rgb(32, 28, 28) }, pale: { foot: rgb(64, 53, 47), mid: rgb(42, 36, 33), tip: rgb(36, 31, 30) }, line: rgb(16, 14, 14), nose: rgb(38, 32, 32), rim: rgb(20, 17, 17), pads: rgb(40, 34, 34), iris: [rgb(120, 74, 20), rgb(212, 150, 44), rgb(204, 180, 78)], ear: rgb(94, 77, 72) },
  tuxedo: { base: 'black', white: 0.46, pads: rgb(168, 136, 130), nose: rgb(52, 42, 42), iris: [rgb(72, 92, 40), rgb(158, 172, 78), rgb(196, 188, 98)] },
  tortie: { how: 'torn', white: 0, ground: { foot: rgb(62, 52, 47), mid: rgb(33, 28, 26), tip: rgb(24, 21, 20) }, dark: { foot: rgb(206, 150, 98), mid: rgb(196, 116, 56), tip: rgb(178, 96, 44) }, pale: { foot: rgb(120, 92, 70), mid: rgb(150, 98, 60), tip: rgb(150, 96, 58) }, line: rgb(26, 22, 21), nose: rgb(88, 58, 54), rim: rgb(26, 21, 20), pads: rgb(92, 66, 62), iris: [rgb(116, 78, 24), rgb(196, 146, 54), rgb(196, 176, 84)], ear: rgb(170, 120, 106) },
  calico: { base: 'tortie', white: 0.6, pads: rgb(212, 164, 156), nose: rgb(208, 154, 144) },
  grey: { how: 'plain', white: 0, ground: { foot: rgb(140, 142, 150), mid: rgb(104, 107, 116), tip: rgb(118, 121, 130) }, pale: { foot: rgb(142, 144, 152), mid: rgb(112, 115, 124), tip: rgb(126, 129, 138) }, line: rgb(70, 72, 80), nose: rgb(86, 84, 92), rim: rgb(62, 61, 68), pads: rgb(104, 96, 106), iris: [rgb(64, 96, 48), rgb(140, 168, 84), rgb(176, 186, 104)], ear: rgb(168, 140, 142) },
  seal: { how: 'point', white: 0, ground: { foot: rgb(238, 226, 206), mid: rgb(228, 210, 184), tip: rgb(212, 190, 162) }, dark: { foot: rgb(120, 98, 84), mid: rgb(66, 48, 40), tip: rgb(50, 36, 31) }, pale: { foot: rgb(242, 232, 214), mid: rgb(236, 222, 200), tip: rgb(230, 214, 190) }, line: rgb(44, 32, 28), nose: rgb(58, 42, 39), rim: rgb(48, 35, 32), pads: rgb(70, 50, 47), iris: [rgb(46, 86, 150), rgb(92, 142, 200), rgb(140, 176, 216)], ear: rgb(150, 112, 104) },
};
for (const [n, c] of Object.entries(COATS)) if (c.base) COATS[n] = { ...COATS[c.base], ...c };

const CT = cos(TILT), ST = sin(TILT), T0 = B.tail0 * 3, TAIL = [REST[T0], REST[T0 + 1], REST[T0 + 2]], TD = (() => { const l = hypot(9.5, 25.5); return [0, -9.5 / l, -25.5 / l]; })();
// -> paint(x, y, z, t, c): t { face, toe, tail, ear } how much the place belongs to them; c: Float32Array(9), the three colours of a hair there
export function coat(name, seed = 1) {
  const K = COATS[name] ?? COATS.tabby, S = floor(hash(seed, 11) * 1e6), sh = hash(seed, 3) * 9, per = 21 + 5 * hash(seed, 5), w0 = K.white * (0.85 + 0.3 * hash(seed, 8)), C = new Float32Array(9), put = (o, h, k) => { for (let i = 0; i < 3; i++) { o[i] += (h.foot[i] - o[i]) * k; o[i + 3] += (h.mid[i] - o[i + 3]) * k; o[i + 6] += (h.tip[i] - o[i + 6]) * k; } };
  return (x, y, z, t = {}, c = C) => {
    c.fill(0); const a = abs(x), side = x < 0 ? 1 : 0, face = t.face ?? 0, tail = t.tail ?? 0; put(c, K.ground, 1);
    // the head in its own frame
    const X = x, Y0 = y - EYES[1], Z0 = z - EYES[2], Y = undeep(Y0 * CT + Z0 * ST), Z = Z0 * CT - Y0 * ST, eye = hypot(a - EYE[0], Y - EYE[1], Z - EYE[2]);
    const n1 = rough(x / 46 + sh, y / 46, z / 46, S), n2 = noise(x / 15, y / 15, z / 15 + sh, S + 5), s = (x - TAIL[0]) * TD[0] + (y - TAIL[1]) * TD[1] + (z - TAIL[2]) * TD[2];
    if (K.how === 'tabby') {
      // the paler underside, and what is pale in the face
      const under = (1 - face) * (1 - tail) * step(168, 138, y + n1 * 10) * step(58, 26, a + (y < 120 ? 0 : 12)); put(c, K.pale, under * (0.75 - 0.5 * step(40, 20, y))); // less so on the paws: they are no paler than its back, or they shine beside the chin
      let d = 0;
      if (face < 0.5) {
        const back = bell(a + n2 * 2, 7.5) * step(196, 214, y) * step(150, 120, z); d = max(d, back);
        const n3 = noise(x / 7.5, y / 7.5, z / 7.5 - sh, S + 7), ph = (z + n1 * 15 + n2 * 2.6 + n3 * 1.5 + (y - 190) * 0.12 * (z > 40 ? -1 : 1) + hash(S, side) * 5) / per, w = ph - floor(ph), no = floor(ph), len = 0.5 + 0.5 * hash(no + 40, side, S), trunk = step(108, 130, y) * step(-150, -128, z) * step(150, 128, z), torn = noise(y / 17 + no * 3.7, no * 1.3, side * 5, S + 31), half = 0.19 + 0.07 * torn + 0.045 * n2, bar = trunk * step(half + 0.045, half - 0.045, abs(w - 0.5)) * step(150 - 24 * len, 172 - 22 * len, y + n2 * 14) * step(-0.5, -0.3, torn + 0.3 * n3) * step(4, 12, a); d = max(d, bar * (0.84 + 0.16 * n2)); put(c, K.pale, trunk * step(0.36, 0.5, abs(w - 0.5)) * step(-0.2, 0.3, n2 + 0.3 * n3) * 0.5 * (1 - bar));
        const leg = step(140, 118, y) * (1 - tail), q = (y + n1 * 9 + n3 * 2 + (z > 0 ? 0 : z * 0.35)) / 20.5, v = q - floor(q), lb = leg * step(0.25 + 0.07 * n2, 0.16 + 0.07 * n2, abs(v - 0.5)) * step(25, 33, a + n3 * 3) * step(20, 44, y); d = max(d, lb * 0.92); put(c, K.pale, leg * step(0.3, 0.46, abs(v - 0.5)) * 0.4);
        const neck = step(118, 136, z) * step(205, 190, y), r = (y - z * 0.6 + n1 * 8) / 23, u = r - floor(r); d = max(d, neck * step(0.2, 0.12, abs(u - 0.5)) * 0.8);
        if (tail > 0) { const e = s / 26 + n2 * 0.12 + n3 * 0.06, f = e - floor(e); d = max(d * (1 - tail), tail * max(step(0.28, 0.2, abs(f - 0.5)) * step(8, 26, s), step(224, 238, s))); }
      } else {
        const slit = -3.3 + 0.0125 * max(0, a - 12) ** 2, off = Y - slit, lids = step(7, 12, a) * step(36, 31, a) * step(-9, -2, Z) * max(bell(off - 7.6, 2.7), bell(off + 7.4, 2.8)); put(c, K.pale, face * max(step(13.6, 9.8, eye) * 0.72, step(-3, -12, Y) * step(-22, -4, Z) * step(26, 17, a) * 0.95, step(-20, -29, Y) * 0.9)); // round the eyes, muzzle, chin
        if (K.cream) put(c, K.cream, max(lids * 0.56, step(-9, -17, Y) * step(-4, 8, Z) * step(21, 14, a) * 0.5, step(-22, -28, Y) * 0.95)); // over and under the line of the eye, the cushions of the whiskers, the chin: palest of all
        const n3 = noise(x / 6, Y / 9, Z / 9 - sh, S + 7), fan = a * (1 - 0.012 * max(0, Y - 8)) + n2 * 2.1 + n3 * 1.2 + (x > 0 ? 0.6 : -0.4), m = max(bell(fan - 0.3, 1.2) * step(17, 27, Y) * 0.6, bell(fan - 5.5, 2), bell(fan - 9.8, 1) * step(13, 20, Y) * 0.55, bell(fan - 14.2, 1.9) * step(9, 13, Y), bell(fan - 19.8, 1.5) * step(17, 24, Y) * 0.75); d = max(d, m * step(6, 14, Y) * step(-64, -44, Z) * step(-0.62, -0.1, noise(x / 9, Y / 7 + sh, Z / 12, S + 3) + 0.25) * (0.74 + 0.24 * n3)); put(c, K.pale, 0.45 * step(8, 14, Y) * step(-30, -10, Z) * step(0.35, -0.1, m) * step(26, 16, a)); // the M on the forehead, running back between the ears
        const run = a - 32 + 0.7 * max(0, -8 - Z), l1 = Y - 1.6 + 0.58 * run, l2 = Y + 9.5 + 0.55 * (run + 5) + 2 * n2; d = max(d, bell(l1 + n2 * 1.1, 2.9 + 0.03 * max(0, run)) * step(-1.5, 1, run) * step(9, 5, Z), bell(l2, 2) * step(-5, 0, run) * step(8, 2, Z) * 0.72, K.cream ? step(5.2, 3, abs(off + 0.7)) * step(11, 14, a) * step(33, 31, a) * step(-4, 1, Z) * 0.8 : 0 /* the lids are dark along their edges */, bell(a - 11.4 + 0.25 * (-3 - Y), 1.5) * step(-1.5, -4, Y) * step(-12, -6, Y) * step(0, 5, Z) * 0.5); // from the outer corner of the eye across the cheek, one more below it, and the short one from the inner corner down beside the nose
        const tan = bell(a, 7) * step(-13, -8, Y) * step(12, 4, Y) * step(6, 14, Z); for (let i = 0; i < 3; i++) { c[i + 3] *= 1 - tan * [0.06, 0.16, 0.26][i]; c[i + 6] *= 1 - tan * [0.06, 0.18, 0.3][i]; }
      }
      put(c, K.dark, face < 0.5 ? step(0.3, 0.7, d) : step(0.12, 1.02, d)); // on the face the lines run out softly, hair by hair
      if (t.ear) { const e = sat(t.ear), rim = t.rim ?? 0; put(c, K.dark, e * (0.55 + 0.4 * rim)); put(c, K.pale, e * (t.spot ?? 0) * 0.45); if (t.inner) put(c, K.pale, 0.85 * (1 - 0.92 * rim)); }
    } else if (K.how === 'torn') { const q = rough(x / 30 + sh, y / 26, z / 34, S) + 0.55 * noise(x / 9, y / 9, z / 9, S + 9) * 0.6 + (face > 0.5 ? 0.12 * (x > 0 ? 1 : -1) : 0); put(c, K.dark, step(0.02, 0.09, q) * (0.82 + 0.18 * n2)); }
    else if (K.how === 'point') { const mask = face * step(27, 15, hypot(a * 0.95, Y + 7, (Z - 14) * 0.75) + n2 * 2.5), sock = step(96, 40, y + n1 * 12), over = step(150, 226, y) * 0.16 * (1 - face); put(c, K.dark, sat(max(mask, sock * (1 - face), tail * step(-6, 40, s), t.ear ?? 0, over))); put(c, K.pale, (1 - face) * (1 - tail) * step(175, 142, y) * step(96, 120, y) * 0.8); }
    else put(c, K.pale, 0.5 * (1 - face) * step(170, 140, y));
    // white, from below and from ahead
    if (w0 > 0) {
      const e = rough(x / 34 + 3, y / 34 + sh, z / 34, S + 20) * 15; let w = 0;
      if (face > 0.5) { const m = min(27 - hypot(a * 1.25, (Y + 19) * 1.08, (Z - 16) * 0.62) + w0 * 9, 4 - Y + w0 * 6), blaze = Y < 17 ? (w0 - 0.12) * 27 * (1 - max(0, Y) / 17) ** 0.75 - a : -9; w = max(step(-0.7, 0.7, m + e * 0.25), step(-0.6, 0.6, blaze + e * 0.18) * step(-26, 2, Z), step(-0.7, 0.7, -29 - Y + e * 0.2)); }
      else if (tail < 0.5) { const line = 118 + w0 * 92 + step(112, 156, z) * (34 + w0 * 30) - step(20, -120, z) * 26 * (1 - w0) - step(-34, -76, z) * 60 * (1 - w0), body = line - y - max(0, a - 17) * 3.4 * (1 - w0) - step(24, 32, a) * step(84, 110, z) * 60 + e, sock = (z > 0 ? 22 + 116 * w0 : 18 + 128 * w0) * (K.socks ?? 1) + (K.socks ? 11 : 0) - y + e * (K.socks ? 0.35 : 0.7) + (hash(S, side, z > 0 ? 1 : 2) - 0.5) * (K.socks ? 16 : 30); w = max(step(-1.4, 1.4, body) * (K.socks ? step(40, 70, z) : 1), step(-1.2, 1.2, sock)); } else w = w0 > 0.4 && (t.tip ?? 0) > 0.5 ? step(-1, 1, s - 232 + e * 0.4) : 0;
      put(c, WHITE, w);
    }
    void sqrt; return c;
  };
}
