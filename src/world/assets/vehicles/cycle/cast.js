// Small cast wheels of a scooter: air tyre with a diamond tread, five flat spokes, drum brake in the hub. Axle along x, turns about x.
import { Buf, face, mixd, sheet, spin, turnedAt } from './tools.js';
import { C } from './look.js';
const { PI, cos, sin, abs } = Math;

// Outline of a tyre of the radius R and half its width w, from the bead on the left over the tread to the bead on the right: [x, r]
const belly = (R, w, n) => Array.from({ length: n + 1 }, (_, i) => { const a = mixd(-2.05, 2.05, i / n), s = sin(a), c = cos(a); return [w * Math.sign(s) * abs(s) ** 0.88, R - w + w * c]; });
export function tyre(b, R, w, seg, n = 12) { b.use(C.tyre); const P = belly(R, w, n); spin(b, P, seg, { mats: P.slice(1).map((_, i) => i < n * 0.22 || i >= n * 0.78 ? C.wall : C.tyre) }); }
// Grooves of the tread: thin dark lines that run obliquely over it and cross in the middle.
export function tread(b, R, w, count, arrow = false) {
  b.use(C.dark); const T = [-1.15, -0.62, 0, 0.62, 1.15], half = 0.0010, on = (a, p) => { const s = sin(a), c = cos(a), r = R - w + w * c + 0.0003; return [w * Math.sign(s) * abs(s) ** 0.88, r * sin(p), r * cos(p), s, c * sin(p), c * cos(p)]; };
  for (let i = 0; i < count; i++) for (const g of arrow ? [0] : [-1, 1]) { const id = T.map(a => [-1, 1].map(u => { const q = on(a, (i + 0.25 * g) / count * 2 * PI + (arrow ? abs(a) * 0.20 : g * a * 0.115) + u * half / R); return b.v(...q); })); for (let k = 0; k < T.length - 1; k++) { face(b, id[k][0], id[k + 1][0], id[k + 1][1]); face(b, id[k][0], id[k + 1][1], id[k][1]); } }
}
export const FRONT = { R: 0.159, w: 0.0285 }, REAR = { R: 0.1296, w: 0.0310 };

export function castWheel(lod) {
  const b = new Buf(lod ? 512 : 4096, lod ? 2048 : 12288), { R, w } = FRONT, hi = !lod;
  if (!hi) {
    b.use(C.tyre); spin(b, [[-0.018, 0.106], [-0.0285, 0.128], [-0.019, 0.150], [0, R], [0.019, 0.150], [0.0285, 0.128], [0.018, 0.106]], 16); b.use(C.black); spin(b, [[0.018, 0.107], [0.012, 0.0855], [-0.012, 0.0855], [-0.018, 0.107]], 14);
    for (let k = 0; k < 5; k++) { const a = k / 5 * 2 * PI + 0.35, s = sin(a), c = cos(a); for (const g of [-1, 1]) { const id = [[0.040, 0.0110], [0.088, 0.0070], [0.088, -0.0070], [0.040, -0.0110]].map(([r, t]) => b.v(g * 0.009, s * r + c * t, c * r - s * t, g, 0, 0)); face(b, id[0], id[1], id[2]); face(b, id[0], id[2], id[3]); } } b.use(C.matt); spin(b, [[-0.034, 0.001], [-0.032, 0.047], [0.030, 0.047], [0.034, 0.001]], 10); return b;
  }
  tyre(b, R, w, 56, 14); tread(b, R, w, 26);
  // rim: a shallow bed between two rounded lips
  b.use(C.black); spin(b, [[0.0185, 0.1090], [0.0200, 0.1062], [0.0205, 0.1040], [0.0190, 0.1015], [0.0165, 0.0990], [0.0140, 0.0900], [0.0128, 0.0868], [0.0105, 0.0852], [0, 0.0848], [-0.0105, 0.0852], [-0.0128, 0.0868], [-0.0140, 0.0900], [-0.0165, 0.0990], [-0.0190, 0.1015], [-0.0205, 0.1040], [-0.0200, 0.1062], [-0.0185, 0.1090]], 56);
  // spokes: narrower towards the rim, a groove along the middle of each side
  for (let k = 0; k < 5; k++) { const P = [[0.0440, 0.0130, 0.0125], [0.0500, 0.0106, 0.0122], [0.0600, 0.0088, 0.0114], [0.0700, 0.0077, 0.0108], [0.0790, 0.0078, 0.0106], [0.0875, 0.0110, 0.0112]], put = (r, t, x) => { const a = k / 5 * 2 * PI + 0.35 + (r - 0.088) * 6.5, s = sin(a), c = cos(a); return [x, s * r + c * t, c * r - s * t]; };
    const sec = [[1, 0.74], [0.80, 1], [0.62, 1], [0.48, 0.42], [-0.48, 0.42], [-0.62, 1], [-0.80, 1], [-1, 0.74], [-1, -0.74], [-0.80, -1], [-0.62, -1], [-0.48, -0.42], [0.48, -0.42], [0.62, -1], [0.80, -1], [1, -0.74]]; b.use(C.black); sheet(b, sec.length, P.length, (i, j) => put(P[j][0], P[j][1] * sec[i][0], P[j][2] * sec[i][1]), { wrapU: true }); }
  // drum of the brake with its cooling rib, cap with six screws, lever on the left; valve
  spin(b, [[0.0400, 0.0120], [0.0400, 0.0120], [0.0388, 0.0260], [0.0370, 0.0360], [0.0325, 0.0442], [0.0255, 0.0492], [0.0170, 0.0508], [0.0060, 0.0510], [0.0060, 0.0510], [0.0050, 0.0540], [-0.0050, 0.0540], [-0.0060, 0.0510], [-0.0060, 0.0510], [-0.0200, 0.0506], [-0.0220, 0.0550], [-0.0290, 0.0550], [-0.0312, 0.0520], [-0.0330, 0.0200], [-0.0400, 0.0120]], 32); for (let k = 0; k < 6; k++) { const a = k / 6 * 2 * PI + 0.2; turnedAt(b, [0.0378, 0.0300 * sin(a), 0.0300 * cos(a)], [1, 0, 0], [[-0.002, 0.0042], [0.0012, 0.0040], [0.0012, 0.0040], [0.0012, 0.0022], [-0.0008, 0.0020], [-0.0008, 0]], 7, C.matt); }
  turnedAt(b, [0.0040, -0.0850, 0], [0.28, 1, 0], [[-0.004, 0.0046], [0.004, 0.0046], [0.004, 0.0046], [0.006, 0.0030], [0.018, 0.0030], [0.018, 0.0036], [0.025, 0.0036], [0.025, 0]], 8, C.cable); return b;
}
// The small wheel at the back sits under its hood and is part of the frame: it looks the same however it turns.
export function rearWheel(b, y, z, lod) {
  const t = new Buf(1024, 4096), { R, w } = REAR; if (lod) { t.use(C.tyre); spin(t, [[-0.0265, 0.086], [-0.0270, 0.103], [-0.015, 0.123], [0, R], [0.015, 0.123], [0.0270, 0.103], [0.0265, 0.086]], 14); t.use(C.matt); for (const g of [-1, 1]) spin(t, [[g * 0.022, 0.087], [g * 0.024, 0.001]], 12); }
  else { tyre(t, R, w, 44, 12); tread(t, R, w, 30, true); for (const g of [-1, 1]) { const P = [[0.0215, 0.0880], [0.0235, 0.0850], [0.0235, 0.0820], [0.0195, 0.0790], [0.0195, 0.0790], [0.0205, 0.0640], [0.0235, 0.0620], [0.0240, 0.0480], [0.0265, 0.0460], [0.0275, 0.0240], [0.0400, 0.0150]].map(([x, r]) => [g * x, r]); t.use(C.matt); spin(t, P, 32); for (let k = 0; k < 6; k++) { const a = k / 6 * 2 * PI; turnedAt(t, [g * 0.0255, 0.0540 * sin(a), 0.0540 * cos(a)], [g, 0, 0], [[-0.003, 0.0040], [0.0010, 0.0038], [0.0010, 0.0038], [0.0010, 0]], 6, C.aluD); } } }
  b.add(t, [1, 0, 0, 0, 0, 1, 0, y, 0, 0, 1, z]);
}
