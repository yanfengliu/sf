// The things tea is made with, as fine meshes. No three.js. Two frames, both in metres, y up:
//   the set      origin on the axis of the pot at the height of its rim; +x to the right of whoever pours, -z ahead of them; the table lies DOWN below
//   the kettle   origin in the middle of the grip, spout towards -z (../../assets/folk/act/tea.js)
import { INSIDE, KETTLE, LID, LIP, POT, TABLE } from './tea.js';
import { Shape, cross, through, unit } from './shape.js';

const { sin, cos, exp, sqrt, PI, max, min, atan2 } = Math, S = (x, a, b) => { const u = max(0, min(1, (x - a) / (b - a))); return u * u * (3 - 2 * u); };
// What a corner is made of, the first of its four bytes (skin.js says how it looks). The second says which part: GLAZE 0 body, 1 inside, 2 spout, 3 handle, 4 lid. GRIP 0 the grip, 1 the knob
export const KIND = { GLAZE: 0, STEEL: 1, GRIP: 2, WATER: 3, INNER: 4 };
const K = KIND;
export const DOWN = TABLE - POT.rim, MOUTH = POT.mouth, ASIDE = { x: LID.at[0] - POT.x, z: LID.at[2] - POT.z, r: LID.wide }, BALL = [0, -0.150, KETTLE.axis, 0.090]; // BALL: the kettle's body as a ball, in its own frame
const TURN = atan2(-0.94, 0.35), c = cos(TURN), s0 = sin(TURN); // where the spout of the pot points: ahead and a little to the right; its handle the other way
const oval = (a, b) => (t, w) => 1 / sqrt((cos(w) / a) ** 2 + (sin(w) / b) ** 2);

// The pot: thrown by hand, glazed brown, on a foot that was left bare; its spout, its handle; the lid beside it; the water.
export function potShape(fine = 1) {
  const s = new Shape(fine), up = h => h + DOWN, hand = (a, y) => 0.00022 * sin(y * 560 + a) * S(y, up(0.012), up(0.03)) * (1 - S(y, -0.016, -0.006)) + 0.0005 * sin(2 * a + 0.7) * S(y, up(0.01), up(0.05));
  s.as(K.GLAZE, 0).lathe([[0.0460, 0.0030, 0.25], [0.0500, 0.0005, 0.3], [0.0535, 0.0007, 0.4], [0.0548, 0.0040, 0.55], [0.0558, 0.0072, 0.65], [0.0690, 0.0135, 0.7], [0.0835, 0.0300, 0.85], [0.0922, 0.0520], [0.0940, 0.0700], [0.0906, 0.0900], [0.0806, 0.1100], [0.0670, 0.1245], [0.0580, 0.1318], [0.0546, 0.1362], [0.0540, 0.1410], [0.0533, 0.1440], [0.0513, 0.1450], [0.0485, 0.1446], [0.0468, 0.1428, 0.9]].map(([r, h, a = 1]) => [r, up(h), a]), { n: 192, m: 5, bend: hand });
  s.as(K.GLAZE, 1).lathe([[0.0468, up(0.1428), 0.9], ...INSIDE.slice().reverse().map(([r, h]) => [r, up(h), 0.06 + 0.78 * S(h, 0.06, 0.14) ** 1.6]), [0.0300, up(0.0087), 0.06], [0.0003, up(0.0085), 0.06]], { n: 128, m: 4 });
  const way = P => { const f = through(P); return t => { const [d, h] = f(t); return [d * c, up(h), d * s0]; }; }, spout = through([[0.0240], [0.0205], [0.0165], [0.0138], [0.0118], [0.0106], [0.0102], [0.0108]]);
  s.as(K.GLAZE, 2).tube(way([[0.0760, 0.0470], [0.0960, 0.0540], [0.1150, 0.0680], [0.1290, 0.0880], [0.1400, 0.1090], [0.1510, 0.1270], [0.1620, 0.1385], [0.1665, 0.1420]]), (t, w) => spout(t)[0] * (1 + 0.06 * cos(2 * w)), { n: 44, m: 96, aoOf: t => 0.55 + 0.45 * S(t, 0.02, 0.22) });
  { const T = [0.1665, 0.1420], d = unit([0.0045, 0.0035]), e = [-d[1], d[0]], put = (a, r, f) => { const q = T[0] + d[0] * f + e[0] * sin(a) * r, h = T[1] + d[1] * f + e[1] * sin(a) * r; return [q * c - s0 * cos(a) * r, up(h), q * s0 + c * cos(a) * r]; }; s.as(K.GLAZE, 2).grid(s.seg(44), 6, (q, t) => { const a = q * 2 * PI, b = PI * t; return [...put(a, 0.0094 + 0.0014 * cos(b), 0.0014 * sin(b)), a * 0.01, t * 0.004, 1]; }); s.as(K.INNER, 1).grid(s.seg(40), 6, (q, t) => { const a = q * 2 * PI; return [...put(a, 0.0080, -0.022 * t), a * 0.01, t * 0.02, exp(-t * 3)]; }, { out: -1 }); }
  s.as(K.GLAZE, 3).tube(t => { const [d, h] = through([[0.0700, 0.1180], [0.0860, 0.1262], [0.1080, 0.1262], [0.1290, 0.1120], [0.1375, 0.0880], [0.1310, 0.0630], [0.1130, 0.0445], [0.0880, 0.0370]])(t); return [-d * c, up(h), -d * s0]; }, oval(0.0098, 0.0054), { n: 40, m: 90 });
  // The lid, the right way up; its collar keeps the edge off the table
  s.at([ASIDE.x, DOWN, ASIDE.z], () => s.as(K.GLAZE, 4).lathe([[0.0420, 0.0006, 0.15], [0.0436, 0.0002, 0.15], [0.0442, 0.0030, 0.15], [0.0443, 0.0095, 0.15], [0.0462, 0.0112, 0.2], [0.0530, 0.0116, 0.35], [0.0550, 0.0127, 0.7], [0.0553, 0.0142], [0.0543, 0.0156], [0.0500, 0.0170], [0.0400, 0.0188], [0.0270, 0.0200], [0.0130, 0.0206, 0.9], [0.0084, 0.0216, 0.7], [0.0066, 0.0242, 0.75], [0.0070, 0.0282, 0.85], [0.0096, 0.0335], [0.0110, 0.0400], [0.0102, 0.0462], [0.0072, 0.0504], [0.0032, 0.0518], [0.0003, 0.0520]], { n: 144, m: 5 }));
  s.as(K.WATER).grid(s.seg(96), fine < 0.5 ? [0, 0.5, 1] : [0, 0.08, 0.16, 0.25, 0.36, 0.5, 0.66, 0.82, 0.93, 1], (q, t) => { const a = q * 2 * PI; return [t * cos(a), 0, t * sin(a), cos(a) * t, sin(a) * t, 0.3]; }, { normal: () => [0, 1, 0] }); // how wide and how high: the vertex shader
  return s.done();
}

// The kettle: dull old steel, a short spout, a handle over the top with a grip of black bakelite on its back shoulder.
export function kettleShape(fine = 1) {
  const s = new Shape(fine), Z = KETTLE.axis, B = KETTLE.bottom, T = KETTLE.tip, dent = (a, y) => 0.0011 * exp(-(((a - 2.5) / 0.20) ** 2) - ((y - B - 0.045) / 0.016) ** 2) + 0.0008 * exp(-(((a - 3.6) / 0.16) ** 2) - ((y - B - 0.070) / 0.013) ** 2); // forty years leave their marks
  s.at([0, 0, Z], () => {
    s.as(K.STEEL, 0).lathe([[0.0300, 0.0032, 0.3], [0.0790, 0.0028, 0.3], [0.0855, 0.0001, 0.35], [0.0893, 0.0020, 0.5], [0.0913, 0.0060, 0.75], [0.0942, 0.0160], [0.0960, 0.0350], [0.0952, 0.0560], [0.0908, 0.0780], [0.0822, 0.0960], [0.0705, 0.1088], [0.0612, 0.1148], [0.0572, 0.1160]].map(([r, h, a = 1]) => [r, B + h, a]), { n: 176, m: 6, bend: (a, y) => -dent(a < 0 ? a + 2 * PI : a, y) });
    s.as(K.STEEL, 1).lathe([[0.0578, 0.1156, 0.6], [0.0592, 0.1168], [0.0588, 0.1184], [0.0550, 0.1200], [0.0430, 0.1232], [0.0260, 0.1256], [0.0135, 0.1264], [0.0080, 0.1266, 0.7]].map(([r, h, a = 1]) => [r, B + h, a]), { n: 128, m: 5 });
    s.as(K.GRIP, 1).lathe([[0.0076, 0.1264, 0.6], [0.0074, 0.1288], [0.0102, 0.1322], [0.0128, 0.1362], [0.0122, 0.1400], [0.0086, 0.1422], [0.0030, 0.1430], [0.0003, 0.1431]].map(([r, h, a = 1]) => [r, B + h, a]), { n: 64, m: 5 }); });
  const P = through([[-0.0960, -0.1730], [-0.1180, -0.1630], [-0.1400, -0.1440], [-0.1580, -0.1200], [-0.1725, -0.0990], [T[2] - LIP[2] * 0.006, T[1] - LIP[1] * 0.006], [T[2], T[1]]]), R = through([[0.0270], [0.0215], [0.0172], [0.0146], [0.0128], [0.0118], [0.0116]]), d = LIP, side = [1, 0, 0], u = [0, d[2], -d[1]];
  s.as(K.STEEL, 2).tube(t => { const q = P(t); return [0, q[1], q[0]]; }, t => R(t)[0], { n: 52, m: 110, aoOf: t => 0.6 + 0.4 * S(t, 0.02, 0.2) });
  s.as(K.STEEL, 3).grid(s.seg(52), 6, (q, t) => { const a = q * 2 * PI, b = PI * t, r = 0.0105 + 0.0011 * cos(b), f = 0.0011 * sin(b); return [...[0, 1, 2].map(i => T[i] + side[i] * cos(a) * r + u[i] * sin(a) * r + d[i] * f), a * 0.0105, t * 0.003, 1]; }); s.as(K.INNER, 0).grid(s.seg(48), 8, (q, t) => { const a = q * 2 * PI, r = 0.0094, f = -0.030 * t; return [...[0, 1, 2].map(i => T[i] + side[i] * cos(a) * r + u[i] * sin(a) * r + d[i] * f), a * 0.0094, -f, exp(-t * 3)]; }, { out: 1 });
  // The handle: a strap from the front shoulder over the top, the grip on its way down, and on to the back shoulder
  const g = KETTLE.grip, tilt = atan2(0.0224, 0.0502), bar = [0, sin(tilt), -cos(tilt)], strap = oval(0.0088, 0.0016), line = L => { const f = through(L); return t => { const q = f(t); return [0, q[1], q[0]]; }; };
  for (const L of [[[-0.0770, -0.1060], [-0.0865, -0.0800], [-0.0905, -0.0440], [-0.0895, -0.0110], [-0.0820, 0.0160], [-0.0680, 0.0285], [-0.0470, 0.0210]], [[0.0470, -0.0210], [0.0625, -0.0290], [0.0725, -0.0450], [0.0735, -0.0690], [0.0665, -0.0900], [0.0560, -0.1040]]]) s.as(K.STEEL, 4).tube(line(L), strap, { n: 36, m: 64, up: [0, 0, 1] });
  s.at([0, 0, 0], () => s.as(K.GRIP, 0).lathe([[0.0030, -0.0580, 0.8], [0.0098, -0.0578], [0.0120, -0.0550], [0.0125, -0.0440], [0.0127, -0.0220], [0.0125, 0], [0.0127, 0.0220], [0.0125, 0.0440], [0.0120, 0.0550], [0.0098, 0.0578], [0.0030, 0.0580, 0.8]], { n: 72, m: 5 }), [1, 0, 0], bar, cross([1, 0, 0], bar));
  for (const [z, y, n] of [[-0.0790, -0.1010, [0, 0.50, -0.86]], [0.0590, -0.0990, [0, 0.52, 0.85]]]) for (const e of [-0.0042, 0.0042]) { const w = unit(n), x = [1, 0, 0], q = cross(w, x); s.as(K.STEEL, 5).at([e, y, z], () => s.lathe([[0.0027, -0.0010], [0.0027, 0.0016], [0.0022, 0.0024], [0.0012, 0.0028], [0.0002, 0.0029]], { n: 20, m: 3 }), x, w, q.map(v => -v)); } // rivets
  void g; return s.done();
}
