// Ground laid out by hand in North Beach, Chinatown and downtown: squares, terraces, steps. Places in metres, x east, z south; heights above the sea. Format: regions/README.md.
const G = -9.56; // the streets here run 9.56 degrees west of north
const turn = (X, Z, R) => (x, z) => [+(X + x * Math.cos(R) + z * Math.sin(R)).toFixed(3), +(Z - x * Math.sin(R) + z * Math.cos(R)).toFixed(3)];

// Dragon Gate: level sidewalks between the piers, three steps down to Bush Street on both sides (laser points of the ground).
const gate = turn(1236.25, 1191.16, 0.1668);
const platform = s => { const e = s > 0 ? 2.3 : 2.03, q = [[e, -2.2], [6.5, -2.2], [6.5, 0.85], [e, 0.85]].map(([x, z]) => gate(s * x, z)); return s > 0 ? q : q.reverse(); }; // west: as far as the page's curb, which lies nearer to the middle than the true one

// Old St. Mary's: forecourt, planted beds, the flights to its doors (laser points).
const church = turn(1222, 954, 0.1668), at3 = l => l.map(([x, z, h]) => [...church(x, z), h]), ring = l => l.map(([x, z]) => church(x, z));

export default {
  areas: [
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
