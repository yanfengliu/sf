import { letters, ribbon } from '../../../src/world/assets/landmarks/kit.js';
import { bulb, charcoal, enamel, glaze, nickel, pearl, steel, strip } from './kit.js';
import { base, north, sill, south, threshold } from './ellis-plan.js';

const brass = 0xa8a096, top = 16.77;
function sign({ G, F, place }) {
  const v = north + 0.46;
  for (const g of [G, F]) if (g) place(g, 3.166, v, Math.PI / 2);
  G.use(0xaca89c, steel);
  G.box(-0.452, base - 0.274, -0.33, 0.45, top, 0.002);
  G.use(0x4b5050, steel);
  G.box(-0.44, 16.152, 0, 0.446, top, 0.009);
  G.box(-0.441, base - 0.08, 0, 0.439, base + 0.119, 0.022);
  G.use(0x1d2224, enamel);
  G.box(-0.399, 14.465, 0, 0.399, 15.231, 0.018);
  G.use(0xe3dfd6, pearl);
  G.box(-0.393, 14.945, 0.017, 0.393, 15.223, 0.022);
  G.use(0x294152, steel);
  G.cbox(0, 15.73, 0.101, 0.118, 0.206, 0.214);
  G.use(0x18aeed, bulb);
  G.cbox(0, 15.83, 0.176, 0.173, 0.087, 0.125);
  G.use(0xb83426, enamel);
  G.tube(0, 15.359, 0.102, 0, 15.359, 0.004, 0.09, 0.084, 12, true);
  place(G);
  if (!F) return;
  F.use(0xb6b5ad, steel);
  F.tube(0, 15.359, 0.103, 0, 15.359, 0.124, 0.024, 0.017, 9, true);
  for (const x of [-0.063, 0.063]) {
    F.use(0x62e3f7, bulb);
    F.tube(x, 15.79, 0.211, x, 15.867, 0.211, 0.024, 0.021, 10, true);
    F.use(charcoal, steel);
    F.cbox(x, 15.892, 0.183, 0.068, 0.023, 0.111);
  }
  F.use(0x1b2424, enamel);
  letters(F, 'POWELL ST', 0.064, 15.104, 0.024, 0.069, { d: 0 });
  letters(F, 'UNION SQUARE', 0.064, 15.016, 0.024, 0.057, { d: 0 });
  F.use(0x963b34, enamel);
  F.cbox(-0.298, 15.09, 0.027, 0.139, 0.176, 0.011);
  F.use(0xdedcd3, pearl);
  letters(F, 'A3', -0.296, 15.06, 0.034, 0.063, { d: 0 });
  letters(F, 'TRAINS', -0.112, 14.796, 0.023, 0.081, { d: 0 });
  letters(F, 'T THIRD ST', -0.072, 14.554, 0.023, 0.06, { d: 0 });
  for (const y of [14.607, 14.839]) {
    ribbon(F, [[0.266, y + 0.056], [0.266, y - 0.041]], 0.013, 0.024, 0.005);
    ribbon(F, [[0.218, y - 0.007], [0.266, y - 0.051], [0.314, y - 0.007]], 0.013, 0.024, 0.005);
  }
  F.use(nickel, steel);
  F.cbox(0, 14.711, 0.018, 0.792, 0.009, 0.009);
  F.cbox(0, 14.022, 0.033, 0.227, 0.064, 0.053);
  F.use(charcoal, enamel);
  F.cbox(0, 14.022, 0.062, 0.13, 0.014, 0.012);
  F.cbox(0, 14.356, 0.024, 0.256, 0.158, 0.037);
  F.use(nickel, steel);
  for (let j = 0; j < 3; j++) F.cbox(0, 14.319 + 0.033 * j, 0.045, j === 0 ? 0.116 : 0.202, 0.009, 0.005);
  for (let i = 0; i < 9; i++) F.cbox(0, 16.167 + i * 0.024, 0.017, 0.818, 0.008, 0.009);
  place(F);
}

export function gate(T) {
  const { G, F, W, line } = T;
  const a = north + 0.894, b = south - 0.154, mid = (a + b) / 2;
  sign(T);
  G.use(0x383636, enamel);
  G.box(2.829, base - 0.22, north - 0.012, 3.173, top, north + 0.028);
  G.box(2.827, base - 0.23, b, 3.184, top, south + 0.025);
  G.box(2.587, 16.363, a, 3.169, top, b, '');
  G.use(brass, steel);
  for (const v of [a, b]) G.box(2.958, base - 0.178, v - 0.066, 3.2, top, v + 0.066);
  G.cbox(3.051, 16.383, mid, 0.31, 0.112, b - a);
  G.use(nickel, steel);
  G.cbox(3.171, 16.718, mid, 0.039, 0.122, b - a);
  if (!F) return;
  for (const v of [a, b]) {
    F.use(charcoal, steel);
    for (const d of [-0.026, 0.028]) F.cbox(3.202, 14.613, v + d, 0.011, 3.575, 0.012);
    F.use(0x9c9b94, steel);
    F.cbox(3.096, 14.613, v, 0.225, 3.579, 0.028);
  }
  W.use(0x8e9391);
  for (let k = 0; k < 4; k++) line([3.174, 16.464 + k * 0.056, a], [3.174, 16.464 + k * 0.056, b], 0.012);
  F.use(0x45494a, steel);
  for (let v = a + 0.046; v < b; v += 0.216) F.cbox(3.176, 16.558, v, 0.026, 0.246, 0.022);
  F.use(0xc3bfb6, steel);
  strip(F, [threshold, sill(a) + 0.004, a], [threshold, sill(b) + 0.004, b], 0.086, 0.012);
  F.use(0x676867, enamel);
  for (const x of [threshold - 0.013, threshold + 0.013]) strip(F, [x, sill(a) + 0.011, a], [x, sill(b) + 0.011, b], 0.008, 0.004);
  // A local diagram in the porcelain frame on the left jamb.
  F.use(0xdedbd2, enamel);
  F.cbox(2.384, 14.408, south - 0.052, 0.433, 0.925, 0.033);
  F.use(0x963f35, enamel);
  F.cbox(2.384, 14.779, south - 0.071, 0.429, 0.172, 0.009);
  W.use(0x829e97);
  for (let k = 0; k < 7; k++) line([2.202, 14.016 + k * 0.073, south - 0.073], [2.56, 14.12 + k * 0.073, south - 0.073], 0.003);
  W.use(0x39444a);
  const points = [[2.442, 14.652], [2.442, 14.459], [2.282, 14.304], [2.282, 14.003]];
  for (let k = 1; k < points.length; k++) line([...points[k - 1], south - 0.074], [...points[k], south - 0.074], 0.008);
  F.use(0xb84532, glaze);
  for (const [x, y] of points) F.tube(x, y, south - 0.075, x, y, south - 0.084, 0.012, 0.012, 8, true);
}
