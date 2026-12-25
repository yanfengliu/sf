// Trees of the Presidio that are known one by one (format: regions/README.md). Places, heights and crowns: laser scan of 2023; kinds: photographs (notes.md).
import { CENTRE, W } from './plaza-lines.js';
// Visitor plaza of the bridge: low bushes in the planter along its lower edge and in the bed between the stairs and the Round House (scan: 0.4 to 1 m high).
const PLANTER = Array.from({ length: 13 }, (_, i) => ({ species: 'shrub', at: W(CENTRE, -16 - 1.65 * i, 16 + (i % 3 - 1) * 0.22), h: 0.75 + (i * 7 % 5) * 0.07, r: 0.72 + (i * 3 % 4) * 0.06 }));
const BED = [[-4933.5, -667.4, 1.05, 0.85], [-4932.4, -668.1, 0.8, 0.7], [-4931.1, -666.4, 0.85, 0.8], [-4932.6, -666.3, 1, 0.8]].map(([x, z, h, r]) => ({ species: 'shrub', at: [x, z], h, r }));
// Clipped hedge behind the statue and the four taller bushes at the foot of the slope (all from the scan).
const HEDGE = [...Array.from({ length: 13 }, (_, i) => ({ species: 'shrub', at: W(CENTRE, -56.15, 17.9 + 0.79 * i), h: 0.62 + (i * 5 % 3) * 0.03, r: 0.66 })), ...[[-60.4, 19.4, 1.7, 1], [-60.2, 21, 1.7, 1.1], [-60.2, 23.3, 1.4, 1], [-58.4, 20.5, 1.2, 1.3]].map(([u, v, h, r]) => ({ species: 'shrub', at: W(CENTRE, u, v), h, r }))];
// Behind the white house at Fort Point: the tall double cypress, the cypresses along the edge of the bluff, two bushes.
export default {
  drop: [[-5013, -890, 15], [-5027, -889, 13], [-5026, -911, 12], [-5043, -899, 9], [-5054, -911, 11], [-5047, -917, 6], [-5002, -875.5, 8], [-4995, -853, 8]],
  add: [
    ...PLANTER, ...BED, ...HEDGE,
    { species: 'cypress', at: [-5023.2, -886], h: 23, r: 8.2 }, { species: 'cypress', at: [-5025.8, -889.6], h: 19.5, r: 6.6 },
    { species: 'cypress', at: [-5025.5, -912.5], h: 13.8, r: 4.6 }, { species: 'cypress', at: [-5041.5, -900.5], h: 9.6, r: 3.6 }, { species: 'cypress', at: [-5046.5, -896.5], h: 9.1, r: 3.4 },
    { species: 'cypress', at: [-5052.5, -911.5], h: 7.2, r: 2.9 }, { species: 'cypress', at: [-5057.5, -911.3], h: 7.6, r: 3 }, { species: 'cypress', at: [-5061.5, -910.5], h: 7.4, r: 2.8 }, { species: 'cypress', at: [-5045.5, -916.5], h: 6.4, r: 2.6 }, { species: 'cypress', at: [-5049.5, -917.5], h: 5.9, r: 2.4 },
    { species: 'pittosporum', at: [-5022.5, -919.5], h: 4.5, r: 2.4 }, { species: 'pittosporum', at: [-5008.5, -899.5], h: 3.1, r: 1.2 },
  ],
};
