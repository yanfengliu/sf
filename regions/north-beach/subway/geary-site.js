import { TURN, axis, deck, east, end, first, hall, local, low, mid, middle, motor, mouth, north, rect, ring, screen, seam, south, split, west, world } from './geary-plan.js';

const walls = [], wallTops = [], wallBases = [];
const block = (u, v, x, z, high, base = null) => {
  walls.push(ring(rect(u, v, x, z)));
  wallTops.push(high);
  wallBases.push(base);
};
// The low hall ends against the garden, beneath the upper walk.
block(west, seam, 23.99, mouth, 22.52);
block(22.704, mouth - 0.17, west, mouth, 22.43);
block(west, seam - 0.29, east, north, 22.42);
block(screen + 0.055, north, screen + 0.114, south + 0.14, 22.45);
block(first - 0.13, south, east, south + 0.18, 20.85);
block(31.4, south + 0.18, east, mouth, 22.49);
block(25.49, split - 0.14, 39.31, split + 0.045, 20.91);
block(first - 0.29, middle - 0.04, 39.48, middle + 0.04, 20.91);
block(23.79, mouth - 0.14, 24.27, mouth + 0.18, 22.21);
block(31.26, mouth - 0.14, 31.75, mouth + 0.18, 22.21);
// The two enclosures beside the lift stop walkers at both heights.
block(31.59, 35.29, 34.26, 37.94, 24.8);
block(34.26, 35.29, 37.1, 36.66, 23.54);
block(37.1, 35.29, 39.94, 37.94, 24.8);
block(31.59, 34.34, 39.94, 35.29, 24.8, 22.2);
// Side rails and the two wings of the grade-level ramp.
const rail = (a, b, u, v) => block(a, b, u, v, 23.98, 22.43);
rail(west, 28.77, west + 0.095, mouth);
rail(west, mouth - 0.095, 31.68, mouth);
rail(39.83, mouth - 0.095, east, mouth);
rail(east - 0.105, 28.59, east, mouth);
rail(31.39, 28.61, 39.21, 28.71);
rail(31.39, 26.97, 37.07, 27.08);
block(west, 25.05, 37.99, 25.69, 23.3);
block(39.32, 26.02, 39.48, 26.18, 27.23);

const view = (u, v, y, x, z, h) => {
  const [X, Z] = world(x, z);
  return { at: world(u, v), y, look: [X, h, Z], fov: 64 };
};
const visit = {
  plan: {
    name: 'Union Square / Market Street Station', floor: 'Geary Street hall',
    loops: [ring([[23.99, north], [screen, north], [screen, south],
      [31.4, south], [31.4, mouth], [23.99, mouth]])],
    gates: [world(25.26, mouth - 0.06)],
    stairs: ring([[(first + mid) / 2, (split + middle) / 2], [(motor + end) / 2, axis]]),
  },
  outside: view(25.19, 38.99, 21.15, 25.18, 30.96, 20.91),
  inside: view(25.08, 33.22, hall + 1.68, 31.66, 32.94, 17.82),
  contains(x, y, z) {
    const [u, v] = local(x, z);
    if (y < low - 0.1 || y > 22.36 || v < north || v > mouth) return false;
    return u > 23.99 && u < (v > south ? 31.4 : screen);
  },
};
const door = (u, v, y) => {
  const [x, z] = world(u, v);
  return [x, y, z, 170.58];
};
export const geary = {
  id: 'union-square-station', name: 'Union Square / Market Street Station',
  text: 'The north entrance to the T Third Street line is under Union Square.\nFrom Geary Street, turn right inside the hall for the stairs.',
  at: world(31.74, 32.64), ground: low - 0.46, top: 13.22, r: 11.67,
  flat: true, free: true, face: [Math.sin(TURN), Math.cos(TURN)],
  walls, wallBases, wallTops, deck, visit,
  ring: ring([[west, 25.04], [east, 25.04], [east, 38.03], [31.64, 38.03], [31.64, 37.34], [west, 37.34]]),
  doors: [door(25.26, mouth, hall), door(35.58, 36.72, 19.35)],
  open: () => import('./geary.js'),
};
