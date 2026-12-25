// Visitor plaza of the Golden Gate Bridge: places, axes and lines that its buildings, ground.js and trees.js share. Plain numbers only.
// Laser scan of 2023. All houses but the round one stand on one grid: u to the south-east, v to the south-west (up the slope to the toll plaza). Heights are metres above the sea.
const T = 49.5 * Math.PI / 180, C = Math.cos(T), S = Math.sin(T);
export const TURN = -T; // for frame(): x = u, z = v; TURN + PI looks down to the plaza
export const ROUND = [-4943.82, -667.45], CENTRE = [-4872.09, -667.28], CAFE = [-4904.37, -640.58], REST = [-4864.57, -615.12], FLAT = [-4903.51, -628.51], CURVED = [-4893.9, -616];
// The place u, v metres from c.
export const W = ([x, z], u, v) => [+(x + u * C - v * S).toFixed(2), +(z + u * S + v * C).toFixed(2)];
// The retaining wall between the plaza and the footway of the toll plaza: its middle, metres behind the middle of the cafe; height of the footway.
export const WALL = 3.72, UPPER = 55.05;
// The first piece of roof that stands out of the Round House's flat roof, in metres from its middle (x east, z south).
export const STACK = [[-6.22, 4.68], [-4.1, 6.3], [-2.16, 7.4], [-0.78, 7.86], [0.92, 7.8], [1.48, 6.96], [2.39, 4.91], [2.96, 3.09], [2.9, 1.26], [2.05, 0.01], [0.57, -0.9], [-1.25, -1.29], [-2.85, -1.06], [-4.1, -0.22], [-4.67, 1.04], [-5.46, 2.97]];
// The stairs from the toll plaza down to the garden, 3.4 m wide: middle of the foot, of both edges of the landing, of the head; their heights; risers of the lower and the upper flight.
export const STAIRS = { at: [[-4926.81, -665.78], [-4929.49, -663.68], [-4930.12, -663.19], [-4932.8, -661.1]], y: [51.58, 53.3, 53.3, 54.92], wide: 3.4, n: [12, 11] };
// Statue: middle and top of the round step, where he looks (degrees from north): scan; the direction also from a photograph with the bridge's tower in it.
export const STATUE = { at: [-4921.38, -688.79], top: 49.72, face: 148 };
export const BENCHES = [[-4925.23, -684.55, 49.85], [-4917.4, -675.4, 50], [-4912.5, -669.7, 50.1], [-4907.6, -664, 50.2]]; // x, z, top
// Boards in the plaza's axes from CENTRE: from u to u, v, ground, top, panels.
export const BOARDS = [[-44.15, -39.2, 30.56, 49.43, 51.8, 3], ...[-66, -64.45, -62.9, -61.35, -59.8].map(u => [u - 0.62, u + 0.62, 32.5, 49.41, 51.41, 1])];
