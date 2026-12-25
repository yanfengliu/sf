import { STY, shade } from '../../src/world/assets/landmarks/kit.js';
import { settle } from './kit.js';
import { AT } from './museum-parts.js';
import { hedge, layers, pieces } from './hedge.js';

// What stands round the Asian Art Museum on the ground of ground.js: clipped hedges, handrails, the railing of the terrace on Fulton Street with its tables, two stone bowls.
// Axes of the museum (x to the right before the front on Larkin Street, z towards the street), heights above the sea. Lines and heights from the laser points of 2023, rails and tables after photographs (notes.md).
const box = { side: [0x2e4a20, 0x4b6c2c], top: [0x4c6f2c, 0x6d9038], size: 0.09, many: 70, step: 0.5, slim: 0.64, foot: 0.4 };
const HEDGES = [ // line of [x, z, ground, height], width
  [[[-28.4, 5.3, 19, 0.95], [-18.8, 5.3, 19, 0.92]], 2.2], [[[17.8, 5, 19.02, 0.92], [26, 5, 19.03, 0.86], [33.6, 5, 19.03, 0.94]], 2.5],
  [[[32, 3.4, 19.05, 0.8], [32, -19.2, 19.05, 0.85]], 1.1], [[[32, -21.2, 19.05, 0.8], [32, -33, 19.05, 0.78]], 1.1], [[[33.3, 3.4, 19.05, 0.62], [33.3, -20, 19.05, 0.66], [33.3, -37.3, 19.05, 0.62]], 1.05],
  [[[33.42, -55.8, 18.45, 0.64], [33.42, -80, 18.45, 0.64], [33.42, -105.3, 18.45, 0.64], [16, -105.3, 18.45, 0.64]], 0.85],
];
const STEEL = 0x8f9190;

export default (ctx, near) => {
  const T = layers(ctx, near), G = near ? ctx.geo() : T.mean, L = ctx.thin(), B = near ? ctx.thin() : null; let seed = 90;
  for (const [line, wide] of HEDGES) hedge(T, line, { ...box, wide, high: Math.max(...line.map(p => p[3])), seed: seed++ });
  // Rail through the points [x, height of the ground, z]: top rail, near by a second one, posts.
  const rail = (P, high = 0.92, pitch = 1.3, r = 0.022) => { L.use(STEEL); for (let i = 0; i + 1 < P.length; i++) { const [a, b, c] = P[i], [d, e, f] = P[i + 1], l = Math.hypot(d - a, f - c), n = Math.max(1, Math.round(l / (near ? pitch : pitch * 3))), at = (t, h) => [a + (d - a) * t, b + (e - b) * t + h, c + (f - c) * t]; L.seg(...at(0, high), ...at(1, high), near ? r : r * 1.4); if (B) { B.use(STEEL); B.seg(...at(0, high * 0.5), ...at(1, high * 0.5), r * 0.7); } for (let k = i ? 1 : 0; k <= n; k++) L.seg(...at(k / n, -0.05), ...at(k / n, high), r); } };
  rail([[-14, 19.2, 1.4], [-9, 19.7, 1.4]]); rail([[9, 19.7, 1.4], [14, 19.17, 1.4]]); for (const x of [-7.7, -3.1, 3.1, 7.7]) rail([[x, 19.71, 1.5], [x, 19.05, 3.9]], 0.9, 2.4); for (const x of [-4.2, 4.2]) rail([[x, 18.97, 13], [x, 18.64, 14.1]], 0.88, 1.2);
  for (const z of [-40, -46.3, -52.6]) rail([[33.0, 19.06, z], [36.4, 17.93, z]], 0.9, 1.8); rail([[30.75, 19.06, -53.8], [30.75, 19.97, -55.7]], 0.92, 1.9);
  // terrace: glass between thin posts, drawn as its frame; tables with chairs
  L.use(0x9fb0ad); const edge = [[32.75, -55.8], [32.75, -104.6], [16, -104.6]]; for (let i = 0; i < 2; i++) { const [a, b] = edge[i], [c, d] = edge[i + 1], l = Math.hypot(c - a, d - b), n = Math.round(l / (near ? 1.52 : 4.6)); L.seg(a, 21.02, b, c, 21.02, d, near ? 0.018 : 0.026); if (B) { B.use(0x9fb0ad); B.seg(a, 20.05, b, c, 20.05, d, 0.014); } for (let k = i; k <= n; k++) { const x = a + (c - a) * k / n, z = b + (d - b) * k / n; L.seg(x, 19.9, z, x, 21.02, z, near ? 0.014 : 0.02); } }
  for (let k = 0; k < 9; k++) { const x = 29.9 + (k * 0.618 % 1) * 1.5, z = -60.4 - k * 1.55, y = 19.97; G.at(x, 0, z, k * 1.7); G.use(0x2c2e30, { sty: STY.metal, rough: 0.5 }); if (!near) { G.box(-0.35, y + 0.68, -0.35, 0.35, y + 0.74, 0.35); G.at(0, 0, 0, 0); continue; } G.lathe(0, 0, [[0.36, y + 0.71], [0.37, y + 0.73], [0.36, y + 0.75], [0, y + 0.75]], 14); G.lathe(0, 0, [[0.03, y + 0.02], [0.03, y + 0.71]], 6, { smooth: true }); G.lathe(0, 0, [[0.23, y], [0.22, y + 0.03], [0.03, y + 0.05]], 10);
    for (const s of [-1, 1]) { const q = s * 0.62; G.box(Math.min(q - 0.2, q + 0.2), y + 0.43, -0.2, Math.max(q - 0.2, q + 0.2), y + 0.46, 0.2, ''); G.box(q + s * 0.19 - 0.012, y + 0.46, -0.19, q + s * 0.19 + 0.012, y + 0.84, 0.19, ''); for (const [a, b] of [[-1, -1], [-1, 1], [1, -1], [1, 1]]) G.box(q + a * 0.18 - 0.012, y, b * 0.18 - 0.012, q + a * 0.18 + 0.012, y + 0.43, b * 0.18 + 0.012, 'tb'); } G.at(0, 0, 0, 0); }
  // bowls of granite beside the southern way in
  G.use(0xa09c93, { sty: STY.concrete }); for (const [x, z, y] of [[16.7, 11.4, 19.02], [16.7, 8.6, 19.02]]) G.lathe(x, z, near ? [[0.3, y - 0.05], [0.3, y + 0.08], [0.2, y + 0.13], [0.24, y + 0.2], [0.44, y + 0.34], [0.56, y + 0.52], [0.6, y + 0.55], [0.6, y + 0.61], [0.52, y + 0.61], [0.44, y + 0.5], [0, y + 0.48]] : [[0.3, y], [0.24, y + 0.2], [0.6, y + 0.6], [0, y + 0.5]], near ? 18 : 6, { smooth: near });
  for (const [name, g, o] of [...pieces(T, box.size, 'museum hedges'), ...(near ? [['museum tables', G, { feature: 0.04 }]] : [])]) { settle(g, ...AT); ctx.put(name, g, o); }
  const c = Math.cos(AT[2]), s = Math.sin(AT[2]); for (const M of [L, B]) if (M) for (let i = 0; i < M.n; i++) for (const Q of [M.A, M.B]) { const j = i * 4, x = Q[j], z = Q[j + 2]; Q[j] = AT[0] + x * c + z * s; Q[j + 2] = AT[1] - x * s + z * c; }
  ctx.wires('museum rails', L, { round: true }); if (B) ctx.wires('museum rails, lower bars', B, { round: true, feature: 0.03 });
};
