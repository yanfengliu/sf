import { world as union } from './union-plan.js';

// Street things corrected by hand. Format: regions/README.md.
// Union Square has seats of granite and bins of its own (square.js): the wooden benches, bins and the drinking fountain that the city's lists put there would stand in the planters and on the stage.
export default {
  drop: [-36, -12, 12, 36].map(u => ({ at: union(u, 0).map(q => +q.toFixed(2)), r: 27, what: ['bench_wood', 'litter_bin', 'fountain'] })),
};
