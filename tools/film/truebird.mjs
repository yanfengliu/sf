// Where a bird of a film really is: the same sums as cast.js does, with the birds' own pilot, without a browser. true_(film, F, name, frames, seats) → t => state { at, ahead, up, move, … }
import { pacer, rail } from '../../src/app/film/plan.js'; import { pilot } from '../../src/world/birds/pilot.js'; export { pilot };
// Places on the branch of the parrots, measured in the page (seat.js): s metres along it → { at, along, radius }
const SEAT = { 1.2: [[1228.3473, 101.0409, -87.4398], [-.203, -.009, -.979], .01016], 1.35: [[1228.3144, 101.0396, -87.5857], [-.226, .001, -.974], .0096], 1.5: [[1228.281, 101.0393, -87.7316], [-.22, .004, -.975], .009], 1.65: [[1228.2426, 101.0418, -87.876], [-.294, .024, -.956], .00845], 1.8: [[1228.2013, 101.0481, -88.0193], [-.243, .073, -.967], .0079],
  11.477: [[2021.431, 24.472, 621.931], [-.251, .064, .966], .0099] }; // the hero's seat on the roost, as it hangs in the wind at the second it lands
export function trueBird(F, o, frames) {
  const clock = pacer(F, o.pace ?? .6, o.free), city = u => F.world(clock.back(u)), P = [...o.path].sort((a, b) => a.t - b.t), Q = rail(P.map(p => clock(p.t)), P.map(p => ({ on: p.on ?? null, v: p.at })), true), tied = P.some(p => p.on), way = u => Q(u, tied ? frames(city(u)) : null);
  const seat = s => { if (!s) return undefined; const time = clock(s.t), { branch, s: along, ...rest } = s; if (!branch) return { ...rest, time }; const q = SEAT[along]; return { along: q[1], perch: q[2], ...rest, time, at: q[0] }; }, fly = pilot(way, { seed: o.seed, kind: o.kind, leave: seat(o.leave), land: seat(o.land) });
  return Object.assign(t => fly(clock(t)), { clock, way: t => way(clock(t)) });
}
