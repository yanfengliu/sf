// The equipment of the playgrounds of the city, in metres round the middle of each piece: x to its right, z ahead (the way one looks on a swing and slides down), y up from the ground. What it looks like is in kit.js, how children use it here. No three.js.
//   box: the ground it needs [x0, z0, x1, z1]; slides, swings, domes, sand, blocks, swinging: as in places.js, not yet turned
export const SEAT = 0.52 /* top of the seat of a swing above the ground */, BAY = 3.2, BEAM = 2.45, LOW = 1.25, HIGH = 1.55, MOUND = 0.78;
// The way down from a deck of height h at x: the bed of the chute.
export const chute = (x, h) => { const k = h / LOW; return [[x, h + 0.02, 0.66], [x, h, 0.96], [x, h * 0.80, 0.96 + 0.5 * k], [x, h * 0.44, 0.96 + 1.25 * k], [x, h * 0.25, 0.96 + 1.78 * k], [x, 0.25, 0.96 + 2.4 * k]]; };
const slide = (x, h) => ({ foot: [x, -1.45 - h * 0.75], up: [[x, 0, -0.72 - h * 0.72, 'climb'], [x, h + 0.02, -0.5, 'walk'], [x, h + 0.02, 0.2, 'walk']], down: chute(x, h).map(([a, b, c]) => [a, b + 0.03, c]) });
const swings = n => ({ box: [-n * BAY / 2 - 0.8, -2.7, n * BAY / 2 + 0.8, 2.9], swings: Array.from({ length: n * 2 }, (_, i) => [((i >> 1) + (i & 1 ? 0.7 : 0.3)) * BAY - n * BAY / 2, 0]), swinging: [[-n * BAY / 2, 0], [n * BAY / 2, 0]] });
export const KITS = {
  swings1: swings(1), swings2: swings(2), swings3: swings(3),
  tower: { box: [-1.4, -2.9, 1.4, 4.3], slides: [slide(0, LOW)], blocks: [[0, 0, 1.25], [0, 1.9, 0.75], [0, 2.8, 0.7]] },
  castle: { box: [-3.2, -3.1, 3.2, 4.9], slides: [slide(-1.9, HIGH), slide(1.9, LOW)], blocks: [[-1.9, 0, 1.3], [0, 0, 1], [1.9, 0, 1.25], [-1.9, 1.9, 0.75], [-1.9, 3.1, 0.75], [1.9, 1.9, 0.75], [1.9, 2.8, 0.7]] },
  mound: { box: [-1.5, -1.5, 1.5, 1.5], domes: [[0, 0, 1, MOUND]] },
  sandbox: { box: [-2, -2, 2, 2], sand: [[-0.7, -0.6], [0.75, -0.5], [-0.5, 0.75], [0.8, 0.8]], blocks: [[0, 0, 1.95]] },
};
// Posts and rails, and roofs, slides and rubber.
export const TINTS = [[0x3d5c48, 0xb58c35], [0x2f5a86, 0xa33a2b], [0x85765a, 0x2f7a6c], [0x595f63, 0xb2622b], [0x4d4268, 0x5c7630], [0x2c6a6f, 0xd2b04a], [0x6d3a33, 0x3f6fa0]];
// What the pieces [name, x, y, z, dir, size] of a playground offer, in the city.
export function offer(kit) {
  const o = { swings: [], slides: [], domes: [], sand: [], blocks: [], swinging: [] }; for (const [name, X, Y, Z, dir, k = 1] of kit) {
    const K = KITS[name], c = Math.cos(dir), s = Math.sin(dir), at = (x, z) => [X + (x * c + z * s) * k, Z + (z * c - x * s) * k], up = ([x, y, z, how]) => { const [a, b] = at(x, z); return how ? [a, Y + y * k, b, how] : [a, Y + y * k, b]; };
    for (const [x, z] of K.swings ?? []) { const [a, b] = at(x, z); o.swings.push({ x: a, y: Y + SEAT, z: b, L: BEAM - SEAT, dir }); } for (const l of K.slides ?? []) o.slides.push({ foot: at(...l.foot), up: l.up.map(up), down: l.down.map(up) }); for (const [x, z, r, h] of K.domes ?? []) { const [a, b] = at(x, z); o.domes.push([a, Y, b, r * k, h * k]); } for (const [x, z] of K.sand ?? []) o.sand.push(at(x, z)); for (const [x, z, r] of K.blocks ?? []) o.blocks.push([...at(x, z), r * k]); for (const [x, z] of K.swinging ?? []) o.swinging.push(at(x, z));
  } return o;
}
