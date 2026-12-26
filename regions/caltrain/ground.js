import { BEDS } from './bed.plan.js';
import { BED, FAR, FLOOR, HALF, PLATFORMS, bed, box, deck, place } from './station.plan.js';

// Ballast under all tracks, the six platforms with their yellow edges, the floor of the hall. Ballast and platforms of the station lie as deep and as high as beside a train: the survey only knows their mean.
const BALLAST = { stone: 'gravel', colour: '#57524b', vary: 0.35 }, CONCRETE = { stone: 'concrete', colour: '#86837b', size: [3, 2.33], joint: 0.012, vary: 0.12 }, YELLOW = { stone: 'tile', colour: '#9c6d0e', size: [0.61, 0.61], joint: 0.006, vary: 0.05, turn: 45 };
const on = (list, y) => list.map(([s, t]) => [...place(s, t).map(v => +v.toFixed(2)), +y(s, t).toFixed(3)]), flat = r => r.map(p => p.map(v => +v.toFixed(2))), [s0, t0, s1, t1] = BED;
export default {
  areas: [
    ...BEDS.map(([ring, ...holes]) => ({ name: 'Railway tracks', ring, holes, clip: true, only: 'lot', pave: BALLAST })),
    { name: 'Station tracks', ring: flat(box(s0, t0, s1, t1)), y: on([[s0, t0], [s1, t0], [s1, t1], [s0, t1], [95, t0], [95, t1], [95, 27]], bed), pave: BALLAST },
    { name: 'San Francisco Station', ring: flat(box(-33.6, 23.4, -9.9, 67.2)), y: FLOOR, pave: { stone: 'concrete', colour: '#7f7b72', size: [3.6, 3.6], joint: 0.01, vary: 0.08 } },
    { name: 'San Francisco Station', ring: flat(box(-10, -5.6, s0, 67.4)), y: FLOOR, pave: { stone: 'tile', colour: '#8f887b', size: [1.2, 1.2], joint: 0.006, vary: 0.06 } },
    ...PLATFORMS.flatMap(t => [{ name: 'Platform', ring: flat(box(s0 - 0.2, t - HALF, FAR, t + HALF)), y: on([[0, t], [FAR, t], [0, t + 2]], deck), pave: CONCRETE }, ...[-1, 1].map(e => ({ name: 'Platform', ring: flat(e < 0 ? box(s0 + 2.5, t - HALF, FAR, t - HALF + 0.61) : box(s0 + 2.5, t + HALF - 0.61, FAR, t + HALF)), y: on([[0, t], [FAR, t], [0, t + 2]], deck), pave: YELLOW }))]),
  ],
};
