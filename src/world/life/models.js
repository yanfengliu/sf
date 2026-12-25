// What runs by the timetable, in plain numbers: the vehicles of assets/vehicles/facts.js as they are, and what the cable cars need besides. No three.js: the helper of the page and Node read it too.
// FACTS[name] as described there, and for cable cars also
//   doors     where people get on and off: steps [[x, y] …] from the car down to the street, bench: only for the seats and boards on that side
//   board     [x, y] of the running board          foot   height of the ground beside the car, 0 in the middle of a street
//   conductor [section, x, y, z, yaw] of the floor where the conductor stands          top   m/s, as fast as the cable          inside [[x, y, z, candelas] …] lamps under the ceiling, lit after dark like the headlight
// The Powell cars (assets/cablecar.js) are older than that interface: their lettering belongs to the model, so each number is a kind of its own. Three are lettered.
import { FACTS as MADE } from '../assets/vehicles/facts.js';

const H = Math.PI / 2, TOP = 4.25 /* m/s: the cable runs at 9.5 miles an hour */, sides = f => [1, -1].flatMap(f);
export const NUMBERS = { powell23: 23, powell19: 19, powell9: 9 };

// From the drawing of the car (assets/cablecar/build.js, util.js): two trucks, benches along the open front that face the street, a cabin with seats along its walls, a platform behind.
const POWELL = {
  length: 8.4, width: 2.45, height: 3.31, radius: 0.29, sections: [{ guides: [-2.585, 1.16], ends: [-4.2, 4.2], wheels: [-3.315, -1.855, 0.43, 1.89].map(z => ({ x: 0, y: 0.29, z, side: 1 })) }],
  driver: [0, 0, 1.185, -1.725, 0], driverStands: true, conductor: [0, 0.42, 0.63, 3.42, 2.6], board: [1.09, 0.383], foot: 0, top: TOP, inside: [[0, 2.62, 0.35, 85], [0, 2.62, 2.2, 85], [0, 2.5, -1.9, 70], [0.6, 2.72, 3.29, 45]],
  doors: sides(side => [{ section: 0, side, z: -1.33, steps: [[1.09, 0.383]] }, { section: 0, side, z: 3.45, steps: [[1.09, 0.383]] }, { section: 0, side, z: -2.85, bench: true, steps: [] }]),
  seats: sides(s => [...[-3.62, -3.11, -2.60, -2.09].map(z => [0, s * 0.60, 1.152, z, -s * H]), ...[0, 1, 2, 3, 4, 5].map(i => [0, s * 0.86, 1.14, -0.40 + i * 0.56, s * H])]),
  stands: [[0, 0.12, 0.735, 0.55, -0.4], [0, -0.14, 0.735, 1.5, 2.8], [0, 0.08, 0.735, 2.25, 0.3], [0, -0.62, 0.63, 3.55, 2.9], [0, 0.80, 0.63, 3.62, -2.2], ...sides(s => [-1.48, -1.91, -2.33, -2.75, -3.18, -3.61, -1.06].map((z, i) => [0, s * 1.09, 0.383, z, s * [1.32, 1.82, 1.32, 1.82, 1.32, 0.5, 1.57][i]]))],
  lamps: { front: [[0, 1.09, -4.215, 0.068]], rear: [[0.63, 0.458, 4.13, 0.026]] },
};
// The California cars have an open part with benches at either end; one gets on between the benches and the cabin, or straight onto a bench.
const C = MADE.calcar, CAL = C && { ...C, board: [1.17, 0.406], foot: 0, top: TOP, inside: [[0, 2.62, 0.7, 85], [0, 2.62, -0.7, 85], [0, 2.5, -3.3, 70], [0, 2.5, 3.3, 70]], conductor: [0, 0.04, 0.765, 2.72, 0.25], doors: sides(side => [...C.doors.filter(d => d.side === side).map(d => ({ ...d, steps: [[1.17, 0.406]] })), { section: 0, side, z: -3.37, bench: true, steps: [] }, { section: 0, side, z: 3.37, bench: true, steps: [] }]) };

export const FACTS = { ...MADE, ...(CAL ? { calcar: CAL } : {}), ...Object.fromEntries(Object.keys(NUMBERS).map(k => [k, POWELL])) };
