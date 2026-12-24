import { Context } from './landmarks/context.js';
import { REPLACED, ISLAND_BOX } from './landmarks/replaced.js';
import { collect, having } from '../regions.js';
import { work } from '../load.js';
export { REPLACED, ISLAND_BOX };

// Landmarks are built by helpers, one set each (landmarks/sets.js), and start as soon as this file is there. The page only puts up what they send, always in the same order.
const made = ['bridges', 'towers', 'alcatraz', ...having('landmarks').map(r => `region:${r}`)].map(set => [set, work('landmarks', { set })]); for (const [, p] of made) p.catch(() => {});
export function buildLandmarks(engine) {
  const ctx = new Context(engine), L = { ctx, ms: 0, page: [], stats: ctx.stats };
  L.ready = (async () => { for (const [set, p] of made) try {
    const r = await p, t = performance.now(); if (r.page) { L.page.push(set); const m = (await collect('landmarks')).find(q => `region:${q.region}` === set); m?.value(ctx); } else ctx.play(r); L.ms += performance.now() - t; // a set that needs the page itself is built here, in the picture's time
  } catch (e) { console.error(`[landmarks] ${set}`, e); } })();
  return L;
}
