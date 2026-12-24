// Buses of 2026: Muni's New Flyer Xcelsiors (12.2 and 18.3 m, hybrid and trolley), the same body in the paint of SamTrans, and the high coach of Golden Gate Transit, of the tour operators and of the companies' shuttles.
const W = 2.59, wheels = (z, front, dual = 0) => [1, -1].flatMap(side => [{ x: side * 1.08, y: 0.48, z, side, front }]);
export const BUSES = {
  bus40: { family: 'bus', kind: 'bus', label: 'Muni bus', length: 12.5, width: W, height: 3.3, radius: 0.48, sign: true, sections: [{ guides: [-3.6, 3.6], ends: [-6.4, 6.1], wheels: [...wheels(-3.6, true), ...wheels(3.6, false)] }], doors: [], driver: [0, -0.55, 1.05, -5.2, 0], seats: [], stands: [], lamps: { front: [[0.95, 0.85, -6.42, 0.09]], rear: [[1.1, 1.1, 6.12, 0.07]] } },
};
