// San Francisco Museum of Modern Art: the brick building of 1995 in three steps round its slanted eye of striped granite, and behind it the long white extension of 2016 with its rippled skin.
// Read out of the laser points of 2023 (plan, thirteen cuts, five fronts unrolled) and six photographs, regions/soma/notes.md.
import { STY } from '../../../src/world/assets/landmarks/styles.js';
import { EAST, O, TURN } from './plan.js';
import { brick } from './brick.js';
import { wing } from './wing.js';

export default function museum(ctx, near) {
  const G = ctx.geo(), use = (c, s, o = {}) => G.use(c, { sty: STY[s], rough: 0.85, ...o }); G.at(O[0], 0, O[1], TURN);
  brick(G, near, use); wing(G, near, use); ctx.put('museum', G);
  // ---- after dark: the entrance hall, the brick from below, the towers and the eye from the roofs before them, the hall at Howard Street
  for (const x of [-9, 0, 9]) ctx.glow(G.place(x, 11.7, -2.4), { cd: 420, tone: 1, reach: 11 }); for (const z of [-54, -62, -70]) ctx.glow(G.place(EAST + 0.8, 15.6, z), { cd: 380, tone: 0, reach: 12 });
  for (const s of [-1, 1]) { ctx.flood(G.place(s * 9.5, 33.6, -13), G.place(s * 4, 44, -29), { cd: 5200, tone: 0, wide: 0.7 }); ctx.flood(G.place(s * 20, 9.6, 6.5), G.place(s * 19, 18, 0), { cd: 2200, tone: 1, wide: 0.9 }); ctx.flood(G.place(s * 25, 33.5, -22), G.place(s * 17, 42, -34.5), { cd: 2200, tone: 1, wide: 0.8 }); }
}
