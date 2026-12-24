import { STY } from './styles.js';
import { FAR } from './far.masts.js';

// Steel lattice towers for radio. The two on Twin Peaks are measured in the 2023 laser scan (USGS, public domain); those on San Bruno Mountain stand where the open map has them, their heights are estimated.
const GREY = 0x7d8b93, DARK = 0x5c666b, WHIP = 0xb9bcb8, DISH = 0xe2e1da;
// A three-sided tower. at: [x, z], y0 to y1, side: length of a side at the bottom and at the top, turn: direction of the first corner, step: height of a panel
export function lattice(W, { at, y0, y1, side, turn = 0, step = 3, col = GREY, r = 0.11, bands = null }) {
  const n = Math.max(2, Math.round((y1 - y0) / step)), P = y => { const f = (y - y0) / (y1 - y0), R = (side[0] + (side[1] - side[0]) * f) / Math.sqrt(3); return [0, 1, 2].map(i => { const a = turn + i * Math.PI * 2 / 3; return [at[0] + R * Math.cos(a), y, at[1] + R * Math.sin(a)]; }); }; let A = P(y0);
  for (let k = 0; k < n; k++) { const B = P(y0 + (y1 - y0) * (k + 1) / n); W.use(bands ? bands[Math.min(bands.length - 1, Math.floor(k / n * bands.length))] : col, 0.9); for (let i = 0; i < 3; i++) { const a = A[i], b = A[(i + 1) % 3], c = B[i], d = B[(i + 1) % 3], m = [(c[0] + d[0]) / 2, c[1], (c[2] + d[2]) / 2]; W.seg(...a, ...c, r); W.seg(...c, ...d, r * 0.62); W.seg(...a, ...m, r * 0.5); W.seg(...b, ...m, r * 0.5); } A = B; }
  return P;
}
const drum = (F, p, r, yaw) => { F.use(DISH, { sty: STY.smooth, rough: 0.45 }); F.at(p[0], p[1], p[2], yaw); F.box(-r, -r * 0.55, -0.1, r, r * 0.55, r * 0.7, ''); F.box(-r * 0.55, -r, -0.1, r * 0.55, r, r * 0.7, ''); F.at(); };

export function masts(ctx) {
  const W = ctx.thin(), S = ctx.thin(), F = ctx.geo();
  // Twin Peaks, the broad one: a platform frame at the top, whips and drums on the sides
  { const at = [-2347.3, 5230.1], P = lattice(W, { at, y0: 262, y1: 316.9, side: [7.2, 4.1], turn: 0, step: 3.05, r: 0.14 }); S.use(DARK);
    for (const y of [316.6, 306.6]) { const Q = P(Math.min(y, 316.9)); for (let i = 0; i < 3; i++) { const a = Q[i], b = Q[(i + 1) % 3], d = [b[0] - a[0], b[2] - a[2]], l = Math.hypot(...d), e = [d[0] / l * 2.6, d[1] / l * 2.6]; S.seg(a[0] - e[0], y, a[2] - e[1], b[0] + e[0], y, b[2] + e[1], 0.07); S.seg(a[0] - e[0], y - 1.3, a[2] - e[1], b[0] + e[0], y - 1.3, b[2] + e[1], 0.05); if (y > 310) for (const q of [[a[0] - e[0], a[2] - e[1]], [b[0] + e[0], b[2] + e[1]]]) { S.seg(q[0], y, q[1], q[0], 305.3, q[1], 0.06); S.seg(q[0], y, q[1], q[0], y + 4.2, q[1], 0.03); } } }
    S.use(WHIP); for (const [h, i, o, l] of [[290.5, 0, 3.2, 7], [290.5, 1, 2.9, 6.5], [302.5, 0, 2.6, 6], [284, 2, 3, 6], [297, 1, 2.4, 5]]) { const q = P(h)[i], d = [q[0] - at[0], q[2] - at[1]], l2 = Math.hypot(...d), t = [q[0] + d[0] / l2 * o, q[2] + d[1] / l2 * o]; S.seg(...q, t[0], h, t[1], 0.05); S.seg(q[0], h + 0.9, q[2], t[0], h + 0.9, t[1], 0.04); S.seg(t[0], h - 0.2, t[1], t[0], h + l, t[1], 0.035); }
    S.seg(at[0], 316.9, at[1], at[0], 322.8, at[1], 0.04); for (const [h, i, r] of [[266.5, 0, 0.9], [269.4, 1, 0.8], [272.6, 2, 0.9], [276, 0, 0.6], [267.5, 2, 1.1], [279.5, 1, 0.55]]) { const q = P(h)[i]; drum(F, [q[0] + (q[0] - at[0]) * 0.25, h, q[2] + (q[2] - at[1]) * 0.25], r, i * 2.1 + h); }
    ctx.beacon([at[0], 317.4, at[1]], { cd: 2000, every: 2, size: 0.22 }); for (const p of P(292)) ctx.beacon([p[0], 292, p[2]], { cd: 32 }); }
  // the slim one
  { const at = [-2370.1, 5209.0], P = lattice(W, { at, y0: 262, y1: 318.4, side: [4.3, 2.1], turn: Math.PI / 2, step: 1.75, r: 0.085 }); S.use(WHIP); S.seg(at[0], 318.4, at[1], at[0], 326.5, at[1], 0.045); for (let k = 0; k < 13; k++) { const h = 278 + k * 3.05, q = P(h)[k % 3], d = [q[0] - at[0], q[2] - at[1]], l = Math.hypot(...d), t = [q[0] + d[0] / l * 1.1, q[2] + d[1] / l * 1.1]; S.seg(...q, t[0], h, t[1], 0.04); S.seg(t[0], h - 0.3, t[1], t[0], h + 3 + (k * 7 % 3), t[1], 0.03); }
    for (const [h, i, r] of [[268, 0, 0.55], [274.5, 1, 0.6], [281, 1, 0.75], [283.6, 1, 0.5], [271, 2, 0.6]]) { const q = P(h)[i]; drum(F, [q[0] + (q[0] - at[0]) * 0.4, h, q[2] + (q[2] - at[1]) * 0.4], r, i * 2.1 + h); } ctx.beacon([at[0], 318.9, at[1]], { cd: 2000, every: 2, size: 0.22 }); }
  for (const [x, z, y, h, a, b, paint] of FAR) { lattice(W, { at: [x, z], y0: y - 1, y1: y + h, side: [a, b], turn: x % 3, step: Math.max(3, h / 16), r: 0.09 + h * 0.0009, bands: paint ? [0xa9513e, 0xdad8d0, 0xa9513e, 0xdad8d0, 0xa9513e, 0xdad8d0, 0xa9513e] : null }); S.use(WHIP); S.seg(x, y + h, z, x, y + h * 1.12, z, 0.09); ctx.beacon([x, y + h * 1.12 + 0.3, z], { cd: 2000, every: 1.5 + (x & 3) * 0.17, size: 0.24 }); if (h > 60) for (const f of [0.5]) ctx.beacon([x, y + h * f, z], { cd: 32 }); }
  ctx.put('masts', F, { feature: 0.6 }); ctx.wires('masts', W, { round: false, order: 1 }); ctx.wires('masts whips', S, { order: 2, feature: 0 });
}
