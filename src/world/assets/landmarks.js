import * as THREE from 'three';
import { Context } from './landmarks/context.js';
import { coit } from './landmarks/coit.js';
import { alcatraz } from './landmarks/alcatraz.js';
import { bayWest, bayEast, goldenGate } from './landmarks/bridges.js';
import { towers } from './landmarks/towers.js';
import { ghirardelli } from './landmarks/ghirardelli.js';
import { saintsPeterPaul, graceCathedral } from './landmarks/churches.js';
import { sutro } from './landmarks/sutro.js';
import { masts } from './landmarks/masts.js';
import { REPLACED, ISLAND_BOX } from './landmarks/replaced.js';
import { collect } from '../regions.js';
export { REPLACED, ISLAND_BOX };

export function buildLandmarks(engine) {
  const t0 = performance.now(), ctx = new Context(engine); coit(ctx); bayWest(ctx); bayEast(ctx); goldenGate(ctx); towers(ctx); ghirardelli(ctx); saintsPeterPaul(ctx); graceCathedral(ctx); sutro(ctx); masts(ctx);
  const more = collect('landmarks').then(l => { for (const { region, value } of l) try { value(ctx); } catch (e) { console.error(`[regions] ${region}/landmarks.js`, e); } }); // regions/<region>/landmarks.js
  const ready = Promise.all([more, alcatraz(ctx).catch(e => console.error('[landmarks] Alcatraz', e))]);
  return { ctx, ready, ms: performance.now() - t0, stats: ctx.stats };
}
