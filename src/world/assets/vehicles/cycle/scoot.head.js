// Head of the e-scooter: neck, nose with the lamp and two wings moulded in one piece, the display in its raised case, the block with the code; grips, brake levers, throttle and bell.
// Upright frame as in scoot.bar.js: y along the steering axis from the height of the front axle, z behind it.
import { face, outline, pad, pipe, rod, sheet, turnedAt } from './tools.js';
import { flatFill, lift } from '../bus/mesh.js';
import { C } from './look.js';
import { beam, both, corner, loft, melt, moulded, oval, pierce, pw, seat, strike, trim } from './moulded.js';
const { PI, abs, cos, max, min, sin } = Math, rad = PI / 180;

const soft = t => { const k = max(0, min(1, t)); return k * k * (3 - 2 * k); };
export const RX = 0.0353, MID = y => 0.0039 + 0.0147 * (y - 0.45), DEEP = y => 0.0331 + 0.0033 * (y - 0.45); // the stem: half width, middle behind the steering axis, half depth
export const HAND = [0.1400, 0.9995, -0.0335], OUT = [0.9184, 0.0092, 0.3949]; // line of the right grip: where it leaves the wing, and its direction
export const LID = z => 1.0290 + 0.060 * (z + 0.0700), FRONT = (x, y) => -0.0965 + 4.5 * x * x - 0.55 * (min(y, 1) - 0.9860), SWEEP = x => x < 0.13 ? -0.0735 + 2.88 * x * x - 6.38 * x ** 3 : -0.0388 + 0.43 * (x - 0.13), RISE = x => 1.0080 - 0.060 * x + 0.19 * x * x - 0.0022 * soft((0.100 - x) / 0.070); // top of the display, front of the nose, middle of the wings
export const CASE = [[-0.0382, -0.0965, 0.0140], [0.0382, -0.0965, 0.0140], [0.0382, 0.0460, 0.0380], [-0.0382, 0.0460, 0.0380]];
export const body = (x, y, z) => {
  const X = abs(x), r = z > -0.0250 ? 0.0380 : 0.0140, neck = max(oval(X, z - MID(y), RX, DEEP(y), 2.1) + (y < 0.9385 ? 0.0004 : 0), y - 1);
  const nose = max(trim(corner(0.0080, (X - 0.0375 - 0.55 * (y - 0.9700)) * 0.876, 0.9690 + 14 * X * X - y, FRONT(X, y) - z), y - 1.0120, 0.0200), z + 0.0200, melt(z + 0.0440, X - 0.0320, 0.0140)), wings = trim(oval(y - RISE(X), z - SWEEP(X), 0.0225, 0.0250, 2.5), (X - 0.1331) * OUT[0] + (z + 0.0365) * OUT[2], 0.0015), collar = trim(trim(corner(0.0170, X - 0.0284, abs(y - 0.9888) - 0.0182), FRONT(X, y) + 0.0002 - z, 0.0060), z + 0.0550, 0.0100);
  const all = melt(melt(melt(melt(neck, nose, 0.0140), wings, 0.0180), collar, 0.0090), trim(trim(corner(r, X - 0.0382, abs(z + 0.02525) - 0.07125), y - LID(z) + 0.0035, 0.0020), 0.9966 - y, 0.0020), 0.0060);
  return max(all, -max(corner(r, X - 0.0346, abs(z + 0.02525) - 0.0676), LID(z) - 0.0036 - y)); // nothing rises above the floor of the display's case
};
const reach = (x, y) => strike(body, [x, y, -0.1500], [0, 0, 1])[2], SEAM = x => 1.0066 + 0.0014 * min(1, abs(x) / 0.0300); // front of the head at x, y; height of the seam between lid and lower shell

export function head(b, lod) {
  const hi = !lod, i0 = b.ni; b.use(C.coat); moulded(b, body, 0.1350, [0.9310, 1.0420], [-0.1080, 0.0540], hi ? 0.0045 : 0.0135);
  // rim of the display's case and its floor
  const up = (e, y) => outline(CASE, e, hi ? 9 : 2).map(([x, z]) => [x, LID(z) + y, z]); b.use(C.coat); loft(b, hi ? [up(-0.0003, -0.0070), up(-0.0003, -0.0030), up(0.0006, -0.0012), up(0.0024, -0.0002), up(0.0042, 0), up(0.0072, 0), up(0.0084, -0.0004), up(0.0090, -0.0018)] : [up(-0.0003, -0.0070), up(0, 0)], { caps: [false, true] });
  const N = [0, 0.9982, -0.0599], lid = { at: (x, z) => [x, LID(z) - (hi ? 0.0018 : 0), z, ...N] }; pad(b, lid, [[-0.0286, -0.0605, 0.0050], [0.0286, -0.0605, 0.0050], [0.0286, 0.0375, 0.0284], [-0.0286, 0.0375, 0.0284]], 0.0013, C.black, { seg: hi ? 8 : 1, r: 0.0006, face: C.screen });
  if (!hi) { b.use(C.beam); const q = [[-0.020, 0.9740], [0.020, 0.9740], [0.020, 1.0000], [-0.020, 1.0000]].map(([x, y]) => b.v(x, y, reach(0, y) - 0.0015, 0, 0, -1)); face(b, q[0], q[1], q[2]); face(b, q[0], q[2], q[3]); hands(b, lod); return; }
  const BED = y => -0.0885 - 0.60 * (y - 0.9885);
  // lamp: the shell turns inwards round an opening, at its bottom an oval lens over two mirrors
  const O = [[-0.0240, 0.9740, 0.0142], [0.0240, 0.9740, 0.0142], [0.0240, 1.0006, 0.0112], [-0.0240, 1.0006, 0.0112]], ring = e => outline(O, e, 8), rows = [[-0.0024, 0.0004], ...[0, 22, 45, 68, 90].map(a => [-0.0022 + 0.0034 * sin(a * rad), 0.0040 * (1 - cos(a * rad)) - 0.0002]), [0.0018, null]].map(([e, h]) => ring(e).map(([x, y], i) => { const [X, Y] = ring(-0.0022)[i]; return [x, y, h === null ? BED(y) : reach(X, Y) + h]; }));
  pierce(b, i0, ring(-0.0018), -0.0800); b.use(C.coat); sheet(b, rows[0].length, rows.length, (i, j) => rows[j][i], { wrapU: true, flip: true });
  const bed = { at: (x, y) => [x, y, BED(y), 0, -0.5145, -0.8575] }; b.use(C.dark); flatFill(b, bed, [ring(0.0018).map(p => [p[0], p[1], 0])], 9, 9); pad(b, bed, [[-0.0210, 0.9750, 0.0120], [0.0210, 0.9750, 0.0120], [0.0210, 0.9994, 0.0120], [-0.0210, 0.9994, 0.0120]], 0.0050, C.clearD, { seg: 8, r: 0.0047 });
  b.use(C.beam); both(g => { const id = Array.from({ length: 16 }, (_, i) => { const a = i / 16 * 2 * PI; return b.v(...lift(bed, 0.0054).at(g * 0.0092 + 0.0070 * cos(a), 0.9872 + 0.0088 * sin(a))); }); for (let i = 1; i < 15; i++) face(b, id[0], id[i], id[i + 1]); });
  // seam between lid and lower shell, screw holes in front, on the neck and on top of the wings
  rod(b, C.dark, Array.from({ length: 33 }, (_, i) => { const x = -0.1410 + i / 32 * 0.2820; return [x, SEAM(x), reach(x, SEAM(x)) - 0.0001]; }), 0.0007, 4); b.use(C.dark); both(g => rod(b, C.dark, [0.9385, 0.9470, 0.9560, 0.9660].map(y => strike(body, [g * 0.12, y, MID(y)], [-g, 0, 0]).slice(0, 3)), 0.0006, 4));
  { const n = 44; sheet(b, 5, n + 1, (i, j) => { const a = (62 + j / n * 236) * rad, y = 0.9950 + (i - 2) * 0.0030 * min(1, 0.35 + 0.65 * Math.sqrt(min(j, n - j) / 3)), h = strike(body, [0.055 * sin(a), y, MID(y) - 0.055 * cos(a)], [-sin(a), 0, cos(a)]), o = i % 4 ? 0.0011 : -0.0004; return [h[0] + h[3] * o, y + h[4] * o, h[2] + h[5] * o]; }, { flip: true }); }
  const hole = ([x, y, z, u, v, w], r, m = C.dark) => turnedAt(b, [x, y, z], [u, v, w], [[-0.0012, r * 1.10], [0.0005, r], [0.0005, r], [0.0001, r * 0.72], [0.0001, 0]], 12, m, [C.coat, C.dark, C.dark, C.dark]);
  both(g => { hole(strike(body, [g * 0.0430, 0.9870, -0.15], [0, 0, 1]), 0.0052); hole(seat(body, [g * 0.0371, 0.9813, -0.0752]), 0.0021); hole(seat(body, [g * 0.0310, 0.9823, -0.0235]), 0.0044); hole(strike(body, [g * 0.1120, 1.08, -0.0500], [0, -1, 0]), 0.0048); });
  // block with the code that riders scan, held by four screws
  pad(b, lift(lid, -0.0040), [[-0.0182, -0.0985, 0.0040], [0.0182, -0.0985, 0.0040], [0.0182, -0.0645, 0.0040], [-0.0182, -0.0645, 0.0040]], 0.0086, C.clear, { seg: 3, r: 0.0014, face: C.note }); b.use(C.dark); const Q = lift(lid, 0.0049), cell = 0.0013, dot = (i, j, w = 1, h = 1) => { const x0 = -0.0085 + i * cell, z0 = -0.0905 + j * cell, id = [[x0, z0], [x0 + w * cell, z0], [x0 + w * cell, z0 + h * cell], [x0, z0 + h * cell]].map(([x, z]) => b.v(...Q.at(x, z))); face(b, id[0], id[1], id[2]); face(b, id[0], id[2], id[3]); };
  for (const [i, j] of [[0, 0], [9, 0], [0, 9]]) { dot(i, j, 4, 0.8); dot(i, j + 3.2, 4, 0.8); dot(i, j + 0.8, 0.8, 2.4); dot(i + 3.2, j + 0.8, 0.8, 2.4); dot(i + 1.4, j + 1.4, 1.2, 1.2); } let r = 7; for (let j = 0; j < 13; j++) for (let i = 0; i < 13; i++) { r = (r * 16807) % 2147483647; if (i < 5 && j < 5 || i > 7 && j < 5 || i < 5 && j > 7) continue; if (r % 100 < 44) dot(i, j); }
  for (const x of [-0.0132, 0.0132]) for (const z of [-0.0935, -0.0695]) turnedAt(b, lift(lid, 0.0046).at(x, z).slice(0, 3), N, [[0, 0.0027], [0.0010, 0.0025], [0.0016, 0.0013], [0.0016, 0.0013], [0.0008, 0.0010], [0.0008, 0]], 9, C.steel, [C.steel, C.steel, C.steel, C.dark, C.dark]);
  hands(b, lod);
}

// Rings along the line of a grip, [how far out, radius]: clamp of the lever and sleeve; then the rubber with its collar
const SLEEVE = [[-0.0084, 0.0200], [-0.0084, 0.0240], [-0.0072, 0.0248], [-0.0020, 0.0246], [-0.0012, 0.0234], [0.0086, 0.0234], [0.0097, 0.0226], [0.0097, 0.0206], [0.0097, 0.0206], [0.0145, 0.0206], [0.0145, 0.0206], [0.0145, 0.0216], [0.0155, 0.0224], [0.0425, 0.0224], [0.0438, 0.0216], [0.0438, 0.0204], [0.0438, 0.0204], [0.0454, 0.0204], [0.0454, 0.0204], [0.0454, 0.0221], [0.0460, 0.0223], [0.0482, 0.0223], [0.0488, 0.0221], [0.0488, 0.0196], [0.0488, 0.0196], [0.0530, 0.0196]];
const GRIP = [[0.0526, 0.0196], [0.0530, 0.0218], [0.0548, 0.0231], [0.0588, 0.0234], [0.0624, 0.0228], [0.0664, 0.0208], [0.0712, 0.0192], [0.0780, 0.0183], [0.1200, 0.0179], [0.1640, 0.0180], [0.1728, 0.0177], [0.1768, 0.0165], [0.1787, 0.0143], [0.1791, 0.0120], [0.1791, 0.0030], [0.1791, 0.0030], [0.1765, 0.0026], [0.1765, 0]];
// Holder from the clamp down to the pivot, and the lever itself: [x, y, z, half height, half depth]
export const HOLDER = [[0.1092, 0.9670, -0.0740, 0.0115, 0.0080], [0.1108, 0.9670, -0.0740, 0.0145, 0.0112], [0.1200, 0.9670, -0.0735, 0.0148, 0.0118], [0.1300, 0.9675, -0.0712, 0.0142, 0.0122], [0.1400, 0.9705, -0.0655, 0.0130, 0.0135], [0.1480, 0.9760, -0.0575, 0.0125, 0.0150], [0.1560, 0.9830, -0.0485, 0.0120, 0.0150], [0.1620, 0.9880, -0.0430, 0.0100, 0.0130]];
export const LEVER = [[0.1120, 0.9620, -0.0700, 0.0050, 0.0050], [0.1160, 0.9605, -0.0725, 0.0088, 0.0068], [0.1240, 0.9575, -0.0765, 0.0094, 0.0066], [0.1345, 0.9558, -0.0795, 0.0094, 0.0060], [0.1445, 0.9560, -0.0790, 0.0094, 0.0056], [0.1585, 0.9585, -0.0755, 0.0092, 0.0050], [0.1765, 0.9620, -0.0690, 0.0090, 0.0046], [0.1950, 0.9630, -0.0620, 0.0088, 0.0045], [0.2150, 0.9608, -0.0545, 0.0084, 0.0045], [0.2350, 0.9570, -0.0475, 0.0080, 0.0045], [0.2520, 0.9533, -0.0415, 0.0076, 0.0048], [0.2640, 0.9507, -0.0375, 0.0078, 0.0054], [0.2710, 0.9495, -0.0352, 0.0080, 0.0060], [0.2750, 0.9490, -0.0340, 0.0070, 0.0050], [0.2770, 0.9488, -0.0334, 0.0035, 0.0030]];
function hands(b, lod) {
  const hi = !lod; both(g => {
    const p = [g * HAND[0], HAND[1], HAND[2]], u = [g * OUT[0], OUT[1], OUT[2]], e = [-g * OUT[2], 0, OUT[0]], at = (t, r = 0, a = 0) => p.map((v, i) => v + u[i] * t + e[i] * r * cos(a * rad) + (i === 1 ? r * sin(a * rad) : 0)), side = L => L.map(([x, ...r]) => [g * x, ...r]); // at: t along the grip, r out of it, a from the rider's side upwards
    if (!hi) { turnedAt(b, p, u, [[-0.0140, 0.0228], [0.0600, 0.0230], [0.0720, 0.0188], [0.1760, 0.0176], [0.1791, 0]], 6, C.grip); b.use(C.matt); beam(b, side([HOLDER[1], HOLDER[4], HOLDER[7]]), 4); beam(b, side([LEVER[3], LEVER[7], LEVER[13]]), 4); return; }
    turnedAt(b, p, u, SLEEVE, 26, C.matt); turnedAt(b, p, u, GRIP, 26, C.grip, GRIP.map((_, i) => i > 14 ? C.dark : C.grip)); b.use(C.matt); beam(b, side(HOLDER), 20, 4.6); for (const [a, z] of [[-0.0066, 0.0080], [0.0180, 0.0330]]) pipe(b, [[...at(a, 0.0222, 90), 0.0060, 0.0030, 4], [...at(z, 0.0222, 90), 0.0060, 0.0030, 4]], 12); turnedAt(b, at(-0.0020, 0.0225, -8), at(0, 1, -8).map((v, i) => v - p[i]), [[0, 0.0050], [0.0026, 0.0048], [0.0032, 0.0040], [0.0032, 0.0026], [0.0032, 0.0026], [0.0010, 0.0022], [0.0010, 0]], 11, C.steel, [C.steel, C.steel, C.steel, C.steel, C.dark, C.dark]);
    b.use(C.black); beam(b, side(LEVER), 14, 2.7); turnedAt(b, [g * 0.1250, 0.9660, -0.0800], [0, 1, 0], [[-0.0176, 0.0034], [-0.0164, 0.0040], [0.0156, 0.0040], [0.0162, 0.0034], [0.0162, 0]], 10, C.matt); // pivot
    const hoop = L => loft(b, L, { caps: [true, true] }); b.use(C.black); if (g > 0) { // throttle under the right thumb: a flap that hangs out of the sleeve on the rider's side, a pale mark above it
      hoop([[42, 0.0200, 0.0095], [24, 0.0246, 0.0100], [4, 0.0276, 0.0102], [-16, 0.0304, 0.0098], [-30, 0.0330, 0.0086], [-33, 0.0337, 0.0060]].map(([a, r, w]) => Array.from({ length: 14 }, (_, i) => { const k = i / 14 * 2 * PI; return at(0.0290 + pw(cos(k), 4) * w, r + pw(sin(k), 3) * 0.0023, a); }))); b.use(C.note); const id = Array.from({ length: 6 }, (_, i) => [0.0190, 0.0390].map(t => { const a = 33 + i * 8, q = at(t, 0.0227, a), n = at(0, 1, a).map((v, k) => v - p[k]); return b.v(...q, ...n); })); for (let i = 0; i < 5; i++) { face(b, id[i][0], id[i + 1][0], id[i + 1][1]); face(b, id[i][0], id[i + 1][1], id[i][1]); }
    } else hoop([[0.0405, 0], [0.0398, 1], [0.0172, 1], [0.0165, 0]].map(([t, w]) => Array.from({ length: 44 }, (_, i) => at(t, w ? (i % 2 ? 0.0276 : 0.0256) : 0.0232, i / 44 * 360)))); // bell on the left: a ring with teeth that is turned
  });
}
