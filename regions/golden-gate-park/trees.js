import { W } from './valley.plan.js';

// Trees of the park one by one. Places, heights and crowns were measured in the laser scan of 2023; what they are was read from photographs and from the aerial picture of 2022.
// Conservatory valley: places along the house (u to the east, v towards the drive), height, radius of the crown.
const valley = (species, list, o) => list.map(([u, v, h, r]) => { const [x, z] = W(u, v); return { species, at: [Math.round(x * 100) / 100, Math.round(z * 100) / 100], h, r, ...o }; });

const add = [
  // Canary Island date palms: six between the glasshouse and the slope, two young ones in the big round beds
  ...valley('phoenix', [[-31.2, 27.5, 10.2, 4.1], [-12, 31, 21.8, 4.5], [-10.5, 37, 10, 3.6], [11, 31.6, 16.6, 4.4], [11.4, 41.2, 17.6, 4], [14.5, 27, 10, 3.8], [31.1, 27.1, 12.4, 3.9], [-43.5, 69.8, 4.8, 2.8], [44.4, 69.8, 4, 2.2]]),
  // the clump of redwoods on the island west of the underpass
  ...valley('redwood', [[-9.4, 96.1, 18.2, 4.6], [-12.9, 92.9, 14, 4.1], [-18.6, 93.9, 14, 3.4]]),
  // dense evergreen shrubs that close the valley to the east
  ...valley('pittosporum', [[46.1, 33.9, 12.1, 6.2], [52.9, 33.1, 9.9, 5.2], [55.1, 39.4, 8.9, 4.6], [48.1, 44.2, 6.6, 3.6], [47.9, 50.1, 6.2, 3], [37.9, 31.1, 6.5, 3], [41.4, 40.1, 6.2, 3.1], [53.6, 27.1, 6.9, 2.9]]),
  // the dark group behind the west end of the slope
  ...valley('cypress', [[-56.6, 36.9, 20.3, 5.6], [-60.4, 33.4, 18.8, 4.8], [-51.9, 38.2, 18.6, 3.2], [-54.1, 31.4, 18.3, 3.4], [-47.4, 36.1, 11.8, 2.2]]),
];

// The rules put trees where the old aerial map showed something dark. Nothing but what is listed above stands on the lawns between the glasshouse and the drive: circles over the whole valley.
const lawn = []; for (let v = 30; v <= 108; v += 15.6) for (let u = -37.5; u <= 37.6; u += 15) if (!(v < 40 && Math.abs(u) > 37) && !(v > 100 && u < -20)) lawn.push([u, v, 11]); for (let u = -36; u <= 36; u += 12) lawn.push([u, 15, 9]);

export default {
  drop: [...lawn.map(([u, v, r]) => [...W(u, v), r]), [...W(-2.4, 112.6), 2], [...W(4.6, 112.6), 2], [...W(-15, 92.4), 2.5], [...W(40, 28.2), 2.5], [...W(-4.2, -56.6), 2]].map(([x, z, r]) => [Math.round(x * 100) / 100, Math.round(z * 100) / 100, r]), // bowls and parapets of the underpass that were taken for trees; twins of what is planted above; the great eucalyptus behind the dome, felled between the scan and August 2023
  add,
};
