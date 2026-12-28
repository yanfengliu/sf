import { FAR, world as harry } from './harry-plan.js';
import { at as portsmouth, benches } from './portsmouth-plan.js';
import { world as union } from './union-plan.js';

// Street things corrected by hand. Format: regions/README.md.
// Union Square has seats of granite and bins of its own (square.js): the wooden benches, bins and the drinking fountain that the city's lists put there would stand in the planters and on the stage.
// Before the Ferry Building the curbs lie elsewhere than in the city's map: what the lists put along them stood in the roadway; the red alarm box stood in the middle of the plaza; one lamp of the row along the platforms was out of line and two were missing.
const TOWN = 233.4, BAY = 53.4, curb = (u, d) => harry(u, FAR(u) + d);
export default {
  drop: [
    { at: [997.63, 740.41], r: 1.15, what: ['bench_wood'] }, // the seat above the public hall at Chinatown Station belongs on the terrace
    ...[[-24, -24], [-24, 0], [-24, 24], [-2, -24], [-2, 0], [-2, 24], [12, -26], [12, 0], [12, 24]].map(p => ({ at: portsmouth(...p), r: 16.5, what: ['bench_wood', 'litter_bin', 'fountain'] })), // Portsmouth Square has its benches from the scan
    ...[-36, -12, 12, 36].map(u => ({ at: union(u, 0).map(q => +q.toFixed(2)), r: 27, what: ['bench_wood', 'litter_bin', 'fountain'] })),
    { at: harry(5.8, 56.6), r: 3, what: ['fire_alarm_box'] }, { at: harry(51, 80), r: 12.5, what: ['parking_meter', 'hydrant_low'] }, { at: harry(12.5, 86), r: 9, what: ['news_rack', 'lamp_acorn'] }, { at: harry(35.3, 54.8), r: 1.5, what: ['lamp_tear2'] },
  ],
  add: [
    ...benches,
    ...[[35.4, 51.1], [35.4, 38.3], [61.4, 38.2]].map(([u, v]) => ({ what: 'lamp_tear2', at: harry(u, v), turn: BAY })), { what: 'lamp_acorn', at: harry(0.4, 89.6), turn: BAY },
    ...[40, 47.9, 54.8, 61.8].map(u => ({ what: 'parking_meter', at: curb(u, 0.5), turn: TOWN })), { what: 'hydrant_low', at: curb(43.6, 0.65), turn: BAY }, ...[-1.3, -3.4].map(u => ({ what: 'news_rack', at: harry(u, 90), turn: TOWN })),
  ],
};
