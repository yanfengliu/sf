import { Recorder } from './recorder.js';

// Which landmarks are built together, each set by one helper. Regions add theirs in regions/<region>/landmarks.js.
const SETS = {
  bridges: async () => { const m = await import('./bridges.js'); return [m.bayWest, m.bayEast, m.goldenGate]; },
  towers: async () => { const [a, b, c, d, e, f] = await Promise.all([import('./coit.js'), import('./towers.js'), import('./ghirardelli.js'), import('./churches.js'), import('./sutro.js'), import('./masts.js')]); return [a.coit, b.towers, c.ghirardelli, d.saintsPeterPaul, d.graceCathedral, e.sutro, f.masts]; },
  alcatraz: async () => [(await import('./alcatraz.js')).alcatraz],
}, REGIONS = import.meta.glob('../../../../regions/*/landmarks.js');
export async function record(set) {
  const ctx = new Recorder(), region = set.split(':')[1], list = region ? [(await REGIONS[`../../../../regions/${region}/landmarks.js`]()).default] : await SETS[set]();
  for (const f of list) try { await f(ctx); } catch (e) { if (!ctx.page) console.error(`[landmarks] ${set}: ${f.name}`, e); } return ctx.out();
}
