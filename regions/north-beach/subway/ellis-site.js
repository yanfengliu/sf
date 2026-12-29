import { TURN, axis, back, base, clear, deck, edge, end, local, low, lower, motor, north, recess, rect, ring, shop, sill, south, split, start, stop, whole, world } from './ellis-plan.js';

const divide = (south + split) / 2;
const walls = [
  lower, whole,
  rect(end - 0.32, divide - 0.032, start + 0.29, divide + 0.032),
  rect(end - 0.35, split - 0.074, start + 0.35, split + 0.059),
  rect(2.84, north, edge(north) + 0.136, north + 0.91),
  rect(2.82, south - 0.207, edge(south) + 0.092, south),
];
const view = (u, v, y, x, z, h) => {
  const [X, Z] = world(x, z);
  return { at: world(u, v), y, look: [X, h, Z], fov: 63 };
};
const visit = {
  plan: {
    name: 'Powell and Union Square stations', floor: 'Ellis Street hall',
    loops: [ring([...recess].reverse())],
    gates: [world(edge(-3.21) - 0.06, -3.21)],
    stairs: ring([[(start + end) / 2, (split + divide) / 2], [(motor + stop) / 2, axis]]),
  },
  outside: view(6.34, -3.211, 14.57, 1.45, -3.24, 14.51),
  inside: view(1.48, -3.228, base + 1.68, -5.22, -3.13, 11.3),
  contains(x, y, z) {
    const [u, v] = local(x, z);
    return y > low - 0.1 && y < clear && v > north && v < south && u > back && u < edge(v);
  },
};
const [x, z] = world(edge(-3.21), -3.21);
const entrance = ring(rect(back, north, 3.43, south));
export const ellis = {
  id: 'ellis-station', name: 'Powell and Union Square stations',
  text: 'At Ellis Street the entrance to Powell Street Station also leads to the T Third Street line.',
  at: world(-4.05, -3.545), ground: low - 0.48, top: 8.29, r: 8.58,
  flat: true, free: true, face: [Math.cos(TURN), -Math.sin(TURN)],
  openGround: [shop], ring: entrance, picks: [{ ring: entrance, top: clear }],
  walls: walls.map(ring), wallHouses: [shop, shop], wallBases: [null, clear],
  wallTops: [24.48, 24.48, 14.11, 14.11, clear, clear],
  visit, deck, doors: [[x, sill(-3.21), z, 80.58]],
  open: () => import('./ellis.js'),
};
