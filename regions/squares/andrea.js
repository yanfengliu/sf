import { STY } from '../../src/world/assets/landmarks/styles.js';

// Andrea's Fountain in Ghirardelli Square: a low round wall around the water and a bronze plant in its middle, whose leaves the jets fall on. The mermaids and turtles that sit there are left out: nobody has measured them.
export const FOUNTAIN = { x: -265.8, z: -492.4, r: 4.4, low: 18.1, top: 19.12, water: 18.79 };
const LEAVES = [[0.2, 0.5, 19.3, 0.42], [1.3, 0.95, 19.02, 0.5], [2.2, 0.55, 19.55, 0.34], [2.9, 1.15, 18.95, 0.46], [3.9, 0.6, 19.2, 0.44], [4.6, 1.05, 18.98, 0.52], [5.4, 0.7, 19.42, 0.36], [6.0, 1.2, 18.93, 0.4]];

export default (ctx, near) => {
  const G = ctx.geo(), { x, z, r, low, top, water } = FOUNTAIN, n = near ? 64 : 28; G.at(x, 0, z).use(0xa8a195, { sty: STY.concrete, rough: 0.9 }); G.lathe(0, 0, [[r + 0.36, low], [r + 0.36, top - 0.03], [r + 0.33, top], [r + 0.02, top], [r - 0.01, top - 0.03], [r - 0.01, water - 0.35]], n);
  G.use(0x4a4234, { sty: STY.metal, rough: 0.55 }); G.lathe(0, 0, [[1.3, water - 0.3], [1.05, water + 0.04], [0.62, water + 0.16], [0.3, water + 0.42], [0.2, water + 0.95], [0.1, water + 1.02]], near ? 20 : 8);
  for (const [a, d, y, w] of LEAVES) { const px = d * Math.cos(a), pz = d * Math.sin(a); G.lathe(px, pz, [[w * 0.2, y - 0.03], [w, y], [w, y + 0.025], [w * 0.55, y + 0.01], [0, y + 0.015]], near ? 14 : 6); if (near) G.tube(px * 0.25, water + 0.2, pz * 0.25, px, y, pz, 0.045, 0.03, 6); }
  ctx.put('fountain', G);
};
