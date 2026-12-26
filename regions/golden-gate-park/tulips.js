import { boulder } from '../../src/world/assets/landmarks/rocks.js';
import { bed, bench, bush, dice, drift, globe, hedge, layers, pieces, straps, strip } from './garden.js';
import { ARCS } from './tulips.ground.js';
import { FOOT, FRONT, HEDGE, LONG, MIDDLE, MILL, PATH, PLACE, RING, level } from './tulips.plan.js';

// The Queen Wilhelmina Tulip Garden at the foot of the Dutch Windmill, in bloom as in March and April: beds of pot marigolds with tulips standing in them, violet cushions, the clipped hedge, rough stones along the path, blue lilies round the mill.
const { PI, cos, sin, hypot, floor } = Math, GREEN = [0x3f5a26, 0x7c9445], BLADE = [0x4c6834, 0x86995c];
const cup = cols => ({ cols, head: 'cup', r: 0.04, per: 17, up: 0.36, leaf: BLADE, leaves: 26, size: [0.24, 0.05] }), RED = [0x8a0f1e, 0xa3152a, 0x72101c], YELLOW = [0xe9bd12, 0xf0cc30, 0xdda80a], WHITE = [0xdcd9cc, 0xe6e2d2, 0xd0ccba], PINK = [0xc9567c, 0xd8809c, 0xb8446c];
const carpet = (cols, r, per, among, up = 0.1) => ({ cols, r, per, up, leaf: GREEN, leaves: 84, size: [0.09, 0.036], among });
const POT = carpet([0xe0740e, 0xea861a, 0xd3620c], 0.035, 124, [0x93131f, 0.1]), GOLD = carpet([0xe6b512, 0xeec22a, 0xdba00c], 0.034, 90, [0x93131f, 0.08]), PALE = carpet([0xd9d6c8, 0xe2dfd0, 0xcbc7b4], 0.028, 105, [0xd8b41c, 0.08]), BLUE = carpet([0x4b51a0, 0x6a6ec0, 0x3c4190], 0.026, 110, [0x93131f, 0.08]);
const cell = (x, z, s) => { const v = sin(floor(x * s) * 127.1 + floor(z * s) * 311.7) * 43758.5453; return v - floor(v); };
// Patches of colour: wavy borders between the kinds, along the bed.
const patches = (list, size, seed) => (x, z) => { const w = 0.35 * sin(x * 1.7 + seed) + 0.35 * sin(z * 1.9 + seed * 2), k = floor((x * 0.8 + z * 0.6) / size + w * 0.5 + 40); return list[((k * 7 + seed) % list.length + list.length) % list.length]; };
const some = (share, of, seed) => (x, z) => { const v = cell(x + seed, z - seed, 5); return v < share ? floor(v / share * of) : -1; };
const start = ctx => G => G && G.at(PLACE[0], 0, PLACE[1], 0), put = (ctx, list) => { for (const [name, G, o] of list) if (G?.n) ctx.put(name, G, o); };
function planted(T, shape, base, plan, tulips, share, seed, high = 0.2) { const o = { ground: (x, z) => level(x, z) + 0.03, high, seed }; bed(T, shape, { ...o, sorts: base, plan, soil: 0x46362a }); bed(T, shape, { ...o, sorts: tulips.map(c => ({ ...cup(c), per: 60 })), plan: some(share, tulips.length, seed), over: true }); }
// Rough stones side by side along one edge of a bed.
const stones = (S, near, shape, side, from, to, seed) => { const R = dice(seed), k = near ? 1 : 1.12; for (let s = from; s < to;) { const a = 0.12 + 0.12 * R(), p = shape.at(s + a), h = shape.width + 0.12 + 0.08 * R(), u = p[0] + p[2] * h * side, v = p[1] + p[3] * h * side; boulder(S, u, level(u, v) + 0.05, v, a * 1.05 * k, a * 0.75 * k, a * 0.85 * k, { rot: R() * 6, seed: seed * 50 + floor(s * 9), level: near ? 1 : 0, cuts: 7, col: [0x4a4438, 0x544c3e, 0x3f3a31][floor(R() * 3)], lying: false }); s += a * 1.95; } };
const long = ([line, w]) => Object.assign(strip(line, w), { width: w / 2 });

// south of the lawn: the two large beds on either side of the path, the bed in the middle of the way to the mill
export const beds = (ctx, near) => {
  const T = layers(ctx, near), S = ctx.geo(); [T.mean, T.dark, T.leaf, S].forEach(start(ctx)); const A = long(LONG), B = long(FRONT), M = long(MIDDLE);
  planted(T, A, [POT, GOLD, PALE, BLUE], patches([0, 0, 2, 0, 1, 3, 0, 1], 1.5, 3), [RED, RED, YELLOW], 0.2, 5); planted(T, B, [POT, GOLD, PALE], patches([0, 0, 1, 0, 2], 1.7, 1), [RED, YELLOW, RED, WHITE], 0.2, 9); planted(T, M, [GOLD, POT, BLUE], patches([1, 0, 1, 2], 1.6, 2), [RED, PINK, RED], 0.24, 14);
  stones(S, near, A, 1, 1.2, A.long - 1.2, 3); stones(S, near, B, -1, 0.8, B.long - 0.8, 4);
  const cushion = { cols: [0x4a5a2c, 0x7d8a4a], size: 0.075, slim: 0.8, many: 420, bloom: [0x9a3fa6, 0.62], rich: true, fat: 0.1 }; drift(T, [[15.2, 36.6, level(15.2, 36.6), 1.25, 1.75], [13.9, 35.3, level(13.9, 35.3), 0.8, 1.0], [9.3, 21.4, level(9.3, 21.4), 0.7, 0.8]], { ...cushion, seed: 3 });
  put(ctx, [...pieces(T, 0.075, 'tulip beds'), ['stones', S]]);
};
// round the lawn: the hedge with a border at its foot, the ring of beds, lilies and shrubs round the mill, benches
export const lawn = (ctx, near) => {
  const T = layers(ctx, near), S = ctx.geo(); [T.mean, T.dark, T.leaf, S].forEach(start(ctx)); const F = long(FOOT);
  hedge(T, HEDGE.map(([u, v]) => [u, v, level(u, v)]), { wide: 1.3, high: 1.15, side: [0x44591f, 0x7f8f34], top: [0x6f7d22, 0xb3b544], size: 0.055, many: 300, seed: 21, wave: 0.05 });
  planted(T, F, [POT, PALE, GOLD], patches([0, 1, 0, 2, 0], 1.6, 4), [RED, WHITE], 0.16, 22); ARCS.forEach((s, i) => planted(T, s, [i & 1 ? GOLD : PALE, BLUE], patches([0, 0, 1], 1.4, i), [i & 1 ? RED : YELLOW, i & 1 ? PINK : WHITE], 0.26, 30 + i));
  // blue lilies with long leaves in a half ring before the foot of the mill, dark shrubs beside them
  const R = dice(7), ringAt = (a, r) => [MILL[0] + r * sin(a), MILL[1] + r * cos(a)], L = []; for (let i = 0; i < 46; i++) { const a = -0.55 + 1.95 * (i + R()) / 46, r = 5.75 + 1.15 * R(), [u, v] = ringAt(a, r); L.push([u, v, a]); }
  drift(T, L.map(([u, v]) => [u, v, level(u, v) - 0.02, 0.42, 0.46]), { cols: [0x35561f, 0x6f8f3c], bare: true, seed: 5, fat: 0.12 }); if (near) for (const [u, v] of L) { straps(T.leaf, u, v, level(u, v), { n: 26, long: 0.68, w: 0.042, cols: [0x3c6424, 0x83a445], seed: floor(u * 97 + v * 31), spread: 0.16 }); if (R() < 0.3) globe(T.leaf, u + 0.1, v, level(u, v) + 0.1, 0.72, 0.085, 0x6d74b8, { seed: floor(u * 57) }); }
  drift(T, [[-1.02, 6.6, 0.95, 1.05], [-1.3, 6.5, 0.8, 0.85], [1.62, 6.5, 0.9, 1.0], [1.95, 6.3, 0.75, 0.8]].map(([a, r, w, h]) => { const [u, v] = ringAt(a, r); return [u, v, level(u, v) - 0.05, w, h]; }), { cols: [0x2f4a22, 0x5f7a36], size: 0.09, many: 240, seed: 8, rich: true, fat: 0.1 });
  for (const [a, r] of [[0.62, 9.9], [1.02, 9.9], [1.42, 9.9]]) { const [u, v] = ringAt(a, r); S.at(PLACE[0] + u, 0, PLACE[1] + v, a); bench(S, 0, 0, level(u, v) + 0.02, 1.8, { near }); } start(ctx)(S);
  put(ctx, [...pieces(T, 0.075, 'hedge and ring'), ['benches', S]]);
};
