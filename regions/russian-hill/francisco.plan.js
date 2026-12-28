// Francisco Park. Metres west from the opening on Hyde Street, with v to
// the right when descending. The deck crosses the floor of the old reservoir.
const X = -48.2, Z = -239.8, turn = 0.1653;
const c = Math.cos(turn), s = Math.sin(turn);
export const parkAt = (u, v = 0) => [X - c * u - s * v, Z + s * u - c * v];
export const parkLocal = (x, z) => [-(x - X) * c + (z - Z) * s, -(x - X) * s - (z - Z) * c];

// [distance, elevation, number of risers to the next break]. The walk at
// Hyde is 0.43 m higher on J3 than in the survey. Match it at the gate.
// The other four levels are the medians of the 2023 upper returns.
export const parkDeck = [
  [-0.12, 55.19, 0], [0.75, 55.18, 0], [3.32, 55.09, 12],
  [6.65, 53.02, 0], [9.48, 53.02, 13],
  [13.44, 51.00, 0], [16.34, 51.00, 13],
  [20.27, 48.97, 0], [23.09, 48.97, 18],
  [28.58, 46.16, 0], [29.54, 46.15, 0],
];

// Path for the walking graph, top first, in city [x, z, elevation] metres.
export const parkPath = parkDeck.map(([u, y]) => [...parkAt(u), y]);
export function parkHeight(u, v = 0, treads = true) {
  let i = 0;
  while (i < parkDeck.length - 2 && u > parkDeck[i + 1][0]) i++;
  const [a, h, n] = parkDeck[i], [b, k] = parkDeck[i + 1];
  const t = Math.max(0, Math.min(1, (u - a) / (b - a)));
  const f = treads && n ? Math.floor(t * n + 0.5) / n : t;
  const slope = Math.max(0, Math.min(1, (3.32 - u) / (3.32 - 0.75)));
  return h + (k - h) * f - 0.196 * v * slope;
}

// Retire just the old grade-level steps, whose map trace runs beside the deck.
export function parkFlight(p) {
  if (p.length !== 3) return false;
  const near = ([x, z], a, b) => Math.abs(x - a) < 0.12 && Math.abs(z - b) < 0.12;
  const matches = (a, b) => near(a, -48.65, -242.32) && near(b, -74.72, -237.51);
  return near(p[1], -50.82, -241.91) && (matches(p[0], p[2]) || matches(p[2], p[0]));
}

// Lower the coping locally under the deck. The wall still retains the
// sidewalk, with the same footprint and elevations on both sides.
export function parkOpening(walls) {
  return walls.map(w => {
    if (w.id !== 'hyde') return w;
    const line = w.line.map(p => {
      const [u, v] = parkLocal(p[0], p[1]);
      if (Math.abs(u - 0.44) > 0.62 || Math.abs(v) > 1.96) return p;
      const q = p.slice();
      q[4] = Math.min(p[4], p[3] - 0.035, parkHeight(u, v) - 0.045);
      return q;
    });
    return { ...w, line };
  });
}

// At the lower end the path meets the lawn. Leave the rest of the
// reservoir alone, including the ground underneath the open deck.
export function* parkPins() {
  for (const u of [26.6, 27, 27.4, 27.8, 28.2, 28.58, 28.9, 29.24, 29.54, 29.9, 30.3]) {
    for (let i = -6; i <= 6; i++) yield parkAt(u, i * 0.37);
  }
}

export function underPark(x, z, h) {
  if (x < -80 || x > -72 || z < -240 || z > -230) return h;
  const [u, v] = parkLocal(x, z);
  const side = (2.57 - Math.abs(v)) / 0.48;
  const a = Math.max(0, Math.min(1, side, (u - 26.6) / 0.64));
  const y = u < 29.54 ? Math.min(h, h + (parkHeight(u, v, false) - 0.19 - h) * a) : h;
  const t = Math.max(0, Math.min(1, side, (0.73 - Math.abs(u - 29.54)) / 0.67));
  return y + (46.14 - y) * t;
}
