// What photographs tell about single houses where the rules and the city's files cannot know it, for the whole city outside the regions that build by hand (their entries in regions/*/houses.js go on top of this).
//   at     [x, z] the middle of the outline, as record.o has it, to 2.5 m
//   type   the kind of house (types.js). The bake writes it into the homes (tools/bake/city.mjs), so that everybody who reads them agrees
//   name   shown when somebody clicks the house
//   front  [dx, dz] every wall that looks this way, to 50 degrees, is a front, although no street of the survey runs along it
//   from   height above the sea at which the house begins, where something else stands below it (the mouth of a tunnel); its ground lies nowhere lower and nothing of it reaches further down
//   look   (in set) the front of a tall building as a whole, from skyline.js
//   bare   true: only the house itself; the towers the scan shows on it are built by hand elsewhere (src/world/assets/landmarks/towers.js)
//   gar    [[wall, metres from its start to the middle of the garage, width]], two at most, where the driveways of the survey put them wrong or the house is modelled by hand
//   set    the words regions may `set` (regions/README.md: wall, trim, sash, door, cornice, winW ...). traced: '<name>' in it is a house modelled by hand in block.js, hyde.js, ladies.js or health.js; the colours beside it are for the version seen from more than 560 m
// Photographs are for study only; each entry names those it was learned from.
import { SKYLINE } from './skyline.js';
import { T } from './types.js';
// The Painted Ladies on Alamo Square, 710 to 720 Steiner Street, by Matthew Kavanaugh; photographs at the top of ladies.js.
const lady = (no, x, z, year, wall, trim, sash, door, roof, ...gar) => ({ at: [x, z], type: T.QUEEN_ANNE, gar: [gar], name: `Painted Lady, ${no} Steiner Street`, front: [-0.9876, 0.157], set: { traced: 'lady' + no, year, wall, side: wall, trim, sash, door, roof, winW: 0.9, winH: 1.85 } });
export const KNOWN = [
  lady(722, -1148.25, 2784.25, 1892, '3B4860', 'D2D5DC', '3B5665', '6E1518', '574E46', 10, 2.97, 2.3), lady(720, -1148.75, 2793.5, 1894, '827A5C', 'C8C18F', '2F3D45', '3E3A2E', '5C5650', 2, 5, 2.5), lady(718, -1148, 2800.25, 1894, '827E69', 'E2E0D5', '2B3036', '4B3327', '5C5650', 0, 1.35, 2.5), lady(716, -1145.5, 2807.25, 1894, 'CBA76B', 'ECEBE5', 'E4E4E0', 'E6E3DA', '6F5348', 0, 1.46, 2.5),
  lady(714, -1144, 2814.25, 1894, 'E0D6C8', 'D2C3A4', 'DCD2B4', '3A2320', '735648', 0, 1.46, 2.5), lady(712, -1142.5, 2821.25, 1895, '90BDC5', 'E8E5DB', '436C80', '35536E', '4D4C4F', 0, 1.46, 2.5), lady(710, -1141.5, 2828.25, 1895, '6C5D47', 'EFEBE2', 'EFEBE2', 'E4DCCB', '675F56', 0, 1.59, 2.7),
  // The health centre over the east mouth of the Broadway Tunnel (photographs at the top of health.js); the colours are for the far version.
  { at: [709, 473.25], type: T.CIVIC, name: 'Chinatown Public Health Center', from: 46.5, front: [-0.9866, 0.163], set: { traced: 'health', year: 1968, wall: 'B3A48E', side: 'B3A48E', trim: 'E4E0D8', sash: '46484B', roof: '7D766C', cornice: 'eave', gh: 3.0, fh: 4.0, winW: 1.19, winH: 3.5, sillH: 0.3, gap: 0.3, glazed: true } },
  // Offices of the bridge beside the toll lanes: smooth cream walls, flat roof with a slim orange edge, tall narrow windows with small iron balconies, everything of metal in the orange of the bridge (k174665715, k307895359, k493473909, c53708223; aerial of 2022).
  { at: [-4969.9, -590.9], type: T.OFFICE_STUCCO, name: 'Toll plaza offices of the Golden Gate Bridge', front: [0.756, -0.654], set: { shop: 0, wall: 'D9CBAF', side: 'D9CBAF', trim: 'A34E35', sash: '8E4431', door: '8E4431', iron: 'A34E35', cornice: 'eave', gh: 1.6, fh: 3.7, winW: 0.95, winH: 2.1, sillH: 0.3, gap: 2.6, balconet: { p: 0.8, h: 0.92, d: 0.34, from: 2 }, roof: 'A9A7A1' } },
];
KNOWN.push(...SKYLINE, { at: [1861.5, 729.5], bare: true, name: 'Two Embarcadero Center' }, { at: [1967.5, 715.5], bare: true, name: 'Three Embarcadero Center' });
const S = 16, cells = new Map(); for (const k of KNOWN) for (const a of [-3, 3]) for (const b of [-3, 3]) { const c = Math.floor((k.at[0] + a) / S) * 4096 + Math.floor((k.at[1] + b) / S), l = cells.get(c) ?? cells.set(c, []).get(c); if (!l.includes(k)) l.push(k); }
// -> what is known about the house with its middle at x, z, or undefined
export function knownAt(x, z) { let best, d = 2.5; for (const k of cells.get(Math.floor(x / S) * 4096 + Math.floor(z / S)) ?? []) { const e = Math.hypot(k.at[0] - x, k.at[1] - z); if (e < d) { d = e; best = k; } } return best; }
// Walls that look the way of the front.
export const looking = (k, a, b) => { if (!k?.front) return false; const dx = b[0] - a[0], dz = b[1] - a[1], l = Math.hypot(dx, dz) || 1, [x, z] = k.front, m = Math.hypot(x, z); return (dz * x - dx * z) / l / m > 0.64; };
