// Plain numbers of the branch library on Columbus Avenue, for famous.js and library.js. World metres; heights above the sea.
// Corners left to right as seen from outside: Columbus and Lombard, the point in the south, Lombard and Mason. The sides that follow from them: Columbus Avenue, the closed end of Mason Street, Lombard Street.
// The roof ends where the laser scan of 2023 falls to the ground. The walls stand on the outline of the open map, laid a metre further east as the courts beside it are; so the roof reaches 0.7 m over them on all three sides.
export const WALLS = [[536.2, -135.95], [574.84, -102.89], [568.42, -141.0]], ROOF = [[534.64, -136.42], [576.14, -100.91], [569.08, -141.76]];
export const roofAt = (x, z) => 17.2 + 0.0733 * (z + 140) + 0.0115 * (x - 555);
// The ground along the three walls, from left to right: Columbus Avenue, the closed end of Mason Street, Lombard Street. t: 0 to 1 along the wall.
const GROUND = [[8.95, 9.25, 9.86, 10.39, 11.05, 11.86, 12.7], [12.7, 12.48, 11.9, 11.1, 10.31, 9.65, 9.62], [9.62, 9.55, 9.47, 9.35, 9.15, 9.0, 8.9]];
export const land = (side, t) => { const L = GROUND[side], k = Math.min(L.length - 1.001, Math.max(0, t * (L.length - 1))), i = Math.floor(k); return L[i] + (L[i + 1] - L[i]) * (k - i); };
export const DOORS = [{ side: 0, at: 0.42, y: 10.32 }, { side: 1, at: 0.6, y: 10.62 }];
