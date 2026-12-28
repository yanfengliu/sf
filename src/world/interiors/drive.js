// A garage reached across the steep walk on Grove. All three cars,
// their tandem stalls and the turn inside the door are invented.
import { area } from './shape.js';

export function fitDrive({ P, W, F }) {
  const z = P.zones.find(q => q.name === 'garage' && !q.k), room = z && W.get(z.id);
  const s = room?.segs.find(q => q.doors.some(d => d.garage)), next = s && room.segs.find(q => q.a === s.b);
  const cars = z && F.pieces.filter(p => p.room === z.id && p.kind === 'car');
  // Fit the surveyed recess only to this outline, after furnishing so
  // the other rooms keep the same choices and order.
  if (!next || s.parts.length !== 1 || next.parts.length !== 1 || next.wins.length || next.doors.length ||
      s.a[0] < -4400 || s.a[0] > -4250 || s.a[1] < 610 || s.a[1] > 650 || s.t[0] !== 1 ||
      s.b[0] < -2200 || s.b[0] > -2000 || next.b[0] !== -1689 || cars.length !== 3 ||
      Math.abs(z.y + P.r.y - 61.42) > 0.001) return;
  // The recessed wall turns across the end of the shutter. Keep
  // both jambs clear by extending the straight reveal to the corner.
  s.b[0] = -1799;
  for (const p of [s, next]) {
    const x = p.b[0] - p.a[0], y = p.b[1] - p.a[1];
    p.L = p.parts[0].s1 = Math.hypot(x, y);
    p.t = [x / p.L, y / p.L];
    p.n = [-p.t[1], p.t[0]];
  }
  room.area = area(room.loops);
  const door = s.doors.find(d => d.garage);
  door.s0 = -4119 - s.a[0];
  door.s1 = -1819 - s.a[0];
  door.head = 1940;
  // Position in the plan, then height above the slab on the left
  // and right of each cross-section. The first lies behind the lip
  // of the outside concrete. The last meets the level garage floor.
  const back = s.a[1] / 1000 - 0.1, rise = (back - 0.419) * 0.21;
  z.ramp = { rail: [-4.21, 0.69, 1.96], cut: [-4.119, 0.419, -1.819, 4], rows: [
    [0.419, -0.59, -0.34], [back, -0.59 + rise, -0.34 + rise], [2.08, -0.214, 0], [2.25, -0.176, 0.035],
    [2.72, -0.07, 0.031], [3.1, 0, 0.019], [4, 0, 0],
  ] };
  const stalls = [[-2940, 5430, 0, -1], [-12190, 5780, 1, 0], [-6600, 5730, 1, 0]];
  cars.forEach((p, i) => { const [x, y, a, b] = stalls[i]; p.at = [x, y]; p.n = [a, b]; });
}

// Match the two triangles in each bay exactly. The crossfall eases
// out towards the top and the four corners need not lie in one plane.
export function driveAt({ cut: [a, b, c, d], rows }, x, z) {
  if (x < a || x > c || z < b || z >= d) return 0;
  let i = 1;
  while (z > rows[i][0]) i++;
  const [s, l, r] = rows[i - 1], [e, L, R] = rows[i], u = (x - a) / (c - a), v = (z - s) / (e - s);
  return l + (u > v ? u * (r - l) + v * (R - r) : u * (R - L) + v * (L - l));
}

export function driveSlope(pen, { cut: [a, , c], rows, rail }, o) {
  // Seal under the last panel of the closed door.
  const [s, l, r] = rows[1];
  pen.mat(o.wall.id, o.white, ...o.wall.s);
  pen.quad([a, l, s], [c, r, s], [c, 0.004, s], [a, 0.004, s], [0, 0, 1]);
  pen.mat(o.floor.id, o.floor.col, ...o.floor.s);
  for (let i = 1; i < rows.length; i++) {
    const [z, y, h] = rows[i - 1], [Z, Y, H] = rows[i], dx = (y - h + Y - H) / (2 * (c - a)), dz = (y + h - Y - H) / (2 * (Z - z));
    const k = 1 / Math.hypot(dx, 1, dz);
    pen.quad([a, y, z], [c, h, z], [c, H, Z], [a, Y, Z], [dx * k, k, dz * k]);
    for (const [x, v, w, n] of [[a, y, Y, 1], [c, h, H, -1]]) {
      if (v || w) pen.quad([x, Math.min(0, v), z], [x, Math.min(0, w), Z], [x, Math.max(0, w), Z], [x, Math.max(0, v), z], [v + w < 0 ? n : -n, 0, 0]);
    }
  }
  // A short guard along the open drop beside the low end.
  const [x, start, end] = rail;
  pen.mat(o.wall.id, '#595e62', 40, 90);
  pen.rod([x, 0.96, start], [x, 0.96, end], 0.023, { caps: true });
  for (const z of [start, end]) pen.rod([x, 0, z], [x, 0.96, z], 0.021);
  if (!pen.lod) pen.rod([x, 0.53, start], [x, 0.53, end], 0.015);
}
