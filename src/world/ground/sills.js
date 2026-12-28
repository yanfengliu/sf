// Street-side ground at the foot of a door. A two-metre height cell can
// span an entire entrance and leave soil above a recessed landing. Give
// the landing its own corners before triangulation. Fit only the adjoining
// lot and pavement, keeping the street, curb and any flight of steps.
import { PLACE } from './facts.js';

const { ROAD, WALK, APRON, LOT } = PLACE;
const cell = x => Math.floor(x / 6);
const key = (a, b) => a * 65536 + b;

export function landings(sills) {
  if (!sills?.length) return null;
  const grid = new Map(), doors = [];
  for (let j = 0; j < sills.length; j += 7) {
    const x = sills[j], z = sills[j + 1], y = sills[j + 2] - 0.035;
    const u = sills[j + 3], v = sills[j + 4], l = Math.hypot(u, v);
    const garage = sills[j + 5] < 0, width = Math.abs(sills[j + 5]), pad = sills[j + 6] < 0, depth = Math.abs(sills[j + 6]);
    if (!l || !width) continue;
    const d = { x, z, y, u: u / l, v: v / l, garage, pad, width, depth };
    doors.push(d);
    const r = Math.hypot(width + 1, depth + (garage ? 4 : 1.5));
    for (let a = cell(x - r); a <= cell(x + r); a++) for (let b = cell(z - r); b <= cell(z + r); b++) {
      const k = key(a, b);
      if (!grid.has(k)) grid.set(k, []);
      grid.get(k).push(d);
    }
  }

  // A walk boundary is a constraint. Points beside it cannot stop one
  // long edge from tilting an entire driveway towards the uphill jamb.
  // Subdivide just those spans that cross a landing, including a landing
  // shared between two sheets. Keep the original ends in both meshes.
  function divisions(ax, az, bx, bz) {
    const dx = bx - ax, dz = bz - az, l2 = dx * dx + dz * dz;
    if (l2 <= 0.25) return 1;
    const list = grid.get(key(cell(ax + dx / 2), cell(az + dz / 2)));
    if (list) for (const { x, z, u, v, width, depth } of list) {
      const X = x + u * (depth + 0.3) - ax, Z = z + v * (depth + 0.3) - az;
      const t = Math.min(1, Math.max(0, (X * dx + Z * dz) / l2));
      const a = t * dx - X, b = t * dz - Z;
      if (Math.abs(a * v - b * u) <= width + 0.75 &&
          Math.abs(a * u + b * v) <= depth + 0.95) return Math.ceil(Math.sqrt(l2) / 0.42);
    }
    return 1;
  }

  function corners(first, add) {
    for (const { x, z, u, v, width, depth, garage, pad } of doors) {
      const rows = [-0.18, depth + 0.36];
      if (depth > 1.2 || pad) rows.push(depth / 2);
      if (pad) rows.push(depth);
      if (garage) rows.push(depth + 2.1, depth + 4);
      const sides = [-width - 0.1, width + 0.1];
      // A triangle from behind a wide door can otherwise reach right
      // through the lip, even if both ends sit at the proper height.
      const lip = garage || pad ? [...sides, -0.68 * width, 0, 0.68 * width] : sides;
      for (const s of rows) for (const a of s <= depth + 0.4 ? lip : sides) {
        const X = x + s * u - a * v, Z = z + s * v + a * u, k = first.at(X, Z);
        if (k === LOT || k === WALK || k === APRON) add(X, Z, k, 0.07, 0.16);
      }
    }
  }

  function fit(X, Z, used, lot, walk) {
    for (let q = 0; q < X.length; q++) {
      const mask = used[q];
      if (mask & 1 << ROAD || !(mask & (1 << LOT | 1 << WALK | 1 << APRON))) continue;
      const list = grid.get(key(cell(X[q]), cell(Z[q])));
      if (!list) continue;
      let low = -Infinity, high = Infinity;
      for (const { x, z, u, v, width, depth, garage, pad, y } of list) {
        const dx = X[q] - x, dz = Z[q] - z, run = dx * u + dz * v;
        const side = Math.abs(dx * v - dz * u) - width - (pad ? 0.42 : 0.14);
        const across = Math.max(side, -run - 0.25, 0);
        const past = Math.max(run - depth - 0.4, 0);
        const r = Math.hypot(across, past / (garage ? 3.6 : 1));
        if (r >= 1) continue;
        const h = y + Math.hypot(across, past * (garage ? 0.22 : 1)) / (1 - r * r);
        high = Math.min(high, h);
        // A driveway can be below the slab as well as above it. Blend
        // back down the slope on both sides of the wheel tracks.
        if (garage || pad) low = Math.max(low, 2 * y - h);
      }
      if (high === Infinity) continue;
      if (mask & 1 << LOT) lot[q] = Math.min(high, Math.max(low, lot[q]));
      if (mask & (1 << WALK | 1 << APRON)) walk[q] = Math.min(high, Math.max(low, walk[q]));
    }
  }
  return { corners, divisions, fit };
}
