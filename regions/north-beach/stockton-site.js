import { TURN, foot, north, rect, ring, south, world } from './stockton-plan.js';

// The two original wings keep their walls and room plans. The 2023
// survey includes pavement over a basement as a third, low roof.
// Heights of that roof are relative to the 22.48 m foot of the record.
export const podium = {
  at: [1098.75, 1406.25], record: {
    roof: [{ h: 14.1 }, { h: 18.8 }, { h: 4.35 }, { h: 0.92 }, { h: 5.35 },
      { p: [[0, 0.06, 1.3]] }, { h: 0.88, well: 1 }, { h: 0.38, well: 1 }],
    // Keep the roof equipment above the two wings. Nothing on the terrace.
    up: [
      [21.263, -14.006, 2.2, 3.6, 2, 18.8], [21.463, -8.006, 2.6, 1.6, 1.8, 18.8],
      [22.463, 28.794, 3, 2, 1, 18.8], [-10.11, 0.282, 1.022, 1.9, 0.55, 14.1],
      [10.96, -4.607, 0.918, 1.756, 0.55, 14.1], [-16.799, -4.569, 0.4, 0.4, 0.45, 14.1],
      [-3.979, -10.991, 2.528, 3.201, 1.437, 14.1], [-7.947, -12.072, 3.061, 2.365, 1.13, 14.1],
      [9.517, 0.139, 2.354, 3.032, 1.593, 14.1], [7.265, -12.681, 2.416, 2.15, 1.281, 14.1],
    ],
  },
};

export const tables = [
  [-22.21, -1.97], [-20.24, -1.94], [-18.11, -1.86], [-15.83, -1.86],
  [-22.26, 0.16], [-22.12, 1.84], [-20.19, 1.63], [-18.1, 1.43], [-15.86, 1.58],
];
export const trees = [-14.03, -11.79, -8.03, -4.89].flatMap(u => [-2.01, 0.15, 2.27].map(v => [u, v]));
export const beds = [
  [-23.45, -5.06, -13.23, -4.45, 27.34], [-6.47, -4.94, 4.5, -4.45, 27.32],
  [-26.84, 4.16, -13.05, 5.7, 27.87], [-12.87, 4.15, -6.54, 5.64, 27.88],
  [-6.38, 4.14, 6.02, 5.92, 27.92],
];
const circle = (u, v, r, n = 10) => Array.from({ length: n }, (_, i) =>
  [u + r * Math.cos(i * Math.PI * 2 / n), v + r * Math.sin(i * Math.PI * 2 / n)]);
export const terrace = {
  id: 'stockton-plaza', name: 'Grand Hyatt Plaza',
  text: 'This terrace rises above Stockton Street beside the Grand Hyatt Hotel\nLook for the bronze cityscape between the two flights of steps at the San Francisco Fountain',
  at: world(-10, 0), face: [Math.cos(TURN), -Math.sin(TURN)], ground: 23.7, r: 18.8, top: 8.6, free: true,
  // Stop short of the reveals of the west windows when picking from the terrace.
  openGround: [podium.at], ring: ring(rect(-26.56, north, foot, south)),
  wallHouses: [podium.at, podium.at, podium.at],
  // Heights above sea level in the same order as the walls below. A low
  // obstacle must still stop a walker whose eye is 1.68 m above the paving.
  wallTops: [
    41.28, 36.58, 28.04,
    ...beds.map(b => b[4] + 0.88), ...trees.map(() => 31.9), ...tables.map(() => 28.04),
    28.04, 28.04, 28.04, 26.25,
  ],
  walls: [
    // The west wing, south wing and setback between them keep one door.
    [[-33.97, 34.77], [-34.52, -18.72], [-27.63, -18.92], [-27.57, -11.2],
      [-27.03, -11.2], [-27.01, 4.24], [-27.03, 8.7], [-27.1, 34.81]],
    [[-27.1, 34.81], [-27.03, 8.7], [3.33, 8.8], [6.96, 8.81], [7.11, 35]],
    [[-27.03, 8.7], [-27.01, 4.24], [3.39, 4.27], [3.33, 8.8]],
    ...beds.map(([a, b, x, z]) => rect(a, b, x, z)),
    ...trees.map(([u, v]) => circle(u, v, 0.16)),
    ...tables.map(([u, v]) => circle(u, v, 0.58)),
    circle(0, 0, 2.58, 26), rect(1.75, -1.91, 3.6, 1.91), circle(3.6, 0, 1.9, 18),
    rect(5.07, -0.48, 6.29, 0.48),
  ].map(ring),
  open: () => import('./stockton-plaza.js'),
};
