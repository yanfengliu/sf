// Where the swell of the Pacific is drawn as it breaks on rocks and walls (index.js). A box in metres (x east, z south), a number every STEP metres (tools/bake/yards/breakers.mjs).
// from: where the swell comes from, degrees round from north; period: seconds between two waves; high: height of an ordinary one out at sea, metres; depth: how deep the sea is far out, metres; slope: how fast it gets there; land: south of this z the coast goes through the eastern side of the box; target: the place on the sea wall where a film may let a wave break
export const STEP = 2;
export const SHORES = [
  { name: 'lands', file: 'sheets/B5/breakers.bin', survey: 'dem_B5', box: { x0: -9000, z0: 2048, w: 704, h: 640 }, from: 289, period: 10.4, high: 2.0, depth: 15, slope: 0.024, land: 2236, target: [-8324, 2452] },
];
