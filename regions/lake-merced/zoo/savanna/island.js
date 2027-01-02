// The rocks between the two meadows with the visitors' deck: great rounded rocks of sprayed concrete, the white railing over the two pools, the shores, and what is planted between them. In a helper.
import { STY, plain } from '../../../../src/world/assets/landmarks/styles.js';
import { shade } from '../../../../src/world/assets/landmarks/mesh.js';
import { agave, straps, yucca } from '../../../../src/world/assets/hill/plants.js';
import { level } from '../levels.js';
import { dice } from './wood.js';
import { crag, rim } from './rock.js';
plain('zoo-paint', 'metal', { weather: [0.14, 0.16, 0.05, 0] }); plain('zoo-cast', 'concrete', { weather: [0.16, 0.22, 0.14, 0] });
const { PI, cos, hypot, max, round, sin } = Math;
// [x, z, radius, foot, top], heights above the sea
const WEST = [[-7492.6, 7714.9, 1.5, 6, 8.6], [-7494.9, 7714.8, 1.7, 6.8, 9.6], [-7496.9, 7716, 1.4, 7.8, 9.9], [-7491.2, 7716.4, 0.9, 6, 7.1], [-7494.2, 7708.4, 1.6, 6, 9.2], [-7496.4, 7707.4, 1.9, 6.2, 9.8], [-7498.6, 7705.2, 1.7, 6, 9.2], [-7498, 7710.2, 1.7, 7.6, 10.3], [-7495.9, 7711.6, 1.3, 8.2, 10.1], [-7501.4, 7702.6, 1.5, 6.4, 8.6], [-7503.4, 7698.8, 1.3, 6.4, 8], [-7504.2, 7694.6, 1.6, 6.2, 8.3], [-7502.6, 7690.4, 1.2, 6.2, 7.6], [-7499.6, 7687.2, 1.4, 6, 7.7], [-7496, 7685.6, 1, 5.9, 7]];
const EAST = [[-7472.4, 7710.8, 1.4, 5.3, 7.3], [-7470.2, 7712.3, 1.6, 5.5, 7.7], [-7469.6, 7708.8, 1.3, 5.7, 7.1], [-7467.2, 7710.7, 1.9, 5.7, 8.5], [-7464.6, 7708.5, 1.5, 5.9, 7.9], [-7463, 7710.9, 1.4, 6.1, 8], [-7460.6, 7708.3, 1.9, 6.1, 9.3], [-7458.2, 7707, 1.8, 6.3, 9.9], [-7456.2, 7708, 1.6, 7, 10.1], [-7457.4, 7700.7, 1.7, 7, 10], [-7459.6, 7698.2, 1.7, 6.6, 9.2], [-7462.2, 7695.2, 1.5, 6.4, 8.5], [-7464.6, 7692.4, 1.1, 6.2, 7.6], [-7455.1, 7704, 1.5, 8.3, 10.6]];
const SOUTHRAIL = [[[-7491.9, 7712.7], [-7489.4, 7710.9], [-7487.5, 7709.6], [-7484.3, 7707.5], [-7482.8, 7706.5]], [[-7482.8, 7706.5], [-7480.7, 7708.7], [-7472.4, 7708.2], [-7468.4, 7704.2], [-7462.9, 7704.2], [-7459.4, 7704.8]]], NORTHRAIL = [[[-7460.2, 7700], [-7461.8, 7698.3], [-7465.5, 7696.8], [-7480.2, 7696.6], [-7483.9, 7699.7], [-7488.7, 7705.5], [-7491.8, 7706.5]]];
const FLOOR = 6.02, SHORE = [[-7489.8, 7712.9], [-7487.2, 7713.9], [-7482.3, 7714.7], [-7474.4, 7714.8], [-7472.6, 7713.2]], NORTHSHORE = [[-7465.6, 7693], [-7467.6, 7692.4], [-7469.6, 7693.5], [-7474.5, 7693.8], [-7479.3, 7692.5], [-7484, 7692.5], [-7486.8, 7693], [-7488.3, 7692.4], [-7490.7, 7690], [-7492.9, 7689], [-7494.3, 7689.2]];
// White railing: posts on feet, a round top rail, a lower one, thin bars. The edge of the deck under it.
function railing(G, W, line, near) {
  const WHITE = 0xd5d1c6; for (let i = 1; i < line.length; i++) { const [a, b] = [line[i - 1], line[i]], L = hypot(b[0] - a[0], b[1] - a[1]), ux = (b[0] - a[0]) / L, uz = (b[1] - a[1]) / L, n = max(1, round(L / 1.55)); G.at(0, 0, 0, 0).use(0xb9b2a3, { sty: STY['zoo-cast'], rough: 0.9 }); G.beam(a[0], FLOOR - 0.66, a[1], b[0], FLOOR - 0.66, b[1], 0.34, 1.5, 0, 1, 0, true);
    for (let k = i > 1 ? 1 : 0; k <= n; k++) { const x = a[0] + ux * L * k / n, z = a[1] + uz * L * k / n; G.use(WHITE, { sty: STY['zoo-paint'], rough: 0.5 }); if (near) { G.at(x, FLOOR, z, Math.atan2(-uz, ux)); G.box(-0.03, 0.08, -0.03, 0.03, 1.1, 0.03); G.box(-0.06, 0.088, -0.06, 0.06, 0.10, 0.06); G.at(0, 0, 0, 0); } else G.beam(x, FLOOR, z, x, FLOOR + 1.1, z, 0.06); }
    G.use(WHITE, { sty: STY['zoo-paint'], rough: 0.45 }); if (near) { G.tube(a[0], FLOOR + 1.12, a[1], b[0], FLOOR + 1.12, b[1], 0.032, 0.032, 10, true); G.tube(a[0], FLOOR + 0.22, a[1], b[0], FLOOR + 0.22, b[1], 0.018, 0.018, 8); } else { G.beam(a[0], FLOOR + 1.12, a[1], b[0], FLOOR + 1.12, b[1], 0.06); G.beam(a[0], FLOOR + 0.22, a[1], b[0], FLOOR + 0.22, b[1], 0.04); }
    if (near) { W.use(WHITE, 0.5); const m = round(L / 0.115); for (let k = 1; k < m; k++) { const x = a[0] + ux * L * k / m, z = a[1] + uz * L * k / m; W.seg(x, FLOOR + 0.22, z, x, FLOOR + 1.1, z, 0.0065); } } }
}
// The rocks and the stones along both shores. make(): gives a heap to put the next group into; fine: for own.js, which draws them close by
export function rocks(make, fine) {
  const tall = l => l.map(([x, z, r, foot, top]) => [x, z, r, top - foot + 0.5, foot - 0.5]), put = f => { const G = make(); G.at(0, 0, 0, 0); f(G); }; put(G => crag(G, tall(WEST), level, fine, 2)); put(G => crag(G, tall(EAST), level, fine, 3));
  if (fine) put(G => { rim(G, SHORE, level, fine, { s0: 0.22, s1: 0.62, seed: 5, keep: (x, z) => hypot(x + 7481.4, z - 7714.6) > 1.7 && hypot(x + 7476.6, z - 7714.8) > 1.1 }); rim(G, NORTHSHORE, level, fine, { s0: 0.24, s1: 0.7, seed: 8, keep: (x, z) => hypot(x + 7476, z - 7693) > 2.2 }); });
}
export default (ctx, near) => {
  const C = ctx.geo(), G = ctx.geo(), W = ctx.thin(); G.at(0, 0, 0, 0); rocks(() => C, false); ctx.put('rocks from afar', C); for (const l of [...SOUTHRAIL, ...NORTHRAIL]) railing(G, W, l, near);
  // the two mouths of the passages under the banks: dark between their rocks
  for (const [x, z, a, w] of [[-7495.3, 7712.2, 0.62, 2.5], [-7455.9, 7703.3, -0.18, 2.5]]) { const s = x < -7475 ? 1 : -1, ux = cos(a), uz = -sin(a) * -1; G.at(x, 5.7, z, Math.atan2(-uz, ux)); G.use(0x17140f, { sty: STY.dark, rough: 1, ao: 0.3 }); G.box(-0.3, 0, -w / 2, 0.3, 2.5, w / 2); G.use(0xa99f8c, { sty: STY['zoo-cast'], rough: 0.92 }); for (const e of [-1, 1]) G.box(s * 0.16 - 0.3, -0.5, e * (w / 2 + 0.16) - 0.16, s * 0.16 + 0.3, 2.62, e * (w / 2 + 0.16) + 0.16); G.box(s * 0.17 - 0.3, 2.42, -w / 2 - 0.34, s * 0.17 + 0.3, 2.9, w / 2 + 0.34); G.at(0, 0, 0, 0); }
  // between the rocks: agaves, clumps of straps, a few yuccas
  const P = near ? ctx.geo() : G, R = dice(51); P.at(0, 0, 0, 0); const BED = [[-7493.6, 7704.6], [-7495.8, 7703], [-7498.2, 7700.6], [-7496.4, 7698.4], [-7499.6, 7697.2], [-7494.2, 7700.6], [-7500.6, 7694], [-7497.4, 7692], [-7466, 7706.4], [-7461.9, 7706.1], [-7471.2, 7706.9], [-7465, 7712.6], [-7461.2, 7711.6], [-7468.6, 7713.9], [-7459.4, 7710.4], [-7493.9, 7717], [-7497.4, 7718.2], [-7454, 7706.6], [-7453.4, 7701.6]];
  BED.forEach(([x, z], i) => { const y = level(x, z), k = i % 5; if (!near) { P.use(k ? 0x51652f : 0x6f8a72, { sty: STY['hill-leaf'], rough: 0.8 }); P.lathe(x, z, [[0.55, y - 0.1], [0.45, y + 0.4], [0, y + 0.7]], 6); return; } if (k === 1) agave(P, x, y, z, 0.75 + 0.4 * R(), i + 3); else if (k === 3 && i < 8) yucca(P, x, y, z, 1.1 + 0.9 * R(), 0.62, i + 9); else for (let j = 0; j < 4; j++) straps(P, x + 0.9 * (R() - 0.5), y, z + 0.9 * (R() - 0.5), R, 0.55 + 0.35 * R(), 0); }); void PI; void shade;
  if (near) ctx.put('plants of the island', P, { feature: 0.12 }); ctx.put('deck', G); ctx.wires('bars of the railing', W, { round: true, feature: 0.02 });
};
