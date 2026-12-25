// Shared e-scooter as it stands on the city's sidewalks: hollow neck with the battery in its back, low deck with a rubber mat, big wheel in front, small one under a hood. The company is invented: Plover.
// Written from the front axle: y up from the ground, z towards the back; moved to the middle between the wheels at the end.
import { Buf, box, face, loop, mixd, pad, pipe, plate, sheet, shift, tube, turnedAt } from './tools.js';
import { flatFill, lift, ring } from '../bus/mesh.js';
import { deck } from '../work/tools.js';
import { C } from './look.js';
import { rearWheel } from './cast.js';
import { loft } from './moulded.js';
import { strokes } from './strokes.js';
const { PI, cos, sin, hypot } = Math;

export const BASE = 1.018, Z0 = -BASE / 2, BACK = [0.1296, BASE], TILT = 14.14 * PI / 180, FOOT = [0.159, 0.01695]; // the steering axis leans back by TILT and passes FOOT = [y, z]
const c = cos(TILT), d = sin(TILT), ax = (s, u = 0, x = 0) => [x, FOOT[0] + s * c - u * d, FOOT[1] + s * d + u * c], UP = [0, c, d], AHEAD = [0, d, -c]; // s along the axis, u behind it
export const top = z => mixd(0.1510, 0.1365, (z - 0.43) / 0.445); // upper edge of the deck: a little lower at the back

const sym = H => [...H, ...H.slice().reverse().map(([x, y]) => [-x, y])]; // the left half to a right one

// ---------------------------------------------------------------- the neck: [rear edge y, z, front edge y, z, half width, cut corner in front]
export const NECK = [[0.1515, 0.432, 0.1275, 0.432, 0.0775, 0.003], [0.1560, 0.408, 0.1270, 0.404, 0.0705, 0.004], [0.1640, 0.389, 0.1268, 0.362, 0.0645, 0.007], [0.1760, 0.370, 0.1268, 0.320, 0.0605, 0.011], [0.1960, 0.3525, 0.1270, 0.290, 0.0580, 0.016], [0.2080, 0.3460, 0.1285, 0.2665, 0.0570, 0.018], [0.2300, 0.3340, 0.1480, 0.2530, 0.0558, 0.019], [0.2750, 0.3105, 0.1870, 0.2300, 0.0530, 0.020], [0.3550, 0.2685, 0.2650, 0.1850, 0.0485, 0.020], [0.4270, 0.2290, 0.3350, 0.1480, 0.0440, 0.019], [0.5000, 0.1890, 0.3950, 0.1160, 0.0390, 0.016], [0.5450, 0.1640, 0.4280, 0.1010, 0.0350, 0.012], [0.5860, 0.1415, 0.4500, 0.1000, 0.0310, 0.008]];
export const neckRing = ([ry, rz, fy, fz, w, k], hi) => { const D = hypot(fy - ry, fz - rz), at = q => [mixd(ry, fy, q / D), mixd(rz, fz, q / D)], f = w - k * 1.15, r = Math.min(0.0085, D * 0.3), H = hi ? [[w - r - 0.004, 0], [w - r, 0], [w - r * 0.42, r * 0.18], [w - r * 0.10, r * 0.55], [w, r], [w, r + 0.003], [w, D - k - 0.003], [w, D - k], [w - k * 0.14, D - k * 0.80], [f + k * 0.14, D - k * 0.12], [f - 0.002, D], [f - 0.005, D]] : [[w - 0.003, 0], [w, 0.004], [w, D - k], [f, D]]; return sym(H).map(([x, q]) => { const [y, z] = at(q); return [x, y, z]; }); };
// half width of the neck where [y, z] lies on its side
const wide = (y, z) => { let o = 1e9, w = 0.05; for (let i = 0; i < NECK.length - 1; i++) for (let k = 0; k < 8; k++) { const t = k / 8, n = NECK[i].map((v, j) => mixd(v, NECK[i + 1][j], t)), e = [n[2] - n[0], n[3] - n[1]], l = hypot(...e), a = Math.abs((y - n[0]) * e[1] - (z - n[1]) * e[0]) / l; if (a < o) { o = a; w = n[4]; } } return w; };
const E = [0.874, -0.486], N = [0.486, 0.874], BED = [0.1705, 0.3714], bed = { at: (a, x) => [x, BED[0] + E[0] * a, BED[1] + E[1] * a, 0, N[0], N[1]] };
export const on = (a, h, x = 0) => [x, BED[0] + E[0] * a + N[0] * h, BED[1] + E[1] * a + N[1] * h]; // the back of the neck: a upwards along it, h out of it

function neck(b, lod) {
  const hi = !lod; b.use(C.body); loft(b, (hi ? NECK : NECK.filter((_, i) => [0, 2, 5, 8, 12].includes(i))).map(n => neckRing(n, hi)), { caps: [true, true] });
  if (!hi) { b.use(C.dark); pad(b, bed, [[0, -0.040, 0.01], [0.322, -0.040, 0.03], [0.322, 0.040, 0.03], [0, 0.040, 0.01]], 0.006, C.dark, { seg: 1, r: 0.002 }); b.use(C.cell); loft(b, [[0.004, 0.017], [0.222, 0.0530], [0.262, 0.014]].map(([a, h]) => [[0.0285, 0], [0.0285, h * 0.7], [0.020, h], [-0.020, h], [-0.0285, h * 0.7], [-0.0285, 0]].map(([x, q]) => on(a, q, x))), { caps: [true, true] }); return; }
  // rubber rim of the opening, dark gap, the battery with its handle, the cup it stands in
  const O = [[-0.004, -0.0415, 0.014], [0.3220, -0.0415, 0.0400], [0.3220, 0.0415, 0.0400], [-0.004, 0.0415, 0.014]]; ring(b, bed, O, [[0, -0.003, -1, 0.1, C.dark, 128], [0.0008, 0.0060, -0.85, 0.5, C.dark, 128], [0.0030, 0.0085, -0.1, 1, C.dark, 150], [0.0050, 0.0085, 0.1, 1, C.dark, 150], [0.0072, 0.0060, 0.85, 0.5, C.dark, 128], [0.0080, 0.0015, 1, 0.1, C.dark, 90]], 8); b.use(C.dark, 60); flatFill(b, lift(bed, 0.0015), [loop(O, 0.0080, 8)], 9, 9);
  const cell = ([a, h, w = 0.0285, q = 0.010]) => { const r = Math.min(q, h * 0.55), l = h - r; return sym([[w, -0.001], [w, l * 0.35], [w, l * 0.85], [w, l], [w - r * 0.12, h - r * 0.50], [w - r * 0.50, h - r * 0.12], [w - r, h], [w - r - 0.003, h]]).map(([x, q]) => on(a, q, x)); }; b.use(C.cell); loft(b, [[0.0040, 0.0165, 0.0275], [0.0060, 0.0180], [0.0950, 0.0300], [0.1600, 0.0415], [0.2150, 0.0525], [0.2240, 0.0535, 0.0283], [0.2310, 0.0510, 0.0275], [0.2440, 0.0350, 0.0270], [0.2600, 0.0150, 0.0262, 0.008], [0.2620, 0.0120, 0.0240, 0.006]].map(cell), { caps: [true, true] });
  pipe(b, [[...on(0.2100, 0.0470), 0.0105, 0.0060, 4], [...on(0.2300, 0.0550), 0.0110, 0.0052, 4], [...on(0.2480, 0.0580), 0.0112, 0.0050, 4], [...on(0.2700, 0.0580), 0.0112, 0.0050, 4], [...on(0.2850, 0.0525), 0.0112, 0.0050, 4], [...on(0.2950, 0.0390), 0.0110, 0.0050, 4], [...on(0.3000, 0.0100), 0.0105, 0.0050, 4]], 14, { caps: false }); for (const x of [-0.0195, 0.0195]) turnedAt(b, on(0.2050, 0.0500, x), [0, 0.40, 0.92], [[0, 0.0036], [0.0014, 0.0033], [0.0014, 0.0033], [0.0014, 0]], 7, C.steel);
  b.use(C.cell, 118); loft(b, [[-0.0170, 0.0050, 0.031], [-0.0160, 0.0120, 0.036], [-0.0010, 0.0150, 0.0372], [0.0080, 0.0150, 0.0372], [0.0092, 0.0130, 0.0365]].map(([a, h, w]) => cell([a, h, w, Math.min(0.008, h * 0.6)])), { caps: [true, true] });
  // white stop knob in front, sticker with bars
  turnedAt(b, [0, 0.3620, 0.1310], [0, 0.56, -0.83], [[-0.012, 0.0080], [-0.006, 0.0088], [0, 0.0116], [0.005, 0.0106], [0.0088, 0.0076], [0.0108, 0.0036], [0.0112, 0]], 14, C.body);
  b.use(C.note); { const q = [[0.350, -0.0100], [0.394, -0.0100], [0.394, 0.0100], [0.350, 0.0100]].map(([a, x]) => b.v(...on(a, 0.0008, x), 0, ...N)); face(b, q[0], q[1], q[2]); face(b, q[0], q[2], q[3]); b.use(C.dark); for (let i = 0; i < 13; i++) { const a = 0.354 + i * 0.0029, w = [0.0004, 0.0009, 0.0006][i * 7 % 3], r = [[a - w, -0.0075], [a + w, -0.0075], [a + w, 0.0050], [a - w, 0.0050]].map(([s, x]) => b.v(...on(s, 0.0012, x), 0, ...N)); face(b, r[0], r[1], r[2]); face(b, r[0], r[2], r[3]); } }
}

// ---------------------------------------------------------------- deck, arms, hood
function floor(b, lod) {
  const hi = !lod, sec = (z, lo, w = 0.0780) => { const h = top(z), r = 0.0060, H = hi ? [[0.0640, h], [w - r - 0.002, h], [w - r, h], [w - r * 0.3, h - r * 0.3], [w, h - r], [w, h - r - 0.003], [w, lo + 0.009], [w, lo + 0.006], [w - 0.002, lo + 0.002], [w - 0.006, lo], [w - 0.010, lo]] : [[w - 0.003, h], [w, h - 0.004], [w, lo + 0.003], [w - 0.004, lo]]; return sym(H).map(([x, y]) => [x, y, z]); };
  b.use(C.body); loft(b, [[0.8740, 0.0945], [0.8720, 0.0935], ...(hi ? [[0.7600, 0.0965], [0.6200, 0.1003]] : []), [0.4900, 0.1040], [0.4700, 0.1080], [0.4500, 0.1165], [0.4270, 0.1275]].map(([z, lo]) => sec(z, lo)), { caps: [true, true] });
  const M = [[-0.0630, 0.4320, 0.006], [0.0630, 0.4320, 0.006], [0.0630, 0.8650, 0.004], [-0.0630, 0.8650, 0.004]], S = deck((x, z) => top(z)); pad(b, S, M, hi ? 0.0016 : 0.0010, C.mat, { seg: hi ? 2 : 1, r: 0.0008 });
  if (hi) { b.use(C.matTop); const p = 0.0180, q = 0.0156; for (let j = 0; j < 27; j++) for (let i = 0; i < 13; i++) { const o = (i + j) % 2, x = (i - 6) * p / 2, z = 0.4360 + j * q, k = 0.86, t = o ? [[0, 0.5], [-1, -0.5], [1, -0.5]] : [[0, -0.5], [1, 0.5], [-1, 0.5]], cz = o ? -1 / 6 : 1 / 6, id = t.map(([u, v]) => { const X = x + u * p / 2 * k, Z = z + q / 2 + (cz + (v - cz) * k) * q; return b.v(X, top(Z) + 0.0024, Z, u * 0.12, 1, (v - cz) * 0.16); }); face(b, id[0], id[1], id[2]); } }
  const ARM = [[0.8730, 0.0940, 0.003], [0.9350, 0.1000, 0.030], [0.9950, 0.1115, 0.008], [1.0400, 0.1120, 0.008], [1.0640, 0.1220, 0.008], [1.0960, 0.1300, 0.012], [1.1080, 0.1460, 0.012], [1.0880, 0.1665, 0.012], [1.0400, 0.1650, 0.030], [0.9410, 0.1520, 0.040], [0.8730, top(0.873), 0.003]];
  for (const g of [-1, 1]) {
    plate(b, hi ? ARM : ARM.filter((_, i) => i !== 1 && i !== 9), g * 0.0735, 0.0150, C.body, { seg: hi ? 3 : 1, r: hi ? 0.0030 : 0.0005 }); if (!hi) { turnedAt(b, [g * 0.0810, ...BACK], [g, 0, 0], [[0.0005, 0.0130], [0.0010, 0]], 7, C.matt); continue; }
    turnedAt(b, [g * 0.0800, ...BACK], [g, 0, 0], [[0, 0.0220], [0.0040, 0.0212], [0.0052, 0.0200], [0.0052, 0.0165], [0.0052, 0.0165], [0.0012, 0.0155], [0.0012, 0.0155], [0.0012, 0.0098], [0.0012, 0.0098], [0.0058, 0.0094], [0.0064, 0.0084], [0.0064, 0.0052], [0.0064, 0.0052], [0.0030, 0.0046], [0.0030, 0]], 20, C.body, [C.body, C.body, C.body, C.body, C.body, C.dark, C.dark, C.dark, C.steel, C.steel, C.steel, C.steel, C.dark, C.dark, C.dark]);
    turnedAt(b, [g * 0.0806, 0.1455, 1.0905], [g, 0, 0], [[0.0001, 0.0066], [0.0008, 0.0060], [0.0008, 0.0060], [0.0009, 0]], 10, C.dark); turnedAt(b, [g * 0.0776, 0.1160, 0.8590], [g, 0, 0], [[0, 0.0062], [0.0018, 0.0056], [0.0018, 0.0056], [0.0018, 0.0026], [0.0004, 0.0024], [0.0004, 0]], 9, C.body); b.use(C.body, 88); box(b, g * 0.0777, 0.1155, 0.8745, 0.0010, 0.0380, 0.0016);
  }
}
// The hood is a cover round the wheel, and out of its back grows a narrow box with the lamp. Its middle line from the deck over the top and down behind: [height, z, half width of the flat top]
const HOOD = [[0.1500, 0.8505, 0.0460], [0.1570, 0.8545, 0.0455], [0.1680, 0.8630, 0.0450], [0.1870, 0.8800, 0.0440], [0.2110, 0.8975, 0.0425], [0.2360, 0.9180, 0.0405], [0.2490, 0.9310, 0.0393], [0.2610, 0.9465, 0.0380], [0.2740, 0.9720, 0.0358], [0.2815, 1.0050, 0.0342], [0.2845, 1.0400, 0.0330], [0.2855, 1.0800, 0.0325], [0.2855, 1.1150, 0.0325], [0.2852, 1.1400, 0.0325], [0.2835, 1.1455, 0.0325], [0.2790, 1.1475, 0.0325], [0.2600, 1.1490, 0.0335], [0.2200, 1.1520, 0.0385], [0.1800, 1.1550, 0.0455], [0.1500, 1.1575, 0.0500], [0.1440, 1.1575, 0.0500]];
const RIDGE = [[0.2690, 1.0450], [0.2550, 1.0750], [0.2350, 1.1010], [0.2130, 1.1215], [0.2000, 1.1300], [0.1900, 1.1355], [0.1800, 1.1405], [0.1700, 1.1450], [0.1600, 1.1490], [0.1480, 1.1530], [0.1440, 1.1535]], FLARE = [0.0775, 0.0765, 0.0745, 0.0708, 0.0678, 0.0658, 0.0648, 0.0642, 0.0636, 0.0630]; // shoulder of the wheel cover beside the box, from the eleventh line on; before that it is the edge of the middle itself
export const hoodLine = (j, hi) => { // half a line across, from the lower edge of the side to the middle
  const [y, z, t] = HOOD[j], into = (a, b, r) => { const p = BACK[0] - a, q = BACK[1] - b, l = hypot(p, q); return [a + p / l * r, b + q / l * r]; }, f = FLARE[j] ?? 0.0622, r = j < 10 ? into(y, z, [0.0060, 0.0080, 0.0110][j - 7] ?? 0.0050) : RIDGE[j - 10], o = into(...r, 0.0105), k = [0, 0, 0, 0, 0, 0, 0, 0, 0, 0.25, 0.6][j] ?? 1, low = Math.min([0.1480, 0.1450, 0.1430, 0.1430][j] ?? [0.1380, 0.1420, 0.1435][j - 18] ?? 0.1350, o[0]), bow = 0.0080 * ([1, 1, 1, 1, 0.8, 0.5, 0.3, 0.3][j - 13] ?? 0), T = into(y, z, 0.0010 + 0.0018 * k), e = [t, T[0], T[1] - bow], R = [f - 0.0078, ...r], m = (p, q, s) => [mixd(p[0], q[0], s), mixd(p[1], q[1], s), mixd(p[2], q[2], s)], hollow = (f, g) => { const a = m(e, R, f), h = m(e, R, g[1]); return m(a, [mixd(e[0], R[0], g[0]), h[1], h[2]], k); };
  const s = into(...r, 0.0035), out = into(y, z, -0.0010); return hi ? [[f, low, o[1]], [f + 0.0014, mixd(low, o[0], 0.5), o[1]], [f, ...o], [f - 0.0026, ...s], R, hollow(0.70, [0.32, 0.82]), hollow(0.35, [0.06, 0.42]), e, [t - 0.0045, y, z - bow * 0.75], [0.0180, y, z - bow * 0.30], [0, ...out]] : [[f, low, o[1]], [f, ...o], R, e, [0, y, z]];
};
function hood(b, lod) {
  const hi = !lod; b.use(C.shell); loft(b, (hi ? HOOD.map((_, j) => j) : [0, 3, 6, 9, 13, 15, 20]).map(j => { const h = hoodLine(j, hi); return [...h, ...h.slice(0, -1).reverse().map(([x, y, z]) => [-x, y, z])]; }));
  // lamp in the back: a strip under the edge of the roof, a block below it; two screws
  const back = { at: (x, y) => { const n = [15.2 * x, 0.074, 0.997], l = hypot(...n); return [x, y, 1.1477 + (0.2790 - y) * 0.074 - 7.6 * x * x, n[0] / l, n[1] / l, n[2] / l]; } }; if (lod) { b.use(C.tail); for (const [w, y0, y1] of [[0.0255, 0.2665, 0.2785], [0.0140, 0.2160, 0.2600]]) { const q = [[-w, y0], [w, y0], [w, y1], [-w, y1]].map(p => b.v(...lift(back, 0.0020).at(...p))); face(b, q[0], q[1], q[2]); face(b, q[0], q[2], q[3]); } return; }
  const slab = (S, w, y0, y1, r, h, m, more) => { const n = w > 0.02 ? 8 : 1, row = (s, y) => Array.from({ length: n + 1 }, (_, i) => [mixd(-s * w, s * w, i / n), y, i % n ? 0 : r]); pad(b, S, [...row(1, y0), ...row(-1, y1)], h, m, more); };
  slab(back, 0.0275, 0.2645, 0.2805, 0.004, 0.0012, C.black, { r: 0.0008 }); slab(lift(back, 0.0010), 0.0255, 0.2665, 0.2785, 0.0025, 0.0016, C.ruby, { r: 0.0009, face: C.tail }); slab(back, 0.0162, 0.2138, 0.2622, 0.006, 0.0020, C.black, { r: 0.0012 }); slab(lift(back, 0.0018), 0.0140, 0.2160, 0.2600, 0.0045, 0.0048, C.ruby, { r: 0.0022, face: C.tail });
  for (const g of [-1, 1]) { turnedAt(b, back.at(g * 0.0110, 0.1680).slice(0, 3), [0, 0.07, 0.99], [[0.0002, 0.0036], [0.0005, 0]], 8, C.dark); turnedAt(b, [g * 0.0400, 0.1660, 0.8612], [0, 0.28, -0.96], [[-0.0010, 0.0072], [0.0014, 0.0060], [0.0014, 0.0060], [0.0004, 0]], 10, C.dark); }
}

// ---------------------------------------------------------------- head tube with its reflectors, bracket of the stand
// Housing of the reflectors: [how far behind the axis, half width, upper edge, lower edge, squareness above, below]
const NIB = [[-0.0060, 0.0322, 0.4300, 0.3740, 4, 3], [-0.0200, 0.0336, 0.4306, 0.3640, 4, 2.4], [-0.0330, 0.0338, 0.4300, 0.3530, 4, 1.8], [-0.0390, 0.0320, 0.4280, 0.3585, 3.6, 1.9], [-0.0440, 0.0280, 0.4210, 0.3650, 2.8, 2.1], [-0.0465, 0.0258, 0.4183, 0.3667, 2.1, 2], [-0.0475, 0.0246, 0.4171, 0.3679, 2, 2]];
function head(b, lod) {
  const hi = !lod; turnedAt(b, ax(0), UP, hi ? [[0.2440, 0.0240], [0.2440, 0.0310], [0.2455, 0.0318], [0.4280, 0.0318], [0.4290, 0.0326], [0.4435, 0.0326], [0.4445, 0.0318], [0.4445, 0.0240]] : [[0.2430, 0.0318], [0.4445, 0.0318]], hi ? 28 : 8, C.body); if (hi) turnedAt(b, ax(0), UP, [[0.4440, 0.0295], [0.4475, 0.0295]], 20, C.dark);
  const n = hi ? 26 : 8, e = (v, k) => Math.sign(v) * Math.abs(v) ** (2 / k); b.use(C.body); loft(b, (hi ? NIB : [NIB[0], NIB[2], NIB[6]]).map(([u, w, t, l, p, q]) => Array.from({ length: n }, (_, i) => { const a = i / n * 2 * PI, k = cos(a) > 0 ? p : q, m = 0.3925, x = w * e(sin(a), k), s = m + (cos(a) > 0 ? t - m : m - l) * e(cos(a), k); return ax(s, u, x); })));
  turnedAt(b, ax(0.3925, -0.0470), AHEAD, hi ? [[0, 0.0240], [0.0058, 0.0240], [0.0068, 0.0230], [0.0068, 0.0212], [0.0068, 0.0212], [0.0074, 0.0200], [0.0088, 0.0120], [0.0092, 0]] : [[0.0010, 0.0230], [0.0070, 0.0180], [0.0076, 0]], hi ? 26 : 8, C.clear, hi ? [C.matt, C.matt, C.matt, C.matt, C.clear, C.clear, C.clear, C.clear] : null);
  for (const g of [-1, 1]) {
    const S = { at: (a, s) => [...ax(s, -0.0245 - g * a, g * (0.0334 + Math.min(0, (s - 0.3850) * 0.08))), g, 0, 0] }, Q = (k, r) => [[-0.0108, 0.3812, r], [0.0108, 0.3812, r], [0.0140, 0.4178, r], [-0.0140, 0.4178, r]].map(([a, s, t]) => [a * k, 0.3995 + (s - 0.3995) * k, t]);
    if (hi) { pad(b, S, Q(1.12, 0.0048), 0.0030, C.body, { r: 0.0014, seg: 3 }); pad(b, lift(S, 0.0026), Q(0.98, 0.0036), 0.0010, C.black, { r: 0.0004, seg: 3 }); pad(b, lift(S, 0.0030), Q(0.88, 0.0030), 0.0022, C.amber, { r: 0.0012, seg: 3 }); } else { b.use(C.amber); const id = Q(0.9).map(([a, s]) => b.v(...lift(S, 0.003).at(a, s))); face(b, id[0], id[1], id[2]); face(b, id[0], id[2], id[3]); }
  }
  b.use(C.matt); box(b, 0, 0.1215, 0.3180, 0.0860, 0.0130, 0.0800, hi ? 0.0040 : 0, 1); if (!hi) return;
  for (const g of [-1, 1]) turnedAt(b, [g * 0.0450, 0.1130, 0.3300], [g, 0, 0], [[-0.0100, 0.0110], [0, 0.0110], [0.0015, 0.0098], [0.0015, 0.0062], [0.0015, 0.0062], [0.0050, 0.0058], [0.0050, 0]], 10, C.matt, [C.matt, C.matt, C.matt, C.matt, C.steel, C.steel, C.steel]);
  // weld between neck and head tube: a bead of small scales
  const W = [[0.5900, 0.1420], [0.5600, 0.1292], [0.5250, 0.1196], [0.4900, 0.1110], [0.4600, 0.1038], [0.4360, 0.0974], [0.4210, 0.0930]], count = 104; b.use(C.body);
  for (const g of [-1, 1]) sheet(b, 4, count + 1, (i, j) => { const t = j / count * (W.length - 1), k = Math.min(W.length - 2, Math.floor(t)), y = mixd(W[k][0], W[k + 1][0], t - k), z = mixd(W[k][1], W[k + 1][1], t - k), s = (y - FOOT[0]) * c + (z - FOOT[1]) * d, u = (z - FOOT[1]) * c - (y - FOOT[0]) * d, wave = j % 2 ? 0.0004 : 0, w = wide(y, z + 0.0050) + 0.0002, f = Math.sqrt(Math.max(0, 0.0318 ** 2 - (u - 0.0070) ** 2)) + 0.0002, x = [w, w + 0.0016 + wave, mixd(w, f, 0.55) + 0.0020 + wave, f][i]; return ax(s, u + [0.0050, 0.0022, -0.0024, -0.0070][i], g * x); });
}

// Lettering along the neck, in the colour of the bar; the number of the scooter under a row of bars on the deck.
function signs(b, lod) {
  if (lod) { b.use(C.coat); for (const g of [-1, 1]) { const q = [[0.0050, -0.0040], [0.2100, -0.0040], [0.2100, 0.0060], [0.0050, 0.0060]].map(([a, y]) => { const Y = 0.2130 + E[0] * a + N[0] * y, Z = 0.2830 + E[1] * a + N[1] * y; return b.v(g * (wide(Y, Z) + 0.0020), Y, Z, g, 0, 0); }); face(b, q[0], q[1], q[2]); face(b, q[0], q[2], q[3]); } return; } // from further off a line as strong as the letters
  for (const g of [-1, 1]) { const L = 0.2150, S = { at: (a, y) => { const p = g > 0 ? a : -a, Y = 0.2130 + E[0] * p + N[0] * y, Z = 0.2830 + E[1] * p + N[1] * y; return [g * (wide(Y, Z) + 0.0006), Y, Z, g * 0.996, 0.09, -0.02]; } }; b.use(C.coat); strokes(b, S, 'PLOVER', { a0: g > 0 ? 0.0050 : -L - 0.0050, y0: -0.0190, h: 0.0400, w: L, t: 0.0078 }); }
  b.use(C.dark); for (const g of [-1, 1]) { const S = { at: (a, y) => [g * 0.0784, y, 0.480 + (g > 0 ? -a : a), g, 0, 0] }; strokes(b, S, '30417', { a0: -0.0170, y0: 0.1290, h: 0.0052, w: 0.0340, t: 0.0008 }); for (let i = 0; i < 12; i++) { const a = -0.0150 + i * 0.0027, w = [0.0004, 0.0008, 0.0006][i * 5 % 3], q = [[a - w, 0.1180], [a + w, 0.1180], [a + w, 0.1260], [a - w, 0.1260]].map(([s, y]) => b.v(...S.at(s, y))); face(b, q[0], q[1], q[2]); face(b, q[0], q[2], q[3]); } }
}

export function scootFrame(lod) { const b = new Buf(lod ? 1024 : 12288, lod ? 4096 : 36864); floor(b, lod); neck(b, lod); hood(b, lod); head(b, lod); rearWheel(b, ...BACK, lod); signs(b, lod); return shift(b, 0, 0, Z0); }

// The stand: two legs with a bar between them. Origin in its hinge, drawn standing; turned back by `up` it lies under the deck.
export const HINGE = [0.1130, 0.3300 + Z0];
export function scootStand(lod) {
  const b = new Buf(lod ? 128 : 1024, lod ? 512 : 4096), n = lod ? 4 : 10; b.use(C.black); for (const g of [-1, 1]) { const P = [[g * 0.0400, 0, 0], [g * 0.0420, -0.0180, -0.0040], [g * 0.0560, -0.0520, -0.0200], [g * 0.0660, -0.0800, -0.0330], [g * 0.0820, -0.0960, -0.0390], [g * 0.1030, -0.1060, -0.0420]]; tube(b, lod ? [P[0], P[3], P[5]] : P, 0.0068, n); if (!lod) turnedAt(b, P[5], [g * 0.9, -0.42, -0.12], [[-0.004, 0.0076], [0.0040, 0.0076], [0.0062, 0.0058], [0.0066, 0]], 9, C.matt); }
  b.use(C.black); tube(b, [[-0.0620, -0.0700, -0.0285], [0.0620, -0.0700, -0.0285]], 0.0045, lod ? 3 : 8); if (!lod) { tube(b, [[-0.0440, 0, 0], [0.0440, 0, 0]], 0.0085, 10); tube(b, [[0.0150, -0.0040, -0.0080], [0.0150, -0.0070, -0.0350]], 0.0050, 8); } return b;
}
