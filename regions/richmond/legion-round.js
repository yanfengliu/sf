import { settle } from './kit.js';
import { PLACE } from './legion-stone.js';
import { rotunda } from './legion-rotunda.js';
import { roundFigures } from './legion-figures.js';

// The rounded middle of the Legion's rear front, with its busts, trophies and statues, as a landmark of its own: nobody in the court sees it, and nobody on the golf course sees the court. So each of the two may have as many corners as it needs.
export default (ctx, near) => {
  const G = ctx.geo(); rotunda(ctx, G, G, near); if (!near) { ctx.put('legion rotunda', settle(G, PLACE)); return; }
  roundFigures(ctx, G); ctx.put('legion rotunda', settle(G, PLACE), { feature: 0.2 }); const S = ctx.geo(); rotunda(ctx, S, S, false); ctx.put('legion rotunda, simple', settle(S, PLACE), { until: 4 });
};
