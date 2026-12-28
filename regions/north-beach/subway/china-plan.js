import { run } from './flight.js';

// Chinatown Station. u runs east along Washington Street, v south along
// Stockton Street. All heights in metres above the sea. See notes.md.
export const AT = [994.75, 752], TURN = 9.42 * Math.PI / 180;
const c = Math.cos(TURN), s = Math.sin(TURN);
export const world = (u, v) => [AT[0] + c * u + s * v, AT[1] - s * u + c * v];
export const local = (x, z) => [c * (x - AT[0]) - s * (z - AT[1]), s * (x - AT[0]) + c * (z - AT[1])];
export const ring = P => P.map(p => world(...p));
export const rect = (a, b, x, z) => [[a, b], [x, b], [x, z], [a, z]];
export const hall = 35.08, passage = 31.84, side = 35.85;
export const turn = 39.75, terrace = 40.41, plaza = 41.09, join = 11.28;
export const edge = v => 5.28 - 0.16 * (v - 6);
export const west = -1.34, upper = -19.78;
export const mouth = [[12.36, upper], [12.36, -4.86], [edge(-3.14), -3.14]];
// Flight on the street, a level rest between its two parts. Boundaries
// are the outer edges of risers, in increasing u (the downhill direction).
export const outdoor = [
  { start: 5.28, width: 0.31, n: 6, high: turn, low: 38.69 },
  { start: 8.74, width: 0.31, n: 9, high: 38.69, low: 37.09 },
];
export const toe = f => f.start + (f.n - 1) * f.width;
export const yAt = (f, i) => f.high + i / f.n * (f.low - f.high);
export function flightHeight(t, f) {
  return yAt(f, Math.min(f.n, Math.max(0, 1 + Math.floor((t - f.start) / f.width))));
}
// On the plaza the four steps cross the paving at a slight angle. A
// gently rising passage beside the top four treads serves the lifts.
export const steps = [
  { start: -0.95, width: 0.42, n: 4, high: plaza, low: terrace },
  { start: 13.87, width: 0.43, n: 4, high: terrace, low: turn },
];
export const cross = (v, u) => v - 0.16 * u;
export const lane = [west, 0.38], slope = v => terrace + Math.max(0, Math.min(1, (6.68 - v) / 8.13)) * (plaza - terrace);
export const delta = t => (edge(0) - 0.16 * t) / (1 - 0.16 * 0.16);
export const beam = [5.55, -9.46], radius = 4.57;
export const posts = [[2.88, -12.78], [8.22, -12.78], [2.88, -6.14], [8.22, -6.14]];
// Upper walk over the station. At the join the roof meets the ground
// on the south side, at exactly the same level as the second landing.
function roof(u, v) {
  if (u < west || v < upper || v > join + 0.005) return null;
  const east = v < mouth[1][1] ? mouth[1][0] : v < mouth[2][1]
    ? 12.36 + (v + 4.86) * (mouth[2][0] - 12.36) / 1.72 : edge(v);
  if (u > east) return null;
  return u < lane[1] ? slope(v) : flightHeight(v + 0.16 * u, steps[0]);
}
export function deck(x, z, from = Infinity) {
  const [u, v] = local(x, z), high = roof(u, v);
  if (high != null && from > high - 0.4) return high;
  if (u >= escalators[0] && u <= escalators[1] && v >= inside.start && v <= end) {
    return hall - (hall - passage) * (v - inside.start) / (end - inside.start);
  }
  return null;
}
// A twin escalator and a parallel fixed stair run under the glass
// skylight. The last part of the descent is beyond sight of the street.
export const inside = { start: -4.88, width: 0.327, n: 19, high: hall, low: passage };
export const escalators = [6.22, 11.52], fixed = [-0.21, 2.36], ramp = [2.65, 5.9];
export const end = inside.start + run(hall - passage);
export const lanes = [7.34, 10.4], wide = 1.24;
export const hallRamp = v => hall + (side - hall) * Math.min(1, Math.max(0, (v + 4.88) / 11.27));
