// Street furniture for Russian Hill: everything small that stands on, lies in, hangs over or is fixed beside the street, and the clutter on the roofs.
// The parts are in ./furniture/: signs, poles (lights, utility poles, wires), kerb (hydrants, carts, cabinets, covers), rails (handrails, fences, pots, benches), walls (lamps, bells, meters) and roof.
import { get, names, tris } from './furniture/lib.js'; import { streetSign, faceFor } from './furniture/signs.js'; import { wires, lineWires } from './furniture/poles.js'; import './furniture/kerb.js'; import { handrail, fence } from './furniture/rails.js'; import { houseNumber } from './furniture/walls.js'; import './furniture/roof.js';
/* furniture() -> { name: { lods: [{ geo, mat, far, glass, shadow }], height, radius, ... } }. Each item is built when it is first read, so reading only what a scene uses costs nothing extra.
   Every read returns its own level objects, because LodSet writes to them; the geometry behind them is shared. */
export function furniture() { const o = {}; for (const n of names()) Object.defineProperty(o, n, { enumerable: true, get: () => get(n) }); return o; }
export { streetSign, faceFor, names, tris, wires, lineWires, handrail, fence, houseNumber };
export const stage = async (sf, engine) => (await import('./furniture/stage.js')).stage(sf, engine);
