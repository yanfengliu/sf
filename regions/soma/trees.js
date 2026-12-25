// Trees measured one by one South of Market. Format: regions/README.md. Places and heights from the laser points of 2023, the kinds after photographs (notes.md).
const row = (species, r, list) => list.map(([x, z, h]) => ({ species, at: [x, z], h, r }));

export default {
  drop: [[2512, 2582, 25], [2567, 2657.5, 17]],
  add: [
    ...row('fanpalm', 2.4, [ // the plaza before the main gate of the ballpark
      [2520.2, 2562.6, 19.8], [2516.1, 2567.3, 20.3], [2511.5, 2571.2, 19.4], [2508.0, 2574.8, 19.3], [2504.8, 2577.8, 19.5], [2499.8, 2582.8, 19.0], [2522.2, 2576.9, 19.4], [2517.5, 2579.4, 19.4], [2512.0, 2581.6, 18.9], [2505.2, 2584.1, 19.8], [2514.4, 2588.7, 19.1], [2509.7, 2588.9, 19.3], [2502.8, 2588.2, 19.8], [2513.1, 2595.9, 19.4], [2508.8, 2594.8, 20.0], [2502.2, 2596.2, 19.4], [2505.8, 2599.3, 19.5],
    ]),
    ...row('fanpalm', 2.2, [ // between Third Street and the small gate at the bridge
      [2556.5, 2647.0, 19.3], [2562.7, 2651.2, 17.5], [2565.7, 2658.5, 15.8], [2571.6, 2662.8, 15.9], [2576.8, 2666.9, 17.1],
    ]),
  ],
};
