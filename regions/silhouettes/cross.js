// The concrete cross of 1934 on Mount Davidson, 103 feet (31.4 m) with arms of 39 feet, poured in lifts of boards. Its place, turn and width are those of the outline the map had as a house.
import { STY, plain } from '../../src/world/assets/landmarks/styles.js';
import { ccw, shade } from '../../src/world/assets/landmarks/mesh.js';

plain('silBoards', 'concrete', { joint: [0.31, 1.22, 0.014, 0.16], weather: [0.14, 0.2, 0.14, 0] });

export default function cross(ctx, near) {
  const G = ctx.geo(0, 1 << 10).at(-3058.8, 283.84, 7026.5, 1.424), col = 0xd2ccbf;
  const cut = (x, z, c) => ccw([[-x + c, -z], [x - c, -z], [x, -z + c], [x, z - c], [x - c, z], [-x + c, z], [-x, z - c], [-x, -z + c]]); // cut corners catch the light
  G.use(shade(col, 0.84), { sty: STY.silBoards, seed: 7 }); G.prism(cut(1.47, 1.37, 0.16), -2, 3.6, { cap: false });
  G.use(col, { sty: STY.silBoards, seed: 3 }); G.prism(cut(1.45, 1.35, 0.16), 3.6, 31.4);
  for (const [x0, x1] of [[-5.95, -1.43], [1.43, 5.95]]) { G.use(col, { sty: STY.silBoards, seed: 11 }); G.box(x0, 21.5, -1.24, x1, 24.5, 1.24, ''); }
  // rain runs dark from the arms and the head
  G.use(shade(col, 0.78), { sty: STY.silBoards, seed: 5 });
  for (const z of [-1.355, 1.355]) { const s = Math.sign(z); for (const [x, w, y0, y1] of [[-0.9, 0.22, 15.5, 21.5], [0.55, 0.34, 17, 21.5], [1.05, 0.14, 19, 21.5], [-0.35, 0.18, 28.4, 31.3], [0.8, 0.26, 29.2, 31.3]]) s > 0 ? G.quad(x, y0, z + 0.004, x + w, y0, z + 0.004, x + w, y1, z + 0.004, x, y1, z + 0.004) : G.quad(x + w, y0, z - 0.004, x, y0, z - 0.004, x, y1, z - 0.004, x + w, y1, z - 0.004); }
  G.use(0x989286, { sty: STY.concrete }); G.box(-2.5, -1.5, -2.4, 2.5, 0.4, 2.4); G.box(-3.2, -1.5, -3.1, 3.2, 0.12, 3.1);
  if (near) { G.use(0x5b4a2c, { sty: STY.metal, rough: 0.4 }); G.box(-0.55, 1.25, 1.35, 0.55, 2.05, 1.41); }
  ctx.put('Mount Davidson Cross', G);
}
