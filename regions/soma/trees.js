// Trees measured one by one South of Market. Format: regions/README.md. Places and heights from the laser points of 2023, the kinds after photographs (notes.md).
import { TREES, V, onC, onT } from './hallidie/plan.js';
import { TREES as ROOF, SHRUBS } from './transit/trees.js';
import { at, surface } from './transit/plan.js';
import { NOTREES } from './entrances/plan.js'; import { NOTREES as WIDE } from './entrances/plazas.plan.js';

// the garden on the roof of the Transit Center
const garden = [ROOF, SHRUBS].flatMap(o => Object.entries(o).flatMap(([species, L]) => L.map(([u, v, h, r]) => ({ species, at: at(u, v), h, r, y: +(surface(u, v) - 0.05).toFixed(2) }))));
const row = (species, r, list) => list.map(([x, z, h]) => ({ species, at: [x, z], h, r }));

export default {
  drop: [...NOTREES, ...WIDE, [2512, 2582, 25], [2567, 2657.5, 17], ...[[29, -21, 9], [36, -12, 8], [50, -7, 8], [24, -2, 5], [47, -17.7, 3], [59.4, 3.4, 2], [-15, -10, 11], [-27.8, 3.8, 2]].map(([u, v, r]) => [...V(u, v), r]), [1034.1, 1902.6, 1.2], [2047.4, 1254.6, 1.5], [1901, 1505.1, 1.5], [1896.8, 1509.6, 1.5], [1619.6, 1734.6, 1.2], [1625.5, 1740.4, 1.2], [1627.6, 1742.4, 1.2]],
  add: [
    ...row('fanpalm', 2.4, [ // the plaza before the main gate of the ballpark
      [2520.2, 2562.6, 19.8], [2516.1, 2567.3, 20.3], [2511.5, 2571.2, 19.4], [2508.0, 2574.8, 19.3], [2504.8, 2577.8, 19.5], [2499.8, 2582.8, 19.0], [2522.2, 2576.9, 19.4], [2517.5, 2579.4, 19.4], [2512.0, 2581.6, 18.9], [2505.2, 2584.1, 19.8], [2514.4, 2588.7, 19.1], [2509.7, 2588.9, 19.3], [2502.8, 2588.2, 19.8], [2513.1, 2595.9, 19.4], [2508.8, 2594.8, 20.0], [2502.2, 2596.2, 19.4], [2505.8, 2599.3, 19.5],
    ]),
    ...row('fanpalm', 2.2, [ // between Third Street and the small gate at the bridge
      [2556.5, 2647.0, 19.3], [2562.7, 2651.2, 17.5], [2565.7, 2658.5, 15.8], [2571.6, 2662.8, 15.9], [2576.8, 2666.9, 17.1],
    ]),
    ...[[1619.6, 1734.6, 8.9, 1.5], [1626.6, 1741.4, 8.7, 1.8]].map(([x, z, h, r]) => ({ species: 'lophostemon', at: [x, z], h, r, street: true })), // slender street trees before the museum in Third Street that the rules took for redwoods
    { species: 'plane', at: [1034.1, 1902.6], y: 11.05, h: 10.3, r: 4.9, street: true }, // a street tree of Market Street that the rules took for a pine
    // Hallidie Plaza: four light trees in the brick of the eastern court, evergreens in the bed at the stairs, bushes in the long beds
    ...TREES.map(([u, v], i) => ({ species: 'broadleaf', at: V(u, v), h: 7.2 + (i % 3) * 0.4, r: 2.5, street: true })),
    ...[[28.2, -22, 4.9, 2.2], [31.6, -21.9, 3.6, 1.6], [35.3, -22.3, 5, 2.3]].map(([u, v, h, r]) => ({ species: 'pittosporum', at: V(u, v), h, r })), ...[[27, -19.2, 1.7], [29.4, -15.9, 1.4], [33, -20.7, 1.5]].map(([u, v, h]) => ({ species: 'shrub', at: V(u, v), h, r: 0.9 })),
    ...[-20, -17.6, -15.4, -12.8, -10.6, -8.6].map((v, i) => ({ species: i % 2 ? 'shrub' : 'juniper', at: V(...onC(40.1, v)), h: [2.1, 1.3, 2.4, 1.6, 2, 1.4][i], r: 0.85 })),
    ...[[-3.9, 2.5], [-6, 2.7], [-8.9, 2.4], [-11, 2.8], [-14, 2.3], [-16, 2.1]].map(([v, h]) => ({ species: 'shrub', at: V(...onT(-18.3, v)), h: h + 0.5, r: 2.05, y: 8.05 })), ...[[60.6, 2.7, 1.5], [57, 2.9, 1.2]].map(([u, v, h]) => ({ species: 'shrub', at: V(u, v), h, r: 0.8 })),
    ...garden, ...[[-72.6, 12.2], [-63.7, 11], [-54.3, 11.3], [-44.8, 12.7]].map(([v, h]) => ({ species: 'narrow', at: at(106.2, v), h, r: 1.85, street: true })), // and the row on the square before it
  ],
};
