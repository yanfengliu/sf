// Where the causeway's balustrades stand: [x, z, height of their foot], west to east. From the laser scan. Plain numbers, for the building and for the ground.
export const NORTH = [[-6013.35, 9899.71, 8.52], [-6001.83, 9896.25, 8.55], [-5973.06, 9887.75, 8.63], [-5944.31, 9879.19, 8.71], [-5915.54, 9870.69, 8.79], [-5884.29, 9861.35, 8.87]], SOUTH = [[-6010.86, 9908.05, 8.52], [-5999.42, 9904.56, 8.55], [-5970.64, 9896.1, 8.63], [-5941.87, 9887.57, 8.71], [-5913.14, 9878.95, 8.79], [-5881.19, 9869.27, 8.87]];
// All stretches of balustrade: both sides, and two pieces across each end with a gap for people on foot.
export const part = (a, b, t) => [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t, a[2] + (b[2] - a[2]) * t], W = [NORTH[0], SOUTH[0]], E = [NORTH.at(-1), SOUTH.at(-1)];
export const RUNS = [NORTH, SOUTH, [W[0], part(...W, 0.47)], [part(...W, 0.6), W[1]], [E[0], part(...E, 0.42)], [part(...E, 0.55), E[1]]];
