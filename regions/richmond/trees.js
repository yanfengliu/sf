import { W } from './legion-lines.js';

// Trees and shrubs of the Richmond's famous places. Legion of Honor: both lawns are open grass; shrubs before the balustrade and at the pavilions where the laser scan of 2023 shows them (heights and widths: that scan; kinds: photographs of 2008 to 2015).
const both = (x, z, r) => [[...W(x, z), r], [...W(-x, z), r]].map(p => p.map(v => +v.toFixed(2))), low = ([x, z, h, r]) => ({ species: 'shrub', at: W(x, z).map(v => +v.toFixed(2)), h, r });
export default {
  drop: [...both(12, 62, 12), ...both(12, 80, 12), ...both(27, 62, 10), ...both(28, 80, 12), ...both(43, 79, 12.5), ...both(11, 98, 11), ...both(32, 100, 12)],
  add: [[-26.6, 101.9, 2.4, 2.2], [-39.9, 103.2, 4.2, 2.6], [-30.8, 103.6, 3.1, 1.9], [-43.6, 102.1, 1.9, 0.9], [31, 100.2, 1.8, 1.5], [33.2, 103, 2.1, 1.6], [37.4, 100.6, 2, 1.1], [38.1, 103.3, 1.7, 1.2], [28.4, 100, 1.6, 1.1], [28, 103.8, 1.2, 1], [23.9, 100.6, 1.8, 0.7], [-34.4, 53, 1.9, 1.2], [31.5, 53.2, 2.1, 1.3], [34.6, 53.2, 1.9, 1.3], [37.4, 53.2, 2, 1.2]].map(low),
};
