// The trees of the crooked block of Lombard Street and the gardens beside it, one by one. Positions, crown widths and species were read by eye from overhead photographs
// taken in leaf (2020), lined up with the planting beds; heights come from the 2023 lidar, except for the planes, which it saw bare.
// [x, z, species, height, crown radius, individual?]
const T = [
  // The cut-back planes, all on the north side, from the top of the hill down.
  [25.9, -69.9, 'pollard', 5.3, 2.6, 1], [28.7, -70.2, 'pollard', 5.6, 2.7, 2], [31.4, -70.7, 'pollard', 5.2, 2.6, 0], [34.3, -71.1, 'pollard', 5.7, 2.75, 1], [37.2, -71.6, 'pollard', 5.4, 2.7, 2],
  [57.8, -72.8, 'pollard', 5.3, 2.5, 2], [61.2, -73.3, 'pollard', 5.6, 2.6, 1], [64.8, -73.9, 'pollard', 5.2, 2.55, 0], [80.2, -76.8, 'pollard', 5.6, 2.7, 1], [83.9, -77.3, 'pollard', 5.0, 2.35, 2], [92.6, -78.6, 'pollard', 5.7, 2.85, 1],
  [110.1, -81.5, 'pollard', 4.7, 2.35, 3], [115.4, -82.4, 'pollard', 5.0, 2.45, 0], [120.7, -82.9, 'pollard', 4.9, 2.4, 3], [124.2, -83.4, 'pollard', 4.6, 2.3, 3],
  // North side: gardens and stairs.
  [13.9, -70.4, 'pittosporum', 3.7, 1.9], [17.5, -70.9, 'pittosporum', 4.0, 2.0], [27.8, -78.4, 'bronze', 9.0, 4.2], [26.7, -84.0, 'metrosideros', 8.8, 3.0], [33.1, -75.2, 'narrow', 5.9, 2.4], [29.0, -74.9, 'narrow', 5.4, 1.8], [32.0, -89.0, 'pine', 30.5, 5.6],
  [53.0, -70.3, 'pittosporum', 4.6, 2.1], [50.7, -90.1, 'narrow', 6.6, 2.2], [59.8, -78.3, 'magnolia', 6.8, 2.6], [65.3, -78.8, 'magnolia', 6.6, 2.4], [69.6, -79.6, 'privet', 5.2, 2.1], [78.7, -81.9, 'privet', 4.4, 2.1], [91.9, -82.9, 'yew', 3.6, 0.9],
  [97.1, -85.1, 'narrow', 3.6, 1.4], [100.9, -87.7, 'broadleaf', 10.2, 4.5], [109.7, -91.0, 'bronze', 4.6, 2.2], [108.4, -84.9, 'privet', 3.4, 1.8],
  // The corner of Leavenworth: three golden Victorian boxes, the big California bay and the layered Monterey cypress behind it.
  [116.3, -92.6, 'pittosporum', 12.0, 4.0], [113.3, -87.6, 'pittosporum', 11.0, 3.6], [117.6, -87.6, 'pittosporum', 10.6, 3.2], [124.2, -90.2, 'bay', 11.6, 5.5], [124.2, -99.4, 'cypress', 19.8, 6.4], [113.2, -97.4, 'yew', 6.2, 0.75],
  // South side, along the stairs.
  [24.7, -53.4, 'plum', 3.7, 1.3], [36.6, -54.4, 'plum', 4.4, 1.55], [37.4, -50.6, 'ficus', 6.6, 2.9], [48.0, -53.8, 'metrosideros', 5.8, 2.5], [53.0, -58.6, 'cordyline', 5.4, 1.7], [54.4, -56.6, 'cordyline', 3.8, 1.0], [67.5, -60.6, 'metrosideros', 6.7, 2.9],
  [106.1, -65.4, 'afrocarpus', 6.9, 2.3], [109.2, -65.9, 'afrocarpus', 7.2, 2.3], [112.2, -66.1, 'afrocarpus', 5.6, 1.6], [50.6, -42.1, 'phoenix', 15.6, 3.9],
  // The corner of Hyde across the street: the city's olives along the sidewalk of 2319 Hyde, the dark bushes against its wall, and the trees west of 1100 Lombard. Crowns as the 2023 scan shows them.
  [-18.6, -76.8, 'olive', 8.3, 3.2], [-17.2, -71.2, 'olive', 8.3, 3.5], [-17.6, -67.2, 'olive', 7.0, 2.6], [-19.4, -88.9, 'olive', 7.5, 3.4], [-20.5, -95.7, 'olive', 7.8, 2.9], [-21.5, -104.6, 'olive', 7.0, 2.5], [-22.0, -108.0, 'olive', 7.0, 2.4], [-22.0, -101.4, 'olive', 3.8, 1.5],
  [-21.3, -76.2, 'shrub', 3.0, 0.95], [-21.0, -74.6, 'shrub', 2.5, 0.95], [-20.9, -73.0, 'shrub', 3.1, 0.95], [-20.6, -71.3, 'shrub', 2.6, 0.95], [-20.4, -69.7, 'shrub', 2.1, 0.9], [-20.2, -68.2, 'shrub', 2.5, 0.9], [-20.0, -66.6, 'shrub', 1.8, 0.85],
  [-65.5, -58.5, 'magnolia', 13.2, 4.7], [-54.0, -55.4, 'magnolia', 4.5, 1.7], [-82.0, -54.5, 'magnolia', 9.9, 3.5], [-90.0, -52.4, 'magnolia', 11.5, 3.2],
];
// Everything else the general method finds in this strip gives way to the table. The strip follows the street, which drops 1 m sideways for every 6 along.
const across = (x, z) => z + 62 + 0.1656 * (x - 36);
const CORNER = [[-27, -110, -13, -64], [-52, -64, -32, -56.5], [-71, -66, -60, -50], [-95, -62, -76, -47]];
export const inBlock = (x, z) => (x > 9 && x < 131 && across(x, z) > -29 && across(x, z) < 13.5) || CORNER.some(b => x > b[0] && z > b[1] && x < b[2] && z < b[3]);
export const crookedTrees = () => T.map(([x, z, id, H, R, k]) => ({ x, z, id, H, R, k }));
