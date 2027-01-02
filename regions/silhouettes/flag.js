// The great rainbow flag of the Castro on its pole at Harvey Milk Plaza: 20 by 30 feet on 70 feet of steel, moved by the city's wind (../../src/world/assets/landmarks/hoists.js).
import { STY } from '../../src/world/assets/landmarks/styles.js';
import { hoist } from '../../src/world/assets/landmarks/hoists.js';

const RAINBOW = { bars: [0xc4212b, 0xe0761f, 0xeac52c, 0x23813f, 0x2549a0, 0x6a2f85].map((c, i) => [0, 1, i / 6, (i + 1) / 6, c]) };

export default function flagpole(ctx, near) {
  const G = ctx.geo(0, 1 << 10).at(-1382, 45.1, 4356, 0), H = 21.3, n = near ? 14 : 7;
  G.use(0x8d8883, { sty: STY.stone }); G.box(-0.75, -1, -0.75, 0.75, 0.5, 0.75);
  G.use(0xcdd0d2, { sty: STY.smooth, rough: 0.28 }); G.lathe(0, 0, [[0.4, 0.5], [0.4, 0.62], [0.25, 0.75], [0.23, 2], [0.11, H]], n, { smooth: true });
  G.use(0xd6ae45, { sty: STY.metal, rough: 0.25 }); G.lathe(0, 0, [[0.03, H], [0.17, H + 0.12], [0.22, H + 0.28], [0.17, H + 0.44], [0.02, H + 0.52]], n, { smooth: true });
  hoist(G, 0.17, H - 0.15, 0, 9.1, 6.1, RAINBOW, { seed: 4, lines: true });
  ctx.put('Rainbow flag, pole', G);
}
