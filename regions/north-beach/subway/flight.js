import { PITCH } from '../../soma/entrances/rise.js';
import { SLOPE } from '../../soma/entrances/plan.js';

// Same datum, measured slope, comb length and moving profile for both
// levels of detail. The moving stairs advance one 40 cm tread a second.
export const run = drop => drop / SLOPE;
export function flight([x, z], turn, high, low, width, down = false) {
  const drop = high - low, top = -0.6;
  const count = Math.ceil((run(drop) + 0.45 - top) / PITCH);
  return { x, z, y: high + 0.016, turn, top, start: 0, foot: top + count * PITCH, count,
    left: -width / 2, right: width / 2, drop, down };
}
