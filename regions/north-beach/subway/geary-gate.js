import { letters } from '../../../src/world/assets/landmarks/kit.js';
import { bulb, charcoal, enamel, glaze, joint, lift, nickel, pearl, steel, strip, white } from './kit.js';
import { east, mouth, west } from './geary-plan.js';

// Brown granite panels wrap the two lift enclosures. Their upper parapets
// slope down toward the pavement. A narrow recess contains the lift.
function pier({ G, F, W, line }, x, u) {
  const floor = 19.13, front = 37.94, back = 34.34;
  const h = v => 24.77 - 0.303 * (v - back);
  G.use(0x866b59, joint);
  G.box(x, floor, 35.29, u, 22.76, front);
  G.box(x, 22.65, back, u, h(front), front);
  for (const t of [x, u]) {
    if (t === x) G.tri(t, h(front), front, t, h(back), back, t, h(front), back);
    else G.tri(t, h(front), back, t, h(back), back, t, h(front), front);
  }
  G.quad(x, h(front), back, x, h(back), back, u, h(back), back, u, h(front), back);
  G.use(0x969695, steel);
  G.quad(x, h(back), back, x, h(front), front, u, h(front), front, u, h(back), back);
  G.box(x, h(back) - 0.052, back - 0.033, u, h(back) + 0.046, back + 0.055);
  if (!F) return;
  W.use(0xc9baa6);
  for (const z of [35.35, 36.64, 37.93]) {
    for (const t of [x - 0.004, u + 0.004]) line([t, 19.24, z], [t, h(z), z], 0.005);
  }
  for (const t of [x, (x + u) / 2, u]) {
    line([t, 19.24, 37.946], [t, h(front), 37.946], 0.005);
    line([t, 22.67, back - 0.005], [t, h(back), back - 0.005], 0.005);
  }
  for (const y of [23.39, 24.28]) line([x, y, back - 0.005], [u, y, back - 0.005], 0.005);
  for (let y = 20.26; y < h(front); y += 0.92) {
    line([x, y, 37.946], [u, y, 37.946], 0.005);
    for (const t of [x - 0.004, u + 0.004]) line([t, y, 35.34], [t, y, front], 0.005);
  }
  F.use(0x4f5353, steel);
  F.box(x - 0.017, 19.29, front, u + 0.017, 19.48, front + 0.028);
  strip(F, [x, h(front), front], [u, h(front), front], 0.114, 0.085);
}

// Original glass inserts. Overlapping blocks in blues and amber evoke
// coloured glazing without reproducing the artwork on the station.
function glass({ G, F, W, place }, x, z, rot, span) {
  for (const g of [G, F]) if (g) place(g, x, z, rot);
  const a = -span / 2, b = span / 2;
  G.use(0x495859, steel);
  G.box(a - 0.024, 19.55, -0.019, b + 0.024, 22.51, 0.041);
  G.use(0x8eaaac, glaze);
  G.box(a, 19.59, 0.041, b, 22.47, 0.055);
  {
    const stops = [0x376f92, 0x50a2b0, 0xeabc4e, 0xb3623c, 0x6f793a];
    for (let i = 0; i < 27; i++) {
      const scale = Math.sin(i * 1.79 + x) * 0.5 + 0.5;
      const u = Math.sin(2.1 * i + x) * span * 0.347;
      const y = 19.88 + 2.28 * (i * 1.431 % 1);
      const radius = 0.069 + 0.138 * scale, d = 0.061 + 0.0016 * i;
      G.use(stops[(i * 3 + Math.floor(x)) % stops.length], i % 4 ? glaze : pearl);
      G.quad(u, y - radius, d, u + radius, y, d, u, y + radius, d, u - radius, y, d);
    }
  }
  if (F) {
    F.use(nickel, steel);
    for (const y of [19.61, 20.61, 21.62, 22.47]) F.cbox(0, y, 0.1, span, 0.015, 0.015);
    for (const u of [a + 0.058, b - 0.058]) for (const y of [19.71, 20.54, 20.68, 21.55, 21.69, 22.4]) {
      F.tube(u, y, 0.064, u, y, 0.135, 0.02, 0.021, 8, true);
    }
  }
  place(G);
  if (F) place(F);
}

function lobby(T) {
  const { G, F, place } = T;
  pier(T, 31.59, 34.26);
  pier(T, 37.1, 39.94);
  G.use(0x957e6a, joint);
  G.box(34.26, 19.25, 35.28, 37.1, 22.84, 36.6);
  G.use(0x7a9296, glaze);
  G.box(34.26, 22.72, 34.36, 37.1, 23.86, 34.414);
  G.use(nickel, steel);
  G.box(34.26, 23.84, 34.336, 37.1, 23.91, 34.438);
  if (F) {
    F.use(0x839190, steel);
    for (const x of [34.324, 35.68, 37.036]) {
      F.box(x - 0.015, 22.77, 34.349, x + 0.015, 23.88, 34.426);
    }
  }
  G.use(0x957e6a, joint);
  G.box(34.25, 22.32, 36.6, 37.12, 22.88, 38.08, '');
  G.use(0x434949, steel);
  G.box(34.27, 22.31, 36.62, 37.09, 22.34, 37.96, '');
  for (const g of [G, F]) if (g) place(g, 35.63, 36.65, -Math.PI / 2);
  lift(G, F, 0, 0, 19.35, 2.42, 1.81);
  place(G);
  if (F) place(F);
  for (const x of [32.92, 38.51]) glass(T, x, 37.94, 0, 1.73);
  glass(T, 31.59, 36.85, -Math.PI / 2, 1.43);
  if (!F) return;
  F.use(charcoal, enamel);
  F.cbox(35.633, 22.67, 38.093, 2.74, 0.346, 0.034);
  F.use(white, bulb);
  letters(F, 'ELEVATOR', 35.63, 22.58, 38.117, 0.15, { d: 0.01 });
  for (const x of [34.79, 36.53]) F.tube(x, 22.32, 37.36, x, 22.29, 37.36, 0.101, 0.101, 12, true);
  F.use(0x3d4749, enamel);
  F.cbox(31.85, 20.93, 37.971, 0.33, 0.52, 0.047);
  F.use(0xf2ecca, bulb);
  for (let j = 0; j < 5; j++) F.cbox(31.84, 21.04 - j * 0.047, 38, j === 4 ? 0.154 : 0.213, 0.013, 0.014);
}

// The two leaves of the wide gate fold up against each other. Keep the
// bottom of the lower leaf clear of a walker entering from the south.
function canopy({ G, F, W, line }) {
  const a = 24.28, b = 31.32;
  const steelGrey = 0x3e4548;
  const A = [22.22, mouth + 0.09], B = [21.91, mouth + 1.85], C = [21.72, mouth + 0.17];
  G.use(0x7a6252, joint);
  G.box(west, 19.26, 30.51, 23.95, 22.73, mouth + 0.08);
  G.box(west, 19.34, mouth - 0.13, a, 22.78, mouth + 0.14);
  G.box(b, 19.28, mouth - 0.19, 31.65, 22.78, mouth + 0.14);
  G.box(west, 22.19, mouth - 0.12, 31.75, 22.74, mouth + 0.13, '');
  G.box(east - 0.2, 19.29, 30.44, east, 22.71, mouth);
  G.use(steelGrey, steel);
  for (const x of [a + 0.028, b - 0.028]) G.box(x - 0.054, 19.39, mouth - 0.16, x + 0.054, 22.27, mouth + 0.16);
  for (const [p, q] of [[A, B], [C, B]]) {
    G.use(0x535b60, steel);
    G.quad(a, ...q, b, ...q, b, ...p, a, ...p);
    G.quad(a, p[0] - 0.02, p[1], b, p[0] - 0.02, p[1], b, q[0] - 0.02, q[1], a, q[0] - 0.02, q[1]);
    G.use(steelGrey, enamel);
    for (const t of [0, 0.5, 1]) {
      const y = p[0] + t * (q[0] - p[0]), z = p[1] + t * (q[1] - p[1]);
      strip(G, [a, y, z], [b, y, z], 0.089, 0.101);
    }
    for (let j = 0; j <= (F ? 8 : 2); j++) {
      const x = a + (b - a) * j / (F ? 8 : 2);
      strip(G, [x, ...p], [x, ...q], 0.068, 0.088);
    }
  }
  if (!F) return;
  W.use(0xcbbcaa);
  for (let x = a + 0.5; x < b; x += 1.11) line([x, 22.19, mouth + 0.137], [x, 22.74, mouth + 0.137], 0.005);
  W.use(0x333c41);
  for (let x = a + 0.092; x < b; x += 0.054) line([x, C[0] - 0.023, C[1]], [x, B[0] - 0.023, B[1]], 0.007);
  G.use(0x7a827f, steel);
  for (const x of [a + 0.061, b - 0.061]) strip(G, [x, 21.18, mouth + 0.133], [x, 22, mouth + 1.09], 0.057, 0.09);
  F.use(0x9a3432, enamel);
  F.tube(23.98, 21.12, mouth + 0.147, 23.98, 21.12, mouth + 0.28, 0.086, 0.098, 16, true);
  W.use(nickel);
  line([23.98, 21.24, mouth + 0.165], [23.98, 22.78, mouth + 0.165], 0.012);
  F.use(0x35413f, enamel);
  for (const x of [24.431, 31.158]) {
    for (let j = 0; j < 3; j++) F.cbox(x - 0.041 + j * 0.041, 20.859, mouth + 0.018, 0.027, 2.837, 0.184);
    F.cbox(x, 22.13, mouth - 0.056, 0.41, 0.112, 0.26);
  }
  F.use(0x873733, enamel);
  F.cbox(32.06, 23.34, 38.014, 0.65, 0.57, 0.124);
  F.use(0xfaf5e2, bulb);
  letters(F, 'T', 32.06, 23.13, 38.09, 0.38, { d: 0.018 });
}
export function street(T) {
  lobby(T);
  canopy(T);
}
