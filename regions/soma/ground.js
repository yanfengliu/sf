// Ground laid out by hand South of Market. Format: regions/README.md.
import hallidie from './hallidie/ground.js';
import { areas as powell } from './hallidie/powell.js';
import chase from './chase/ground.js';
import transit from './transit/ground.js';
import { areas as stations, drop as holes } from './entrances/ground.js';

export default {
  areas: [
    ...powell, ...hallidie.areas, ...chase.areas, ...transit, ...stations,
    // The ballpark draws its own field at 3.77 m and floors a little below it (oracle-park/field.js); the surveyed ground lies at the same height and would show through, so it goes down here. The outline runs under the first rows of the stands and just outside the outfield wall.
    { name: 'Ballpark, below the field', y: 2.3, pave: 'soil', ring: [[2693, 2467.5], [2696.4, 2468.4], [2700.2, 2471.6], [2744.7, 2515.8], [2746.6, 2544.3], [2747.4, 2552], [2749.8, 2573.9], [2750.4, 2582.1], [2730.3, 2591.8], [2729.1, 2596.2], [2696.6, 2612.3], [2689.6, 2606.6], [2683.4, 2601.6], [2660, 2600.3], [2656.6, 2601.6], [2610.4, 2569.5], [2607.5, 2566.6], [2604.9, 2562.9], [2603.3, 2559.3], [2602, 2555.1], [2601.6, 2551], [2602, 2546.1], [2603.1, 2542], [2605, 2537.8], [2607.3, 2534.6], [2644.5, 2497.2], [2685.1, 2468.5], [2693.3, 2466.4]] },
  ],
  steps: [...hallidie.steps, ...chase.steps], drop: [...hallidie.drop, ...chase.drop, ...holes],
};
