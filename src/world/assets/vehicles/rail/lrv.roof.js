// What stands on the roof of the LRV4 between its two hoods, after photographs from above. Both sections: deck, brackets along the hood, a unit under perforated sheet behind the cab. Section A: pantograph, the large box with two fans,
// two pale boxes at the joint with the cables that cross it. Section B: two large boxes behind each other. The pantograph is raised to the wire, which hangs 5.65 m over the rails.
import { K, END, Y, dome, BASE, RING } from './lrv.shape.js';
import { PI, sin, cos, span, lerp, add, weave, round3, rivets, brick, bend } from './shape.js';
import { F } from './lrv.look.js';
const UP = [0, 1, 0], D = Y.deck, WIRE = 5.645;
const lid = (m, x0, x1, z0, z1, y) => m.quad([x0, y, z1], [x1, y, z1], [x1, y, z0], [x0, y, z0], UP);

export function deck(m, q) {
  m.use(F.deck); m.quad([-1.2, D, END], [1.2, D, END], [1.2, D, K], [-1.2, D, K], UP); if (q) return m;
  // the roof of the cab is a shell: its dark inside, seen from behind
  const I = span(BASE + 3, 2 * RING - BASE - 3, 12), sh = t => I.map(i => { const p = dome(t, i); return [p[0] * 0.975, p[1] - 0.03, p[2]]; }); m.use(F.white); weave(m, [I.map(i => { const p = dome(0, i); return [p[0], p[1], K]; }), sh(0).map(p => [p[0], p[1], K])], { out: [0, 0, 1] }); m.use(F.dull); weave(m, [sh(0).map(p => [p[0], p[1], K]), sh(0.4)], { out: [0, -1, 0] }); const c = sh(0.4), o = m.vert([0, D, c[0][2]], [0, 0, 1]), id = c.map(p => m.vert(p, [0, 0, 1])); for (let i = 0; i < id.length - 1; i++) m.face(o, id[i], id[i + 1]);
  m.mirrorX(m => { m.use(F.box); m.box(0.11, 0.07, 9.1, { at: [1.115, D + 0.035, 2.18] }); m.use(F.clip); for (let i = 0; i < 15; i++) { const z = -2.2 + i * 0.62; m.quad([1.155, D + 0.07, z - 0.02], [1.155, D + 0.07, z + 0.02], [1.176, D + 0.2, z + 0.02], [1.176, D + 0.2, z - 0.02], [-1, 0.2, 0]); } });
  return m;
}
// Long low unit with a perforated top whose edges slope, brackets on its front
function unit(m, q, z0, z1, look, face) {
  const w = 0.7, P = [[z0, D], [z0, 3.4], [z0 + 0.07, 3.462], [z1 - 0.07, 3.462], [z1, 3.4], [z1, D]]; m.use(face); if (!q) { m.use(F.mesh); m.quad([w - 0.03, D + 0.02, z1 + 0.002].map((v, i) => i ? v : -v), [w - 0.03, D + 0.02, z1 + 0.002], [w - 0.03, D + 0.1, z1 + 0.002], [-w + 0.03, D + 0.1, z1 + 0.002], [0, 0, 1]); m.use(face); } m.quad([w, D, z0], [-w, D, z0], [-w, 3.4, z0], [w, 3.4, z0], [0, 0, -1]); m.quad([-w, D, z1], [w, D, z1], [w, 3.4, z1], [-w, 3.4, z1], [0, 0, 1]); for (const s of [-1, 1]) m.polygon((s < 0 ? P.slice().reverse() : P).map(([z, y]) => [s * w, y, z]), [s, 0, 0]);
  m.use(look); weave(m, [[-w, w].map(x => [x, 3.4, z0]), [-w, w].map(x => [x, 3.462, z0 + 0.07])], { out: [0, 1, -1] }); lid(m, -w, w, z0 + 0.07, z1 - 0.07, 3.462); weave(m, [[-w, w].map(x => [x, 3.462, z1 - 0.07]), [-w, w].map(x => [x, 3.4, z1])], { out: [0, 1, 1] }); if (q) return;
  m.use(F.dusty); for (const x of [-0.35, 0, 0.35]) for (const z of [z0 + 0.12, z1 - 0.12]) m.quad([x - 0.02, 3.464, z + 0.025], [x + 0.02, 3.464, z + 0.025], [x + 0.02, 3.464, z - 0.025], [x - 0.02, 3.464, z - 0.025], UP);
  m.use(F.gap); m.quad([w - 0.03, D + 0.02, z0 - 0.002], [-w + 0.03, D + 0.02, z0 - 0.002], [-w + 0.03, D + 0.065, z0 - 0.002], [w - 0.03, D + 0.065, z0 - 0.002], [0, 0, -1]); m.use(F.sheetgrey); for (const x of [-0.55, -0.2, 0.18, 0.55]) m.box(0.03, 0.05, 0.03, { at: [x, 3.34, z0 - 0.012] }); m.use(F.line); for (const x of [-0.35, 0, 0.35]) m.quad([x + 0.003, D + 0.07, z0 - 0.002], [x - 0.003, D + 0.07, z0 - 0.002], [x - 0.003, 3.4, z0 - 0.002], [x + 0.003, 3.4, z0 - 0.002], [0, 0, -1]);
}
// Large flat box: pale worn lid with a rim, seams, two fans under crossed bars at one end
function large(m, q, z0, z1, { top = F.boxtop, body = F.box, fans = 0, seams = [], w = 1.0, y = 3.485 } = {}) {
  m.use(body); m.mirrorX(m => { m.quad([w - 0.04, D + 0.02, z1], [w - 0.04, D + 0.02, z0], [w - 0.03, y - 0.02, z0], [w - 0.03, y - 0.02, z1], [1, 0, 0]); }); m.quad([w - 0.03, D, z0 + 0.02], [-w + 0.03, D, z0 + 0.02], [-w + 0.03, y - 0.02, z0 + 0.02], [w - 0.03, y - 0.02, z0 + 0.02], [0, 0, -1]); m.quad([-w + 0.03, D, z1 - 0.02], [w - 0.03, D, z1 - 0.02], [w - 0.03, y - 0.02, z1 - 0.02], [-w + 0.03, y - 0.02, z1 - 0.02], [0, 0, 1]);
  m.use(top); if (q) m.box(w * 2, 0.03, z1 - z0, { at: [0, y - 0.015, (z0 + z1) / 2] }); else { brick(m, w * 2, 0.034, z1 - z0, { at: [0, y - 0.017, (z0 + z1) / 2], bevel: 0.009 }); m.use(F.line); for (const [a, b, c, d] of seams) lid(m, a, b, c, d, y + 0.0012); m.use(F.dull); for (const x of [-0.9, -0.1, 0.1, 0.9]) for (const z of [z0 + 0.12, z1 - 0.12]) lid(m, x - 0.018, x + 0.018, z - 0.018, z + 0.018, y + 0.0014); }
  if (fans) for (const x of [-0.36, 0.36]) { m.use(F.gap); round3(m, [x, y + 0.002, fans], UP, [[0.27, 0], [0, 0]], 8); if (q) continue; m.use(F.sheetgrey); for (let i = 0; i < 4; i++) { const a = i * PI / 4, c = cos(a) * 0.255, s = sin(a) * 0.255, n = i % 2 ? 0.013 : 0.02, u = -sin(a) * n, v = cos(a) * n; m.quad([x - c + u, y + 0.006, fans - s + v], [x + c + u, y + 0.006, fans + s + v], [x + c - u, y + 0.006, fans + s - v], [x - c - u, y + 0.006, fans - s - v], UP); } }
  if (!q) m.mirrorX(m => { m.use(F.grime); for (let z = z0 + 0.25; z < z1 - 0.2; z += 0.55) m.quad([w - 0.034, 3.24, z + 0.3], [w - 0.034, 3.24, z], [w - 0.03, 3.42, z], [w - 0.03, 3.42, z + 0.3], [1, 0, 0]); });
}
const hose = (m, P, r, seg = 5, b = 0.12) => m.tube(bend(P, b, r > 0.02 ? 2 : 1), r, r > 0.02 ? seg : 3, { caps: false });
const insulator = (m, x, z, y = D + 0.03, h = 0.16) => { m.use(F.china); m.at({ p: [x, y, z] }, () => m.revolve([[0.035, 0], [0.062, h * 0.2], [0.04, h * 0.3], [0.062, h * 0.52], [0.04, h * 0.62], [0.058, h * 0.84], [0.034, h]], 7)); };

export function roofA(m, q) {
  deck(m, q); unit(m, q, -1.45, -0.45, F.mesh, F.unit); large(m, q, 2.4, 5.62, { fans: 4.95, seams: [[-0.006, 0.006, 2.42, 5.6], [-0.99, 0.99, 3.6, 3.612], [-0.99, 0.99, 5.42, 5.43], [0.06, 0.066, 2.42, 5.6]] });
  for (const [a, b] of [[0.38, 1.08], [-1.08, -0.2]]) { m.use(F.box); m.box(b - a, 0.27, 0.92, { at: [(a + b) / 2, D + 0.14, 6.24] }); m.use(F.lid); if (q) m.box(b - a + 0.03, 0.025, 0.96, { at: [(a + b) / 2, 3.49, 6.24] }); else brick(m, b - a + 0.03, 0.028, 0.96, { at: [(a + b) / 2, 3.488, 6.24], bevel: 0.008 }); }
  panto(m, q); if (q) { m.use(F.cable); m.box(0.4, 0.2, 1.2, { at: [0.1, 3.36, 6.3] }); m.box(0.9, 0.1, 0.3, { at: [-0.35, 3.36, 7.0] }); return m; }
  m.use(F.cable); for (let i = 0; i < 5; i++) { const x = 0.27 - i * 0.082, y = 3.4 + (i % 2) * 0.05; hose(m, [[x, 3.24, 5.66], [x - 0.02, y, 5.95], [x - 0.03, y + 0.02, 6.6], [x - 0.12, y, 6.92 + i * 0.045], [-0.62, 3.38, 6.94 + i * 0.05], [-0.8, 3.33, 7.12 + i * 0.03]], 0.03, 5, 0.16); } // cables that cross the joint, held by a frame
  m.use(F.sheetgrey); for (const z of [6.2, 6.58]) { m.box(0.47, 0.018, 0.03, { at: [0.09, 3.515, z] }); for (const x of [-0.14, 0.32]) m.box(0.018, 0.3, 0.03, { at: [x, 3.37, z] }); } for (const s of [-1, 1]) m.rod([0.09 - s * 0.21, 3.522, 6.21], [0.09 + s * 0.21, 3.522, 6.57], 0.007, 4, { caps: false });
  // breaker beside the pantograph, thin wires to it
  m.use(F.box); brick(m, 0.36, 0.17, 0.66, { at: [0.83, D + 0.1, 0.16], bevel: 0.015 }); m.use(F.dull); weave(m, [[-0.12, 0.17], [-0.12, 0.29], [-0.04, 0.33], [0.2, 0.33], [0.3, 0.27], [0.34, 0.17]].map(([z, y]) => [0.66, 1.0].map(x => [x, D + y, z + 0.1])), { out: [0, 1, 0] }); for (const [x, s] of [[0.66, -1], [1.0, 1]]) { const P = [[-0.12, 0.17], [-0.12, 0.29], [-0.04, 0.33], [0.2, 0.33], [0.3, 0.27], [0.34, 0.17]].map(([z, y]) => [x, D + y, z + 0.1]); m.polygon(s < 0 ? P.reverse() : P, [s, 0, 0]); } m.use(F.pale); lid(m, 0.72, 0.8, 0.0, 0.1, D + 0.335); lid(m, 0.86, 0.94, 0.0, 0.1, D + 0.335);
  m.use(F.cable); hose(m, [[0.7, 3.42, 0.42], [0.55, 3.52, 0.55], [0.35, 3.36, 0.62]], 0.012, 4); hose(m, [[-0.72, 3.36, 0.5], [-0.5, 3.24, 0.1], [-0.05, 3.3, 0.0], [0.3, 3.28, 0.35]], 0.011, 4); hose(m, [[-0.95, 3.3, -0.3], [-0.85, 3.42, -0.55], [-1.05, 3.26, -0.85]], 0.012, 4); m.use(F.pale); hose(m, [[1.0, 3.24, -0.5], [1.02, 3.4, -0.75], [0.9, 3.36, -1.0], [0.92, 3.2, -1.15]], 0.013, 4); m.use(F.sheetgrey); m.box(0.2, 0.09, 0.26, { at: [0.94, D + 0.05, -1.0] });
  return m;
}
export function roofB(m, q) {
  deck(m, q); unit(m, q, -1.72, -0.82, F.meshpale, F.unitpale); const s = [];
  large(m, q, -0.02, 1.88, { top: F.slab, body: F.slabside, seams: [[-0.99, 0.99, 0.92, 0.928], [-0.565, -0.555, 0, 1.86], [0.555, 0.565, 0, 1.86], ...s] }); large(m, q, 1.93, 5.03, { top: F.lidworn, fans: 4.36, seams: [[-0.006, 0.006, 1.95, 5.01], [-0.99, 0.99, 3.1, 3.11], [-0.99, 0.99, 4.78, 4.79]] });
  if (q) { m.use(F.box); m.box(1.7, 0.16, 1.2, { at: [0, D + 0.08, 5.9] }); return m; }
  m.use(F.pale); for (const z of [0.72, 1.12]) lid(m, -0.3, 0.3, z - 0.035, z + 0.035, 3.488); // two pale strips on the lid
  m.use(F.box); brick(m, 0.5, 0.17, 0.5, { at: [0.62, D + 0.09, 6.2], bevel: 0.02 }); brick(m, 0.34, 0.2, 0.36, { at: [0.1, D + 0.1, 5.95], bevel: 0.015 }); m.box(0.5, 0.12, 0.7, { at: [-0.72, D + 0.06, 6.1] }); m.use(F.sheetgrey); m.box(0.24, 0.05, 0.2, { at: [0.62, D + 0.2, 6.18] }); m.box(0.2, 0.09, 0.26, { at: [-0.94, D + 0.05, -1.2] }); m.box(0.16, 0.1, 0.12, { at: [0.12, D + 0.24, 5.95] });
  m.use(F.cable); for (let i = 0; i < 4; i++) { const x = 0.05 + i * 0.09; hose(m, [[x, 3.28, 5.05], [x + 0.05, 3.42, 5.4], [x + 0.3 + i * 0.05, 3.42, 5.72 + i * 0.03], [0.62, 3.4, 6.35 + i * 0.05], [0.5, 3.34, 6.74 + i * 0.03]], 0.028, 5, 0.15); } hose(m, [[-0.6, 3.3, 5.05], [-0.62, 3.46, 5.3], [-0.85, 3.34, 5.55], [-0.95, 3.22, 5.95]], 0.035, 5); hose(m, [[-0.35, 3.24, 6.4], [-0.1, 3.36, 6.6], [0.3, 3.28, 6.66]], 0.014, 4); m.use(F.pale); hose(m, [[0.95, 3.22, 5.3], [1.02, 3.42, 5.6], [0.95, 3.3, 5.95]], 0.012, 4); hose(m, [[-0.95, 3.22, -0.5], [-1.02, 3.42, -0.75], [-0.9, 3.3, -1.05]], 0.012, 4);
  return m;
}
export function panto(m, q) {
  const P = [0, 3.55, 1.32], N = [0, 4.495, -0.081], H = [0, 5.55, 2.06], rod = (a, b, r, s = 6, o = {}) => m.rod(a, b, r, q ? 3 : s, { caps: false, ...o });
  m.use(F.arm); rod(P, N, 0.04, 8, { r2: 0.032 }); rod([0.05, 3.62, 0.88], [0.04, 4.42, -0.1], 0.012, 5); const W = t => lerp(0.125, 0.47, t), arm = (s, t) => [s * W(t), lerp(N[1], H[1] - 0.05, t), lerp(N[2], H[2], t)]; for (const s of [-1, 1]) rod(arm(s, 0), arm(s, 1), 0.019, 7); rod([-0.17, N[1], N[2]], [0.17, N[1], N[2]], 0.03, 8, { caps: true }); rod([-0.5, P[1], P[2]], [0.5, P[1], P[2]], 0.036, 8, { caps: true });
  if (!q) { rod(arm(-1, 0.26), arm(1, 0.26), 0.014, 5); rod(arm(-1, 0.28), arm(1, 0.92), 0.004, 3); rod(arm(1, 0.28), arm(-1, 0.92), 0.004, 3); rod([0.0, 4.4, -0.02], [0.02, 5.45, 1.98], 0.008, 4); m.box(0.07, 0.12, 0.09, { at: [0, 4.43, -0.05] }); }
  // head: two strips of carbon on springs, their ends bent down as horns
  rod([-0.55, H[1], H[2]], [0.55, H[1], H[2]], 0.017, 6); const horn = q ? [[-0.86, -0.2], [-0.66, -0.012], [0.66, -0.012], [0.86, -0.2]] : [[-0.88, -0.24], [-0.865, -0.165], [-0.815, -0.085], [-0.735, -0.03], [-0.62, -0.004], [-0.3, 0], [0.3, 0], [0.62, -0.004], [0.735, -0.03], [0.815, -0.085], [0.865, -0.165], [0.88, -0.24]];
  for (const z of [H[2] - 0.165, H[2] + 0.165]) { m.use(F.arm); m.sweep([[-0.016, -0.026], [0.016, -0.026], [0.016, -0.002], [-0.016, -0.002]], horn.map(([x, y]) => [x, WIRE + y, z]), { caps: !q, up: [0, 0, 1] }); if (q) continue; m.use(F.carbon); m.box(1.24, 0.012, 0.036, { at: [0, WIRE - 0.004, z] }); }
  if (q) { m.use(F.box); m.box(1.2, 0.12, 1.1, { at: [0, D + 0.1, 0.9] }); return m; }
  m.use(F.arm); for (const s of [-1, 1]) { m.box(0.03, 0.05, 0.36, { at: [s * 0.55, H[1] + 0.005, H[2]] }); for (const z of [-0.165, 0.165]) m.box(0.045, 0.07, 0.04, { at: [s * 0.55, H[1] + 0.045, H[2] + z] }); }
  // base: frame on four insulators, bearings, lowering drive, springs
  m.use(F.frame2); for (const s of [-1, 1]) { m.box(0.05, 0.055, 1.3, { at: [s * 0.46, 3.39, 0.92] }); brick(m, 0.06, 0.2, 0.16, { at: [s * 0.46, 3.5, 1.32], bevel: 0.02 }); m.box(0.26, 0.03, 0.09, { at: [s * 0.6, 3.385, 1.4] }); m.box(0.26, 0.03, 0.09, { at: [s * 0.6, 3.385, 0.42] }); } m.box(0.98, 0.05, 0.05, { at: [0, 3.39, 0.3] }); m.box(0.98, 0.05, 0.05, { at: [0, 3.39, 1.55] }); m.box(0.05, 0.12, 0.3, { at: [0.12, 3.47, 1.2] }); m.box(0.05, 0.12, 0.3, { at: [-0.12, 3.47, 1.2] });
  for (const s of [-1, 1]) for (const z of [0.42, 1.4]) insulator(m, s * 0.68, z, D, 0.2); m.use(F.sheetgrey); m.at({ p: [0.16, 3.42, 0.42], r: [PI / 2, 0, 0] }, () => m.cyl(0.062, 0.062, 0.4, 9)); m.use(F.steel); m.rod([0.16, 3.42, 0.8], [0.12, 3.5, 1.26], 0.016, 5); m.rod([-0.16, 3.44, 0.36], [-0.12, 3.52, 1.24], 0.028, 6); m.use(F.dull); m.rod([-0.16, 3.44, 0.4], [-0.145, 3.47, 0.8], 0.045, 8);
  m.use(F.cable); hose(m, [[0.42, 3.5, 1.32], [0.3, 3.62, 1.1], [0.1, 3.6, 1.3]], 0.008, 3, 0.08); return m;
}
export const PARTS = { deck, roofA, roofB, panto };
void add; void rivets;
