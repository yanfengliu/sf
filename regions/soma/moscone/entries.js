// Only the walls at grade count for walking. Both crossings of Howard clear the street below.
import { at, plan, entry, DOORS, NORTH, SOUTH, WEST, ESPLANADE } from './plan.js';

const body = (name, footprint) => {
  const ring = plan(footprint);
  return { ring, walls: [ring], doors: DOORS[name].map(p => entry(...p)) };
};

export default [
  { id: 'moscone-south', name: 'Moscone Center South', text: 'The first hall opened in 1981. The expansion finished in 2019.\nBelow Howard Street the exhibition floor runs all the way to the North hall.', at: at(52.4, 32.5), ground: 9.6, top: 33.8, r: 88.5, face: [-0.71, -0.71], over: [at(12, 31)], ...body('south', SOUTH), open: () => import('./south.js') },
  { id: 'moscone-north', name: 'Moscone Center North', text: 'Opened in 1992 below Yerba Buena Gardens\nAn enclosed gallery crosses Howard to the South hall. An open bridge leads to the gardens on the other side.', at: at(5, -21), ground: 9.6, top: 17, r: 81.2, face: [0.71, 0.71], over: [at(52, -30), at(11, -28)], ...body('north', NORTH), open: () => import('./north.js') },
  { id: 'moscone-west', name: 'Moscone Center West', text: 'Opened in 2003 at Fourth and Howard\nFour angled bays lead to the curved glass wall around the corner.', at: at(-224.5, -73), ground: 9.2, top: 41.4, r: 100.5, face: [1, 0], over: [at(-222, -65)], ...body('west', WEST), open: () => import('./west.js') },
  { id: 'yerba-buena-play', name: 'Children’s Garden', text: 'An elevated play court between the open bridge, the carousel and the rink', at: at(-40, 115), ground: 14.5, top: 8, r: 61.5, face: [0.71, 0.71], over: [at(-40, 93)],
    ring: plan([[-62, 55], [-70, 69], [-59, 92], [-62, 108], [-73, 112], [-73, 122], [-63, 122], [-63, 159], [-43, 159], [-43, 172], [-32, 172], [-32, 119], [-11, 102], [-14, 79], [-34, 67]]),
    walls: [plan([[-73, 112], [-73, 122], [-63, 122], [-63, 159], [-39, 159], [-39, 128], [-55, 117], [-62, 108]]), plan([[-42, 165], [-42, 172], [-32, 172], [-32, 165]])],
    doors: [], open: () => import('./play.js') },
  { id: 'moscone-esplanade', name: 'Esplanade Ballroom', text: 'Opened in 1991\nThe long wing of Moscone South overlooking the Children’s Garden. The main entrances face Howard.', at: at(83.5, 117.5), ground: 13.8, top: 16.3, r: 64.7, face: [-0.71, 0.71], free: true, ...body('esplanade', ESPLANADE), open: () => import('./esplanade.js') },
];
