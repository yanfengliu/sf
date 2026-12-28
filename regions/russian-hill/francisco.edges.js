import { parkAt, parkDeck, parkLocal } from './francisco.plan.js';

// Flight widths from the upper returns, including their stringers. Looking
// down, the landing just inside the gate projects farther to the right.
export const parkBands = parkDeck.slice(0, -1).map(([a, , n], i) => {
  const b = parkDeck[i + 1][0];
  const l = n || i < 2 ? -1.15 : -2.03, r = n || !i ? 1.10 : 1.97;
  return { a, b, l, r };
});

// Include a little extra clearance for a tree crown or a wide object as needed.
export function byParkDeck(x, z, pad = 0) {
  const [u, v] = parkLocal(x, z);
  return parkBands.some(({ a, b, l, r }) => u >= a - pad && u <= b + pad && v >= l - pad && v <= r + pad);
}

// Railings follow both sides through the turns, leaving both ends open.
// The last short apron meets the lawn path beyond the ends of the rails.
export function parkRail(side) {
  const out = [];
  for (const { a, b, l, r } of parkBands.slice(0, -1)) {
    const v = side < 0 ? l + 0.043 : r - 0.043;
    if (!out.length || v !== out.at(-1)[1]) out.push([a, v]);
    out.push([b, v]);
  }
  return out;
}
export function parkWalls(side) {
  const line = parkRail(side), strips = [];
  for (let i = 1; i < line.length; i++) {
    const [x, z] = line[i - 1], [u, v] = line[i];
    const x0 = Math.min(x, u) - 0.045, x1 = Math.max(x, u) + 0.045;
    const z0 = Math.min(z, v) - 0.045, z1 = Math.max(z, v) + 0.045;
    const ring = [parkAt(x0, z0), parkAt(x0, z1), parkAt(x1, z1), parkAt(x1, z0)];
    strips.push([...ring, ring[0]]);
  }
  return strips;
}
