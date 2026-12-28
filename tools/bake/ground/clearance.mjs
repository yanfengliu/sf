// A parked car is centred on its plan outline. Checking its wheels
// alone misses a bumper through a front wall, especially at an angle.
import { SPECS } from '../../../src/world/assets/cars/specs.js';
import { inPoly } from '../lib.mjs';

// Test a wall against the car in the car's frame, clipping to one slab
// at a time. This also finds a narrow corner between two clear wheels.
function crosses(a, b, x, z, c, s, l, w) {
  const ax = a[0] - x, az = a[1] - z, dx = b[0] - a[0], dz = b[1] - a[1];
  let from = 0, to = 1;
  for (const [q, v, half] of [[ax * s + az * c, dx * s + dz * c, l], [ax * c - az * s, dx * c - dz * s, w]]) {
    if (Math.abs(v) < 1e-9) { if (Math.abs(q) > half) return false; continue; }
    const p = (-half - q) / v, r = (half - q) / v;
    from = Math.max(from, Math.min(p, r));
    to = Math.min(to, Math.max(p, r));
    if (from > to) return false;
  }
  return true;
}

export function parkingWalls() {
  const cells = new Map(), cell = x => Math.floor(x / 20);
  function add(ring, id, low = -Infinity, high = Infinity) {
    const xs = ring.map(p => p[0]), zs = ring.map(p => p[1]);
    const x0 = Math.min(...xs) - 4, x1 = Math.max(...xs) + 4, z0 = Math.min(...zs) - 4, z1 = Math.max(...zs) + 4;
    const house = { x0, x1, z0, z1, ring, id, low, high };
    for (let i = cell(x0); i <= cell(x1); i++) for (let j = cell(z0); j <= cell(z1); j++) {
      const k = i * 65536 + j;
      if (!cells.has(k)) cells.set(k, []);
      cells.get(k).push(house);
    }
  }
  function hit(x, z, yaw, model, height = null) {
    const size = SPECS[model], c = Math.cos(yaw), s = Math.sin(yaw);
    const l = size.L / 2 + 0.06, w = size.W / 2 + 0.06;
    for (const h of cells.get(cell(x) * 65536 + cell(z)) ?? []) {
      if (x < h.x0 || x > h.x1 || z < h.z0 || z > h.z1) continue;
      if (height != null && (height > h.high + 0.25 || height + size.H < h.low - 0.25)) continue;
      const r = h.ring;
      if (inPoly(r, x, z)) return h;
      for (let i = 0, j = r.length - 1; i < r.length; j = i++) if (crosses(r[j], r[i], x, z, c, s, l, w)) return h;
    }
    return null;
  }
  return { add, hit };
}

export function homeWalls(houses) {
  const walls = parkingWalls();
  for (const h of houses) {
    const c = Math.cos(h.a), s = Math.sin(h.a);
    walls.add(h.ring.map(([u, v]) => [h.o[0] + u * c + v * s, h.o[1] - u * s + v * c]), h.id, h.y, h.y + h.h);
  }
  return walls;
}
