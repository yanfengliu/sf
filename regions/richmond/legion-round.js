import { settle, mirror } from './kit.js';
import { PLACE, STY, C } from './legion-stone.js';
import { rear, REARWIN, SHELLS } from './legion-walls.js';
import { rotunda } from './legion-rotunda.js';
import { roundFigures } from './legion-figures.js';

// The rounded middle of the Legion's rear front, with its busts, trophies and statues, and the frames, sills and busts of the windows beside it, as a landmark of its own: nobody in the court sees it, and nobody on the golf course sees the court. So each of the two may have as many corners as it needs. The rear wall itself belongs to the house (legion-of-honor.js).
export default (ctx, near) => {
  const G = ctx.geo(); rotunda(ctx, G, G, near); if (!near) { // the same in outline
    G.at(0, 0, 0, Math.PI); G.use(C.carved, { sty: STY.lhCarved }); for (const x of REARWIN) for (const c of [x, -x]) { const box = (w, y0, y1, d, no = 'k', x0 = c - w, x1 = c + w) => G.box(x0, y0, 34.3, x1, y1, 34.34 + d, no);
      box(1.1, 118.45, 118.62, 0.15); box(1.04, 118.62, 119.2, 0.12); box(1.1, 119.2, 119.32, 0.18); box(1.16, 122.88, 123, 0.13); box(1.33, 123, 123.13, 0.29); box(0.8, 123.13, 123.3, 0.27); box(0.4, 123.3, 123.5, 0.27); G.tri(c - 1.33, 123.12, 34.63, c + 1.33, 123.12, 34.63, c, 123.75, 34.63);
      for (const e of [-1.08, 0.98]) box(0, 122.4, 122.88, 0.11, 'kt', c + e, c + e + 0.1); for (const e of [-0.9, 0.655]) box(0, 119.32, 122.88, 0.09, 'kbt', c + e, c + e + 0.245); for (const [p, q] of [[-0.655, -0.57], [-0.055, 0.055], [0.57, 0.655]]) G.box(c + p, 119.35, 34.085, c + q, 122.43, 34.14, 'kbt'); for (const [p, q] of [[119.35, 119.44], [121.56, 121.7], [122.34, 122.43]]) G.box(c - 0.655, p, 34.085, c + 0.655, q, 34.14, 'klr'); box(0.66, 122.43, 122.88, 0.09); G.box(c - 0.6, SHELLS - 0.55, 34.05, c + 0.6, SHELLS + 0.55, 34.3, ''); }
    G.at(); ctx.put('legion rotunda', settle(G, PLACE)); return; }
  const R = ctx.geo(), S = ctx.geo(); rear(ctx.geo(), R, true); mirror(R); roundFigures(ctx, G, R); rotunda(ctx, S, S, false);
  ctx.put('legion rotunda', settle(G, PLACE), { feature: 0.2 }); ctx.put('legion rotunda, simple', settle(S, PLACE), { until: 4 }); ctx.put('legion rear', settle(R, PLACE), { feature: 0.08 });
};
