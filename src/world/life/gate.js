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

// When a late file brings two groups onto the deck at once, neither
// has a visible track yet. Match them once, while opening that file.
// A 16 m bin covers two walkers at 1.8 m/s for the 3.4 s lookahead,
// with room for a second row behind the first.
export function meeting(bins, g, t, ahead) {
  if (g.who.length < 2 || g.who.length > 4 || t < g.t0 + 1
    || g.who.some(p => p.party !== g || p.sent >= 0 || p.slot >= 0 || p.trail?.length)) return;
  const s = g.segs[0], w = s?.W?.[0];
  if (!w || s.stand || s.approach || s.sig) return;
  let i = 0, j = s.n - 1;
  while (i + 1 < j) {
    const m = (i + j) >> 1;
    if (w[m] <= t) i = m;
    else j = m;
  }
  const dt = w[j] - w[i];
  if (!i || s.C[i] !== 2 || !(s.H[i] >= .9 && s.Y[i] > 61 && s.Y[i] < 79)
    || !(dt > 0 && Number.isFinite(dt) && w[i] <= t && w[j] > t)) return;
  const a = along(s.X[i], s.Z[i]), b = across(s.X[i], s.Z[i]), v = across(s.X[j], s.Z[j]);
  // The two short sides beside each tower run across the span.
  // Compare the parties on each side separately, in its own direction.
  const bend = b > 13.33 || v > 13.33, side = a < LG / 2 ? a : a - LG;
  const speed = (bend ? v - b : along(s.X[j], s.Z[j]) - a) / dt, u = (bend ? b : a) + speed * (t - w[i]);
  if (!Number.isFinite(u + a + b + v + speed) || Math.abs(speed) < .65 || Math.abs(speed) > 1.8) return;
  if (bend) {
    if (!(Math.abs(side) > 7.43 && Math.abs(side) < 10.55 && Math.min(b, v) < 17.65
      && Math.abs(s.Y[i] - 74.75) < .04)) return;
  } else if (j + 4 >= s.n || u < -451 || u > LG + 431 || Math.abs(b - 11.4) > .15
    || Math.abs(v - b) > .15 || Math.min(Math.abs(u), Math.abs(u - LG)) < 35) return;
  const key = bend ? (a < LG / 2 ? 'south' : 'north') + Math.sign(side) : Math.floor(u / 16);
  const radius = bend ? 0 : 1;
  for (let k = -radius; k <= radius; k++) {
    const cell = bins.get(k ? key + k : key);
    if (!cell) continue;
    for (const other of cell) {
      if (speed * other.speed >= 0) continue;
      const gap = (other.u - u) * Math.sign(speed);
      if (gap < -1.4 || gap > Math.abs(other.speed - speed) * ahead + 1.2) continue;
      g.passAt = other.g.passAt = t;
    }
  }
  let cell = bins.get(key);
  if (!cell) bins.set(key, cell = []);
  cell.push({ g, u, speed });
}

// Move the two columns together by up to a quarter metre. Reserve
// half the pair's width plus a centimetre at each rail. Use the normal
// lanes again after the fifth knot without changing any walking time.
export function keepRight(s, t, near) {
  const i = s.i[0];
  if (s.who < 2 || s.who > 4 || !i || i + 1 >= s.n || s.C[i] !== 2
    || near.some(o => !o[7] || o[0] === o[3] && o[1] === o[4])) return false;
  const b = across(s.X[i], s.Z[i]), v = across(s.X[i + 1], s.Z[i + 1]);
  if (b > 13.33 || v > 13.33) {
    // Two abreast on a tower side leaves each inner walker .19 m
    // right of centre. Move both ends together, never just one.
    const inside = y => y > 13.33 && y < 17.65;
    const j = !inside(b) ? i + 1 : !inside(v) ? i - 1 : i;
    if (!j || j + 2 >= s.n) return false;
    for (let k = j; k <= j + 1; k++) {
      const u = along(s.X[k], s.Z[k]), d = Math.min(Math.abs(u), Math.abs(u - LG));
      if (s.C[k] !== 2 || s.wait[k] || s.hold?.[k] || !(s.H[k] >= .9
        && Math.abs(s.Y[k] - 74.75) < .04 && d > 7.43 && d < 10.55
        && inside(across(s.X[k], s.Z[k])) && Math.abs(UX * s.NX[k] + UZ * s.NZ[k]) > .9
        && Number.isFinite(s.L[k]))) return false;
    }
    const span = across(s.X[j + 1], s.Z[j + 1]) - across(s.X[j], s.Z[j]);
    if (span * (v - b) <= 0 || Math.abs(span) < 3
      || s.W.some(w => !(Number.isFinite(w[j] + w[j + 1]) && w[j + 1] - w[j] > .05))) return false;
    s.L[j] = Math.max(s.L[j], .52);
    s.L[j + 1] = Math.max(s.L[j + 1], .52);
    return true;
  }
  if (i + 5 >= s.n) return false;
  let from = i;
  for (const w of s.W) {
    while (from && w[from] > t && from > i - 2) from--;
    if (!from || !(w[from] <= t)) return false;
  }
  const shifts = [], dir = Math.sign(-UZ * s.NX[from] + UX * s.NZ[from]);
  for (let j = from; j <= from + 4; j++) {
    const u = along(s.X[j], s.Z[j]), v = across(s.X[j], s.Z[j]), side = -UZ * s.NX[j] + UX * s.NZ[j];
    const distance = (along(s.X[j + 1], s.Z[j + 1]) - u) * dir;
    if (!(distance > .15 && Number.isFinite(distance))
      || s.W.some(w => !(Number.isFinite(w[j] + w[j + 1]) && w[j + 1] - w[j] > .05))) return false;
    if (s.wait[j] || s.hold?.[j] || s.C[j] !== 2 || !(s.H[j] >= .9 && side * dir >= .99)
      || !(Math.abs(v - 11.4) <= .15 && Math.abs(road(u) + .25 - s.Y[j]) < .08)
      || Math.min(Math.abs(u), Math.abs(u - LG)) < 15 || !Number.isFinite(u + side + s.L[j])) return false;
    const rail = side > 0 ? 13 - v : v - 10.53;
    const target = Math.min(.55, Math.min(rail, s.H[j]) - .34);
    shifts.push(Math.max(0, Math.min(.25, target - s.L[j])));
  }
  if (shifts[0] <= .005) return false;
  for (let j = from; j <= from + 4; j++) s.L[j] += shifts[j - from] * (j === from + 4 ? .5 : 1);
  return true;
}

// A party can first appear abreast of another on the straight deck.
// Fold its front pair into one column, keeping their midpoint, the
// trailing person's row and every time on the route. Ease them back
// abreast over two knots, before the bend round the tower.
const along = (x, z) => (x - X0) * UX + (z - Z0) * UZ, across = (x, z) => -(x - X0) * UZ + (z - Z0) * UX;
const front = rank => rank === 0 ? -.33 : rank === 1 ? .33 : 0;

export function column(s, rank, i, point) {
  const { lane, from, dir, indices } = s.column;
  if (s.i !== indices) { s.column = null; return; }
  if (i >= from + 5) {
    // The last member can still be behind this knot. Keep the column
    // until all have reached the ordinary part of the walk.
    for (let k = 0; k < s.who; k++) if (!(indices[k] >= from + 5)) return;
    s.column = null;
    return;
  }
  if (i < from || i + 1 === s.n) return;
  const u = along(point[0], point[1]);
  if (Math.min(Math.abs(u), Math.abs(u - LG)) < 15 || !(s.Y[i] > 61 && s.Y[i] < 79)
    || s.wait[i] || s.hold?.[i] || s.H[i] < .5) return;
  const w = i === from + 4 ? .5 : 1, d = front(rank) * dir, v = lane - across(point[0], point[1]);
  point[0] += w * (UX * d - UZ * v);
  point[1] += w * (UZ * d + UX * v);
}

export function inFile(s, q, t, near, around) {
  const i = s.i[0], u = along(q.x, q.z), v = across(q.x, q.z);
  if (s.who < 2 || s.who > 3 || s.C[i] !== 2 || i + 5 >= s.n || !(q.y > 61 && q.y < 79)
    || Math.min(Math.abs(u), Math.abs(u - LG)) < 35 || Math.abs(v - 11.5) > 1.15) return false;
  const dt = q.until - t;
  if (!(dt > 0) || !Number.isFinite(dt) || !Number.isFinite(u + v)) return false;
  const pace = (along(q.x1, q.z1) - u) / dt, dir = Math.sign(pace);
  if (!Number.isFinite(pace) || Math.abs(pace) < (s.who === 3 ? 1.15 : .65) || Math.abs(pace) > 1.8) return false;
  let from = i;
  for (const w of s.W) while (from && w[from] > t) from--;
  if (!from) return false;
  for (let j = from; j < from + 4; j++) {
    if (s.wait[j] || s.hold?.[j] || s.H[j] < .6 || s.C[j] !== 2 || !(s.Y[j] > 61 && s.Y[j] < 79)) return false;
  }
  // Only when catching somebody or already abreast. Allow a full lane
  // beyond the outside walker, inside the steel rail (see fit).
  const until = Math.min(dt, 3.4);
  let blocked = false, edge = -Infinity, ahead;
  for (const o of near) {
    if (o[2] > t || !o[7] || !(Math.abs(o[7].y - q.y) < 1.6)) continue;
    const d = o[5] - o[2];
    if (!(d > 0) || !Number.isFinite(d)) return false;
    const pos = along(o[0], o[1]), speed = (along(o[3], o[4]) - pos) / d;
    const gap = pos + speed * (t - o[2]) - u;
    if (!Number.isFinite(gap + speed)) return false;
    if (speed * dir < .55 || Math.abs(gap) > 1.6) continue;
    const side = across(o[0], o[1]) + (across(o[3], o[4]) - across(o[0], o[1])) * (t - o[2]) / d;
    edge = Math.max(edge, side);
    if (blocked || Math.abs(side - v) >= .45) continue;
    let end = gap + (speed - pace) * Math.min(o[5] - t, until);
    // A walker catching up can cross the next knot almost immediately.
    // Follow one continuous, already emitted piece within the same horizon.
    if (o[5] < t + until && Math.abs(end) >= .46 && Math.abs(end) < Math.abs(gap) && gap * end > 0) {
      ahead ??= around(q.x, q.z, q.x1, q.z1, t, t + until);
      const next = ahead.find(b => b[7] === o[7] && b[6] === o[6] && b[2] === o[5] && b[0] === o[3] && b[1] === o[4]);
      if (next) {
        const length = next[5] - next[2];
        if (!(length > 0) || !Number.isFinite(length)) return false;
        const rate = (along(next[3], next[4]) - along(next[0], next[1])) / length;
        if (Number.isFinite(rate) && rate * dir > .55 && Math.abs(across(next[3], next[4]) - v) < .45)
          end += (rate - pace) * Math.min(length, t + until - o[5]);
      }
    }
    if (gap * end <= 0 || Math.min(Math.abs(gap), Math.abs(end)) < .46) blocked = true;
  }
  const lane = edge + .64;
  if (!blocked || !Number.isFinite(lane) || lane < 10.53 || lane > 12.96) return false;
  // Test each whole approach against the pieces already given out,
  // including oncoming traffic and anybody standing at the rail.
  for (let rank = 0; rank < s.who; rank++) {
    const start = u + (rank === 2 ? -.72 * pace : front(rank) * dir);
    const [x, z] = at(start, lane), [ex, ez] = at(start + pace * until, lane);
    for (const o of around(x, z, ex, ez, t, t + until)) {
      const d = o[5] - o[2];
      if (!(d > 0) || !Number.isFinite(d)) return false;
      const vx = (o[3] - o[0]) / d, vz = (o[4] - o[1]) / d;
      const ax = x - o[0] - vx * (t - o[2]), az = z - o[1] - vz * (t - o[2]);
      const bx = UX * pace - vx, bz = UZ * pace - vz, m = bx * bx + bz * bz;
      const k = Math.max(0, o[2] - t, Math.min(until, o[5] - t, m ? -(ax * bx + az * bz) / m : 0));
      if (!(Math.hypot(ax + bx * k, az + bz * k) >= .54)) return false;
    }
  }
  s.column = { lane, from, dir, indices: s.i };
  return true;
}
