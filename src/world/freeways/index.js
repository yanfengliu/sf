// Freeways, ramps, viaducts, overpasses and elevated tracks of the whole city. Belongs to the session "freeways" (docs/work/prompt.md); until it starts, nothing is drawn here.
// The page calls buildFreeways() once the ground stands. groundAt(x, z) is the exact ground, coarse(x, z) the 1 m height map.
// Give back { ready } (a promise: the first picture waits for it), and if you like update(dt, clock) for what moves and find for clicks (see treeFinder in src/app/finders.js).
export function buildFreeways() { return { ready: Promise.resolve() }; }
