import { BENCHES, W, turnOf } from './palace-plan.js';

export default {
  add: BENCHES.map(([x, z, d]) => ({ what: 'bench_wood', at: W(x, z).map(v => +v.toFixed(2)), turn: +((turnOf(d) + 720) % 360).toFixed(1) })), // round the lagoon of the Palace of Fine Arts, facing the water
  drop: [[-3215.8, -84.8], [-3197, -129.3], [-3124.7, -66.9]].map(at => ({ at, r: 2, what: ['hydrant_low'] })) // they stood at the kerbs of the old road, now in the walks of the park over the tunnels
};
