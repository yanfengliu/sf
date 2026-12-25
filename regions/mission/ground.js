import { PATHS, SOIL, YARD, strip, world } from './old.plan.js';

// Ground made by hand in the Mission, on Potrero Hill and in Dogpatch (regions/README.md, "ground.js").
// Mission Dolores: axes of the old church (old.plan.js), heights from the laser ground of 2023, colours from photographs of 2012 to 2025 (notes.md).
const CEMENT = { stone: 'concrete', colour: '#947b6c', other: '#8a7364', share: 0.4, vary: 0.35, size: [1.25, 1.25], joint: 0.008, grout: '#5f5046', bond: 'stack', turn: 171.7 }, earth = { stone: 'soil', colour: '#5f4d3c' };
// The basilica has axes of its own (basilica.js): u to the north along its front, v towards Dolores Street.
const at = (u, v, X = -600.069, Z = 4121.153, A = 1.651954) => [X + u * Math.cos(A) + v * Math.sin(A), Z - u * Math.sin(A) + v * Math.cos(A)], GRANITE = { stone: 'granite', colour: '#a19c93', other: '#968f84', share: 0.35, vary: 0.25 };
export default {
  steps: [{ line: [at(0, 8), at(0, 5.2)], wide: 22.8, foot: 23.5, head: 25.2, n: 10, stone: 'granite', colour: '#a19c93' }],
  areas: [
    { name: 'Mission Dolores, passage between the churches', ring: world([[5.1, 1.7], [5.1, -10.8], [9.6, -10.8], [9.6, 1.7]]), y: world([[5.1, 1.7, 23.48], [9.6, 1.7, 23.46], [5.1, -5, 24.08], [9.6, -5, 24.08], [5.1, -10.8, 24.33], [9.6, -10.8, 24.33]]), pave: CEMENT, edge: { stone: 'concrete' } },
    // the surveyed ground would show between the steps
    { name: 'Mission Dolores Basilica, under the stairs', ring: [at(-11.45, 5.1), at(-11.45, 8), at(11.45, 8), at(11.45, 5.1)], y: [[-11.45, 8, 23.2], [11.45, 8, 23.2], [-11.45, 5.1, 24.7], [11.45, 5.1, 24.7]].map(([u, v, y]) => [...at(u, v), y]), pave: { stone: 'concrete', colour: '#8f887e', size: 0 } },
    // the sidewalk goes on to the lowest step, which dies into its slope at the northern end
    { name: 'Mission Dolores, sidewalk before the churches', ring: [at(-37.4, 5.6), at(-37.4, 9.62), at(14.6, 9.62), at(14.6, 6.9), at(12.6, 6.9), at(12.6, 7.97), at(-12.6, 7.97), at(-12.6, 5.6)], y: [[-37.4, 9.62, 23.3], [-30, 9.62, 23.34], [-24, 9.62, 23.36], [-18, 9.62, 23.39], [-12, 9.62, 23.44], [-6, 9.62, 23.51], [0, 9.62, 23.56], [6, 9.62, 23.59], [14.6, 9.62, 23.61], [-37.4, 5.6, 23.38], [-30, 5.6, 23.41], [-20, 5.6, 23.43], [-12.6, 5.6, 23.5], [-6, 7.85, 23.56], [0, 7.85, 23.6], [6, 7.85, 23.64], [14.6, 6.9, 23.7]].map(([u, v, y]) => [...at(u, v), y]), pave: { stone: 'concrete', colour: '#8f887e', size: [1.52, 1.52], turn: 171.7 }, edge: { stone: 'concrete' } },
    { name: 'Mission Dolores Basilica, landing before the doors', ring: [at(-11.4, 5.2), at(11.4, 5.2), at(11.4, 2.4), at(-11.4, 2.4)], y: 25.2, pave: { ...GRANITE, size: [1.5, 0.9], joint: 0.008, grout: '#6d6860', bond: 'running', turn: 171.7 }, edge: { stone: 'granite' } },
    { name: 'Mission Dolores, cemetery', ring: world(YARD), y: world(SOIL.map(([u, v, y]) => [u, v, y])), pave: earth, edge: { stone: 'concrete', colour: '#a39c8c' } },
    ...PATHS.map((p, i) => ({ name: `Mission Dolores, path ${i + 1}`, ring: world(strip(p)), pave: CEMENT })),
  ],
};
