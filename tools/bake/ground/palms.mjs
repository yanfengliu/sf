// The 2023 point cloud measured the excavation for block C3.4, down
// at tide level. Meet the existing street heights on both ground
// sheets and in the distant elevation grid. u is east into the block,
// v runs south along the Avenue of the Palms. See regions/islands/notes.md.
import { local, garage, garden, lobby, main, world } from '../../../regions/islands/portico.js';
import { LINE, PLACE } from '../../../src/world/ground/facts.js';

const ramp = t => t <= 0 ? 0 : t >= 1 ? 1 : t * t * (3 - 2 * t);

export function palmGrade({ v: heights, x0, z0, W, H, res }) {
  const first = Math.max(0, Math.floor((3975 - x0) / res)), last = Math.min(W, Math.ceil((4082 - x0) / res));
  for (let j = Math.max(0, Math.floor((-2280 - z0) / res)); j < Math.min(H, Math.ceil((-2141 - z0) / res)); j++) {
    const z = z0 + (j + 0.5) * res;
    for (let i = first; i < last; i++) {
      const x = x0 + (i + 0.5) * res;
      const [u, v] = local(x, z);
      const inside = Math.min(u + 5.95, 59 - u, 87.7 - v, v + 0.404 * u + 1.8);
      if (inside <= 0) continue;
      const inward = v + .404 * u;
      const back = 4.22 + 0.46 * ramp(u / 58) - 0.12 * ramp((v - 58) / 30);
      const y = 4.23 + (back - 4.23) * ramp((inward - 5.8) / 8);
      const t = j * W + i;
      heights[t] += (y - heights[t]) * ramp(inside / 2.4);
    }
  }
}

// Suppress retaining faces that existed only because of the excavation.
export function palmWalls(lines) {
  for (const l of lines) if (l.k === LINE.LOT) {
    l.p.forEach(([x, z], i) => {
      const [u, v] = local(x, z);
      if (u > -6 && u <= 60 && v + u * 0.404 > -2 && v < 88) l.up[i] = 0;
    });
  }
}

// Give all four thresholds their own points, even where an edge
// crosses a long triangle. Keep the ramp in line with the garage.
export function palmSills(name) {
  if (name !== 'N1' && name !== 'N2') return [];
  const doors = name === 'N1' ? [lobby, garage, garden] : [main, garden];
  return doors.map(d => {
    const [u, v] = d.at, [a, b] = d.aim, [x, z] = world(u, v);
    const [q, r] = world(u + a, v + b);
    return { x, z, y: d.y, out: [q - x, r - z], kind: d === garage ? 'garage' : 'door',
      width: d.width, pad: true, recess: d === garage ? 1.45 : .92 };
  });
}

export function palmDrive(name, drives) {
  if (name !== 'N1') return;
  const [u, v] = garage.at, [a, b] = garage.aim;
  const [x, z] = world(u + a * 5.92, v + b * 5.92);
  if (!drives.some(([q, r]) => Math.hypot(x - q, z - r) < 2))
    drives.push([x, z, garage.width / 2 + .12, 0, 0]);
}

// Johnson's walking line runs 5.23 m out from the facade. The old
// temporary curb at 4.56 m put walkers in the parked row. Carry the
// walk past the driveway and crossing and taper back at each end.
export const walkEdge = 5.9;
export function johnsonPoint(along, out) {
  const [u, v] = garage.at, [a, b] = garage.aim;
  return world(u + out * a - along * b, v + out * b + along * a);
}
export function johnsonSlot(x, z) {
  const [u, v] = garage.at, [a, b] = garage.aim, [r, t] = local(x, z);
  return [-(r - u) * b + (t - v) * a, (r - u) * a + (t - v) * b];
}

export function palmCurb(name, lines, map, x0, z0, cross) {
  if (name !== 'N1') return;
  const side = lines.find(l => l.k === LINE.CURB && l.p.some(p => {
    const [s, t] = johnsonSlot(...p);
    return Math.abs(s + 41.49) < .15 && Math.abs(t - 4.56) < .15;
  }));
  if (!side) throw Error('Recheck Johnson sidewalk');
  const j = side.p.findIndex(p => Math.abs(johnsonSlot(...p)[0] + 41.49) < .15);
  const [start, a] = johnsonSlot(...side.p[j]), [end, b] = johnsonSlot(...side.p[j + 1]);
  if (Math.abs(end - 14.71) > .15 || Math.abs(b - 4.56) > .15)
    throw Error('Johnson curb layout changed');
  const left = -34, right = 10.8;
  side.p.splice(j + 1, 0, johnsonPoint(left, walkEdge), johnsonPoint(right, walkEdge));
  side.up.splice(j + 1, 0, 0, 0);
  for (let z = -2277; z < -2222; z++) for (let x = 3975; x < 4029; x++) {
    const [s, t] = johnsonSlot(x + .5, z + .5);
    if (s < start || s > end || t < 4.52) continue;
    const reach = s < left ? a + (walkEdge - a) * (s - start) / (left - start)
      : s > right ? b + (walkEdge - b) * (end - s) / (end - right) : walkEdge;
    if (t < reach) map.v[(z - z0) * map.W + x - x0] = PLACE.WALK;
  }
  let found = false;
  for (const c of cross) {
    const { q, t } = c;
    const [s, out] = johnsonSlot(...q);
    if (Math.abs(s - 8.55) > .3 || Math.abs(out - 11.21) > .3) continue;
    const towards = johnsonSlot(q[0] + t[0], q[1] + t[1])[1] - out;
    if (Math.abs(towards) < .95) throw Error('Recheck crossing direction');
    const d = (walkEdge - out) / towards;
    c[d < 0 ? 'r0' : 'r1'] = Math.abs(d);
    found = true;
  }
  if (!found) throw Error('Recheck the Johnson crossing');
}
