import { frame } from '../../src/world/assets/landmarks/parts.js';
import { STY } from '../../src/world/assets/landmarks/styles.js';
import { field } from '../presidio/kit.js';

// Battery Spencer: guard houses along the yard, two small houses and a canopy on the western platform, stair houses, railings. The ground with its platforms and parapets: ground.js.
// Places and heights: survey of 2018 and the aerial photograph of 2022; looks: three photographs on Wikimedia Commons (17-31-086-spencer, BatterySpencer, BatterySpencer2). How deep the houses reach into the bank is guessed.
const GREEN = 0x7d8068, PALE = 0x8b8c72, SLAB = 0x74695a, DARK = 0x16150f, WHITE = 0xb5b2a6, RAIL = 0x2b2b29, WOOD = 0x6f5d47, FLOOR = 141.92;
const { atan2, hypot, max, round, PI } = Math;

// A house of concrete under a flat slab: x from a to b, front at z = 0, d deep, walls from y0, openings above `floor`. Openings: [kind, middle, width]; w window, d door, h hatch.
function house(G, near, H, a, b, d, y0, floor, top, open = [], { slab = 0.36, out = 0.22, seed = 1 } = {}) {
  const wall = s => G.use(GREEN, { sty: STY.concrete, rough: 0.92, seed: seed + s, ao: 0.8 }), y1 = top - slab;
  const holes = open.map(([k, x, w]) => k === 'w' ? [x - w / 2, floor + 1, x + w / 2, floor + 2.4] : k === 'h' ? [x - w / 2, floor + 0.75, x + w / 2, floor + 1.35] : [x - w / 2, floor, x + w / 2, floor + 2.25]);
  H(G); wall(0); field(G, a, b, y0, y1, 0, near ? holes : [], { sx: 2, sy: 1.4 });
  open.forEach(([kind], i) => {
    const [p, q, r, s] = holes[i], back = near ? -0.3 : 0.015;
    if (near) { G.use(PALE, { sty: STY.concrete, rough: 0.9, seed: 9 }); G.quad(p, q, 0, p, q, back, p, s, back, p, s, 0); G.quad(r, q, back, r, q, 0, r, s, 0, r, s, back); G.quad(p, s, back, r, s, back, r, s, 0, p, s, 0); G.quad(p, q, 0, r, q, 0, r, q, back, p, q, back); }
    G.use(DARK, { rough: 0.9 }); G.quad(p, q, back, r, q, back, r, s, back, p, s, back);
    if (kind === 'd') { // half of each doorway is a whitewashed wall
      G.use(WHITE, { sty: STY.concrete, rough: 0.85, seed: 20 + i }); G.quad(p + (r - p) * 0.4, q, back + 0.02, r, q, back + 0.02, r, s, back + 0.02, p + (r - p) * 0.4, s, back + 0.02);
      if (near) { wall(3); for (const e of [p - 0.22, r + 0.06]) G.box(e, floor, 0, e + 0.16, s + 0.12, 0.09, 'b'); G.box(p - 0.22, s + 0.12, 0, r + 0.22, s + 0.26, 0.11, 'b'); }
    } else if (near) { G.use(0x3a3227, { rough: 0.8 }); for (let k = 1; k < 5; k++) G.box(p + (r - p) * k / 5 - 0.012, q, back + 0.06, p + (r - p) * k / 5 + 0.012, s, back + 0.085, 'tb'); G.box(p, (q + s) / 2 - 0.02, back + 0.05, r, (q + s) / 2 + 0.02, back + 0.07, 'tb'); }
  });
  wall(1); G.quad(b, y0, 0, b, y0, -d, b, y1, -d, b, y1, 0); G.quad(a, y0, -d, a, y0, 0, a, y1, 0, a, y1, -d); G.quad(b, y0, -d, a, y0, -d, a, y1, -d, b, y1, -d);
  G.use(SLAB, { sty: STY.concrete, rough: 0.95, seed: seed + 4 }); G.box(a - out, y1, -d - out, b + out, top, out, '');
}
// The wash house at the northern end: a concrete base, over it posts, louvres and a shingle roof of grey timber, open towards the way.
function shed(G, near, H) {
  const grey = s => G.use(0x5b5249, { sty: STY.concrete, rough: 0.95, seed: s }); H(G); G.use(GREEN, { sty: STY.concrete, rough: 0.92, seed: 41, ao: 0.85 });
  G.box(-3.9, 138, -0.2, -0.4, 139.95, 0, 'b'); G.box(0.8, 138, -0.2, 3.9, 139.95, 0, 'b'); G.box(-3.9, 138, -3.6, -3.7, 139.95, -0.2, 'b'); G.box(3.7, 138, -3.6, 3.9, 139.95, -0.2, 'b'); G.box(-3.9, 138, -3.8, 3.9, 141.7, -3.6, 'b'); G.box(-3.7, 138, -3.6, 3.7, 139.2, -0.2, 'b');
  G.use(SLAB, { sty: STY.concrete, rough: 0.95, seed: 42 }); G.box(-0.5, 138, 0, 0.9, 138.75, 0.7, 'b'); G.box(-0.4, 138.75, 0, 0.8, 139.0, 0.35, 'b'); G.use(WHITE, { sty: STY.concrete, rough: 0.85, seed: 43 }); G.quad(-3.7, 139.2, -3.58, 3.7, 139.2, -3.58, 3.7, 141.7, -3.58, -3.7, 141.7, -3.58);
  const at = [-3.82, -2.65, -1.5, -0.47, 0.87, 1.9, 2.9, 3.82]; for (const [i, x] of at.entries()) { grey(50 + i); G.box(x - 0.075, i === 3 || i === 4 ? 139 : 139.95, -0.19, x + 0.075, 141.6, -0.04, 'tb'); } for (const x of [-3.8, 3.8]) for (const z of [-1.4, -2.6]) { grey(60); G.box(x - 0.07, 139.95, z - 0.07, x + 0.07, 141.6, z + 0.07, 'tb'); }
  if (near) for (let i = 0; i + 1 < at.length; i++) if (i !== 3) for (let k = 0; k < 4; k++) { grey(70 + i * 4 + k); const y = 141.12 + k * 0.12; G.quad(at[i] + 0.075, y, -0.06, at[i + 1] - 0.075, y, -0.06, at[i + 1] - 0.075, y + 0.085, -0.15, at[i] + 0.075, y + 0.085, -0.15); }
  grey(80); G.box(-4.25, 141.6, -4.05, 4.25, 141.82, 0.42, ''); G.use(0x4d4742, { sty: STY.concrete, rough: 0.97, seed: 81 }); G.box(-4.35, 141.82, -4.15, 4.35, 141.95, 0.52, '');
}
// Two pipes on thin posts along the points Q [x, y, z].
function pipes(T, near, Q, h = 1.07) {
  T.use(RAIL);
  for (let i = 0; i < Q.length; i++) {
    const a = Q[i], b = Q[i + 1]; T.seg(a[0], a[1] - 0.05, a[2], a[0], a[1] + h, a[2], 0.03); if (!b) break;
    for (const k of [h, h * 0.52]) T.seg(a[0], a[1] + k, a[2], b[0], b[1] + k, b[2], 0.024);
    const n = max(1, round(hypot(b[0] - a[0], b[2] - a[2]) / (near ? 2.4 : 4.8))); for (let k = 1; k < n; k++) { const p = a.map((v, j) => v + (b[j] - v) * k / n); T.seg(p[0], p[1] - 0.05, p[2], p[0], p[1] + h, p[2], 0.026); }
  }
}
// Wooden posts with cables between them.
function posts(G, T, near, Q, s = 2.9) {
  for (let i = 0; i + 1 < Q.length; i++) {
    const a = Q[i], b = Q[i + 1], n = max(1, round(hypot(b[0] - a[0], b[2] - a[2]) / s));
    for (let k = i ? 1 : 0; k <= n; k++) { const p = a.map((v, j) => v + (b[j] - v) * k / n); G.use(WOOD, { sty: STY.concrete, rough: 0.95, seed: k * 7 + i }); G.box(p[0] - 0.075, p[1] - 0.2, p[2] - 0.075, p[0] + 0.075, p[1] + 1.05, p[2] + 0.075, 'b'); }
    T.use(0x55524b); for (const h of near ? [0.92, 0.5] : [0.92]) T.seg(a[0], a[1] + h, a[2], b[0], b[1] + h, b[2], 0.008);
  }
}

export default (ctx, near) => {
  const G = ctx.geo(), W = ctx.geo(), T = ctx.thin(), on = (y, ...P) => P.map(p => p.length > 2 ? p : [p[0], y, p[1]]);
  // the guard house along the way in: five doors, windows between them, a raised step along its front
  const east = atan2(0.985, -0.175), west = east + PI, A = frame(-5523.65, -2912.9, east);
  house(G, near, A, -12.25, 12.25, 4.2, 138.2, 139.72, 143.06, [['w', -11, 0.75], ['d', -8.8, 1.05], ['w', -6.6, 0.75], ['d', -4.4, 1.05], ['w', -2.2, 0.75], ['d', 0, 1.05], ['h', 1.35, 0.3], ['w', 2.7, 0.75], ['d', 5, 1.05], ['w', 7.3, 0.75], ['d', 9.7, 1.05]], { seed: 3 });
  A(G); G.use(SLAB, { sty: STY.concrete, rough: 0.95, seed: 12 }); G.box(-12.2, 138.4, 0, 12.2, 139.7, 1.15, 'bk');
  // the two houses on the other side of the way, their backs in the mound; the southern one has a doorway to the yard as well
  house(G, near, frame(-5515.45, -2916.2, west), -5.75, 5.75, 3.35, 138.4, 139.4, 142.62, [['w', -3.6, 0.75], ['d', -1.2, 1.05], ['w', 1.3, 0.75], ['w', 3.7, 0.75]], { seed: 5 });
  frame(-5512.9, -2910.72, east - PI / 2)(G); G.use(DARK, { rough: 0.9 }); G.quad(-1.15, 139.6, 0.02, 0.1, 139.6, 0.02, 0.1, 141.85, 0.02, -1.15, 141.85, 0.02); G.use(WHITE, { sty: STY.concrete, rough: 0.85, seed: 31 }); G.quad(-1.15, 139.6, 0.03, -0.45, 139.6, 0.03, -0.45, 141.85, 0.03, -1.15, 141.85, 0.03);
  if (near) { G.use(GREEN, { sty: STY.concrete, rough: 0.92, seed: 8 }); for (const x of [-1.35, 0.1]) G.box(x, 139.5, 0, x + 0.2, 141.95, 0.12, 'b'); G.box(-1.35, 141.95, 0, 0.3, 142.1, 0.14, 'b'); }
  shed(G, near, frame(-5517.1, -2926.5, west + 0.11));
  // on the western platform: a small house at the head of the stairs, a higher one behind it
  const look = atan2(0.72, 0.69); house(G, near, frame(-5522.6, -2895.4, look), -1.9, 1.9, 2.9, 140, FLOOR, 144.55, [['d', -0.2, 1.7]], { seed: 9, slab: 0.2, out: 0.06 }); house(G, near, frame(-5526.7, -2892.2, look), -1.5, 1.5, 2.7, 141.5, FLOOR, 145.1, [['d', -0.35, 1]], { seed: 11, slab: 0.24, out: 0.28 });
  // the canopy between the two platforms: a slab level with the parapet, white columns towards the yard, a wall behind
  frame(-5507, -2883.9, 0.44)(G); G.use(SLAB, { sty: STY.concrete, rough: 0.95, seed: 14 }); G.box(-3.3, 144.08, -2.4, 3.3, 144.5, 2.5, ''); G.use(WHITE, { sty: STY.concrete, rough: 0.9, seed: 15 }); G.box(-3.2, FLOOR - 0.2, 2.2, 3.2, 144.1, 2.4, 'tb');
  for (const x of [-3, 0, 3]) { G.box(x - 0.18, FLOOR - 0.4, -2.2, x + 0.18, 144.1, -1.84, 'tb'); if (near) G.box(x - 0.27, FLOOR - 0.4, -2.29, x + 0.27, FLOOR + 0.35, -1.75, 'b'); }
  // stair houses beside the yard
  house(G, near, frame(-5488.9, -2885.2, atan2(0.4, 0.92)), -1.45, 1.45, 2.7, 140.4, FLOOR, 144.6, [['d', 0, 2.1]], { seed: 16, slab: 0.5, out: 0.1 }); house(G, near, frame(-5490.6, -2900.7, atan2(-0.6, 0.8)), -1.5, 1.5, 2.9, 140.4, FLOOR, 144.5, [['d', 0.3, 1.1]], { seed: 18, slab: 0.4, out: 0.12 });
  // railings along the parapets, and along the platforms towards the yard
  pipes(T, near, [[-5506.3, 144.2, -2880.6], [-5506.4, 144.2, -2877.5], [-5505.7, 144.1, -2874.6], [-5504.3, 143.8, -2871.2], [-5503.4, 143.72, -2869.3], [-5494.2, 143.66, -2869.6], [-5489.6, 143.8, -2871.4], [-5483.6, 143.98, -2873.4], [-5485.2, 144.1, -2883.2], [-5480.6, 144.15, -2885.6], [-5476.5, 143.95, -2888.4], [-5474.8, 143.82, -2892.8], [-5475.4, 143.8, -2896.2], [-5478.6, 143.74, -2899.4], [-5486.6, 143.7, -2904.2]]);
  pipes(T, near, [[-5509.6, 144.15, -2880.9], [-5516.6, 144.12, -2880.4], [-5523.2, 143.9, -2880.3], [-5528.2, 143.75, -2882.8], [-5528.7, 143.75, -2885.2], [-5531, 143.72, -2887.2]]);
  pipes(T, near, on(FLOOR, [-5510.2, -2888.4], [-5513.1, -2892.1], [-5516.1, -2893.5])); pipes(T, near, on(FLOOR, [-5502, -2881.7], [-5497.6, -2881.9], [-5492.7, -2884.1]));
  // posts with cables: at the foot of the mound and round the look-out
  posts(W, T, near, on(139.8, [-5511, -2908.9], [-5505.4, -2904.7], [-5497, -2900.1], [-5494.4, -2896.3]), 1.9);
  posts(W, T, near, [[-5524.6, 143, -2869.4], [-5520.6, 143, -2864.1], [-5516.4, 142.8, -2858.9], [-5509.2, 142.6, -2857.2], [-5495.4, 142.2, -2857.2], [-5486.2, 142.1, -2858.6], [-5479.6, 142.6, -2864.3], [-5466.6, 142.5, -2871.6], [-5464.9, 142.8, -2883.6], [-5467, 142.9, -2898.2]]);
  ctx.put('battery', G); ctx.put('posts', W, { feature: 0.12 }); ctx.wires('rails', T, { round: true });
};
