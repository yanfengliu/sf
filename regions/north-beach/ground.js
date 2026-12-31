// Ground laid out by hand in North Beach, Chinatown and downtown: squares, terraces, steps. Places in metres, x east, z south; heights above the sea. Format: regions/README.md.
import { FENCE, FLIGHTS, LANDINGS, ROUND, aslant, hill, world } from './filbert-plan.js';
import * as union from './union-plan.js';
import * as stockton from './stockton-plan.js';
import * as ellis from './subway/ellis-ground.js';
import * as geary from './subway/geary-ground.js';
import * as china from './subway/china-ground.js';
import { GROUND as pier39 } from './pier39-plan.js';
import * as harry from './harry-plan.js';
import { areas as tunnel } from './tunnel-plan.js';
import { areas as nobHill, drops as nobDrops } from './nob-plan.js';
import { areas as portsmouth, drops as portsmouthDrops, steps as portsmouthSteps } from './portsmouth-plan.js';
import * as coit from '../../src/world/assets/hill/ground.js'; // the top of Telegraph Hill round Coit Tower
import { yards as playground } from './playground-plan.js';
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

// The Embarcadero: raised strips under the palms that the city's map lacks, from Kearny Street to Broadway, as the laser scan shows them: one edge, the other edge, from north to south
const PALMS = [
  [[[1228.7, -558.9], [1259.3, -539.9], [1284.3, -523.8], [1289.2, -520.3], [1294.3, -517.3], [1308.7, -507.1], [1318.2, -499.7], [1331.6, -488.5], [1393.9, -432.5]], [[1227.6, -557.1], [1278.4, -525.2], [1302.2, -507.6], [1315.6, -496.6], [1355.3, -461.3], [1360.2, -457.8], [1365.6, -454.8], [1370.5, -451.3], [1392.9, -431.3]]],
  [[[1544.4, -307], [1548.7, -302.7], [1553.7, -296.3]], [[1542.2, -304.3], [1550.9, -294.2]]],
  [[[1564.3, -278.1], [1593.9, -237.7], [1603, -229.6], [1609.8, -220.4], [1612.1, -214.6], [1615.6, -209.8], [1620.3, -205.8], [1635.5, -184.7]], [[1562.9, -277], [1592.3, -236.5], [1606.4, -217.9], [1609.7, -212.9], [1614.2, -208.8], [1619.8, -198], [1631.7, -181.9]]],
  [[[1650, -164.4], [1653.7, -159.7], [1663.7, -145.3], [1681.4, -121.3], [1687.6, -112.2], [1766.7, -2], [1768.9, 3.7], [1772.4, 8.6], [1777, 12.8], [1780.7, 17.6], [1786.1, 26]], [[1646.4, -161.8], [1708.4, -75.7], [1715.1, -66], [1722.3, -56.4], [1725.6, -51.4], [1735.7, -37.6], [1745.5, -23.5], [1756.2, -9.1], [1766.1, 5.3], [1770.7, 9.6], [1772.9, 15.3], [1782, 28.5]]],
  [[[1825, 100.6], [1831.6, 110.6], [1852.2, 139.8], [1879.4, 179.3], [1882.5, 183.1], [1885.8, 188.1], [1896.2, 202], [1914, 227.3]], [[1821.8, 102.5], [1860.2, 156.2], [1866.7, 166], [1878.8, 186], [1882.3, 190.9], [1886.5, 195.1], [1890.6, 198.6], [1894.8, 203], [1912.8, 228.2]]],
  [[[1934.7, 255.6], [1948.5, 275.2], [1951.3, 280.5], [1962.3, 294.7], [2021.1, 376.7]], [[1931.6, 257.8], [1945.8, 277.1], [1953.2, 286.6], [1956.1, 291.9], [1959.8, 296.4], [2019.2, 379]]],
  [[[1458.5, -388.5], [1468.3, -380.2], [1475.5, -376.3], [1484.5, -368.4], [1503, -351.6], [1519.9, -335.4]], [[1457.6, -387.3], [1466, -377.6], [1474.9, -369.6], [1486.7, -358.8], [1504.6, -342.9], [1517.4, -331.5]]],
  [[[1639.2, -178.9], [1640.1, -178.6], [1643.2, -174.6], [1644.1, -172.9], [1643.2, -171], [1641.7, -169.1]], [[1639, -178.5], [1641, -174], [1640.3, -172], [1640.5, -170.6]]],
];
// South of Broadway the map draws the middle of the street too narrow or too wide, so here the tops have measured heights, spread evenly from the first end to the last
const TOPS = [
  [[[2028.9, 387.6], [2083.8, 464.7]], [[2026.6, 389.4], [2043.7, 413.4], [2069.4, 451.6], [2075.8, 460.5], [2081.6, 466.3]], [3.45, 3.41, 3.44, 3.55, 3.6, 3.6]],
  [[[2035.1, 376.8], [2092.1, 454.5], [2096.5, 461], [2106.1, 473.6], [2122.1, 495.6]], [[2031.6, 379.4], [2041.6, 392.4], [2057.5, 415.2], [2062.6, 420.6], [2090, 460.7], [2099.2, 472.9], [2110.4, 487], [2117.5, 497.5]], [3.33, 3.32, 3.34, 3.39, 3.42, 3.28]],
  [[[2133.4, 538.1], [2136.2, 539.6], [2146.4, 553.7], [2154.2, 563.5], [2166.3, 578.8], [2176.9, 593.9]], [[2131.2, 538.9], [2131.1, 541.9], [2138.2, 551.7], [2143.1, 559.3], [2154.4, 576.2], [2158.7, 582.5], [2170.1, 598.9], [2174.5, 596.6]], [3.23, 3.28, 3.32, 3.36, 3.3]],
  [[[2334, 774.6], [2376.7, 823.6], [2380.3, 828.4]], [[2331.8, 776.5], [2346.6, 792.8], [2375.3, 826.2], [2378.7, 829.6]], [3.66, 3.62, 3.55, 3.45, 3.33]],
  [[[2396.7, 861.4], [2419.2, 886.9], [2465, 934.3], [2486.7, 957.8]], [[2395.1, 862.8], [2410.1, 880.2], [2425.1, 896.4], [2457.8, 930.1], [2478.7, 953.1], [2485.5, 958.9]], [3.15, 3.25, 3.42, 3.46, 3.42, 3.51]],
  [[[2400.1, 850.9], [2428.1, 882.3], [2499.5, 956.5], [2511, 969]], [[2398.4, 852.6], [2420.9, 878], [2494.2, 954.6], [2509.2, 972.1]], [3.04, 3.07, 3.22, 3.22, 3.25, 3.31]],
  [[[2526.6, 995.4], [2534.9, 1007.7], [2546.1, 1030.4]], [[2524.8, 996.6], [2532.8, 1009], [2544.1, 1031.5]], [3.26, 3.28, 3.31]],
];
const point = (l, t) => { const d = l.slice(1).map((p, i) => Math.hypot(p[0] - l[i][0], p[1] - l[i][1])); let s = t * d.reduce((a, b) => a + b), i = 0; while (i + 1 < d.length && s > d[i]) s -= d[i++]; return [0, 1].map(k => l[i][k] + (l[i + 1][k] - l[i][k]) * s / d[i]); };
const between = (a, b) => [...a, ...[...b].reverse()], level = (a, b, h) => h.flatMap((y, i) => [a, b].map(l => [...point(l, i / (h.length - 1)), y])); // the same height on both edges
const STRIP = { name: 'Embarcadero, strip of the palms', pave: { stone: 'concrete', colour: '#97928a', size: [1.52, 1.52] }, edge: { stone: 'granite' } };

// Embarcadero Plaza towards the street, on both sides of its opening (laser points; photograph c196165251 of 2026): sidewalk to its true curb, a grass bank 0.4 m higher, the walk another 0.6 m up with joints aslant, and the
// inner palms in round sandy beds at its edge, which cut into the bank. All lines from north to south: curb, inner side of the sidewalk, foot of the bank, edge of the walk, its far side; heights of bank and walk spread evenly
const SLABS = { stone: 'concrete', colour: '#958f84', size: [1.52, 1.52] }, WALK = { stone: 'concrete', colour: '#928a7d', size: [1.9, 1.9], turn: 9 }, WALL = { stone: 'concrete', colour: '#969085', size: 0 }, SAND = { stone: 'sand', colour: '#968566' };
const PLAZA = [
  { curb: [[2155.3, 596.5], [2161.8, 607.3], [2170.5, 623.6], [2179.5, 640.9], [2187.1, 658.6], [2199.5, 682.5], [2207.8, 694.7], [2215, 706.5]], inner: [[2153.4, 604], [2157.5, 610.7], [2166.2, 626.4], [2171.1, 637.2], [2183.8, 665.5], [2193.7, 683.3], [2202.4, 698], [2208.5, 707.1]],
    y: [[2156, 598.5, 2.79], [2161, 608.2, 2.8], [2178.6, 641.4, 2.71], [2186.2, 659, 2.68], [2198.6, 683, 2.72], [2213.6, 706.3, 2.87], [2158, 609.7, 2.92], [2166.9, 626, 2.81], [2171.9, 636.8, 2.75], [2184.5, 665, 2.7], [2194.4, 682.8, 2.75], [2203.1, 697.5, 2.82], [2210.5, 708.8, 2.94]],
    foot: [[2157.3, 611.5], [2166.2, 626.4], [2171.1, 637.2], [2183.8, 665.5], [2193.7, 683.3], [2202.4, 698], [2211.2, 711.3]], bank: [3.41, 3.22, 3.07, 3.1, 3.25, 3.42], walk: [3.75, 3.81, 3.72, 3.7, 3.84, 3.93],
    edge: [[2157.6, 620.2], [2160.9, 625.8], [2167.5, 639], [2181.7, 669.5], [2190.9, 687], [2197.9, 698.6], [2207.6, 713.3]], back: [[2153.9, 622.1], [2157.2, 627.7], [2163.7, 640.8], [2177.9, 671.4], [2187.3, 689.1], [2194.3, 700.8], [2204, 715.5]],
    out: [[2168.2, 622.2], [2172.6, 630.5], [2176.5, 638.8], [2179.8, 646.9], [2183.7, 655.1], [2187.9, 663.7], [2192.1, 671.3], [2196.3, 679], [2200.1, 687.3], [2205, 694.3]], palms: [[2164.4, 634], [2168.7, 642.4], [2172.1, 650.6], [2175.8, 658.6], [2179.9, 667.1], [2184.3, 675.5], [2188.1, 683.8], [2192.9, 691.4], [2197.8, 699], [2202.3, 705.3]] },
  { curb: [[2262.9, 758.6], [2282.2, 772.8], [2289.1, 778.5], [2293.9, 780.6], [2300.4, 785.2], [2305.5, 789.7]], inner: [[2258.4, 761.6], [2261.2, 764.1], [2290, 785.4], [2301.1, 793.6]],
    y: [[2262.2, 761.5, 3.07], [2275, 769.4, 3.18], [2288.8, 779.4, 3.34], [2300, 786.2, 3.49], [2304, 790, 3.54], [2275, 773.4, 3.22], [2290.4, 784.7, 3.42], [2300.6, 792.2, 3.58]],
    foot: [[2230.9, 735], [2239.4, 744.2], [2252.5, 756.8], [2261.2, 764.1], [2290, 785.4], [2301.1, 793.6]], bank: [3.26, 3.32, 3.45, 3.6, 3.77, 3.93], walk: [3.88, 3.97, 4.08, 4.22, 4.36, 4.5],
    edge: [[2226.5, 737.2], [2233.7, 744.5], [2244.6, 754.6], [2252.7, 761], [2268.7, 774.1], [2279.1, 781.8], [2290.2, 790], [2298, 796.8]], back: [[2224.5, 739.6], [2231.6, 747], [2242.5, 757.1], [2250.5, 763.6], [2266.4, 777], [2276.7, 784.9], [2287.6, 793.6], [2295.2, 800.2]],
    out: [[2270.5, 765.6], [2277.2, 771.2], [2285, 777.3], [2291.7, 781.4]], palms: [[2231.9, 743.5], [2237.3, 748.6], [2244.1, 755.3], [2250.2, 761.4], [2258.1, 766.8], [2265.5, 772.7], [2272.2, 778.3], [2280, 783.4], [2287.1, 788.7]] },
];
const round = ([x, z], r) => Array.from({ length: 24 }, (_, i) => [x + r * Math.cos(i * Math.PI / 12), z + r * Math.sin(i * Math.PI / 12)]), square = ([x, z], r, a) => [[-r, -r], [r, -r], [r, r], [-r, r]].map(([u, v]) => [x + u * Math.cos(a) - v * Math.sin(a), z + u * Math.sin(a) + v * Math.cos(a)]);
const plaza = PLAZA.flatMap(({ curb, inner, y, foot, bank, edge, back, walk, out, palms }, i) => { const over = level(edge, back, walk); return [
  { name: 'Embarcadero Plaza, sidewalk', ring: between(curb, inner), y, pave: SLABS, edge: { stone: 'granite' } },
  ...out.map(p => ({ name: 'Embarcadero Plaza, bed in the sidewalk', ring: square(p, 1.1, i ? 0.64 : 1.09), pave: SAND })),
  { name: 'Embarcadero Plaza, grass bank', ring: between(foot, edge), y: level(foot, edge, bank), pave: 'lawn', edge: WALL },
  { name: 'Embarcadero Plaza, walk', ring: between(edge, back), y: over, pave: WALK, edge: WALL },
  ...palms.map(p => ({ name: 'Embarcadero Plaza, sandy bed', ring: round(p, 1.25), clip: true, y: over, pave: SAND, edge: WALL })),
]; });

// The lower Filbert Steps (filbert-plan.js): the cliff where the map lets the road climb it, the road's dead end with its walks, the landings and the flights. What one sees of the open stairs is built in filbert.js;
// here lies only a flight as narrow as their beam right under the treads, so that feet find them; the walls of the entry in famous.js keep a walker in the middle. Everything a hand lower than the plants and planks that cover it.
const lay = l => l.map(p => world(...p)), arc = ({ at: [x, z] }, r, a0, a1, n) => Array.from({ length: n + 1 }, (_, i) => { const a = (a0 + (a1 - a0) * i / n) * Math.PI / 180; return [x + r * Math.cos(a), z + r * Math.sin(a)]; }); // angles from east over south
const PLASTER = { stone: 'concrete', colour: '#9c9ea6', size: 0 }, FLOOR = { stone: 'concrete', colour: '#8b8882', size: 0 }, UNDER = { stone: 'concrete', colour: '#71675e', size: 0 }, PAVERS = { stone: 'brick', colour: '#7b6a61', other: '#68584f', share: 0.35, bond: 'running', turn: G + 90 }, PLANKS = { stone: 'wood', colour: '#6f665a', turn: G };
const flight = (k, o) => { const f = FLIGHTS[k], l = f.n * f.tread, q = o.under ? 0.045 : 0, y = o.under ? 0.008 : 0, r = o.right ?? 0, at = s => world(f.at[0] + f.to[0] * s - f.to[1] * r, f.at[1] + f.to[1] * s + f.to[0] * r); return { line: [at(q), at(q + l)], wide: o.under ? 0.28 : f.wide + 0.04, foot: f.foot - y, head: f.head - y, n: f.n, stone: 'concrete', ...(o.under ? { colour: o.colour ?? UNDER.colour } : { colour: '#8b8882' }), ...(o.wood ? { stone: 'wood', colour: undefined, wide: f.wide } : {}) }; };
const CLIFF = [-14.3, -12.2, -10.2, -8.4, -7, -5.7, -4.5, -3.3, -2, -0.4, 1.8, 4.4].flatMap(x => [-18.1, -16.6, -15.1, -13.2, -11.2, -9.2, -7.2, -5.2, -3.4, -1.6, 0.2, 2, 3.8, 6.6].map(z => [x, z])).filter(([x, z]) => z > -8 || x < 0 || x === 1.8 && z > -13).map(([x, z]) => [...world(x, z), +(x > -1 && z < -7 ? hill(x, z) - 0.2 : x < -14 ? hill(x, z) - 0.45 : z < -18 || z > 6 ? Math.min(hill(x - 0.8, z), hill(x, z), hill(x + 0.8, z)) - 0.45 : Math.min(...[-0.8, 0, 0.8].flatMap(a => [-0.8, 0, 0.8].map(b => hill(x + a, z + b)))) - 0.35).toFixed(2)]); // along the lower edge of its shape, so that nothing comes through the plants
const filbert = {
  areas: [
    { name: 'Filbert Steps, cliff', ring: lay([[-14.3, -18.1], [-1.1, -18.1], ...FENCE, ...arc(ROUND, 1.47, -75, -180, 7), [4.48, -2.8], [4.48, 3.25], [1.24, 3.45], [1.1, 6.6], [-14.3, 6.6]]), y: CLIFF, pave: { stone: 'soil', colour: '#3b3626' }, edge: { stone: 'soil', colour: '#3b3626' } },
    { name: 'Filbert Street, end of the road', ring: lay([[4.65, -11.0], ...FENCE.slice(1), ...arc(ROUND, 1.47, -75, 0, 5), [7.47, -0.3], [13, -0.3], [13, -11.0]]), y: [[13, -10.6, 5.98], [13, -8, 5.985], [13, -5.7, 5.95], [13, -3, 5.94], [13, -0.6, 5.955], [9, -8, 5.99], [9, -2, 5.95], [4.6, -10.5, 6.08], [4.6, -8, 6.04], [6.3, -4.6, 5.98], [7.4, -1.5, 5.97]].map(([x, z, h]) => [...world(x, z), h]) },
    { name: 'Filbert Street, north walk', ring: lay([[-1.1, -15.05], [13, -15.05], [13, -10.62], [4.65, -10.62], [4.65, -11.35], [-1.1, -12.75]]), y: [[13, -10.7, 6.135], [13, -14.9, 6.21], [-1, -14, 6.26]].map(([x, z, h]) => [...world(x, z), h]), pave: { stone: 'concrete', turn: G }, edge: { stone: 'concrete', colour: '#a19d94', size: [1.5, 9] } },
    { name: 'Filbert Street, brick walk', ring: lay([[13, -1.4], [28.4, -1.4], [28.4, 4.2], [13, 4.2]]), only: 'walk', pave: PAVERS },
    { name: 'Filbert Street, brick court', ring: lay([[5.985, -0.39], [7.47, -0.39], [7.47, -0.6], [13, -0.6], [13, 3.88], [6.9, 3.88], [6.88, 3.1], [5.985, 3.15]]), y: [[13, -0.6, 6.115], [13, 3.4, 6.19], [6, 1.4, 6.09]].map(([x, z, h]) => [...world(x, z), h]), pave: PAVERS, edge: { stone: 'concrete', colour: '#a19d94', size: [1.5, 9] } },
    { name: 'Filbert Steps, under the first flights', ring: lay([[4.48, -2.85], [7.47, -2.85], [7.47, -0.39], [5.985, -0.39], [5.985, 0.75], [4.48, 0.75]]), y: 5.9, pave: FLOOR, edge: PLASTER },
    { name: 'Filbert Steps, first landing', ring: lay([...arc(ROUND, 1.47, 0, -180, 12)]), y: 7.622, pave: FLOOR, edge: PLASTER },
    { name: 'Filbert Steps, second landing', ring: lay([[4.48, 0.75], [5.985, 0.75], [5.985, 3.14], [4.48, 3.24]]), y: 10.022, pave: FLOOR, edge: PLASTER },
    ...Object.entries({ mid: [[2.84, 1.96], [2.84, 2.24], [1.58, 2.24], [1.58, 1.96]], turn: [[-2.76, 1.9], [-3.35, 1.5], aslant(-1.6, 0.2), aslant(-1.6, -0.14), [-4.26, 1.75], [-4.26, 2.5], [-2.76, 2.5]], half: [[2.95, -0.11], [4.31, -0.11], [4.31, 0.17], [2.95, 0.17]].map(p => aslant(...p)), top: [aslant(8.9, 0.2), [-8.9, -9.03], [-9.92, -9.03], [-9.92, -8.41], aslant(8.9, -0.14)] }).map(([k, ring]) => ({ name: `Filbert Steps, landing ${k}`, ring: lay(ring), y: LANDINGS[k].y - 0.008, pave: UNDER, edge: UNDER })),
    { name: 'Filbert Steps, old landing', ring: lay([[-12.0, -9.6], [-12.95, -9.6], [-12.95, -8.2], [-12.0, -8.2]]), y: 23.992, pave: PLANKS, edge: UNDER },
    { name: 'Filbert Steps, boardwalk', ring: lay([[-18.95, -9.45], [-23.4, -9.25], [-23.4, -8.25], [-18.95, -8.4]]), y: [[-18.95, -9, 27.99], [-23.4, -9, 28.17], [-20, -8.3, 28.035]].map(([x, z, h]) => [...world(x, z), h]), pave: PLANKS, edge: UNDER },
  ],
  steps: [flight('a', {}), flight('b', {}), ...['c1', 'c2'].map(k => flight(k, { under: true, colour: '#37332d' })), ...['d1', 'd2'].map(k => flight(k, { under: true, right: 0.055 })), ...['w1', 'w2'].map(k => flight(k, { wood: true }))],
  drop: [{ ring: lay([[-13.5, -11], [12, -11], [12, 4.5], [-13.5, 4.5], [-13.5, -7.4], [-24, -7.4], [-24, -10], [-13.5, -10]]), what: ['steps', 'paths'] }],
};

export default {
  areas: [
    ...union.areas,
    ...geary.areas,
    ...ellis.areas,
    ...stockton.areas,
    ...china.areas,
    ...pier39.areas,
    ...filbert.areas,
    ...[[[416.15, 9.28], [512.1, 8.67], 0.43], [[546.7, 8.45], [644.8, 8.19], 0.49]].map(([a, b, half]) => ({ name: 'Columbus Avenue, median', ring: oval(a, b, half), pave: cobbles })),
    ...PALMS.map(([a, b]) => ({ ...STRIP, ring: between(a, b), up: 0.18 })),
    ...TOPS.map(([a, b, h]) => ({ ...STRIP, ring: between(a, b), y: level(a, b, h) })),
    { ...STRIP, ring: [[1525.7, -310.4], [1526.9, -310.8], [1530.3, -306.9], [1530.2, -304.9], [1528.9, -304.2], [1525.3, -308.5]], y: 3.7 }, // a single palm at Bay Street
    ...plaza,
    ...harry.areas,
    ...tunnel, ...nobHill, ...portsmouth, ...coit.areas,
    { name: 'Embarcadero, sidewalk at Drumm Street', ring: [[2112, 543.6], [2115.7, 542.5], [2119.8, 545.5], [2124.5, 552.3], [2128.8, 558.8], [2133.4, 565], [2138, 571.9], [2142.6, 578.8], [2140.8, 579.2], [2131, 570.7], [2122, 563], [2116.5, 556.5], [2112.5, 549.5]], y: [[2114.5, 544.5, 2.88], [2120, 547.2, 2.85], [2128, 559.4, 2.86], [2113.5, 550, 2.92], [2119, 557.5, 3.02], [2124, 563.5, 3.04], [2128, 565, 2.95], [2134.5, 571.5, 3], [2141, 579, 3.05]], pave: SLABS, edge: { stone: 'granite' } },
    { name: 'Dragon Gate, brick roadway', ring: [[-1.97, -20], [2.7, -20], [2.7, 2.1], [2.8, 2.9], [-2.1, 2.9], [-1.97, 2]].map(([x, z]) => gate(x, z)), pave: { stone: 'brick', colour: '#594f51', other: '#655a5c', share: 0.4, bond: 'running', turn: G + 90 } },
    { name: "Old St. Mary's, forecourt", ring: ring([[-18.4, 18.45], [-6.95, 18.45], [-6.95, 23], [-10.9, 22.7], [-11.5, 23.6], [-10.9, 24.7], [-9.7, 25.5], [-17.4, 25.4], [-18.5, 24.2]]), pave: { stone: 'concrete', colour: '#a19b90', size: [1.52, 1.52], turn: G, from: church(-18.4, 18.45) } },
    { name: "Old St. Mary's, bed left of the steps", ring: ring([[-10.9, 22.7], [-6.98, 22.3], [-6.98, 25.45], [-9.7, 25.45], [-10.9, 24.7], [-11.5, 23.6]]), y: at3([[-11.3, 23.5, 29.55], [-9, 22.6, 29.3], [-7, 22.6, 29], [-7, 25.3, 28.75], [-9.6, 25.3, 28.98]]), pave: 'mulch' },
    { name: "Old St. Mary's, bed right of the steps", ring: ring([[-2.85, 22.2], [0.2, 22.2], [0.2, 25.1], [-2.85, 25.1]]), y: 27.95, pave: 'mulch' },
    ...[-1, 1].map(s => ({ name: 'Dragon Gate, sidewalk', ring: platform(s), y: 23.93, pave: { stone: 'concrete', size: [1.4, 1.4], turn: G } })),
  ],
  drop: [...nobDrops, ...portsmouthDrops, ...filbert.drop, ...union.drop, ...stockton.drops, ...china.drops, ...pier39.drop, ...harry.drop, ...coit.drop, { ring: [[-8, -9], [8, -9], [8, 2.9], [-8, 2.9]].map(([x, z]) => gate(x, z)), what: ['paint'] }], // no red curbs under the gate
  yards: playground,
  walls: [...harry.walls, ...coit.walls,
    { line: ring([[-6.98, 25.45], [-9.7, 25.45], [-10.9, 24.7], [-11.5, 23.6], [-10.9, 22.7], [-10.4, 22.65]]), top: { over: 0.16 }, thick: 0.18, pave: { stone: 'concrete', colour: '#a8a297', size: 0 } },
    { line: ring([[-2.85, 25.1], [0.2, 25.1], [0.2, 23.6]]), top: 28.48, thick: 0.25, pave: { stone: 'concrete', colour: '#a8a297', size: 0 } },
  ],
  steps: [
    ...filbert.steps,
    ...pier39.steps,
    ...harry.steps,
    ...coit.steps,
    ...portsmouthSteps,
    ...[-1, 1].map(s => ({ line: [gate(s > 0 ? 4.4 : -4.24, 1.95), gate(s > 0 ? 4.4 : -4.24, 0.85)], wide: s > 0 ? 4.1 : 4.42, foot: 23.42, head: 23.93, n: 3, stone: 'concrete' })),
    { line: [church(-4.95, 26.25), church(-4.95, 22.95)], wide: 3.5, foot: 28.12, head: 30.29, n: 13, stone: 'concrete', colour: '#aba598', cheeks: true },
    { line: [church(1.65, 23.7), church(1.65, 19.22)], wide: 2.3, foot: 27.93, head: 30.4, n: 15, stone: 'concrete', colour: '#aba598', cheeks: true },
  ],
};
