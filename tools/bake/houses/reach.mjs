// Metres from the middle of a door leaf to the outside face of its wall.
// Both the outline and the opening from openings(r) use the house's axes.
// Steps in the street must finish outside this recess.
import { inPoly } from '../../../src/world/buildings/geo.js';

export function doorReach({ ring }, { a, b, n }) {
  const x = (a[0] + b[0]) / 2, z = (a[1] + b[1]) / 2, [u, v] = n;
  const inside = d => inPoly(ring, x + u * d, z + v * d);
  if (!inside(0.00001)) return 0;
  let reach = 6;
  for (let i = 0, j = ring.length - 1; i < ring.length; j = i++) {
    const p = ring[j], q = ring[i], dx = q[0] - p[0], dz = q[1] - p[1], cross = u * dz - v * dx;
    if (Math.abs(cross) < 1e-9) continue;
    const X = p[0] - x, Z = p[1] - z, d = (X * dz - Z * dx) / cross, t = (X * v - Z * u) / cross;
    // A ray can touch the corner of a bay without leaving the house.
    if (d > 0 && d < reach && t >= -1e-9 && t <= 1 + 1e-9 && !inside(d + 0.00001)) reach = d;
  }
  return reach;
}
