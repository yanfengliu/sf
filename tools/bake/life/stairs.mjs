// The ways down into the stations under Market and Mission Streets. The entrances in regions/soma have the holes. Follow each flight past the landing until the passage hides whoever goes there.
//   built(stations)    the list of stations.json with the stairs that are built in place of the positions the timetable gives; lifts and ways through sunken squares stay
//   flightAt(x, z)     the flight that ends there: { line: [[x, z, height, NaN: the ground] × 4] from the street down, end: [x, z, height], dir }, or null
import { ALL, SLOPE, WALL, place, street } from '../../../regions/soma/entrances/plan.js';
import { WIDE } from '../../../regions/soma/entrances/plazas.plan.js';
import { ascent } from '../../../regions/soma/entrances/rise.js';
const NAMES = { embarcadero: 'Embarcadero', montgomery: 'Montgomery', powell: 'Powell', civic: 'Civic Center', vanness: 'Van Ness', church: 'Church', castro: 'Castro' }, hyp = Math.hypot;
const REST = { embarcadero: [2.12, 1.1], montgomery: [3.23, 2.9], powell: [3.23, 2.9], civic: [2.38, 1.1], vanness: [2.04, 1.0] }; // the landing half way, as kit.js builds it: its depth and length
export const FLIGHTS = ALL.map(e => {
  const w = e.half - WALL, v = (w - (e.moving ? 0.1 : 0)) / 2, r = REST[e.station], a = r ? r[0] / SLOPE : 0, b = r ? a + r[1] : 0, deep = u => !r || u <= a ? Math.max(0, u) * SLOPE : u <= b ? r[0] : r[0] + (u - b) * SLOPE, stop = e.end + 0.8, at = u => [...place(e)(u, v), +(street(e, 0, v) - deep(u)).toFixed(2)];
  const mid = r ? [Math.min(a, stop - 0.4), Math.min(b, stop - 0.2)] : [stop / 3, stop * 2 / 3], t = (e.turn + 180) * Math.PI / 180; return { station: NAMES[e.station], ref: e.name, moving: e.moving ? ascent(e) : null, line: [[...place(e)(-e.front - 0.7, v), NaN], at(-0.1), at(mid[0]), at(mid[1])], end: at(stop), dir: Math.atan2(Math.cos(t), Math.sin(t)) };
});
// The four plazas each have two flights beside the moving stair. Use the wider
// middle flight. The last part of the descent levels out under the pavement.
// A step is 17 cm high (kit.js). Follow the middle of each tread.
for (const e of WIDE) {
  const [lo, hi] = e.lanes[1], v = (lo + hi) / 2, [drop, rest] = e.rest, half = 0.085;
  const at = (u, d) => [...place(e)(u, v), +(street(e, 0, v) - d).toFixed(2)];
  const a = (drop - half) / SLOPE, b = a + rest - 2 * half / SLOPE, floor = b + (e.floor - drop) / SLOPE;
  const line = [at(0, half), at(a, drop), at(b, drop), at(floor, e.floor)], end = at(e.end + 0.8, e.floor);
  const turn = (e.turn + 180) * Math.PI / 180;
  FLIGHTS.push({ station: e.station === 'sixteenth' ? '16th Street' : '24th Street', ref: e.name, moving: ascent(e), line, end, approach: 2.3, dir: Math.atan2(Math.cos(turn), Math.sin(turn)) });
}
export const flightAt = (x, z) => FLIGHTS.find(f => hyp(f.end[0] - x, f.end[1] - z) < 0.06) ?? null;
// Six old lines on the map run all the way across the two holes at 16th.
// The usual search beside a footway reaches only 4.5 m either side, less than
// half the width of these stairs. Pass the rail on the side we approach on.
export function aroundStairs(line) {
  for (const e of WIDE) {
    if (e.station !== 'sixteenth' || hyp(line[0][0] - e.x, line[0][1] - e.z) > 24) continue;
    const angle = e.turn * Math.PI / 180, c = Math.cos(angle), s = Math.sin(angle), at = place(e);
    const local = ([x, z]) => [(x - e.x) * c + (z - e.z) * s, (z - e.z) * c - (x - e.x) * s];
    const first = local(line[0]), last = local(line.at(-1)), back = first[0] > last[0];
    const [[u, v], [w, t]] = back ? [last, first] : [first, last];
    if (u > -0.7 || w < e.end + 1.5 || v < e.left || v > e.right || t < e.left - 1 || t > e.right + 1) continue;
    const gap = 1.2 + Math.max(0, Math.abs(v) - 1.4), side = v < 0 ? e.left - gap : e.right + gap;
    // The walls separating the stairs continue 1.35 m past the first
    // tread. Step away from the mouth before passing across its width.
    const front = -2.55;
    const path = [at(u, v), ...(u > front ? [at(front, v)] : []), at(front, side), at(e.end + 1.1, side), at(w, t)];
    return back ? path.reverse() : path;
  }
  return null;
}
export function built(stations) {
  const out = stations.map(s => ({ ...s, exits: [...s.exits] })); for (const f of FLIGHTS) { let s = out.find(q => q.name === f.station); if (!s) out.push(s = { name: f.station, exits: [] }); s.exits = s.exits.filter(e => e.flight || e.ref === 'lift' || e.ref !== f.ref && hyp(e.at[0] - f.line[0][0], e.at[1] - f.line[0][1]) > 25); s.exits.push({ ref: f.ref, at: [f.end[0], f.end[1]], flight: f }); } return out;
}
