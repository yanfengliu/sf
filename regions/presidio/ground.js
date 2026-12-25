// Grounds of the Presidio (format: regions/README.md). Heights and lines from the laser scan of 2023, surfaces from photographs (notes.md).
// The terrace of the white house at Fort Point: axes u along its front to the south-south-east, v away from the road.
const at = (u, v) => [+(-5013.75 + u * 0.3584 - v * 0.9336).toFixed(2), +(-888.75 + u * 0.9336 + v * 0.3584).toFixed(2)], lay = P => P.map(([u, v]) => at(u, v));
const SLAB = { stone: 'concrete', colour: '#827d73', size: [1.5, 1.5], joint: 0.012, vary: 0.1, turn: 159 }, WALL = { stone: 'concrete', colour: '#8d887d', size: 0 };

export default {
  areas: [
    { name: 'Path from the terrace to Fort Point', pave: { ...SLAB, turn: 165 }, edge: WALL, ring: [...lay([[-6.8, -4.1], [-6.8, -2.45]]), [-5015.5, -898], [-5016.38, -899.9], [-5014.2, -899.9], [-5013.4, -898.4]], y: [[...at(-6.8, -3.3), 6.5], [-5015.3, -899.8, 6.42], [-5012.9, -897.2, 6.47]] },
    { name: 'Terrace of the white house', pave: SLAB, edge: WALL, ring: lay([[-6.9, -4.1], [8.25, -4.1], [8.25, 3.1], [7.95, 3.75], [7.2, 4.05], [-5.7, 4.05], [-6.55, 3.7], [-6.9, 2.9]]), y: 6.55 },
  ],
  walls: [
    { line: lay([[-7.5, -4.42], [8.8, -4.42]]), top: 7.3, thick: 0.62, pave: WALL }, // broad enough to sit on
    { line: lay([[-7.1, -2.5], [-7.1, 2.8], [-6.75, 3.75], [-5.8, 4.25], [7.3, 4.25], [8.15, 3.9], [8.45, 3.1], [8.45, -2.6]]), top: 7.36, thick: 0.4, pave: WALL },
  ],
};
