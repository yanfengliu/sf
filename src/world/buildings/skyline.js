// The tall buildings everybody knows, each with the front it has: what it is made of, how its windows sit, how high its storeys are, what is bare at the top.
// Outline, height and steps come from the survey and the laser scan (tools/bake/houses/towers.mjs); here is only how it is dressed. Learned from free photographs of 2010 to 2023 whose cameras were fitted to the map (from Coit Tower, Tank Hill,
// Potrero Hill, over the bay, Montgomery Street) and from walks downtown (Wikimedia Commons, 2021); storeys and years from the city's inventory of tall buildings. The photographs are for study only.
//
// One line: [x, z] the middle of the outline as record.o has it, to 2.5 m; its name; its kind (types.js: what is inside and how the entrance looks); its look:
//   holes(wall, w, h, gap, fh)      a wall with single windows, w by h metres, gap between them, storeys of fh metres
//   ribs(wall, P, w, d, dark, fh)   uprights every P metres, w wide and d deep, before glass from floor to ceiling line; dark: the panels between two storeys
//   bands(wall, h, fh)              level strips of glass h metres high, the wall runs round the house between them
//   fields(wall, P, pw, d, w, h, gap, fh)  piers every P metres, pw wide and d deep, and windows of their own between two piers
//   skin(glass, sash, fh)           all glass; fins: uprights of metal on it; edge: a light line at every storey; belts: n a broad one every n storeys; hung: metres from joint to joint where one comes close to it (curtain.js)
//                                   glass: as dark as its shaded side is beside the sky (measured: glass gives back a quarter of the sky, a third at most)
//   blank(wall, fh)                 a wall without windows
//   any of them with decks: [P, w]  balconies above each other, columns of them w metres wide, about every P metres
//                    slits: 1       and a side of its own: sides with slits from floor to floor instead of balconies (flanks.js)
// and what else is known: mat, sash (the colour of the frames), blind (metres without windows at the top), base, side (colour of the walls towards the neighbours), depth of the windows, balcony ('solid', 'glass').
// Tops that a grid of levels cannot hold, heights in metres over the foot of the building:
//   hat { y, top, d, col, spire: [half its width, y0, y1] }   a steep roof from y at the edge to top, d metres further in, on the highest body
//   ends: [w, y]                    solid piers w metres broad at both ends of the highest body, up to y
//   flat: y                         the outline of its tower came out of the scan as a comb: straight walls instead (towers.mjs), and a level roof at y where the scan saw holes
//   lid                             what the scan saw above this height is no more than masts: cut off
//   needles [[x, z, half, y0, y1]]  slender pyramids, x and z in metres east and south of the middle of the outline
//   masts [[x, z, [[half, y] …]]]   masts in steps, each up to y and thinner than the one below
//   slot: y                         an open cut through the top between the two masts, down to y
// Houses not listed keep the look of their kind.
// Old ones keep the cornices and windows of their kind and only get their own colours (paint).
import { MAT } from './geo.js';
import { T } from './types.js';

const { CONCRETE, METAL, STONE } = MAT, DARK = '26282B', BRONZE = '2E2C2A';
const holes = (wall, w, h, gap, fh, x = {}) => ({ wall, w, h, gap, fh, sill: Math.max(0.25, (fh - h) * 0.45), ...x });
const ribs = (wall, P, pw, pd, dark, fh, x = {}) => ({ wall, P, pw, pd, over: 1, dark, w: Math.max(1.2, Math.min(1.7, P / Math.max(1, Math.round(P / 1.5)))), h: fh - 1.35, gap: 0.08, sill: 0.62, fh, sash: dark, ...x });
const bands = (wall, h, fh, x = {}) => ({ wall, w: 1.5, h, gap: 0.06, sill: (fh - h) * 0.6, fh, sash: DARK, ...x });
const fields = (wall, P, pw, pd, w, h, gap, fh, x = {}) => ({ wall, P, pw, pd, w, h, gap, fh, sill: (fh - h) * 0.5, ...x });
const skin = (wall, sash, fh, x = {}) => ({ wall, mat: METAL, glazed: true, w: 1.5, h: fh - 0.95, gap: 0.08, sill: 0.42, depth: 0.02, sash, fh, ...x });

const blank = (wall, fh, x = {}) => ({ wall, w: 0.5, h: 0.05, gap: 60, sill: 1, fh, ...x }); // lower than any window that is drawn

const { TOWER_OLD, TOWER_60S, TOWER_NEW, OFFICE_EARLY, OFFICE_DECO, OFFICE_MID, OFFICE_PRECAST, OFFICE_GRANITE, OFFICE_GLASS, OFFICE_DARK } = T;
const at = (x, z, name, type, look, more = {}) => ({ at: [x, z], name, type, ...more, set: { look } }), paint = (x, z, name, type, wall, set = {}) => ({ at: [x, z], name, type, set: { wall, side: wall, ...set } });
const LINES = [
  // ---- North of California Street
  at(1687, 978, '345 California Center', OFFICE_GRANITE, holes('CDC8BA', 1.7, 1.9, 1.35, 3.85, { mat: STONE, sash: 'C9C6BC', depth: 0.2, base: '8F8780', lid: 188.4, slot: 150, masts: [[3.65, -1.35, [[1.2, 198], [0.7, 207], [0.22, 215.3]]], [-3.75, -0.05, [[1.2, 200], [0.7, 210], [0.22, 219.3]]]] })),
  at(1627, 749, 'Insurance Center', OFFICE_PRECAST, ribs('DAD8D2', 1.8, 0.32, 0.35, DARK, 3.8)),
  at(1407, 687, 'Montgomery Washington Tower', TOWER_60S, holes('E6E2DA', 1.95, 1.95, 0.95, 3.4, { sash: '3A3E40' })),
  at(1317, 695, 'Hilton San Francisco Financial District', TOWER_60S, fields('8D857B', 7.5, 0.5, 0.5, 2.25, 1.4, 0.08, 2.87, { sash: '5A534A', blind: 2.5, flat: 89.4, ends: [5, 96.7] })),
  at(1496, 871, '456 Montgomery Plaza', OFFICE_GRANITE, holes('BBBEC3', 1.2, 2.6, 0.54, 4.28, { mat: METAL, sash: '3A3D40', blind: 8 })),
  at(1557, 758, '475 Sansome Street', OFFICE_PRECAST, ribs('66564C', 3.15, 0.42, 0.45, '35302E', 4.0, { blind: 7.5 })),
  at(1541, 604, '500 Washington Street', OFFICE_PRECAST, holes('5E4843', 1.75, 2.1, 0.95, 4.6, { mat: MAT.BRICK, sash: '2B2A2A' })),
  at(1619, 694, '500 Sansome Street', OFFICE_DECO, holes('DEDAD0', 2.3, 2.1, 0.8, 3.7, { sash: '4A4E50' })),
  at(1312, 647, 'City College, 808 Kearny Street', OFFICE_GRANITE, holes('CDB9A8', 1.6, 2.2, 0.7, 4.3, { mat: STONE, sash: '55605F' })),
  at(1306, 606, 'International Hotel, 848 Kearny Street', TOWER_NEW, holes('E4E0D6', 1.7, 1.6, 1.25, 2.95, { sash: '6A7072' })),
  at(1565, 703, '505 Sansome Street', OFFICE_GRANITE, holes('D9D5CB', 1.4, 1.6, 1.2, 4.1, { mat: STONE, sash: '4A4E50', depth: 0.5 })),
  at(1666, 742, '333 Battery Street', TOWER_60S, holes('B9B4A9', 1.5, 1.5, 0.75, 3.1, { sash: '45484A', depth: 0.3 })),
  at(1432, 826, '505 Montgomery Street', OFFICE_GRANITE, holes('C9C4BA', 1.5, 2.0, 0.95, 3.9, { mat: STONE, sash: '4A4C4C', hat: { y: 74.7, top: 98.5, d: 5.6, col: '7E8486', spire: [2.4, 98.5, 128.4] } }), { bare: 1 }),
  at(1268, 951, '650 California Street', OFFICE_MID, holes('DAD9D5', 2.5, 2.5, 0.6, 4.15, { depth: 0.6, sash: DARK })),
  at(1362, 937, '580 California Street', OFFICE_GRANITE, fields('C9C2B6', 5.4, 1.1, 0.35, 1.25, 2.1, 0.1, 3.95, { mat: STONE, sash: '3A3D3E', hat: { y: 87.5, top: 100, d: 2.8, col: '3F4446', keep: 1 } })),
  at(1311, 1008, 'International Building, 601 California Street', OFFICE_MID, bands('BDB5A8', 1.9, 3.9)),
  at(1306, 940, '600 California Street', OFFICE_GRANITE, holes('BBAFA2', 1.6, 2.0, 0.8, 3.95, { mat: STONE, sash: '3E4446' })),
  at(1568, 902, '400 California Street', OFFICE_MID, ribs('C6C3BA', 3.0, 0.5, 0.35, DARK, 3.9)),
  at(1607, 954, '425 California Street', OFFICE_DARK, ribs('2E2F33', 1.55, 0.14, 0.22, '1E2023', 3.6, { mat: METAL })),
  at(1653, 890, '350 California Street', OFFICE_PRECAST, fields('D9D4C9', 8.0, 1.0, 0.7, 1.5, 2.0, 0.08, 4.2, { sash: DARK, blind: 8, depth: 0.7 })),
  at(1816, 975, '100 Pine Center', OFFICE_MID, bands('B9B4A4', 1.95, 4.1, { mat: METAL })),
  at(1892, 943, '101 California Street', OFFICE_PRECAST, ribs('A7A6AB', 2.1, 0.24, 0.4, '2A3442', 3.8, { mat: METAL })),
  at(1974, 906, 'One California Street', OFFICE_PRECAST, ribs('DEDDD7', 6.0, 1.3, 0.6, '26282B', 4.0, { blind: 8 })),
  at(1957, 811, 'Union Bank, 50 California Street', OFFICE_PRECAST, ribs('D6D6D0', 1.62, 0.52, 0.55, '3A3E42', 3.85, { mat: STONE })),
  at(1792, 641, 'One Maritime Plaza', OFFICE_DARK, ribs('35322F', 1.6, 0.16, 0.2, '26282A', 3.75, { mat: METAL, brace: { col: '8F887B', w: 15, n: 6, t: 0.62, d: 0.42 } })),
  at(2101, 770, 'Hyatt Regency', TOWER_60S, bands('BFBBB0', 1.75, 2.95, { balcony: 'solid' })),
  ...[[1859, 558], [1796, 513], [1930, 517], [1707, 555]].map(([x, z]) => at(x, z, 'Golden Gateway', TOWER_60S, ribs('DAD7CF', 3.3, 0.36, 0.6, '6F6C66', 2.85, { balcony: 'solid' }))),
  // ---- Along Market Street
  at(2210, 896, 'Spear Tower, One Market Plaza', OFFICE_PRECAST, fields('DCD5C6', 8.4, 1.0, 0.4, 1.8, 2.7, 0.06, 4.0, { sash: BRONZE, blind: 3.5, depth: 0.5 })),
  at(2251, 894, 'Steuart Tower, One Market Plaza', OFFICE_PRECAST, fields('DCD5C6', 8.4, 1.0, 0.4, 1.8, 2.7, 0.06, 4.0, { sash: BRONZE, blind: 3.5, depth: 0.5 })),
  at(1956, 1049, '333 Market Street', OFFICE_PRECAST, ribs('C9BFAE', 3.2, 0.62, 0.45, '3C444A', 3.95, { mat: STONE })),
  at(1895, 1015, '388 Market Street', OFFICE_GRANITE, bands('9B6F62', 1.95, 3.9, { mat: STONE })),
  at(1890, 1131, '425 Market Street', OFFICE_MID, holes('D3D1CA', 2.55, 2.0, 0.5, 3.95, { mat: METAL, sash: '55565A', depth: 0.3, blind: 11, coffer: { P: 3.05, l: 0.16, b: 1.4, d: 0.3, m: 1.1 } })),
  at(1823, 1069, 'One Front Street', OFFICE_MID, bands('DADCDC', 2.0, 4.0, { mat: METAL })),
  at(1803, 1208, '525 Market Street', OFFICE_PRECAST, ribs('9E8D80', 3.0, 0.62, 0.45, '332C28', 3.95, { mat: STONE })),
  at(1727, 1158, 'One Bush Plaza', OFFICE_MID, skin('3E615C', '4A5350', 4.4, { fins: '8F9593', hung: 1.69, w: 1.69, coat: '78968E', rig: { s: 45, y: 75.35 } })),
  at(1745, 1274, '555 Market Street', OFFICE_PRECAST, holes('D6D3C9', 1.35, 1.9, 1.05, 3.9, { sash: '3A3C3E', depth: 0.22, blind: 5 })),
  at(1698, 1314, '575 Market Street', OFFICE_PRECAST, holes('C9C4BA', 1.55, 2.0, 0.85, 3.85, { sash: 'B9B6AE', depth: 0.3, blind: 8 })),
  at(1659, 1350, '595 Market Street', OFFICE_GRANITE, bands('E2E0DA', 2.0, 4.3)),
  at(1615, 1219, 'One Sansome Street', OFFICE_PRECAST, holes('CFC9BE', 4.4, 1.6, 1.4, 4.1, { sash: '3A3C3E', depth: 0.35, blind: 13 })),
  at(1572, 1291, '44 Montgomery Street', OFFICE_MID, ribs('DFDDD6', 2.7, 0.6, 0.35, '232427', 3.95)),
  at(1495, 1402, 'One Post Plaza', OFFICE_DARK, ribs('77716C', 3.0, 0.6, 0.5, '34322F', 4.15, { mat: STONE })),
  at(1460, 1649, 'The Westin', TOWER_60S, holes('C4AFA4', 1.5, 1.5, 1.1, 2.95, { sash: '6E6862' })),
  at(1565, 1227, 'Equitable Life Building, 120 Montgomery Street', OFFICE_MID, holes('D6D4CC', 1.5, 1.8, 0.75, 3.75, { mat: STONE, sash: '7E8486' })),
  at(1881, 1185, '455 Market Street', OFFICE_GRANITE, holes('CFC4B8', 1.5, 1.9, 0.8, 3.95, { mat: STONE, sash: '4C4A48' })),
  at(1448, 1461, '690 Market Street', TOWER_OLD, holes('CDB79C', 1.3, 1.9, 1.05, 3.4, { sash: '4A443E' })),
  at(1602, 1415, '33 New Montgomery Street', OFFICE_GRANITE, holes('C9AFA3', 1.5, 1.8, 0.9, 3.95, { mat: STONE, sash: '4E4A48' })),
  // ---- Bush, Kearny and Montgomery Streets
  at(1285, 1122, '555 Pine Street', OFFICE_MID, blank('CBC5B3', 4.4, { mat: STONE })),
  at(1702, 1053, '235 Pine Street', OFFICE_GRANITE, holes('D9D3C7', 1.5, 1.9, 0.85, 3.75, { mat: STONE, sash: '4A4F50' })),
  at(1859, 853, '150 California Street', OFFICE_GRANITE, holes('D3CBBC', 1.55, 2.2, 0.75, 4.0, { mat: STONE, sash: '4A5456' })),
  at(1748, 828, '353 Sacramento Street', OFFICE_PRECAST, bands('D4D2CB', 1.9, 3.95)),
  at(997, 1320, '480 Sutter Street', TOWER_60S, holes('D3CABB', 1.9, 1.5, 0.8, 2.85, { sash: '5A5650' })),
  at(1458, 1199, '333 Bush Street', OFFICE_GRANITE, holes('A98A82', 2.9, 2.2, 1.4, 3.8, { mat: STONE, sash: '4A3F3C' })),
  at(1438, 1355, 'One Montgomery Tower', OFFICE_GRANITE, holes('A98F8A', 1.5, 1.65, 1.25, 3.95, { mat: STONE, sash: '4E4442' })),
  at(1435, 1414, '88 Kearny Street', OFFICE_GRANITE, holes('B7A79B', 1.6, 1.8, 0.9, 3.9, { mat: STONE, sash: '4A4644' })),
  at(1548, 1181, '180 Montgomery Street', OFFICE_GRANITE, fields('BFA78B', 8.4, 0.9, 0.3, 1.5, 2.0, 0.06, 4.0, { mat: STONE, sash: '3E3A34' })),
  at(1508, 1218, '101 Montgomery Street', OFFICE_GRANITE, holes('D9D5CA', 1.5, 1.95, 0.9, 3.85, { mat: STONE, sash: '4C5052', depth: 0.25 })),
  // ---- Union Square and the hotels
  at(767, 1782, 'Hilton Union Square', TOWER_60S, holes('CFCFCB', 3.0, 1.5, 0.35, 2.95, { sash: '6A6E70' })),
  at(1093, 1366, 'Grand Hyatt', TOWER_60S, holes('D3CBBA', 2.5, 1.65, 0.32, 3.0, { sash: DARK, depth: 0.45, blind: 4 })),
  at(909, 1524, 'Westin St. Francis tower', TOWER_60S, ribs('C2BCB0', 3.0, 0.9, 0.5, '5C5850', 3.3)),
  at(916, 1736, 'Hotel Nikko', TOWER_60S, holes('DCDAD4', 1.8, 1.5, 0.6, 2.95, { sash: '50565A' })),
  at(940, 1838, 'Parc 55', TOWER_60S, holes('C9B6AA', 1.7, 1.5, 0.7, 2.9, { sash: '4C4844' })),
  at(1348, 1782, 'San Francisco Marriott Marquis', TOWER_60S, holes('BFC1BB', 1.7, 1.75, 0.5, 2.95, { sash: '56666C' })),
  at(1358, 1686, 'Four Seasons', TOWER_NEW, holes('B9B4A9', 1.9, 2.0, 0.45, 3.2, { mat: STONE, sash: '66798E' })),
  at(1317, 2148, 'InterContinental', TOWER_NEW, skin('5698AE', '9CC3CC', 3.15, { edge: 1 })),
  // ---- South of Market
  at(1970, 1207, '50 Fremont Center', OFFICE_GRANITE, holes('D9D3C8', 1.9, 1.9, 1.35, 4.2, { mat: STONE, sash: '45494C' })),
  at(1978, 1126, '45 Fremont Center', OFFICE_PRECAST, holes('CFC4B6', 1.6, 1.9, 0.3, 4.05, { sash: DARK, depth: 0.12 })),
  at(2039, 1124, '50 Beale Street', OFFICE_MID, bands('C4C7C6', 2.0, 3.95, { mat: METAL })),
  at(2102, 1065, 'Pacific Gas & Electric, 77 Beale Street', OFFICE_PRECAST, fields('A79E97', 4.8, 1.0, 0.6, 1.7, 2.0, 0.24, 4.2, { sash: BRONZE, blind: 5, depth: 0.4 })),
  at(2177, 1130, '201 Mission Street', OFFICE_PRECAST, fields('C0B7AD', 5.2, 1.15, 0.25, 1.1, 1.9, 0.45, 4.0, { sash: '3E3C3A' })),
  at(2215, 1057, '123 Mission Street', OFFICE_GRANITE, holes('DDD4CB', 1.35, 1.5, 0.85, 3.9, { sash: '4A4C4E' })),
  at(2246, 1088, '135 Main Street', OFFICE_GRANITE, holes('DDDEDB', 1.9, 1.9, 1.0, 4.1, { sash: '3F5A60' })),
  at(2255, 1021, '100 Spear Street', OFFICE_GRANITE, bands('9A8376', 1.7, 3.95, { mat: STONE })),
  at(2435, 1124, '201 Spear Street', OFFICE_GRANITE, ribs('7E5549', 3.7, 1.9, 0.35, '4A322B', 3.9, { mat: STONE })),
  at(2389, 1041, 'Rincon Center', TOWER_60S, holes('5A6570', 2.2, 1.7, 0.5, 2.85, { balcony: 'solid', sash: 'B9BDBE' })),
  at(2459, 1088, 'One Steuart Lane', TOWER_NEW, fields('DAD4C8', 4.6, 0.75, 0.55, 1.9, 2.55, 0.06, 3.35, { mat: STONE, sash: '6B5A48', depth: 0.45 })),
  at(2233, 1315, '301 Howard Street', OFFICE_GRANITE, holes('B0A59A', 1.6, 1.9, 0.8, 3.95, { mat: STONE, sash: '40464A' })),
  at(1855, 1426, '555 Mission Street', OFFICE_GLASS, skin('66828F', 'C9D2D4', 4.2, { fins: 'D5DADA' })),
  at(1778, 1398, '560 Mission Street', OFFICE_GLASS, holes('8FA09E', 2.4, 2.4, 0.6, 4.1, { mat: METAL, sash: '2F4044', depth: 0.4, blind: 3 })),
  at(1606, 1675, 'St. Regis', TOWER_NEW, holes('D3CFBE', 1.6, 1.9, 0.7, 3.25, { mat: STONE, sash: '4E5658' })),
  at(1513, 1686, '706 Mission Street', TOWER_NEW, holes('D9DEDB', 1.5, 2.55, 0.75, 3.3, { mat: METAL, sash: '5A6A72' })),
  at(1694, 1768, 'W San Francisco', TOWER_NEW, holes('D6D4CE', 1.9, 1.7, 1.0, 3.2, { sash: '53595C' })),
  at(1556, 1622, 'The Paramount', TOWER_NEW, holes('D9D5CA', 2.3, 1.95, 0.42, 2.95, { sash: 'E6E4DD', depth: 0.2 })),
  at(1730, 1630, '140 New Montgomery Street', OFFICE_DECO, ribs('C9C7BF', 3.2, 0.95, 0.45, '8E8B82', 3.9, { mat: STONE, sash: '4A4C4A', cornice: 'coping' })),
  // ---- Transbay and Rincon Hill
  at(2234, 1218, 'Park Tower at Transbay', OFFICE_GLASS, skin('5A7392', 'A9BAC6', 4.1, { fins: '8FA0AE' })),
  at(2219, 1510, 'The Avery', TOWER_NEW, skin('8FA9B8', 'D3DCE0', 3.2, { edge: 1 })),
  at(2167, 1569, '500 Folsom Street', TOWER_NEW, skin('5F7880', 'E2E5E2', 3.1, { fins: 'C9CFCD', belts: 9 })),
  at(2415, 1559, '399 Fremont Street', TOWER_NEW, skin('4E7584', 'D5DDDC', 3.05, { edge: 1, decks: [17, 3.2] })),
  at(2350, 1584, '340 Fremont Street', TOWER_NEW, holes('E2E3E0', 1.9, 1.75, 0.95, 3.0, { mat: METAL, sash: '4E7C8C', decks: [19, 3.4] })),
  ...[[2411, 1408], [2478, 1404]].map(([x, z]) => at(x, z, 'LUMINA', TOWER_NEW, skin('5A7C8A', 'CBD6D7', 3.1, { edge: 1, decks: [13, 3] }))),
  ...[[2305, 1607], [2257, 1571]].map(([x, z]) => at(x, z, 'The Metropolitan', TOWER_NEW, holes('DDD5C3', 2.0, 1.75, 0.9, 2.95, { sash: '6C7478' }))),
  at(2060, 1566, '33 Tehama Street', TOWER_NEW, skin('617688', 'D4DCE0', 3.1, { fins: 'DDE3E6', edge: 1 })),
  at(2298, 1435, 'Solaire, 299 Fremont Street', TOWER_NEW, holes('B7C0C6', 2.1, 2.05, 0.4, 3.05, { mat: METAL, sash: '55656E', blind: 5 })),
  at(2019, 1165, '350 Mission Street', OFFICE_GLASS, skin('587899', '8FB2CE', 4.0)),
  at(1894, 1389, '535 Mission Street', OFFICE_GLASS, skin('6486A0', '7795A8', 4.1)),
  at(1883, 1668, '222 Second Street', OFFICE_GLASS, skin('46525E', '2C3238', 4.1)),
  at(2181, 1264, '199 Fremont Street', OFFICE_GRANITE, fields('CBC8C3', 4.5, 1.25, 0.2, 1.5, 2.85, 0.14, 3.95, { mat: STONE, sash: '3E464A' })),
  at(1945, 1341, '100 First Street', OFFICE_PRECAST, holes('A79D96', 1.5, 1.95, 0.8, 3.95, { mat: STONE, sash: '3F4447' })),
  at(1804, 1476, '101 Second Street', OFFICE_GLASS, fields('CFD0CC', 4.6, 0.5, 0.2, 1.3, 2.7, 0.06, 4.0, { mat: STONE, sash: '8FA3A6' })),
  at(1701, 1396, '55 Second Street', OFFICE_GRANITE, holes('CDBFA8', 1.5, 2.1, 0.8, 4.0, { mat: STONE, sash: '56635F' })),
  at(2529, 1598, 'BridgeView, 400 Beale Street', TOWER_NEW, holes('D8D6CE', 2.2, 1.85, 0.7, 2.95, { sash: '6E8088' })),
  at(1828, 1734, 'One Hawthorne', TOWER_NEW, holes('BFC7C8', 2.3, 2.1, 0.45, 3.0, { mat: METAL, sash: '5C6C72' })),
  at(1860, 1863, '680 Folsom Street', OFFICE_GLASS, skin('3D454C', '23272B', 4.4)),
  ...[[2556, 1323], [2506, 1311]].map(([x, z]) => at(x, z, 'The Infinity', TOWER_NEW, skin('5F8586', 'CFDAD6', 3.0, { edge: 1, decks: [11, 3] }))),
  at(2460, 1264, 'Mira', TOWER_NEW, holes('E3E6E7', 1.9, 2.2, 0.5, 3.1, { mat: METAL, sash: '7F97A4', depth: 0.35 })),
  at(1759, 1335, '71 Stevenson Street', OFFICE_PRECAST, holes('B59A8C', 1.6, 1.9, 0.8, 3.9, { sash: '4A4240' })),
  at(2283, 1718, 'Jasper', TOWER_NEW, ribs('E6E6E2', 5.2, 3.0, 0.4, '5A666D', 3.1, { mat: METAL, decks: [21, 3.2] })),
  // ---- Civic Center and Mid-Market
  at(196, 2913, '1455 Market Street', OFFICE_PRECAST, fields('DAD3C8', 12.0, 1.2, 0.35, 1.7, 2.1, 0.06, 4.4, { sash: '3A3C3E' })),
  at(216, 2852, 'NEMA', TOWER_NEW, holes('D6D8D8', 1.8, 2.1, 0.6, 3.0, { mat: METAL, sash: '5A666C' })),
  at(150, 2998, '49 South Van Ness Avenue', OFFICE_GLASS, holes('D9DAD8', 1.5, 2.5, 0.45, 4.1, { mat: METAL, sash: '4C585E' })),
  at(182, 2705, 'Fox Plaza', TOWER_60S, holes('DEDDD5', 2.3, 1.8, 0.55, 3.25, { depth: 0.7, sash: DARK })),
  at(49, 2749, '100 Van Ness', TOWER_NEW, skin('3F5E78', '5E7E96', 3.1)),
  at(140, 3062, '1500 Mission Street', TOWER_NEW, holes('CDD1D3', 1.6, 2.4, 0.55, 3.1, { mat: METAL, sash: '46525A', depth: 0.3 })),
  at(140, 2168, 'Phillip Burton Federal Building', OFFICE_MID, ribs('A7AAAB', 1.9, 0.26, 0.3, '34475E', 4.4, { mat: METAL, side: 'B9B5AB' })),
  // ---- the towers of the twenties
  paint(494, 2252, 'McAllister Tower', TOWER_OLD, 'C9BBA6'),
  paint(1004, 1382, 'Sir Francis Drake Hotel', TOWER_OLD, 'C9B79A'),
  paint(1729, 1090, 'Shell Building', OFFICE_DECO, 'C2AE8E'),
  paint(1505, 1293, 'Hunter-Dulin Building', OFFICE_EARLY, 'CDBB9A', { tops: { hat: { y: 83, top: 96, d: 6.5, col: '3E4543' } } }),
  paint(1416, 1580, 'Central Tower', OFFICE_DECO, 'C9C6C0'),
  paint(1614, 1174, 'Standard Oil Building, 225 Bush Street', OFFICE_EARLY, 'CFC4AA'),
  paint(1611, 1111, 'Mills Tower', OFFICE_DECO, 'C6AC8C'),
  paint(1587, 1325, 'Hobart Building', OFFICE_EARLY, 'CDC3AF'),
  paint(1465, 1031, '315 Montgomery Street', OFFICE_EARLY, 'CFC2A6'),
  paint(2012, 1013, 'Matson Building, 215 Market Street', OFFICE_EARLY, 'CDBB9C'),
  paint(2055, 985, 'Pacific Gas & Electric Building, 245 Market Street', OFFICE_EARLY, 'CBB795'),
  paint(1283, 1734, 'Humboldt Bank Building', OFFICE_EARLY, 'CFC7B6'),
  paint(1597, 574, 'Appraisers Building, 630 Sansome Street', OFFICE_DECO, 'C8BCA7'),
  paint(806, 1414, 'Medico-Dental Building, 490 Post Street', OFFICE_DECO, 'C9B897'),
  paint(1037, 1305, '450 Sutter Street', OFFICE_DECO, 'C4B294'),
  paint(2183, 836, 'Southern Pacific Building', OFFICE_EARLY, '93594A', { wallMat: MAT.BRICK, sideMat: MAT.BRICK }),
  // ---- Round Union Square and down Powell Street (a panorama of the square of 2005 by Peter Kaminski, walks of 2008 to 2026, all on Wikimedia Commons)
  at(1124, 1574, 'I. Magnin Building', OFFICE_DECO, holes('DCDAD3', 2.0, 2.3, 3.0, 4.35, { mat: STONE, sash: '2B2C2E', depth: 0.06, blind: 5, parapet: 0.5 })), // white marble of 1946, smooth, eight windows a floor
  at(1074, 1582, 'Macy\'s, Union Square', OFFICE_DECO, bands('C6C3BC', 3.3, 4.4, { mat: STONE, sash: '8E9496' })), // floors of glass between piers of grey marble
  paint(1101, 1620, 'Macy\'s, O\'Farrell Street', OFFICE_DECO, 'CFC2A9', { side: 'C3B9A6' }),
  at(1053, 1417, '350 Post Street', OFFICE_DARK, holes('BDB6AE', 2.6, 2.6, 1.05, 3.9, { mat: STONE, sash: '2A2A2B', depth: 0.25, blind: 2.6 })), // grey granite, square panes
  at(1151, 1364, 'Campton Place Hotel', TOWER_60S, holes('D2CCC3', 1.15, 1.6, 2.0, 2.95, { mat: MAT.STUCCO, sash: 'E2DFD8', depth: 0.1 })),
  paint(1158, 1464, '234 Stockton Street', OFFICE_EARLY, 'DEDBCB', { side: 'D0CCBC', trim: '6F9A82', sash: '2E3230', tiers: { base: 2, cap: 1 } }), // cream, belts and cornice green
  paint(1155, 1445, '275 Post Street', OFFICE_EARLY, 'B58F60', { side: '96805F', trim: '4A4236', wallMat: MAT.BRICK }),
  paint(1151, 1402.5, '278 Post Street', OFFICE_EARLY, 'E6E5E0', { side: 'CFC9BD', trim: 'E6E5E0', sash: '3A3C3C' }),
  paint(1071, 1416.5, '340 Post Street', OFFICE_EARLY, 'E4E1D8', { side: 'C7BAA6', trim: 'E4E1D8' }),
  paint(1139.5, 1345, '391 Sutter Street', OFFICE_EARLY, 'A07C5A', { side: '8C6C50', trim: 'D8CDB8', sash: 'D8CFBC', wallMat: MAT.BRICK, sideMat: MAT.BRICK }),
  paint(985, 1588.5, '301 Geary Street', OFFICE_EARLY, 'C9A686', { side: 'B2987F', trim: 'D2B598', sash: 'D8D2C4' }), // rose and tan terra cotta
  paint(1031, 1581, '285 Geary Street', OFFICE_EARLY, 'C8B896', { side: 'B8AA8E', trim: 'D6CAAE', sash: '3A3630', wallMat: MAT.STUCCO, sideMat: MAT.STUCCO, escape: true, iron: 'D8CDB2' }),
  paint(990, 1610, '235 Powell Street', T.HOTEL, 'DCCFAE', { side: 'CBBE9F', trim: 'E8DFC6' }),
  paint(985, 1628.5, '225 Powell Street', T.HOTEL, 'D4C9B2', { side: 'C4B9A3' }),
  paint(998, 1644.5, '207 Powell Street', OFFICE_EARLY, '6E5C4C', { side: '8A7866', trim: '8E7C68' }),
  at(1211, 1561, 'Neiman Marcus, 150 Stockton Street', OFFICE_EARLY, blank('BFA48A', 4.6, { mat: STONE })), // a skin of travertine and granite in lozenges, hardly a window
  at(1162, 1270, 'Sutter-Stockton Garage', OFFICE_MID, bands('B5AEA0', 1.3, 2.95, { sash: '1E1F20', depth: 0.5 })), // open decks of concrete
  // ---- Market Street at Sixth and Seventh Street (walks of 2011 to 2023)
  paint(757.5, 2102, 'Golden Gate Theatre', T.CIVIC, '7C5F4B', { side: '85675A', trim: 'CDBDA2', sash: 'E0DBCF', wallMat: MAT.BRICK, sideMat: MAT.BRICK }), // brown brick under a top floor of cream terra cotta
  paint(862.5, 2139, 'David Hewes Building, 995 Market Street', OFFICE_EARLY, 'DEDED8', { side: 'CDC9BF', trim: 'DEDED8', sideMat: MAT.STUCCO }),
  paint(816, 2206, '1019 Market Street', OFFICE_EARLY, 'DAD6CB', { side: '97654F', trim: 'DAD6CB', sideMat: MAT.BRICK }), // white terra cotta before bare brick
  at(652, 2444.5, 'San Francisco Federal Building', OFFICE_EARLY, skin('76868A', 'B7BEBD', 4.1, { edge: 'C6CDCB' })), // a slab of glass of 2007; the walks between its fins, one at every storey
];
// The survey cuts some towers in two, and the smaller part belongs to the outline next door: it wears the same dress. aloft: only what stands on the roof of that old house does, the house itself stays what it is.
const HALVES = [['525 Market Street', 1787, 1238], ['Grand Hyatt', 1097, 1389], ['88 Kearny Street', 1435, 1410], ['Hyatt Regency', 2102, 790], ['One Sansome Street', 1648, 1211, 1], ['Four Seasons', 1369, 1649, 1]].map(([name, x, z, aloft]) => { const q = LINES.find(l => l.name === name); return aloft ? { at: [x, z], set: { aloft: q.set.look } } : { ...q, at: [x, z], set: { ...q.set, shop: 0 } }; });
export const SKYLINE = [...LINES, ...HALVES];

// Puts a look on a style. Everything a kind may have added is taken away first, so that the front is what stands in the line.
const hex = v => [1, 3, 5].map(i => parseInt(('#' + v).slice(i, i + 2), 16));
// A roof (us, vs, cell, roof as in a record) with one rectangle of it taken over by another part.
function placed(S, u0, v0, u1, v1, part) {
  const cuts = (l, a, b) => [...l.filter(c => Math.abs(c - a) > 0.3 && Math.abs(c - b) > 0.3), a, b].sort((p, q) => p - q), us = cuts(S.us, u0, u1), vs = cuts(S.vs, v0, v1), nu = S.us.length + 1, cell = [];
  const find = (l, c) => { let i = 0; while (i < l.length && c > l[i]) i++; return i; }, mid = (l, i) => i === 0 ? l[0] - 0.5 : i === l.length ? l.at(-1) + 0.5 : (l[i - 1] + l[i]) / 2;
  for (let j = 0; j <= vs.length; j++) for (let i = 0; i <= us.length; i++) { const u = mid(us, i), v = mid(vs, j); cell.push(u > u0 && u < u1 && v > v0 && v < v1 ? S.roof.length : S.cell[find(S.vs, v) * nu + find(S.us, u)]); }
  return { ...S, us, vs, cell, roof: [...S.roof, part] };
}
const spike = (u, v, half, y0, y1) => { const k = (y1 - y0) / half; return { p: [[-k, 0, y1 + k * u], [k, 0, y1 - k * u], [0, -k, y1 + k * v], [0, k, y1 - k * v]] }; };
// The roof S of a building with look l on the box of its plan, before a record gets it. highest: is this the body that wears hat and needles; put(x, z): a place east and south of the middle in the axes of this plan, null if another body stands there.
export function topped(S, [u0, v0, u1, v1], l, highest, put) {
  if (!l) return S; if (l.lid) S = { ...S, roof: S.roof.map(q => q.h > l.lid ? { ...q, h: l.lid } : q), up: S.up.filter(([, , w, d]) => Math.min(w, d) > 1.5) };
  if (l.hat && highest) {
    const { y, top, d, spire, keep } = l.hat, k = (top - y) / d, u = (u0 + u1) / 2, v = (v0 + v1) / 2; S = { ...S, us: [], vs: [], cell: [0], wells: [], up: keep ? S.up : [], roof: [{ p: [[k, 0, y - k * u0], [-k, 0, y + k * u1], [0, k, y - k * v0], [0, -k, y + k * v1], [0, 0, top]] }] };
    if (spire) S = placed(S, u - spire[0], v - spire[0], u + spire[0], v + spire[0], spike(u, v, ...spire));
  }
  // In a few splits the scan put the flat roof skin below a door
  // lintel, with a parapet of the same depth. Raise that whole cell,
  // keeping its street edge at the same height. Never lift a shaft.
  if (l.clearance && highest) {
    const [base, h] = l.clearance, low = q => !q.well && Math.abs(q.h - base) < 0.025;
    if (S.roof.some(low) && h > base && h - base <= Math.min(2.4, S.par) - 0.12) {
      S = { ...S, roof: S.roof.map(q => low(q) ? { ...q, h, eave: q.h } : q) };
    }
  }
  if (l.flat && highest) S = { ...S, roof: S.roof.map(q => q.h === undefined || q.h < l.flat ? { h: l.flat } : q) };
  if (l.ends && highest) { const [w, y] = l.ends, along = u1 - u0 > v1 - v0; for (const s of [0, 1]) S = along ? placed(S, s ? u1 - w : u0 - 0.5, v0 - 0.5, s ? u1 + 0.5 : u0 + w, v1 + 0.5, { h: y }) : placed(S, u0 - 0.5, s ? v1 - w : v0 - 0.5, u1 + 0.5, s ? v1 + 0.5 : v0 + w, { h: y }); }
  if (l.slot && highest) { const [a, b] = l.masts.map(m => put(m[0], m[1])), r = l.masts[0][2][0][0]; if (a && b) S = Math.abs(a[0] - b[0]) > Math.abs(a[1] - b[1]) ? placed(S, Math.min(a[0], b[0]) + r, v0 - 0.5, Math.max(a[0], b[0]) - r, v1 + 0.5, { h: l.slot }) : placed(S, u0 - 0.5, Math.min(a[1], b[1]) + r, u1 + 0.5, Math.max(a[1], b[1]) - r, { h: l.slot }); }
  for (const [x, z, steps] of highest && l.masts || []) { const q = put(x, z); if (q) for (const [half, y] of steps) S = placed(S, q[0] - half, q[1] - half, q[0] + half, q[1] + half, { h: y }); }
  for (const [x, z, half, y0, y1] of highest && l.needles || []) { const q = put(x, z); if (q && q[0] > u0 + half && q[0] < u1 - half && q[1] > v0 + half && q[1] < v1 - half) S = placed(S, q[0] - half, q[1] - half, q[0] + half, q[1] + half, spike(...q, half, y0, y1)); }
  return S;
}
export function dressed(st, W, l) {
  const wall = hex(l.wall), mat = l.mat ?? CONCRETE, side = l.side ? hex(l.side) : wall;
  Object.assign(st, { wallMat: mat, wallCol: wall, sideMat: mat, sideCol: side, baseMat: l.base ? STONE : mat, baseCol: l.base ? hex(l.base) : wall, trimCol: wall, board: 1, upper: null, bays: 0, bay: null, half: null, big: null, gable: null, pent: null, crest: null, arch: null, tiers: null, quoin: null, frieze: null, lines: null, chim: null, shut: null, iron: null, sign: null, pair: false, group: 0, escape: false, belt: false, slits: !!l.slits,
    balcony: l.balcony ?? null, fins: l.fins ? hex(l.fins) : null, hung: l.hung ? { P: l.hung, rig: l.rig ?? null, coat: l.coat ? hex(l.coat) : null } : null, coffer: l.coffer ?? null, glazed: !!l.glazed, round: !l.side, grid: l.P ? { P: l.P, w: l.pw, d: l.pd, ...(l.over ? { over: 1 } : {}) } : null, pierCol: wall, spandrel: l.dark ? { col: hex(l.dark) } : null, winW: l.w, winH: l.h, sillH: l.sill, gap: l.gap, fh: l.fh, op: 'fx', cornice: l.cornice ?? 'coping', parapet: l.parapet ?? 1.2, blind: l.blind ?? 0, edge: l.edge ? 1 : 0, belts: l.belts ?? 0, decks: l.decks ? { P: l.decks[0], w: l.decks[1] } : null, slabCol: l.decks ? [206, 208, 204] : undefined, railCol: l.decks ? [152, 158, 160] : undefined, brace: l.brace ? { ...l.brace, col: hex(l.brace.col) } : null });
  Object.assign(W, { depth: l.depth ?? 0.14, trim: 0, head: 0, sill: false, nx: 1, ny: 1, lx: 1, ly: 1, mull: l.gap < 0.2 && l.w < 3 ? l.w : 9, revealMat: mat, revealCol: wall, trimCol: wall, sashCol: st.sash = hex(l.sash ?? '3A3D40') });
}
