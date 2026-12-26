import { W } from './valley.plan.js';
import { world } from './de-young.plan.js';

// Trees of the park one by one. Places, heights and crowns were measured in the laser scan of 2023; what they are was read from photographs and from the aerial picture of 2022.
// Conservatory valley: places along the house (u to the east, v towards the drive), height, radius of the crown.
const valley = (species, list, o) => list.map(([u, v, h, r]) => { const [x, z] = W(u, v); return { species, at: [Math.round(x * 100) / 100, Math.round(z * 100) / 100], h, r, ...o }; });

// around the de Young Museum, in its axes (de-young.plan.js)
const museum = (species, list, o) => list.map(([u, v, h, r]) => ({ species, at: world([[u, v]])[0], h, r, ...o }));

const add = [
  // Canary Island date palms on the lawns before the museum and at the pond
  ...museum('phoenix', [[23.6, 55.1, 15.4, 4.2], [41.1, 47.9, 17.5, 4.2], [49.9, 46.9, 11.8, 3.6], [66.6, 45.9, 9.9, 3.4], [57.4, 54.5, 7.6, 3.1], [2.6, 55, 9.1, 3.6], [-6.1, 55.4, 8.2, 3.5], [-11.4, 46.9, 8.4, 3.5], [-20.6, 45.9, 8.2, 3.5], [-21.6, 55.6, 8.9, 3.5], [-37.4, 46.9, 11.8, 3.9], [-46.9, 54.8, 10.5, 3.9], [-54.1, 54.9, 9.2, 3.6], [-56.2, 47, 9.1, 3.8], [-73.6, 46.6, 13.3, 3.6], [-75.6, 63.1, 12.7, 3.6], [99.1, 54.6, 14.1, 4.4], [103.6, 53.9, 14.4, 4.4]]),
  // young magnolias on the lawn east of the house, many stems each
  ...museum('magnolia', [[82.25, 21.7, 2.8, 1.2], [89.6, 21.9, 3.1, 1.3], [84.8, 24.1, 3.2, 1.3], [80, 24.3, 2.7, 1.1], [87.4, 26.8, 2.9, 1.2], [77.9, 26.9, 2.8, 1.1], [82.5, 2.7, 4.2, 1.9]]),
  // by the side door: a red-leaved plum for the red maple there, a dark shrub
  ...museum('plum', [[74.6, 8.2, 3.9, 1.9]]), ...museum('shrub', [[73.9, 3.6, 2.6, 1.6], [87.2, 9.2, 2.2, 1.7], [90.6, 6.4, 2.4, 1.8]]),
  // what grows in the courts of the house
  ...museum('eucalyptus', [[-46, -10, 13, 2.6], [-36, -9.6, 11.5, 2.3], [-27, -9.6, 12.5, 2.4]]), ...museum('shrub', [[14, -5.8, 3, 1.4], [24, -4.7, 3.4, 1.6], [34, -4.6, 3, 1.5], [45, -4.7, 3.6, 1.7], [55, -4.6, 3.2, 1.6], [-50, 16.2, 3, 1.5], [-43, 16.2, 2.6, 1.2]]),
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

// The same before the museum, on its east side and west of it as far as the hedge.
const yard = []; for (let u = -57; u < 78; u += 10.8) for (const v of [46, 57.5]) yard.push([u, v, 8.2]); for (const v of [24, 34, 44, 54]) for (const u of [78, 88, 98]) yard.push([u, v, 8]); for (const [u, v] of [[-70, 49], [-79, 52], [-88, 56], [-70, 59], [-80, 62], [-68, 42], [-98, 53], [-103, 64], [-92, 66]]) yard.push([u, v, 7.5]); for (const u of [8, 20, 32, 44, 56, 66]) yard.push([u, -4.6, 3.4]);

// Japanese Tea Garden, in its axes (u to the east, v to the south from -4470, 3500): false shrubs that were the footbridge, shrubs in the ponds (those of the garden are in tea-garden.js), and trees whose trunk stood in a path
const tea = (species, list) => list.map(([u, v, h, r]) => ({ species, at: [Math.round((u - 4470) * 100) / 100, Math.round((v + 3500) * 100) / 100], h, r })), teaDrop = [[33.7, -5.1], [32.1, -4.1], [35.8, -4.2], [30.5, -3.1], [35.4, -3.4], [36.8, -3.2], [34.6, -1.3], [35.5, -0.6], [36.1, -1.9], [33.8, 0.8], [36.8, 2.2], [38.8, 2.8], [37, 5.3], [37.3, -10], [25.6, 1.9], [49, 3.3], [44, 33.3], [45.6, 29.3], [35.9, 31.1], [44.7, 10.6], [53.4, 23.5], [48.9, 14.3], [83.3, -7.9], [22.9, 13.2], [27.3, 30.6], [37.6, 13.8], [54.8, 8.1], [57.7, 7.6], [72.1, -6.9], [80.8, -13.9]];
add.push(...tea('broadleaf', [[50.1, 1.7, 8.8, 3.5], [54.8, 9.1, 9, 3.5], [57.9, 9, 9.7, 2.4]]), ...tea('plum', [[72.1, -6.9, 4.8, 2.9], [81.6, -14.4, 4.7, 2.8]]));

export default {
  drop: [[-7898.6, 3474.9, 1], [-7823.31, 4080.5, 1], /* sails of the two windmills, taken for trees in the scan */ ...teaDrop.map(([u, v]) => [u - 4470, v + 3500, 0.6]), ...yard.map(([u, v, r]) => [...world([[u, v]])[0], r]), ...lawn.map(([u, v, r]) => [...W(u, v), r]), [...W(-2.4, 112.6), 2], [...W(4.6, 112.6), 2], [...W(-15, 92.4), 2.5], [...W(40, 28.2), 2.5], [...W(-4.2, -56.6), 2]].map(([x, z, r]) => [Math.round(x * 100) / 100, Math.round(z * 100) / 100, r]), // bowls and parapets of the underpass that were taken for trees; twins of what is planted above; the great eucalyptus behind the dome, felled between the scan and August 2023
  add,
};
