import { BENCHES, W, turnOf } from './palace-plan.js';

export default {
  add: BENCHES.map(([x, z, d]) => ({ what: 'bench_wood', at: W(x, z).map(v => +v.toFixed(2)), turn: +((turnOf(d) + 720) % 360).toFixed(1) })), // round the lagoon of the Palace of Fine Arts, facing the water
};
