import { parkAt, parkPath } from './francisco.plan.js';
import { parkWalls } from './francisco.edges.js';
import { courtAt, courtPath } from './court.plan.js';
import { courtWalls } from './court.edges.js';

export default [
  {
    id: 'court-stairs', name: 'Ghirardelli Square steps',
    text: 'Beach and Larkin Streets\nFive flights through the old chocolate factory, past the stone planters and up to the terrace.',
    at: courtAt(55, -30), ground: 7.76, r: 16.2, top: 10.25, face: [-0.17, -0.985],
    over: [], free: true, flat: true, near: 4, doors: [],
    along: courtPath.map(([x, z]) => [x, z]), wide: 2.05,
    walls: courtWalls,
    open: () => import('./court.js'),
  },
  {
    id: 'francisco-stairs', name: 'Francisco Park stairway',
    text: 'From Hyde Street into Francisco Park\nFour flights above the floor of the old reservoir. The park opened in 2022.',
    at: parkAt(14.71), ground: 45.64, r: 15.4, top: 11.4, face: [0.164, 0.986],
    over: [], free: true, flat: true, near: 4, doors: [],
    along: parkPath.map(([x, z]) => [x, z]), wide: 2.2,
    walls: [...parkWalls(-1), ...parkWalls(1)],
    open: () => import('./francisco.js'),
  },
];
