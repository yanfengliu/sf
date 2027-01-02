// The two bronzes of Washington Square: Benjamin Franklin on his tall granite pedestal (the gift of H. D. Cogswell, 1879) and the memorial to the volunteer firemen (Haig Patigian, 1933).
// Proportions from photographs on Wikimedia Commons; simple figures, not portraits.
import { STY } from '../../src/world/assets/landmarks/styles.js';
import { ccw, shade } from '../../src/world/assets/landmarks/mesh.js';
import { egg } from '../../src/world/assets/landmarks/kit.js';

const BRONZE = 0x495749, GRANITE = 0xaaa59b;
const ground = { franklin: 24.07, firemen: 22.46 }; // from the laser scan
// walls between two rings of equal count, faces outward whichever way round the rings run
function loft(G, A, y0, B, y1) { const turn = A.reduce((a, p, i) => { const q = A[(i + 1) % A.length]; return a + p[0] * q[1] - q[0] * p[1]; }, 0) > 0; for (let i = 0; i < A.length; i++) { const j = (i + 1) % A.length, [m, n] = turn ? [j, i] : [i, j]; G.quad(A[m][0], y0, A[m][1], A[n][0], y0, A[n][1], B[n][0], y1, B[n][1], B[m][0], y1, B[m][1]); } }
const oval = (x, z, rx, rz, n) => ccw(Array.from({ length: n }, (_, i) => [x + rx * Math.cos(i / n * Math.PI * 2), z + rz * Math.sin(i / n * Math.PI * 2)]));
const square = h => ccw([[-h, -h], [h, -h], [h, h], [-h, h]]);

// A limb through the points pts, thick r0 at the start and r1 at the end, round at the joints.
function limb(G, pts, r0, r1, n) { for (let i = 0; i + 1 < pts.length; i++) { const a = r0 + (r1 - r0) * i / (pts.length - 1), b = r0 + (r1 - r0) * (i + 1) / (pts.length - 1); G.tube(...pts[i], ...pts[i + 1], a, b, n); egg(G, ...pts[i + 1], b, b, b, { seg: n, rings: 4, front: false }); } }

// A figure of height 1.8·s standing at (x, y, z), turned by `turn`. pose: where the knees, feet, elbows and hands are, in metres of a figure 1.8 high; lean: how far the shoulders are ahead of the hips.
function figure(ctx, G, near, base, x, y, z, turn, s, { feet = [[-0.13, 0, 0], [0.13, 0, 0.08]], knees = null, hip = 0.92, lean = 0, hands, elbows, coat = 0.62, helmet = false, hair = false, gown = false }) {
  const n = near ? 10 : 5, [wx, , wz] = base.w(x, z); G.at(wx, base.y + y, wz, base.r + turn);
  const P = p => p.map(v => v * s), K = knees ?? feet.map(f => [f[0] * 0.9, hip * 0.52, f[2] * 0.5 + 0.02]);
  G.use(BRONZE, { sty: STY.smooth, rough: 0.4 });
  [-1, 1].forEach((side, i) => { limb(G, [P([side * 0.11, hip, 0]), P(K[i]), P([feet[i][0], 0.09, feet[i][2]])], 0.1 * s, 0.055 * s, n); egg(G, ...P([feet[i][0], 0.05, feet[i][2] + 0.06]), 0.065 * s, 0.05 * s, 0.14 * s, { seg: n, rings: 4, front: false }); });
  // the coat, or a gown to the ground
  const rows = [[gown ? 0.1 : coat, gown ? 0.3 : 0.25, 0.18, 0], [hip * 0.9, 0.2, 0.14, 0.1], [hip + 0.1, 0.165, 0.12, 0.25], [hip + 0.38, 0.22, 0.14, 0.75], [hip + 0.54, 0.235, 0.12, 1], [hip + 0.62, 0.09, 0.08, 1]]; // height, half width, half depth, share of the lean
  for (let i = 0; i + 1 < rows.length; i++) { const [a, ax, az, al] = rows[i], [b, bx, bz, bl] = rows[i + 1]; loft(G, oval(0, al * lean * s, ax * s, az * s, n + 2), a * s, oval(0, bl * lean * s, bx * s, bz * s, n + 2), b * s); }
  const sy = hip + 0.54;
  [-1, 1].forEach((side, i) => { const S = [side * 0.23, sy - 0.04, lean]; egg(G, ...P(S), 0.09 * s, 0.09 * s, 0.09 * s, { seg: n, rings: 4, front: false }); limb(G, [P(S), P(elbows[i]), P(hands[i])], 0.08 * s, 0.045 * s, n); egg(G, ...P(hands[i]), 0.05 * s, 0.06 * s, 0.05 * s, { seg: n, rings: 4, front: false }); });
  const hy = sy + 0.24; G.tube(...P([0, sy + 0.04, lean]), ...P([0, hy - 0.08, lean + 0.01]), 0.06 * s, 0.055 * s, n); egg(G, ...P([0, hy, lean + 0.015]), 0.1 * s, 0.135 * s, 0.115 * s, { seg: n + 2, rings: 6, front: false });
  if (hair) egg(G, ...P([0, hy - 0.035, lean - 0.035]), 0.135 * s, 0.135 * s, 0.11 * s, { seg: n, rings: 5, front: false });
  if (helmet) { egg(G, ...P([0, hy + 0.08, lean]), 0.12 * s, 0.11 * s, 0.13 * s, { seg: n, rings: 5, front: false }); G.lathe(0, (lean - 0.02) * s, [[0.19 * s, (hy + 0.07) * s], [0.13 * s, (hy + 0.09) * s], [0, (hy + 0.1) * s]], n + 2); G.box(-0.015 * s, (hy + 0.16) * s, (lean - 0.1) * s, 0.015 * s, (hy + 0.24) * s, (lean + 0.1) * s, ''); }
  return P;
}
const frameAt = (X, Z, y, face) => { const r = Math.atan2(face[0], face[1]), c = Math.cos(r), s = Math.sin(r); return { r, y, w: (x, z) => [X + x * c + z * s, y, Z - x * s + z * c] }; };

export function franklin(ctx, near) {
  const y = ground.franklin, base = frameAt(839, 70, y, [-0.9, 0.44]), G = ctx.geo(0, 1 << 12).at(839, y, 70, base.r);
  const block = (h0, y0, h1, y1, col = GRANITE) => { G.use(col, { sty: STY.stone }); loft(G, square(h0), y0, square(h1), y1); G.use(col, { sty: STY.smooth }); G.cap2(square(h1), y1); };
  G.use(GRANITE, { sty: STY.stone }); G.box(-1.35, -0.5, -1.35, 1.35, 0.28, 1.35); G.box(-1.02, 0.28, -1.02, 1.02, 0.56, 1.02);
  block(0.74, 0.56, 0.72, 1.15); block(0.8, 1.15, 0.8, 1.32); block(0.62, 1.32, 0.52, 3.05); block(0.6, 3.05, 0.6, 3.4); block(0.72, 3.4, 0.72, 3.58);
  for (let k = 0; k < 4; k++) { const [wx, , wz] = base.w(0, 0); G.at(wx, y, wz, base.r + k * Math.PI / 2); G.use(shade(GRANITE, 1.06), { sty: STY.smooth }); G.tri(-0.72, 3.58, 0.72, 0.72, 3.58, 0.72, 0, 4.02, 0.56); G.quad(0, 4.02, 0.56, 0.72, 3.58, 0.72, 0.5, 3.58, 0.3, 0, 3.9, 0.3); G.quad(-0.72, 3.58, 0.72, 0, 4.02, 0.56, 0, 3.9, 0.3, -0.5, 3.58, 0.3); if (near) for (let i = -0.55; i <= 0.56; i += 0.22) G.box(i - 0.05, 3.27, 0.6, i + 0.05, 3.4, 0.68); }
  G.at(839, y, 70, base.r); G.use(0x6a5233, { sty: STY.metal, rough: 0.45 }); G.box(-0.52, 3.08, 0.6, 0.52, 3.24, 0.625); // the name plate
  block(0.4, 3.58, 0.36, 4.2); G.use(BRONZE, { sty: STY.smooth, rough: 0.4 }); G.lathe(0, 0, [[0.38, 4.2], [0.36, 4.3], [0, 4.32]], near ? 16 : 8);
  const P = figure(ctx, G, near, base, 0, 4.3, 0, 0, 1.12, { hair: true, coat: 0.55, elbows: [[-0.33, 1.15, 0.02], [0.33, 1.16, 0.06]], hands: [[-0.31, 0.84, 0.08], [0.12, 1.22, 0.22]] });
  G.use(shade(BRONZE, 1.15), { sty: STY.smooth, rough: 0.45 }); G.box(...P([0.04, 1.2, 0.22]), ...P([0.22, 1.36, 0.26]), '');
  ctx.put('Franklin', G);
}

export function firemen(ctx, near) {
  const y = ground.firemen, base = frameAt(781, 69, y, [-0.72, 0.69]), G = ctx.geo(0, 1 << 13).at(781, y, 69, base.r), n = near ? 28 : 14;
  G.use(GRANITE, { sty: STY.stone }); G.lathe(0, 0, [[2.25, -0.5], [2.25, 0.22], [1.75, 0.22], [1.75, 0.34], [1.6, 0.42], [1.55, 1.38], [1.68, 1.46], [1.68, 1.62], [0, 1.66]], n);
  G.use(BRONZE, { sty: STY.smooth, rough: 0.42 }); egg(G, 0, 1.6, 0, 1.35, 0.36, 1.15, { seg: n / 2, rings: 6, front: false });
  // one stands and calls, his trumpet high
  let P = figure(ctx, G, near, base, -0.55, 1.88, -0.15, -0.25, 1.32, { helmet: true, feet: [[-0.2, 0, -0.1], [0.16, 0, 0.2]], elbows: [[-0.42, 1.6, 0.06], [0.33, 1.12, 0.1]], hands: [[-0.46, 1.93, 0.22], [0.24, 0.92, 0.28]] });
  G.use(BRONZE, { sty: STY.smooth, rough: 0.35 }); G.tube(...P([-0.46, 1.93, 0.22]), ...P([-0.52, 2.22, 0.36]), 0.03, 0.12, near ? 8 : 5);
  // one carries a woman out of the fire
  const Q = figure(ctx, G, near, base, 0.55, 1.86, 0.1, 0.35, 1.28, { helmet: true, lean: -0.05, feet: [[-0.2, 0, 0.12], [0.18, 0, -0.12]], elbows: [[-0.34, 1.12, 0.22], [0.34, 1.1, 0.2]], hands: [[-0.14, 1.05, 0.48], [0.22, 1.18, 0.46]] });
  G.use(shade(BRONZE, 1.1), { sty: STY.smooth, rough: 0.45 }); const q = (x, y2, z) => Q([x, y2, z]), k = near ? 9 : 5;
  limb(G, [q(0.3, 1.4, 0.38), q(0.05, 1.18, 0.46), q(-0.28, 1.12, 0.48)], 0.17, 0.13, k); limb(G, [q(-0.28, 1.12, 0.48), q(-0.52, 0.98, 0.52), q(-0.6, 0.55, 0.5)], 0.13, 0.06, k); egg(G, ...q(0.44, 1.52, 0.36), 0.12, 0.14, 0.12, { seg: k, rings: 5, front: false }); limb(G, [q(0.3, 1.38, 0.5), q(0.4, 1.05, 0.62), q(0.38, 0.75, 0.62)], 0.065, 0.04, k); G.tri(...q(-0.5, 1.0, 0.55), ...q(-0.74, 0.32, 0.5), ...q(-0.2, 1.05, 0.55));
  // one kneels with the hose
  const R = figure(ctx, G, near, base, 0.05, 1.82, 0.75, -0.1, 1.2, { helmet: true, hip: 0.6, lean: 0.2, coat: 0.36, feet: [[-0.2, 0, -0.35], [0.2, 0, 0.28]], knees: [[-0.16, 0.1, 0.08], [0.2, 0.55, 0.36]], elbows: [[-0.3, 0.8, 0.32], [0.3, 0.86, 0.3]], hands: [[-0.06, 0.74, 0.55], [0.14, 0.9, 0.52]] });
  G.use(BRONZE, { sty: STY.smooth, rough: 0.35 }); limb(G, [R([-0.4, 0.06, 0]), R([-0.25, 0.5, 0.35]), R([-0.06, 0.74, 0.55]), R([0.2, 0.96, 0.6])], 0.07, 0.05, near ? 8 : 5);
  ctx.put('Volunteer firemen', G);
}
