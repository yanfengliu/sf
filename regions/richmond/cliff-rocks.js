import { STY, plain } from '../../src/world/assets/landmarks/styles.js';
import { boulder } from '../../src/world/assets/landmarks/rocks.js';
import { cushion, dice, mix, pick } from '../marina/plants.js';
import { CH } from './cliff-plan.js';
import { CLIFF, SLOPE, STACK } from './cliff-rocks-scan.js';
import { face } from './cliff-heights.js';
import { clamp, noise, pair, scan, skin } from './relief.js';

// The cliffs below the Cliff House, from the slope towards the Sutro Baths round the plaza to the place where the sidewalk goes down to the beach (an entry of its own). Shape: laser scan (cliff-rocks-scan.js); cracks, ledges and colours: photographs. Steep parts are bare rock, brown and ochre above, dark and wet at the foot; ice plants grow where it is flat enough.
plain('crRock', 'rock', { weather: [0.13, 0.1, 0.2, 0] });
plain('crEarth', 'concrete', { weather: [0.2, 0.04, 0.4, 0] });
plain('crWet', 'concrete', { weather: [0.24, 0.1, 0.34, 0] });
const { max, floor } = Math, thin = H => H.filter((_, i) => i % 2 === 0).map(r => r.filter((_, j) => j % 2 === 0));
// The stone breaks along three sets of planes: every block stands out by its own amount, so that edges and shelves appear and not waves. Two sizes of blocks, and a few long cracks that run steeply through all of it (1 in the middle of one).
const block = (u, y, v, m, q) => { const w = 0.8 * noise(u * 0.23 + q, y * 0.2, v * 0.23), a = (0.86 * u + 0.5 * v + 0.22 * y) / m + w, b = (y * 1.15 + 0.16 * u - 0.1 * v) / m + w * 0.6, c = (0.88 * v - 0.47 * u - 0.18 * y) / (m * 1.3) - w; return noise(floor(a) + 31 + q, floor(b) + 7, floor(c) + 53); };
const crack = (u, y, v) => clamp(1 - Math.abs(noise(u * 0.21 + 4 + y * 0.012, y * 0.02, v * 0.21) - 0.5) * 22);
const lumps = (u, y, v) => 1.1 * (noise(u * 0.31, y * 0.34, v * 0.31) - 0.5) + 0.45 * (noise(u * 0.83 + 5, y * 0.75, v * 0.83) - 0.5);
const ROCK = [0x7b6445, 0x68573f, 0x574c3b, 0x40382d], PLANTS = [0x4b5428, 0x5c5b2e, 0x64402b, 0x3e4722, 0x6e6334];
const rock = (u, y, v, k) => { const a = noise(u * 0.2, y * 0.26, v * 0.2) * 1.5 - 0.25, b = noise(u * 0.9, y * 1.1, v * 0.9); let c = a < 0.5 ? mix(ROCK[0], ROCK[1], clamp(a * 2)) : mix(ROCK[1], ROCK[2], clamp(a * 2 - 1)); c = mix(c, ROCK[3], clamp(b * 1.5 - 0.75) * 0.8 + 0.6 * k); return mix(c, 0x37332b, clamp((2.7 + 1.6 * a - y) / 1.8) * 0.85); };
const green = (u, y, v) => { const a = noise(u * 0.5 + 7, y * 0.4, v * 0.5) * 1.5 - 0.25, b = noise(u * 1.7, y, v * 1.7 + 3); return mix(mix(PLANTS[3], PLANTS[0], clamp(a * 2)), b > 0.56 ? PLANTS[2] : b > 0.38 ? PLANTS[1] : PLANTS[4], clamp(a * 1.3)); };
// Where plants grow, 0 to 1: s is how steep it is (0 level, 1 upright). North of the house they cover the ground, on the side of the beach only the rims.
const grows = (u, y, v, s) => { const lush = clamp((-v - 28) / 22), w = noise(u * 0.24 + 2, y * 0.2, v * 0.24) * 0.62 + noise(u * 0.95, y * 0.9, v * 0.95) * 0.38; return clamp((w - 0.55 + 0.2 * lush) * 7) * clamp((0.5 + 0.1 * lush - s) * 7) * clamp((y - 5) / 2); };

function cliff(G, near) {
  const H = scan(CLIFF.h, CLIFF.n + 1), T = scan(CLIFF.t, CLIFF.n + 1).map(r => r.map(v => (v + 5) / 100)), end = t => clamp(1 - t * 14), bump = (u, y, v, s) => { const k = clamp(s * 2.6), wet = clamp(y / 1.5); return (near ? lumps(u, y, v) + (0.85 * (block(u, y, v, 2.6, 0) - 0.5) + 0.4 * (block(u, y, v, 1.05, 9) - 0.5)) * k - 0.5 * crack(u, y, v) * k : 0.8 * lumps(u, y, v)) * (0.12 + 0.88 * k) * (0.3 + 0.7 * wet); };
  const half = H => H.map(r => r.filter((_, j) => j % 2 === 0)); // from afar every station, but only half of the places on it
  CH(G); return skin(G, near ? H : half(H), CLIFF.a, CLIFF.b, { paired: true, across: near ? T : half(T), fine: near ? 4 : 1, fineAcross: near ? 3 : 1, crisp: near ? 0.85 : 0, sty: STY.crRock, rough: 0.95, bump, sink: (a, b) => 0.75 * clamp(1 - b * 14) * clamp(1.4 - a * 16) + 1.7 * max(clamp(1 - (1 - b) * 13), end(1 - a) * 0.8, end(a) * 0.5),
    paint: (u, y, v, s) => { const k = near ? crack(u, y, v) : 0, g = grows(u, y, v, s); return [mix(rock(u, y, v, k), green(u, y, v), g), (0.8 + 0.26 * noise(u * 2.2, y * 2.4, v * 2.2) + (near ? 0.2 * (block(u, y, v, 0.95, 9) - 0.3) : 0)) * (1 - 0.4 * k), y < 1.3 + 2.4 * noise(u * 0.5, y, v * 0.5) ? STY.crWet : s < 0.5 ? STY.crEarth : STY.crRock]; } }); // the shader's rock carries pale lichen where it is flat: too much of it for this coast
}
function slope(G, near) {
  const H = scan(SLOPE.h, SLOPE.n + 1), edge = t => clamp(1 - t * 12), bump = (u, y, v, s) => { if (!near) return 0; const g = soft(u, y, v, s); return 0.5 * (noise(u * 0.7, y * 0.6, v * 0.7) - 0.5) + g * (0.1 + 0.42 * (noise(u * 2.1, y * 1.8, v * 2.1) - 0.4)) + (1 - g) * clamp(s * 3) * 0.4 * (block(u, y, v, 1.3, 4) - 0.5); };
  CH(G); return skin(G, near ? H : thin(H), SLOPE.a, SLOPE.b, { paired: true, fine: near ? 4 : 1, crisp: near ? 0.4 : 0, sty: STY.crEarth, bump, sink: (a, b) => 0.12 + 1.1 * max(edge(a), edge(1 - a), edge(1 - b)) + 0.25 * edge(b),
    paint: (u, y, v, s) => { const g = soft(u, y, v, s), c = mix(0x77613d, 0x51432f, clamp(noise(u * 0.6, y, v * 0.6) * 1.8 - 0.4)); return [mix(c, green(u, y, v), g), 0.84 + 0.34 * noise(u * 2.6, y * 2.4, v * 2.6)]; } });
}
const soft = (u, y, v, s) => clamp((noise(u * 0.21 + 2, y * 0.2, v * 0.21) * 0.6 + noise(u * 0.8, y * 0.8, v * 0.8) * 0.4 - 0.36) * 9) * clamp((0.36 - s) * 9);
function stack(G, near) { const H = scan(STACK.h, STACK.n + 1); CH(G); skin(G, H, STACK.a, STACK.b, { paired: true, fine: near ? 3 : 1, crisp: 0.6, sty: STY.crRock, bump: (u, y, v) => near ? 0.5 * lumps(u, y, v) * clamp(y) : 0, sink: () => 0.1, paint: (u, y, v) => [mix(0x3d3930, y > 2.6 ? 0x8b8371 : 0x59503f, clamp(noise(u, y, v) * 1.6 - 0.3)), 0.85 + 0.3 * noise(u * 2, y * 2, v * 2), y < 2.2 ? STY.crWet : STY.crRock] }); }

// Ice plants as leaves where the skin is green, more of them in the north where people look from the baths; seeds of rock at the foot.
function plants(L, P, grow, N, count, seed) {
  const R = dice(seed), M = P.length / N; for (let k = 0, t = 0; k < count && t < count * 12; t++) {
    const i = floor(R() * (M - 2)), j = floor(R() * (N - 2)), p = P[i * N + j], a = P[(i + 1) * N + j], b = P[i * N + j + 1], n = [(a[1] - p[1]) * (b[2] - p[2]) - (a[2] - p[2]) * (b[1] - p[1]), (a[2] - p[2]) * (b[0] - p[0]) - (a[0] - p[0]) * (b[2] - p[2]), (a[0] - p[0]) * (b[1] - p[1]) - (a[1] - p[1]) * (b[0] - p[0])], s = 1 - Math.abs(n[1]) / (Math.hypot(...n) || 1); if (s > 0.17 || grow(p[0], p[1], p[2], s) < 0.6) continue; k++;
    const [x, , z] = CH.w(p[0], 0, p[2]), bush = R() < 0.05; cushion(L, R, x, z, p[1] - 0.06, bush ? { r: 0.6 + 0.3 * R(), h: 0.6 + 0.3 * R(), n: 60, leaf: 0.12, cols: [0x55603a, 0x6d7650, 0x7d845f] } : { r: 0.34 + 0.3 * R(), h: 0.14 + 0.1 * R(), n: 24, leaf: 0.13, cols: pick(R, [[0x4c5528, 0x666c32, 0x7f7d3a], [0x565a2b, 0x76683a, 0x7f4d34], [0x4f5b2a, 0x5f6b2f, 0x85803f]]) });
  }
}
function boulders(G) {
  const R = dice(23), [, B] = pair(CLIFF.a, CLIFF.b, 210); CH(G); let k = 0; for (const [i, [u, v]] of B.entries()) { if (R() < 0.45 || v > 62) continue; const [a, b] = B[Math.min(i + 1, B.length - 1)], l = Math.hypot(a - u, b - v) || 1, q = 1 + 5 * R(), r = 0.45 + 0.8 * R() ** 2; boulder(G, u - (b - v) / l * q * -1, 0.35 + 0.5 * R(), v - (a - u) / l * q, r * 1.25, r * 0.75, r, { rot: R() * 6.3, seed: ++k, level: 1, cuts: 7, col: pick(R, [0x3b372f, 0x4a4438, 0x5a5243]), dent: 0.22 }); }
}

export function rocks(ctx, near) {
  const G = near ? ctx.geo(0, 1 << 17) : ctx.geo(), P = cliff(G, near), Q = slope(G, near); stack(G, near); face(G, 0, near); face(G, 1, near); if (near) boulders(G); ctx.put('cliffs', G); if (!near) return;
  const L = ctx.geo(0, 1 << 17); plants(L, P, (u, y, v, s) => grows(u, y, v, s), CLIFF.n * 3 + 1, 330, 3); plants(L, Q, soft, SLOPE.n * 4 + 1, 620, 8); ctx.put('ice plants on the cliffs', L, { feature: 0.07 });
}
export default rocks;
