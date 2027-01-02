// The Music Concourse in its own axes: from the middle of the large fountain u runs to the north-east, v to the south-east, towards the Academy of Sciences. Fitted to the laser points of 2023 (notes.md).
export const MID = [-4200, 3448], U = [0.745476, -0.666532], V = [0.666532, 0.745476], TURN = Math.atan2(V[0], V[1]);
export const spot = (u, v) => [+(MID[0] + u * U[0] + v * V[0]).toFixed(2), +(MID[1] + u * U[1] + v * V[1]).toFixed(2)];
export const back = (x, z) => { const a = x - MID[0], b = z - MID[1]; return [a * U[0] + b * U[1], a * V[0] + b * V[1]]; };
