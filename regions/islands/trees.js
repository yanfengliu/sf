// Estimated planting on the new C3.4 walks. Reserve the clear line
// down the Avenue and the approach to each of the four openings.
import { world, johnsonPoint as johnson } from './portico.js';

const add = [];
function plant(species, at, h, r) {
  add.push({ species, at, h, r, street: species !== 'shrub' });
}

// Slender young street trees down the promenade. Short planting in
// groups at their feet, leaving gaps onto the walkway by the curb.
for (const [i, v] of [12.94, 25.06, 34.27, 49.18, 61.02, 71.16].entries()) {
  const at = world(-1.66, v);
  plant('metrosideros', at, [5.88, 6.53, 5.47, 5.91, 5.28, 6.17][i], [1.84, 2.1, 1.8, 1.85, 1.61, 2.03][i]);
  for (const [x, z, h, r] of [[-.26, -.94, .62, .43], [.31, .85, .54, .43], [-.32, 1.19, .74, .45]])
    plant('shrub', world(-1.66 + x, v + z), h, r);
  if (i !== 2 && i !== 4) {
    plant('shrub', world(-1.34, v - 1.68), .86, .54);
    plant('shrub', world(-1.87, v + 2.03), .57, .41);
  }
}

for (const a of [-27.4, -12.81]) {
  plant('cordyline', johnson(a, 2.25), 3.12, .94);
  for (const [x, d, h] of [[-1.48, 2.2, .6], [-.79, 1.92, .48], [.97, 2.35, .74], [1.56, 1.98, .53]])
    plant('shrub', johnson(a + x, d), h, .44);
}
plant('shrub', johnson(5.21, 2.12), .61, .36);
plant('shrub', johnson(5.97, 2.27), .78, .49);

// Lamps and existing shrubs occupy the other beds in the passage.
for (const v of [-9, -4.92, 40.96, 45.6, 53.38, 57.69, 61.2, 70.31]) {
  plant('shrub', world(57.93, v), .75, .46);
  plant('shrub', world(58.08, v + .69), .52, .36);
}

// The avenue and the passage are up to 1.31 m above the coarse
// terrain at startup. Use the finished ground heights in centimetres.
const levels = [
  417, 418, 418, 417, 418, 417, 418, 418, 419, 417, 419, 417,
  417, 417, 418, 417, 420, 420, 420, 419, 420, 420, 416, 416,
  417, 416, 412, 412, 413, 411, 414, 411, 427, 427, 427, 427,
  427, 424, 424, 424, 423, 424, 423, 424, 445, 447, 459, 461,
  480, 482, 485, 486, 489, 490, 486, 485, 480, 480, 472, 473,
];
add.forEach((tree, i) => { tree.y = levels[i] / 100; });

export default { add };
