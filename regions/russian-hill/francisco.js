import { STY, shade } from '../../src/world/assets/landmarks/kit.js';
import { frame } from '../../src/world/assets/landmarks/parts.js';
import { bush, layers, pieces } from '../golden-gate-park/garden.js';
import { parkAt, parkDeck, parkHeight } from './francisco.plan.js';
import { parkBands, parkRail } from './francisco.edges.js';

const [X, Z] = parkAt(0), [A, B] = parkAt(1), P = frame(X, Z, Math.atan2(Z - B, A - X));
const IRON = 0x41403b, DARK = 0x313230, STEEL = 0xaaa9a1, WOOD = 0xb08c66;
const metal = { sty: STY.metal, rough: 0.49 }, timber = { sty: STY.timber, rough: 0.72 };
// A shim under the first boards clears a high spot on the old sidewalk.
const level = (u, v) => parkHeight(u, v, false) + 0.009 * Math.max(0, 1 - Math.abs(u - 0.24) / 0.36);

// A solid plate whose four corners can have separate heights. The Hyde
// landing starts on a sloping sidewalk, then levels off over the wall.
function plate(G, a, b, l, r, at, thick, ends = true) {
  const points = [[a, r], [b, r], [b, l], [a, l]];
  const top = points.map(([x, z]) => [x, at(x, z), z]);
  const bottom = top.map(([x, y, z]) => [x, y - thick, z]);
  G.quad(...top.flat(), a, l, b, r);
  G.quad(...[...bottom].reverse().flat());
  for (let j = 0; j < 4; j++) {
    if (!ends && j % 2) continue;
    const k = (j + 1) % 4;
    G.quad(...bottom[j], ...bottom[k], ...top[k], ...top[j]);
  }
}

function flight(G, F, i) {
  const { a, b, l, r } = parkBands[i], [, h, n] = parkDeck[i];
  const step = (b - a) / n, rise = (h - parkDeck[i + 1][1]) / n;
  G.use(DARK, metal);
  plate(G, a, b, l + 0.053, r - 0.053, (u, v) => level(u, v) - 0.125, 0.064, false);
  G.use(IRON, metal);
  for (const z of [l, r - 0.071]) plate(G, a, b, z, z + 0.071, (u, v) => level(u, v) + 0.067, 0.38);
  // Full treads at both distances. The centre of each tread agrees with
  // the walking gradient, with half a tread against each landing.
  const x0 = l + 0.068, x1 = r - 0.068;
  for (let j = 0; j <= n; j++) {
    const u = Math.max(a, a + (j - 0.5) * step), v = Math.min(b, a + (j + 0.5) * step);
    const y = h - j * rise;
    G.use(shade(WOOD, [1, 0.973, 1.034, 0.981][j % 4]), timber);
    G.quad(u, y, x1, v, y, x1, v, y, x0, u, y, x0, u, x0, v, x1);
    if (j === n) continue;
    G.use(shade(0x806952, [1, 0.965, 1.056, 0.986][j % 4]), timber);
    G.quad(v, y - rise - 0.006, x1, v, y - rise - 0.006, x0, v, y, x0, v, y, x1);
    if (F) {
      F.use(0x463c30, metal);
      F.quad(v - 0.037, y + 0.002, x1, v - 0.006, y + 0.002, x1,
        v - 0.006, y + 0.002, x0, v - 0.037, y + 0.002, x0);
      F.quad(v + 0.003, y - 0.024, x1, v + 0.003, y - 0.024, x0,
        v + 0.003, y - 0.009, x0, v + 0.003, y - 0.009, x1);
    }
  }
}

function landing(G, F, i) {
  const { a, b, l, r } = parkBands[i];
  const count = Math.round((b - a) / 0.144);
  // As the crossfall eases, a single pair of triangles would put the
  // centre of the deck almost 15 cm below its boards. Follow their pitch
  // on both meshes. The narrow dark joints expose just 4 mm of depth.
  const strips = i < 2 ? count : 1;
  for (let j = 0; j < strips; j++) {
    const u = a + j * (b - a) / strips, v = a + (j + 1) * (b - a) / strips;
    G.use(IRON, metal);
    plate(G, u, v, l, r, (x, z) => level(x, z) - 0.004, 0.261, i > 1);
    if (!F) {
      G.use(WOOD, timber);
      plate(G, u, v, l + 0.006, r - 0.006, level, 0.006, false);
    }
  }
  if (!F) return;
  for (let j = 0; j < count; j++) {
    const u = a + j * (b - a) / count, v = a + (j + 1) * (b - a) / count;
    F.use(shade(WOOD, [1.029, 0.982, 1.036, 1, 0.95][(i * 3 + j) % 5]), timber);
    plate(F, u + 0.002, v - 0.002, l + 0.006, r - 0.006, level, 0.006);
  }
}

// Low concrete footings, steel legs, cross members and diagonal knee braces.
function frameBelow(G, F, u, floor) {
  for (const z of [-0.818, 0.748]) {
    G.use(0xa39e90, { sty: STY.concrete });
    G.box(u - 0.29, floor - 0.41, z - 0.29, u + 0.29, floor + 0.17, z + 0.29, 'b');
    const y = level(u, z);
    G.use(IRON, metal);
    G.cbox(u, floor + 0.19, z, 0.43, 0.044, 0.43);
    G.box(u - 0.102, floor + 0.204, z - 0.102, u + 0.102, y - 0.298, z + 0.102, 'bt');
    for (const s of [-1, 1]) G.tube(u, y - 1.297, z, u + 1.118 * s, level(u + 1.118 * s, z) - 0.3, z, 0.071, 0.071, 6);
    if (F) for (const x of [-0.146, 0.146]) for (const p of [-0.146, 0.146]) {
      F.use(0x817b6e, metal);
      F.cyl(u + x, z + p, 0.029, floor + 0.211, floor + 0.247, 6);
    }
  }
  G.use(DARK, metal);
  plate(G, u - 0.093, u + 0.093, -1.14, 1.081, (x, z) => level(x, z) - 0.256, 0.213);
}

function rail(G, F, W, side) {
  const line = parkRail(side);
  const point = (p, above, inside = 0) => [p[0], level(...p) + above, p[1] - side * inside];
  const post = p => {
    G.use(IRON, metal);
    G.box(p[0] - 0.029, level(...p) - 0.208, p[1] - 0.029, p[0] + 0.029, level(...p) + 1.063, p[1] + 0.029, 'bt');
    if (!F) return;
    F.use(0x7f7c71, metal);
    F.tube(...point(p, 0.829), ...point(p, 0.903, 0.112), 0.014, 0.014, 6);
  };
  for (let j = 0; j + 1 < line.length; j++) {
    const a = line[j], b = line[j + 1], count = Math.ceil(Math.hypot(a[0] - b[0], a[1] - b[1]) / 1.365);
    const cross = a[0] === b[0];
    G.use(0x5f5d56, metal);
    G.tube(...point(a, 1.057), ...point(b, 1.057), 0.038, 0.038, F ? 10 : 6);
    for (let k = 0; k < count; k++) post(a.map((x, i) => x + (b[i] - x) * k / count));
    G.use(STEEL, metal);
    G.tube(...point(a, 0.908, 0.112), ...point(b, 0.908, 0.112), 0.023, 0.023, F ? 9 : 6);
    G.use(IRON, metal);
    G.tube(...point(a, 0.064), ...point(b, 0.064), 0.026, 0.026, !F || cross ? 6 : 8);
    if (!F) continue;
    W.use(0x817f77);
    for (let h = 0.139; h <= 0.988; h += 0.093) W.seg(...P.w(...point(a, h)), ...P.w(...point(b, h)), 0.006);
  }
  post(line.at(-1));
}

// A few low clumps beside the legs, on the planted side of the mulch
// strip. Bases follow the actual bank at each support, clear of the path.
function planting(ctx, near) {
  const T = layers(ctx, near);
  for (const g of [T.mean, T.dark, T.leaf]) if (g) P(g);
  const plants = [
    [1.54, -1.51, 47.92, 0.48, 0.72], [2.31, -1.55, 47.68, 0.42, 0.67], [2.75, -1.91, 47.80, 0.39, 0.45],
    [1.56, -0.04, 47.59, 0.54, 0.76], [1.51, 1.22, 47.37, 0.43, 0.40],
    [5.61, -1.1, 47.22, 0.47, 0.45], [6.19, -1.08, 47.18, 0.44, 0.62],
    [7.87, -1.55, 47.09, 0.52, 0.65], [8.46, -1.71, 47.07, 0.52, 0.66], [9.17, -1.35, 46.96, 0.48, 0.42],
    [12.23, -1.17, 46.86, 0.62, 0.44], [13.01, -1.52, 46.87, 0.58, 0.67], [13.77, -1.11, 46.80, 0.55, 0.51],
    [14.58, -1.54, 46.83, 0.54, 0.44], [15.19, -1.40, 46.78, 0.42, 0.39], [15.84, -1.65, 46.78, 0.38, 0.37],
    [18.37, -1.26, 46.69, 0.41, 0.31], [20.04, -1.49, 46.69, 0.47, 0.37],
    [20.93, -1.62, 46.70, 0.59, 0.64], [21.74, -1.41, 46.67, 0.49, 0.52], [22.37, -1.72, 46.70, 0.53, 0.46],
    [23.06, -1.62, 46.70, 0.44, 0.44], [24.74, -1.44, 46.69, 0.37, 0.28], [25.29, -1.71, 46.72, 0.38, 0.32],
  ];
  const tones = [[0x425032, 0x83905d], [0x48592e, 0x7d8a40], [0x42503c, 0x80916d]];
  plants.forEach(([u, v, y, r, h], i) => bush(T, u, v, y - 0.056, r, h, {
    cols: tones[i % 3], size: 0.097, many: 290, slim: 0.7, seed: i + 78, rich: h > 0.5,
  }));
  for (const [name, g, opt] of pieces(T, 0.097, 'Reservoir planting')) ctx.put(name, g, opt);
}

export default function francisco(ctx, near) {
  const G = ctx.geo(), F = near ? ctx.geo() : null, W = near ? ctx.thin() : null;
  P(G);
  if (F) P(F);
  for (let i = 0; i < parkBands.length; i++) {
    if (parkDeck[i][2]) flight(G, F, i);
    else landing(G, F, i);
  }
  for (const [u, y] of [[2.11, 47.42], [8.06, 46.96], [14.9, 46.67], [21.66, 46.43]]) frameBelow(G, F, u, y);
  for (const side of [-1, 1]) rail(G, F, W, side);
  ctx.put('Stair carriage and steel supports', G);
  if (F) {
    ctx.put('Timber landings, nosings and handrails', F);
    ctx.wires('Cable infill', W, { round: true });
  }
  planting(ctx, near);
}
