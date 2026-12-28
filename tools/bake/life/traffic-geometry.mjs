// Compare a parked rectangle with a swept strip of the travelling body on each straight
// section of a lane. The four axes include both ends, even for angled and crosswise parking.
import { SPECS } from '../../../src/world/assets/cars/specs.js';

export function body(x, z, yaw, model) {
  const size = SPECS[model];
  return { x, z, dx: -Math.sin(yaw), dz: -Math.cos(yaw), l: size.L / 2, w: size.W / 2 };
}

export function gap(a, b) {
  const x = a.x - b.x, z = a.z - b.z;
  const c = Math.abs(a.dx * b.dx + a.dz * b.dz), s = Math.abs(a.dx * b.dz - a.dz * b.dx);
  return Math.max(
    Math.abs(x * a.dx + z * a.dz) - a.l - b.l * c - b.w * s,
    Math.abs(z * a.dx - x * a.dz) - a.w - b.l * s - b.w * c,
    Math.abs(x * b.dx + z * b.dz) - b.l - a.l * c - a.w * s,
    Math.abs(z * b.dx - x * b.dz) - b.w - a.l * s - a.w * c
  );
}

export function grid() {
  const cells = new Map(), bin = x => Math.floor(x / 14);
  function add(q, d = 0) {
    const spanX = Math.abs(q.dx ?? 0) * (q.l ?? 0) + d;
    const spanZ = Math.abs(q.dz ?? 0) * (q.l ?? 0) + d;
    for (let i = bin(q.x - spanX); i <= bin(q.x + spanX); i++) {
      for (let j = bin(q.z - spanZ); j <= bin(q.z + spanZ); j++) {
        const k = i * 65536 + j;
        if (!cells.has(k)) cells.set(k, []);
        cells.get(k).push(q);
      }
    }
  }
  return { add, near: (x, z) => cells.get(bin(x) * 65536 + bin(z)) ?? [] };
}

// The offsets agree with Roads.lane, including any shortened ends beside crossings.
// On unused car lanes keep just the centre for detecting a car parked across the street.
export function corridors(roads, usage) {
  const lines = grid();
  for (const [kind, R] of roads.entries()) for (let link = 0; link < 2 * R.m; link++) {
    for (let lane = 0; lane < R.lanes(link); lane++) {
      const p = R.lane(link, lane), i = link * 8 + lane, u = usage[kind], trips = u.trips[i];
      if (!trips && kind) continue;
      const narrow = !kind && (R.narrow(link) || R.lanes(link) === 1 && R.lanes(link ^ 1) && R.off(link, 0) + R.off(link ^ 1, 0) < 2.65);
      for (let j = 1; j < p.n; j++) {
        const x = p.x[j - 1], z = p.z[j - 1], a = p.x[j] - x, b = p.z[j] - z, n = Math.hypot(a, b);
        if (n < .001) continue;
        lines.add({
          x: x + a / 2, z: z + b / 2, dx: a / n, dz: b / n, l: n / 2,
          w: u.width[i] / 2000, broad: u.broad[i] / 2000, commercial: u.commercial[i],
          narrow, trips, kind, link, lane, deck: R.deck(link), y0: p.y?.[j - 1] ?? 0, y1: p.y?.[j] ?? 0
        }, 7.2);
      }
    }
  }
  return lines;
}

export function clearance(car, line, seat) {
  const dx = car.x - line.x, dz = car.z - line.z;
  const along = Math.min(line.l, Math.max(-line.l, dx * line.dx + dz * line.dz));
  const x = line.x + along * line.dx, z = line.z + along * line.dz;
  const y = line.deck && (line.y0 || line.y1) ? line.y0 + (line.y1 - line.y0) * (along / line.l + 1) / 2 : seat.at(x, z);
  return y === null ? Infinity : Math.abs(car.y - y);
}

// The scheduled stop is measured to the bus front. Follow the line baker's 14 m rear
// and 1 m front reserve. Keep both the bus and the curb beside a pull-in clear of new parking.
export function berths(R, lines) {
  const stops = grid(), unique = new Set(), routes = new Set();
  const D = Object.fromEntries(Object.entries(lines.data).map(([k, v]) => [k, v.array ?? v]));
  let t = 0, s = 0;
  if (lines.stamp !== R.stamp) throw Error('Bus patterns use another street table');
  for (let p = 0; p < D.pm.length; p++) {
    if (D.pm[p]) {
      const path = new Uint16Array(D.pd[p] + 1);
      R.read(D.pe[p], D.pc, t, t + D.pd[p], path, 0);
      for (const link of path) routes.add(link);
      for (let i = 0; i < D.pm[p]; i++, s++) {
        const link = path[D.st[s]], m = D.sm[s] / 10, lane = D.sl[s], pull = D.so[s] / 100;
        const key = link + '/' + m + '/' + lane + '/' + pull;
        if (unique.has(key)) continue;
        unique.add(key);
        const off = R.off(link, lane) + pull, edge = R.eh[link] / 10;
        const [a, b] = R.point(link, m), [x, z] = R.point(link, m - .1), [u, v] = R.point(link, m + .1);
        const l = Math.hypot(u - x, v - z);
        if (l < .01) throw Error('Stop outside street ' + link);
        const dx = (u - x) / l, dz = (v - z) / l;
        const slot = (d, curb) => ({
          x: a - dz * d - dx * 6.5, z: b + dx * d - dz * 6.5,
          dx, dz, l: 7.5, w: 1.3, link, lane, deck: R.deck(link), pull, curb
        });
        stops.add(slot(off, false), 10);
        if (pull > .35) stops.add(slot(edge - 1.05, true), 10);
      }
    }
    t += D.pd[p];
  }
  if (t !== D.pc.length || s !== D.st.length) throw Error('Bus stops differ from their routes');
  return { ...stops, routes, count: unique.size };
}
