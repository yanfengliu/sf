import { STY } from '../../../src/world/assets/landmarks/kit.js';
import { frame } from '../../../src/world/assets/landmarks/parts.js';
import { AXIS, MARKER, STONE_TURN } from './plan.js';

const P = frame(...AXIS);
const cut = z => 20.26 - z * 0.326;
const corners = [[-0.72, 0.54], [-0.70, 0.56], [0.70, 0.56], [0.72, 0.54],
  [0.72, -0.54], [0.70, -0.56], [-0.70, -0.56], [-0.72, -0.54]];
const cap = ([x, z]) => [x, cut(z), z];

// Dark polished stone in two pieces. A fine recessed joint follows the level bed
// of the cap, while its sawn upper face slopes down towards the fountain.
export default function marker(ctx, near) {
  const G = ctx.geo();
  P(G, ...MARKER, STONE_TURN);
  G.use(0x585650, { sty: STY.concrete });
  G.box(-0.71, 14.28, -0.55, 0.71, 14.68, 0.55, 'bt');
  G.use(0x101213, { sty: STY.smooth, rough: 0.4 });
  G.box(-0.701, 19.8, -0.544, 0.701, 19.88, 0.544, 'bt');
  for (const [y, top, col] of [[14.656, () => 19.839, 0x252729], [19.854, cut, 0x27292c]]) {
    G.use(col, { sty: STY.smooth, rough: 0.19 });
    for (let i = 0; i < corners.length; i++) {
      const [x, z] = corners[i], [a, b] = corners[(i + 1) % 8];
      G.quad(x, y, z, a, y, b, a, top(b), b, x, top(z), z);
    }
  }
  for (const ids of [[0, 1, 2, 3], [0, 3, 4, 7], [7, 4, 5, 6]]) G.quad(...ids.flatMap(i => cap(corners[i])));
  ctx.put('Commemorative stone', G);
  if (!near) return;

  // Abstract traces of incised lines. Leave the identifying seal and inscriptions out.
  const F = ctx.geo();
  P(F, ...MARKER, STONE_TURN);
  F.use(0x827f78, { sty: STY.smooth, rough: 0.76 });
  const line = (y, a, b, d) => F.quad(-0.722, y, a, -0.722, y, b, -0.722, y + d, b, -0.722, y + d, a);
  for (const [start, rows] of [[17.68, 3], [16.48, 3], [16.14, 5], [15.68, 5], [15.22, 4]]) {
    for (let i = 0; i < rows; i++) line(start - i * 0.079, -0.363, i === rows - 1 ? 0.175 : 0.357 - 0.022 * (i % 3), i ? 0.012 : 0.018);
  }
  ctx.put('Cut lines', F, { feature: 0.012 });
}
