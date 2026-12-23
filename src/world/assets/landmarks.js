import * as THREE from 'three';
import { Context } from './landmarks/context.js';
import { coit } from './landmarks/coit.js';
import { alcatraz } from './landmarks/alcatraz.js';
import { bayWest, bayEast, goldenGate } from './landmarks/bridges.js';
import { towers } from './landmarks/towers.js';
import { ghirardelli } from './landmarks/ghirardelli.js';
import { saintsPeterPaul, graceCathedral } from './landmarks/churches.js';
import { REPLACED, ISLAND_BOX } from './landmarks/replaced.js';
export { REPLACED, ISLAND_BOX };

export function buildLandmarks(engine) {
  const t0 = performance.now(), ctx = new Context(engine); coit(ctx); bayWest(ctx); bayEast(ctx); goldenGate(ctx); towers(ctx); ghirardelli(ctx); saintsPeterPaul(ctx); graceCathedral(ctx);
  const ready = alcatraz(ctx).catch(e => console.error('[landmarks] Alcatraz', e));
  return { ctx, ready, ms: performance.now() - t0, stats: ctx.stats };
}
