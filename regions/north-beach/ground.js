// Ground laid out by hand in North Beach, Chinatown and downtown: squares, terraces, steps. Places in metres, x east, z south; heights above the sea. Format: regions/README.md.
const G = -9.56; // the streets here run 9.56 degrees west of north
const turn = (X, Z, R) => (x, z) => [+(X + x * Math.cos(R) + z * Math.sin(R)).toFixed(3), +(Z - x * Math.sin(R) + z * Math.cos(R)).toFixed(3)];

// Dragon Gate: level sidewalks between the piers, three steps down to Bush Street on both sides (laser points of the ground).
const gate = turn(1236.25, 1191.16, 0.1668);
const platform = s => { const e = s > 0 ? 2.3 : 2.03, q = [[e, -2.2], [6.5, -2.2], [6.5, 0.85], [e, 0.85]].map(([x, z]) => gate(s * x, z)); return s > 0 ? q : q.reverse(); }; // west: as far as the page's curb, which lies nearer to the middle than the true one

// Old St. Mary's: forecourt, planted beds, the flights to its doors (laser points).
const church = turn(1222, 954, 0.1668), at3 = l => l.map(([x, z, h]) => [...church(x, z), h]), ring = l => l.map(([x, z]) => church(x, z));

// Columbus Avenue: old cobbles on its medians inside the concrete curb, from Green to Filbert Street. ends: middle of the median in the frame of the avenue (x to the north-west), half: half the width of the stones
const avenue = turn(1214.8, 478.6, 2.426), oval = ([x0, z0], [x1, z1], half) => [...[90, 60, 30, 0, -30, -60, -90].map(a => [x1 - half + half * Math.cos(a * Math.PI / 180), z1 + half * Math.sin(a * Math.PI / 180)]), ...[-90, -60, -30, 0, 30, 60, 90].map(a => [x0 + half - half * Math.cos(a * Math.PI / 180), z0 + half * Math.sin(a * Math.PI / 180)])].map(p => avenue(...p));
const cobbles = { stone: 'cobble', colour: '#625c55', other: '#4d4a47', share: 0.45, vary: 0.75, size: [0.15, 0.105], joint: 0.024, grout: '#37322b', bond: 'random' };

// The Embarcadero: the raised strip under the palms on the city side of the rails, from Kearny Street to Broadway, as the laser scan shows it: edge beside the rails, edge beside the lane, from north to south
const PALMS = [
  [[[1228.7, -558.9], [1259.3, -539.9], [1284.3, -523.8], [1289.2, -520.3], [1294.3, -517.3], [1308.7, -507.1], [1318.2, -499.7], [1331.6, -488.5], [1393.9, -432.5]], [[1227.6, -557.1], [1278.4, -525.2], [1302.2, -507.6], [1315.6, -496.6], [1355.3, -461.3], [1360.2, -457.8], [1365.6, -454.8], [1370.5, -451.3], [1392.9, -431.3]]],
  [[[1544.4, -307], [1548.7, -302.7], [1553.7, -296.3]], [[1542.2, -304.3], [1550.9, -294.2]]],
  [[[1564.3, -278.1], [1593.9, -237.7], [1603, -229.6], [1609.8, -220.4], [1612.1, -214.6], [1615.6, -209.8], [1620.3, -205.8], [1635.5, -184.7]], [[1562.9, -277], [1592.3, -236.5], [1606.4, -217.9], [1609.7, -212.9], [1614.2, -208.8], [1619.8, -198], [1631.7, -181.9]]],
  [[[1650, -164.4], [1653.7, -159.7], [1663.7, -145.3], [1681.4, -121.3], [1687.6, -112.2], [1766.7, -2], [1768.9, 3.7], [1772.4, 8.6], [1777, 12.8], [1780.7, 17.6], [1786.1, 26]], [[1646.4, -161.8], [1708.4, -75.7], [1715.1, -66], [1722.3, -56.4], [1725.6, -51.4], [1735.7, -37.6], [1745.5, -23.5], [1756.2, -9.1], [1766.1, 5.3], [1770.7, 9.6], [1772.9, 15.3], [1782, 28.5]]],
  [[[1825, 100.6], [1831.6, 110.6], [1852.2, 139.8], [1879.4, 179.3], [1882.5, 183.1], [1885.8, 188.1], [1896.2, 202], [1914, 227.3]], [[1821.8, 102.5], [1860.2, 156.2], [1866.7, 166], [1878.8, 186], [1882.3, 190.9], [1886.5, 195.1], [1890.6, 198.6], [1894.8, 203], [1912.8, 228.2]]],
  [[[1934.7, 255.6], [1948.5, 275.2], [1951.3, 280.5], [1962.3, 294.7], [2009.2, 360.1]], [[1931.6, 257.8], [1945.8, 277.1], [1953.2, 286.6], [1956.1, 291.9], [1959.8, 296.4], [2006.7, 361.9]]],
];

export default {
  areas: [
    ...[[[416.15, 9.28], [512.1, 8.67], 0.43], [[546.7, 8.45], [644.8, 8.19], 0.49]].map(([a, b, half]) => ({ name: 'Columbus Avenue, median', ring: oval(a, b, half), pave: cobbles })),
    ...PALMS.map(([a, b]) => ({ name: 'Embarcadero, strip of the palms', ring: [...a, ...[...b].reverse()], up: 0.18, pave: { stone: 'concrete', colour: '#a39e94', size: [1.52, 1.52] }, edge: { stone: 'granite' } })),
    { name: 'Dragon Gate, brick roadway', ring: [[-1.97, -20], [2.7, -20], [2.7, 2.1], [2.8, 2.9], [-2.1, 2.9], [-1.97, 2]].map(([x, z]) => gate(x, z)), pave: { stone: 'brick', colour: '#594f51', other: '#655a5c', share: 0.4, bond: 'running', turn: G + 90 } },
    { name: "Old St. Mary's, forecourt", ring: ring([[-18.4, 18.45], [-6.95, 18.45], [-6.95, 23], [-10.9, 22.7], [-11.5, 23.6], [-10.9, 24.7], [-9.7, 25.5], [-17.4, 25.4], [-18.5, 24.2]]), pave: { stone: 'concrete', colour: '#a19b90', size: [1.52, 1.52], turn: G, from: church(-18.4, 18.45) } },
    { name: "Old St. Mary's, bed left of the steps", ring: ring([[-10.9, 22.7], [-6.98, 22.3], [-6.98, 25.45], [-9.7, 25.45], [-10.9, 24.7], [-11.5, 23.6]]), y: at3([[-11.3, 23.5, 29.55], [-9, 22.6, 29.3], [-7, 22.6, 29], [-7, 25.3, 28.75], [-9.6, 25.3, 28.98]]), pave: 'mulch' },
    { name: "Old St. Mary's, bed right of the steps", ring: ring([[-2.85, 22.2], [0.2, 22.2], [0.2, 25.1], [-2.85, 25.1]]), y: 27.95, pave: 'mulch' },
    ...[-1, 1].map(s => ({ name: 'Dragon Gate, sidewalk', ring: platform(s), y: 23.93, pave: { stone: 'concrete', size: [1.4, 1.4], turn: G } })),
  ],
  drop: [{ ring: [[-8, -9], [8, -9], [8, 2.9], [-8, 2.9]].map(([x, z]) => gate(x, z)), what: ['paint'] }], // no red curbs under the gate
  walls: [
    { line: ring([[-6.98, 25.45], [-9.7, 25.45], [-10.9, 24.7], [-11.5, 23.6], [-10.9, 22.7], [-10.4, 22.65]]), top: { over: 0.16 }, thick: 0.18, pave: { stone: 'concrete', colour: '#a8a297', size: 0 } },
    { line: ring([[-2.85, 25.1], [0.2, 25.1], [0.2, 23.6]]), top: 28.48, thick: 0.25, pave: { stone: 'concrete', colour: '#a8a297', size: 0 } },
  ],
  steps: [
    ...[-1, 1].map(s => ({ line: [gate(s > 0 ? 4.4 : -4.24, 1.95), gate(s > 0 ? 4.4 : -4.24, 0.85)], wide: s > 0 ? 4.1 : 4.42, foot: 23.42, head: 23.93, n: 3, stone: 'concrete' })),
    { line: [church(-4.95, 26.25), church(-4.95, 22.95)], wide: 3.5, foot: 28.12, head: 30.29, n: 13, stone: 'concrete', colour: '#aba598', cheeks: true },
    { line: [church(1.65, 23.7), church(1.65, 19.22)], wide: 2.3, foot: 27.93, head: 30.4, n: 15, stone: 'concrete', colour: '#aba598', cheeks: true },
  ],
};
