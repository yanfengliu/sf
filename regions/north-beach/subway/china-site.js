import { AT, TURN, deck, edge, end, fixed, hall, inside, join, lane, lanes, local, mouth, plaza, posts, rect, ring, side, toe, upper, west, world } from './china-plan.js';

export const benches = [[1.42, -16.69], [1.59, -15.06], [4.92, -16.8],
  [9.31, -16.84], [9.25, -15.08], [3.43, 4.22], [3.01, 6.23], [2.42, 8.57]];
const walls = [], wallTops = [], wallBases = [];
function obstruction(p, top, base = null) {
  walls.push(ring(p));
  wallTops.push(top);
  wallBases.push(base);
}
const block = (a, b, u, v, h, y) => obstruction(rect(a, b, u, v), h, y);
function rail([a, b], [u, v], top, base) {
  const width = 0.065 / Math.hypot(u - a, v - b), x = (b - v) * width, z = (u - a) * width;
  obstruction([[a + x, b + z], [u + x, v + z], [u - x, v - z], [a - x, b - z]], top, base);
}

// Leave the two gates open beneath the terrace. The service door from
// Washington Street sits above the lobby floor on its uphill side.
block(-8, upper, -0.41, -5.15, 43.94);
block(-4, -13.6, -0.34, -5.45, 46.52);
block(-8, -5.15, -1.56, 21.16, 43.82);
block(-1.56, -5.15, -0.2, 3.9, 40.76);
block(-1.56, 3.9, 2.42, 6.43, 40.02);
block(-1.56, 6.43, -0.54, join, 40.15);
block(-0.47, upper, 12.35, -19.39, 41.08);
block(12.07, -19.39, 12.37, -18.21, 41.08);
block(12.07, -11.34, 12.37, -4.83, 41.08);
block(11.42, -4.97, 11.71, 5.46, 39.25);
block(5.49, 3.78, 11.64, 5.49, 38.88);
block(2.2, -5.07, 2.53, 3.83, 36.74);
block(-0.22, 3.79, 2.48, 4.21, 36.62);
block(5.81, -6.35, 6.7, 3.82, 36.71);
block(7.91, -6.35, 9.82, 3.82, 36.71);
block(11, -6.35, 11.47, 3.82, 36.71);
rail([5.51, 5.35], [5.28, 6.38], 39.65);
rail([edge(10.48), 10.48], [edge(join), join], 39.92);
block(-0.6, join - 0.16, 4.45, join, 39.52);

// The four supports, upper benches, ramp and glass balustrade are
// exclusively on the deck. The hall underneath stays open for walking.
for (const [x, z] of posts) block(x - 0.11, z - 0.11, x + 0.11, z + 0.11, 44.63, plaza - 0.08);
for (const [x, z] of benches) block(x - 0.59, z - 0.53, x + 0.59, z + 0.53, z < 0 ? 42.35 : 41.69, 40.2);
const rim = [[west, upper], ...mouth, [edge(join), join], [edge(join), 16.1]];
for (let i = 1; i < rim.length; i++) rail(rim[i - 1], rim[i], 42.47, 39.42);
rail([lane[1], -1.24], [lane[1], 6.45], 42.25, 40.13);
block(west - 0.27, -5.12, west + 0.11, 20.99, 42.82, 39.43);
block(-1.42, 20.99, 11.91, 21.15, 41.07);
block(4.42, join - 0.05, 11.58, 16.14, 40.06);
block(4.38, 15.95, 11.73, 16.23, 40.68);

const gate = (x, z, h) => { const [X, Z] = world(x, z); return [X, h, Z, 80.58]; };
// Both views look through the same gate. Its outside is on the sidewalk
// so leaving is possible even if the ticket hall is not loaded yet.
const view = (x, y, z, u, h, v) => {
  const [X, Z] = world(u, v);
  return { at: world(x, z), y, look: [X, h, Z], fov: 61 };
};
const visit = {
  plan: {
    name: 'Chinatown Station', floor: 'Ticket hall',
    loops: [ring([[-0.54, -19.39], [12.22, -19.39], [12.22, -4.86], [11.52, -4.86],
      [11.52, 3.96], [5.82, 3.96], [5.82, 6.39], [edge(6.39), 6.39], [edge(join), join], [-0.54, join]])],
    gates: ring([[12.19, -14.74], [edge(8.47) - 0.06, 8.47]]),
    stairs: ring([[(fixed[0] + fixed[1]) / 2, (inside.start + toe(inside)) / 2],
      ...lanes.map(u => [u, (inside.start + end) / 2])]),
  },
  outside: view(14.86, 36.64, -14.7, 5.27, 36.72, -14.69),
  inside: view(8.12, 36.76, -14.51, 6.68, 36.23, -5.68),
  contains(x, y, z) {
    if (y < 31.72 || y > 39.69) return false;
    const [u, v] = local(x, z);
    if (v < -19.39 || v > join || u < -0.54) return false;
    if (v < -4.86) return u < 12.22;
    if (v < 3.96) return u < 11.52;
    return u < (v < 6.39 ? 5.82 : edge(v));
  },
};
export const station = {
  id: 'chinatown-station', name: 'Chinatown Station',
  text: 'The T Third Street line ends here beneath Stockton Street.\nEnter from the corner of Washington Street, or take the outside stairs to the plaza.',
  at: AT, ground: 31.45, top: 15.25, r: 25.3, flat: true, face: [Math.cos(TURN), -Math.sin(TURN)],
  over: [AT], walls, wallBases, wallTops, deck, visit,
  ring: ring([[-8, upper], ...mouth.slice(0, 2), [11.71, 5.46], [5.38, 5.46], [edge(join), join],
    [11.6, 15.3], [11.6, 21.15], [-8, 21.15]]),
  doors: [gate(12.19, -14.74, hall), gate(4.92, 8.47, side)],
  open: () => import('./china.js'),
};
