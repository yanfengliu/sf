// The ground under and before the Transit Center (../ground.js). The city's map has one large lot there and lets First and Fremont Street end at its edge; in truth both run through below the park.
import { at } from './plan.js';

const ring = P => P.map(([u, v]) => at(u, v)), lay = P => P.map(([u, v, y]) => [...at(u, v), y]), edge = { stone: 'granite', colour: '#8f8d87', size: [1.8, 0.4] };
export default [
  { name: 'Transit Center, floor below it', only: 'lot', ring: ring([[-222, -31], [222, -31], [222, 31], [-222, 31]]), pave: { stone: 'concrete', colour: '#96948e', size: [1.5, 1.5], vary: 0.25 } },
  { name: 'Transit Center, square', only: 'lot', ring: ring([[61, -84], [109.5, -84], [109.5, -15], [61, -15]]), pave: { stone: 'granite', colour: '#a3a19b', size: [1.2, 0.6], bond: 'running', vary: 0.35, joint: 0.008 } },
  // road heights at both ends as the streets have them, a kerb lower than the floor beside them in between
  { name: 'First Street below the Transit Center', ring: ring([[-0.8, -30], [15.1, -30], [15.1, 26], [-1.6, 26]]), y: lay([[-0.8, -30, 5.21], [7, -30, 5.3], [15.1, -30, 5.25], [-1, -8, 5.42], [7, -8, 5.48], [15.1, -8, 5.44], [-1.4, 10, 5.56], [7, 10, 5.6], [15.1, 10, 5.55], [-1.6, 26, 5.65], [7, 26, 5.66], [15.1, 26, 5.57]]), pave: 'asphalt', edge },
  { name: 'Fremont Street below the Transit Center', ring: ring([[108.4, -30], [123.6, -30], [122.7, 26], [107.2, 26]]), y: lay([[108.4, -30, 4.66], [115, -30, 4.55], [123.6, -30, 4.17], [108.2, -10, 4.68], [115.5, -10, 4.6], [123.4, -10, 4.32], [107.8, 10, 4.69], [115.2, 10, 4.62], [123, 10, 4.41], [107.2, 26, 4.66], [115, 26, 4.65], [122.7, 26, 4.54]]), pave: 'asphalt', edge },
];
