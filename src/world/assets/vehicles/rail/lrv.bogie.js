// Bogies of the LRV4 and the floor above them, after a photograph taken square to a car on a lift. A bogie is drawn about its middle, front towards -z: welded side frames that arch over the axle boxes and dip under two coil springs,
// chevrons of rubber and steel beside the boxes, a damper between the springs, a bar in front of the wheels, earth contacts with their cables on the axle ends. Each side is the other one turned round.
import { K, END, Y } from './lrv.shape.js';
import { table, lerp, span, PI, sin, cos, abs, max, add, unit, weave, round3, rivets, brick, bend, hose } from './shape.js';
import { F } from './lrv.look.js';
const A = 0.95, R = 0.31, X = [1, 0, 0];
const O = [[0.526, 0.185], [0.526, 0.487], [0.591, 0.584], [0.643, 0.636], [0.696, 0.658], [0.8, 0.665], [0.957, 0.653], [1.114, 0.629], [1.262, 0.598], [1.302, 0.52], [1.302, 0.2]], I = [[0.67, 0.196], [0.69, 0.36], [0.7, 0.452], [0.712, 0.487], [0.735, 0.503], [0.82, 0.503], [0.957, 0.503], [1.09, 0.503], [1.165, 0.503], [1.196, 0.47], [1.23, 0.196]];
const plan = table([[0, 1.092], [0.27, 1.088], [0.35, 1.066], [0.41, 1.016], [0.47, 0.99], [0.54, 0.985]]), high = table([[0, 0.188], [0.078, 0.188], [0.171, 0.205], [0.25, 0.251], [0.316, 0.317], [0.408, 0.336], [0.46, 0.389], [0.526, 0.487]]), low = table([[0, 0.142], [0.078, 0.142], [0.302, 0.153], [0.526, 0.185]]);

// Wheel with a rubber ring between its tyre and its body; the axle box hides the hub. Axle along x, face towards +x, x = 0 over the middle of the rail head
export function wheel(m, q) {
  const O = [0, 0, 0]; if (q > 1) { m.use(F.rim); round3(m, O, X, [[R, -0.06], [R, 0.05], [R, 0.05]], 10); m.use(F.under); round3(m, O, X, [[R - 0.015, 0.05], [0, 0.05]], 10); return m; }
  const seg = q ? 14 : 22; m.use(F.tyre); round3(m, O, X, [[R + 0.026, -0.062], [R + 0.025, -0.046], [R + 0.002, -0.03], [R - 0.002, 0.05]], seg); m.use({ ...F.rust, rough: 0.7, metal: 0.3 }); round3(m, O, X, [[R - 0.002, 0.05], [R - 0.01, 0.058], [R - 0.055, 0.058]], seg); m.use(F.dull); round3(m, O, X, q ? [[R - 0.055, 0.056], [0, 0.04]] : [[R - 0.055, 0.046], [R - 0.068, 0.036], [0.1, 0.034], [0, 0.034]], seg); m.use(F.under); round3(m, O, [-1, 0, 0], [[R + 0.02, 0.06], [0, 0.05]], 12);
  if (!q) { m.use(F.rim); rivets(m, Array.from({ length: 10 }, (_, i) => { const a = i / 10 * 2 * PI; return [[0.035, sin(a) * 0.222, cos(a) * 0.222], X]; }), 0.0085, 0.006, 4); } return m;
}
// The half of a coil spring that shows, each turn a little slanted
function spring(m, x, z, y0, y1, r, wire, turns) { const p = (y1 - y0 - wire * 2) / turns, U = [-0.35, 0, 0.35, 0.65].map(v => v * PI), W = span(-1.75, 1.75, 4); for (let i = 0; i < turns; i++) { const id = U.map(u => W.map(w => { const n = [cos(w) * cos(u), sin(u), sin(w) * cos(u)]; return m.vert([x + cos(w) * r + n[0] * wire, y0 + wire + p * (i + 0.5 + w / (2 * PI)) + n[1] * wire, z + sin(w) * r + n[2] * wire], n); })); for (let j = 0; j < 3; j++) for (let k = 0; k < 4; k++) { const a = id[j][k], b = id[j][k + 1], c = id[j + 1][k + 1], d = id[j + 1][k]; m.face(a, c, b); m.face(a, d, c); } } }

function flank(m, q, front, rear) {
  const X0 = 0.985; m.use(F.frame);
  for (const e of [-1, 1]) {
    const P = (L, x) => L.map(([z, y]) => [x, y, z * e]); if (q) { const k = (_, i) => i % 2 === 0 || i === 1 || i === 9; weave(m, [P(O.filter(k), X0), P(I.filter(k), X0)], { out: X }); continue; }
    const in1 = O.map((p, i) => [lerp(p[0], I[i][0], 0.1), lerp(p[1], I[i][1], 0.1)]), up = (z, y) => p => [0, p[1] - y, p[2] - z * e]; weave(m, [P(O, X0 - 0.11), P(O, X0 - 0.008)], { out: up(0.95, 0.3) }); weave(m, [P(O, X0 - 0.008), P(in1, X0), P(I, X0 - 0.004)], { out: X, fix: { 0: O.map(([z, y]) => unit([0.75, y - 0.35, (z - 0.9) * e])), 1: O.map(() => X), 2: O.map(() => X) } }); m.use(F.grime); weave(m, [P(I, X0 - 0.11), P(I, X0 - 0.004)], { out: p => [0, 0.36 - p[1], 0.95 * e - p[2]] }); m.use(F.frame);
  }
  const Z = q ? [-0.526, -0.36, -0.2, 0.2, 0.36, 0.526] : [-0.526, -0.45, -0.38, -0.3, -0.13, 0.13, 0.3, 0.38, 0.45, 0.526], tray = (dx, y) => Z.map(z => [plan(abs(z)) + dx, y(abs(z)), z]);
  weave(m, q ? [tray(0, low), tray(0, high)] : [tray(-0.1, low), tray(-0.008, low), tray(0.002, z => (low(z) + high(z)) / 2), tray(-0.008, high), tray(-0.12, high)], { out: X });
  if (q) { m.use(F.iron); for (const z of [-0.2, 0.2]) m.cyl(0.1, 0.1, 0.36, 7, { at: [0.985, 0.285, z], caps: false }); m.use(F.grime); for (const e of [-1, 1]) m.box(0.12, 0.2, 0.44, { at: [0.93, 0.3, e * A] }); m.box(0.014, 0.05, 0.66, { at: [1.1, 0.156, -A * 0.96] }); m.box(0.014, 0.05, 0.66, { at: [1.1, 0.156, A * 0.96] }); return; }
  for (const z of [-0.2, 0.2]) { // springs in their cups, with the plates of the bolster on top
    m.use(F.cup); m.cyl(0.1, 0.1, 0.085, 10, { at: [0.985, 0.2, z], caps: false }); m.use(F.gap); m.cyl(0.066, 0.066, 0.33, 5, { at: [0.975, 0.28, z], caps: false }); m.use(F.coil); spring(m, 0.985, z, 0.285, 0.6, 0.08, 0.0165, 6); m.use(F.dull); round3(m, [0.985, 0.594, z], [0, 1, 0], [[0.094, 0], [0.083, 0.045]], 9);
    m.use(F.frame); m.box(0.2, 0.026, 0.215, { at: [0.985, 0.655, z] }); const front = (y, h, w, d, x) => m.quad([x, y, z + d + w / 2], [x, y, z + d - w / 2], [x, y + h, z + d - w / 2], [x, y + h, z + d + w / 2], X); m.use(F.steel); front(0.637, 0.006, 0.19, 0, 1.0862); m.use(F.rim); for (const d of [-0.075, 0.075]) front(0.612, 0.03, 0.02, d, 1.07);
  }
  m.use(F.frame); m.box(0.09, 0.14, 0.05, { at: [0.93, 0.605, -0.335] }); m.box(0.09, 0.11, 0.05, { at: [0.93, 0.62, 0.335] }); // damper with its eyes and the arms that hold it
  m.use(F.black); m.at({ p: [1.0, 0, 0] }, () => m.revolve([[0.028, 0.2], [0.028, 0.335], [0.036, 0.336], [0.036, 0.56], [0.02, 0.61]], 7)); m.use(F.cup); m.rod([1.0, 0.592, -0.075], [1.0, 0.592, 0.075], 0.014, 5); for (const e of [-1, 1]) m.rod([1.0, 0.57, 0.062 * e], [1.0, 0.63, 0.062 * e], 0.014, 4, { caps: false }); m.use(F.pale); m.quad([1.037, 0.4, 0.019], [1.037, 0.4, -0.019], [1.037, 0.482, -0.019], [1.037, 0.482, 0.019], X);
  for (const e of [-1, 1]) {
    const c = e * A, gold = e < 0 ? front : rear; m.use(F.grime); m.box(0.15, 0.215, 0.25, { at: [0.9, 0.298, c] }); m.cyl(0.052, 0.052, 0.1, 6, { at: [0.93, 0.4, c], caps: false }); m.use(F.steel); m.quad([1.0, 0.495, c + 0.103], [1.0, 0.495, c - 0.103], [1.0, 0.502, c - 0.103], [1.0, 0.502, c + 0.103], X);
    for (const s of [-1, 1]) { // chevrons: the plates lean outwards towards their feet
      const z = (t, k) => c + s * (lerp(0.128, 0.172, t) + k * lerp(0.082, 0.086, t)), slab = (k0, k1, x, top, foot) => m.quad(...(s > 0 ? [[x, foot, z(1, k1)], [x, foot, z(1, k0)], [x, top, z(0, k0)], [x, top, z(0, k1)]] : [[x, foot, z(1, k0)], [x, foot, z(1, k1)], [x, top, z(0, k1)], [x, top, z(0, k0)]]), X);
      m.use(F.dull); slab(0, 0.2, 0.965, 0.452, 0.19); slab(0.42, 0.62, 0.972, 0.468, 0.2); m.use(F.grime); slab(0.2, 0.42, 0.95, 0.46, 0.196); slab(0.62, 0.86, 0.955, 0.476, 0.205); m.use(F.steel); slab(0.86, 0.95, 0.975, 0.492, 0.196);
    }
    m.use(F.grime); rivets(m, [-1, 1].map(s => [[0.968, 0.165, c + s * 0.078], X]), 0.034, 0.014, 6); m.use(F.gap); rivets(m, [-1, 1].map(s => [[0.982, 0.163, c + s * 0.078], X]), 0.013, 0.001, 5); // eyes under the box
    m.use(gold ? F.brass : F.dull); round3(m, [0.974, 0.3, c], X, gold ? [[0.1, 0], [0.099, 0.022], [0.087, 0.026], [0.084, 0.074], [0, 0.078]] : [[0.108, 0], [0.104, 0.016], [0.086, 0.02], [0, 0.031]], 11); m.use(F.rim); rivets(m, [[1, 1], [1, -1], [-1, -1], [-1, 1]].map(([y, z]) => [[0.975, 0.3 + y * 0.077, c + z * 0.077], X]), 0.0155, 0.014, 5); if (gold) { m.use(F.iron); rivets(m, [[[1.052, 0.283, c + 0.02], X]], 0.024, 0.032, 7); }
    m.use(F.grime); const g = c - e * 0.04; m.box(0.012, 0.048, 0.66, { at: [1.1, 0.156, g] }); for (const s of [-1, 1]) { m.box(0.03, 0.062, 0.05, { at: [1.092, 0.158, g + s * 0.305] }); m.use(F.rim); rivets(m, [[[1.107, 0.158, g + s * 0.305], X]], 0.0155, 0.009, 5); m.use(F.grime); }
    m.box(0.05, 0.13, 0.05, { at: [0.8, 0.13, e * 0.48] }); // stops between frame and rail
    for (const [z, y, r] of e < 0 ? [[0.57, 0.6, 0.034], [0.515, 0.535, 0.026]] : [[0.56, 0.592, 0.032]]) { m.use(F.dull); hose(m, span(0, 1, 4).map(t => { const a = t * 1.5 * PI - 0.3; return [0.94, y + sin(a) * r * 1.35, e * (z + cos(a) * r)]; }), 0.0075, 3, { caps: false }); }
    m.use(F.dull); round3(m, [0.95, 0.455, e * 0.385], X, [[0.05, 0], [0.047, 0.03], [0, 0.028]], 8); m.use(F.rim); rivets(m, [[[0.976, 0.455, e * 0.385], X]], 0.02, 0.012, 6);
  }
  m.use(F.cable); // cables to the contact and to the sensors of the springs
  if (front) { m.tube(bend([[0.98, 0.5, -0.5], [1.03, 0.47, -0.58], [1.05, 0.28, -0.66], [1.09, 0.2, -0.78], [1.085, 0.262, -0.945]], 0.09, 2), 0.0095, 4); m.use(F.pale); m.box(0.022, 0.026, 0.03, { at: [1.095, 0.236, -0.895] }); m.use(F.cup); m.box(0.03, 0.03, 0.035, { at: [1.04, 0.375, -0.63] }); m.box(0.05, 0.045, 0.06, { at: [0.96, 0.61, -0.4] }); m.use(F.cable); m.tube(bend([[0.985, 0.615, -0.41], [0.99, 0.66, -0.44], [1.0, 0.5, -0.47], [1.03, 0.36, -0.55], [1.045, 0.37, -0.62]], 0.05, 1), 0.0045, 3); }
  if (rear) { m.tube(bend([[0.98, 0.52, 0.5], [1.04, 0.45, 0.6], [1.05, 0.24, 0.7], [1.09, 0.19, 0.84], [1.085, 0.262, 0.945]], 0.09, 2), 0.0095, 4); m.use(F.pale); m.box(0.022, 0.026, 0.03, { at: [1.095, 0.232, 0.905] }); }
  m.use(F.pale); m.quad([X0 + 0.001, 0.558, 0.93], [X0 + 0.001, 0.558, 0.85], [X0 + 0.001, 0.6, 0.85], [X0 + 0.001, 0.6, 0.93], X);
}
// gold: which axle ends of the right side carry an earth contact, front and rear; the left side is the right one turned round
export function bogie(m, q, [front, rear] = [true, false]) {
  for (const s of [0, 1]) m.at({ r: [0, s * PI, 0] }, () => flank(m, q, front, rear));
  m.use(F.under); if (q) { m.box(1.7, 0.2, 0.5, { at: [0, 0.4, 0] }); for (const e of [-1, 1]) m.box(1.4, 0.14, 0.14, { at: [0, R, e * A] }); return m; }
  for (const e of [-1, 1]) { m.rod([-0.86, R, e * A], [0.86, R, e * A], 0.07, 8, { caps: false }); m.at({ p: [e * 0.22, 0.34, e * 0.62], r: [0, 0, PI / 2] }, () => m.cyl(0.19, 0.19, 0.5, 9, { at: [0, -0.25, 0] })); m.box(0.3, 0.4, 0.42, { at: [e * -0.3, 0.33, e * A] }); m.box(1.76, 0.12, 0.16, { at: [0, 0.4, e * 0.34] }); }
  m.box(0.5, 0.4, 1.5, { at: [0, 0.5, 0] }); m.use(F.frame); m.box(1.84, 0.1, 0.5, { at: [0, 0.6, 0] }); m.use(F.grime); m.rod([0, 0.6, 0], [0, 0.82, 0], 0.4, 12, { caps: false }); return m;
}
// Floor over the bogies, the hull between them, the ends of the wheel wells
export function belly(m, q) {
  const w = 1.262, pan = (z0, z1, y) => m.quad([-w, y, z0], [w, y, z0], [w, y, z1], [-w, y, z1], [0, -1, 0]), end = (z, y0, y1, s, x = w) => (s > 0 ? m.quad([-x, y0, z], [x, y0, z], [x, y1, z], [-x, y1, z], [0, 0, 1]) : m.quad([x, y0, z], [-x, y0, z], [-x, y1, z], [x, y1, z], [0, 0, -1]));
  m.use(F.under); m.quad([-0.92, 0.815, -3.25], [0.92, 0.815, -3.25], [1.2, 0.815, -2.56], [-1.2, 0.815, -2.56], [0, -1, 0]); pan(-2.56, 1.2, 0.815); pan(1.2, 5.66, 0.29); pan(5.66, END + 0.02, 0.82); end(1.2, 0.29, 0.815, -1); end(5.66, 0.29, 0.82, 1); end(-1.25, 0.29, 0.815, 1); m.quad([-w, 0.29, -2.5], [w, 0.29, -2.5], [w, 0.29, -1.25], [-w, 0.29, -1.25], [0, -1, 0]); end(-2.5, 0.29, 0.8, -1, 1.2);
  if (q) return m; m.use(F.grime); for (const [x, z, a, b] of [[-0.55, 2.2, 0.9, 1.3], [0.6, 2.0, 0.8, 0.9], [0.1, 4.6, 1.2, 1.5]]) m.box(a, 0.07, b, { at: [x, 0.262, z] });
  m.mirrorX(m => { m.use(F.dull); const P = [[1.262, 0.82, 0.37], [1.262, 0.82, -0.37], [1.262, 0.705, -0.225], [1.262, 0.705, 0.225]]; m.quad(P[3], P[2], P[1], P[0], X); m.quad(P[2], P[3], [1.18, 0.705, 0.225], [1.18, 0.705, -0.225], [0, -1, 0]); m.use(F.rust); m.quad([1.268, 0.79, 0.95], [1.268, 0.79, 0.37], [1.262, 0.822, 0.37], [1.262, 0.822, 0.95], X); m.quad([1.268, 0.79, -0.37], [1.268, 0.79, -0.95], [1.262, 0.822, -0.95], [1.262, 0.822, -0.37], X); m.use(F.cable); m.tube(bend([[1.2, 0.8, -0.42], [1.16, 0.75, -0.43], [1.1, 0.68, -0.46], [1.16, 0.74, -0.75], [1.15, 0.76, -1.1]], 0.05, 2), 0.014, 5); });
  return m;
}
export const PARTS = { wheel: (m, q) => wheel(m, q), bogie: (m, q) => bogie(m, q), belly };
void K; void Y; void add; void max;
