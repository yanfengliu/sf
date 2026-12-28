// The Golden Gate Bridge east sidewalk, in metres along and across the
// deck from the south tower. These axes also place the baked centreline.
// The steel railing, kerb and tower leg are in assets/landmarks/bridges.js.
const X0 = -5144.5, Z0 = -1358.2, L = Math.hypot(-5269.8 - X0, -2632.2 - Z0), UX = (-5269.8 - X0) / L, UZ = (-2632.2 - Z0) / L, LG = 1280.1;
const road = s => s < -150 ? 71.8 + 0.0285 * (s + 150) : s < 0 ? 74.5 + 0.01 * s - 0.016 / 300 * s * s : s > LG ? 74.5 - 0.004 * (s - LG) : 77.7 - 3.2 * ((s - LG / 2) / (LG / 2)) ** 2, at = (s, t) => [X0 + UX * s - UZ * t, Z0 + UZ * s + UX * t];
export { LG, at, road };

function floorAt(x, z) {
  const s = (x - X0) * UX + (z - Z0) * UZ, t = -(x - X0) * UZ + (z - Z0) * UX;
  if (s < -451 || s > LG + 431 || t < 8 || t > 23) return NaN;
  return Math.abs(s) < 11.5 || Math.abs(s - LG) < 11.5 ? 74.75 : road(s) + .25;
}

export function lookout(sheet, area) {
  const n = sheet.net, cell = n.afirst[area], y = n.lift?.get(cell);
  if (!(y > 61)) return false;
  const x = n.cxz[cell * 2] + sheet.x, z = n.cxz[cell * 2 + 1] + sheet.z;
  return Math.abs(floorAt(x, z) - y) < .25;
}

export function atRail(x, z, party) {
  const s = (x - X0) * UX + (z - Z0) * UZ, v = -(x - X0) * UZ + (z - Z0) * UX, tower = Math.abs(s) < 11;
  // Translate everyone together. If the party is too deep, turn it a
  // little at a time to leave the through lane clear for passers-by.
  const end = tower ? 10.47 : Infinity, inner = tower ? 19.95 : 12.12, outer = tower ? 20.85 : 12.95;
  let score = Infinity, ds, dv, turn, depth;
  for (const r of [0, 1, -1, 2, -2, 3, -3, 4, -4, 5, -5, 6]) {
    const angle = r * Math.PI / 12, c = Math.cos(angle), f = Math.sin(angle), dx = c * UX - f * UZ, dz = c * UZ + f * UX;
    let low = Infinity, high = -Infinity, left = Infinity, right = -Infinity;
    for (const p of party) {
      const a = s + (p.x - x) * dx + (p.z - z) * dz, b = v - (p.x - x) * dz + (p.z - z) * dx;
      left = Math.min(left, a); right = Math.max(right, a);
      low = Math.min(low, b); high = Math.max(high, b);
    }
    const width = high - low, aim = Math.max(-end - left, Math.min(0, end - right)), shift = Math.min(outer - high, Math.max(0, inner - low));
    const cost = Math.max(0, width - (outer - inner)) * 8 + Math.abs(angle) * 1.4 + Math.hypot(aim, shift);
    if (cost < score) { score = cost; ds = aim; dv = shift; turn = angle; depth = width; }
    if (!r && width <= outer - inner) break;
  }
  if (!ds && !dv && !turn) return;
  const c = Math.cos(turn), f = Math.sin(turn);
  for (const p of party) {
    const a = p.x - x, b = p.z - z;
    p.x = x + a * c + b * f + ds * UX - dv * UZ;
    p.z = z + b * c - a * f + ds * UZ + dv * UX;
    // A single party keeps its entire formation. Several small groups
    // together can be deeper than the full width of the deck.
    const limit = outer - (tower ? 18 : 10.56);
    if (depth > limit) {
      const v = -(p.x - X0) * UZ + (p.z - Z0) * UX, back = (outer - v) * (1 - limit / depth);
      p.x -= back * UZ; p.z += back * UX;
    }
    p.dir += turn;
  }
}

// Allow a shoulder on either side. At the ends of the platform reserve a
// little more space for the corner between the two straight walking pieces.
export function fit(x, z, y) {
  if (!(y > 61 && y < 79)) return;
  const s = (x - X0) * UX + (z - Z0) * UZ, v = -(x - X0) * UZ + (z - Z0) * UX;
  if (s < -451 || s > LG + 431 || v < 8 || v > 23 || Math.abs(floorAt(x, z) - y) > 1.5) return;
  const centre = s < LG / 2 ? 0 : LG, a = Math.abs(s - centre);
  let b = a, h = Math.max(10.53, Math.min(20.91, v));
  if (b < 7.43 && h < 18) {
    if (18 - h < 7.43 - b) h = 18;
    else b = 7.43;
  }
  if (b > 10.55 && h > 13) {
    if (h - 13 < b - 10.55) h = 13;
    else b = 10.55;
  }
  // Give a turn a wider berth near the end of each side rail.
  const ds0 = 10.88 - b, dv0 = 13.33 - h, r2 = .78 ** 2;
  if (ds0 * ds0 + dv0 * dv0 < r2) {
    if (ds0 > dv0) b = 10.88 - Math.sqrt(r2 - dv0 * dv0);
    else h = 13.33 - Math.sqrt(r2 - ds0 * ds0);
  }
  if (b === a && h === v) return;
  const ds = (b - a) * Math.sign(s - centre), dv = h - v;
  return [x + ds * UX - dv * UZ, z + ds * UZ + dv * UX];
}

export function guide(q) {
  if (!(q.y > 61 && q.y < 79 || q.y1 > 61 && q.y1 < 79)) return;
  // A fresh step introduced to pass somebody can fall between two knots
  // without a recorded height. Stay on the same deck throughout the step.
  if (q.y1 !== q.y1 && Math.abs(floorAt(q.x, q.z) - q.y) < 1) q.y1 = floorAt(q.x1, q.z1);
  if (q.y !== q.y && Math.abs(floorAt(q.x1, q.z1) - q.y1) < 1) q.y = floorAt(q.x, q.z);
  // People sharing a route can stand at different heights along the
  // grade. Ground each step at its own ends, including a pause.
  const start = floorAt(q.x, q.z), end = floorAt(q.x1, q.z1);
  if (Math.abs(q.y - start) < .45) q.y = start;
  if (Math.abs(q.y1 - end) < .45) q.y1 = end;
  const a = fit(q.x, q.z, q.y), b = fit(q.x1, q.z1, q.y1);
  if (a) [q.x, q.z] = a;
  if (b) [q.x1, q.z1] = b;
  if ((a || b) && Math.hypot(q.x1 - q.x, q.z1 - q.z) > .02) q.dir = Math.atan2(q.x1 - q.x, q.z1 - q.z);
}

// By the tower leave half a metre more for people taking pictures
// beside the outer rail. Turn gradually going into and out of the bend.
export function passing(s) {
  for (let i = 0; i < s.X.length; i++) {
    if (s.H[i] < 0.6 || !(Math.abs(s.Y[i] - 74.75) < .04)) continue;
    const x = s.X[i] - X0, z = s.Z[i] - Z0, t = -x * UZ + z * UX;
    if (t < 17.5 || t > 19.55) continue;
    const k = x * UX + z * UZ;
    if (Math.min(Math.abs(k), Math.abs(k - LG)) < 10)
      s.L[i] -= .42 * ((t - 17.5) / 2) * (-s.NX[i] * UZ + s.NZ[i] * UX);
  }
}
