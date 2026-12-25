// Street furniture of the Presidio that is known one by one (format: regions/README.md).
import { BENCHES } from './plaza-lines.js';

export default {
  add: [],
  drop: [
    { at: [-4895, -647.5], r: 11, what: ['bench_wood'] }, // the seats of the bridge's visitor plaza are blocks of concrete (plaza-things.js)
    ...BENCHES.map(([x, z]) => ({ at: [x, z], r: 2, what: ['bench_wood'] })), // its four long benches as well
  ],
};
