// Single houses of North Beach, Chinatown and downtown: built by hand, corrected, or taken out because they stand in landmarks.js. What each word means: regions/README.md.
import { build } from '../../src/world/buildings/house.js';
import { hallidieHouse } from './hallidie.js';

// The rules build it, but these walls (numbers as `trace.mjs house` counts them) are plain sides, not fronts.
const sides = (...walls) => (r, lod) => build({ ...r, e: r.e.map((e, i) => walls.includes(i) ? { ...e, k: 'a' } : e), o2: { ...r.o2, traced: undefined } }, lod);

export default [
  // Standing in landmarks.js.
  { name: 'Ferry Building', at: [2305, 646], gone: true },
  { name: 'Sentinel Building', at: [1284, 540.75], gone: true },
  { name: "Old St. Mary's", at: [1222, 954], gone: true },
  // Financial District.
  { name: 'Hallidie Building', at: [1463.75, 1245.75], build: hallidieHouse, set: { wall: 'C6BFB0', trim: '46586A', sash: '46586A', side: 'C6BFB0' } },
  { name: '154 to 180 Sutter Street', at: [1433.8, 1259.5], set: { kind: 'apartment', year: 1908, wallMat: 0, wall: 'E4E1D7', trim: 'DCD7C9', sash: '34403E', side: 'C9C2B4', winW: 1.15, winH: 2.05, gap: 0.55, fh: 3.7, gh: 5.2, cornice: 'dentil', shop: 1, escape: false } }, // white glazed brick
  { name: '110 Sutter Street', at: [1490.0, 1242.3], build: sides(0, 1, 2, 4, 5), set: { kind: 'apartment', year: 1906, wall: '6A3E38', wallMat: 14, side: 'E0D8C6', sideMat: 0, trim: '6A3E38', sash: '2A2C2E', winW: 1.35, winH: 2.1, gap: 0.8, fh: 3.7, gh: 5.2, cornice: 'mold', shop: 1, escape: false } }, // front of polished dark red granite, painted flank
];
