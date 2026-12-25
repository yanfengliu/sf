// What turns with the bar of the e-scooter: fork, mudguard, stem, head with lamp and display, grips and levers. Origin where the steering axis passes the height of the front axle.
// Written upright, y along the axis and z behind it, and leant back at the end.
import { Buf, face, mixd, pipe, plate, rod, sheet, turnedAt } from './tools.js';
import { lift } from '../bus/mesh.js';
import { C } from './look.js';
import { both, loft } from './moulded.js';
import { DEEP, MID, RX, head } from './scoot.head.js';
import { strokes } from './strokes.js';
const { PI, cos, sin, abs, max, min } = Math, rad = PI / 180, c = cos(13.3 * rad), d = sin(13.3 * rad); // the frame of the tables; the stem itself, and with it the axis, leans back 0.84 degrees more (MID in scoot.head.js) and passes the front axle's height 2.75 mm further ahead
const AXLE = [-0.0045, -0.0192], LEG = 0.0665;

// ---------------------------------------------------------------- fork
// Crown over both legs: level round the tube, then falling to a crease, below it an upright wall. Half of its outline from the middle in front over the end to the middle behind: [x, z] of the crease, [x, z] of the wall
const CROWN = [[0, -0.0565, 0, -0.0600], [0.0100, -0.0545, 0.0105, -0.0580], [0.0200, -0.0487, 0.0215, -0.0520], [0.0290, -0.0441, 0.0305, -0.0476], [0.0380, -0.0400, 0.0392, -0.0435], [0.0470, -0.0367, 0.0480, -0.0402], [0.0560, -0.0341, 0.0568, -0.0376], [0.0640, -0.0325, 0.0646, -0.0360], [0.0710, -0.0313, 0.0717, -0.0347], [0.0780, -0.0294, 0.0790, -0.0326],
  [0.0835, -0.0262, 0.0857, -0.0280], [0.0868, -0.0216, 0.0895, -0.0222], [0.0880, -0.0165, 0.0908, -0.0160], [0.0866, -0.0113, 0.0892, -0.0098], [0.0830, -0.0062, 0.0850, -0.0026], [0.0780, -0.0024, 0.0790, 0.0040], [0.0710, 0.0014, 0.0720, 0.0084], [0.0640, 0.0047, 0.0645, 0.0119], [0.0560, 0.0084, 0.0560, 0.0154], [0.0470, 0.0126, 0.0470, 0.0192], [0.0380, 0.0173, 0.0380, 0.0230], [0.0290, 0.0222, 0.0290, 0.0266], [0.0200, 0.0270, 0.0200, 0.0300], [0.0100, 0.0318, 0.0100, 0.0336], [0, 0.0335, 0, 0.0352]];
const fall = (x, z) => 0.45 * abs(x) - 0.60 * z - 0.0190, crest = (x, z) => { const t = fall(x, z); return 0.2424 - (t + Math.sqrt(t * t + 3.6e-5)) / 2; }, // the top falls to the front and outwards
   ARCH = [[0, 0.2075], [0.0300, 0.2072], [0.0360, 0.2060], [0.0420, 0.2030], [0.0480, 0.1990], [0.0540, 0.1930], [0.0600, 0.1860], [0.0660, 0.1810], [0.0720, 0.1790], [0.1000, 0.1790]], arch = x => { let i = 0; while (i < ARCH.length - 2 && ARCH[i + 1][0] < abs(x)) i++; return mixd(ARCH[i][1], ARCH[i + 1][1], (abs(x) - ARCH[i][0]) / (ARCH[i + 1][0] - ARCH[i][0])); };
function crown(b, hi) {
  const I = hi ? CROWN.map((_, i) => i) : [0, 4, 7, 10, 12, 14, 17, 20, 24], L = [...I.map(i => CROWN[i]), ...I.slice(1, -1).reverse().map(i => CROWN[i].map((v, k) => k % 2 ? v : -v))];
  const row = ([k, f]) => L.map(([x, z, X, Z]) => { const l = Math.hypot(X, Z + 0.0190) || 1, q = k < 0 ? [X + X / l * k, Z + (Z + 0.0190) / l * k] : k <= 1 ? [mixd(X, x, k), mixd(Z, z, k)] : (r => { const h = Math.hypot(x, z) || 1; return [mixd(x, x / h * 0.0322, r), mixd(z, z / h * 0.0322 - 0.0022, r)]; })(k - 1); return [q[0], f(q[0], q[1] + 0.0030), q[1] + 0.0030]; });
  const from = (e, w, up) => (x, z) => { const a = arch(x), t = crest(x, z), h = t - a; return up ? a + min(e, w * h) : t - min(e, w * h); }; // e above the lower edge or below the crease, but never more than the share w of the wall between them
  b.use(C.body); loft(b, (hi ? [[-0.0070, x => arch(x)], [-0.0028, from(0.0008, 0.05, true)], [-0.0006, from(0.0030, 0.17, true)], [0, from(0.0070, 0.36, true)], [0, from(1, 0.48, true)], ...[[0, 0.0064, 0.36], [0, 0.0034, 0.22], [0.134, 0.0017, 0.11], [0.5, 0.00045, 0.03]].map(([k, e, w]) => [k, from(e, w)]), [1, crest], [1.06, crest], [1.30, crest], [1.65, crest], [2, crest]] : [[0, x => arch(x)], [0, (x, z) => crest(x, z) - 0.0050], [1, crest], [2, crest]]).map(row));
  const n = L.length, m = I.length, w = row([hi ? -0.0070 : 0, x => arch(x)]), span = Math.ceil(m / 2); sheet(b, n - m + 2 > 0 ? 2 * span - 1 : 0, 3, (i, j) => { const k = i - span + 1, g = k < 0 ? -1 : 1, p = w[abs(k)], q = w[m - 1 - abs(k)]; return [g * mixd(p[0], q[0], j / 2), mixd(p[1], q[1], j / 2), mixd(p[2], q[2], j / 2)]; }, { flip: true });
}
const LOWER = [[0.1450, 0.0196, 0.0222], [0.1435, 0.0204, 0.0230], [0.1120, 0.0202, 0.0226], [0.0980, 0.0182, 0.0204], [0.0850, 0.0174, 0.0194], [0.0200, 0.0172, 0.0190], [-0.0160, 0.0170, 0.0190], [-0.0250, 0.0156, 0.0168], [-0.0305, 0.0118, 0.0120], [-0.0328, 0.0060, 0.0060]];
function fork(b, lod) {
  const hi = !lod; crown(b, hi); if (hi) turnedAt(b, [0, 0.2415, 0], [0, 1, 0], [[0, 0.0300], [0.0040, 0.0300]], 24, C.dark);
  both(g => {
    b.use(C.tube); pipe(b, [[g * LEG, 0.1860, -0.0163, 0.0134, 0.0134, 2], [g * LEG, 0.1300, -0.0171, 0.0134, 0.0134, 2]], hi ? 18 : 5, { caps: false }); b.use(C.body); pipe(b, (hi ? LOWER : [LOWER[1], LOWER[4], LOWER[8]]).map(([y, w, z]) => [g * LEG, y, -0.0190 + 0.0147 * max(y, 0), w, z, 2.7]), hi ? 20 : 6);
    if (!hi) { turnedAt(b, [g * 0.0835, ...AXLE], [g, 0, 0], [[0, 0.0110], [0.0110, 0.0080], [0.0120, 0]], 6, C.steel); return; }
    turnedAt(b, [g * 0.0670, crest(0.0670, -0.0140) - 0.0004, -0.0140], [g * 0.360, 0.800, -0.480], [[0, 0.0150], [0.0010, 0.0148], [0.0015, 0.0140], [0.0015, 0.0140], [0.0015, 0]], 24, C.body); turnedAt(b, [g * LEG, 0.1450, -0.0169], [0, 1, 0], [[0, 0.0192], [0.0024, 0.0186], [0.0048, 0.0170], [0.0056, 0.0140]], 18, C.dark);
    // tab for the brake behind the leg, washer, nut and thread of the axle
    plate(b, [[-0.0060, 0.0050, 0.002], [0.0180, 0.0060, 0.007], [0.0262, 0.0120, 0.007], [0.0280, 0.0365, 0.008], [0.0225, 0.0450, 0.006], [-0.0060, 0.0460, 0.002]], g * (LEG - 0.0030), 0.0130, C.body, { seg: 3, r: 0.0028 });
    turnedAt(b, [g * (LEG + 0.0165), ...AXLE], [g, 0, 0], [[0, 0.0155], [0.0022, 0.0152], [0.0028, 0.0142], [0.0028, 0.0142], [0.0034, 0.0120], [0.0052, 0.0118], [0.0052, 0.0100]], 16, C.steel); turnedAt(b, [g * (LEG + 0.0205), ...AXLE], [g, 0, 0], [[0, 0.0104], [0.0070, 0.0104], [0.0078, 0.0094], [0.0078, 0.0056], [0.0078, 0.0056], [0.0118, 0.0052], [0.0126, 0.0040], [0.0126, 0]], 6, C.steel);
  });
}
// Mudguard. Round the axle, angles from the top towards the back: [edge below: angle, radius; rim above: angle, radius]
const GUARD = [[-41.8, 0.1625, -42.3, 0.1650], [-38.5, 0.1600, -39.3, 0.1642], [-34.5, 0.1505, -34.8, 0.1640], [-29.5, 0.1325, -29.3, 0.1640], [-15.5, 0.1060, -23.3, 0.1642], [-6, 0.0965, -16.3, 0.1645], [8.7, 0.0780, -8.3, 0.1648], [26.7, 0.0600, -0.3, 0.1652], [51.7, 0.0500, 7.7, 0.1655], [84.7, 0.0480, 15.7, 0.1657], [90.7, 0.0580, 23.7, 0.1660], [80.7, 0.0720, 31.7, 0.1662], [67.7, 0.0820, 39.7, 0.1662], [62.2, 0.0960, 48.7, 0.1662], [62.7, 0.1100, 56.7, 0.1660], [66.7, 0.1260, 64.7, 0.1656], [72.2, 0.1380, 70.7, 0.1652], [76.7, 0.1500, 75.7, 0.1648], [79.2, 0.1590, 79.7, 0.1646]];
export function mudguard(b, lod) {
  const hi = !lod, G = hi ? GUARD : [[], [0, 2, 4, 6, 9, 13, 18], [0, 3, 5, 9, 13, 18], [0, 3, 9, 18]][lod].map(i => GUARD[i]), at = (a, r) => [AXLE[0] + r * cos(a * rad), AXLE[1] + r * sin(a * rad)], W = hi ? [[0.0374, null], [0.0372, -0.0170], [0.0342, -0.0050], [0.0255, 0.0008], [0.0110, 0.0030], [0, 0.0034]] : lod === 3 ? [[0.0372, null], [0, 0.0030]] : [[0.0372, null], [0.0330, -0.0040], [0, 0.0030]], H = [...W, ...W.slice(0, -1).reverse().map(([x, h]) => [-x, h])]; b.use(C.shell);
  sheet(b, H.length, G.length, (i, j) => { const [ia, ir, oa, or] = G[j], [x, h] = H[i]; return [x, ...(h === null ? at(ia, ir) : at(oa, max(or + h, ir + 0.0008 * min(i, H.length - 1 - i))))]; }); if (!hi) return;
  const E = GUARD.map(([a, r]) => at(a, r)), across = (a, r) => [0.0342, 0.0255, 0.0110, 0].map((x, k) => [x, ...at(a, r + [-0.0045, 0.0006, 0.0028, 0.0032][k])]), ends = [across(-42.3, 0.1650), across(79.7, 0.1646)]; both(g => rod(b, C.shell, E.map(p => [g * 0.0374, ...p]), 0.0013, 4)); for (const L of ends) rod(b, C.shell, [...L, ...L.slice(0, -1).reverse().map(([x, y, z]) => [-x, y, z])], 0.0013, 4);
  b.use(C.matt); pipe(b, [[0, 0.2100, -0.0100, 0.0125, 0.0100, 3.5], [0, 0.1900, -0.0110, 0.0110, 0.0085, 3.5], [0, 0.1700, -0.0120, 0.0160, 0.0120, 3.5]], 10, { caps: false }); rod(b, C.cable, [[-0.0140, 0.2050, 0.0180], [-0.0230, 0.1800, 0.0330], [-0.0410, 0.1450, 0.0350], [-0.0450, 0.0800, 0.0320], [-0.0430, 0.0250, 0.0150]], 0.0032, 7); both(g => turnedAt(b, [g * 0.0374, ...at(54.7, 0.1330)], [g, 0, 0], [[0, 0.0060], [0.0020, 0.0052], [0.0020, 0]], 9, C.matt));
}

// ---------------------------------------------------------------- stem
// Nearly round; the front shell meets the cover behind it in a seam on either side.
const oval = (p, y, e = 0) => [(RX + e) * sin(p), MID(y) - (DEEP(y) + e) * cos(p)], skin = { at: (a, y) => { const p = a / 0.0345, [x, z] = oval(p, y, 0.0005), n = [sin(p) / RX, -cos(p) / DEEP(y)], l = Math.hypot(...n); return [x, y, z, n[0] / l, 0, n[1] / l]; } }; // chart round the stem: a from the front to the right
const patch = (b, S, a0, a1, y0, y1, n = 1) => { const id = Array.from({ length: n + 1 }, (_, i) => [b.v(...S.at(mixd(a0, a1, i / n), y0)), b.v(...S.at(mixd(a0, a1, i / n), y1))]); for (let i = 0; i < n; i++) { face(b, id[i][0], id[i + 1][0], id[i + 1][1]); face(b, id[i][0], id[i + 1][1], id[i][1]); } };
const SEAM = [[0.4490, 65], [0.5275, 64], [0.5400, 67], [0.5710, 75], [0.6030, 82], [0.6350, 88], [0.6650, 90], [0.7450, 91], [0.8500, 91], [0.9380, 91]], seam = y => { let i = 0; while (i < SEAM.length - 2 && SEAM[i + 1][0] < y) i++; return mixd(SEAM[i][1], SEAM[i + 1][1], (y - SEAM[i][0]) / (SEAM[i + 1][0] - SEAM[i][0])) * rad; };
function stem(b, lod) {
  const hi = !lod, n = hi ? 38 : 10, ring = (y, e) => Array.from({ length: n }, (_, i) => { const [x, z] = oval(i / n * 2 * PI, y, e); return [x, y, z]; }); b.use(C.coat); loft(b, (hi ? [[0.4472, -0.0060], [0.4472, -0.0012], [0.4480, -0.0002], [0.4500, 0], [0.6900, 0], [0.9376, 0], [0.9380, -0.0010]] : [[0.4475, 0], [0.9450, 0]]).map(q => ring(...q)));
  b.use(C.band); both(g => patch(b, skin, g * 0.0190, g * 0.0400, 0.6000, 0.8500, hi ? 5 : 2)); if (!hi) return;
  const line = { at: (a, y) => { const [x, z] = oval(a / 0.0345, y, 0.0002), q = skin.at(a, y); return [x, y, z, q[3], 0, q[5]]; } }; b.use(C.dark); patch(b, line, -seam(0.5275) * 0.0345, seam(0.5275) * 0.0345, 0.5269, 0.5281, 24); turnedAt(b, [0, 0.9380, MID(0.938)], [0, 1, 0], [[-0.0006, RX - 0.0012], [0.0006, RX - 0.0012]], 34, C.dark);
  both(g => {
    rod(b, C.dark, SEAM.map(([y]) => { const [x, z] = oval(seam(y), y, -0.0002); return [g * x, y, z]; }), 0.0006, 4);
    for (const y of [0.4710, 0.5130, 0.5530, 0.6750, 0.8830]) { const p = 128 * rad, [x, z] = oval(p, y), q = skin.at(p * 0.0345, y); turnedAt(b, [g * x, y, z], [g * q[3], 0, q[5]], [[-0.0010, 0.0056], [0.0005, 0.0049], [0.0005, 0.0049], [0.0001, 0.0037], [0.0001, 0.0037], [0.0008, 0.0032], [0.0012, 0.0018], [0.0012, 0]], 11, C.coat, [C.coat, C.dark, C.dark, C.dark, C.steel, C.steel, C.steel]); }
    b.use(C.dark); const from = { at: (a, y) => lift(skin, 0.0006).at(g * 0.0295 - a, y) }; [...'7302'].forEach((k, i) => strokes(b, from, k, { a0: -0.0078, y0: 0.7920 - i * 0.0500, h: 0.0300, w: 0.0174, t: 0.0038, step: 0.0050 }));
  });
  // sticker with bars and lines on the cover, on the right
  b.use(C.note); patch(b, skin, 0.0565, 0.0720, 0.8035, 0.8555, 3); b.use(C.dark); const S = lift(skin, 0.0004); for (const [y, a] of [[0.8520, 0.0705], [0.8490, 0.0665], [0.8170, 0.0700], [0.8142, 0.0700], [0.8114, 0.0655]]) patch(b, S, 0.0580, a, y - 0.0007, y + 0.0007, 2); for (let i = 0; i < 13; i++) { const y = 0.8220 + i * 0.0018, w = [0.0003, 0.0006, 0.0004][i % 3]; patch(b, S, 0.0585, 0.0700, y - w, y + w, 2); }
}

export function scootBar(lod) { const t = new Buf(lod ? 1024 : 12288, lod ? 4096 : 36864), b = new Buf(lod ? 1024 : 12288, lod ? 4096 : 36864); fork(t, lod); mudguard(t, lod); stem(t, lod); head(t, lod); return b.add(t, [1, 0, 0, 0, 0, c, -d, 0, 0, d, c, 0.00275]); }
