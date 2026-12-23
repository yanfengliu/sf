// Everything that stands on the bare city: trees, gardens, landmarks, the waterfront, cars, street furniture, the cable car and people.
// Each part is loaded on its own, so the page can show the streets first and a broken part never takes the rest down.
import * as THREE from 'three';
import { unpack } from './pack.js';

const bin = async n => { const r = await fetch('/world/' + n); if (!r.ok || /html/.test(r.headers.get('content-type') || '')) throw new Error(n + ' is missing'); return unpack(await r.arrayBuffer()); };
export class Dresser {
  constructor(sf, engine) { this.sf = sf; this.engine = engine; this.laps = {}; this.problems = []; this.ticks = []; }
  async part(name, fn) { const t = performance.now(); try { const o = await fn(); if (o?.update) this.ticks.push(o); this[name] = o; } catch (e) { console.error(`[sf] ${name}`, e); this.problems.push(`${name}: ${e.message}`); } this.laps[name] = Math.round(performance.now() - t); }
  update(dt, clock) { for (const t of this.ticks) t.update(dt, clock); }
}

export async function trees(sf, engine) { const [{ buildTrees }, data] = await Promise.all([import('./assets/trees.js'), bin('trees.bin')]); return buildTrees(engine, data, { groundAt: sf.groundAt }); }
// What grows in each bed of the crooked block. Where bushes stand and how much soil shows was read off an overhead photograph, the colours off pictures taken in early summer.
// bare: share of open soil. flowers: how often each colour comes up; every bush has one colour and neighbours tend to share it.
const heads = (flowers, bare = 0.40, more = {}) => ({ flowers, bare, ...more }), BEDS = {
  n1: { mix: heads({ white: 3, pearl: 3, cream: 1, shell: 0.8 }, 0.22), density: 1.2 }, n2: { mix: heads({ pearl: 3, white: 2, shell: 1.8, hot: 1.1, violet: 0.7, crimson: 0.5 }, 0.46, { tall: { hydrangea: 1, rose: 0.14 } }) }, n3: { mix: heads({ pearl: 2.4, white: 2, shell: 1.4, violet: 1, hot: 0.9, cream: 0.6 }, 0.36) }, n4: { mix: heads({ shell: 2.4, pearl: 2, white: 1.2, hot: 1.3, magenta: 0.6, blush: 0.6 }, 0.32) },
  n5: { mix: heads({ hot: 1, lavender: 1, pearl: 1 }, 0.42, { covered: 0.45 }) }, n6: { mix: heads({ pearl: 3.6, white: 2.4, shell: 1.6, hot: 1.0, violet: 0.7, cream: 0.4 }, 0.28), density: 1.1 }, s1: { mix: heads({ shell: 2, pearl: 1.8, hot: 1.4, violet: 0.9, blush: 0.6 }, 0.58) }, s1b: { mix: heads({ pearl: 1, shell: 1 }, 0.5, { covered: 0.5 }) },
  s2: { mix: heads({ pearl: 2.6, white: 2, shell: 1.8, cream: 0.7, hot: 0.5 }, 0.24), density: 1.15 }, s3: { mix: { tall: { rosemary: 1 }, low: { strappy: 1, fern: 0.6, agapanthus: 1, weeds: 2 }, cover: { ivy: 1.4, vinca: 1 }, covered: 0.9, bare: 0.2, flowers: { hot: 1, white: 1 } } }, s4: { mix: { tall: { hydrangea: 1 }, low: { weeds: 2, strappy: 1 }, cover: { vinca: 1 }, covered: 0.35, bare: 0.4, flowers: { hot: 1, shell: 1 } } },
  s5: { mix: heads({ white: 2.2, pearl: 2.6, hot: 1.6, violet: 1.2, magenta: 0.8, shell: 1.4, dusty: 0.3 }, 0.48, { tall: { hydrangea: 1, rose: 0.08 } }) }, s6: { mix: heads({ shell: 2, pearl: 2, hot: 1.5, white: 1, violet: 0.9, crimson: 0.6 }, 0.34, { tall: { hydrangea: 1, rose: 0.12 } }) }, s7: { mix: heads({ white: 2.4, pearl: 2.2, hot: 1, magenta: 0.7, cream: 0.6 }, 0.28), density: 1.1 }, s8: { mix: heads({ hot: 2.6, magenta: 1.8, crimson: 0.7, shell: 1.2, pearl: 0.8 }, 0.28), density: 1.1 },
};
export async function gardens(sf, engine) {
  const G = await import('./assets/garden.js'), I = sf.info, at = (x, z) => sf.groundAt(x, z), made = []; const mean = r => r.reduce((a, p) => [a[0] + p[0] / r.length, a[1] + p[1] / r.length], [0, 0]);
  I.beds.forEach((b, i) => { const o = BEDS[b.id] ?? {}; made.push(G.fillBed(engine, { outline: b.ring.map(p => [p[0], p[1]]), heightAt: at, mix: o.mix ?? 'lombard', seed: i + 3, hedge: false, soil: false, density: o.density ?? 1, keep: I.hedges.filter(h => h.bed === b.id) })); void mean; });
  for (const [i, h] of I.hedges.entries()) G.hedge(engine, h.p, { width: h.w, leaf: h.leaf, seed: i + 5 });
  for (const [i, v] of (I.ivy || []).entries()) G.climber(engine, v.p, { kind: 'ivy', drop: v.drop, cover: 0.8, density: 1.5, seed: i + 3 });
  return { made };
}
export async function shores(sf, engine) {
  const pics = ['naip_bay.jpg', 'naip_angel.jpg', 'naip_ybi.jpg'], [{ Bay }, data, ...tex] = await Promise.all([import('./bay.js'), bin('bay.bin'), ...pics.map(n => sf.texture(n))]), { naip } = await import('./city.js'); naip.tBay.value = tex[0] ?? naip.tCity.value; naip.tAngel.value = tex[1] ?? naip.tBay.value; naip.tYbi.value = tex[2] ?? naip.tBay.value; if (!tex[1]) naip.uAngelR.value.copy(naip.uBayR.value); if (!tex[2]) naip.uYbiR.value.copy(naip.uBayR.value);
  const bay = new Bay(engine, data), city = sf.groundAt; sf.groundAt = (x, z) => x > -9600 && z > -3600 && x < 5760 && z < 11760 ? city(x, z) : Math.max(0.95, bay.at(x, z) ?? 0); return bay;
}
export async function landmarks(sf, engine) { const m = await import('./assets/landmarks.js'), L = m.buildLandmarks(engine); await L.ready; return L; }
export async function waterfront(sf, engine) { const m = await import('./assets/waterfront.js'), w = m.buildWaterfront(engine); return w; }
export async function boats(sf, engine) { const m = await import('./assets/waterfront.js'); return m.placeBoats(engine); }

export async function parked(sf, engine) { const [{ Parked }, data] = await Promise.all([import('./town/parked.js'), bin('parked.bin')]); return new Parked(engine, data[0], sf.groundAt); }
export { cars, objects } from './objects.js';
export { traffic, people } from './life/index.js';

// Generic buildings, ground and terrain that the detailed models take the place of.
export async function replacements() {
  const [L, W] = await Promise.all([import('./assets/landmarks/replaced.js'), import('./assets/waterfront.js')]); const hash = s => { let h = 2166136261; for (let i = 0; i < s.length; i++) h = Math.imul(h ^ s.charCodeAt(i), 16777619); return h >>> 0; };
  return { gone: [...L.REPLACED, ...W.REPLACED, '201006.0062170_0', '201006.0009087_0', '201006.0168289_0'].map(hash), // the last three are Sutro Tower's legs, which the survey took for a building
    covers: W.covers, island: L.ISLAND_BOX, wharf: [-690, -1180, 1040, -525] };
}
// Remove triangles whose middle fails `keep`. Works on the packed items before they reach the graphics card.
export function cut(items, box, drop) {
  let n0 = 0; for (const t of items) {
    const p = t.data.position?.array ?? t.data.aPos?.array, st = t.data.position ? 3 : 4, I = t.data.index?.array ?? t.data.index, ox = t.ox || 0, oz = t.oz || 0, q = t.data.position ? 1 : 1 / 50; if (!p || !I) continue; let n = 0, touched = false;
    const X = i => p[i * st] * q + (t.data.position ? 0 : ox), Z = i => p[i * st + 2] * q + (t.data.position ? 0 : oz); let near = false; for (let i = 0; i < I.length && !near; i += 97) { const x = X(I[i]), z = Z(I[i]); near = x > box[0] - 80 && x < box[2] + 80 && z > box[1] - 80 && z < box[3] + 80; } if (!near) continue;
    const out = new I.constructor(I.length); for (let i = 0; i < I.length; i += 3) { const a = I[i], b = I[i + 1], c = I[i + 2], x = (X(a) + X(b) + X(c)) / 3, z = (Z(a) + Z(b) + Z(c)) / 3; if (x > box[0] && x < box[2] && z > box[1] && z < box[3] && drop(x, z, a, t)) { touched = true; n0++; continue; } out[n++] = a; out[n++] = b; out[n++] = c; }
    if (touched) { const v = out.subarray(0, n); if (t.data.index.array) t.data.index.array = v; else t.data.index = v; }
  }
  return n0;
}
void THREE;
