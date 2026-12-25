import { W } from './valley.plan.js';

// Lamps, benches and other single objects of the park.
const at = (u, v) => W(u, v).slice(0, 2).map(t => Math.round(t * 100) / 100);

export default {
  // Conservatory valley: four old lamps at the foot of the slope (photographs of 2012 and 2023, places from the laser scan)
  add: [[-38.8, 50], [-24, 49.7], [24, 49.3], [38.3, 49.5]].map(([u, v]) => ({ what: 'lamp_acorn', at: at(u, v), turn: 0 })),
  // the park's list has brown benches where the green ones of the slope and the beds are built (valley.js)
  drop: [[-46.3, 49.6], [-20.5, 49.1], [17.7, 49.6], [40.9, 49.2], [20.5, 24.9], [-14.6, 93.4], [-10.9, 94.1]].map(([u, v]) => ({ at: at(u, v), r: 1.5, what: ['bench_wood'] })),
};
