// Public passage between the east end of Beach Street and the upper
// court. Same frame as the brick works in assets/landmarks/ghirardelli.js.
export const COURT = [-303, -483.1, 0.171];
const [X, Z, turn] = COURT, c = Math.cos(turn), s = Math.sin(turn);
export const courtAt = (u, v) => [X + c * u + s * v, Z - s * u + c * v];
export const courtLocal = (x, z) => [(x - X) * c - (z - Z) * s, (x - X) * s + (z - Z) * c];

// Plan rectangles, from high to low. A flight descends either east (+u)
// or north (-v). Elevations are medians of the 2023 returns at the turns.
export const courtBands = [
  [46.19, 48.56, -24.09, -18.61, 16.86],
  [48.56, 56.73, -26.97, -18.61, 16.86],
  [46.19, 48.56, -26.97, -24.09, 16.86, 15.58, 8, 'north'],
  [46.19, 48.56, -29.27, -26.97, 15.58],
  [48.56, 51.32, -29.27, -26.97, 15.58, 14.38, 8, 'east'],
  [51.32, 53.46, -29.27, -26.97, 14.38],
  [51.32, 53.46, -33.12, -29.27, 14.38, 12.86, 10, 'north'],
  [51.32, 54.26, -35.69, -33.12, 12.86],
  [54.26, 59.53, -35.69, -33.12, 12.86, 10.59, 15, 'east'],
  [59.53, 62.04, -35.69, -33.12, 10.59],
  [59.53, 62.04, -38.48, -35.69, 10.59, 9.34, 8, 'north'],
  [59.53, 62.04, -41.65, -38.48, 9.34],
];

export function courtLevel(band, u, v, treads = true) {
  const [u0, u1, v0, v1, y, h, n, direction] = band;
  if (!n) return y;
  const f = direction === 'north' ? (v1 - v) / (v1 - v0) : (u - u0) / (u1 - u0);
  const t = Math.max(0, Math.min(1, f));
  return y + (h - y) * (treads ? Math.floor(t * n + 0.5) / n : t);
}

const gap = ([u0, u1, v0, v1], u, v) => Math.max(u0 - u, u - u1, v0 - v, v - v1);
export function byCourtStairs(x, z, pad = 0) {
  const [u, v] = courtLocal(x, z);
  return courtBands.some(r => gap(r, u, v) <= pad + 1e-7);
}

// Keep the public passage through the old house outline, up to the shop
// walls which return across the inner plaza beyond the top of the stair.
export function keepCourtFloor(x, z) {
  if (x < -273 || x > -234 || z < -543 || z > -501) return false;
  if (byCourtStairs(x, z, 2.7)) return true;
  const [u, v] = courtLocal(x, z);
  return u >= 45.5 && u <= 54.2 && v >= -18.61 && v <= -13.1;
}

export function courtHeight(x, z, treads = true) {
  const [u, v] = courtLocal(x, z), band = courtBands.find(r => gap(r, u, v) < 1e-7);
  return band && courtLevel(band, u, v, treads);
}

// Walking graph in [x, z, elevation] metres. The existing public sidewalk
// continues beyond either end of this line. There is no vehicle crossing.
export const courtPath = [
  [47.375, -18.61, 16.86], [47.375, -24.09, 16.86], [47.375, -26.97, 15.58],
  [47.375, -28.12, 15.58], [48.56, -28.12, 15.58], [51.32, -28.12, 14.38],
  [52.39, -28.12, 14.38], [52.39, -29.27, 14.38], [52.39, -33.12, 12.86],
  [52.39, -34.405, 12.86], [54.26, -34.405, 12.86], [59.53, -34.405, 10.59],
  [60.785, -34.405, 10.59], [60.785, -35.69, 10.59], [60.785, -38.48, 9.34],
  [60.785, -41.65, 9.34],
].map(([u, v, y]) => [...courtAt(u, v), y]);

// Match only the five-leg stair in this corner of the block.
export function courtFlight(p) {
  if (p.length !== 6) return false;
  const near = ([x, z], a, b) => Math.abs(x - a) < 0.12 && Math.abs(z - b) < 0.12;
  const matches = (a, b, d) => near(a, -251.72, -536.46) && near(b, -258.24, -526.27) && near(d, -260.62, -514.93);
  return matches(p[0], p[2], p[5]) || matches(p[5], p[3], p[0]);
}

// The beds are stepped too. Each strip [u0, u1, v0, v1, coping height]
// carries the bank. Keep the old slope behind the brick and stone faces.
export const courtBeds = [
  [51.36, 59.46, -40.26, -38.63, 9.79],
  [51.59, 59.23, -38.63, -35.75, 10.87],
  [62.10, 64.47, -39.17, -35.72, 10.77],
  [46.42, 51.23, -35.56, -31.94, 13.31],
  [53.57, 56.75, -33.03, -30.48, 13.26],
  [56.75, 61.99, -33.03, -30.48, 12.69],
];

// Pins for the J3 triangulation. Unconstrained triangles spanning the old
// bank otherwise cross several risers even if their corners all clear.
export function* courtPins() {
  for (const [a, b, c, d] of [...courtBands, ...courtBeds]) {
    const m = Math.ceil((b - a) / 0.45), n = Math.ceil((d - c) / 0.45);
    for (let i = 0; i <= m; i++) for (let j = 0; j <= n; j++) {
      yield courtAt(a + (b - a) * i / m, c + (d - c) * j / n);
    }
  }
  // Two rows on the public side of each end, to tie into the existing grade.
  for (const [a, b, v, sign] of [[46.19, 48.56, -18.61, 1], [59.53, 62.04, -41.65, -1]]) {
    for (const k of [0.36, 0.82]) for (let i = 0; i <= 6; i++) yield courtAt(a + (b - a) * i / 6, v + sign * k);
  }
  for (let i = 0; i <= 16; i++) for (let j = 1; j <= 10; j++) yield courtAt(45.84 + 0.5 * i, -18.61 + 0.5 * j);
}

// Only for the walk and lot on J3. Ease the old continuous bank below
// the landings. Bring each threshold up or down to meet the first stone.
export function underCourt(x, z, h) {
  if (x < -270 || x > -239 || z < -540 || z > -502) return h;
  const [u, v] = courtLocal(x, z);
  let y = h;
  for (const band of courtBands) {
    const d = gap(band, u, v);
    if (d >= 0.81) continue;
    const a = Math.max(0, Math.min(1, (0.81 - d) / 0.48));
    const target = courtLevel(band, u, v, false) - 0.275;
    y = Math.min(y, h + (target - h) * a);
  }
  const upper = v > -30;
  const inset = upper ? -18.61 - v : v + 41.65;
  const across = upper ? Math.abs(u - 47.375) - 1.185 : Math.abs(u - 60.785) - 1.255;
  const t = Math.max(0, Math.min(1, (0.84 - Math.abs(inset)) / 0.78, (0.65 - across) / 0.6));
  if (inset < 0.84) y = h + (y - h) * Math.max(0, inset / 0.84);
  y += ((upper ? 16.85 : 9.33) - y) * t;
  // A two-centimetre fall from the top landing into the court. The old
  // interpolated surface is higher than the shop threshold in this patch.
  const plaza = Math.max(0, Math.min(1, (u - 45.49) / 0.7, (53.6 - u) / 0.85, (v + 19.06) / 0.45, (-13.47 - v) / 0.91));
  y = Math.min(y, y + (16.84 - y) * plaza);
  for (const bed of courtBeds) {
    const d = gap(bed, u, v);
    if (d > 0.37) continue;
    const a = Math.min(1, (0.37 - d) / 0.27);
    y = Math.min(y, h + (bed[4] - 0.21 - h) * a);
  }
  return y;
}
