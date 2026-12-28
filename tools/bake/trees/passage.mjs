// The older survey puts four large shrubs on the new walk.
// Keep the four places along it, pruning into the new beds.
import { local, world } from '../../../regions/islands/portico.js';
export const passage = [
  [57.91, 4.1, 1.1, .5], [57.96, 8.12, .9, .5],
  [57.87, 12.57, 1.2, .6], [57.95, 21.08, 1, .5],
].map(([u, v, h, r]) => [...world(u, v), h, r, 1]);

export function passageBeds(out, [x0, z0, x1, z1]) {
  for (let i = out.length - 1; i >= 0; i--) {
    const [u, v] = local(out[i][0], out[i][1]);
    if (u > 54.8 && u < 59.1 && v > -15 && v < 74.5) out.splice(i, 1);
  }
  for (const [x, z, ...size] of passage)
    if (x >= x0 && z >= z0 && x < x1 && z < z1) out.push([x, z, ...size]);
}
