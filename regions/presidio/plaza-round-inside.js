import { ccw } from '../../src/world/assets/landmarks/mesh.js';
import { frame } from '../../src/world/assets/landmarks/parts.js';
import { STY } from '../../src/world/assets/landmarks/styles.js';
import { C, atan2, cos, rad, sin } from './plaza-kit.js';
import { ROUND, STACK } from './plaza-lines.js';

// The room of the Round House as one sees it through its ring of glass (the panes are left open in both versions, glass can only be drawn opaque).
// After a photograph of 2019: white ceiling with radial beams, warm globe lamps, places along the windows; the kitchen in the middle, its counter and the furniture are guessed.
const H = frame(...ROUND, 0), P = (r, a) => [r * cos(a * rad), r * sin(a * rad)], face = (G, a, r = 0) => H(G, ...P(r, a), atan2(cos(a * rad), sin(a * rad))), arc = (G, prof, a, b, step, opt) => G.lathe(0, 0, prof, Math.max(1, Math.round((b - a) / step)), { a0: b * rad, a1: (2 * b - a) * rad, ...opt });
const FLOOR = 55.03, TOP = 58.2, SILL = 55.96, WOOD = 0x7a5b3e;

// Where the light of the globes comes from, for the lamps of both versions.
export const LIGHTS = [205, 255, 305, 355, 45].map(a => H.w(P(4.9, a)[0], 57.3, P(4.9, a)[1]));

export default function inside(G, near) {
  const plaster = (ao = 0.6) => G.use(0xd9d4c6, { sty: STY.concrete, rough: 0.92, seed: 8, ao }); H(G);
  G.use(0x6a5644, { sty: STY.concrete, rough: 0.55, ao: 0.5 }); arc(G, [[7.75, FLOOR], [0, FLOOR]], 0, 360, 10);
  G.use(0xf2eee2, { sty: STY.concrete, rough: 0.92, seed: 8 }); arc(G, [[0, TOP], [7.72, TOP]], 0, 360, 10); for (let a = 2.5; a < 360; a += 20) { face(G, a); G.box(-0.06, 57.97, 2.4, 0.06, TOP + 0.01, 7.6, 't'); } H(G);
  // wall below the sill and before the kitchen, seen from inside; board along the sill
  plaster(0.5); arc(G, [[7.6, SILL], [7.6, FLOOR]], 142.5, 362.5, 10); arc(G, [[7.6, SILL], [7.6, FLOOR]], 12.5, 52.5, 10); arc(G, [[7.6, SILL], [7.6, FLOOR]], 62.5, 82.5, 10); arc(G, [[7.62, TOP], [7.62, FLOOR]], 82.5, 142.5, 10);
  G.use(WOOD, { sty: STY.concrete, rough: 0.5, ao: 0.8 }); arc(G, [[7.7, 56.02], [7.14, 56.02], [7.14, 55.97]], 200, 350, 6); G.use(0x4a3828, { sty: STY.concrete, rough: 0.6, ao: 0.5 }); arc(G, [[7.14, 55.975], [7.6, 55.975]], 200, 350, 6);
  // kitchen, counter, menu, coffee machine
  plaster(0.65); G.prism(ccw(STACK.map(([x, z]) => [x * 0.99, z * 0.99 + 0.02])), FLOOR - 0.02, TOP, { cap: false });
  G.use(WOOD, { sty: STY.timber, rough: 0.6, ao: 0.7 }); G.box(-3.2, FLOOR, -2.95, 2.2, 56.04, -2.35); G.use(0xc4c0b6, { sty: STY.smooth, rough: 0.35 }); G.box(-3.26, 56.04, -3.02, 2.26, 56.09, -2.3); G.use(0x26272a, { sty: STY.smooth, rough: 0.6 }); G.box(-2.3, 57, -1.42, 0.2, 57.75, -1.36); G.use(0x9ea1a1, { sty: STY.metal, rough: 0.3 }); G.box(-2.6, 56.09, -2.75, -1.9, 56.5, -2.4); G.box(0.7, 56.09, -2.7, 1, 56.32, -2.45);
  // globe lamps, warm: bright by day, shining after dark
  for (const [r, n, a0, by] of [[5.6, 12, 15, 30], [3.4, 5, 212, 29]]) for (let k = 0; k < n; k++) {
    const [x, z] = P(r, a0 + k * by), globe = () => G.use(0xf6dfae, { sty: STY.smooth, rough: 0.5, ex: 200 }); if (!near) { globe(); G.lathe(x, z, [[0, 57.17], [0.16, 57.33], [0, 57.49]], 5); continue; }
    G.use(0x6f5c40, { sty: STY.metal, rough: 0.4 }); G.tube(x, 57.5, z, x, TOP, z, 0.012, 0.012, 5); G.lathe(x, z, [[0.06, 57.46], [0.07, 57.52], [0, 57.55]], 8); globe(); G.lathe(x, z, [[0, 57.18], [0.09, 57.2], [0.15, 57.27], [0.155, 57.35], [0.11, 57.44], [0.06, 57.47]], 10, { smooth: true });
  }
  if (!near) return;
  // stools along the windows, round tables with two chairs
  for (let a = 208; a < 346; a += 7.5) { const [x, z] = P(6.7, a); G.use(C.black, { sty: STY.metal, rough: 0.5 }); G.lathe(x, z, [[0.17, FLOOR], [0.03, FLOOR + 0.03], [0.02, 55.66]], 7); G.use(WOOD, { sty: STY.concrete, rough: 0.6 }); G.lathe(x, z, [[0.16, 55.66], [0.16, 55.71], [0, 55.71]], 9); }
  for (const a of [216, 243, 270, 297, 324, 30]) { const [x, z] = P(4.9, a); G.use(C.black, { sty: STY.metal, rough: 0.5 }); G.lathe(x, z, [[0.22, FLOOR], [0.03, FLOOR + 0.04], [0.03, 55.74]], 8); G.use(0xcfc9ba, { sty: STY.smooth, rough: 0.5 }); G.lathe(x, z, [[0.36, 55.74], [0.37, 55.77], [0, 55.77]], 16); G.use(WOOD, { sty: STY.concrete, rough: 0.6 }); for (const e of [-1, 1]) { H(G, x, z, a * rad + e * 1.2); G.box(-0.2, 55.45, 0.45, 0.2, 55.49, 0.85, ''); G.box(-0.2, 55.62, 0.83, 0.2, 55.9, 0.86, ''); for (const [u, w] of [[-0.18, 0.47], [0.18, 0.47], [-0.18, 0.83], [0.18, 0.83]]) G.box(u - 0.014, FLOOR, w - 0.014, u + 0.014, w > 0.6 ? 55.9 : 55.45, w + 0.014, 'bt'); H(G); } }
}
