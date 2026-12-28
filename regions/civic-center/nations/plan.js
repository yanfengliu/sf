// Same axes as the hand-laid brick in squares/nations.ground.js. Each
// point is a centre measured in the 2023 scan. Heights fit the paving of J5.
export const AXIS = [43.389, 2465.57, 0.16511];
const [X, Z, turn] = AXIS, c = Math.cos(turn), s = Math.sin(turn);
export const at = (u, v) => [+(X + u * c + v * s).toFixed(3), +(Z - u * s + v * c).toFixed(3)];
export const MONUMENT = [378.56, 0.02];
export const MARKER = [506.63, -11.06];
export const STONE_TURN = -0.143;
export const STANDARDS = [
  [390.34, -5.85, 16.38], [390.32, 5.9, 16.42],
  [402.13, -5.91, 16.21], [402.12, 5.85, 16.24],
  [413.89, -5.87, 16.03], [413.9, 5.91, 16.06],
  [425.66, -5.88, 15.84], [425.63, 5.91, 15.87],
  [441.51, -5.85, 15.65], [441.53, 5.88, 15.64],
  [453.31, -5.91, 15.48], [453.3, 5.89, 15.44],
  [465.09, -5.9, 15.28], [465.1, 5.93, 15.25],
  [476.85, -5.88, 15.13], [476.88, 5.88, 15.05],
];
export const POLES = [[486.26, -11.54, 15.08], [486.31, 11.58, 15.06]];
