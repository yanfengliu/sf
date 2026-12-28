import { STY, shade } from '../../src/world/assets/landmarks/kit.js';
import { bush } from '../golden-gate-park/garden.js';
import { courtBeds } from './court.plan.js';

// Rectangular stone beds at Beach and Larkin. The two terraces at the
// front read separately in the scan. The upper ones retain the bank.
const stone = { sty: STY.concrete, rough: 0.91 }, leaf = { sty: STY.dark, rough: 0.83 };
const colors = [0x586238, 0x5f743e, 0x708453, 0x455d36, 0x769051];
function bed(G, a, b, c, d, y) {
  G.use(0xa7a092, { sty: STY.stone });
  G.box(a, 7.9, c, b, y - 0.117, d, 'bt');
  G.use(0xd3c7af, stone);
  G.box(a - 0.018, y - 0.117, c - 0.018, b + 0.018, y, d + 0.018, 'b');
  G.use(0x4b4e29, leaf);
  G.box(a + 0.156, y - 0.025, c + 0.156, b - 0.156, y + 0.005, d - 0.156, 'b');
}

export function beds(G, T) {
  const crown = (x, z, y, r, h, i) => {
    const color = colors[i % colors.length];
    bush(T, x, z, y, r, h, {
      cols: [shade(color, 0.72), shade(color, 1.17)], size: 0.108, slim: 0.72, many: 278,
      seed: h > 1 ? Math.round(x * 711 + z * 193 + i) : 257 * i + Math.round(19 * z + x),
      gap: 0.59, rich: h > 0.5,
    });
  };
  for (const b of courtBeds) bed(G, ...b);
  // The stone returns where the two raised beds meet the western bank.
  G.use(0xa9a091, { sty: STY.stone });
  G.box(51.32, 9.21, -38.32, 52.34, 11.09, -37.64, 'b');
  G.box(48.02, 9.21, -35.71, 51.39, 13.31, -35.41, 'b');
  G.use(0xccc2ab, stone);
  G.box(51.30, 11.09, -38.34, 52.36, 11.18, -37.62, 'b');
  G.box(48, 13.31, -35.73, 51.41, 13.39, -35.39, 'b');
  for (let i = 0; i < 12; i++) {
    const x = 51.99 + i * 0.62;
    const h = Math.sin(4.342 * i), k = Math.cos(7.733 * i);
    crown(x, -39.46 + 0.07 * h, 9.8, 0.434 + 0.04 * k, 0.43 + 0.16 * h, i);
    crown(x + 0.16, -37.86 + 0.11 * k, 10.88, 0.51 + 0.05 * h, 0.61 + 0.22 * k, i + 7);
    crown(x, -36.66 + 0.13 * h, 10.88, 0.49, 0.31 + 0.11 * k, i + 4);
  }
  // A higher mass beside the bottom flight.
  G.use(0x584434, { sty: STY.timber });
  G.cyl(63.18, -37.46, 0.097, 10.77, 12.54, 7);
  for (let i = 0; i < 7; i++) {
    const x = 63.18 + 0.65 * Math.sin(i * 1.89), z = -37.46 + 0.99 * Math.cos(i * 1.89);
    G.use(0x584434, { sty: STY.timber });
    G.tube(63.18, 11.54, -37.46, x, 12.89, z, 0.045, 0.021, 5);
    crown(x, z, 12.29, 0.79, 1.13 + 0.17 * (i % 3), i + 17);
    crown(x, z, 10.78, 0.47, 0.47, i + 3);
  }

  // The old window wall is recessed behind the turns. Carry the masonry
  // up to the returns so the exposed edges are closed on every storey.
  G.use(0x995442, { sty: STY.brick });
  G.box(46.2, 7.84, -35.69, 51.32, 13.12, -29.27);
  G.box(46.2, 13.12, -31.82, 51.32, 14.11, -29.27);
  G.box(53.46, 7.84, -33.21, 62.08, 12.04, -26.97);
  G.box(53.46, 12.04, -30.85, 58.13, 13.87, -26.97);
  for (let i = 0; i < 6; i++) {
    crown(46.94 + i * 0.74, -33.47 + Math.sin(i * 5) * 0.6, 13.32, 0.52, 0.65, i + 5);
  }
  for (let i = 0; i < 12; i++) {
    crown(54.16 + i * 0.66, -32.12 + 0.18 * Math.cos(i * 5), i < 4 ? 13.27 : 12.70, 0.46, 0.47 + 0.21 * (i % 3), i);
  }
}
