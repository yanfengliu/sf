// What photographs tell about single houses where the rules and the city's files cannot know it, for the whole city outside the regions that build by hand (their entries in regions/*/houses.js go on top of this).
//   at     [x, z] the middle of the outline, as record.o has it, to 2.5 m
//   type   the kind of house (types.js). The bake writes it into the homes (tools/bake/city.mjs), so that everybody who reads them agrees
//   name   shown when somebody clicks the house
//   front  [dx, dz] every wall that looks this way, to 50 degrees, is a front, although no street of the survey runs along it
//   from   height above the sea at which the house begins, where something else stands below it (the mouth of a tunnel); its ground lies nowhere lower and nothing of it reaches further down
//   look   (in set) the front of a tall building as a whole, from skyline.js
//   hang   (in set) what every window of the house has behind its panes: 0 nothing, 1 sheer, 2 drapes, 3 roller blind, 4 slats
//   bare   true: only the house itself; the towers the scan shows on it are built by hand elsewhere (src/world/assets/landmarks/towers.js)
//   gar    [[wall, metres from its start to the middle of the garage, width]], two at most, where the driveways of the survey put them wrong or the house is modelled by hand
//   stack  (in set) roofs above roofs for the version seen from more than 560 m: col their tiles, top how high it all reaches above the sea, at: [{ at [u, v] the middle in the record's axes, drums [[half the side, from, to] …], roofs [[half the side of the upper edge, its height, how far it reaches out, how far it falls] …] }]
//   set    the words regions may `set` (regions/README.md: wall, trim, sash, door, cornice, winW ...). traced: '<name>' in it is a house modelled by hand in block.js, hyde.js, ladies.js or health.js; the colours beside it are for the version seen from more than 560 m
// Photographs are for study only; each entry names those it was learned from.
import { SKYLINE } from './skyline.js';
import { T } from './types.js';
import { MAT } from './geo.js';
// The Painted Ladies on Alamo Square, 710 to 720 Steiner Street, by Matthew Kavanaugh; photographs at the top of ladies.js.
const lady = (no, x, z, year, wall, trim, sash, door, roof, edge, center, width, extra) => ({ at: [x, z], type: T.QUEEN_ANNE, gar: [[edge, center, width]], name: `Painted Lady, ${no} Steiner Street`, front: [-0.9876, 0.157], set: { ...extra, traced: 'lady' + no, year, wall, side: wall, trim, sash, door, roof, winW: 0.9, winH: 1.85 } });
export const KNOWN = [
  // A few measured roof cells clip the lintel of the street door.
  // Metres above the foundation, measured and inferred. A zero landing
  // starts a flight at the wall. Keep its recess level inside the door.
  { at: [-6789, 2401.25], set: { tops: { clearance: [3.56, 5.58] }, approach: { flight: 0.68, landing: 0, tread: 0.22 } } },
  { at: [-4661.25, 4705], set: { tops: { clearance: [8, 8.92] }, approach: { flight: 0.36, landing: 0, outward: true, hallDepth: 0.41, headroom: 2.15, stairSides: true } } },
  { at: [-1467.25, 7564], set: { tops: { clearance: [3, 4.05] }, approach: { flight: 0.51, landing: 0, stairSides: true } } },
  { at: [-3308, 8473.25], set: { tops: { clearance: [0.4, 2.65] }, approach: { entryDepth: 1.25, hallDepth: 0.58, outward: true } } },
  { at: [-3199.5, 8684.5], set: { tops: { clearance: [0.4, 2.65] }, approach: { hallDepth: 0.65 } } },
  { at: [-2005, 9162], set: { tops: { clearance: [3.64, 4.70] } } },
  // The porch sits under the low roof, in front of the stair landing.
  { at: [-3631.25, 11123], set: { approach: { setback: true, flight: 0.24, landing: 0 } } },
  // A windowed notch starts just behind the original leaf. Slide the
  // tunnel along its own face into a clear section above the street.
  { at: [-4468.75, 7085.75], set: { approach: { slide: 1.81, flight: 0.7, landing: 0 } } },
  // Clear the returning wall beside the porch. Its outer treads meet
  // the slope, leaving a level landing across the full door width.
  { at: [-4027.5, 6640.5], set: { approach: { slide: 1.51, rightHinge: true, hall: 1.25, entryDepth: 1.25, flight: 0.25, landing: 0, tread: 0.28 } } },
  // Keep the split stair behind the entrance clear of the garage
  // around the corner. The two garage mouths remain on their axes.
  { at: [-2794.75, 10119.75], set: { approach: { slide: 6.55 } } },
  // A diagonal side wall cuts into the original recessed entry.
  // Keep both jambs and the full inward swing in the short hall.
  { at: [-6183.25, 6144.75], set: { approach: { along: 3.74 } } },
  // The sloping side wall closes off the old recess.
  // On the uphill wall the ground rises past a regular bedroom sill.
  { at: [-5337.25, 7807], set: { approach: { slide: 2.13 }, clerestory: { edge: 0, at: [1.82, 4.45] } } },
  // Reuse the accessible position on the hall wall instead of the
  // panel inside the bay. Keep the panes on both sides of the hall.
  { at: [1803.5, 9956], set: { approach: { slide: 2.135, entryDepth: 0.22 } } },
  // The shared side wall crosses the old opening. Keep the new
  // swing and the short turn on the hall side of the partition.
  { at: [-3214.25, 10433.25], set: { approach: { slide: 1.6 } } },
  // The diagonal wall meets a party wall. Keep the jamb, the full
  // swing on the landing and the outer grille clear of the corner.
  { at: [-2567, 10315.5], set: { approach: { along: 1.275, entryDepth: 1.38, outward: true } } },

  // Southern sills, matched to the finished ground and the measured lot lines.
  // The stairs themselves are inferred. drop and landing are metres, turn is
  // the direction from the upper door towards its garage along the frontage.
  // hall gives the measured recess of the door to orient an interior by.
  // Keep all 52 generated flats when the secondary parcel is known.
  // Without the survey the fallback uses the bottom lit teaching
  // floor as well. Both area allowances are layout estimates.
  { at: [-4287, 10590.25], set: { approach: { drop: 2.84, landing: 0.87, hall: 0.30, lowest: -1, flatArea: 93, classArea: 57 } } },
  { at: [-2383, 10752], set: { approach: { bridge: 4.60, hall: 0.30 } } },
  { at: [-3233.5, 11578.5], set: { approach: { drop: 1.90, landing: 0.79 } } },
  { at: [-5264.5, 11648.25], set: { approach: { drop: 2.26, landing: 0.80, hall: 0.30 } } },
  { at: [-3504.5, 11457.5], set: { approach: { drop: 3.42, turn: 1, count: 19 } } },
  { at: [-3501.75, 11465], set: { approach: { drop: 3.31, turn: -1, count: 18 } } },
  // A whole storey below the bank on the street side. Enter by the path
  // off the northwest corner, at 70 percent along the west-facing wall.
  { at: [-3731.75, 11523.25], set: { approach: { drop: 1.89, landing: 0.88, hall: 0.35, side: { edge: 13, at: 0.7 } } } },
  // Doors on the short side of a compound frontage. The long side
  // samples the other slope. Heights to the last tread, in metres.
  { at: [-3537.75, 10817.25], set: { approach: { flight: 3.80 } } },
  { at: [-227.75, 11111.25], set: { approach: { flight: 3.10 } } },
  { at: [-253, 11067.5], set: { approach: { flight: 2.77 } } },
  { at: [-224.25, 11120.75], set: { approach: { flight: 3.43, hallDepth: 0.74 } } },
  { at: [-207.75, 11146], set: { approach: { flight: 2.76 } } },
  { at: [-3490.5, 11098.75], set: { approach: { drop: 2.96, turn: 1, count: 16, hallDepth: 0.55 } } },
  { at: [-219.25, 11128.75], set: { approach: { flight: 2.73, tread: 0.24, landing: 0.31 } } },
  { at: [-3529, 11550], set: { approach: { flight: 2.46, tread: 0.24, landing: 0 } } },
  { at: [-3505.25, 11442.25], set: { approach: { drop: 3.075, turn: 1, count: 17 } } },
  { at: [-3521.5, 11709.25], set: { approach: { drop: 2.89, turn: -1, count: 16, corner: true, hallDepth: 0.74 } } },
  // Set the entrance between the two ground-floor windows of the
  // recessed wing. There is no room for a stair on the street wall.
  { at: [555.5, 11203.75], set: { approach: { drop: 0.268, landing: 0.65, side: { edge: 0, at: 0.5, wing: true } } } },
  // Stairs run along the office wall in the narrow passage. Entries
  // to the shops on the other fronts keep the street at their own level.
  { at: [-3786.25, 11239.75], set: { approach: { alley: true, wingStair: true } } },
  // The short wing climbs from the opposite street. Keep the toe on
  // the existing walk and reach the lower side of its cross slope.
  { at: [-1894.75, 9929], set: { approach: { flight: 1.46, landing: 0.61 } } },
  // A pair of doors in one deep recess across a steep crossfall.
  { at: [-2842.5, 11219.75], set: { approach: { twin: true, flight: 1.44, landing: 0, tread: 0.26, hall: 0.95, planScale: 0.5 } } },
  lady(722, -1148.25, 2784.25, 1892, '3B4860', 'D2D5DC', '3B5665', '6E1518', '574E46', 10, 2.97, 2.3, { groveApron: true }), lady(720, -1148.75, 2793.5, 1894, '827A5C', 'C8C18F', '2F3D45', '3E3A2E', '5C5650', 2, 5, 2.5), lady(718, -1148, 2800.25, 1894, '827E69', 'E2E0D5', '2B3036', '4B3327', '5C5650', 0, 1.35, 2.5), lady(716, -1145.5, 2807.25, 1894, 'CBA76B', 'ECEBE5', 'E4E4E0', 'E6E3DA', '6F5348', 0, 1.46, 2.5),
  lady(714, -1144, 2814.25, 1894, 'E0D6C8', 'D2C3A4', 'DCD2B4', '3A2320', '735648', 0, 1.46, 2.5), lady(712, -1142.5, 2821.25, 1895, '90BDC5', 'E8E5DB', '436C80', '35536E', '4D4C4F', 0, 1.46, 2.5), lady(710, -1141.5, 2828.25, 1895, '6C5D47', 'EFEBE2', 'EFEBE2', 'E4DCCB', '675F56', 0, 1.59, 2.7),
  // The health centre over the east mouth of the Broadway Tunnel (photographs at the top of health.js); the colours are for the far version.
  { at: [709, 473.25], type: T.CIVIC, name: 'Chinatown Public Health Center', from: 46.5, front: [-0.9866, 0.163], set: { traced: 'health', year: 1968, wall: 'B3A48E', side: 'B3A48E', trim: 'E4E0D8', sash: '46484B', roof: '7D766C', cornice: 'eave', gh: 3.0, fh: 4.0, winW: 1.19, winH: 3.5, sillH: 0.3, gap: 0.3, glazed: true } },
  // The corner houses with pagoda roofs on Grant Avenue; photographs at the top of pagodas.js, the colours here are for the far version.
  { at: [1167, 877.5], name: '701 Grant Avenue', set: { traced: 'bank', year: 1906, wall: 'CFC8BA', side: 'C4BCA8', trim: 'C4A83E', sash: 'A8934C', cornice: 'pagoda', tileCol: '2C6349', gh: 7, fh: 3.65, winW: 2.2, winH: 2.2, sillH: 0.6, gap: 1.8, stack: { col: '2C6349', top: 43.6, at: [{ at: [-7.87, -8.46], drums: [[2.35, 37.4, 40.6]], roofs: [[1.9, 42.32, 1.25, 2]] }] } } },
  { at: [1240, 1120.5], name: '480 Grant Avenue', set: { traced: 'pine', year: 1921, wall: 'B79C76', side: 'B79C76', trim: 'DED5C0', sash: '3B3A38', cornice: 'coping', brick: 1, gh: 6.6, fh: 4.1, winW: 2.1, winH: 2.3, sillH: 1.2, gap: 1.2, stack: { col: '9C4632', top: 55, at: [{ at: [-9.17, 8.27], drums: [[1.72, 41.9, 45.5]], roofs: [[1.64, 45.84, 1.05, 0.82], [0.4, 47.72, 1.7, 1.42]] }] } } },
  { at: [1186, 1020.75], name: 'Sing Fat Building', set: { traced: 'singfat', year: 1907, wall: 'AE8A6D', side: 'A47B60', trim: 'DAD5C6', sash: 'D9D5CA', cornice: 'coping', brick: 1, gh: 6.4, fh: 3.8, winW: 1.05, winH: 1.9, sillH: 0.6, gap: 1.3, stack: { col: '963F30', top: 61.3, at: [{ at: [12.3, -6.5], drums: [[2.75, 47.6, 48.7], [1.93, 49.2, 51.5], [1.28, 52.2, 54.1], [0.98, 54.7, 56.2]], roofs: [[2.95, 49.2, 1.68, 1.2], [1.95, 52.2, 1.38, 0.95], [1.3, 54.7, 1.25, 0.85], [1, 56.75, 0.9, 0.72], [0.3, 59.95, 0.68, 2.55]] }] } } },
  { at: [1182.75, 978], name: 'Sing Chong Building', set: { traced: 'singchong', year: 1908, wall: 'BA9868', side: 'AE8A5C', trim: 'DAD5C6', sash: 'DDD9CE', cornice: 'pagoda', tileCol: 'A84C32', brick: 1, gh: 6.4, fh: 3.8, winW: 1.1, winH: 1.9, sillH: 0.6, gap: 1.4, stack: { col: '9C4731', top: 60, at: [{ at: [5.35, -9], drums: [[3.2, 46.9, 49.6], [1.9, 51.9, 55.4]], roofs: [[2.2, 51.95, 1.78, 2.35], [0.5, 57.9, 2.8, 2.95]] }, { at: [-6.88, -9.46], drums: [[2.5, 46.9, 48.8]], roofs: [[0.4, 50.95, 3, 2.35]] }, { at: [5.8, 10.33], drums: [[2.5, 46.9, 48.8]], roofs: [[0.4, 50.95, 3, 2.35]] }] } } },
  // Offices of the bridge beside the toll lanes: smooth cream walls, flat roof with a slim orange edge, tall narrow windows with small iron balconies, everything of metal in the orange of the bridge (k174665715, k307895359, k493473909, c53708223; aerial of 2022).
  { at: [-4969.9, -590.9], type: T.OFFICE_STUCCO, name: 'Toll plaza offices of the Golden Gate Bridge', front: [0.756, -0.654], set: { shop: 0, wall: 'D9CBAF', side: 'D9CBAF', trim: 'A34E35', sash: '8E4431', door: '8E4431', iron: 'A34E35', cornice: 'eave', gh: 1.6, fh: 3.7, winW: 0.95, winH: 2.1, sillH: 0.3, gap: 2.6, balconet: { p: 0.8, h: 0.92, d: 0.34, from: 2 }, roof: 'A9A7A1' } },
  // A brick house on Grant Avenue whose flats a film looks into in the evening (docs/work/showcase.md): nobody has drawn the curtains.
  { at: [1157, 855], set: { hang: 0 } },
  // 2750 Polk Street, an apartment house of 1923 on Russian Hill: smooth taupe stucco in front, its frames off-white (KartaView, 2016); what its sides wear is not known, boards were the rule. The film of docs/work/showcase.md leaves a kitchen window a metre and a half from the end of its side wall: two metres and a half of it stand free there, and everything such a wall can have hangs on them (yardend.js).
  { at: [-289.4, -77.3], name: '2750 Polk Street', set: { wall: 'A89987', trim: 'E8E4DA', side: 'C6BCA4', sideMat: MAT.SIDING, sideBoard: 2, yardEnd: 2.6 } },
  // The houses behind that yard and along the same flight which stand large in it (KartaView, 2016 to 2021, and Wikimedia Commons): 1185 Chestnut Street, a light green grey under brown tiles;
  // 2677 Larkin Street of 1923, smooth and white, its sashes brown, its iron white; 1090 Chestnut Street, a buff tower with belts and round arches at the top; 1080 Chestnut Street, cream concrete with balconies behind thin rails; 2140 Taylor Street, a tan slab with slits.
  { at: [-275.41, -93.22], name: '1185 Chestnut Street', set: { wall: 'C3C4B2', side: 'B9BAA8', trim: 'E9E5D8', tileCol: '7E5A44' } },
  { at: [-186.42, -106.75], name: '2677 Larkin Street', set: { sash: '5E4A3C', trim: '9C8A76', iron: 'E4E2DA', tiers: { base: 1, cap: 1 }, arch: { k: 'round', on: 'top' } } },
  { at: [-155.45, -168.65], name: '1090 Chestnut Street', set: { wall: 'CDB794', side: 'C4AE8C', trim: 'E3D6BA', sash: 'E9E4D8', bays: 0, pair: true, winW: 0.95, winH: 1.6, gap: 1.4, cornice: 'dentil', parapet: 1.1, tiers: { base: 2, cap: 2 }, arch: { k: 'round', on: 'top' } } },
  { at: [-134.43, -172.13], name: '1080 Chestnut Street', set: { wall: 'E6E1D2', side: 'DED8C8', balcony: 'bars' } },
  { at: [466.7, -71.87], name: '2140 Taylor Street', set: { wall: 'BCA98E', side: 'B2A087', winW: 0.62, winH: 1.5, sillH: 0.8, gap: 2.3, slits: true, balcony: null, win: { sill: false } } },
  // Buildings newer than the city's survey, found late (tools/bake/houses/stock.mjs): what the lot's old record cannot say.
  { at: [-238.25, 1715.5], type: T.CLINIC, name: 'CPMC Van Ness Campus', set: { wall: 'C9C7C0' } }, { at: [1485, 1707.25], type: T.TOWER_NEW, name: 'Four Seasons Private Residences' }, { at: [541.5, 2565.5], type: T.TOWER_NEW, name: '33 8th at Trinity Place' },
  { at: [956.5, 2064.75], type: T.OFFICE_GLASS, name: 'Livat Mall' }, { at: [-3407, 4177.5], type: T.PARKING, name: 'UCSF Main Parking Garage' }, { at: [-529.75, 2593], type: T.CONDO_NEW, name: '555 Fulton' },
  { at: [794, 1881.5], type: T.CONDO_NEW, name: '222 Taylor' }, { at: [-522.75, 1753.25], type: T.APT_SLAB, name: 'Cathedral Hill Plaza' }, { at: [727, 86.25], type: T.CONDO_NEW, name: 'The Palace at Washington Square' },
  { at: [1571.25, 1894.25], type: T.OFFICE_GLASS, name: 'Moscone Center North' }, { at: [966.5, 4178], type: T.SHED, name: 'Potrero Trolley Coach Division' }, { at: [181, 10529], type: T.SHED, name: 'Cow Palace', set: { wall: 'DAD2C0', side: 'DAD2C0', trim: 'C4BAA4', roof: 'B4AFA4' } }, { at: [1322.5, 1053], type: T.OFFICE_GLASS },
  { at: [-363, 2717.25], type: T.CONDO_NEW, name: '450 Hayes' }, { at: [-3320.75, 4148], type: T.CLINIC }, { at: [-2336.5, 3318.25], type: T.CLINIC, name: 'The Urban School of San Francisco' },
  { at: [994.75, 752], type: T.CLINIC, name: 'Chinatown–Rose Pak Station' },
];
KNOWN.push(...SKYLINE, { at: [1861.5, 729.5], bare: true, name: 'Two Embarcadero Center' }, { at: [1967.5, 715.5], bare: true, name: 'Three Embarcadero Center' });
const S = 16, cells = new Map(); for (const k of KNOWN) for (const a of [-3, 3]) for (const b of [-3, 3]) { const c = Math.floor((k.at[0] + a) / S) * 4096 + Math.floor((k.at[1] + b) / S), l = cells.get(c) ?? cells.set(c, []).get(c); if (!l.includes(k)) l.push(k); }
// -> what is known about the house with its middle at x, z, or undefined
export function knownAt(x, z) { let best, d = 2.5; for (const k of cells.get(Math.floor(x / S) * 4096 + Math.floor(z / S)) ?? []) { const e = Math.hypot(k.at[0] - x, k.at[1] - z); if (e < d) { d = e; best = k; } } return best; }
// Walls that look the way of the front.
export const looking = (k, a, b) => { if (!k?.front) return false; const dx = b[0] - a[0], dz = b[1] - a[1], l = Math.hypot(dx, dz) || 1, [x, z] = k.front, m = Math.hypot(x, z); return (dz * x - dx * z) / l / m > 0.64; };
