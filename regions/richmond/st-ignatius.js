import { mirror, settle } from './kit.js';
import { PLACE, T, DOME, patterns } from './ignatius-parts.js';
import { middle, centre, lantern, statue, words, towerBody } from './ignatius-front.js';
import { upper } from './ignatius-high.js';
import { aisles, nave, northFront, dome, campanile } from './ignatius-nave.js';

// St. Ignatius Church of 1914 on the hill of the university: two towers on Fulton Street, nave and aisles, dome over the choir, bell tower. Italian and Roman baroque in grey brick, cream and yellow terracotta.
// Drawn at rest, the right half first; its mirror image is the left one. Then come the parts that stand once; at the end everything moves to its place.
export default (ctx, near) => {
  const G = ctx.geo(), pieces = [], piece = (name, opt) => { const g = ctx.geo(); if (near) pieces.push([name, g, opt]); return g; }, P = patterns(ctx, near);
  const F = piece('ignatius front', { feature: 0.08 }), U = piece('ignatius towers', { feature: 0.08 }), N = piece('ignatius choir', { feature: 0.08 }), A = piece('ignatius sides', { feature: 0.08 }), B = piece('ignatius balusters', { feature: 0.05 }), S = piece('ignatius balusters, simple', { until: 16 }), M = near ? piece('ignatius details, simple', { until: 10 }) : G; for (const g of [F, U, N, A]) g.afar = M;
  middle(G, F, B, S, P, near); towerBody(G, F, P, near); upper(G, U, P, near); nave(G, N, P, near); for (const g of [G, F, U, N, B, S, ...near ? [M] : []]) mirror(g);
  centre(G, F, near); lantern(G, F, near); statue(G, near); aisles(G, A, B, S, P, near); northFront(G, N, P, near); dome(G, N, near); campanile(G, N, near); if (near) words(F);
  ctx.put('ignatius', settle(G, PLACE)); for (const [name, g, opt] of pieces) if (g.n) ctx.put(name, settle(g, PLACE), opt);
  lights(ctx);
};
// Night after a photograph of 2024: amber in the portico, a pale light on the towers from the cornices, violet under the pediments, rose in the three lanterns.
const AMBER = [1.5, 0.86, 0.32], PALE = [1.22, 1.02, 0.66], VIOLET = [0.86, 0.72, 1.5], ROSE = [1.35, 0.78, 0.86];
function lights(ctx) {
  const w = PLACE.w; for (const x of [-7.3, -3.65, 0, 3.65, 7.3]) ctx.glow(w(x, 113.9, 2.2), { cd: 130, tone: AMBER, reach: 10 });
  for (const s of [-1, 1]) {
    ctx.flood(w(s * T, 104.6, 9.6), w(s * T, 111, 4.4), { cd: 210, tone: PALE, wide: 1.4, reach: 18 }); ctx.flood(w(s * T, 118.7, 9.4), w(s * T, 125, 4.4), { cd: 190, tone: PALE, wide: 1.4, reach: 17 }); ctx.flood(w(s * (T + 5.8), 118.7, 0), w(s * (T + 4.4), 125, 0), { cd: 110, tone: PALE, wide: 1.4, reach: 15 });
    for (const [dx, dz] of [[0, 7.2], [7.2, 0], [0, -7.2], [-7.2, 0]]) ctx.flood(w(s * T + dx, 133.5, dz), w(s * T + dx * 0.52, 139.4, dz * 0.52), { cd: 260, tone: PALE, wide: 0.72, reach: 17 }); // from the cornice: the walls between the columns, not the moulding under them
    ctx.glow(w(s * T, 148, 0), { cd: 130, tone: PALE, reach: 7 }); ctx.glow(w(s * T, 161, 0), { cd: 34, tone: ROSE, reach: 4 }); ctx.flood(w(s * 4, 119, 5), w(s * 4, 125.5, 0.6), { cd: 190, tone: AMBER, wide: 1.1, reach: 13 });
  }
  ctx.glow(w(0, 137.2, -1.25), { cd: 60, tone: ROSE, reach: 5 });
  ctx.flood(w(0, 122, 7), w(0, 131, 1.8), { cd: 150, tone: VIOLET, wide: 0.8, reach: 14 }); for (const x of [-7.5, -3.75, 0, 3.75, 7.5]) ctx.flood(w(x, 113.6, 7.2), w(x, 115.3, 4), { cd: 34, tone: VIOLET, wide: 1, reach: 6 }); for (const s of [-1, 1]) ctx.flood(w(s * T, 114.6, 8.2), w(s * T, 116.8, 4.75), { cd: 45, tone: VIOLET, wide: 1, reach: 7 }); for (const s of [-1, 1]) ctx.flood(w(s * 10.5, 130.4, DOME + 10.5), w(0, 137, DOME), { cd: 170, tone: PALE, wide: 0.9, reach: 20 });
}
