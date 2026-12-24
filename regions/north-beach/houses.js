// Single houses of North Beach, Chinatown and downtown: built by hand, corrected, or taken out because they stand in landmarks.js. What each word means: regions/README.md.
import { build } from '../../src/world/buildings/house.js';
import { cityLights, vesuvio } from './columbus.js';
import { hallidieHouse } from './hallidie.js';
import { OUTLINE } from './outlines.js';
import { bings, brandy, comstock, pizza, smoke } from './pacific.js';

// The rules build it, but these walls (numbers as `trace.mjs house` counts them) are plain sides, not fronts.
const sides = (...walls) => (r, lod) => build({ ...r, e: r.e.map((e, i) => walls.includes(i) ? { ...e, k: 'a' } : e), o2: { ...r.o2, traced: undefined } }, lod);

export default [
  // Standing in landmarks.js.
  { name: 'Ferry Building', at: [2305, 646], gone: true },
  { name: 'Sentinel Building', at: [1284, 540.75], gone: true },
  { name: "Old St. Mary's", at: [1222, 954], gone: true },
  // Columbus Avenue, from the foot of Telegraph Hill to Washington Square. gh and fh tell the rooms behind the windows where their floors lie.
  { name: 'City Lights Booksellers', at: [1145.5, 422], build: cityLights, set: { year: 1907, gh: 5.6, fh: 3.9, wall: 'BC8F82', trim: 'BC8F82', sash: '26282B', side: 'B28A7E', shop: 1 }, record: { ...OUTLINE.lights, shops: [{ name: 'City Lights Booksellers', trade: 'books' }] } },
  { name: 'Vesuvio', at: [1156.75, 437.5], build: vesuvio, set: { year: 1913, gh: 6.0, fh: 3.7, wall: 'CDBB84', trim: 'DAD5C4', sash: 'E4E0D4', side: 'B4A67E', shop: 1 }, record: { ...OUTLINE.vesuvio, shops: [{ name: 'Vesuvio', trade: 'bar' }] } },
  { name: '277 Columbus Avenue', at: [1134.3, 420.5], build: pizza, set: { year: 1907, gh: 5.6, fh: 2.9, wall: 'CDB878', trim: 'D8C793', sash: '3A2C26', side: 'CBBE93', cornice: 'bracket', escape: true, shop: 1 }, record: { ...OUTLINE.pizza, shops: [{ name: 'Pizza Slice', trade: 'pizza', no: '279' }] } },
  { name: 'Smoke Shop', at: [1160.8, 442.8], build: smoke, set: { year: 1908, gh: 5.4, fh: 3.2, wall: 'B87A48', trim: 'D8CCAE', side: 'B9AF9A', shop: 1 }, record: { ...OUTLINE.smoke, shops: [{ name: 'Smoke Shop', trade: 'smoke', no: '245' }] } },
  { name: "Brandy Ho's", at: [1184, 464.3], build: brandy, set: { year: 1907, gh: 5.6, fh: 4.0, wall: 'BDB09A', trim: 'C6BAA4', side: 'A79C8A', sash: '4A3A34', shop: 1 }, record: { ...OUTLINE.brandy, shops: [{ name: "Brandy Ho's", trade: 'asian', w: 6 }, { door: 1, w: 1.4, gate: true }, { name: 'Dental Care', trade: 'office', w: 5.5 }, { name: 'Kan Ramen', trade: 'asian', w: 7.5, no: '229' }, { name: 'The Underground', trade: 'gifts', w: 6.6 }, { door: 1, w: 1.4, gate: true }, { name: 'Urban Sidewalk', trade: 'clothes', w: 5.2 }] } },
  { name: "Mr. Bing's", at: [1207.3, 473.8], build: bings, set: { year: 1907, gh: 5.2, fh: 3.6, wall: 'A89C88', trim: 'B9AD97', side: '9C917F', sash: '7A4538', shop: 1 }, record: { ...OUTLINE.bings, shops: [{ name: "Mr. Bing's", trade: 'bar' }] } },
  { name: 'Comstock corner', at: [1232.5, 513], build: comstock, set: { year: 1907, gh: 6.2, fh: 3.2, wall: 'CDB98E', brick: true, trim: 'BBA67C', side: 'B8AB92', sash: '26241F', cornice: 'dentil', shop: 1 }, record: { ...OUTLINE.comstock, shops: [{ name: 'Comstock Saloon', trade: 'bar', w: 9 }, { name: 'Happy Donut', trade: 'bakery', w: 8 }] } },
  // Financial District.
  { name: 'Hobart Building', at: [1591.8, 1322.3], gone: true },
  { name: '580 Market Street', at: [1601, 1309], set: { kind: 'apartment', year: 1908, wall: 'B89B73', wallMat: 0, trim: 'BFA47E', sash: '3A3430', side: '8C8378', winW: 1.3, winH: 2.2, gap: 1.0, fh: 3.8, gh: 6.4, cornice: 'dentil', escape: true, shop: 1 } },
  { name: 'Pavilion at Market and Montgomery', at: [1569, 1333.3], set: { kind: 'slab', op: 'fx', year: 2015, wall: '39433F', trim: '2B3230', sash: '2B3230', winW: 2.3, winH: 3.25, gap: 0.14, sillH: 0.25, fh: 3.75, gh: 4.8, cornice: 'coping', shop: 1 } },
  { name: 'Hallidie Building', at: [1463.75, 1245.75], build: hallidieHouse, set: { wall: 'C6BFB0', trim: '46586A', sash: '46586A', side: 'C6BFB0' } },
  { name: '154 to 180 Sutter Street', at: [1433.8, 1259.5], set: { kind: 'apartment', year: 1908, wallMat: 0, wall: 'E4E1D7', trim: 'DCD7C9', sash: '34403E', side: 'C9C2B4', winW: 1.15, winH: 2.05, gap: 0.55, fh: 3.7, gh: 5.2, cornice: 'dentil', shop: 1, escape: false } }, // white glazed brick
  { name: '110 Sutter Street', at: [1490.0, 1242.3], build: sides(0, 1, 2, 4, 5), set: { kind: 'apartment', year: 1906, wall: '6A3E38', wallMat: 14, side: 'E0D8C6', sideMat: 0, trim: '6A3E38', sash: '2A2C2E', winW: 1.35, winH: 2.1, gap: 0.8, fh: 3.7, gh: 5.2, cornice: 'mold', shop: 1, escape: false } }, // front of polished dark red granite, painted flank
];
