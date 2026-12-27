// The ways down into the stations under Market Street as people take them. regions/soma/entrances/plan.js has the holes; here is the line from the sidewalk before the parapets down the right half of the steps to where the passage hides whoever goes there.
//   built(stations)    the list of stations.json with the stairs that are built in place of the positions the timetable gives; lifts and ways through sunken squares stay
//   flightAt(x, z)     the flight that ends there: { line: [[x, z, height, NaN: the ground] × 4] from the street down, end: [x, z, height], dir }, or null
import { ALL, SLOPE, WALL, place, street } from '../../../regions/soma/entrances/plan.js';
const NAMES = { embarcadero: 'Embarcadero', montgomery: 'Montgomery', powell: 'Powell', civic: 'Civic Center', vanness: 'Van Ness', church: 'Church', castro: 'Castro' }, hyp = Math.hypot;
const REST = { embarcadero: [2.12, 1.1], montgomery: [3.23, 2.9], powell: [3.23, 2.9], civic: [2.38, 1.1], vanness: [2.04, 1.0] }; // the landing half way, as kit.js builds it: its depth and length
export const FLIGHTS = ALL.map(e => {
  const w = e.half - WALL, v = (w - (e.moving ? 0.1 : 0)) / 2, r = REST[e.station], a = r ? r[0] / SLOPE : 0, b = r ? a + r[1] : 0, deep = u => !r || u <= a ? Math.max(0, u) * SLOPE : u <= b ? r[0] : r[0] + (u - b) * SLOPE, stop = e.end + 0.8, at = u => [...place(e)(u, v), +(street(e, 0, v) - deep(u)).toFixed(2)];
  const mid = r ? [Math.min(a, stop - 0.4), Math.min(b, stop - 0.2)] : [stop / 3, stop * 2 / 3], t = (e.turn + 180) * Math.PI / 180; return { station: NAMES[e.station], ref: e.name, line: [[...place(e)(-e.front - 0.7, v), NaN], at(-0.1), at(mid[0]), at(mid[1])], end: at(stop), dir: Math.atan2(Math.cos(t), Math.sin(t)) };
});
export const flightAt = (x, z) => FLIGHTS.find(f => hyp(f.end[0] - x, f.end[1] - z) < 0.06) ?? null;
export function built(stations) {
  const out = stations.map(s => ({ ...s, exits: [...s.exits] })); for (const f of FLIGHTS) { let s = out.find(q => q.name === f.station); if (!s) out.push(s = { name: f.station, exits: [] }); s.exits = s.exits.filter(e => e.flight || e.ref === 'lift' || e.ref !== f.ref && hyp(e.at[0] - f.line[0][0], e.at[1] - f.line[0][1]) > 25); s.exits.push({ ref: f.ref, at: [f.end[0], f.end[1]], flight: f }); } return out;
}
