// The cliffs alone with the sea, to work on them without the city: /stage.html?asset=../ground/cliff/stage&bare&still=1. Development only.
import { buildWater } from '../../water.js';
import { load } from '../../load.js';
import { treeModels } from '../../assets/trees.js';
import { Cliff } from './index.js';
import { SEA } from './place.js';
export async function stage(sf, e) {
  sf.water = buildWater(e); sf.water.setShelter(await load('lee.bin')); await treeModels(e, ['brush']); const c = sf.cliff = new Cliff(e); await c.settle(); sf.groundAt = (x, z) => Math.max(SEA, c.height(x, z) ?? SEA);
  sf.views = { end: { at: [-5953, -2748], y: 165, look: [-5953 + 84.8, 165 - 7, -2748 + 53], fov: 47.4 } };
}
