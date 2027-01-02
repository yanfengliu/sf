// St. Mary's Square: every tree the laser scan of 2023 shows on the garage's roof, [x, z, height, crown radius]; species by their shape and colour in the aerial picture.
const t = (species, L) => L.map(([x, z, h, r]) => ({ species, at: [x, z], h, r, y: x > 1283 ? 30.88 : x > 1275 ? 30.4 : 30.2 }));
export default {
  drop: [[1270, 1040, 34], [1521, 1908, 15], [1546, 1889, 19], [1568, 1866, 19], [1584, 1850, 12]],
  add: [
    ...t('narrow', [[1241.6, 1029, 11.4, 1.3], [1241.8, 1033, 9, 1.2], [1242.2, 1037, 14.2, 1.5], [1242.4, 1040.6, 13, 1.4], [1242.8, 1044, 17, 1.6], [1243.2, 1047.4, 16.4, 1.5], [1243.8, 1050.6, 16.2, 1.5], [1244.6, 1054, 13.2, 1.4], [1246, 1057.4, 8.4, 1.3]]), // Lombardy poplars along Quincy Street
    ...t('broadleaf', [[1251, 1000.6, 11.6, 4.4], [1243.6, 1005.4, 7, 2.8], [1256, 1048.6, 9, 3], [1272.6, 1047, 8.6, 4], [1280.6, 1049, 9.6, 3.6]]),
    ...t('plum', [[1237.4, 1013.6, 7, 2.6], [1277.4, 1036.4, 7.6, 4.2], [1280, 1056, 5.8, 3]]),
    ...t('olive', [[1294.6, 1035.6, 6.8, 3], [1286.6, 1045, 6.6, 2.8], [1296, 1044.4, 5, 1.8], [1285, 1069, 5.4, 2.8]]),
    ...t('pittosporum', [[1266, 1061, 4.6, 2.2], [1271.6, 1063, 4.4, 2], [1262, 1077.4, 4.2, 2.2]]),
    { species: 'plum', at: [-1157.3, 2789.3], h: 5.3, r: 1.7, y: 62.45 }, // Alamo Square: the purple plum in the front garden of 722 Steiner Street, after photographs
    // on the terrace of Yerba Buena Gardens, places after the open map, heights by the laser scan
    ...[['broadleaf', 1510.7, 1903.5, 8.6, 3.4], ['broadleaf', 1518.2, 1908.4, 6.4, 2.6], ['plum', 1519.3, 1913.8, 4.4, 2.2], ['plum', 1524, 1910.8, 4.6, 2.1], ['broadleaf', 1526, 1919.7, 6.4, 2.8], ['olive', 1582.2, 1859.8, 3.4, 1.7], ['olive', 1586, 1859, 3.6, 1.7], ['shrub', 1570.6, 1864.6, 2.2, 1.2], ['shrub', 1566.8, 1873.4, 2.1, 1.1], ['shrub', 1562, 1880, 2.3, 1.2], ['cordyline', 1555.4, 1887.4, 2.8, 1.0], ['shrub', 1548.6, 1893.4, 2.2, 1.2], ['olive', 1538.4, 1902.6, 3.0, 1.6]].map(([species, x, z, h, r]) => ({ species, at: [x, z], h, r, y: 16.6 })),
  ],
};
