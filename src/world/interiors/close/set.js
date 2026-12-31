// The things coffee is made with, as fine meshes. No three.js. Two frames, both in metres, y up:
//   the set      origin on the axis of the filter at the height of its rim; +x to the right of whoever pours, -z ahead of them; the counter lies DOWN below
//   the kettle   origin in the middle of the grip, spout towards -z (../../assets/folk/pour.js)
import { KETTLE } from '../../assets/folk/pour.js';
import { SET, LIP } from './coffee.js';
import { Shape, add, curve, through, unit } from './shape.js';

const { sin, cos, exp, sqrt, tan, PI, max, min } = Math, S = (x, a, b) => { const u = max(0, min(1, (x - a) / (b - a))); return u * u * (3 - 2 * u); };
// What a corner is made of, the first of its four bytes (brew.js draws them).
export const KIND = { PAPER: 0, GLAZE: 1, STEEL: 2, WALNUT: 3, TOP: 4, COFFEE: 5, SLURRY: 6, CORK: 7, STONEWARE: 8, INNER: 9, GLASS: 10 };
const K = KIND;
export const DOWN = SET.counter - SET.rim, SLOPE = tan(PI / 6), TIP = SET.point - SET.rim, SEAM = 2.3; // SEAM: where the paper is glued, as an angle about the axis (+x to +z)
export const MUG = { x: -0.137, z: -0.082, r: 0.0415, h: 0.093 }, JUG = { foot: SET.jug.foot - SET.rim, coffee: SET.jug.coffee - SET.rim, mouth: SET.jug.mouth - SET.rim }, BASE = SET.drip - SET.rim, EAR = 1.15; // EAR: where the handles of cone and jug point

// How the free edge of the paper waves, and how the two folds pull it in.
const wave = (a, y) => { const k = S(y, -0.02, 0), d = (x, w) => { let v = (x - a) % (2 * PI); if (v > PI) v -= 2 * PI; if (v < -PI) v += 2 * PI; return exp(-((v / w) ** 2)); }; return k * (0.00055 * sin(3 * a + 1.1) + 0.00035 * sin(5 * a + 0.4) + 0.00016 * sin(11 * a + 2)) - (0.35 + 0.65 * k) * (0.0010 * d(SEAM, 0.12) + 0.0008 * d(SEAM + PI, 0.10)); };
const cone = y => (y - TIP) * SLOPE;
// Inner radius of the jug at a height, from its foot to its mouth.
const JUGLINE = curve([[0.030, 0.0000], [0.0455, 0.0012], [0.0525, 0.0070], [0.0545, 0.0190], [0.0535, 0.0360], [0.0490, 0.0560], [0.0425, 0.0760], [0.0385, 0.0920], [0.0385, 0.1020], [0.0410, 0.1105]], 8);
const jugAt = h => { for (let i = 1; i < JUGLINE.length; i++) if (JUGLINE[i][1] >= h) { const a = JUGLINE[i - 1], b = JUGLINE[i], f = (h - a[1]) / (b[1] - a[1] || 1); return a[0] + (b[0] - a[0]) * f; } return JUGLINE.at(-1)[0]; };
const oval = (a, b) => (t, w) => 1 / sqrt((cos(w) / a) ** 2 + (sin(w) / b) ** 2);

export function setShape(fine = 1) {
  const s = new Shape(fine), n = 192;
  // Paper: inside, outside, the cut edge between them. uv: metres round the rim and up the slope from its middle
  const rows = [0, 0.18, 0.36, 0.52, 0.64, 0.74, 0.81, 0.86, 0.90, 0.93, 0.955, 0.975, 0.99, 1], y0 = -0.062, up = t => y0 + (0 - y0) * t, thick = 0.00024, paper = (side, out) => s.as(K.PAPER, side).grid(s.seg(n), fine < 0.5 ? [0, 0.5, 1] : rows, (q, t) => { const a = q * 2 * PI, y = up(t), r = cone(y) + side * thick + wave(a, y), deep = S(-y, 0, 0.05); return [r * cos(a), y, r * sin(a), a * SET.wide, (y - TIP) / cos(PI / 6), side ? 1 : 1 - 0.62 * deep]; }, { out });
  paper(0, 1); paper(1, -1); s.as(K.PAPER, 2).grid(s.seg(n), 4, (q, t) => { const a = q * 2 * PI, b = PI * t, r = cone(0) + wave(a, 0) + thick * (0.5 - 0.5 * cos(b)); return [r * cos(a), thick * 0.5 * sin(b), r * sin(a), a * SET.wide, SET.wide * 2 + thick * t]; }, { out: 1 });
  // Coffee and water in the filter: a disc in rings, closer together in the middle, shaped by the vertex shader.
  { const R = [0, 0.02, 0.045, 0.07, 0.1, 0.13, 0.16, 0.2, 0.24, 0.28, 0.33, 0.38, 0.44, 0.5, 0.57, 0.64, 0.72, 0.8, 0.87, 0.93, 0.97, 1]; s.as(K.SLURRY).grid(s.seg(160), fine < 0.5 ? [0, 0.3, 0.7, 1] : R, (q, t) => { const a = q * 2 * PI; return [t * cos(a), 0, t * sin(a), cos(a) * t, sin(a) * t, 1]; }, { normal: () => [0, 1, 0] }); }
  // The cone of white porcelain on its foot, and its ear.
  { const g = 0.0006, w = 0.0034, top = -0.008, c = y => cone(y) + g, o = y => c(y) + w / cos(PI / 6); s.as(K.GLAZE, 0).lathe([[0.0455, BASE], [0.0505, BASE + 0.0003], [0.0535, BASE + 0.0018], [0.0538, BASE + 0.0036], [0.0520, BASE + 0.0052], [0.0440, BASE + 0.0062], [0.0300, BASE + 0.0076], [0.0215, BASE + 0.0125, 0.8], [o(-0.066), -0.066], [o(-0.050), -0.050], [o(-0.030), -0.030], [o(top - 0.0040), top - 0.0040], [o(top) - 0.0002, top - 0.0008], [c(top) + w * 0.62, top + 0.0004], [c(top) + 0.0006, top - 0.0004], [c(top - 0.003), top - 0.003, 0.7], [c(-0.030), -0.030, 0.25]], { n, m: 5 }).lathe([[0.018, BASE + 0.0012], [0.032, BASE + 0.0008], [0.0455, BASE]], { n: 96, m: 2 });
    const p = through([[o(-0.018) - 0.003, -0.018], [0.0600, -0.0135], [0.0735, -0.0200], [0.0765, -0.0370], [0.0660, -0.0530], [0.0480, -0.0600], [o(-0.060) - 0.002, -0.0590]]); s.tube(t => { const q = p(t); return [q[0] * cos(EAR), q[1], q[0] * sin(EAR)]; }, oval(0.0034, 0.0058), { n: 40, m: 60 }); }
  // Felt and cork under the jug, coffee in it: its side as the glass shows it, and its face with the edge drawn up.
  s.as(K.CORK).lathe([[0.0600, DOWN + 0.0001, 0.35], [0.0640, DOWN + 0.0003, 0.5], [0.0645, DOWN + 0.0012, 0.8], [0.0635, DOWN + 0.0017], [0.0560, DOWN + 0.0018], [0.0500, DOWN + 0.0018, 0.5], [0.001, DOWN + 0.0018, 0.3]], { n: 96, m: 3 });
  { const lv = JUG.coffee - JUG.foot, side = []; for (let i = 0; i <= 14; i++) { const h = 0.0016 + (lv - 0.0016) * i / 14; side.push([jugAt(h) - 0.0002, JUG.foot + h, 1]); } s.as(K.COFFEE, 1).lathe(side, { n: 128, m: 2 }); const r = jugAt(lv) - 0.0002; s.as(K.COFFEE, 0).grid(s.seg(128), fine < 0.5 ? [0, 1] : [0, 0.3, 0.6, 0.8, 0.9, 0.95, 0.98, 1], (q, t) => { const a = q * 2 * PI, e = (1 - t) * r; return [r * t * cos(a), JUG.coffee + 0.0013 * exp(-e / 0.0016) - 0.0013, r * t * sin(a), r * t * cos(a), r * t * sin(a), 1]; }); }
  // A mug of stoneware, thrown by hand, with coffee in it.
  s.at([MUG.x, DOWN, MUG.z], () => { const { r, h } = MUG, w = 0.0038, turn = (a, y) => 0.00025 * sin(y * 900 + a) * S(y, 0.004, 0.012) * (1 - S(y, h - 0.012, h - 0.004)) + 0.0003 * sin(2 * a + 1);
    s.as(K.STONEWARE, 0).lathe([[0.0300, 0.0010, 0.3], [0.0325, 0.0002, 0.35], [0.0345, 0.0006, 0.5], [0.0352, 0.0030, 0.7], [0.0392, 0.0085], [r, 0.022], [r, 0.05], [r - 0.0008, h - 0.012], [r - 0.0012, h - 0.0026], [r - 0.0022, h - 0.0003], [r - 0.0034, h - 0.0001], [r - w - 0.0008, h - 0.0018], [r - w - 0.0008, h - 0.014, 0.8], [r - w - 0.0005, h - 0.03, 0.5]], { n: 128, m: 6, bend: turn });
    const ra = r - w - 0.0009; s.as(K.COFFEE, 2).grid(s.seg(96), fine < 0.5 ? [0, 1] : [0, 0.3, 0.6, 0.8, 0.9, 0.95, 0.98, 1], (q, t) => { const a = q * 2 * PI, e = (1 - t) * ra; return [ra * t * cos(a), h - 0.0165 + 0.0013 * exp(-e / 0.0016), ra * t * sin(a), ra * t * cos(a), ra * t * sin(a), 0.85]; });
    const e = 2.5, p = through([[r - 0.003, h - 0.018], [r + 0.010, h - 0.0145], [r + 0.0235, h - 0.0225], [r + 0.0265, h - 0.0400], [r + 0.0195, h - 0.0580], [r + 0.006, h - 0.0690], [r - 0.003, h - 0.0720]]); s.as(K.STONEWARE, 1).tube(t => { const q = p(t); return [q[0] * cos(e), q[1], q[0] * sin(e)]; }, oval(0.0042, 0.0072), { n: 40, m: 64 }); });
  return s.done();
}

// The jug of clear glass: outside, inside, the thick foot and a handle. Drawn after everything solid (brew.js).
export function jugShape(fine = 1) {
  const s = new Shape(fine), w = 0.0017, lip = (a, y) => 0.0035 * S(y, JUG.mouth - 0.016, JUG.mouth) * exp(-((((a - EAR - PI + 3 * PI) % (2 * PI) - PI) / 0.32) ** 2)), line = JUGLINE.filter((_, i) => i % 4 === 0), O = line.map(([r, h]) => [r + w, JUG.foot + h * ((JUG.mouth - JUG.foot) / 0.1105)]), I = line.map(([r, h], i) => [r, JUG.foot + 0.0015 + h * ((JUG.mouth - JUG.foot - 0.0015) / 0.1105) - (i ? 0 : 0)]);
  s.as(K.GLASS, 0).lathe([[0.012, JUG.foot + 0.0012], [0.026, JUG.foot + 0.0006], [0.0325, JUG.foot], ...O.slice(1), [O.at(-1)[0] - w * 0.2, O.at(-1)[1] + 0.0006], [O.at(-1)[0] - w * 0.5, O.at(-1)[1] + 0.0009]], { n: 160, m: 4, bend: lip }); s.as(K.GLASS, 1).lathe([[I.at(-1)[0] + w * 0.5, O.at(-1)[1] + 0.0009], [I.at(-1)[0] + w * 0.2, O.at(-1)[1] + 0.0006], ...I.slice().reverse()], { n: 160, m: 4, bend: lip });
  const p = through([[0.0470, -0.1230], [0.0600, -0.1160], [0.0780, -0.1240], [0.0830, -0.1450], [0.0760, -0.1680], [0.0600, -0.1790], [0.0540, -0.1770]]); s.as(K.GLASS, 2).tube(t => { const q = p(t); return [q[0] * cos(EAR), q[1], q[0] * sin(EAR)]; }, oval(0.0042, 0.0058), { n: 32, m: 72 }); return s.done();
}

// The kettle: steel, a spout like the neck of a goose, a handle of walnut.
export function kettleShape(fine = 1) {
  const s = new Shape(fine), Z = -0.115, B = KETTLE.bottom, T = KETTLE.tip, neck = through([[-0.1700, -0.0840], [-0.1860, -0.0800], [-0.1990, -0.0660], [-0.2040, -0.0420], [-0.1990, -0.0130], [-0.1905, 0.0170], [-0.1865, 0.0440], [-0.1905, 0.0640], [-0.2020, 0.0738], [T[2] - LIP[2] * 0.006, T[1] - LIP[1] * 0.006 + 0.0002], [T[2], T[1]]]), path = t => { const q = neck(t); return [0, q[1], q[0]]; }, thick = t => 0.0036 + 0.0078 * (1 - S(t, 0, 0.42)) ** 1.6 + 0.0014 * (1 - S(t, 0.3, 0.95));
  s.as(K.STEEL, 0).at([0, 0, Z], () => { s.lathe([[0.020, B + 0.0012, 0.3], [0.058, B + 0.0010, 0.35], [0.0635, B + 0.0002, 0.4], [0.0672, B + 0.0016, 0.55], [0.0684, B + 0.0050, 0.8], [0.0676, B + 0.012], [0.0640, B + 0.030], [0.0590, B + 0.050], [0.0545, B + 0.0655], [0.0528, B + 0.0705], [0.0505, B + 0.0726]], { n: 160, m: 6 }); s.as(K.STEEL, 1).lathe([[0.0520, B + 0.0720, 0.6], [0.0534, B + 0.0728], [0.0536, B + 0.0744], [0.0520, B + 0.0756], [0.0440, B + 0.0785], [0.0300, B + 0.0815], [0.0130, B + 0.0832], [0.0075, B + 0.0838, 0.8]], { n: 128, m: 5 }); s.as(K.WALNUT, 1).lathe([[0.0070, B + 0.0835, 0.6], [0.0072, B + 0.0880], [0.0100, B + 0.0930], [0.0128, B + 0.0985], [0.0128, B + 0.1030], [0.0098, B + 0.1072], [0.0045, B + 0.1090], [0.0005, B + 0.1093]], { n: 64, m: 5 }); });
  s.as(K.STEEL, 2).tube(path, thick, { n: 48, m: 150 }); const d = unit(LIP), side = [1, 0, 0], u = [0, d[2], -d[1]]; // the mouth: a rounded edge, and the bore behind it
  s.as(K.STEEL, 3).grid(s.seg(48), 6, (q, t) => { const a = q * 2 * PI, b = PI * t, r = 0.0032 + 0.0004 * cos(b), f = 0.0004 * sin(b); return [...[0, 1, 2].map(i => T[i] + side[i] * cos(a) * r + u[i] * sin(a) * r + d[i] * f), a * 0.003, t * 0.001, 1]; }); s.as(K.INNER, 0).grid(s.seg(48), 8, (q, t) => { const a = q * 2 * PI, r = 0.0028, f = -0.016 * t; return [...[0, 1, 2].map(i => T[i] + side[i] * cos(a) * r + u[i] * sin(a) * r + d[i] * f), a * 0.003, -f, exp(-t * 3.2)]; });
  // Handle: a strap from the shoulder, the grip, a strap back to the foot of the body.
  const strap = oval(0.0065, 0.0022), h = through([[-0.0660, -0.0420], [-0.0480, -0.0120], [-0.0300, 0.0300], [-0.0130, 0.0590], [0.0000, 0.0640], [0.0010, 0.0600]]), l = through([[0.0010, -0.0600], [0.0000, -0.0650], [-0.0120, -0.0700], [-0.0300, -0.0740], [-0.0520, -0.0790]]); for (const p of [h, l]) s.as(K.STEEL, 1).tube(t => { const q = p(t); return [0, q[1], q[0]]; }, strap, { n: 32, m: 40, up: [1, 0, 0] });
  s.as(K.WALNUT, 0).lathe([[0.0040, -0.0610, 0.8], [0.0090, -0.0612], [0.0112, -0.0590], [0.0118, -0.0500], [0.0122, -0.0250], [0.0126, 0.0050], [0.0122, 0.0330], [0.0116, 0.0510], [0.0108, 0.0595], [0.0085, 0.0612], [0.0040, 0.0610, 0.8]], { n: 72, m: 6 });
  for (const y of [-0.0560, 0.0560]) s.as(K.STEEL, 4).at([0.0118, y, 0], () => s.lathe([[0.0030, -0.0006], [0.0030, 0.0002], [0.0026, 0.0009], [0.0016, 0.0013], [0.0002, 0.0014]], { n: 24, m: 3 }), [0, 1, 0], [1, 0, 0], [0, 0, 1]); // rivets
  return s.done();
}
void add;
