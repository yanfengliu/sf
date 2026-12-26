// Nothing grows in the bed of the water.
import { HUNTINGTON, RAINBOW } from './plan.js';
export default { drop: [[-4763.5, 3648.4, 5.4], [-5156.7, 3333.7, 4.4], ...[HUNTINGTON, RAINBOW].flatMap(({ banks }) => banks.filter((_, i) => i % 2 === 0).map(b => [b[0], b[1], 3.1]))], add: [] };
