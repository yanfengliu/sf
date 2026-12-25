import { STY, LAMP, f } from './fort-plan.js';
import { bricks } from './kit.js';
import { scarp } from './fort-scarp.js';
import { court, real } from './fort-casemates.js';
import { quarters } from './fort-quarters.js';
import { roof } from './fort-roof.js';
import { light } from './fort-light.js';
import { things } from './fort-guns.js';

// Fort Point, put together: what each part draws goes into one of these writers. Far away they are all one.
export default (ctx, near) => {
  const all = near ? null : ctx.geo(), room = { net: 1 << 17, white: 1 << 16, stone: 1 << 16, scarp: 1 << 16, vault: 1 << 15 }, g = new Proxy({}, { get: (o, k) => all ?? (o[k] ??= ctx.geo(0, room[k])) });
  scarp(g, near, real); court(g, near); quarters(g, near); roof(g, near); light(g, near); if (near) things(g);
  // After dark one strong lamp low before the land front, to the left of the gate, lights that wall, most of all west of itself; the lighthouse stays dark (photograph of 2010). Lamps throw no shadows here, and its light would fill the court as well: so a row of short ones along the wall stands for it, each of them ends where the court begins.
  const tone = [1.5, 0.93, 0.36]; ctx.glow(f.w(...LAMP), { cd: 900, tone, reach: 13, seen: 0.14 }); for (const [x, cd] of [[-27, 1300], [-16, 2900], [-5, 4300], [6, 2100], [17, 1050], [28, 720]]) ctx.glow(f.w(x, 9.4, 8), { cd, tone, reach: 19 });
  if (!near) { ctx.put('fort', all); return; }
  for (const k of ['scarp', 'court', 'quarters']) bricks(ctx, `fort ${k}`, g[k], STY.fpBrick, STY.fpCourse, { share: 0.183 });
  for (const k of ['stone', 'vault', 'white', 'roof', 'ground', 'light']) ctx.put(`fort ${k}`, g[k]);
  ctx.put('fort shutters', g.shutters, { feature: 0.05 }); ctx.put('fort iron', g.iron, { feature: 0.045 }); ctx.put('fort net', g.net, { feature: 0.03 }); ctx.put('fort rig', g.rig, { feature: 0.03 }); ctx.put('fort things', g.things, { feature: 0.12 });
};
