// Shelters on the high platforms of the streetcars, their backs to the wind from the bay; two wooden poles that a list of reported lamps still has there are gone, the lines are buried. Form: regions/README.md
import { HIGH } from './plan.js';
export default {
  add: HIGH.flatMap(h => h.roofs.map(([x, z, along]) => ({ what: 'shelter', at: [x, z], turn: ((along + 180) % 360 + 360) % 360 }))),
  drop: [[2149.8, 511.3], [1195.4, -562.6]].map(at => ({ at, r: 2, what: 'pole_light' })),
};
