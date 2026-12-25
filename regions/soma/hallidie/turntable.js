import { STY, plain } from '../../../src/world/assets/landmarks/kit.js';
import { CHAINS, D as WAY, GAUGE, TABLE, TRACKS, height } from './powell.js';

// The turntable at the foot of Powell Street, where the crew turns every cable car by hand; the two tracks down from Ellis Street with their slots, the granite posts and ropes round the queue.
const STEEL = 0x6f6d69, DARK = 0x3d3b39, POST = 0x5e5b57, DECK = 0x5a4b3e; plain('ttDeck', 'concrete', { joint: [0.24, 0, 0.012, 0.5], weather: [0.1, 0.2, 0.05, 0] });
const walk = (P, step) => P.flatMap((p, i) => { const q = P[i + 1]; if (!q) return [p]; const n = Math.max(1, Math.round(Math.hypot(q[0] - p[0], q[1] - p[1]) / step)); return Array.from({ length: n }, (_, k) => [p[0] + (q[0] - p[0]) * k / n, p[1] + (q[1] - p[1]) * k / n]); });

// A flat strip along P, `off` to the right of it, w wide, lying `up` above the street.
function strip(G, P, off, w, up, sides) {
  const N = P.map((p, i) => { const a = P[Math.max(0, i - 1)], b = P[Math.min(P.length - 1, i + 1)], l = Math.hypot(b[0] - a[0], b[1] - a[1]); return [-(b[1] - a[1]) / l, (b[0] - a[0]) / l]; }), at = (i, k) => { const x = P[i][0] + N[i][0] * k, z = P[i][1] + N[i][1] * k; return [x, height(x, z) + up, z]; };
  for (let i = 0; i + 1 < P.length; i++) { const a = at(i, off - w / 2), b = at(i + 1, off - w / 2), c = at(i + 1, off + w / 2), d = at(i, off + w / 2); G.quad(...a, ...d, ...c, ...b); if (sides) for (const [p, q] of [[a, b], [c, d]]) G.quad(...p, ...q, q[0], q[1] - up - 0.02, q[2], p[0], p[1] - up - 0.02, p[2]); }
}

export default (ctx, near) => {
  const G = ctx.geo(), F = near ? ctx.geo() : null, T = ctx.thin(), [X, Z] = TABLE.at, y = TABLE.y, R = TABLE.r, [dx, dz] = WAY, g = GAUGE / 2, turn = Math.atan2(dx, dz);
  for (const L of TRACKS) { const P = walk(L, near ? 2 : 6); G.use(STEEL, { sty: STY.metal, rough: 0.35 }); for (const s of [-1, 1]) strip(G, P, s * g, 0.075, 0.022, true); G.use(DARK, { sty: STY.metal, rough: 0.5 }); strip(G, P, 0, 0.3, 0.018, true); if (near) { F.use(0x101010, { sty: STY.smooth, rough: 0.9 }); strip(F, P, 0, 0.025, 0.024, false); } }
  // the table: planks across the rails, a rim of steel
  const n = near ? 48 : 32, half = Math.sqrt(R * R - 0.4); G.at(X, 0, Z, turn); G.use(DECK, { sty: STY.ttDeck, seed: 4 }); G.cap2(Array.from({ length: n }, (_, i) => { const a = -i / n * Math.PI * 2; return [(R - 0.12) * Math.cos(a), (R - 0.12) * Math.sin(a)]; }), y); G.use(STEEL, { sty: STY.metal, rough: 0.4 }); G.lathe(0, 0, [[R, y - 0.25], [R, y + 0.012], [R - 0.13, y + 0.012]], n);
  for (const s of [-1, 1]) G.box(s * g - 0.04, y - 0.01, -half, s * g + 0.04, y + 0.022, half, 'b'); G.use(DARK, { sty: STY.metal, rough: 0.5 }); G.box(-0.15, y - 0.01, 0.1 - R, 0.15, y + 0.016, R - 0.1, 'b'); G.at();
  if (near) { F.at(X, 0, Z, turn); F.use(0x101010, { sty: STY.smooth, rough: 0.9 }); F.box(-0.012, y, 0.1 - R, 0.012, y + 0.021, R - 0.1, 'b'); for (const r of [1.6, 3.1]) { F.use(STEEL, { sty: STY.metal, rough: 0.45 }); F.lathe(0, 0, [[r + 0.05, y + 0.006], [r - 0.05, y + 0.006]], 40); } F.at(); }
  // posts and ropes
  for (const L of CHAINS) {
    const P = walk(L, 2.4).filter((p, i, A) => !i || Math.hypot(p[0] - A[i - 1][0], p[1] - A[i - 1][1]) > 1.2), Y = P.map(([a, b]) => height(a, b)); G.use(POST, { sty: STY.concrete, seed: 2 });
    P.forEach(([a, b], i) => G.lathe(a, b, [[0.18, Y[i] - 0.05], [0.18, Y[i] + 0.86], [0.14, Y[i] + 0.93], [0, Y[i] + 0.96]], near ? 12 : 8, { smooth: near }));
    T.use(0x8a8883, 0.9); for (let i = 0; i + 1 < P.length; i++) T.path((near ? [0, 0.25, 0.5, 0.75, 1] : [0, 0.5, 1]).map(k => [P[i][0] + (P[i + 1][0] - P[i][0]) * k, Y[i] + (Y[i + 1] - Y[i]) * k + 0.68 - 0.36 * k * (1 - k), P[i][1] + (P[i + 1][1] - P[i][1]) * k]), 0.028);
  }
  ctx.put('turntable', G); if (F) ctx.put('turntable, slots', F, { feature: 0.02 }); ctx.wires('turntable ropes', T, { round: true, feature: 0.03 });
};
