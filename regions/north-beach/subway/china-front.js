import { characters } from './china-signs.js';
import { letters } from '../../../src/world/assets/landmarks/kit.js';
import { bulb, charcoal, enamel, glaze, jade, joint, nickel, pearl, roof, steel, stone, strip, white } from './kit.js';
import { edge, join, upper } from './china-plan.js';

// The station backs up to the yard of the school. Tall screened
// equipment wells line the walk, interrupted by the glass lift head.
function westWing({ G, F, W, line }) {
  G.use(0xc1ab8d, joint);
  G.box(-8.02, 34.81, upper, -0.5, 43.78, -5.15);
  G.box(-7.93, 35.49, -5.15, -1.49, 41.61, 21.1);
  G.box(-2.98, 41.58, -5.15, -1.49, 43.95, 1.88);
  G.box(-7.86, 41.59, -1.93, -2.96, 43.74, 14.44);
  G.box(-4.12, 41.59, 14.44, -1.54, 43.85, 20.24);
  G.use(0x96836c, roof);
  for (const [x, z, u, v, h] of [[-8, upper, -0.49, -5.13, 43.78], [-7.84, -1.94, -2.97, 14.45, 43.74],
    [-4.13, 14.44, -1.52, 20.21, 43.85], [-2.97, -5.18, -1.51, 1.88, 43.95]]) {
    G.box(x, h, z, u, h + 0.09, v);
    if (!F) continue;
    F.use(0x877860, steel);
    for (const a of [x + 0.04, u - 0.04]) F.box(a - 0.04, h + 0.09, z, a + 0.04, h + 0.31, v);
    for (const b of [z, v - 0.08]) F.box(x + 0.08, h + 0.09, b, u - 0.08, h + 0.31, b + 0.08);
    W.use(0xb0a28e);
    for (let b = z + 0.49; b < v - 0.2; b += 0.49) line([x + 0.08, h + 0.094, b], [u - 0.08, h + 0.094, b], 0.011);
  }
  G.use(0x7b6952, steel);
  G.box(-1.52, 41.2, 2.31, -1.4, 42.22, 14.13);
  if (!F) return;
  F.use(0xaa9b84, steel);
  for (let z = 2.39; z < 14.07; z += 0.29) {
    F.box(-2.94, 41.68, z - 0.08, -1.29, 42.32, z + 0.07);
  }
  F.use(0x6c685d, roof);
  F.box(-6.88, 41.62, -4.97, -2.86, 41.72, -2.16);
  W.use(nickel);
  for (let x = -6.77; x < -2.97; x += 0.081) line([x, 41.74, -4.92], [x, 41.74, -2.2], 0.013);
  F.use(0x988974, steel);
  F.box(-5.93, 43.87, -16.18, -4.93, 44.35, -15.4);
  F.box(-6.11, 44.35, -16.31, -4.76, 44.48, -15.31);
}

function service({ G, F, W, line }) {
  // Carry the sloping base across Washington Street. Keep the existing
  // doorway at (2.28, -19.85), set 1.01 m above the public hall.
  G.use(0xbba78c, joint);
  G.box(-0.53, 34.09, upper, 12.34, 40.74, upper + 0.3);
  G.use(0x4c4e4e, stone);
  const base = x => 36.29 - 0.123 * x;
  strip(G, [-7.96, base(-7.96) + 0.24, upper - 0.02], [12.31, base(12.31) + 0.24, upper - 0.02], 0.053, 0.75);
  G.use(charcoal, steel);
  G.box(1.57, 35.78, -19.895, 3, 38.46, upper);
  G.use(0x837e6c, steel);
  G.box(1.66, 36.09, -19.911, 2.91, 38.36, -19.89);
  G.use(nickel, steel);
  G.box(1.55, 35.81, -20.02, 3.05, 36.09, -19.85);
  if (F) {
    F.use(0x2e3c3b, glaze);
    F.cbox(2.31, 37.51, -19.93, 0.52, 0.39, 0.023);
    F.use(nickel, steel);
    F.cbox(1.83, 37.09, -19.95, 0.18, 0.048, 0.056);
    F.cbox(2.29, 36.25, -19.924, 1.22, 0.25, 0.013);
    // Louvres on the screened end and joints in the curtain wall.
    F.use(0x343b3c, steel);
    F.box(-7.45, 38.95, -19.82, -1.08, 42.59, upper);
    W.use(0x92948c);
    for (let y = 39; y < 42.59; y += 0.104) line([-7.45, y, -19.85], [-1.08, y, -19.85], 0.031);
    F.use(0x4d6467, glaze);
    for (let i = 0; i < 7; i++) {
      const x = 3.65 + i * 1.13;
      F.box(x, 36.42, -19.815, x + 1.1, 39.38, upper);
      F.use(i % 2 ? 0x4d6467 : 0x50686a, glaze);
    }
  }
}

function gate(T) {
  const { G, F, W, place } = T, u = 12.25, v = -14.78;
  for (const g of [G, F]) if (g) place(g, u, v, Math.PI / 2);
  // The opening looks east. A dark mesh rolls down between pale piers.
  G.use(white, stone);
  for (const x of [-3.64, 3.64]) G.box(x - 0.19, 34.71, -0.32, x + 0.19, 39.8, 0.091);
  G.use(0x455855, steel);
  G.box(-3.51, 38.39, -0.13, 3.51, 39.62, 0.03, '');
  G.box(-9.83, 34.72, -0.17, -3.82, 39.74, 0.035);
  G.use(0x37575a, glaze);
  G.box(3.82, 34.76, -0.19, 4.89, 39.81, 0.055);
  G.use(0x283334, stone);
  G.box(-9.93, 34.73, -0.3, -3.82, 36.18, 0.19);
  G.box(3.82, 34.57, -0.25, 4.97, 35.68, 0.15);
  G.use(nickel, steel);
  G.box(-4.4, 38.31, -0.35, 4.5, 38.4, 0.93, '');
  if (F) {
    W.use(0x898f87);
    const wire = (x, y, X, Y, d, r) => W.seg(...G.place(x, y, d), ...G.place(X, Y, d), r);
    for (let x = -9.71; x < -3.85; x += 0.112) wire(x, 36.2, x, 39.67, 0.074, 0.016);
    for (let y = 36.22; y < 39.71; y += 0.083) wire(-9.79, y, -3.83, y, 0.082, 0.012);
    for (let y = 38.46; y < 39.69; y += 0.065) wire(-3.48, y, 3.48, y, 0.092, 0.01);
    F.use(0xcfcfc5, steel);
    for (const x of [-3.43, 3.43]) F.cbox(x, 36.72, -0.136, 0.061, 3.34, 0.16);
    F.use(0x354445, steel);
    F.cbox(0, 38.45, 0.849, 6.56, 0.101, 0.06);
    F.use(0xfff8df, bulb);
    letters(F, 'CHINATOWN STATION', -0.74, 38.49, 0.875, 0.322, { d: 0.034, t: 0.13, gap: 0.178 });
    characters(F, '華埠站', 2.43, 38.484, 0.875, 0.352);
    F.use(0x697574, steel);
    for (const x of [-3.61, 3.61]) for (let y = 35.7; y < 39.27; y += 0.94) {
      F.cbox(x, y, 0.137, 0.063, 0.046, 0.057);
      F.tube(x, y, 0.136, x, y, 0.201, 0.013, 0.013, 7, true);
    }
    F.use(0x485153, steel);
    F.box(-8.76, 35.16, 0.15, -4.69, 35.65, 0.57);
    F.use(0xbdb8ad, joint);
    F.box(-8.87, 35.65, 0.109, -4.53, 35.76, 0.63);
    F.use(0x242629, steel);
    for (const x of [-3.65, 3.65]) {
      F.cbox(x, 37.1, 0.13, 0.125, 0.22, 0.13);
      F.cbox(x, 36.34, 0.127, 0.08, 0.15, 0.087);
    }
  }
  place(G);
  if (F) place(F);
}

// Suggest the warm colour of the glazed frieze with a field of
// overlapping ridges and small pins of light. All patterns are new.
function fascia({ G, F, place }) {
  const palette = [
    [0x616f61, 0x889a78, 0xa19869, 0xb9915a, 0xba7043, 0xa85e43],
    [0x96a686, 0xb8ae84, 0xc8a670, 0xdfa05e, 0xbc6d52, 0xcb925a],
    [0xe2c183, 0xd7b47b, 0xf3cd82, 0xe6c690, 0xe7bd80, 0xd2b879],
    [0xdbc995, 0xd8bf8d, 0xe9d098, 0xf0cf9a, 0xe7c487, 0xe7cd9c],
  ];
  for (const [x, z, rot, width] of [[12.4, -12.34, Math.PI / 2, 14.98], [5.88, -19.84, Math.PI, 13.19]]) {
    for (const g of [G, F]) if (g) place(g, x, z, rot);
    const L = width / 2;
    G.use(0x474740, steel);
    G.box(-L, 39.52, -0.31, L, 41.65, 0.01, '');
    const n = F ? 65 : 14;
    const hills = t => [39.62, 40.09 + 0.19 * Math.sin(t * 1.43 + z) + 0.14 * Math.cos(t * 2.33 + 1),
      40.61 + 0.19 * Math.sin(t * 1.56 + 2), 41.04 + 0.12 * Math.cos(1.7 * t + z), 41.56];
    for (let i = 0; i < n; i++) {
      const u = width * i / n - L, v = u + width / n - (i % 5 === 4 ? 0.012 : 0);
      const a = hills(u), b = hills(v);
      for (let k = 0; k < 4; k++) {
        const c = Math.floor(2.89 + 2.87 * Math.sin(0.7 * u + 0.63 * k + z));
        G.use(palette[k][c], k < 2 ? glaze : pearl);
        G.quad(u, a[k], 0.031, v, b[k], 0.031, v, b[k + 1], 0.031, u, a[k + 1], 0.031);
      }
      if (F) {
        F.use(0xf0d590, pearl);
        strip(F, [u, a[1], 0.041], [v, b[1], 0.041], 0.009, 0.017);
        F.use(0x937340, steel);
        strip(F, [u, a[2], 0.042], [v, b[2], 0.042], 0.009, 0.009);
        if (i % 5 === 4) {
          F.use(nickel, steel);
          F.cbox(v + 0.005, 40.59, 0.035, 0.014, 1.94, 0.013);
        }
        for (let j = 0; j < 4; j++) {
          const X = u + (0.22 + 0.48 * j % 1) * (v - u), Y = 39.74 + (i * 0.0943 + j * 0.4317) % 1.75;
          F.use((i * 17 + j) % 4 ? 0x937446 : 0xfde7b8, enamel);
          F.cbox(X, Y, 0.046, 0.017, 0.016, 0.006);
        }
      }
    }
    G.use(nickel, steel);
    G.cbox(0, 41.61, 0.029, width, 0.07, 0.094);
  }
  place(G);
  if (F) place(F);
}

function skylight({ G, F, line, W }) {
  const top = v => 38.53 + 0.064 * (5.45 - v);
  const a = -4.82, b = 5.45;
  // The ticket hall is wider than the glass enclosure. Close the short
  // returns at the sides and under the steel beam above its first bay.
  G.use(0x406760, glaze);
  G.box(11.47, 34.91, -5.07, 12.34, 39.81, -4.79);
  G.box(5.11, 39.08, -4.98, 11.72, 39.89, -4.76, '');
  G.box(5.43, 35.64, 5.24, 5.93, 39.19, 6.43);
  G.use(0x343738, stone);
  G.box(11.43, 35.16, a, 11.64, 36.45, b);
  G.box(5.37, 35.22, b - 0.13, 11.6, 36.48, b + 0.02);
  // A clear strip below the top panes lets passengers see Stockton
  // Street. The space under it is lined in polished black stone.
  G.use(0x619090, glaze);
  G.box(11.49, 37.97, a, 11.57, 38.48, b, '');
  G.box(5.5, 36.45, b - 0.14, 11.62, 38.53, b);
  G.use(jade, glaze);
  G.quad(5.15, top(b), b, 11.64, top(b), b, 11.64, top(a), a, 5.15, top(a), a);
  G.use(0x6e9995, glaze);
  G.quad(5.15, top(a) - 0.026, a, 11.64, top(a) - 0.026, a, 11.64, top(b) - 0.026, b, 5.15, top(b) - 0.026, b);
  G.use(nickel, steel);
  for (const x of [5.23, 8.31, 11.58]) strip(G, [x, top(a), a], [x, top(b), b], 0.097, 0.11);
  G.cbox(11.52, 37.98, (a + b) / 2, 0.105, 0.045, b - a);
  G.cbox(11.52, 36.46, (a + b) / 2, 0.18, 0.06, b - a);
  G.use(0x487074, glaze);
  for (const x of [11.575, 11.49]) {
    const [s, t] = x > 11.5 ? [b, a] : [a, b];
    G.quad(x, 38.45, s, x, 38.45, t, x, top(t), t, x, top(s), s);
  }
  for (let i = 0; i <= 8; i++) {
    const v = a + (b - a) * i / 8;
    G.use(0x639494, glaze);
    G.box(11.39, 36.47, v - 0.019, 11.57, top(v), v + 0.019);
    if (!F) continue;
    W.use(0x9bb5af);
    line([5.21, top(v) + 0.03, v], [11.63, top(v) + 0.03, v], 0.022);
    line([11.586, 36.46, v], [11.586, top(v), v], 0.018);
    line([11.49, 36.46, v], [11.49, top(v), v], 0.012);
    F.use(0x879c9b, steel);
    for (const y of [36.61, 37.83, top(v) - 0.14]) {
      F.cbox(11.55, y, v, 0.155, 0.082, 0.082);
      F.tube(11.45, y, v, 11.64, y, v, 0.015, 0.015, 7, true);
    }
    if (i > 0) {
      F.use(0x475654, steel);
      F.cbox(8.21, top(v) - 0.03, v - 0.63, 0.63, 0.11, 0.42);
      F.use(0xaeab99, steel);
      strip(F, [6.34, top(v) - 0.072, v], [11.51, top(v) - 0.072, v], 0.065, 0.035);
    }
  }
  if (!F) return;
  for (const x of [7.16, 10.61]) {
    F.use(0x4a605f, steel);
    strip(F, [x, top(a) - 0.12, a], [x, top(b) - 0.12, b], 0.08, 0.078);
    for (let v = -4.21; v < 5.31; v += 1.285) {
      F.use(0x404a47, steel);
      F.cbox(x, top(v) - 0.17, v, 0.29, 0.18, 0.24);
      F.use(0xfff3d1, bulb);
      F.box(x - 0.082, top(v) - 0.268, v - 0.063, x + 0.082, top(v) - 0.25, v + 0.063, '');
    }
  }
}

export function outside(T) {
  westWing(T);
  service(T);
  gate(T);
  fascia(T);
  skylight(T);
  // Thin stone spandrel over the side opening, following the roof edge.
  const { G } = T;
  G.use(0xbda88e, joint);
  strip(G, [edge(-3.14), 39.65, -3.14], [edge(join), 39.65, join], 0.18, 1.38);
}
