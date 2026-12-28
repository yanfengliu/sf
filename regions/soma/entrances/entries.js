// The stations of Market Street in the list of famous buildings: one entry for each with all its ways down, so that the page keeps few of them. Numbers come from plan.js.
import { LIFTS, STATIONS, barred, box, lay, liftBox, place } from './plan.js';
import { PLAZAS, barred as shut } from './plazas.plan.js';

const ABOUT = {
  embarcadero: ['Embarcadero Station', 'BART since 1976, Muni Metro since 1980\nThe last of the stations under Market Street to open'],
  montgomery: ['Montgomery Street Station', 'BART since 1973, Muni Metro since 1980\nUnder the banks of Market Street; Muni trains stop above, BART below'],
  powell: ['Powell Street Station', 'BART since 1973, Muni Metro since 1980\nFor the cable cars, the shops and Union Square'],
  civic: ['Civic Center Station', 'BART since 1973, Muni Metro since 1980\nBelow United Nations Plaza and Market Street'],
  vanness: ['Van Ness Station', 'Muni Metro since 1980\nBelow the crossing of Market Street and Van Ness Avenue'],
  church: ['Church Street Station', 'Muni Metro since 1980\nHere the trains under Market Street meet the lines on Church Street'],
  castro: ['Castro Street Station', 'Muni Metro since 1980\nBelow Harvey Milk Plaza; this is the way down at the north side'],
};
const PLAZA = {
  sixteenth: ['16th Street Mission Station', 'BART since 1973\nTwo small plazas, each with one wide way down; coloured sheets in the railings'],
  twentyfourth: ['24th Street Mission Station', 'BART since 1973\nThe way down at the south-west corner lies in a round sunken court'],
};
const wide = Object.entries(PLAZAS).map(([id, L]) => { const P = L.map(e => place(e)(6, 0)), x = (P[0][0] + P[1][0]) / 2, z = (P[0][1] + P[1][1]) / 2, ground = Math.min(...L.map(e => e.y)); return { id: `station-${id}`, name: PLAZA[id][0], text: PLAZA[id][1], at: [+x.toFixed(1), +z.toFixed(1)], ground: +(ground - 0.3).toFixed(2), r: +(Math.hypot(P[0][0] - x, P[0][1] - z) + 13).toFixed(1), top: +(Math.max(...L.map(e => e.y)) - ground + 5.3).toFixed(1), face: [-0.71, 0.71], free: true, over: [], flat: true, near: 5, along: P, wide: 13, walls: L.flatMap(shut), doors: [], open: () => import('./plazas.js').then(m => ({ default: m.plaza(id) })) }; });
// Use a separate click target for each stair and lift. Keep the roof,
// street sign, railings and the passage under the pavement together.
// The glass roof starts 5.2 m before the first step. On open stairs
// posts can project 1.56 m beyond the front of the parapet. The last
// 2.4 m of the passage disappear under the street behind either type.
function pick(e) {
  const glass = e.kind === 'glass', w = glass ? 3.32 : e.half + 0.37;
  const a = glass ? -5.49 : -e.front - 1.78;
  const b = Math.max(e.end + 2.94, e.roof - 4.92);
  return { ring: lay(e, box(a, -w, b, w)), base: e.y - 8.8, top: e.y + 6.1 };
}
function picks(L, lift) {
  const all = L.map(pick);
  if (lift) {
    const [x, z, y] = lift;
    all.push({ ring: lay({ x, z, turn: 315 }, box(-2.4, -1.54, 1.56, 1.54)), base: y - 0.46, top: y + 4.32 });
  }
  return all;
}
export default Object.entries(STATIONS).map(([id, L]) => {
  const P = L.map(e => place(e)(3, 0)), l = LIFTS[id]; if (l) P.push([l[0], l[1]]); const X = P.map(p => p[0]), Z = P.map(p => p[1]), x = (Math.min(...X) + Math.max(...X)) / 2, z = (Math.min(...Z) + Math.max(...Z)) / 2, r = Math.max(...P.map(p => Math.hypot(p[0] - x, p[1] - z))) + 11, ground = Math.min(...L.map(e => e.y));
  return { id: `station-${id}`, name: ABOUT[id][0], text: ABOUT[id][1], at: [+x.toFixed(1), +z.toFixed(1)], ground: +(ground - 0.2).toFixed(2), r: +r.toFixed(1), top: +(Math.max(...L.map(e => e.y)) - ground + 6.2).toFixed(1), face: [-0.71, 0.71], free: true, over: [], flat: true, near: 5, along: P.map(p => p.map(v => +v.toFixed(1))), wide: 12, picks: picks(L, l), walls: [...L.flatMap(barred), ...(l ? [liftBox(l)] : [])], doors: [], open: () => import('./kit.js').then(m => ({ default: m.station(id) })) };
}).concat(wide);
