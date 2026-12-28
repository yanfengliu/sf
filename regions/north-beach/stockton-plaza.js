import { STY } from '../../src/world/assets/landmarks/kit.js';
import { frame } from '../../src/world/assets/landmarks/parts.js';
import { layers, pieces } from '../golden-gate-park/garden.js';
import { flights, foot, north, plaza, run, south, top, TURN, world } from './stockton-plan.js';
import { tables } from './stockton-site.js';
import { fountain } from './stockton-basin.js';
import { grove } from './stockton-grove.js';

const place = frame(...world(0, 0), TURN);
const steel = { sty: STY.metal, rough: 0.36 }, enamel = { sty: STY.smooth, rough: 0.45 };
const granite = { sty: STY.concrete, rough: 0.77 }, light = { sty: STY.glass, ex: 10 };
const pi = Math.PI;

// Sink the table and chair legs just into the paving. Straight members use
// the thin-line pass so a café can still be read across Stockton Street.
function cafe(G, W, x, z, i, near) {
  const n = near ? 18 : 7;
  G.use(0xe0e1d8, enamel);
  G.lathe(x, z, near ? [[0.22, plaza - 0.012], [0.22, plaza + 0.036], [0.063, plaza + 0.069],
    [0.048, plaza + 0.675], [0.267, plaza + 0.707], [0.374, plaza + 0.708],
    [0.374, plaza + 0.742], [0.367, plaza + 0.75], [0, plaza + 0.75]]
    : [[0.053, plaza], [0.053, plaza + 0.694], [0.37, plaza + 0.704],
      [0.37, plaza + 0.75], [0, plaza + 0.75]], n);
  const heading = 0.54 * Math.sin(i * 2.54) + pi / 2;
  for (let k = 0; k < 2; k++) {
    const a = heading + pi * k + 0.15 * Math.sin(19 * k + i), c = Math.cos(a), s = Math.sin(a), reach = 0.65 + 0.07 * Math.sin(6 * i + k);
    // A chair faces towards its table. +v is the back.
    const q = (u, y, v) => [x + c * u + s * (v + reach), plaza + y, z - s * u + c * (v + reach)];
    const bar = (p, d, r) => W.seg(...place.w(...q(...p)), ...place.w(...q(...d)), r);
    W.use(0xd8ddd4);
    G.use(0xd9ded4, enamel);
    G.quad(...q(-0.205, 0.44, -0.213), ...q(-0.205, 0.44, 0.186), ...q(0.205, 0.44, 0.186), ...q(0.205, 0.44, -0.213));
    if (near) G.quad(...q(-0.205, 0.429, -0.213), ...q(0.205, 0.429, -0.213), ...q(0.205, 0.429, 0.186), ...q(-0.205, 0.429, 0.186));
    for (const u of [-0.21, 0.21]) {
      bar([u, -0.009, 0.215], [u, 0.44, 0.171], 0.014);
      bar([u, 0.44, 0.171], [u, 0.79, 0.255], 0.016);
      bar([u, -0.009, -0.214], [u, 0.44, -0.174], 0.014);
      bar([u, 0.431, -0.204], [u, 0.431, 0.19], 0.015);
    }
    for (let t = 0; t < (near ? 6 : 2); t++) {
      const y = 0.59 + 0.199 * t / (near ? 5 : 1), d = 0.17 + (y - 0.44) * 0.24;
      bar([-0.21, y, d], [0.21, y, d], 0.012);
    }
    bar([-0.21, 0.43, -0.2], [0.21, 0.43, -0.2], 0.013);
    bar([-0.21, 0.43, 0.18], [0.21, 0.43, 0.18], 0.013);
  }
}

function rail(G, F, f, z) {
  const y = u => plaza - (plaza - f.y) * (u - top) / (foot - top);
  const size = F ? 10 : 5;
  G.use(0x989892, steel);
  for (const u of [top - 0.1, top + 1.28, foot - 0.39]) {
    const base = u < top ? plaza : y(u);
    G.cyl(u, z, 0.027, base - 0.21, base + 0.931, size, false);
  }
  const arm = [[top - 0.37, plaza + 0.706], [top - 0.37, plaza + 0.931],
    [top, plaza + 0.931], [foot - 0.29, y(foot - 0.29) + 0.931], [foot - 0.29, y(foot - 0.29) + 0.709]];
  for (let j = 1; j < arm.length; j++) {
    const a = arm[j-1], b = arm[j];
    G.tube(...a, z, ...b, z, 0.033, 0.033, size, true);
  }
}

function flight(G, F, f) {
  const side = Math.sign(f.centre), edge = side < 0 ? north : south;
  rail(G, F, f, edge - side * 0.14);
  rail(G, F, f, side * 2.09);
  G.use(0x909384, granite);
  const a = edge + 0.11 * side;
  const ends = run(f);
  for (let k = 0; k < ends.length - 1; k++) {
    const [x, y] = ends[k], [X] = ends[k + 1];
    if (side > 0 && x > foot - 0.5) break;
    G.box(x, 24.49, Math.min(a, edge), X, y + 0.113, Math.max(a, edge), 'bl');
  }
  const trim = F ?? G;
  for (let j = 0; j < ends.length; j++) {
    const [u, y] = ends[j];
    trim.use(0xbcc0b6, granite);
    trim.box(u - 0.03, y - 0.027, f.a + 0.003, u - 0.001, y + 0.002, f.b - 0.003, 'bl');
    if (!F || j % 3 !== 1 || side > 0 && u > foot - 0.62) continue;
    F.use(0x535851, steel);
    F.cbox(u + 0.16, y + 0.061, edge - side * 0.004, 0.126, 0.06, 0.014);
    F.use(0xd3ba84, light);
    F.cbox(u + 0.16, y + 0.055, edge - side * 0.012, 0.105, 0.032, 0.005);
  }
}

export default function stocktonPlaza(ctx, near) {
  const G = ctx.geo(), F = near ? ctx.geo() : null, T = layers(ctx, near), W = ctx.thin();
  for (const g of [G, F, T.mean, T.dark, T.leaf]) if (g) place(g);
  for (const f of flights) flight(G, F, f);
  fountain(G, F);
  grove(G, F, T);
  tables.forEach(([x, z], i) => cafe(G, W, x, z, i, near));
  ctx.put('Fountain, stair rails and terrace', G);
  if (F) ctx.put('Bronze relief, trim and lights', F, { feature: 0.098 });
  ctx.wires('Painted café chairs', W, { round: true });
  for (const [name, g, opts] of pieces(T, 0.111, 'Trees and hedges')) ctx.put(name, g, opts);
}
