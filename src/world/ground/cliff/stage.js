// The cliffs alone with the sea and the fog signal station, to work on them without the city: /stage.html?asset=../ground/cliff/stage&bare&still=1. Development only.
import { buildWater } from '../../water.js';
import { Context } from '../../assets/landmarks/context.js';
import { Works } from '../../assets/landmarks/stream.js';
import { load, work } from '../../load.js';
import { collect } from '../../regions.js';
import { treeModels } from '../../assets/trees.js';
import { Cliff } from './index.js';
import { SEA } from './place.js';
export async function stage(sf, e) {
  sf.water = buildWater(e); sf.water.setShelter(await load('lee.bin')); await treeModels(e, ['brush']); const c = sf.cliff = new Cliff(e); await c.settle(); sf.groundAt = (x, z) => Math.max(SEA, c.height(x, z) ?? SEA);
  const list = (await collect('famous')).filter(r => r.region === 'headlands').flatMap(({ region, value }) => value.map(q => ({ ...q, region }))), ctx = new Context(e), works = ctx.works = new Works(ctx, list, args => work('landmark', args)); works.open = true; sf.dress = { landmarks: { ctx, works, settle: now => works.settle(now) } }; await works.settle();
  sf.views = { end: { at: [-5953, -2748], y: 165, look: [-5953 + 84.8, 165 - 7, -2748 + 53], fov: 47.4 } };
}
