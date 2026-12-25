// Lines round the Cliff House, shared by its files and by the ground (ground.js): plain numbers, nothing is imported. All of them were traced in the laser scan of 2023; heights are metres above the sea.
// Axes of the building: u towards the street (east-north-east), v along the coast towards the beach (south).
const T = 25.4 * Math.PI / 180, c = Math.cos(T), s = Math.sin(T);
export const O = { x: -8302, z: 2607, r: T };
export const at = (u, v, y) => { const p = [-8302 + u * c + v * s, 2607 - u * s + v * c]; if (y !== undefined) p.push(y); return p; }; // the place in the world as ground.js wants it: [x, z] or [x, z, height]

export const LOW = [[17.2, -34.5], [17, -32], [16.5, -30], [15.6, -27.75], [14.25, -25.5], [12.4, -23.25], [10, -20.6], [9.75, -20.35], [9.75, -19.5]]; // the wall of the low roof towards the street, from the terrace round to the glass entrance
export const WEDGE = [[12.65, -49.05], [13.6, -47.4], [14.55, -45.3], [15.5, -43.2], [16.3, -41.3], [16.8, -39.3], [17.15, -37.8], [17.25, -36.3], [17.2, -34.5]]; // the curved wall of the terrace on the wedge, from its tip

// The parapet over the sea, middle line [u, v, height of its panels]: from the point below the wedge round the plaza, then along the path to the rock at the lookout; and from the other side of that rock back up to the sidewalk.
export const EDGE = [[16.2, -48.6, 18.56], [14.5, -53, 18.56], [11, -52.4, 18.56], [5.5, -49.3, 18.55], [-2.4, -46, 18.55], [-9, -39.5, 18.55], [-11.2, -36.4, 18.55], [-11.7, -34, 18.55], [-11.95, -25, 18.55], [-12.4, -22, 18.55], [-13.4, -19.2, 18.55], [-19, -12.5, 18.56], [-25, -7, 18.6], [-28.5, -1, 18.62], [-29.2, 3.5, 18.6], [-29.15, 12, 18.6], [-25, 12.95, 18.56], [-20.6, 13.9, 18.55], [-17.1, 15.1, 18.54], [-12.6, 16.7, 18.54], [-11.3, 17.25, 18.55], [-8.3, 19.6, 18.56], [-4.3, 22.75, 18.58], [-1.65, 25.7, 18.6], [-0.35, 27.85, 18.68], [1, 29.95, 18.88], [3.3, 32.65, 19], [4.85, 34.5, 19.05], [5.95, 37, 19.03], [6.95, 39.6, 19.09], [6.95, 40.9, 19.09], [6.55, 43.6, 19.09], [6.2, 46.2, 19.1], [5.95, 47.95, 19.12], [5.35, 50.1, 19.12], [4.65, 51.7, 19.1], [3.7, 54.1, 19.07], [2.4, 56.3, 19.06], [1.65, 57.2, 19.08], [0.25, 57.9, 19.08], [-1.3, 58.62, 19.1]];
export const SOUTH = [[-1.2, 61.4, 18.72], [0.3, 62.07, 18.78], [1.9, 62.95, 18.8], [2.6, 63.6, 18.8], [3.1, 64.4, 18.8], [3.9, 65.9, 18.79], [5.3, 67.25, 18.84], [8.05, 69.65, 18.94], [9.15, 70.95, 18.97], [10.1, 72.5, 18.99], [11.9, 75.9, 19.03], [12.4, 77.2, 19.05], [12.55, 78.5, 19.08], [12.42, 79.74, 19.12]];
export const SEAWARD = [[12.42, 79.74, 19.12], [13, 81.14, 19.2], [13.8, 82.42, 19.28], [14.55, 83.75, 19.38], [15.5, 85.1, 19.5], [16.2, 86.5, 19.62], [16.8, 87.9, 19.7], [17.5, 89.4, 19.72], [18.3, 91, 19.66], [19.6, 92.2, 19.47], [20.9, 92.76, 19.4], [21.5, 94.1, 19.24], [22, 95.5, 19.14]]; // the wall of the sidewalk where the path has joined it; the viaduct (cliff-road.js) goes on from there

// The old wall that carries the road, from the white stair to the place where the path comes up to the sidewalk: [u, v, height of its top].
export const ROAD = [[6, 23.3, 21.1], [6, 26.9, 21.2], [8.3, 28.4, 22.1], [10.4, 30.3, 22.9], [11.5, 32.8, 23.15], [12.3, 36.2, 23.05], [12.55, 40, 22.75], [12.5, 45, 22.5], [12.45, 50, 22.15], [12.7, 55, 21.75], [12.9, 60, 21.3], [13.1, 65, 20.9], [13.35, 69, 20.8], [14.1, 72.6, 20.4], [15.2, 75.6, 20.05], [16.4, 78.2, 19.6], [17.1, 80.8, 19.55], [17.7, 83, 19.45], [18.5, 84.9, 19.35]];
// Where the bank with its ice plants begins beside the path.
export const BANK = [[7, 27.3], [8, 29.3], [8.9, 31.5], [9.3, 34], [9.6, 38], [9.5, 44], [9.4, 50], [9.6, 55], [10.3, 60], [11.2, 65], [12.2, 68.5], [13.1, 70.6]];

// The outside stair from the forecourt to the plaza, along the curved wall under the bridge: [v, height].
export const STAIR = [[-27.2, 25.8], [-31.3, 23.35], [-33, 23.35], [-37.8, 20.85], [-41.3, 20.85], [-47.8, 17.65]], stair = v => { for (let i = 1; i < STAIR.length; i++) { const [a, h] = STAIR[i - 1], [b, k] = STAIR[i]; if (v >= b) return h + (k - h) * Math.min(1, Math.max(0, (v - a) / (b - a))); } return STAIR.at(-1)[1]; };
// The low wall on the outer side of that stair, from its foot up: [u, v, height of its top].
export const RIGHT = [[15.9, -47.4, 18.35], [16.9, -45.3, 19.25], [17.85, -43.2, 20.4], [18.6, -41.3, 21.35], [19.1, -39.3, 21.7], [19.35, -37.8, 21.95], [19.42, -36.3, 22.45], [19.4, -34.5, 23.4], [19.3, -32.5, 24.15], [19.05, -30.4, 24.7], [18.95, -28.5, 25.35], [19.2, -27.1, 25.85]];
// The wall along the sidewalk from its south end to the bridge: [u, v, height of its top].
export const WALK = [[20.77, -22.5, 27.45], [20.77, -23.8, 27.5], [20.85, -24.8, 27.55], [21.14, -25.8, 27.62], [21.5, -26.8, 27.7], [21.95, -27.8, 27.77], [22.47, -28.8, 27.84], [23.06, -29.8, 27.92], [23.76, -30.8, 28], [24.58, -31.8, 28.08], [25.5, -32.8, 28.17], [26.5, -33.7, 28.25], [27.3, -34.3, 28.3]];
