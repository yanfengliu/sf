import { ENTRY, GARDEN, NOOK, PASS, PLACE, TRIANGLE, WEDGE, spot, world as lay } from './de-young.plan.js';

// Lawns and paving around the de Young Museum. Lines and widths: aerial picture of 2022; heights: laser ground of 2023; stones: photographs of 2013 and 2022 (notes.md). Axes of the house: u to the north-east, v towards the concourse.
const along = Math.round((90 - PLACE[2] * 180 / Math.PI) * 10) / 10, H = L => L.map(([u, v, y]) => { const p = spot(u, v, y); return [+p[0].toFixed(2), +p[2].toFixed(2), y]; });
const SAND = { stone: 'concrete', colour: '#9f9686', other: '#93968a', share: 0.4, vary: 0.4, size: [0.52, 1.3], joint: 0.008, grout: '#7a7264', bond: 'running', turn: along }, SMALL = { ...SAND, colour: '#8f9084', other: '#9c9484', size: [0.24, 0.8] };
const SLATE = { stone: 'concrete', colour: '#7c7f84', other: '#74777c', share: 0.5, vary: 0.25, size: [0.15, 0.3], joint: 0.006, grout: '#55575a', bond: 'running', turn: along }, bed = { stone: 'mulch', colour: '#4b3a2b' }, earth = { stone: 'soil', colour: '#5a4a38' };
const box = (u0, u1, v0, v1) => lay([[u0, v0], [u0, v1], [u1, v1], [u1, v0]]), STRIPE = 0.52, rows = (u0, u1, k0, k1) => { const out = []; for (let k = k0; k <= k1; k++) { const v = 41.6 + 2.8 * k; out.push({ name: 'de Young, stripe', pave: SAND, ring: box(u0, u1, v - STRIPE, v + STRIPE) }); } return out; };
const [px, pz] = [88.15, 41.95], arc = (r, a, b, n = 24) => Array.from({ length: n + 1 }, (_, i) => { const w = a + (b - a) * i / n; return [px + r * Math.cos(w), pz + r * Math.sin(w)]; }), PI = Math.PI;

export const deYoung = {
  areas: [
    // the forecourt: lawns with stripes of stone, the way in, the wide strip at the drive
    { name: 'de Young, west lawn', pave: 'lawn', ring: box(-57.6, 25, 39.9, 59) }, { name: 'de Young, east lawn', pave: 'lawn', ring: box(31.5, 73.2, 39.6, 57) },
    ...rows(-57.6, -42, 1, 6), ...rows(-4, 25, 0, 6), ...rows(31.5, 73.2, 0, 5),
    { name: 'de Young, grass in stone', pave: { stone: 'soil', colour: '#56632f', other: '#646a3a', share: 0.5, vary: 0.4, size: [0.8, 0.8], joint: 0.2, grout: '#8f887a', bond: 'stack', turn: along + 45 }, ring: box(-57.6, 15, 59, 62.9) },
    { name: 'de Young, forecourt', pave: SAND, ring: lay([[25, 39.8], [25, 56.2], [17.4, 56.9], [15, 59], [15, 62.9], [76.4, 62.9], [76.4, 39.6], [73.2, 39.6], [73.2, 57], [35.5, 57], [31.5, 55.4], [31.5, 39.8]]) },
    { name: 'de Young, west path', pave: SAND, ring: box(-62.2, -57.6, 39.9, 62.9) },
    { name: 'de Young, bed at the drive', pave: bed, ring: box(54, 70, 58.7, 63) },
    { name: 'de Young, at the drive', pave: SLATE, ring: lay([[-62.2, 62.9], [-62.2, 67.5], [2, 67.5], [16.5, 70.6], [76.4, 70.6], [76.4, 62.9]]) },
    { name: 'de Young, way to the terrace', pave: SLATE, ring: lay([[-57.6, 42.2], [-62.2, 44.2], [-104, 63], [-103.2, 64.9], [-62.2, 46.5], [-57.6, 44.5]]) },
    // floors in the house: passage and court, the room of the side entrance, the terrace under the roof, planted courts
    { name: 'de Young, court', pave: SMALL, ring: lay([[26.6, 40.2], PASS.w0, PASS.w1, ENTRY[4], ENTRY[0], ENTRY[1], ENTRY[2], PASS.e1, PASS.e0, [35.4, 40.2]]), y: H([[26.6, 40.2, 75.75], [35.4, 40.2, 75.75], [27, 36.5, 75.84], [35.2, 36, 75.84], [27, 30, 75.95], [35.3, 30, 75.95], [17.3, 15, 75.98], [32.7, 7.5, 75.98], [54.9, 15.5, 75.98], [33, 23, 75.97]]) },
    { name: 'de Young, terrace', pave: SAND, ring: lay([[-74.4, -35.4], [-74.4, 40.5], [-58.3, 40.4], [-58.3, -35.4]]), y: H([[-74.4, -35, 75.9], [-58.3, -35, 75.95], [-74.4, 0, 75.84], [-58.3, 0, 75.9], [-74.4, 40.5, 75.86], [-58.3, 40.4, 75.96]]), edge: { stone: 'concrete', colour: '#8f887b' } },
    { name: 'de Young, garden court', pave: bed, ring: lay([[-58.3, -12.84], ...GARDEN.slice(1, 4), [-58.3, -6.8]]), y: H([[-58.3, -10, 75.92], [-40, -10, 76.01], [-8, -7, 76]]) }, { name: 'de Young, triangular court', pave: bed, ring: lay([[-58.3, 10.8], TRIANGLE[1], [-58.3, 21.7]]), y: H([[-58.3, 11, 75.92], [-58.3, 21, 75.92], [-28.5, 16.2, 76]]) },
    { name: 'de Young, fern court', pave: bed, ring: lay(WEDGE), y: H([[0, -7.5, 72.8], [40, -5, 72.82], [57, -5, 73], [66, -4, 74.6], [70.6, -4, 75.9]]), edge: { stone: 'concrete' } },
    // east of the house: soil under the ferns, the path to the side door and on to the drive in the north, the ring round the pond
    { name: 'de Young, east lawn', pave: 'lawn', ring: lay([[76.6, 20], [76.6, 62.9], [101, 62.9], [104, 50], [104, 30], [98, 17.8], [95, 18.5], [90, 16.4], [84, 15.2], [78.5, 17.6]]) },
    { name: 'de Young, bed of ferns', pave: bed, ring: lay([[70.5, 20], [70.5, 40], [73.2, 40], [73.2, 20]]) }, { name: 'de Young, bed of ferns', pave: bed, ring: lay([[70.5, -1.6], [70.5, 11.2], [73.2, 9.4], [73.2, -1.6]]) },
    { name: 'de Young, path to the side door', pave: SLATE, ring: lay([[73.2, 39.6], [76.5, 39.6], [76.5, 20], [78.4, 17.6], [84, 15.2], [90, 16.4], [95, 18.5], [100, 17.5], [108, 18.2], [108, 10], [104, 10.5], [98, 14.4], [93.5, 15.4], [88, 12.4], [82, 8.4], [80, 6.4], [90.6, -3.4], [98, -9.4], [95.6, -12], [84, -2.6], [76.4, 5.4], [70.72, 11.98], NOOK.c, NOOK.b, NOOK.a, [73.2, 20]]) },
    { name: 'de Young, side door', pave: SMALL, ring: lay([[74.4, 11.2], NOOK.c, NOOK.b, NOOK.a, [74.4, 19.6]]), y: H([[74.4, 11.2, 75.87], [74.4, 19.6, 75.89], [70.7, 12, 75.89], [70.7, 19, 75.89], [58.4, 15.15, 75.9]]) },
    { name: 'de Young, round the pond', pave: SLATE, ring: lay([...arc(13.1, -PI / 2, PI / 2), ...arc(10.9, PI / 2, -PI / 2)]) }, { name: 'de Young, round the pond', pave: SLATE, ring: lay([...arc(13.1, PI / 2, 1.5 * PI), ...arc(10.9, 1.5 * PI, PI / 2)]) },
    { name: 'de Young, pond', pave: earth, ring: lay(arc(10.8, 0, 2 * PI * 0.98, 40)), y: 75.3, edge: earth },
  ],
  walls: [], steps: [],
  // the paths of the old map inside of what is laid here
  drop: [{ ring: lay([[-64, 39.4], [-64, 45.5], [-104.6, 64.2], [-102.6, 66.4], [-64, 49], [-64, 62.9], [101.6, 62.9], [101.6, 17.6], [108.2, 18.4], [108.2, 9.8], [100, 11], [92, 2], [99, -9.4], [95.6, -13], [70.9, 4], [70.9, 39.4]]), what: ['paths'] }],
};
