// Buses of 2026: Muni's New Flyer Xcelsiors (12.2 and 18.3 m, hybrid and trolley), the same body in the paint of SamTrans, and the high coach of Golden Gate Transit, of the tour operators and of the companies' shuttles.
import { doorFacts, seatFacts, standFacts } from './bus/plan.js';
const W = 2.59, A = 3.6036, wheels = (z, front) => [1, -1].map(g => ({ x: g * (front ? 1.103 : 1.146), y: 0.476, z, side: front ? g : -g, front })); // `side` says where the wheel's +x face looks; the rear ones show their other face, the deep dish, to the street
// `numbers`: first and last fleet number of the series; the one that goes into tint[1] stands on the bus (0: the default from bus/letters.js).
export const BUSES = {
  bus40: { family: 'bus', kind: 'bus', label: 'Muni bus', length: 12.5, width: W, height: 3.27, radius: 0.478, sign: true, numbers: [8800, 8969], sections: [{ guides: [-A, A], ends: [-5.86, 6.64], wheels: [...wheels(-A, true), ...wheels(A, false)] }], doors: [doorFacts('front', 0, 0), doorFacts('rear', 0, 2)], driver: [0, -0.62, 1.165, -4.61, 0], seats: seatFacts('bus40'), stands: standFacts('bus40'), lamps: { front: [[1.06, 0.925, -5.60, 0.09]], rear: [[1.169, 1.32, 6.59, 0.064], [1.154, 1.11, 6.59, 0.064]] } },
};
