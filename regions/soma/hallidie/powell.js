// The end of Powell Street between Ellis and Market Street: a brick street without cars, two cable car tracks and the turntable. Tracks, turntable and chains from the open map (ODbL), heights from the laser scan of 2023, paving from the photographs named in ../notes.md.
import { skin } from './plan.js';

// t runs down the street from Ellis Street, s away from the middle of the two tracks to the east.
const B = [1040.25, 1777.35]; export const D = [0.162, 0.9868], HEAD = Math.atan2(D[0], -D[1]) * 180 / Math.PI + 180, at = (t, s) => [B[0] + D[0] * t + D[1] * s, B[1] + D[1] * t - D[0] * s];
export const TABLE = { at: [1054.15, 1855.85], r: 4.5, y: 11.68 }, GAUGE = 1.067;
const H = [[4, 12.7, 12.58, 12.53, 12.7], [19, 12.44, 12.34, 12.33, 12.47], [34, 12.24, 12.16, 12.15, 12.28], [49, 12.1, 11.99, 11.95, 12.11], [64, 11.88, 11.8, 11.77, 11.91], [76, 11.7, 11.66, 11.64, 11.79], [86, 11.68, 11.6, 11.62, 11.68], [95, 11.56, 11.51, 11.54, 11.57]];
export const PLACES = [...H.flatMap(([t, ...y]) => [-8.5, -3, 3, 10.5].map((s, i) => [...at(t, s), y[i]])), ...[[86, 18, 11.73], [95, 18, 11.57], [84, 26, 11.74], [90, 26, 11.64], [83, 32, 11.69]].map(([t, s, y]) => [...at(t, s), y])];
let kept = null; export const height = (x, z) => (kept ??= skin(PLACES))(x, z);

export const TRACKS = [[[1038.8, 1777.6], [1046, 1822.3], [1050.1, 1847.7], [1050.5, 1849.2], [1051.1, 1850.5], [1051.9, 1851.7]], [[1041.7, 1777.1], [1051.5, 1836.8], [1053.45, 1851.6]]];
const ring = (r, a0, a1, n) => Array.from({ length: n + 1 }, (_, i) => { const a = (a0 + (a1 - a0) * i / n) * Math.PI / 180; return [TABLE.at[0] + r * Math.cos(a), TABLE.at[1] + r * Math.sin(a)]; });
export const CHAINS = [[[1041.7, 1824.3], [1042.6, 1829.7], [1044.8, 1829.3], [1049.18, 1856.3], ...ring(5.1, 170, -75, 12)], [[1052.4, 1835.9], [1054.1, 1835.7], [1055.6, 1845.8], [1056.2, 1849.4], ...ring(6.8, -65, 62, 6)]];

const herring = { stone: 'brick', bond: 'herringbone', colour: '#7f5548', other: '#74493f', share: 0.4, vary: 0.4, grout: '#7c7067', turn: 45 }, across = { stone: 'brick', bond: 'running', colour: '#77503f', other: '#6a4537', share: 0.4, vary: 0.4, grout: '#6d6158', turn: HEAD + 90 }, setts = { stone: 'granite', bond: 'running', size: [0.2, 0.4], colour: '#7d7f7f', vary: 0.35, grout: '#565452', turn: HEAD };
const strip = (a, b, t0 = 2.6, t1 = 76) => [at(t0, a), at(t0, b), at(t1, b), at(t1, a)], disc = (r, n = 28) => ring(r, 0, 360 - 360 / n, n - 1), low = { stone: 'concrete', colour: '#948f85', size: 0 };
export const areas = [
  { name: 'Powell Street below Ellis', ring: [[1030.6, 1782.7], [1052.4, 1779.3], [1063.9, 1847.4], [1080.2, 1850.7], [1084.4, 1855], [1081.4, 1858.2], [1081.6, 1864.9], [1078.3, 1867.7], [1072, 1872.8], [1067.7, 1876.2], [1060, 1872], [1046, 1862.5], [1042.6, 1860.6], [1043.5, 1857.4], [1041.3, 1844.2]], y: PLACES, pave: herring, edge: low },
  { name: 'Flood Building, sidewalk', ring: [[1080.2, 1850.7], [1112.2, 1818.6], [1116.2, 1822.5], [1084.4, 1855]], pave: herring },
  { name: 'Powell Street, bands of setts', ring: strip(-4.7, 4.3), pave: setts }, { name: 'Powell Street, tracks', ring: strip(-3.05, 3.05), pave: across },
  { name: 'Turntable, ring of setts', ring: disc(5.7), pave: setts },
];
