// The upper terrace of Yerba Buena Gardens lies on the roof of Moscone Center, six metres above the lawn. Heights: laser scan of 2023; outlines of pool and beds: OpenStreetMap; ramps, steps and balconies after the aerial picture of 2022 and photographs on Commons.
export const LEFT = [1538.6, 1867.4], RIGHT = [1528.9, 1878.2]; // the waterfall's front as seen from the lawn
export const POOL = 17.0, CHANNEL = 16.22, BASIN = 11.04; // levels of the water above, of the gutter it spills into, of the basin at the foot
export const SPILL = [[1566.5, 1843.4], [1561.1, 1852.9], [1555.3, 1861.6], [1549.5, 1868.9], [1541.5, 1876.6], [1533.6, 1883.1], [1527.25, 1887.3], [1518.9, 1891.55]]; // the pool's curved edge
export const REFLECT = [...SPILL, [1528.44, 1881.88], [1529.35, 1880.98], [1528.57, 1880.17], [1539.83, 1868.71], [1540.68, 1869.52]];
// Along the pool's straight edge towards the lawn: s metres to the north-east, o metres out over the lawn's side.
const Q = [1541.0, 1868.9], E = [0.696, -0.718], M = [-0.718, -0.696]; export const slope = (s, o) => [Q[0] + E[0] * s + M[0] * o, Q[1] + E[1] * s + M[1] * o];
const strip = (s0, s1, o0, o1) => [slope(s0, o0), slope(s1, o0), slope(s1, o1), slope(s0, o1)], round = (x, z, r, n = 36) => Array.from({ length: n }, (_, i) => [x + Math.cos(i / n * 6.2832) * r, z + Math.sin(i / n * 6.2832) * r]);
// A line kept d metres to the right of p.
export const beside = (p, d) => p.map((q, i) => { const a = p[Math.max(0, i - 1)], b = p[Math.min(p.length - 1, i + 1)], l = Math.hypot(b[0] - a[0], b[1] - a[1]); return [q[0] - (b[1] - a[1]) / l * d, q[1] + (b[0] - a[0]) / l * d]; });
export const NEAR = slope(-1.4, 5.7), FAR = [1523.9, 1878.6], ROUND = [3.7, 4.4]; // the two round balconies beside the waterfall
const GRANITE = { stone: 'granite', colour: '#64656a', other: '#46484c', share: 0.3, vary: 0.2, size: [0.75, 1.5], joint: 0.008, grout: '#3c3c3c', turn: 45 }, PALE = { stone: 'granite', colour: '#6f6f6c', size: [0.9, 1.8], joint: 0.008, grout: '#454543', turn: 45 }, FACE = { stone: 'concrete', colour: '#8f8c84' };
const bed = (name, ring, up = 0.42, brush = 0.85) => ({ name, ring, clip: true, up, pave: { stone: 'soil' }, edge: FACE, brush });
export const TERRACE = [[1505.4, 1897.6], [1517, 1893.6], [1518.5, 1891.2], [1528.1, 1881.5], [1527.9, 1880.2], [1539.7, 1868.0], [1541.0, 1868.9], [1566.2, 1842.9], [1569.1, 1841.8], [1565.5, 1838.2], [1565.7, 1837], [1573.7, 1830], [1596.1, 1852.5], [1591.1, 1857.4], [1593.2, 1863.5], [1540.6, 1916.5], [1539.3, 1916.5], [1528.3, 1927.5]];
// The scan shows a level passage at each end of the long covered walk. The
// changes in level happen on the stairs facing the lawn and at the turn from
// the lower landing. Use axes along Howard and Fourth for these short flights.
const garden = (u, v) => [1590 + (u + v) * Math.SQRT1_2, 1930 + (v - u) * Math.SQRT1_2];
const corners = (a, b, c, d) => [[a, b], [c, b], [c, d], [a, d]];
const pad = (name, outline, level) => ({
  name, ring: outline.map(([u, v]) => garden(u, v)), clip: true, pave: PALE, edge: FACE,
  y: Array.isArray(level) ? level.map(([u, v, h]) => [...garden(u, v), h]) : level,
});
const rise = (u, v, x, z, foot, head, n, wide) => ({
  line: [garden(u, v), garden(x, z)], foot, head, n, wide, cheeks: true, stone: 'granite',
});
export const steps = [
  rise(59.85, -85.8, 57.57, -85.8, 10.68, 11.82, 8, 2.48),
  rise(56.12, -82.47, 56.12, -78.92, 11.82, 13.8, 12, 3.55),
  rise(54.96, -70.13, 54.96, -67.67, 13.8, 15.16, 8, 3),
  rise(53.5, -66.3, 51.02, -66.3, 15.16, 16.48, 8, 2.54),
  ...[-46.35, -41.23].flatMap(u => [
    rise(u, -89.02, u, -86.74, 13.75, 14.94, 8, 3.19),
    rise(u, -84.51, u, -82.49, 14.94, 16.1, 7, 3.19),
  ]),
  // Return stair beside the covered walk. The scan sees the last flight
  // above the first. Lay the three flights side by side in the clear strip
  // behind the service core so each sits on its own part of the ground.
  rise(59.33, -40.98, 52.47, -40.98, 10.04, 12.99, 18, 1.4),
  rise(52.47, -42.88, 55.99, -42.88, 12.99, 14.86, 11, 1.44),
  rise(55.99, -44.81, 52.47, -44.81, 14.86, 16.56, 10, 1.38),
];
const approaches = [
  // At the north-east, the lower ramp comes in at 11.82 m. Its companion
  // above the seats stops five metres short of the head of the turning stair.
  { name: 'Upper ramp landing', ring: strip(34, 40.84, -0.4, 1.72), clip: true, y: [
    [...slope(34, 2), 15.9], [...slope(34, -0.4), 15.9], [...slope(40.84, 2), 16.31],
  ], pave: PALE, edge: FACE },
  pad('North-east terrace', corners(47.53, -82.35, 51.1, -62.87), [
    [47.53, -82.35, 16.19], [47.53, -66.3, 16.46], [51.1, -66.3, 16.46],
  ]),
  { ...pad('Lower ramp landing', [[45.16, -92], [57.57, -92], [57.57, -82.35], [47.53, -82.35], [47.53, -81.79], [45.16, -81.79]], 11.82),
    melt: { line: [garden(45.16, -92), garden(57.57, -92)], wide: 4.25 } },
  pad('Stair from the lane', corners(57.63, -87.28, 60.81, -84.32), 10.68),
  pad('Foot of the garden stair', corners(54.09, -84.25, 58.26, -78.82), 11.82),
  pad('Middle landing', corners(53.09, -79.03, 58.37, -67.6), 13.8),
  pad('Turning landing', corners(51.1, -67.74, 58.37, -64.63), 15.16),
  { name: 'Return ramp beside the seats', ring: strip(0.64, 39.1, 1.69, 3.68), clip: true, y: [
    [...slope(0.64, 1.69), 14.1], [...slope(0.64, 3.68), 14.1], [...slope(39.1, 3.68), 16.21],
  ], pave: PALE, edge: FACE },
  // East end of the covered walk. The bridge continues over the lane to
  // the next building. Only the solid landing belongs to the ground here.
  pad('East end of the gallery', corners(48.79, -51.12, 58.97, -45.77), [
    [48.79, -51.12, 16.72], [58.97, -51.12, 16.17], [58.97, -45.77, 16.17],
  ]),
  pad('Lane at the foot of the return stair', corners(52.37, -42, 59.55, -39.97), 10.04),
  pad('First turn', corners(50.46, -43.92, 52.53, -39.97), 12.99),
  pad('Under the upper flights', corners(52.39, -45.77, 57.93, -41.96), 12.99),
  pad('Second landing', corners(55.93, -45.77, 57.93, -41.96), 14.86),
  pad('Top of the return stair', [[48.54, -46.15], [52.53, -46.15], [52.53, -43.92], [50.46, -43.92], [50.46, -42.8], [48.54, -42.8]], [
    [48.54, -46.15, 16.72], [52.53, -46.15, 16.56], [52.53, -43.92, 16.56],
  ]),
  // The west terrace reaches the wall of the Metreon. Two flights run
  // side by side, with a common landing and fifteen risers on each path.
  { ...pad('West forecourt', corners(-51.11, -99.41, -38.92, -86.74), 13.75),
    melt: { line: [garden(-51.11, -99.41), garden(-38.92, -99.41)], wide: 7.42 } },
  pad('West landings', corners(-51.11, -86.83, -38.92, -82.4), 14.94),
  pad('West terrace', [[-53.75, -82.57], [-34.32, -82.57], [-34.32, -45.3], [-56.36, -45.3], [-56.36, -63.37], [-53.75, -63.37]], [
    [-46.35, -82.49, 16.1], [-41.23, -82.49, 16.1], [-34.32, -82.49, 15.81],
    [-42.1, -68.36, 16.37], [-34.32, -68.36, 16.58], [-43, -49.64, 16.86], [-34.32, -49.64, 16.73], [-34.32, -53.21, 16.58],
  ]),
  pad('Lower west ramp', [[-39.47, -96.55], [-29.48, -91.52], [-14.77, -87.25], [-12.17, -85.6], [-13.93, -83.76], [-29.86, -87.58], [-38.92, -92.1]], [
    [-39.47, -94.8, 13.39], [-30.08, -89.54, 14.42], [-22, -86.7, 15.07], [-14.6, -85.37, 14.88], [-12.17, -85.6, 14.8],
  ]),
  pad('Upper west ramp', [[-38.22, -82.55], [-13.54, -82.19], [-13.63, -79.29], [-38.22, -79.71]], [
    [-38.22, -82.55, 16.05], [-38.22, -79.71, 16.05], [-13.54, -82.19, 14.8],
  ]),
];
export const areas = [
  { name: 'Lower plaza of Yerba Buena Gardens', ring: [[1512.5, 1874], [1521, 1866], [1533, 1853], [1541, 1838], [1547, 1826.5], [1560.8, 1830.5], [1566, 1836.5], [1541.6, 1868.2], [1528.4, 1881.4], [1519, 1877.5]], pave: GRANITE },
  { name: 'Ramp to the terrace', ring: [[1503.6, 1893.4], [1519.6, 1877.4], [1527.6, 1880.6], [1518.6, 1891.6], [1510, 1898.6]], y: [[1525, 1879, 14.8], [1516, 1886, 15.2], [1507, 1896, 15.8]], pave: PALE, edge: FACE },
  { name: 'Balcony', ring: round(...FAR, ROUND[1]), y: 14.8, pave: PALE, edge: FACE },
  { name: 'Ramp to the terrace', ring: strip(-1, 37, 3.4, 8.2), y: [[...slope(0, 6), 14.2], [...slope(17, 6), 13.1], [...slope(36, 6), 11.9], [...slope(0, 3), 14.2]], pave: PALE, edge: FACE },
  { name: 'Balcony', ring: round(...NEAR, ROUND[0]), y: 14.2, pave: PALE, edge: FACE },
  { name: 'Seats below the pool', ring: strip(0.4, 34, -0.4, 1.72), y: [[...slope(1, 1), 15.5], [...slope(34, 1), 15.9], [...slope(1, -1), 15.5]], pave: PALE, edge: FACE },
  { name: 'Terrace of Yerba Buena Gardens', ring: TERRACE, holes: [REFLECT], y: [[1510, 1899, 16.45], [1518, 1893, 16.45], [1530, 1888, 16.4], [1545, 1878, 16.4], [1556, 1866, 16.4], [1567, 1850, 16.4], [1580, 1845, 16.5], [1590, 1855, 16.6], [1578, 1862, 17.05], [1562, 1876, 17.2], [1548, 1890, 17.25], [1538, 1900, 17.2], [1530, 1912, 16.6], [1524, 1922, 16.6], [1570, 1884, 17.5], [1553, 1903, 17.5]], pave: GRANITE, edge: FACE },
  { name: 'Gutter of the pool', ring: [...beside(SPILL, -0.1), ...beside(SPILL, -1.25).reverse()], y: CHANNEL, pave: { stone: 'granite', colour: '#4a5150', size: [0.6, 0.6], joint: 0.006, gloss: 0.6 }, edge: PALE },
  bed('Bed with bulrush', [[1535.3, 1860.9], [1533.9, 1859.5], [1558.4, 1832.9], [1560.9, 1834.5]], 0.4, 1),
  bed('Sister City Gardens', [[1572.3, 1859], [1567.6, 1865.8], [1575.8, 1871.9], [1577.6, 1870.2], [1575.2, 1866.9], [1576.9, 1862.7]]), bed('Sister City Gardens', [[1562.6, 1872.6], [1569.2, 1878.4], [1574.3, 1873.5], [1566.5, 1867.6]]), bed('Sister City Gardens', [[1556.7, 1879.2], [1562.6, 1885.1], [1568, 1880.1], [1561.2, 1874.1]]),
  bed('Sister City Gardens', [[1549.4, 1886.2], [1555.1, 1892.8], [1560.2, 1887.7], [1554.2, 1881.7]]), bed('Sister City Gardens', [[1542.9, 1891.3], [1548.6, 1899.3], [1553.7, 1894.4], [1547.7, 1887.6]]), bed('Sister City Gardens', [[1541, 1892.9], [1533.5, 1897.7], [1529.9, 1901], [1538.5, 1909.6], [1547.1, 1900.7]]),
  bed('Bed with trees', [[1521.9, 1910.2], [1526.6, 1915], [1530.3, 1911.4], [1525.5, 1906.6]]), bed('Bed with trees', [[1512.6, 1899.4], [1516.6, 1903.6], [1512.4, 1905.6], [1509.4, 1901.6]]),
  ...approaches,
];
const rail = (line, over = 1.02, thick = 0.24) => ({ line, top: { over }, thick, pave: FACE });
export const walls = [
  { line: beside(SPILL, -0.02), top: POOL - 0.02, thick: 0.34, pave: PALE }, { line: beside(SPILL, -1.42), top: { over: 0.16 }, thick: 0.36, pave: PALE }, { line: beside(SPILL.slice(0, 7), -2.35), top: { over: 0.46 }, thick: 0.55, pave: PALE }, // the edge the water spills over, the gutter's far side, the curved bench behind it
  { line: [SPILL.at(-1), REFLECT[8], REFLECT[9], REFLECT[10], REFLECT[11], REFLECT[12], SPILL[0]].map((p, i, l) => i && i < l.length - 1 ? p : p), top: POOL + 0.06, thick: 0.3, pave: PALE },
  rail([slope(2.6, 8.05), slope(36.6, 8.05)]), { line: [[1540.4, 1916.2], [1593, 1863.6]], top: { over: 0.5 }, thick: 0.3, pave: FACE },
  rail([garden(58.23, -78.88), garden(58.23, -64.78), garden(58.99, -64.03), garden(58.99, -51.18)]),
  rail([garden(47.75, -82.21), garden(52.87, -82.21), garden(52.87, -68.01)]),
  rail([garden(-55.54, -45.58), garden(-51.58, -45.58)]),
  rail([garden(57.78, -42.15), garden(57.78, -45.59)], 1.08),
  rail([garden(48.8, -44.83), garden(48.8, -42.97), garden(50.3, -42.97)], 1.08),
];
// The waterfall in a frame of its own: x runs to the right seen from the lawn, z out towards it. Piers: from, to (metres from the middle), top, how far they stand out, where their two blocks meet.
const L = Math.hypot(RIGHT[0] - LEFT[0], RIGHT[1] - LEFT[1]), d = [(RIGHT[0] - LEFT[0]) / L, (RIGHT[1] - LEFT[1]) / L]; export const C = [(LEFT[0] + RIGHT[0]) / 2, (LEFT[1] + RIGHT[1]) / 2], R = Math.atan2(-d[1], d[0]), LIP = POOL - 0.02, at = (x, y, z) => [C[0] + d[0] * x - d[1] * z, y, C[1] + d[1] * x + d[0] * z];
export const PIERS = [[-7.25, -6.15, 17.12, 0.30, 14.4], [-5.65, -4.90, 17.36, 0.52, 14.9], [-4.15, -3.35, 17.14, 0.16, 14.1], [-2.80, -1.95, 17.48, 0.58, 14.6], [-0.95, -0.25, 17.20, 0.24, 15.0], [0.25, 1.15, 17.55, 0.50, 14.3], [1.95, 2.70, 17.18, 0.18, 14.8], [3.30, 4.15, 17.44, 0.60, 14.4], [5.75, 7.25, 17.30, 0.42, 14.5]];
export const FALLS = PIERS.slice(1).map((p, i) => { const a = PIERS[i][1] + 0.03, b = p[0] - 0.03, u = at(a, 0, 0.02), v = at(b, 0, 0.02); return { a: [u[0], u[2]], b: [v[0], v[2]], top: LIP, foot: BASIN, out: [-d[1] * 0.42, d[0] * 0.42], much: b - a > 0.56 ? 0.95 : 0.8 }; });
