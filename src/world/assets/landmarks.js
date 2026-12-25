import { Context } from './landmarks/context.js';
import { REPLACED, ISLAND_BOX } from './landmarks/replaced.js';
import { collect, having } from '../regions.js';
import { work } from '../load.js';
import { Works } from './landmarks/stream.js';
export { REPLACED, ISLAND_BOX };

// Landmarks are built by helpers, one set each (landmarks/sets.js), and start as soon as this file is there (not on the stage, which shows a single one). The page only puts up what they send, always in the same order.
const made = (/stage\.html$/.test(location.pathname) ? [] : ['bridges', 'towers', 'alcatraz', ...having('landmarks').map(r => `region:${r}`)]).map(set => [set, work('landmarks', { set })]); for (const [, p] of made) p.catch(() => {});
// The famous buildings of the regions, which come and go (landmarks/stream.js).
const famous = collect('famous').then(l => l.flatMap(({ region, value }) => value.map(q => ({ ...q, region }))));
// first: the view the visit starts with.
export function buildLandmarks(engine, first) {
  const ctx = new Context(engine), L = { ctx, ms: 0, page: [], stats: ctx.stats, works: null, settle: async now => { await L.listed; await L.works.settle(now); } };
  L.listed = famous.then(list => { L.works = ctx.works = new Works(ctx, list, args => work('landmark', args)); if (first) L.works.begin(first); });
  L.ready = (async () => { for (const [set, p] of made) try {
    const r = await p, t = performance.now(); if (r.page) { L.page.push(set); const m = (await collect('landmarks')).find(q => `region:${q.region}` === set); m?.value(ctx); } else ctx.play(r); L.ms += performance.now() - t; // a set that needs the page itself is built here, in the picture's time
  } catch (e) { console.error(`[landmarks] ${set}`, e); } })();
  return L;
}

// For whoever makes one: /stage.html?asset=landmarks&region=civic-center&only=city-hall. One building or several (only=a,b) on flat ground at the height that famous.js gives, under the real sky; &far shows the far version, &near the near one at any distance.
// Views, for the first building by these names, for each as <id>-<view>: front, left, back, right (from eye height a little up), street, corner, door (as a passer-by sees it), above, plan (straight down, north up, like the aerial pictures), far (large in a long lens), km (as it looks from a kilometre away).
export async function stage(sf, engine) {
  const Q = new URLSearchParams(location.search), list = (await famous).filter(w => (!Q.get('region') || w.region === Q.get('region')) && (!Q.get('only') || Q.get('only').split(',').includes(w.id))); if (!list.length) throw new Error(`no such landmark; there are ${(await famous).map(w => `${w.region}/${w.id}`).join(', ')}`);
  const ctx = new Context(engine), works = ctx.works = new Works(ctx, list, args => work('landmark', args)), a = list[0]; works.open = true; works.only = Q.has('far') ? 'far' : Q.has('near') ? 'near' : null; sf.dress = { landmarks: { ctx, works, settle: now => works.settle(now) } }; sf.groundAt = () => a.ground;
  engine.opaque.children.find(o => o.geometry?.type === 'PlaneGeometry')?.geometry.translate(a.at[0], a.ground, a.at[1]); const V = sf.views = {};
  for (const w of list) { const [p, q] = w.face ?? [0, -1], l = Math.hypot(p, q), f = [p / l, q / l], s = [f[1], -f[0]], R = Math.max(w.r, w.top * 0.8), g = w.ground, put = (name, front, right, h, look, fov) => { const v = { at: [w.at[0] + f[0] * front + s[0] * right, w.at[1] + f[1] * front + s[1] * right], y: g + h, look: [w.at[0], g + look, w.at[1]], fov }; V[`${w.id}-${name}`] = v; if (w === a) V[name] = v; }, fit = d => 2 * Math.atan(R * 1.25 / d) * 180 / Math.PI;
    const d = R * 2.6, m = w.top * 0.5; put('front', d, 0, 4 + m * 0.4, m, 42); put('left', 0.01, -d, 4 + m * 0.4, m, 42); put('back', -d, 0.01, 4 + m * 0.4, m, 42); put('right', 0.01, d, 4 + m * 0.4, m, 42); put('street', w.r + 22, 6, 1.7, Math.min(m, 14), 68); put('corner', w.r * 0.95 + 14, w.r * 0.95 + 14, 1.7, Math.min(m, 16), 62); put('door', w.r * 0.6 + 14, 2, 1.7, 4, 50);
    put('above', d * 0.75, d * 0.55, w.top + R * 1.1, w.top * 0.3, 45); put('far', 820, 380, 40, m, fit(904)); put('km', 900, 420, 40, m, 45); V[`${w.id}-plan`] = { at: [w.at[0], w.at[1] + 0.5], y: g + 900, look: [w.at[0], g, w.at[1]], fov: fit(900) }; if (w === a) V.plan = V[`${w.id}-plan`]; }
  { const [{ Beams }, { floodLights }] = await Promise.all([import('../../engine/beams.js'), import('../things/floods.js')]), b = new Beams(engine); b.sources.push(floodLights(engine, ctx.lights)); engine.beams = await b.build(); } // floodlights, glows and beacons, as in the city
  await works.settle();
}
