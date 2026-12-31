// Everything that stands on the bare city: trees, gardens, landmarks, the waterfront, cars, street furniture, the cable car and people.
// Each part is loaded on its own, so the page can show the streets first and a broken part never takes the rest down.
import { GROUND } from './heights.js';
import { load } from './load.js';
import { collect, plant } from './regions.js';

// The code of the parts, asked for as soon as the page opens. A broken part still only takes itself down.
const CODE = { trees: () => import('./assets/trees.js'), garden: () => import('./assets/garden.js'), bay: () => import('./bay.js'), landmarks: () => import('./assets/landmarks.js'), waterfront: () => import('./assets/waterfront.js'), parked: () => import('./town/parked.js'), cars: () => import('./assets/cars.js'), freeways: () => import('./freeways/index.js'), things: () => import('./things/index.js') }, got = {};
export const code = k => got[k] ??= CODE[k](), fetchCode = (later = []) => {
  for (const k in CODE) if (!later.includes(k)) code(k).then(m => {
    if (k === 'freeways') return m.grow?.();
    if (k === 'trees') return collect('trees'); // fetch the regional lists now, plant them once the ground is ready
  }).catch(() => {});
};

export class Dresser {
  constructor(sf, engine, names) { this.sf = sf; this.engine = engine; this.names = names; this.laps = {}; this.problems = []; this.ticks = []; }
  // Parts may arrive in any order; they move in the order of `names`, so the riders follow their cable car.
  async part(name, fn) { const t = performance.now(); try { const o = await fn(); if (o?.update) { o.turn = this.names.indexOf(name); this.ticks.push(o); this.ticks.sort((a, b) => a.turn - b.turn); } this[name] = o; } catch (e) { console.error(`[sf] ${name}`, e); this.problems.push(`${name}: ${e.message}`); } this.laps[name] = Math.round(performance.now() - t); }
  update(dt, clock) { for (const t of this.ticks) t.update(dt, clock); }
}

export async function trees(sf, engine) { const [{ buildTrees }, raw] = await Promise.all([code('trees'), load('trees.bin')]), data = await plant(Array.isArray(raw) ? raw.find(d => d.name === 'trees') : raw, sf.coarse, sf.groundAt); return buildTrees(engine, data, { groundAt: sf.groundAt, coarse: sf.coarse, paved: (x, z) => { let n = 0; for (let k = 0; k < 6; k++) { const q = sf.grid.kind(x + Math.cos(k * 1.047) * 0.8, z + Math.sin(k * 1.047) * 0.8); if (q === GROUND.WALK || q === GROUND.DRIVE) n++; } return n > 3; } }); }
export async function bushes(sf, engine) { const [{ buildBushes }, raw] = await Promise.all([code('trees'), load('bushes.bin')]); return buildBushes(engine, raw, { coarse: sf.coarse }); }
// What grows in each bed of the crooked block. Where bushes stand and how much soil shows was read off an overhead photograph, the colours off pictures taken in early summer.
// bare: share of open soil. flowers: how often each colour comes up; every bush has one colour and neighbours tend to share it.
const heads = (flowers, bare = 0.40, more = {}) => ({ flowers, bare, ...more }), BEDS = {
  n1: { mix: heads({ white: 3, pearl: 3, cream: 1, shell: 0.8 }, 0.22), density: 1.2 }, n2: { mix: heads({ pearl: 3, white: 2, shell: 1.8, hot: 1.1, violet: 0.7, crimson: 0.5 }, 0.46, { tall: { hydrangea: 1, rose: 0.14 } }) }, n3: { mix: heads({ pearl: 2.4, white: 2, shell: 1.4, violet: 1, hot: 0.9, cream: 0.6 }, 0.36) }, n4: { mix: heads({ shell: 2.4, pearl: 2, white: 1.2, hot: 1.3, magenta: 0.6, blush: 0.6 }, 0.32) },
  n5: { mix: heads({ hot: 1, lavender: 1, pearl: 1 }, 0.42, { covered: 0.45 }) }, n6: { mix: heads({ pearl: 3.6, white: 2.4, shell: 1.6, hot: 1.0, violet: 0.7, cream: 0.4 }, 0.28), density: 1.1 }, s1: { mix: heads({ shell: 2, pearl: 1.8, hot: 1.4, violet: 0.9, blush: 0.6 }, 0.58) }, s1b: { mix: heads({ pearl: 1, shell: 1 }, 0.5, { covered: 0.5 }) },
  s2: { mix: heads({ pearl: 2.6, white: 2, shell: 1.8, cream: 0.7, hot: 0.5 }, 0.24), density: 1.15 }, s3: { mix: { tall: { rosemary: 1 }, low: { strappy: 1, fern: 0.6, agapanthus: 1, weeds: 2 }, cover: { ivy: 1.4, vinca: 1 }, covered: 0.9, bare: 0.2, flowers: { hot: 1, white: 1 } } }, s4: { mix: { tall: { hydrangea: 1 }, low: { weeds: 2, strappy: 1 }, cover: { vinca: 1 }, covered: 0.35, bare: 0.4, flowers: { hot: 1, shell: 1 } } },
  s5: { mix: heads({ white: 2.2, pearl: 2.6, hot: 1.6, violet: 1.2, magenta: 0.8, shell: 1.4, dusty: 0.3 }, 0.48, { tall: { hydrangea: 1, rose: 0.08 } }) }, s6: { mix: heads({ shell: 2, pearl: 2, hot: 1.5, white: 1, violet: 0.9, crimson: 0.6 }, 0.34, { tall: { hydrangea: 1, rose: 0.12 } }) }, s7: { mix: heads({ white: 2.4, pearl: 2.2, hot: 1, magenta: 0.7, cream: 0.6 }, 0.28), density: 1.1 }, s8: { mix: heads({ hot: 2.6, magenta: 1.8, crimson: 0.7, shell: 1.2, pearl: 0.8 }, 0.28), density: 1.1 },
};
export async function gardens(sf, engine) {
  const G = await code('garden'), I = sf.info, at = (x, z) => sf.groundAt(x, z), made = []; const mean = r => r.reduce((a, p) => [a[0] + p[0] / r.length, a[1] + p[1] / r.length], [0, 0]);
  I.beds.forEach((b, i) => { const o = BEDS[b.id] ?? {}; made.push(G.fillBed(engine, { outline: b.ring.map(p => [p[0], p[1]]), heightAt: at, mix: o.mix ?? 'lombard', seed: i + 3, hedge: false, soil: false, density: o.density ?? 1, keep: I.hedges.filter(h => h.bed === b.id) })); void mean; });
  for (const [i, h] of I.hedges.entries()) { G.hedge(engine, h.p, { width: h.w, leaf: h.leaf, round: h.round ?? 0, seed: i + 5 }); if (h.bloom) G.overgrow(engine, h.p, { width: h.w, kind: h.bloom, tint: [0.84, 0.78, 1.65], seed: i + 40 }); }
  for (const [i, v] of (I.ivy || []).entries()) G.climber(engine, v.p, { kind: 'ivy', drop: v.drop, cover: 0.8, density: 1.5, seed: i + 3 });
  made.push(G.bank(engine, { box: [4, -103, 127, -69], heightAt: at, open: (x, z) => sf.grid.kind(x, z) === GROUND.LOT, walls: sf.solids.list, seed: 3 })); // ivy on the yards north of the block that are too steep for anything else
  return { made };
}
export async function shores(sf, engine) {
  const [{ Bay }, data] = await Promise.all([code('bay'), load('bay.bin', 'bay')]); return new Bay(engine, data);
}
export async function landmarks(sf, engine) { const m = await code('landmarks'), L = m.buildLandmarks(engine, sf.first); await L.ready; return L; }
export async function freeways(sf, engine, stands) { const m = await code('freeways'), F = m.buildFreeways(engine, { stands }); await F.ready; return F; }
export async function waterfront(sf, engine) { const m = await code('waterfront'), w = m.buildWaterfront(engine); return w; }
export async function boats(sf, engine) { const m = await code('waterfront'); return m.placeBoats(engine); }

export async function parked(sf, engine) { const [{ Parked }, { prepareCars }, data] = await Promise.all([code('parked'), code('cars'), load('parked.bin')]); await prepareCars(); return new Parked(engine, data[0], sf.groundAt, sf.coarse, 1, () => [sf.time, sf.day]); }
export async function things(sf, engine) { const [{ Things, tell }, data, { withParks }] = await Promise.all([code('things'), load('things.bin'), import('./things/night/parks.js')]), T = new Things(engine, withParks(data[0]), sf.coarse, data[1]); if (data[1]) T.say = tell(T, data[1], sf); return T; }
export { cars, objects } from './objects.js';
export { traffic, people, prepareCableCars } from './life/index.js';
