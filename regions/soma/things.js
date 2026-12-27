import { V } from './hallidie/plan.js';
import { CLEAR } from './entrances/plan.js'; import { CLEAR as WIDE } from './entrances/plazas.plan.js'; // the ways down into the stations

// Street things corrected by hand South of Market. Format: regions/README.md.
// Hallidie Plaza: its golden lamp posts are part of the square itself (hallidie/yard.js), so the plain ones that the city's list puts there go; the bus shelters stand where the laser points of 2023 show their roofs.
const LAMPS = [[-18.3, -23.2], [-23.6, -15.8], [-28.9, -8.4], [30.5, -30.2], [37.9, -24.9], [45.3, -19.6], [52.7, -14.3], ...[-22.6, -16.6, -10.5, -4.4, 1.7].map(v => [-2.4, v]), ...[-22.9, -16.8, -10.7, -4.6, 1.5].map(v => [17.7, v])];

export default {
  add: [
    { what: 'shelter', at: V(-2.5, -21), turn: 45 }, { what: 'shelter', at: V(-2.5, -7.6), turn: 45 }, { what: 'shelter', at: V(18.9, -22.4), turn: 225 }, { what: 'hydrant_low', at: V(34.5, 12.6), turn: 135 },
  ],
  drop: [
    ...CLEAR, ...WIDE,
    ...LAMPS.map(([u, v]) => ({ at: V(u, v), r: 1.2, what: ['light_straight'] })), { at: V(-2.5, 4.2), r: 1.5, what: ['shelter'] }, { at: V(34.5, 3.7), r: 1.5, what: ['hydrant_low'] },
  ],
};
