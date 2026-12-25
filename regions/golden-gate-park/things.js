import { W } from './valley.plan.js';
import { world } from './de-young.plan.js';

// Lamps, benches and other single objects of the park.
const at = (u, v) => W(u, v).slice(0, 2).map(t => Math.round(t * 100) / 100);

export default {
  // Conservatory valley: four old lamps at the foot of the slope (photographs of 2012 and 2023, places from the laser scan)
  add: [[-38.8, 50], [-24, 49.7], [24, 49.3], [38.3, 49.5]].map(([u, v]) => ({ what: 'lamp_acorn', at: at(u, v), turn: 0 })),
  // the park's list has brown benches where the green ones of the slope and the beds are built (valley.js)
  // and brown benches and a bin where the grey logs of the museum lie (de-young-garden.js)
  drop: [...[[21.5, 47.1], [20.4, 52.8], [16.8, 57.8], [37.2, 50.2], [38.9, 60.2], [45.6, 55.2], [48.3, 60.1], [93.9, -3.3], [97, -6.1], [81.2, 18.5], [87.1, 13.4], [96.9, 18.7], [81.4, 30], [94.9, 30], [81.7, 53.2], [94.8, 53.2], [101.5, 41.1], [25.5, 58]].map(p => ({ at: world([p])[0].map(t => Math.round(t * 100) / 100), r: 1.2, what: ['bench_wood', 'litter_bin'] })), ...[[-46.3, 49.6], [-20.5, 49.1], [17.7, 49.6], [40.9, 49.2], [20.5, 24.9], [-14.6, 93.4], [-10.9, 94.1]].map(([u, v]) => ({ at: at(u, v), r: 1.5, what: ['bench_wood'] }))],
};
