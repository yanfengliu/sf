import { boulder } from '../../src/world/assets/landmarks/rocks.js'; import { STY } from '../../src/world/assets/landmarks/kit.js'; import { BOULDERS } from './plan.js';

// The loose rocks between the ruins of the Sutro Baths, each at its place and size in the raw points of the laser survey, and the mouths of the two old tunnels in the cliff behind the round basin (places from the same survey, their depth only darkness).
const TAN = [0x8d7f69, 0x83765f, 0x96886f, 0x7a6e5a], WET = 0x4e473c;
const rnd = i => { const s = Math.sin(i * 91.7 + 47.3) * 43758.5453; return s - Math.floor(s); };

export default (ctx, near) => {
  const G = ctx.geo(), by = BOULDERS.map((b, i) => [i, b[4] * b[5] * (b[2] - b[3])]).sort((p, q) => q[1] - p[1]), big = new Set(by.slice(0, 26).map(q => q[0]));
  BOULDERS.forEach(([x, z, top, g, w, d], i) => { const h = top - g + 0.6, level = near ? 2 : big.has(i) ? 1 : 0, k = [1.13, 1.04, 1][level]; /* coarse ones lie inside their sphere */ boulder(G, x, top - h / 2, z, w * 0.56 * k, h * 0.6 * k, d * 0.56 * k, { rot: rnd(i) * 0.7 - 0.35, seed: i + 3, level, col: top < 5.6 ? WET : TAN[i % 4] }); });
  // cave mouths: a dark arch, rocks to both sides and over it
  const mouth = (x, y, z, w, h, n) => {
    const K = near ? 9 : 6, P = Array.from({ length: K + 1 }, (_, i) => { const a = Math.PI * i / K, r = 1 + 0.1 * (rnd(i * 7 + n) - 0.5); return [x + Math.cos(a) * w / 2 * r, y + 0.35 + Math.sin(a) ** 0.8 * (h - 0.35) * r]; }); G.use(0x080706, { sty: STY.concrete, rough: 1, seed: n, ao: 0.1 }); // from the right foot over the crown to the left one
    for (let i = 0; i < K; i++) G.tri(x, y - 0.8, z, P[i][0], P[i][1], z, P[i + 1][0], P[i + 1][1], z); G.tri(x, y - 0.8, z, x + w / 2, y - 0.8, z, ...P[0], z); G.tri(x, y - 0.8, z, ...P[K], z, x - w / 2, y - 0.8, z);
    const N = near ? 9 : 7; for (let i = 0; i <= N; i++) { const a = Math.PI * (i / N * 1.24 - 0.12), s = 0.75 + 0.5 * rnd(i + n * 13); boulder(G, x + Math.cos(a) * (w / 2 + 0.62), y + 0.2 + Math.sin(a) * (h + 0.3), z - 0.55 - 0.35 * Math.sin(a), 0.95 * s, 0.85 * s, 1.35, { rot: rnd(i + n) - 0.5, seed: n * 31 + i, level: near ? 2 : 1, col: TAN[(i + n) % 4], lying: false }); }
  };
  mouth(-8311, 6.4, 2347.9, 3.2, 2.7, 1); mouth(-8321.5, 4.0, 2348.6, 2.1, 2.2, 2);
  ctx.put('rocks', G);
};
