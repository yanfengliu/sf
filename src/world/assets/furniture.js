// Street furniture for Russian Hill: everything small that stands on, lies in, hangs over or is fixed beside the street, and the clutter on the roofs.
// The parts are in ./furniture/: signs, poles (lights, utility poles, wires), kerb (hydrants, carts, cabinets, covers), rails (handrails, fences, pots, benches), walls (lamps, bells, meters) and roof.
import { assetMaterial } from '../assets.js';
import { work } from '../load.js';
import { whole } from '../flat.js';
import { get, names, tris, pic, drawSheet } from './furniture/lib.js'; import { streetSign as sign, faceFor, faceOf } from './furniture/signs.js'; import { wires, lineWires, hung } from './furniture/poles.js'; import './furniture/kerb.js'; import { handrail, fence, laid } from './furniture/rails.js'; import { houseNumber as digits } from './furniture/walls.js'; import './furniture/roof.js'; import './furniture/city.js'; import './furniture/cafe.js';

export const finish = it => ({ ...it, lods: it.lods.map(l => ({ ...l, mat: assetMaterial({ instanced: true }) })) });
/* furniture() -> { name: { lods: [{ geo, mat, far, glass, shadow }], height, radius, ... } }. Each item is built when it is first read, so reading only what a scene uses costs nothing extra.
   Every read returns its own level objects, because LodSet writes to them; the geometry behind them is shared. */
export function furniture() { const o = {}; for (const n of names()) Object.defineProperty(o, n, { enumerable: true, get: () => finish(get(n)) }); return o; }
export const streetSign = o => finish(sign(o)), houseNumber = (s, o) => finish(digits(s, o));
// The same, built by the helpers while the page draws: things = names of items, signs = { key: options for streetSign, with `on` for the lamp post it hangs from }, lines = [{ poles, ...options for lineWires }]. -> { things: { name: item }, signs: { key: item }, wires: [[wires, ...] of each line] }
export async function furnitureFor({ things = [], signs = {}, lines = [] }) {
  const faces = new Set(Object.values(signs).flatMap(o => o.code)); for (const k of faces) faceOf(k); drawSheet(); for (const k of faces) pic('s:' + k);
  const sheet = drawSheet(), S = Object.entries(signs), K = 4, out = { things: {}, signs: {}, wires: [] }, strung = lines.length ? work('wires', { name: 'of the poles', sheet, lines }).then(l => { out.wires = l.map(s => s.map(w => hung(whole(w.geo), w.length))); }) : null, unpack = it => finish({ ...it, lods: it.lods.map(l => ({ ...l, geo: whole(l.geo), glass: whole(l.glass) })) });
  await Promise.all(Array.from({ length: K }, async (_, k) => { const mine = (_, i) => i % K === k, r = await work('furniture', { name: k, sheet, things: things.filter(mine), signs: Object.fromEntries(S.filter(mine)) }); for (const q of ['things', 'signs']) for (const n in r[q]) out[q][n] = unpack(r[q][n]); })); await strung; return out;
}
// Handrails along lists of points, ready to be added.
export const handrails = async list => (await work('rails', { name: 'of the block', list })).map(({ L, sets }) => laid(sets.map(s => ({ ...s, lods: s.lods.map(l => ({ ...l, geo: whole(l.geo) })) })), L));
export { faceFor, names, tris, wires, lineWires, handrail, fence };
export const stage = async (sf, engine) => (await import('./furniture/stage.js')).stage(sf, engine);
