// What the Milan car runs on: cast side frames outside the wheels with coil springs in a long window, round bearing boxes with bolted lids, a long tension spring, a bolster on leaf springs; and the boxes, tanks and cables under the floor.
import { TRUCK, BASE, WHEEL, W, ZA, CORNER, NOSE, q4 } from './milan.shape.js';
import { wheel, spring } from './bogie.js';
import { Mesher } from '../../../kit.js';
import { round3, rivets, brick, bend, roundPoly, span, sin, cos, PI, abs } from './shape.js';

export const rolling = (m, q) => wheel(m, q, { r: WHEEL, hub: 0.085, face: 'web', w: 0.040, bolts: 0, paint: { color: '#3a322c', kind: 'PLAIN', rough: 0.85 }, flange: 0.024, round: 20 });

// Lid of a bearing box: a disc with a flat edge above and below
function lid(m, q, F, z) {
  const r = 0.177, h = 0.131, y = 0.334, X = [1, 0, 0], n = q ? 8 : 20, at = (d, u, v) => [d, y + v, z + u], P = Array.from({ length: n }, (_, i) => { const a = (i + 0.5) / n * 2 * PI; return [cos(a) * r, Math.max(-h, Math.min(h, sin(a) * r))]; });
  m.use(F.cast); round3(m, [0.985, y, z], X, q ? [[0.17, 0], [0.17, 0.10]] : [[0.186, 0], [0.183, 0.055], [0.168, 0.085], [0.168, 0.105]], q ? 8 : 16); m.use(F.lid); const c = m.vert(at(1.118, 0, 0), X), id = P.map(([u, v]) => m.vert(at(1.118, u * 0.985, v * 0.985), X)); for (let i = 0; i < n; i++) m.face(c, id[(i + 1) % n], id[i]);
  for (let i = 0; i < n; i++) { const a = P[i], b = P[(i + 1) % n], o = [0, (a[1] + b[1]) / 2, (a[0] + b[0]) / 2], l = Math.hypot(o[1], o[2]); q4(m, at(1.088, ...a), at(1.088, ...b), at(1.118, b[0] * 0.985, b[1] * 0.985), at(1.118, a[0] * 0.985, a[1] * 0.985), o.map(v => v / l)); } if (q) return;
  rivets(m, [[-0.102, 0.108], [0.094, 0.108], [-0.155, 0.002], [0.155, -0.004], [-0.098, -0.112], [0.098, -0.112]].map(([u, v]) => [at(1.117, u, v), X]), 0.0125, 0.016, 6); m.use(F.cast); m.rod(at(1.04, 0, -0.150), at(1.04, 0, -0.176), 0.012, 6, { caps: true }); // plug under the box
}
const FRAME = [[-0.985, 0.225], [-0.985, 0.532], [-0.66, 0.532], [-0.62, 0.543], [0.62, 0.543], [0.66, 0.532], [0.985, 0.532], [0.985, 0.225], [0.90, 0.150], [0.70, 0.160], [0.53, 0.119], [-0.53, 0.119], [-0.70, 0.160], [-0.90, 0.150]], WINDOW = [[-0.578, 0.216], [0.578, 0.216], [0.578, 0.424], [-0.578, 0.424]];
// Plate with chamfered front edges, drawn flat in x and y and extruded towards +z; what nobody sees, its back, is left away
const cut = (O, depth, bevel, holes = []) => { const t = new Mesher(); t.extrude(O, depth, { bevel, holes }); const I = []; for (let i = 0; i < t.idx.length; i += 3) if (t.nor[t.idx[i] * 3 + 2] > -0.3) I.push(t.idx[i], t.idx[i + 1], t.idx[i + 2]); t.idx = I; return t; };
export function truck(m, q, F) {
  const a = BASE / 2; let side = null, block = null; m.use(F.cast);
  for (const z of [-a, a]) m.rod([-0.9, WHEEL, z], [0.9, WHEEL, z], 0.055, q ? 5 : 8, { caps: false });
  brick(m, 1.72, 0.17, 0.26, { at: [0, 0.52, 0], bevel: q ? 0 : 0.02 }); m.rod([0, 0.55, 0], [0, 0.70, 0], 0.17, q ? 6 : 12); if (q) m.box(1.0, 0.30, 0.9, { at: [0, 0.38, 0] }); else for (const s of [-1, 1]) { round3(m, [-0.44, 0.355, s * 0.40], [1, 0, 0], [[0, 0.02], [0.14, 0], [0.19, 0.04], [0.19, 0.78], [0.14, 0.82], [0, 0.80]].reverse(), 10); }
  m.mirrorX(M => {
    M.use(F.cast); if (q) { M.box(0.10, 0.10, 1.96, { at: [0.955, 0.482, 0] }); M.box(0.10, 0.09, 1.2, { at: [0.955, 0.168, 0] }); for (const s of [-1, 1]) { M.box(0.10, 0.33, 0.36, { at: [0.96, 0.36, s * 0.80] }); M.box(0.10, 0.20, 0.10, { at: [0.955, 0.32, s * 0.475] }); lid(M, q, F, s * a); } return; }
    // the frame lies in the plane of z and y: drawn flat, then turned to look outwards
    const put = (t, p) => M.at({ p, r: [0, PI / 2, 0] }, () => { const n0 = M.count; for (let i = 0; i < t.count; i++) M.vert([t.pos[i * 3], t.pos[i * 3 + 1], t.pos[i * 3 + 2]], [t.nor[i * 3], t.nor[i * 3 + 1], t.nor[i * 3 + 2]]); for (let i = 0; i < t.idx.length; i += 3) M.face(n0 + t.idx[i], n0 + t.idx[i + 1], n0 + t.idx[i + 2]); }); put(side ??= cut(roundPoly(FRAME.map(([z, y]) => [-z, y]).reverse(), [0.07, 0.10, 0.12, 0.12, 0.12, 0.12, 0.10, 0.07, 0, 0, 0.05, 0.05, 0, 0], 1), 0.095, 0.007, [roundPoly(WINDOW.map(([z, y]) => [-z, y]).reverse(), [0, 0, 0.085, 0.085], 3)]), [0.905, 0, 0]);
    for (const s of [-1, 1]) { const z = s * a; M.use(F.cast); put(block ??= cut(roundPoly([[-0.165, 0.20], [0.165, 0.20], [0.165, 0.528], [-0.165, 0.528]], [0, 0, 0.055, 0.055], 2), 0.045, 0.006), [0.985, 0, z]); lid(M, q, F, z);
      const Z = s * 0.475; M.use(F.coil); spring(M, 0.958, Z, 0.243, 0.412, 0.062, 5, 8); M.use(F.cast); round3(M, [0.958, 0.213, Z], [0, 1, 0], [[0.070, 0], [0.072, 0.036], [0.058, 0.038]], 9); round3(M, [0.958, 0.404, Z], [0, 1, 0], [[0.064, 0], [0.062, 0.028], [0.034, 0.047], [0, 0.050]], 9);
      M.use(F.cast); const x1 = 0.93, y0 = 0.310, zc = -0.055 + s * 0.052; M.rod([x1, y0, zc - 0.046], [x1, y0, zc + 0.046], 0.026, 8, { caps: true }); const L = [[x1, y0 + 0.026], [0.80, 0.372], [0.62, 0.402], [0.40, 0.410]]; for (let i = 0; i < 3; i++) { const [x0, h0] = L[i], [x2, h2] = L[i + 1]; q4(M, [x0, h0, zc - 0.044], [x0, h0, zc + 0.044], [x2, h2, zc + 0.044], [x2, h2, zc - 0.044], [0.3, 1, 0]); q4(M, [x0, h0 - 0.055, zc - 0.044], [x0, h0 - 0.055, zc + 0.044], [x2, h2 - 0.075, zc + 0.044], [x2, h2 - 0.075, zc - 0.044], [0, -1, 0]); for (const k of [-1, 1]) q4(M, [x0, h0 - 0.055, zc + k * 0.044], [x0, h0, zc + k * 0.044], [x2, h2, zc + k * 0.044], [x2, h2 - 0.075, zc + k * 0.044], [0, 0, k]); } M.use(F.bare); rivets(M, [[[x1, y0, zc + s * 0.047], [0, 0, s]]], 0.011, 0.010, 6); }
    // tension spring over the window: hook, coils, threaded rod with its nut
    M.use(F.coil); const P = [[0.009, 0]]; for (let i = 0; i <= 18; i++) P.push([i % 2 ? 0.0245 : 0.0195, 0.006 + i * 0.0272]); P.push([0.009, 0.500]); round3(M, [1.022, 0.508, -0.386], [0, 0, 1], [...P].reverse(), 6); M.tube(bend([[1.004, 0.525, -0.462], [1.022, 0.525, -0.440], [1.022, 0.508, -0.41], [1.022, 0.508, -0.38]], 0.012, 2), 0.007, 5, {}); M.use(F.bare); M.rod([1.022, 0.507, 0.11], [1.022, 0.504, 0.375], 0.0075, 5, { caps: true }); M.use(F.cast); brick(M, 0.055, 0.050, 0.014, { at: [1.018, 0.505, 0.245], bevel: 0.003 }); M.rod([1.022, 0.505, 0.255], [1.022, 0.505, 0.275], 0.016, 6, { caps: true });
    // gusset and spring pot on the top beam
    M.quad([0.985, 0.540, 0.585], [0.985, 0.540, 0.425], [0.985, 0.665, 0.425], [0.985, 0.655, 0.452], [1, 0, 0]); q4(M, [0.985, 0.655, 0.452], [0.985, 0.540, 0.585], [0.965, 0.540, 0.585], [0.965, 0.655, 0.452], [0, 0.7, 0.7]); round3(M, [0.955, 0.54, -0.462], [0, 1, 0], [[0.052, 0], [0.052, 0.03], [0.036, 0.036], [0.036, 0.105], [0, 0.107]], 9);
  }); return m;
}
// Under the floor: a dark pan that closes the body, sills, resistor boxes, air tanks, cables, guards before the wheels
export function below(m, q, F) {
  m.use(F.under); const y = 0.700, zs = q ? [-ZA, ZA] : span(-ZA, ZA, 4); for (let i = 0; i < zs.length - 1; i++) q4(m, [-W + 0.02, y, zs[i]], [W - 0.02, y, zs[i]], [W - 0.02, y, zs[i + 1]], [-W + 0.02, y, zs[i + 1]], [0, -1, 0]);
  for (const e of [0, 1]) { const s = e ? 1 : -1, [cx, cz] = CORNER[e], [nx, nz] = NOSE[e]; q4(m, [-W + 0.02, y, s * ZA], [W - 0.02, y, s * ZA], [cx, y, cz], [-cx, y, cz], [0, -1, 0]); q4(m, [-cx, y, cz], [cx, y, cz], [nx, y, nz], [-nx, y, nz], [0, -1, 0]); }
  m.use(F.beam); for (const s of [-1, 1]) m.box(0.07, 0.13, 9.0, { at: [s * 0.46, 0.60, 0] });
  // right: resistor box with a louvred front, its label red; left: a longer one behind the front truck, two tanks, the compressor
  const box = (x0, x1, y0, y1, z0, z1) => m.box(x1 - x0, y1 - y0, z1 - z0, { at: [(x0 + x1) / 2, (y0 + y1) / 2, (z0 + z1) / 2] }); m.use(F.under); box(0.35, 1.00, 0.33, 0.66, -2.17, -1.57); box(0.35, 1.0, 0.30, 0.345, -2.20, -1.55); box(0.55, 1.0, 0.30, 0.66, -1.285, -1.250); box(-0.98, -0.32, 0.27, 0.66, -2.25, -1.36); if (q) { box(-0.90, -0.62, 0.39, 0.62, 0.75, 1.70); box(-0.90, -0.55, 0.36, 0.64, -0.62, 0.05); } else {
    m.use(F.beam); for (let i = 0; i < 7; i++) m.box(0.008, 0.012, 0.50, { at: [1.002, 0.385 + i * 0.03, -1.87] }); m.use({ color: '#8c1f1f', kind: 'PLAIN', rough: 0.5 }); m.quad([1.0045, 0.545, -1.80], [1.0045, 0.545, -1.94], [1.0045, 0.600, -1.94], [1.0045, 0.600, -1.80], [1, 0, 0]); m.use(F.under);
    m.at({ p: [-0.76, 0.51, 0.72], r: [PI / 2, 0, 0] }, () => m.revolve([[0, 0], [0.07, 0.01], [0.105, 0.05], [0.108, 0.90], [0.07, 0.945], [0, 0.955]], 12)); m.at({ p: [-0.74, 0.50, -0.70], r: [PI / 2, 0, 0] }, () => m.revolve([[0, 0], [0.115, 0.0], [0.115, 0.16], [0.085, 0.17], [0.085, 0.42], [0.115, 0.43], [0.115, 0.60], [0, 0.60]], 12)); for (const z of [0.95, 1.42]) { m.tube(span(0, PI, 7).map(t => [-0.76 + cos(t) * 0.112, 0.51 - sin(t) * 0.112, z]), 0.008, 4, { up: [0, 0, 1] }); }
    m.use(F.cable); for (let i = 0; i < 4; i++) { const z0 = 0.02 + i * 0.13, d = 0.10 + 0.05 * abs(sin(i * 2.1)); m.tube(span(0, 1, 7).map(t => [-0.86 + i * 0.05, 0.62 - 4 * d * t * (1 - t) * 1.6, z0 + t * (0.55 + 0.1 * i)]), 0.012, 5, {}); } }
  // curved guards before and behind the trucks
  m.use(F.under); for (const [s, z] of [[-1, -5.02], [-1, -2.32], [1, 2.30], [1, 5.0]]) { if (q && abs(z) < 3) continue; const d = Math.sign(abs(z) - TRUCK) * s; for (const x of [-0.7525, 0.7525]) { const P = q ? [[0, 0.64], [0.05, 0.10]] : [[0.0, 0.64], [0.0, 0.42], [0.02, 0.28], [0.07, 0.17], [0.10, 0.11]]; for (let i = 0; i < P.length - 1; i++) { const [a, b] = P[i], [c, e] = P[i + 1], n = [0, 0.4, d]; q4(m, [x - 0.09, b, z + d * a], [x + 0.09, b, z + d * a], [x + 0.09, e, z + d * c], [x - 0.09, e, z + d * c], n); } } }
}
