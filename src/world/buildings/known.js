// What photographs tell about single houses where the rules and the city's files cannot know it, for the whole city outside the regions that build by hand (their entries in regions/*/houses.js go on top of this).
//   at     [x, z] the middle of the outline, as record.o has it, to 2.5 m
//   type   the kind of house (types.js). The bake writes it into the homes (tools/bake/city.mjs), so that everybody who reads them agrees
//   name   shown when somebody clicks the house
//   front  [dx, dz] every wall that looks this way, to 50 degrees, is a front, although no street of the survey runs along it
//   set    the words regions may `set` (regions/README.md: wall, trim, sash, door, cornice, winW ...)
// Photographs are for study only; each entry names those it was learned from.
import { T } from './types.js';
export const KNOWN = [
  // Offices of the bridge beside the toll lanes: smooth cream walls, flat roof with a slim orange edge, tall narrow windows with small iron balconies, everything of metal in the orange of the bridge (k174665715, k307895359, k493473909, c53708223; aerial of 2022).
  { at: [-4969.9, -590.9], type: T.OFFICE_STUCCO, name: 'Toll plaza offices of the Golden Gate Bridge', front: [0.756, -0.654], set: { shop: 0, wall: 'D9CBAF', side: 'D9CBAF', trim: 'A34E35', sash: '8E4431', door: '8E4431', iron: 'A34E35', cornice: 'eave', gh: 1.6, fh: 3.7, winW: 0.95, winH: 2.1, sillH: 0.3, gap: 2.6, balconet: { p: 0.8, h: 0.92, d: 0.34, from: 2 }, roof: 'A9A7A1' } },
];
const S = 16, cells = new Map(); for (const k of KNOWN) for (const a of [-3, 3]) for (const b of [-3, 3]) { const c = Math.floor((k.at[0] + a) / S) * 4096 + Math.floor((k.at[1] + b) / S), l = cells.get(c) ?? cells.set(c, []).get(c); if (!l.includes(k)) l.push(k); }
// -> what is known about the house with its middle at x, z, or undefined
export function knownAt(x, z) { let best, d = 2.5; for (const k of cells.get(Math.floor(x / S) * 4096 + Math.floor(z / S)) ?? []) { const e = Math.hypot(k.at[0] - x, k.at[1] - z); if (e < d) { d = e; best = k; } } return best; }
// Walls that look the way of the front.
export const looking = (k, a, b) => { if (!k?.front) return false; const dx = b[0] - a[0], dz = b[1] - a[1], l = Math.hypot(dx, dz) || 1, [x, z] = k.front, m = Math.hypot(x, z); return (dz * x - dx * z) / l / m > 0.64; };
