// The de Young Museum's plan and heights, fitted to the laser points of 2023 (notes.md). Its own axes: u along the front to the north-east, v towards the concourse in the south-east, heights above the sea.
export const PLACE = [-4309.5, 3354.75, 0.7330], WEST = -58.3, FOOT = 74.6;
const c = Math.cos(PLACE[2]), s = Math.sin(PLACE[2]);
export const world = P => P.map(([u, v]) => [+(PLACE[0] + u * c + v * s).toFixed(2), +(PLACE[1] - u * s + v * c).toFixed(2)]);
export const spot = (u, v, y) => [PLACE[0] + u * c + v * s, y, PLACE[1] - u * s + v * c];
export const lerp = (T, x) => { if (x <= T[0][0]) return T[0][1]; for (let i = 1; i < T.length; i++) if (x <= T[i][0]) { const [a, p] = T[i - 1], [b, q] = T[i]; return p + (q - p) * (x - a) / (b - a); } return T.at(-1)[1]; };
export const front = u => 40.2 - 0.0054 * u, EAST = v => 70.634 + 0.0054 * v; // the planes of the front and of the east wall
// Top of the walls and underside of the roof that juts out in the west: both change along the house only.
export const TOP = [[-74.34, 86.87], [-69.8, 87.5], [-65.9, 87.92], [-61.9, 88.38], [-59, 88.67], [-50, 89.08], [-41, 89.5], [-32, 89.9], [-26, 90.12], [-20, 89.9], [-11, 89.7], [-2, 89.35], [10, 88.97], [22, 88.59], [40, 88.03], [55, 87.57], [70, 87.08]];
export const UNDER = [[-74.34, 84.1], [-69.8, 84.5], [-65.9, 84.75], [-61.9, 85.2], [WEST, 85.6]];
export const top = u => lerp(TOP, u), under = u => lerp(UNDER, u), deck = u => top(u) - 0.12, edge = u => top(u) - 0.1; // the outer walls end level with the roof, round the courts runs a curb
// The slanting wall under the front: from the front back to the fold beside the passage, and out again to the corner.
export const A3 = [12.3, front(12.3)], FOLD = [35.2, 36], CORNER = [70.85, front(70.85)], TIP = [-74, front(-74)];
// Courts, left to right as seen from inside. Two of them open to the west below the roof.
export const GARDEN = [[-69, -12.85], [-23, -12.8], [-8, -7.4], [-8.5, -6.9], [-58.5, -6.8]], TRIANGLE = [[-70.3, 8.6], [-28.5, 16.2], [-70.3, 23.9]], ENTRY = [[17.3, 10.3], [32.7, 7.5], [54.9, 15.5], [32.9, 23.7], [17.3, 20.7]];
export const PASS = { w0: [26.87, 37.36], w1: [26.55, 22.48], e0: [35.2, 36], e1: [35.4, 22.77], top: 79.13 };
export const WEDGE = [[70.626, -1.4], [32.5, -1.3], [0, -7.2], [0, -7.7], [58.29, -7.97]], TOWER = [[58.29, -8], [70.5, -8], [70.5, -36.28], [58.29, -36.28]], BACK = [-74.34, -35.63];
// The side entrance: a room cut into the house between two walls that run to a point; its glass and its ceiling end at these heights.
export const NOOK = { a: [70.737, 19], b: [58.4, 15.15], c: [70.699, 12], glass: 79.8, top: 86.75 };
// The roof seen from above, without the tower.
export const ROOF = [TIP, CORNER, ...WEDGE, TOWER[0], TOWER[3], BACK];
// The walls as one stands before them, all in one line: every court can be walked into.
const at = (P, q, u) => { const k = (u - P[0]) / (q[0] - P[0]); return [u, P[1] + (q[1] - P[1]) * k]; };
export const HOUSE = [[WEST, front(WEST)], A3, PASS.w0, PASS.w1, ENTRY[4], ENTRY[0], ENTRY[1], ENTRY[2], PASS.e1, PASS.e0, CORNER, NOOK.a, NOOK.b, NOOK.c, ...WEDGE, TOWER[1], TOWER[2], [WEST, -35.7], at(GARDEN[0], GARDEN[1], WEST), GARDEN[1], GARDEN[2], GARDEN[3], [WEST, -6.8], at(TRIANGLE[0], TRIANGLE[1], WEST), TRIANGLE[1], at(TRIANGLE[2], TRIANGLE[1], WEST)];
