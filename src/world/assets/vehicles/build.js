// Runs in the helpers: builds one vehicle at every level. A family file exports build(name, lod) → { sections: [Mesher], wheel: Mesher | null, leaves: [Mesher], pole: Mesher | null, fold: Mesher | null }.
import { FACTS } from './facts.js';
import { flat } from '../../flat.js';
const FAMILY = { bus: () => import('./bus.js'), rail: () => import('./rail.js'), work: () => import('./work.js'), cycle: () => import('./cycle.js') };
const pack = m => { if (!m) return null; const { solid, glass } = m.parts(); return { solid: flat(solid), glass: glass && flat(glass), tris: m.tris }; };
export async function vehicle(name) { const { build } = await FAMILY[FACTS[name].family](); return [0, 1, 2, 3].map(lod => { const b = build(name, lod); return { sections: b.sections.map(pack), wheel: pack(b.wheel), leaves: (b.leaves ?? []).map(pack), pole: pack(b.pole), fold: pack(b.fold) }; }); }
