// Piers 26, 28 and 38 south of the Ferry Building, in the Mission style, with the low annexes beside Piers 24 and 26 and two blocks of offices behind older fronts.
// x runs along a front from the left as seen from the street, z towards the street, heights above the sea. Skylines, eaves, depths and roofs after the laser survey of 2023; openings after photographs of 2019 (Pier 26) and 2012 (Pier 28); Pier 38 after the text of the Port's nomination and the survey, no photograph was found.
import { layOf } from './piers.plan.js';

// A skyline from its left half: [distance from the middle, height] from the outside inwards; `left`, `right`: how far the building reaches.
const both = (m, left, right, P) => [...P.map(([t, y]) => [m - Math.min(t, left), y]), ...P.slice(0, -1).reverse().map(([t, y]) => [m + Math.min(t, right), y])];
const curve = (n, f) => Array.from({ length: n + 1 }, (_, i) => f(i / n));
const bell = (w, y, h, n) => curve(n, t => [w * (1 - t), y + h * (1 - Math.cos(Math.PI * t)) / 2]), hump = (w, y, h, n) => { const R = (w * w + h * h) / (2 * h); return curve(n, t => { const x = w * (1 - t); return [x, y + h - R + Math.sqrt(R * R - x * x)]; }); };

export const MISSION = {
  26: {
    a: [2803.4, 1352], b: [2813.84, 1400.05], g: 3.85, from: 0, to: 49.2, mid: 25.2, deep: 6.4, roof: 14.7, col: 0xe3dfd5, trim: 0x968a7b, dark: 0x3b3431,
    wing: [[25.2, 16.37], [22.6, 16.37], [22.6, 15.97], [17.6, 15.97], [17.6, 16.29], [14.7, 16.29], [14.7, 15.95], [9.75, 15.95], [9.75, 16.36], [8.75, 16.36], [8.75, 16.62], [8.4, 16.72], [8.18, 17.0], [8.06, 17.4], [8.02, 17.9], [8, 18.3]],
    peak: [[8, 19.08], [6.65, 19.08], [6.65, 19.47], [5.5, 19.47], [5.5, 19.82], [4.5, 19.82], ...bell(4.5, 19.82, 1.18, 9).slice(1)], half: 8, out: 0, wall: 14.9, rise: 16.3, rim: [0.2, 0.03],
    great: { r: 5.7, spring: 9.8, kind: 'hall' }, arches: { r: 2.8, spring: 8.4, sill: 4.86, at: [[4.8, 'pass'], [12.65, 'window'], [37.75, 'window'], [45.4, 'window']] }, doors: 7.5,
    eaves: { at: [[0.1, 17.2, 'hip', 'hip'], [32.9, 49.3, 'hip', 'hip']], top: 14.1, edge: 13.25, out: 1.5, on: 'iron', step: 2.1, frieze: [12.02, 13.02] }, words: [['PIER 26', 25.2, 17.15, 0.92], ['PIER 24', 4.9, 11.35, 0.38]], mast: [20.9, 27.5, 'us'],
    over: [[2871, 1356]], year: '1912–1913', text: 'In the Mission style, with roofs of clay tiles; the Bay Bridge has passed over it since 1936',
  },
  28: {
    a: [2829.1, 1466.9], b: [2836.7, 1502.9], g: 3.97, from: 1.5, to: 36.5, mid: 19, deep: 5.2, roof: 12.15, col: 0xdad9d3, trim: 0xa39a8d, dark: 0x66574c,
    wing: [[17.5, 13.68], [15.5, 13.68], [15.5, 13.33], [9.5, 13.33], [9.5, 13.71], [7, 13.71]], peak: [[7, 14.07], [5.45, 14.07], [5.1, 14.14], [4.75, 14.34], [4.5, 14.62], [4.35, 14.95], [4, 14.95], ...hump(4, 15.22, 1.3, 9)], half: 7, out: 0.5, wall: 12.85, rise: 12.95, rim: [0.3, 0.13], flank: [[0, 12.4], [1.3, 12.5], [2.4, 12.8], [3.1, 13.2], [3.1, 13.68], [9, 13.68]],
    great: { r: 3.7, spring: 8.4, kind: 'yard' }, arches: { r: 2.45, spring: 7.7, sill: 4.98, at: [[7.1, 'gate'], [30.9, 'window']] }, doors: 5,
    eaves: { at: [[1.5, 12, 'corner', 'hip'], [26, 36.5, 'hip', 'corner']], top: 12.2, edge: 11.42, out: 1.5, on: 'wood', pairs: true, step: 2.6, frieze: null }, words: [['PIER 28', 19, 12.42, 0.74]], mast: [16.45, 21.9, 0xe8e6e0],
    over: [[2883, 1474]], year: '1912–1913', text: 'In the Mission style, like Pier 26',
  },
};
export const skies = p => ({ all: both(p.mid, p.mid - p.from, p.to - p.mid, [...p.wing, ...p.peak]), left: p.wing.map(([t, y]) => [p.mid - Math.min(t, p.mid - p.from), y]), right: p.wing.slice().reverse().map(([t, y]) => [p.mid + Math.min(t, p.to - p.mid), y]), peak: both(p.mid, 99, 99, p.peak) });

// Pier 38: a gabled pavilion between two wings of two storeys; the wings follow the bend of the seawall. lines: [from, to, bays, depth, what fills them].
export const P38 = {
  g: 3.45, col: 0xddd6c5, sash: 0x46504a, tile: 0x7a4334, top: 12.35, roof: 13, pavilion: { a: [2794.95, 2078.54], b: [2793.7, 2093.3], eave: 15.4, ridge: 18.2, deep: 13, r: 4.5, spring: 8.5, mast: 25.2 },
  lines: [[[2796.4, 2061.6], [2794.95, 2078.54], 3, 13, 'www'], [[2794.7, 2093.4], [2794.2, 2103.3], 2, 13.2, 'ww'], [[2794.2, 2103.3], [2798.3, 2157.6], 8, 11.3, 'wwrwwdwz']],
  over: [[3054, 2064]], year: '1934–1936', text: 'A new front for a pier of 1908 and 1909',
};

// The annexes: loading docks under long canopies. v: wall before the line of the map at its left and right end; mon: raised roof with windows [x0, x1, z0, z1].
export const ANNEX = {
  24: { a: [2779.4, 1295.1], b: [2803.4, 1350.7], v: [1, 1], bays: 10, deep: 42.9, ring: null, g: 3.75, top: 10.8, roof: 10.4, mon: [1.5, 51, -25, -15.6], monTop: [12.95, 13.35], name: 'Pier 24', over: [[2811, 1316]], year: '1935–1936', text: 'Loading docks under a long canopy; a gallery of photographs opened here in 2010' },
  26: { a: [2816.4, 1412.7], b: [2827.7, 1466.6], v: [-0.5, -1], bays: 9, deep: 43, ring: [[55.1, 0], [55.3, -11.4], [52, -23], [51.9, -43.2], [-12.2, -43], [-9.6, -22.2], [-5.4, -16.1], [-2.4, -8.3], [-0.2, -1.8]], g: 3.85, top: 10.7, roof: 10.25, mon: [1.5, 47, -27, -17.2], monTop: [12.95, 13.3], name: 'Pier 26 Annex', over: [[2842, 1432]], year: '1928–1930', text: 'Loading docks under a long canopy' },
};

// Offices behind the fronts of Pier 3 and Pier 1½.
export const BLOCKS = {
  3: { ring: [[2105, 393], [2122, 380.5], [2142.1, 407.9], [2121.7, 422.8]], g: 3.62, roof: 13.8, col: 0xd6d2c6, boxes: [[2119, 396, 3.2, 2.4, 15.9], [2128, 408, 4.6, 3, 16.8]], name: 'Pier 3', over: [], year: '1917–1918', text: 'Offices behind the old front' },
  1.5: { ring: [[2114.4, 432.5], [2118.2, 429.9], [2125.6, 440.2], [2133.7, 440.5], [2154, 425.5], [2166.3, 442.1], [2143.7, 465.1], [2140.6, 467.8]], g: 3.27, roof: 13.7, col: 0xd9d6cc, boxes: [[2146, 441, 3.4, 2.4, 15.2], [2134, 451, 2.6, 2.6, 14.9]], name: 'Pier 1½', over: [[2140.3, 451.5]], year: '1917–1918', text: 'Offices behind the old front' },
};
export { layOf };
