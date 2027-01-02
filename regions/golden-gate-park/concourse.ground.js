import { back, spot } from './concourse.plan.js';

// Ground of the Music Concourse: the sunken bowl with its sand, the raised strips of lawn along its long sides, walks, banks, and the broad steps down from both drives.
// Heights and edges: laser points of 2023, in which every flight and edging stands out to the centimetre; outlines: the same and the aerial picture of 2022; what things are made of: photographs from the museum's tower and from the bowl (notes.md). Axes: concourse.plan.js.
const lay = P => P.map(([u, v]) => spot(u, v)), H = P => P.map(([u, v, y]) => [...spot(u, v), y]), box = (u0, u1, v0, v1) => [[u0, v0], [u0, v1], [u1, v1], [u1, v0]];
const arc = (u, v, r, a, b, n = 12) => Array.from({ length: n + 1 }, (_, i) => { const w = (a + (b - a) * i / n) * Math.PI / 180; return [u + r * Math.cos(w), v + r * Math.sin(w)]; });
const ALONG = 131.8, TAR = { stone: 'asphalt', colour: '#6d6a66' }, SAND = { stone: 'gravel', colour: '#a08a68' }, KERB = { stone: 'concrete', colour: '#8b8478', other: '#7c7568', share: 0.35, vary: 0.35, size: [1.22, 0.62], joint: 0.012, grout: '#4b463d', bond: 'stack', turn: ALONG }, SLAB = { stone: 'concrete', colour: '#8f887b', other: '#898275', share: 0.4, vary: 0.25, size: [1.52, 1.52], joint: 0.01, grout: '#67635a', bond: 'stack', turn: ALONG }, IVY = { stone: 'mulch', colour: '#3f3424' };

// Plazas round the three fountains: middle, radius of the basin with its rim, radius of the asphalt.
export const POOLS = [{ at: [-0.8, 0.1], basin: 10.9, plaza: 19.2 }, { at: [-50, 0], basin: 4.5, plaza: 10.2 }, { at: [48, 0], basin: 4.5, plaza: 10.2 }];
// A block between the walks: its four sides, with the corners cut out that the round plazas take. cuts: [u, v, radius]
const block = (u0, u1, v0, v1, cuts, step = 0.6) => {
  const P = [], edge = (a, b) => { const n = Math.max(1, Math.round(Math.hypot(b[0] - a[0], b[1] - a[1]) / step)); for (let i = 0; i < n; i++) P.push([a[0] + (b[0] - a[0]) * i / n, a[1] + (b[1] - a[1]) * i / n]); };
  edge([u0, v0], [u0, v1]); edge([u0, v1], [u1, v1]); edge([u1, v1], [u1, v0]); edge([u1, v0], [u0, v0]);
  const out = P.map(([u, v]) => { for (const [cu, cv, r] of cuts) { const d = Math.hypot(u - cu, v - cv); if (d < r) return [cu + (u - cu) * r / d, cv + (v - cv) * r / d]; } return [u, v]; });
  return out.filter((p, i) => { const q = out[(i + 1) % out.length], o = out[(i + out.length - 1) % out.length]; return Math.abs((p[0] - o[0]) * (q[1] - p[1]) - (p[1] - o[1]) * (q[0] - p[0])) > 1e-4 || Math.hypot(q[0] - p[0], q[1] - p[1]) > 5; }); // places on a straight line say nothing
};
const BIG = [-0.8, 0.1, 19.2], WEST = [-50, 0, 10.2], EAST = [48, 0, 10.2];

// Blocks of sand under the trees of the south-western half, lawn under those of the other.
const sand = [['west', -102.6, -53.3, -34.1, -1.9, [WEST]], ['middle', -46.6, -4.9, -34.1, -4.2, [WEST, BIG]], ['west', -102.6, -53.3, 1.9, 35.2, [WEST]], ['middle', -46.6, -4.9, 4.2, 35.2, [WEST, BIG]]];
const lawns = [[2.9, 44.7, -4.2, -36.5, [BIG, EAST]], [51.6, 77.6, -4.2, -35.4, [EAST]], [2.9, 44.7, 4.2, 38.6, [BIG, EAST]], [51.6, 77.6, 4.2, 36.2, [EAST]]];
// Raised strips of lawn, 0.4 m above the sand, held by a low edging: one pair on each long side.
const strips = [[-103, -53.1, -34.2, -42.9], [-46.95, -4.4, -34.2, -42.9], [-103, -53.1, 35.4, 43.4], [-46.95, -4.4, 35.4, 43.4]];
const stripY = ([a, b, v, w]) => { const s = Math.sign(v), m = (a + b) / 2, low = a > -50; return H([[a, v], [m, v], [b, v], [a, v + s * 4], [m, v + s * 4], [b, v + s * 4], [a, w], [m, w], [b, w]].map(([u, q], i) => [u, q, [72.46, 72.68, 72.755 + SOD][i / 3 | 0] + (low ? -0.05 - 0.28 * (u - a) / (b - a) : 0) + (s > 0 ? -0.02 : 0)])); };

// The broad steps: u of both sides; flights from the walk to the promenade [v at the foot, v at the head, height below, height above, risers] with the landings between them.
export const STAIRS = [
  { u: [-53.85, -46.35], flights: [[-48.1, -51.05, 72.65, 73.68, 7], [-56.0, -58.1, 73.77, 74.46, 5]] },
  { u: [-5.9, 3.4], flights: [[-49.45, -50.2, 72.38, 72.67, 2], [-52.55, -57.55, 72.74, 74.55, 13]] },
  { u: [44.5, 51.5], flights: [[-40.85, -41.6, 72.03, 72.32, 2], [-43.15, -47.6, 72.37, 74.04, 12]] },
  { u: [-53.4, -45.8], flights: [[49.35, 52.2, 72.63, 73.77, 8], [57.25, 59.6, 73.84, 74.75, 6]] },
  { u: [-5.2, 4.3], flights: [[50.3, 51.05, 72.61, 72.9, 2], [53.35, 57.45, 72.94, 74.42, 10]] },
];
const PROM = { north: [-58.1, -62.2], south: [59.6, 62.9] };
const stairs = STAIRS.flatMap(({ u: [a, b], flights: [lo, hi] }, i) => { const s = Math.sign(lo[0]), m = (a + b) / 2, top = i === 2 ? null : [hi[1], s * 62.2];
  return [{ name: 'Concourse, landing of the broad steps', pave: SLAB, edge: KERB, ring: lay(box(a, b, lo[1], hi[0])), y: H([[a, lo[1], lo[3]], [b, lo[1], lo[3]], [a, hi[0], hi[2]], [b, hi[0], hi[2]], [m, (lo[1] + hi[0]) / 2, (lo[3] + hi[2]) / 2]]) }, ...(top ? [{ name: 'Concourse, head of the broad steps', pave: SLAB, ring: lay(box(a, b, top[0], top[0] + s * 0.9)) }] : [])]; });
// The ground under a flight lies just below its steps, and the walk runs level up to the lowest of them.
const under = STAIRS.flatMap(({ u: [a, b], flights }) => { const s = Math.sign(flights[0][0]), [v, , y] = flights[0], e = v - s * 2.3; return [{ name: 'Concourse, before the broad steps', pave: TAR, ring: lay(box(a - 0.35, b + 0.35, e, v)), y: H([[a, v, y], [b, v, y], [a, e, y - 0.02], [b, e, y - 0.02]]), melt: { line: lay([[a - 0.35, e], [b + 0.35, e]]), wide: 1.5 } },
  ...flights.map(([v0, v1, y0, y1, n]) => { const h = (y1 - y0) / n; return { name: 'Concourse, under the broad steps', pave: SLAB, ring: lay(box(a, b, v0, v1)), y: H([[a, v0, y0 - 0.05], [b, v0, y0 - 0.05], [a, v1, y1 - h - 0.05], [b, v1, y1 - h - 0.05]]) }; })]; });
const flights = STAIRS.flatMap(({ u: [a, b], flights }) => flights.map(([v0, v1, y0, y1, n]) => ({ line: [spot((a + b) / 2, v0), spot((a + b) / 2, v1)], wide: b - a, foot: y0, head: y1, n, stone: 'concrete', colour: '#8f887b' })));

// The turf ends a hand's breadth of roots higher than the asphalt, and no spade cuts it quite straight: a side of a ring along v from u = a to b, with its small bends.
const SOD = 0.035, turf = (a, b, v, n = Math.round(Math.abs(b - a) / 0.8)) => Array.from({ length: n + 1 }, (_, i) => { const u = a + (b - a) * i / n; return [u, v + (i && i < n ? 0.016 * Math.sin(u * 2.9 + v) + 0.013 * Math.sin(u * 7.1 + 2 * v) : 0)]; });
// Banks between the walk and the promenade: lawn, falling evenly. [u from, to, v of the foot, v of the head, heights]
const banks = [[-103.4, -54.25, -47.25, -57.9, 72.8, 74.5], [3.9, 43.9, -46.9, -57.7, 72.6, 74.5], [-103.4, -54.25, 48.5, 59.3, 72.7, 74.6], [4.8, 33.4, 48.2, 59.3, 72.55, 74.5]];
// The gentle ways beside the western steps: from the landing one climbs to the promenade and one falls to the walk, ivy between them.
const RAMPS = { up: [[-46.35, -55.3], [-34.2, -58.1], [-29.4, -58.1], [-29.4, -57.0], [-46.35, -53.5]], down: [[-46.35, -52.9], [-18.6, -49.0], [-18.6, -47.4], [-20.7, -47.4], [-46.35, -51.2]] };

// A planted strip between the promenade and the kerb of the drive, where the clipped balls stand. [u from, to]
const BEDS = [[-95.6, -7.4], [4, 40.1], [51.4, 75.8]];
// Beside the middle steps a way falls to the mouth of a passage under the drive: its floor lies 2.8 m below the promenade.
const DIP = [[-14.3, -58.4], [-8.1, -58.4], [-8.1, -47.45], [-17.3, -47.45], [-15.9, -50.4], [-14.9, -54]], dipY = v => 71.74 + Math.max(0, v + 56.8) * 0.0718;

// The outer walk along the foot of the banks, in the north and in the south, and round the eastern end of the bowl.
const WALK = { north: [[-103.4, -42.95], [-103.4, -47.3], [0, -47.3], [6, -47], [14, -45.9], [24, -43.9], [33, -41.9], [40, -40.7], [44, -40.3], [52, -40.2], [66, -39.9], [78, -38.9], [78, -35.2], [66, -36.1], [52, -36.3], [44, -36.9], [36, -38], [26, -40.2], [16, -42.4], [8, -43.3], [0, -43.4]], south: [[-103.4, 43.5], [-103.4, 48.5], [-46, 48.5], [0, 48.5], [8, 48.1], [20, 46.2], [30, 43.9], [42, 42.3], [52, 41.9], [66, 41.2], [78, 39.9], [78, 36.3], [66, 37.3], [52, 38], [42, 38.6], [30, 40.1], [20, 42.3], [8, 44.1], [0, 44.5]] };

export const concourse = {
  areas: [
    { name: 'Concourse, walks', pave: TAR, ring: lay([[-106.5, -43.5], [0, -43.5], [0, -20], [78, -20], [78, 20], [0, 20], [0, 44.4], [-106.5, 44.4]]) },
    { name: 'Concourse, walks', pave: TAR, ring: lay(box(-5, 3, -44, 45)) }, { name: 'Concourse, walks', pave: TAR, ring: lay(box(44.6, 51.7, -41, 50)) },
    { name: 'Concourse, outer walk', pave: TAR, ring: lay(WALK.north) }, { name: 'Concourse, outer walk', pave: TAR, ring: lay(WALK.south) },
    { name: 'Concourse, promenade', pave: TAR, ring: lay(box(-113, 90, -58.1, -62.6)) }, { name: 'Concourse, promenade', pave: TAR, ring: lay(box(-113, 88, 59.5, 62.9)) },
    ...POOLS.map(({ at: [u, v], plaza }) => ({ name: 'Concourse, round a fountain', pave: TAR, ring: lay(arc(u, v, plaza, 0, 360 * 47 / 48, 47)) })),
    ...sand.map(([n, a, b, v, w, cuts]) => ({ name: `Concourse, sand in the ${n}`, pave: SAND, ring: lay(block(a, b, v, w, cuts)) })),
    ...lawns.map(([a, b, v, w, cuts]) => ({ name: 'Concourse, lawn under the trees', pave: 'lawn', ring: lay(block(a, b, v, w, cuts)) })),
    ...strips.map(s => ({ name: 'Concourse, raised lawn', pave: 'lawn', edge: { stone: 'soil' }, ring: lay([[s[0], s[2]], ...turf(s[0], s[1], s[3]), [s[1], s[2]]]), y: stripY(s) })),
    ...banks.map(([a, b, v, w, y0, y1]) => ({ name: 'Concourse, bank', pave: 'lawn', edge: { stone: 'soil' }, up: SOD, ring: lay([...turf(a, b, v), [b, w], [a, w]]) })),
    { name: 'Concourse, ivy beside the steps', pave: IVY, ring: lay([[-46.35, -58.1], [-46.35, -47.4], [-17.2, -47.4], [-15.6, -52], [-15, -58.1]]), y: H([-46.35, -31, -15].flatMap(u => [[-47.4, 72.6], [-50, 73.01], [-52.8, 73.55], [-55.4, 74.05], [-58.1, 74.5]].map(([v, y]) => [u, v, y - 0.004 * (u + 46)]))) },
    { name: 'Concourse, gentle way up', pave: SLAB, edge: KERB, ring: lay(RAMPS.up), y: H([[-46.35, -55.3, 73.77], [-46.35, -53.5, 73.74], [-38, -56.3, 74.12], [-29.4, -58.1, 74.5], [-29.4, -57, 74.48]]) },
    { name: 'Concourse, gentle way down', pave: SLAB, edge: KERB, ring: lay(RAMPS.down), y: H([[-46.35, -52.9, 73.73], [-46.35, -51.2, 73.68], [-32, -50.2, 73.06], [-20.7, -47.4, 72.56], [-18.6, -49, 72.52], [-18.6, -47.4, 72.5]]) },
    ...BEDS.map(([a, b]) => ({ name: 'Concourse, bed along the drive', pave: IVY, ring: lay(box(a, b, -62.75, -64.75)) })),
    { name: 'Concourse, bed beside the steps', pave: IVY, ring: lay(box(-7.75, -6.25, -47.6, -58.2)) }, { name: 'Concourse, bed beside the steps', pave: IVY, ring: lay(box(3.75, 5.1, -47.6, -58.2)) },
    { name: 'Concourse, way down to the underpass', pave: SLAB, ring: lay(DIP), y: H([...DIP.map(([u, v]) => [u, v, dipY(v)]), ...[-57, -55, -52, -49].flatMap(v => [[-14.2, v, dipY(v)], [-8.2, v, dipY(v)]])]) },
    ...under, ...stairs,
  ],
  steps: flights,
  walls: [
    // edging of the raised strips towards the sand and the walks across
    ...strips.map(([a, b, v, w]) => ({ line: lay([[a, w], [a, v], [b, v], [b, w]]), top: { over: 0.045 }, thick: 0.16, pave: KERB })),
    { line: lay([[-17.5, -47.6], [-16.1, -50.4], [-15.1, -54], [-14.45, -58.55], [-7.95, -58.55], [-7.95, -47.6]]), top: [72.6, 73.05, 73.7, 74.95, 74.95, 72.62], thick: 0.24, pave: KERB, cap: { high: 0.07, out: 0.03 } }, // round the way down to the passage
    // cheeks of the broad steps: they follow the bank
    ...STAIRS.flatMap(({ u: [a, b], flights: [lo, hi] }) => [a - 0.18, b + 0.18].map(u => ({ line: lay([[u, lo[0]], [u, lo[1]], [u, hi[0]], [u, hi[1]]]), top: [lo[2] + 0.34, lo[3] + 0.3, hi[2] + 0.3, hi[3] + 0.3], thick: 0.34, pave: KERB, cap: { high: 0.07, out: 0.03 } }))),
  ],
  // the walls of the way down are in `walls`
  drop: [{ ring: lay(box(-106, 77.8, -58, 59.4)), what: ['paths', 'steps', 'lots'] }, { ring: lay(box(-112.8, 88, -63.4, -57.9)), what: ['paths', 'steps', 'lots'] }, { ring: lay(box(-112.8, 87, 59.3, 63.6)), what: ['paths', 'steps', 'lots'] }],
};
export { back };
