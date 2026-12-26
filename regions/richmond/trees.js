import { W } from './legion-lines.js';

// Trees and shrubs of the Richmond's famous places. Legion of Honor: both lawns are open grass; shrubs before the balustrade and at the pavilions where the laser scan of 2023 shows them (heights and widths: that scan; kinds: photographs of 2008 to 2015).
const both = (x, z, r) => [[...W(x, z), r], [...W(-x, z), r]].map(p => p.map(v => +v.toFixed(2))), low = ([x, z, h, r]) => ({ species: 'shrub', at: W(x, z).map(v => +v.toFixed(2)), h, r });
// St. Ignatius: the tall palm beside the east tower (scan: 17.7 m), cabbage palms at the steps and the south-west corner, a low hedge of strap leaves before both towers (photographs of 2018 and one without a date). u, v: metres east and south in the church's own axes.
const I = (u, v) => [-2876.76 + 0.98629 * u + 0.16505 * v, 2933.21 - 0.16505 * u + 0.98629 * v].map(q => +q.toFixed(2)), plant = (species, u, v, h, r) => ({ species, at: I(u, v), h, r });
const IGNATIUS = [plant('phoenix', 29.6, -3.4, 16.8, 4.4), plant('cordyline', -11.7, 8.6, 6.6, 1.6), plant('cordyline', 12, 8.4, 4.4, 1.3), plant('cordyline', -21.2, 0.4, 3.2, 1.1), plant('cordyline', 19.6, 7.4, 3.6, 1.2), ...[-19.6, -18.3, -17, -15.7, -14.4, -13.1, 13.4, 14.7, 16, 17.3, 18.6].map((u, k) => plant('shrub', u, 7.3 + k % 2 * 0.3, 0.9 + k % 3 * 0.12, 0.85))];
// Temple Emanu-El: the two olives in the court (scan: 9.8 m high, five metres to both sides of the axis).
const TEMPLE = [-5, 5].map(u => ({ species: 'olive', at: [-3527.7 + 0.99803 * u + 0.06279 * 47, 1568.05 - 0.06279 * u + 0.99803 * 47].map(q => +q.toFixed(2)), h: 9.6, r: 3 }));
// Holy Virgin Cathedral: nothing grows in the line of the wall on Geary or before the gate; two bushes behind the wall (scan). u, v: metres east and south in the church's own axes.
const V = (u, v) => [-5859.22 + 0.99803 * u + 0.06279 * v, 2381.7 - 0.06279 * u + 0.99803 * v].map(q => +q.toFixed(2)), VIRGIN = [[-26, 13.1, 2.6, 1.3], [-20.6, 14, 3.1, 1.2]].map(([u, v, h, r]) => ({ species: 'shrub', at: V(u, v), h, r }));
export default {
  drop: [...[[-26.7, 15.6], [-22.7, 15.6], [-18.7, 15.7], [-14.8, 15.7], [-13.8, 14.3]].map(p => [...V(...p), 0.9]), [-2848.1, 2925, 1.5], ...both(12, 62, 12), ...both(12, 80, 12), ...both(27, 62, 10), ...both(28, 80, 12), ...both(43, 79, 12.5), ...both(11, 98, 11), ...both(32, 100, 12)],
  add: [[-26.6, 101.9, 2.4, 2.2], [-39.9, 103.2, 4.2, 2.6], [-30.8, 103.6, 3.1, 1.9], [-43.6, 102.1, 1.9, 0.9], [31, 100.2, 1.8, 1.5], [33.2, 103, 2.1, 1.6], [37.4, 100.6, 2, 1.1], [38.1, 103.3, 1.7, 1.2], [28.4, 100, 1.6, 1.1], [28, 103.8, 1.2, 1], [23.9, 100.6, 1.8, 0.7], [-34.4, 53, 1.9, 1.2], [31.5, 53.2, 2.1, 1.3], [34.6, 53.2, 1.9, 1.3], [37.4, 53.2, 2, 1.2]].map(low).concat(IGNATIUS, TEMPLE, VIRGIN),
};
