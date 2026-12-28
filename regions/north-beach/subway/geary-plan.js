import { AT, TURN } from '../union-plan.js';
import { run } from './flight.js';

// Use the same axes as the square, without rounding the stair corners
// to centimetres before they meet the stainless steel and glass.
export { AT, TURN };
const c = Math.cos(TURN), s = Math.sin(TURN);
export const world = (u, v) => [AT[0] + c * u + s * v, AT[1] - s * u + c * v];
export const local = (x, z) => [c * (x - AT[0]) - s * (z - AT[1]), s * (x - AT[0]) + c * (z - AT[1])];
export const ring = P => P.map(p => world(...p));
export const rect = (a, b, x, z) => [[a, b], [x, b], [x, z], [a, z]];

// Both flights descend to the east. Leave an intermediate landing for
// the fixed stair and a short flat run at the foot of the moving one.
export const hall = 19.44, low = 12.44, west = 23.55, east = 40.16;
export const mouth = 35.93, seam = 30.46, screen = 40.19;
export const first = 26.1, n = 25, pitch = 0.248, mid = first + (n - 1) * pitch;
export const next = mid + 1.075, foot = next + (n - 1) * pitch;
export const yAt = i => hall - (hall - low) * i / (n * 2);
export const motor = 26.43, end = motor + run(hall - low);
export const axis = 31.73, width = 1.16, north = 30.65, split = 32.64, south = 35.17, middle = 34.06;
export const top = u => 22.9 - (u - 24.7) * 0.0093;
export const step = 23.42, wide = 0.359, rise = i => 22.305 + i * (top(step + 3 * wide) - 22.305) / 4;
export const ramp = u => top(31.05) - Math.min(1, Math.max(0, (u - 31.05) / 7.11)) * (top(31.05) - 22.29);

// The walkable part of the station roof. North of the seam the same
// surface is ordinary paving. Below the seam is the concourse.
export function deck(x, z, from = Infinity) {
  const [u, v] = local(x, z), high = top(u);
  if (u >= west && u <= east && v >= seam - 0.004 && v <= mouth && from > high - 0.4) return high;
  if (u >= motor && u <= end && v >= north && v < split) return hall - (hall - low) * (u - motor) / (end - motor);
  return null;
}
