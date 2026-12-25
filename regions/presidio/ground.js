// Grounds of the Presidio (format: regions/README.md). Heights and lines from the laser scan of 2023, surfaces from photographs (notes.md).
import { CAFE, CENTRE, STAIRS, UPPER, W, WALL as BEHIND } from './plaza-lines.js';

// The terrace of the white house at Fort Point: axes u along its front to the south-south-east, v away from the road.
const at = (u, v) => [+(-5013.75 + u * 0.3584 - v * 0.9336).toFixed(2), +(-888.75 + u * 0.9336 + v * 0.3584).toFixed(2)], lay = P => P.map(([u, v]) => at(u, v));
const SLAB = { stone: 'concrete', colour: '#827d73', size: [1.5, 1.5], joint: 0.012, vary: 0.1, turn: 159 }, WALL = { stone: 'concrete', colour: '#8d887d', size: 0 };

// The visitor plaza of the Golden Gate Bridge, in the axes of the Welcome Center (plaza-lines.js): pavers in light and dark bands that run away from its front, sand-coloured farther west.
// Outline, planter, retaining wall and stairs: scan; bands: a photograph of the bridge district turned into a plan. The ground keeps the heights of the scan; only the wall and the stairs need their own.
const on = P => P.map(([u, v]) => W(CENTRE, u, v)), by = P => P.map(([u, v, y]) => y === undefined ? W(CAFE, u, v) : [...W(CAFE, u, v), y]), PAVER = { stone: 'concrete', size: [0.61, 0.1], bond: 'running', joint: 0.005, vary: 0.12, turn: 49.5 };
const LIGHT = { ...PAVER, colour: '#94938c' }, DARK = { ...PAVER, colour: '#777a79' }, SANDY = { ...PAVER, colour: '#9c8f79' }, SLATE = { ...PAVER, colour: '#535757' }, CAST = { stone: 'concrete', colour: '#8f8b80', size: 0 }, WALKWAY = { stone: 'concrete', colour: '#8b8880', size: [1.8, 1.8], joint: 0.012, vary: 0.1, turn: 49.5 };
const strip = (a, b, v0, v1, pave, name) => ({ name: `Visitor plaza, ${name}`, pave, ring: on([[a, v0], [b, v0], [b, v1], [a, v1]]) });
// the two planters: 0.4 m above the plaza, a broad coping to sit on, soil inside
const SOIL = { stone: 'sand', colour: '#5b4f41' }, BED = [[-14.8, 16, 50.02], [-24, 15.1, 49.9], [-24, 16.9, 49.9], [-37.2, 16, 49.68]].map(([u, v, y]) => [...W(CENTRE, u, v), y]), BACK = [[-46, 16, 49.62], [-54.75, 15, 49.6], [-54.75, 27.9, 49.64], [-57.4, 20, 49.66]].map(([u, v, y]) => [...W(CENTRE, u, v), y]);
// under a flight of stairs the ground lies 0.35 m below the edges of the treads
const flight = (i, j) => { const [a, b] = [STAIRS.at[i], STAIRS.at[j]], l = Math.hypot(b[0] - a[0], b[1] - a[1]), n = [-(b[1] - a[1]) / l * (STAIRS.wide / 2 - 0.02), (b[0] - a[0]) / l * (STAIRS.wide / 2 - 0.02)], q = (p, e, y) => [+(p[0] + e * n[0]).toFixed(2), +(p[1] + e * n[1]).toFixed(2), y]; return { ring: [q(a, -1), q(b, -1), q(b, 1), q(a, 1)].map(p => p.slice(0, 2)), corners: (d, e) => [q(a, -1, STAIRS.y[i] - d), q(b, -1, STAIRS.y[j] - e), q(b, 1, STAIRS.y[j] - e), q(a, 1, STAIRS.y[i] - d)] }; };
const LOW = flight(0, 1), REST = flight(1, 2), HIGH = flight(2, 3);

export default {
  areas: [
    { name: 'Visitor plaza of the Golden Gate Bridge', pave: LIGHT, edge: CAST, ring: on([[11.3, -12], [11.3, 34], [17.5, 37.5], [17.5, 45.4], [-9.8, 45.4], [-12.9, 41.5], [-12.9, 30.9], [-46, 30.4], [-51, 31.6], [-55, 33.2], [-61, 33.4], [-61, 29.3], [-55.2, 28.6], [-54.7, 27.9], [-54.7, 17.15], [-14.6, 17.1], [-14.6, 14.9], [-12.8, 13.2], [-6, 12.5], [6, 12.5], [6.3, 7.5], [6.3, -12]]) },
    { name: 'Visitor plaza, western part', pave: SANDY, ring: on([[-10.2, 18.6], [-10.2, 30.6], [-46, 30.2], [-51, 31.4], [-55, 33], [-60.8, 33.2], [-60.8, 29.5], [-55, 28.8], [-54.5, 27.9], [-54.5, 17.35], [-14.6, 17.3]]) },
    strip(-9.1, -8, 14.2, 45.2, DARK, 'band 1'), strip(-6.9, -5.4, 13.2, 45.2, DARK, 'band 2'), strip(-2.1, 0.2, 12.7, 45.2, DARK, 'band 3'), strip(3.05, 5.85, 12.7, 45.2, DARK, 'band 4'), strip(10.3, 11.25, -11.8, 33.8, SLATE, 'strip along the street'),
    { name: 'Visitor plaza, planter', pave: CAST, edge: CAST, ring: on([[-14.8, 15.1], [-14.8, 16.9], [-37.2, 16.9], [-37.2, 15.1]]), y: BED },
    { name: 'Visitor plaza, soil of the planter', pave: SOIL, ring: on([[-15.2, 15.35], [-15.2, 16.3], [-36.6, 16.3], [-36.6, 15.35]]), y: BED },
    { name: 'Visitor plaza, planter by the statue', pave: CAST, edge: CAST, ring: on([[-46, 14.8], [-46, 17.2], [-54.75, 17.2], [-54.75, 27.9], [-57.4, 27.9], [-57.4, 14.8]]), y: BACK },
    { name: 'Visitor plaza, soil by the statue', pave: SOIL, ring: on([[-46.6, 15.05], [-46.6, 16.55], [-55.4, 16.55], [-55.4, 27.6], [-57.3, 27.6], [-57.3, 15.05]]), y: BACK },
    { name: 'Visitor plaza, at the foot of the wall', pave: LIGHT, ring: by([[-9.6, -1.2], [17.4, -1.2], [17.4, BEHIND], [-9.6, BEHIND]]), y: by([[-9.6, -1.2, 49.88], [-9.6, BEHIND, 49.92], [-4, 0, 49.8], [0, -1.2, 49.74], [4, BEHIND, 49.72], [10, 0, 49.75], [17.4, -1.2, 49.7], [17.4, BEHIND, 49.65]]) },
    ...[[-8.35, -7.25, 1], [-6.15, -4.65, 2], [-1.35, 0.95, 3], [3.8, 6.6, 4]].map(([a, b, i]) => ({ name: `Visitor plaza, band ${i} at the wall`, pave: DARK, ring: by([[a, -1.2], [b, -1.2], [b, BEHIND - 0.02], [a, BEHIND - 0.02]]) })),
    { name: 'Footway above the visitor plaza', pave: WALKWAY, edge: CAST, ring: by([[-9.4, BEHIND], [20.2, BEHIND], [20.2, 8.2], [-9.4, 8.2]]), y: by([[-9.4, BEHIND, 54.86], [-9.4, 8.2, 54.74], [0, 6, 54.94], [5, BEHIND, UPPER + 0.03], [8, 8.2, UPPER], [14, 6, UPPER], [20.2, BEHIND, UPPER], [20.2, 8.2, 55]]) },
    { name: 'Stairs to the garden, under the lower flight', pave: CAST, edge: CAST, ring: LOW.ring, y: LOW.corners(0.35, 0.35) }, { name: 'Stairs to the garden, under the upper flight', pave: CAST, edge: CAST, ring: HIGH.ring, y: HIGH.corners(0.35, 0.35) },
    { name: 'Stairs to the garden, landing', pave: CAST, edge: CAST, ring: REST.ring, y: 53.3 },
    { name: 'Path from the terrace to Fort Point', pave: { ...SLAB, turn: 165 }, edge: WALL, ring: [...lay([[-6.8, -4.1], [-6.8, -2.45]]), [-5015.5, -898], [-5016.38, -899.9], [-5014.2, -899.9], [-5013.4, -898.4]], y: [[...at(-6.8, -3.3), 6.5], [-5015.3, -899.8, 6.42], [-5012.9, -897.2, 6.47]] },
    { name: 'Terrace of the white house', pave: SLAB, edge: WALL, ring: lay([[-6.9, -4.1], [8.25, -4.1], [8.25, 3.1], [7.95, 3.75], [7.2, 4.05], [-5.7, 4.05], [-6.55, 3.7], [-6.9, 2.9]]), y: 6.55 },
  ],
  steps: [[0, 1], [2, 3]].map(([i, j], k) => ({ line: [STAIRS.at[i], STAIRS.at[j]], wide: STAIRS.wide, foot: STAIRS.y[i], head: STAIRS.y[j], n: STAIRS.n[k], stone: 'concrete' })),
  drop: [{ ring: [[-4936, -663.6], [-4930, -658.6], [-4922.6, -664.6], [-4928.6, -669.6]], what: ['steps', 'paths'] }],
  walls: [
    { line: by([[-9.6, BEHIND], [20.4, BEHIND]]), top: UPPER + 0.1, thick: 0.35, pave: CAST }, // between the visitor plaza and the footway of the toll plaza
    { line: lay([[-7.5, -4.42], [8.8, -4.42]]), top: 7.3, thick: 0.62, pave: WALL }, // broad enough to sit on
    { line: lay([[-7.1, -2.5], [-7.1, 2.8], [-6.75, 3.75], [-5.8, 4.25], [7.3, 4.25], [8.15, 3.9], [8.45, 3.1], [8.45, -2.6]]), top: 7.36, thick: 0.4, pave: WALL },
  ],
};
