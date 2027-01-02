// A reticulated giraffe: its joints and what lies over them, standing at ease with the neck half raised. Measured from photographs of grown animals taken square from the side and from behind, for an animal of 2.70 m at the withers; docs/work/zoo.md says which. No three.js.
// Metres; x to its left, y up, z ahead; z = 0 is the fetlock of the fore feet.
import { Form, two, about, add, clamp, dot, inv, mix, mix3, mul, smooth, sub, turn, unit, DEG } from './form.js';

const { cos, sin, PI, max, min, hypot, atan2 } = Math, Y = [0, 1, 0];
// From the top down: how far along the neck its joints lie, as shares of its length (skull, atlas, axis, 3rd … 7th)
const NECK = [0, 0.068, 0.225, 0.388, 0.551, 0.714, 0.871, 1];
export const RISE = 46 * DEG, NOD = 12 * DEG; // how steeply the neck rises and how far the nose points down in the standing animal as it is drawn

// o: neck (length from the trunk to the skull, m), head (size), bulk (how well fed), male (0 … 1: bone on the skull, thick horns), young (0 … 1)
export function giraffe({ neck = 1.47, head = 1, bulk = 1, male = 0, young = 0 } = {}) {
  const f = new Form(); f.floor = 0; const T1 = [0, 2.45, 0.128], way = [0, sin(RISE), cos(RISE)], back = [0, cos(RISE), -sin(RISE)], skull = add(T1, way, neck), onNeck = (s, b = 0) => add(add(skull, way, -neck * s), back, b); // s: 0 at the skull, 1 at the trunk
  // The head has a frame of its own: [x, y, z] in millimetres from the middle of the eye line, z towards the nose
  const hq = about(1, 0, 0, NOD), H = (x, y, z) => add(skull, turn(hq, [x * 0.001 * head, (y + 85) * 0.001 * head, (z + 225) * 0.001 * head])), hv = v => turn(hq, v), hr = r => (Array.isArray(r) ? r : [r, r, r]).map(v => v * 0.001 * head), HQ = (x, y, z, a) => mul(hq, about(x, y, z, a));
  f.head = { H, hv, hq, scale: head, local: p => { const v = turn(inv(hq), sub(p, skull)); return [v[0] * 1000 / head, v[1] * 1000 / head - 85, v[2] * 1000 / head - 225]; } }; f.neck = { onNeck, way, back, length: neck, joints: NECK };

  // ---- joints. The trunk turns about its middle; everything else hangs on it
  f.bone('back', null, [0, 2.36, -0.40]).bone('chest', 'back', [0, 2.44, -0.16]).bone('loin', 'back', [0, 2.31, -0.62]).bone('pelvis', 'loin', [0, 2.24, -0.80]);
  for (let i = 7; i > 0; i--) f.bone('c' + i, i === 7 ? 'chest' : 'c' + (i + 1), onNeck(NECK[i]));
  f.bone('head', 'c1', skull).bone('jaw', 'head', H(0, -52, -62)); for (let i = 0; i < 6; i++) f.bone('tongue' + i, i ? 'tongue' + (i - 1) : 'jaw', H(0, -92 + i * 4, 130 + i * 38));
  two((m, S) => { f.bone('eye' + S, 'head', H(m * 78, 0, 0)).bone('lidU' + S, 'head', H(m * 78, 0, 0)).bone('lidD' + S, 'head', H(m * 78, 0, 0)).bone('ear' + S, 'head', H(m * 62, -46, -168)).bone('tip' + S, 'ear' + S, H(m * 138, -38, -198)); });
  two((m, S) => { f.bone('scap' + S, 'chest', [m * 0.13, 2.56, -0.10]).bone('arm' + S, 'scap' + S, [m * 0.205, 2.06, 0.235]).bone('fore' + S, 'arm' + S, [m * 0.185, 1.69, 0.05]).bone('knee' + S, 'fore' + S, [m * 0.165, 0.945, 0.012]).bone('can' + S, 'knee' + S, [m * 0.165, 0.935, 0.012]).bone('past' + S, 'can' + S, [m * 0.16, 0.245, -0.004]).bone('hoof' + S, 'past' + S, [m * 0.16, 0.098, 0.035]); });
  two((m, S) => { f.bone('hip' + S, 'pelvis', [m * 0.155, 1.95, -0.87]).bone('shin' + S, 'hip' + S, [m * 0.215, 1.52, -0.61]).bone('hock' + S, 'shin' + S, [m * 0.17, 0.965, -0.818]).bone('hcan' + S, 'hock' + S, [m * 0.17, 0.955, -0.815]).bone('hpast' + S, 'hcan' + S, [m * 0.165, 0.178, -0.722]).bone('hhoof' + S, 'hpast' + S, [m * 0.165, 0.085, -0.69]); });
  const TAIL = [[2.13, -1.06], [2.07, -1.145], [1.98, -1.192], [1.87, -1.21], [1.75, -1.213], [1.63, -1.21], [1.51, -1.205], [1.39, -1.20], [1.27, -1.196], [1.15, -1.193]]; TAIL.slice(0, 9).forEach(([y, z], i) => f.bone('tail' + i, i ? 'tail' + (i - 1) : 'pelvis', [0, y, z])); for (let i = 9; i < 12; i++) f.bone('tail' + i, 'tail' + (i - 1), [0, 1.15 - (i - 9) * 0.19, -1.193]); // the last three carry the tuft only

  // ---- trunk: deep and narrow in front, with the high ridge of the withers, round as a barrel behind the ribs
  const b = bulk, trunk = [[2.03, 0.235, 0.150, 0.28, 0.21], [2.03, 0.15, 0.205, 0.46, 0.325], [2.05, 0.0, 0.25, 0.58, 0.41], [2.03, -0.17, 0.305, 0.665, 0.44], [1.995, -0.36, 0.37, 0.555, 0.405], [1.98, -0.56, 0.40, 0.455, 0.335], [2.01, -0.76, 0.355, 0.365, 0.275], [2.03, -0.94, 0.27, 0.265, 0.215], [2.01, -1.085, 0.155, 0.10, 0.11]];
  f.wears({ hair: 0.012, soft: 0.05, zone: { trunk: 1 } }).loft(0.05, trunk.map(t => [0, t[0], t[1]]), trunk.map(t => t[2] * b), trunk.map(t => [t[3], t[4] * (0.4 + 0.6 * b)]), { axis: [0, 0, -1], full: [[0.95, 0.95], [0.92, 0.93], [0.90, 0.92], [0.88, 0.95], [0.92, 1.0], [0.97, 1.02], [1.02, 1.0], [0.98, 0.98], [1, 1]], bones: [['chest', 0], ['back', 3.6], ['loin', 5.2], ['pelvis', 6.3]], soft: 0.8, ends: [0.45, 0.5] });
  two((m, S) => { // hip bones, the seat bones, and the broad muscle of the rump between them
    f.egg('pelvis', 0.07, [m * 0.245, 2.265, -0.735], [0.05, 0.055, 0.075]).egg([['pelvis', 0.6], ['hip' + S, 0.4]], 0.09, [m * 0.17, 2.10, -0.90], [0.145, 0.19, 0.21], { q: about(1, 0, 0, -0.5) }).egg('pelvis', 0.05, [m * 0.085, 2.0, -1.085], [0.05, 0.065, 0.055]);
    f.egg('chest', 0.07, [m * 0.070, 1.985, 0.262], [0.100, 0.165, 0.088]); }); // the two halves of the breast
  // ---- neck: the bones run close under the nape at the skull and deep before the trunk at its foot; above them only sinew and the mane
  const s = [-0.01, 0.10, 0.25, 0.42, 0.60, 0.78, 0.92, 1.03, 1.16], thick = [[0.050, 0.205], [0.064, 0.190], [0.086, 0.178], [0.116, 0.175], [0.160, 0.180], [0.222, 0.192], [0.300, 0.205], [0.335, 0.222], [0.28, 0.24]], wide = [0.078, 0.081, 0.087, 0.096, 0.110, 0.131, 0.158, 0.185, 0.20], k = mix(0.86, 1.06, b) * (1 + 0.12 * male);
  f.group(0.06).wears({ hair: 0.012, soft: 0.04, zone: { neck: 1 } }).loft(0, s.map(v => onNeck(v, 0)), wide.map(v => v * k), thick.map(([u, d]) => [u, d * k]), { up: back, full: [[0.90, 1.03], [0.90, 1.03], [0.88, 1.02], [0.86, 1.02], [0.84, 1.02], [0.80, 1.02], [0.76, 1.0], [0.74, 1.0], [0.76, 1]], bones: [['head', -1], ['c1', 0.15], ['c2', 1.0], ['c3', 2.2], ['c4', 3.1], ['c5', 4.05], ['c6', 4.95], ['c7', 5.8], ['chest', 6.9]], soft: [0, 0.3, 0.5, 0.5, 0.5, 0.5, 0.5, 0.5, 0.7], cut: 6 });
  two(m => { for (let i = 3; i <= 7; i++) f.bump(add(onNeck(NECK[i] - 0.01, -0.035), [m * 0.10 * mix(1, 1.45, smooth(3, 7, i)), 0, 0]), [0.06, 0.085, 0.085], 0.0065); // where the neck bones meet they show a little
    f.ridge([H(m * 62, -190, -60), add(onNeck(0.22, -0.085), [m * 0.078, 0, 0]), add(onNeck(0.5, -0.06), [m * 0.10, 0, 0]), add(onNeck(0.78, -0.07), [m * 0.135, 0, 0]), [m * 0.225, 2.17, 0.235]], [0.045, 0.05, 0.055, 0.065, 0.075], 0.008, { fade: 0.15 }); // the long muscle from the head to the shoulder
    f.ridge([add(onNeck(0.10, -0.15), [m * 0.07, 0, 0]), add(onNeck(0.45, -0.125), [m * 0.088, 0, 0]), add(onNeck(0.80, -0.145), [m * 0.12, 0, 0]), [m * 0.14, 2.12, 0.30]], 0.03, -0.007, { fade: 0.15 }); }); // and the furrow of the great vein before it
  skullOf(f, { H, hv, hr, HQ, male, young });
  two((m, S) => { f.limbs(m > 0 ? 1 : 2); foreleg(f, m, S, b); }); two((m, S) => { f.limbs(m > 0 ? 3 : 4); hindleg(f, m, S, b); });
  f.limbs(5).group(0.05).wears({ hair: 0.010, soft: 0.02, zone: { tail: 1 } }).loft(0, [[0, 2.17, -0.99], ...TAIL.map(([y, z]) => [0, y, z])], [0.05, 0.046, 0.038, 0.030, 0.026, 0.023, 0.020, 0.018, 0.016, 0.014, 0.011], [0.05, 0.042, 0.034, 0.028, 0.024, 0.021, 0.019, 0.017, 0.015, 0.013, 0.010], { up: [0, 0.3, -1], bones: [['pelvis', -1], ...Array.from({ length: 9 }, (_, i) => ['tail' + i, i + 1])], soft: 0.5, cut: 3 });
  // ribs: seen behind the shoulder when the light comes along the flank
  two(m => { for (let i = 0; i < 9; i++) { const z = -0.17 - i * 0.062, low = 1.80 + i * 0.012, lean = -0.05 - i * 0.012, at = y => { const t = trunk, j = max(1, t.findIndex(q => q[1] < z)), u = (z - t[j - 1][1]) / (t[j][1] - t[j - 1][1]), c = mix(t[j - 1][0], t[j][0], u), w = mix(t[j - 1][2], t[j][2], u) * b, h = mix(t[j - 1][3], t[j][3], u), d = mix(t[j - 1][4], t[j][4], u); const v = clamp(y > c ? (y - c) / h : (c - y) / d); return w * Math.sqrt(max(0.02, 1 - v * v)); }; const P = [2.36, 2.2, 2.03, 1.90, low].map((y, n) => [m * at(y), y, z + lean * n * 0.5]); f.ridge(P, 0.026, 0.0038 * (1.35 - 0.35 * b), { fade: 0.3, zone: null }); } });
  return f;
}

// ---- the head. Millimetres in its own frame
const EAR = [[60, -46, -164], [86, -38, -180], [122, -30, -195], [164, -27, -207], [206, -32, -216], [238, -42, -222]];
function skullOf(f, { H, hv, hr, HQ, male, young }) {
  const up = hv(Y), P = (list, x = 0) => list.map(([y, z]) => H(x, y, z)), mm = v => v.map(w => Array.isArray(w) ? hr([...w, 0]).slice(0, 2) : hr(w)[0]);
  // skull, face and upper lip: from the nape to the nose. [y of the widest place, z, half width, up, down]
  const top = [[-62, -205, 60, 66, 92], [-58, -150, 70, 104, 122], [-44, -85, 74, 126, 128], [-34, -20, 77, 134, 118], [-34, 45, 66, 108, 96], [-32, 105, 50, 84, 74], [-27, 165, 42, 64, 56], [-22, 222, 41, 46, 54], [-21, 278, 47, 47, 48], [-27, 326, 48, 38, 40], [-36, 356, 41, 27, 30]];
  f.group(0.045).wears({ hair: 0.007, soft: 0.016, zone: { head: 1 } }).loft(0, P(top), mm(top.map(t => t[2])), mm(top.map(t => [t[3], t[4]])), { up, axis: hv([0, 0, 1]), full: [[0.95, 1], [0.93, 1], [0.94, 0.98], [0.96, 0.98], [0.92, 0.98], [0.86, 1], [0.88, 1.02], [0.97, 1.04], [1.06, 1.05], [1.08, 1.05], [1.02, 1]], bones: [['head', 0]], comb: -1, cut: 6, ends: [0.6, 0.8] });
  // the lower jaw: from its angle under the ear to the lower lip and the chin
  const low = [[-150, -40, 30, 56, 54], [-160, 5, 34, 50, 48], [-140, 65, 32, 42, 42], [-117, 125, 27, 34, 36], [-98, 185, 24, 24, 23], [-88, 240, 27, 14, 20], [-84, 288, 31, 13, 21], [-80, 318, 30, 12, 15], [-76, 334, 24, 9, 9]];
  f.loft(0.018 * f.head.scale, P(low), mm(low.map(t => t[2])), mm(low.map(t => [t[3], t[4]])), { up, axis: hv([0, 0, 1]), full: [[1, 0.96], [1, 0.94], [1, 0.92], [1, 0.94], [1, 0.98], [1.04, 1.02], [1.06, 1.06], [1.06, 1.06], [1, 1]], bones: [['jaw', 0]], comb: -1, cut: 5, ends: [0.9, 0.8], zone: { head: 1, jaw: 1 } });
  two((m, S) => {
    f.egg([['head', 0.55], ['jaw', 0.45]], 0.05, H(m * 46, -116, 2), hr([27, 66, 70]), { q: HQ(1, 0, 0, 0.35) }); // the chewing muscle
    f.egg('head', 0.03, H(m * 64, -20, -8), hr([34, 47, 58]), { q: HQ(0, 1, 0, m * 0.18) }); // the eye's ring of bone
    f.rod('head', 0.036, H(m * 78, -36, -40), H(m * 48, -54, 104), hr(15)[0], hr(9)[0]); // the edge of the cheek bone below it
    f.egg('head', 0.014, H(m * 30, 2, 292), hr([17, 20, 34]), { q: HQ(1, 0, 0, -0.22) }); // the wing of the nose
    // horns: bone under skin, thickest at the foot and with a knob at the end
    const K = (1 + 0.3 * male) * (1 - 0.15 * young), L = 1 - 0.35 * young + 0.12 * male, P = [0, 0.3, 0.65, 0.92, 1.06].map(t => H(m * (37 + 8 * t), 44 + 92 * t * L, -150 - 98 * t * L)); f.loft(0.034, P, mm([27, 22.5, 20, 21.5, 15].map(v => v * K)), mm([46, 39, 33.5, 33, 22].map(v => v * K)), { up: hv([0, 0.73, 0.685]), full: 1.03, bones: [['head', 0]], cut: 4, ends: [0.5, 0.55], comb: 1, zone: { head: 1, horn: 1 } });
  });
  if (male > 0.3) f.egg('head', 0.03, H(0, 88, -34), hr([30, 34 * male, 44])); else f.egg('head', 0.03, H(0, 84, -38), hr([26, 24, 44])); // the bump on the forehead
  // ears: a leaf rolled into a trumpet at its foot
  two((m, S) => { const P2 = EAR.map(([x, y, z]) => H(m * x, y, z)), up2 = hv([0, 1, 0.18]);
    f.group(0.016).wears({ hair: 0.010, soft: 0.008, zone: { ear: 1 } }).loft(0, P2, mm([20, 24, 23, 20, 14, 6]), mm([[23, 23], [35, 34], [45, 43], [45, 44], [32, 33], [10, 10]]), { up: up2, bones: [['ear' + S, 0], ['tip' + S, 3.1]], soft: 1.1, ends: [0.4, 0.8], cut: 5, comb: 1 }); });
  // ---- what is taken away: the slit of the mouth (a finger wide in front: the jaw hangs a little in this pose), eye sockets, nostrils, the hollow of the ears
  const slit = [[-76, 236, 60, 1.6], [-72, 268, 60, 4], [-67, 310, 60, 7.5], [-61, 352, 60, 10.5], [-56, 400, 60, 13]];
  f.wears({ hair: 0, soft: 0.006, zone: { mouth: 1 } }).loft(0.004, slit.map(([y, z]) => H(0, y - 2, z)), mm(slit.map(t => t[2])), mm(slit.map(t => t[3])), { up, full: 1.25, bones: [['head', 0]], comb: 0, cut: 4, ends: [1, 1], take: true });
  two((m, S) => {
    f.egg('head', 0.004, H(m * 78, 0, 0), hr(27.6), { zone: { socket: 1 }, take: true }); const q = HQ(0, 1, 0, m * 1.18); f.egg('head', 0.005, H(m * 104, -1.5, 9), hr([30, 17.5, 27]), { q: mul(q, about(0, 0, 1, m * 0.10)), zone: { lid: 1 }, take: true });
    f.loft(0.004, [[m * 30, 16, 262], [m * 34, 16, 276], [m * 38, 12, 292], [m * 38, 2, 304], [m * 34, -8, 310]].map(v => H(...v)), mm([7, 8, 9, 10, 8]), mm([2, 3.4, 4.6, 5.2, 3]), { up: hv([m * 0.35, 1, 0.35]), bones: [['head', 0]], comb: 0, cut: 4, zone: { nostril: 1 }, take: true });
    const P3 = EAR.map(([x, y, z], i) => H(m * (x + [20, 13, 8, 5, 3, 2][i]), y + 1, z + [6, 12, 15, 14, 11, 7][i])); f.loft(0.003, P3, mm([14, 19, 21.5, 20.5, 15, 5]), mm([[14, 14], [28.5, 27.5], [40, 38], [40.5, 39.5], [28, 29], [7, 7]]), { up: hv([0, 1, 0.18]), bones: [['ear' + S, 0], ['tip' + S, 3.1]], soft: 1.1, cut: 5, comb: 1, zone: { ear: 1, inner: 1 }, take: true });
  });
  // small forms: folds over the eye, the swelling of lips and nose, hollows before the eye
  two(m => { f.ridge([H(m * 82, 34, 44), H(m * 96, 36, 14), H(m * 94, 34, -18), H(m * 80, 22, -50)], hr(9)[0], hr(3.6)[0], { fade: 0.3 }).ridge([H(m * 90, -32, 42), H(m * 100, -33, 10), H(m * 96, -30, -22)], hr(8)[0], hr(2.4)[0], { fade: 0.3 }).bump(H(m * 52, 6, 92), hr([34, 34, 62]), hr(-5)[0]).bump(H(m * 44, -44, 190), hr([24, 26, 70]), hr(-3.5)[0]).ridge([H(m * 47, -62, 250), H(m * 50, -56, 290), H(m * 42, -48, 340)], hr(11)[0], hr(2.6)[0], { fade: 0.25 }).ridge([H(m * 24, 26, 258), H(m * 34, 24, 284), H(m * 44, 8, 304), H(m * 40, -10, 320)], hr(8)[0], hr(3.4)[0], { fade: 0.2 }); });
  f.ridge([H(0, -32, 356), H(0, -52, 352), H(0, -66, 338)], hr(5)[0], hr(-2.2)[0], { fade: 0.3 });
}

// ---- fore leg, from the blade of the shoulder to the two claws
function foreleg(f, m, S, b) {
  const out = (o, i) => m > 0 ? [o, i] : [i, o], X = x => m * x, at = list => list.map(p => [X(p[0]), p[1], p[2]]), ahead = [0, 0, 1];
  // the blade with the muscles on both sides of its spine, the great muscle behind the arm
  f.group(0.13).wears({ hair: 0.012, soft: 0.055, zone: { trunk: 1 } });
  f.loft(0.05, at([[0.060, 2.60, -0.13], [0.100, 2.48, -0.065], [0.150, 2.32, 0.03], [0.190, 2.16, 0.14], [0.200, 2.06, 0.205]]), [out(0.060, 0.05), out(0.086, 0.07), out(0.094, 0.08), out(0.092, 0.08), out(0.078, 0.08)], [[0.10, 0.13], [0.135, 0.18], [0.13, 0.19], [0.11, 0.15], [0.09, 0.10]], { up: [0, 0.62, 0.78], full: [[0.92, 0.92], [0.92, 0.92], [0.94, 0.94], [0.97, 0.97], [1, 1]], bones: [['scap' + S, 0], ['arm' + S, 3.4]], soft: 0.7, comb: (x, y, z) => [0, -0.75, -0.66] });
  f.egg([['arm' + S, 0.65], ['scap' + S, 0.35]], 0.08, [X(0.200), 2.065, 0.205], [0.082, 0.115, 0.094]).loft(0.07, at([[0.205, 2.06, 0.20], [0.206, 1.93, 0.155], [0.197, 1.80, 0.11], [0.188, 1.70, 0.08]]), [out(0.07, 0.07), out(0.073, 0.075), out(0.070, 0.07), out(0.06, 0.06)], [[0.08, 0.08], [0.085, 0.09], [0.08, 0.08], [0.07, 0.07]], { up: ahead, bones: [['arm' + S, 0]], comb: (x, y, z) => [0, -1, -0.15] }).loft(0.06, at([[0.20, 2.20, -0.06], [0.222, 2.04, -0.02], [0.222, 1.88, 0.02], [0.205, 1.74, 0.02]]), [out(0.05, 0.06), out(0.082, 0.08), out(0.080, 0.08), out(0.066, 0.07)], [[0.10, 0.07], [0.15, 0.125], [0.125, 0.125], [0.085, 0.095]], { up: [0, 0.25, 1], bones: [['scap' + S, 0], ['arm' + S, 1]], soft: 0.9, comb: (x, y, z) => [0, -1, -0.25] });
  const L = [[0.196, 1.82, 0.075, 0.074, 0.075, 0.105, 0.115], [0.190, 1.66, 0.045, 0.073, 0.068, 0.110, 0.112], [0.183, 1.50, 0.030, 0.066, 0.060, 0.096, 0.100], [0.177, 1.32, 0.020, 0.055, 0.050, 0.073, 0.078], [0.171, 1.14, 0.016, 0.0475, 0.045, 0.058, 0.060], [0.168, 1.035, 0.016, 0.0505, 0.049, 0.060, 0.056], [0.166, 0.955, 0.014, 0.0565, 0.055, 0.067, 0.063], [0.164, 0.875, 0.008, 0.0485, 0.047, 0.053, 0.060], [0.163, 0.78, 0.004, 0.0385, 0.037, 0.043, 0.051], [0.162, 0.60, 0.001, 0.0335, 0.0325, 0.040, 0.046], [0.161, 0.42, -0.002, 0.0345, 0.0335, 0.041, 0.048], [0.160, 0.315, -0.003, 0.042, 0.040, 0.046, 0.057], [0.160, 0.245, -0.002, 0.050, 0.048, 0.054, 0.066], [0.160, 0.18, 0.012, 0.0485, 0.047, 0.054, 0.058], [0.160, 0.125, 0.030, 0.053, 0.052, 0.062, 0.058], [0.160, 0.085, 0.040, 0.057, 0.056, 0.068, 0.060]];
  f.wears({ hair: 0.009, soft: 0.026, zone: { leg: 1 } }).loft(0.055, at(L), L.map(p => out(p[3], p[4])), L.map(p => [p[5], p[6]]), { up: ahead, full: [[1, 1], [1.02, 1], [1.03, 1], [1.04, 1], [1.05, 1.02], [1.08, 1.04], [1.10, 1.06], [1.06, 1.02], [1.04, 0.98], [1.04, 0.97], [1.04, 0.97], [1.04, 1], [1.05, 1.02], [1.04, 1.02], [1.04, 1.02], [1.04, 1.02]], bones: [['arm' + S, 0], ['fore' + S, 0.9], ['knee' + S, 5.55], ['can' + S, 6.5], ['past' + S, 12.0], ['hoof' + S, 14.2]], soft: [0, 0.7, 0.45, 0.45, 0.5, 0.5], cut: 4 });
  f.egg('fore' + S, 0.03, [X(0.172), 1.755, -0.045], [0.032, 0.052, 0.036], { soft: 0.03 }).egg([['fore' + S, 0.5], ['can' + S, 0.5]], 0.025, [X(0.160), 0.975, -0.045], [0.026, 0.042, 0.022], { soft: 0.02 }); // point of the elbow; the small bone behind the knee
  claws(f, m, 'hoof' + S, 0.160, 0.034, 1);
  // sinews: the cord behind the cannon stands free of the bone, a furrow on either side; muscles of the forearm; knuckles of the knee
  for (const q of [1, -1]) f.ridge([[X(0.1635 + q * 0.040), 0.80, -0.021], [X(0.162 + q * 0.034), 0.60, -0.019], [X(0.161 + q * 0.035), 0.40, -0.021], [X(0.160 + q * 0.043), 0.31, -0.026]], 0.0135, -0.0065, { fade: 0.2 });
  f.ridge(at([[0.255, 1.72, 0.055], [0.246, 1.52, 0.045], [0.229, 1.30, 0.035], [0.216, 1.12, 0.03]]), [0.032, 0.03, 0.022, 0.016], -0.0065, { fade: 0.25 }).ridge(at([[0.215, 1.66, 0.14], [0.205, 1.45, 0.11], [0.19, 1.22, 0.078], [0.18, 1.08, 0.07]]), 0.03, 0.005, { fade: 0.3 });
  f.bump([X(0.18), 0.985, 0.078], [0.035, 0.03, 0.03], 0.0045).bump([X(0.16), 0.915, 0.076], [0.04, 0.028, 0.03], 0.0055).bump([X(0.215), 0.965, 0.02], [0.03, 0.035, 0.04], 0.004).bump([X(0.114), 0.965, 0.02], [0.03, 0.035, 0.04], 0.004).bump([X(0.16), 0.842, 0.06], [0.04, 0.03, 0.03], -0.003);
  f.bump([X(0.208), 0.235, -0.028], [0.03, 0.034, 0.03], 0.005).bump([X(0.112), 0.235, -0.028], [0.03, 0.034, 0.03], 0.005).ridge([[X(0.160), 0.34, 0.046], [X(0.160), 0.25, 0.056], [X(0.160), 0.16, 0.075]], 0.016, 0.003, { fade: 0.35 });
}
// Two claws side by side under the last joint. z: middle of the foot, k: size (fore feet are bigger)
function claws(f, m, bone, x, z, k) {
  f.wears({ hair: 0, soft: 0.004, zone: { hoof: 1 }, comb: [0, -1, 0.3] });
  for (const q of [1, -1]) { const X = (d) => m * x + q * d * k; f.group(0.006).loft(0.004, [[X(0.0285), 0.100 * k, z + 0.006 * k], [X(0.0310), 0.072 * k, z + 0.014 * k], [X(0.0335), 0.036 * k, z + 0.022 * k], [X(0.0350), -0.012, z + 0.028 * k]], [0.0265, 0.0330, 0.0370, 0.0395].map((v, i) => { const inner = [0.0235, 0.0270, 0.0290, 0.0285][i] * k; return q > 0 ? [v * k, inner] : [inner, v * k]; }), [[0.060, 0.054], [0.078, 0.064], [0.094, 0.072], [0.106, 0.078]].map(v => v.map(w => w * k)), { up: [0, 0.2, 1], full: [[1.02, 1.05], [1.04, 1.08], [1.05, 1.1], [1.05, 1.12]], bones: [[bone, 0]], ends: [0.35, 1], cut: 3, comb: 0 }); }
}

// ---- hind leg, from the hip to the two claws
function hindleg(f, m, S, b) {
  const out = (o, i) => m > 0 ? [o, i] : [i, o], X = x => m * x, at = list => list.map(p => [X(p[0]), p[1], p[2]]), ahead = [0, 0, 1];
  f.group(0.09).wears({ hair: 0.012, soft: 0.055, zone: { trunk: 1 } });
  // the muscle before the thigh, from the hip bone to the knee cap; the long ones behind it, from the seat bone to the back of the shin
  f.loft(0.06, at([[0.22, 2.14, -0.78], [0.262, 1.94, -0.735], [0.270, 1.74, -0.67], [0.250, 1.57, -0.60], [0.235, 1.48, -0.585]]), [out(0.06, 0.08), out(0.085, 0.10), out(0.085, 0.10), out(0.062, 0.08), out(0.048, 0.06)], [[0.10, 0.14], [0.145, 0.18], [0.135, 0.17], [0.085, 0.12], [0.055, 0.08]], { up: [0, 0.15, 1], bones: [['pelvis', 0], ['hip' + S, 0.6], ['shin' + S, 3.5]], soft: [0, 0.8, 0.7], comb: (x, y, z) => [0, -1, -0.15] });
  f.loft(0.06, at([[0.12, 2.06, -1.03], [0.165, 1.92, -1.02], [0.205, 1.74, -0.965], [0.215, 1.56, -0.885], [0.205, 1.38, -0.845]]), [out(0.07, 0.06), out(0.105, 0.08), out(0.10, 0.09), out(0.075, 0.07), out(0.045, 0.045)], [[0.10, 0.08], [0.16, 0.115], [0.16, 0.115], [0.13, 0.09], [0.08, 0.055]], { up: [0, 0.1, 1], bones: [['pelvis', 0], ['hip' + S, 0.7], ['shin' + S, 3.3]], soft: [0, 0.8, 0.8], comb: (x, y, z) => [0, -1, -0.1] });
  const L = [[0.220, 1.66, -0.735, 0.085, 0.085, 0.20, 0.17], [0.218, 1.52, -0.715, 0.088, 0.078, 0.175, 0.16], [0.210, 1.40, -0.735, 0.078, 0.066, 0.145, 0.130], [0.199, 1.27, -0.770, 0.064, 0.055, 0.110, 0.098], [0.187, 1.14, -0.805, 0.052, 0.046, 0.076, 0.086], [0.178, 1.045, -0.825, 0.0485, 0.046, 0.064, 0.098], [0.172, 0.965, -0.828, 0.0530, 0.052, 0.075, 0.113], [0.169, 0.885, -0.812, 0.0500, 0.049, 0.066, 0.094], [0.167, 0.79, -0.795, 0.0405, 0.039, 0.050, 0.064], [0.166, 0.62, -0.772, 0.0345, 0.0335, 0.043, 0.052], [0.165, 0.42, -0.748, 0.0335, 0.0325, 0.041, 0.050], [0.165, 0.27, -0.732, 0.0375, 0.036, 0.043, 0.055], [0.165, 0.185, -0.722, 0.0480, 0.046, 0.051, 0.063], [0.165, 0.130, -0.706, 0.0465, 0.045, 0.051, 0.054], [0.165, 0.085, -0.690, 0.0520, 0.051, 0.060, 0.056]];
  f.wears({ hair: 0.009, soft: 0.028, zone: { leg: 1 } }).loft(0.065, at(L), L.map(p => out(p[3], p[4])), L.map(p => [p[5], p[6]]), { up: ahead, full: [[1, 1], [1, 0.98], [1, 0.95], [1, 0.90], [1.02, 0.84], [1.05, 0.82], [1.08, 0.86], [1.06, 0.92], [1.05, 0.98], [1.04, 0.98], [1.04, 0.98], [1.04, 1], [1.05, 1.02], [1.04, 1.02], [1.04, 1.02]], bones: [['hip' + S, 0], ['shin' + S, 1.0], ['hock' + S, 5.6], ['hcan' + S, 6.6], ['hpast' + S, 12.0], ['hhoof' + S, 13.6]], soft: [0, 0.7, 0.5, 0.5, 0.5, 0.45], cut: 4 });
  f.egg('shin' + S, 0.035, [X(0.232), 1.535, -0.560], [0.042, 0.062, 0.045], { soft: 0.03 }); // the knee cap
  f.rod([['shin' + S, 1]], 0.022, [X(0.196), 1.30, -0.868], [X(0.172), 1.03, -0.922], 0.021, 0.018, { soft: 0.02 }).egg([['hock' + S, 0.4], ['hcan' + S, 0.6]], 0.02, [X(0.170), 0.995, -0.922], [0.0255, 0.046, 0.030], { soft: 0.02 }); // the great sinew and the heel it pulls
  f.loft(0.05, at([[0.20, 1.86, -0.50], [0.235, 1.72, -0.535], [0.245, 1.60, -0.57]]), [out(0.018, 0.02), out(0.022, 0.03), out(0.03, 0.04)], [[0.05, 0.10], [0.055, 0.10], [0.05, 0.08]], { up: ahead, bones: [['loin', 0], ['hip' + S, 0.9]], soft: 0.9, comb: (x, y, z) => [0, -1, -0.2] }); // the fold of skin from the knee to the belly
  claws(f, m, 'hhoof' + S, 0.165, -0.690, 0.88);
  for (const q of [1, -1]) f.ridge([[X(0.190 + q * 0.040), 1.20, -0.846], [X(0.178 + q * 0.036), 1.08, -0.872], [X(0.172 + q * 0.040), 1.01, -0.872]], 0.026, -0.013, { fade: 0.3 }).ridge([[X(0.168 + q * 0.042), 0.80, -0.823], [X(0.166 + q * 0.035), 0.60, -0.794], [X(0.165 + q * 0.034), 0.40, -0.768], [X(0.165 + q * 0.039), 0.27, -0.756]], 0.0135, -0.0065, { fade: 0.2 });
  f.bump([X(0.212), 0.945, -0.79], [0.03, 0.045, 0.04], 0.0045).bump([X(0.13), 0.935, -0.79], [0.03, 0.045, 0.04], 0.0045).bump([X(0.172), 0.90, -0.745], [0.04, 0.035, 0.03], 0.003).bump([X(0.212), 0.175, -0.748], [0.028, 0.032, 0.028], 0.0045).bump([X(0.118), 0.175, -0.748], [0.028, 0.032, 0.028], 0.0045);
}

// The size of the net wanted at a place, in metres: times the grade of detail
export function fineness(f, grade = 1) {
  const { H, scale } = f.head, spots = []; const spot = (p, r, h) => spots.push([...p, r, h]); two(m => { spot(H(m * 92, 0, 6), 0.048 * scale, 0.0016); spot(H(m * 36, 4, 292), 0.034 * scale, 0.0018); spot(H(m * 130, -36, -192), 0.085 * scale, 0.0021); spot(H(m * 44, 130, -190), 0.09, 0.0034); }); spot(H(0, -66, 310), 0.085 * scale, 0.0021); spot(H(0, -40, 60), 0.30 * scale, 0.0042);
  return (x, y, z) => { let h = 0.0118; if (y < 1.85 && z < 0.3 && Math.abs(x) > 0.05) h = mix(0.0066, 0.0118, smooth(1.35, 1.8, y)); if (y < 0.14) h = mix(0.0036, 0.0062, smooth(0.10, 0.14, y)); if (z < -1.13) h = min(h, 0.0060); for (const s of spots) { const d = hypot(x - s[0], y - s[1], z - s[2]) - s[3]; h = min(h, s[4] + max(0, d) * 0.10); } return h * grade; };
}

// How it stands and goes (moves.js), see zebra.js
export const POSE = { rise: RISE, nod: NOD, mid: -0.45, toe: [0.095, 0.085], stride: 1.93, first: [0.14, 0.64, 0, 0.5], duty: [0.70, 0.70, 0.67, 0.67], lift: [0.125, 0.085], wide: [0.74, 0.72], carry: 1, sink: 0.085, late: [-0.03, -0.155], stand: 57, walk: 50, nose: 0.34, bow: 0.30 };
export const box = () => ({ at: [-2.4, -0.2, -2.2], h: 0.0016, depth: 12 });

// ---- the coat. Colours are linear light
const LINE = [0.60, 0.50, 0.385], WHITE = [0.64, 0.565, 0.46], PATCH = [0.232, 0.083, 0.031], TAN = [0.30, 0.150, 0.075], BROWN = [0.175, 0.072, 0.032], RED = [0.155, 0.058, 0.025], BLACK = [0.014, 0.0115, 0.010], HOOF = [0.118, 0.096, 0.074];
// What the coat is at a place of the skin. z: what it belongs to (feel), cut: how far what was taken away is. Returns { c: the colour between the patches, much: how much of a patch shows, size: of the patches (m), line: half the width of the lines, wet, bare, deep: how much darker the patch is }
export function paint(f, p, n, z, cut, o = {}) {
  const [x, y, zz] = p, ax = Math.abs(x), r = { c: LINE, much: 1, size: 0.15, line: 0, wet: 0, bare: 0, deep: 1 };
  if ((z.hoof ?? 0) > 0.5) return { ...r, c: HOOF, much: 0, size: 0.06, bare: 1, wet: 0.25 };
  if ((z.head ?? 0) + (z.ear ?? 0) > 0.5) { const h = f.head.local(p), hx = Math.abs(h[0]), [, hy, hz] = h, eye = hypot(hx - 84, hy, hz);
    if ((z.ear ?? 0) > 0.5) { const inner = (cut.ear ?? 1) < 0.0016 ? 1 : 0, out = smooth(70, 235, hx); return { ...r, c: inner ? mix3([0.20, 0.135, 0.095], [0.34, 0.26, 0.19], out) : mix3(WHITE, [0.60, 0.50, 0.38], 0.3), much: 0, size: 0.05 }; }
    if ((z.horn ?? 0) > 0.45) { const t = smooth(52, 118, hy - (hz + 160) * 0.35); return { ...r, c: mix3(RED, BLACK, smooth(0.55, 0.95, t)), much: 0, size: 0.05 }; }
    const ridge = smooth(1, 0, clamp((hx - mix(40, 20, smooth(-40, 170, hz))) / 26)) * smooth(-30, 40, hy + smooth(120, 260, hz) * 30) * smooth(-120, -60, hz), muzzle = smooth(196, 268, hz + hx * 0.25), white = smooth(66, 34, eye) * smooth(-26, 6, hy) * 0.9;
    let c = mix3(LINE, BROWN, ridge * 0.92); c = mix3(c, WHITE, white); c = mix3(c, mix3(TAN, [0.38, 0.235, 0.14], smooth(20, -60, hy - 10) * 0.35), muzzle); c = mix3(c, [0.24, 0.13, 0.07], smooth(250, 320, hz) * smooth(-10, 30, hy) * 0.5);
    r.c = c; r.size = mix(0.037, 0.062, smooth(40, -200, hy) * smooth(190, 0, hz)); r.size = mix(r.size, 0.026, smooth(10, 60, hy) * smooth(-10, -90, hz)); r.much = (1 - muzzle) * (1 - ridge) * (1 - white * 0.9) * smooth(215, 150, hz) * (1 - 0.8 * smooth(-60, 0, hy) * smooth(-20, 60, hz)); r.line = 0.0058;
    if ((cut.lid ?? 1) < 0.0045) { const k = smooth(0.0045, 0.0022, cut.lid); r.c = mix3(r.c, BLACK, k); r.much *= 1 - k; r.bare = k; r.wet = k * 0.8; } if ((cut.socket ?? 1) < 0.0012) { r.c = BLACK; r.much = 0; r.bare = 1; r.wet = 1; }
    if ((cut.nostril ?? 1) < 0.006) { const k = smooth(0.006, 0.0008, cut.nostril); r.c = mix3(r.c, [0.022, 0.014, 0.012], k); r.bare = k; r.wet = k * 0.7; r.much = 0; } if ((cut.mouth ?? 1) < 0.0045) { const k = smooth(0.0045, 0.0012, cut.mouth); r.c = mix3(r.c, [0.055, 0.028, 0.026], k); r.bare = k; r.wet = k; r.much = 0; } return r; }
  if ((z.tail ?? 0) > 0.5) return { ...r, c: mix3(LINE, [0.26, 0.15, 0.08], smooth(1.9, 1.4, y)), size: 0.05, much: smooth(1.5, 1.95, y), line: 0.005 };
  const neck = (z.neck ?? 0), on = clamp(1 - dot(sub(p, f.head.H(0, -85, -225)), unit(sub(f.at('head'), f.at('c7')))) / -f.neck.length, 0, 1), s = clamp(-dot(sub(p, f.at('head')), f.neck.way) / f.neck.length); void on;
  let size = mix(0.165, mix(0.088, 0.175, smooth(0.0, 0.9, s)), smooth(0.35, 0.65, neck)); if (neck < 0.5) { size = mix(size, 0.125, smooth(-0.55, -0.95, zz)); size = mix(size, 0.100, smooth(0.35, 0.85, n[1]) * smooth(0.1, -0.3, zz)); size *= 1 - 0.18 * smooth(1.9, 1.62, y); }
  const leg = z.leg ?? 0, hind = zz < -0.42; if (y < 1.95 && (leg > 0.2 || y < 1.62)) { const k = smooth(0.1, 0.7, leg); size = mix(size, mix(0.040, 0.092, smooth(0.95, 1.7, y)), k); r.much = mix(1, smooth(hind ? 0.55 : 0.62, hind ? 1.0 : 1.05, y), k); const inside = x * n[0] < 0 && ax > 0.03 ? smooth(0.15, 0.75, Math.abs(n[0])) : 0; r.much *= 1 - inside * smooth(2.0, 1.55, y) * 0.9; }
  const under = smooth(-0.35, -0.85, n[1]) * smooth(2.0, 1.75, y); r.much *= 1 - 0.75 * under * (1 - leg); r.c = mix3(LINE, WHITE, smooth(1.3, 0.7, y)); r.size = size; r.line = clamp(size * 0.088, 0.0045, 0.0140); r.deep = mix(1, 0.86, neck); r.c = mix3(r.c, [0.33, 0.235, 0.145], 0.55 * smooth(0.42, 0.06, y)); /* dust */ return r;
}

// ---- what is drawn hair by hair. root(p, n): puts a place on to the skin -> { p, n, comb, bones }
export function hairs(f, H, rnd, much = 1) {
  const { onNeck, back, way } = f.neck, h = f.head, N = k => Math.round(k * much), g = () => rnd() + rnd() + rnd() - 1.5;
  // the mane: stiff, as long as a hand, from between the horns to the withers and a little down the back
  for (let i = 0; i < N(15000); i++) { const s = -0.03 + 1.16 * rnd(), q = H.root(add(onNeck(s, 0.03 + 0.34 * clamp(s) ** 2 + 0.02), [g() * 0.011, 0, 0]), back); if (!q) continue; const long = (0.062 + 0.045 * smooth(0, 0.18, s) - 0.045 * smooth(0.72, 1.1, s)) * (0.72 + 0.4 * rnd()), d = unit(add(add(back, way, -0.34 - 0.25 * rnd()), [g() * 0.24, g() * 0.1, g() * 0.1])), b = add(d, way, -0.35); const k = 0.75 + 0.5 * rnd(); H.hair(q, [[0, d], [0.5, d], [1, b]], long, 0.00042, RED.map(c => c * 1.25 * k), rnd() < 0.5 ? [0.05 * k, 0.022 * k, 0.012 * k] : RED.map(c => c * 0.9 * k), { lift: 1 }); }
  // the tuft of the tail: black, as long as an arm
  for (let i = 0; i < N(3600); i++) { const u = rnd(), y = 1.15 + 0.20 * u * u, a = rnd() * 6.283, q = H.root([cos(a) * 0.012, y, -1.196 + sin(a) * 0.012], [cos(a), -0.3, sin(a)]); if (!q) continue; const long = 0.42 + 0.34 * rnd() - 0.15 * u, w = 0.018 + 0.030 * rnd(), c = rnd() * 6.283, out = [cos(a) * w, 0, sin(a) * w], curl = [cos(c) * 0.012, 0, sin(c) * 0.012], P = [q.p, add(add(q.p, [0, -long * 0.3, 0]), out), add(add(add(q.p, [0, -long * 0.66, 0]), out, 1.15), curl), add(add(add(q.p, [0, -long, 0]), out, 0.7 + 0.5 * rnd()), curl, -1.2)]; H.strand(q, P, 0.00042, [0.011, 0.0095, 0.009], [0.013, 0.010, 0.009], { tail: 1 }); }
  two((m, S) => {
    // horns: short red fur, black tufts on the ends
    for (let i = 0; i < N(2600); i++) { const t = rnd(), top = t > 0.62, a = rnd() * 6.283, c = h.H(m * (37 + 8 * t), 44 + 92 * t, -150 - 98 * t), q = H.root(add(c, h.hv([cos(a) * 0.06, sin(a) * 0.02, sin(a) * 0.05])), null); if (!q) continue; const up = h.hv([g() * 0.1, 0.70, -0.72]), d = unit(add(mix3(q.n, up, top ? 0.72 : 0.85), [g() * 0.2, g() * 0.2, g() * 0.2])); H.hair(q, [[0, d], [1, unit(add(d, h.hv([0, 0.1, -0.5])))]], (top ? 0.018 + 0.022 * rnd() : 0.011) * 1, 0.00035, top ? BLACK : RED, top ? BLACK : RED.map(v => v * 0.8), { lift: 0.8 }); }
    // ears: a white fringe round the edge and long hairs out of the hollow
    for (let i = 0; i < N(3200); i++) { const t = 0.02 + 0.96 * rnd(), j = min(4, Math.floor(t * 5)), e = mix3(EAR[j], EAR[j + 1], t * 5 - j), side = rnd() < 0.5 ? 1 : -1, wide = [23, 35, 45, 45, 32, 10], w = mix(wide[j], wide[j + 1], t * 5 - j), inn = rnd() < 0.4, k = inn ? rnd() * 0.85 : 1.15, q = H.root(h.H(m * (e[0] + (inn ? 6 : 0)), e[1] + side * w * k, e[2] + (inn ? 10 : 4)), inn ? h.hv([m * 0.3, 0, 1]) : null); if (!q) continue; const d = unit(add(add(h.hv([m * 0.75, side * (inn ? 0.1 : 0.45), inn ? 0.9 : 0.35]), q.n, 0.35), [g() * 0.25, g() * 0.25, g() * 0.25])); const c = inn ? [0.42, 0.34, 0.25] : WHITE; H.hair(q, [[0, d], [1, unit(add(d, h.hv([m * 0.8, 0, 0])))]], inn ? 0.016 + 0.02 * rnd() : 0.009 + 0.010 * rnd(), 0.0003, c, c, { lift: 0.9, thin: 1 }); }
    // lashes: long and black, thick above, few below
    for (let i = 0; i < 150; i++) { const low = i >= 112, u = low ? rnd() : (i + rnd()) / 112, a = mix(-34, 31, u), c = h.H(m * 78, 0, 0), out = h.hv([m * cos(0.38), 0, sin(0.38)]), side = h.hv([-m * sin(0.38), 0, cos(0.38)]), e = (low ? -13.8 : 15.6) * Math.sqrt(max(0.04, 1 - (a / 37) ** 2)), root = add(add(add(c, side, a * 0.001 * h.scale), h.hv([0, 1, 0]), e * 0.001 * h.scale), out, (low ? 26 : 29.5) * Math.sqrt(max(0.1, 1 - (a / 46) ** 2)) * 0.001 * h.scale), long = (low ? 0.016 : 0.034 + 0.018 * (1 - (a / 36) ** 2)) * (0.8 + 0.3 * rnd()), d0 = unit(add(add(out, side, a * 0.016), h.hv([0, low ? -0.5 : -0.10, 0]))), d1 = unit(add(d0, h.hv([0, low ? -0.3 : 0.55, 0]))); const q = { p: root, n: out, bones: [[f.index[(low ? 'lidD' : 'lidU') + S], 1]], ao: 0.8 }; H.hair(q, [[0, d0], [0.6, d0], [1, d1]], long, 0.00042, [0.006, 0.005, 0.005], [0.008, 0.006, 0.006], { lift: 0.4 }); }
    // feelers of the lips and a few long hairs over the eye
    for (let i = 0; i < 70; i++) { const up = rnd() < 0.55, q = H.root(h.H(m * (18 + 34 * rnd()), up ? -20 - 30 * rnd() : -84 - 14 * rnd(), up ? 300 + 70 * rnd() : 270 + 60 * rnd()), null); if (!q) continue; const d = unit(add(add(q.n, h.hv([0, -0.5, 0.35])), [g() * 0.3, g() * 0.3, g() * 0.3])); H.hair(q, [[0, d], [1, unit(add(d, [0, -0.5, 0]))]], 0.022 + 0.03 * rnd(), 0.00016, [0.05, 0.035, 0.025], [0.10, 0.07, 0.05], { lift: 1 }); }
  });
}
export const eyes = f => [1, -1].map(m => ({ m, bone: f.index['eye' + (m > 0 ? 'L' : 'R')], c: f.head.H(m * 78, 0, 0), r: 0.0268 * f.head.scale, out: unit(f.head.hv([m * cos(0.40), -0.10, sin(0.40)])), up: f.head.hv([0, 1, 0]), iris: [0.030, 0.014, 0.0065] }));
// The lids: how much a place of the skin near an eye goes with the upper (+) and the lower (-) lid
export function lids(f, p) { for (const m of [1, -1]) { const h = f.head.local(p), d = [h[0] * m - 78, h[1], h[2]], l = hypot(...d); if (h[0] * m < 30 || l > 52) continue; const out = (d[0] * cos(0.38) + d[2] * sin(0.38)) / l; if (out < -0.15) continue; const e = Math.asin(clamp(d[1] / l, -1, 1)) / DEG, k = smooth(52, 36, l) * smooth(-0.15, 0.2, out); return { S: m > 0 ? 'L' : 'R', up: e > 0 ? smooth(74, 30, e) * k : 0, low: e <= 0 ? smooth(-70, -26, e) * k : 0 }; } return null; }
