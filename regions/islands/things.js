// Sight lines on the garden path along the east side of C3.4. Keep
// the angle of the surveyed posts. Move three clear of the completed
// wall and the gate. The new locations are estimates in site metres.
import { world } from './portico.js';
export const shifts = [
  [55.09, -1.66, 57.57, -1.66],
  [55.02, 33.72, 57.57, 28.65],
  [54.93, 66.08, 57.57, 66.08],
];
const what = 'light_hyde';
export default {
  drop: shifts.map(([u, v]) => ({ what, at: world(u, v), r: 0.65 })),
  add: shifts.map(([, , u, v]) => ({ what, at: world(u, v), turn: 62 })),
};
