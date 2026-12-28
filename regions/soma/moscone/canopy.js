// Folded roof edge, looking from the street. The fascia is constant depth through
// the arch. A second curve in plan takes the front edge back into the dark saddles.
import { STY } from '../../../src/world/assets/landmarks/styles.js';
import { ALU, WHITE, DARK, local, metal } from './fabric.js';

export function canopy(G, F, near, x0, x1, z, turn, top, depth, bays, base, rise = 1.08, stops = null) {
  const L = x1 - x0, sections = near ? 32 : 6;
  // The South portal groups set the three central spans. In this view one looks
  // south-east, so the station farthest east appears on the left.
  const station = i => stops ? (x1 + x0) / 2 - stops[bays - i] : -L / 2 + i * L / bays;
  local(G, (x0 + x1) / 2, z, turn);
  local(F, (x0 + x1) / 2, z, turn);
  // The underside carries the wood joints all the way through each curve. The narrow
  // black break belongs between folds, so it follows the radius rather than a box.
  function section(i, j) {
    const t = j / sections, wave = Math.sin(Math.PI * t), edge = (1 - wave) ** 1.32;
    return [station(i) * (1 - t) + station(i + 1) * t, top - rise * edge, depth - 0.62 * edge];
  }
  for (let i = 0; i < bays; i++) {
    for (let j = 0; j < sections; j++) {
      const [a, h, b] = section(i, j), [x, y, z] = section(i, j + 1);
      // White blade, warm slotted soffit, and the membrane sloping back from the lip.
      metal(G, WHITE, 28).quad(a, h - 0.31, b, x, y - 0.31, z, x, y, z, a, h, b);
      G.use(0xb79573, { sty: STY.mosCeiling, rough: 0.8, ex: 41 }).quad(
        a, h - 0.67, -0.15, x, y - 0.67, -0.15, x, y - 0.31, z, a, h - 0.31, b, a, 0, x, depth);
      G.use(0xc6c7be, { sty: STY.roof }).quad(a, h, b, x, y, z, x, y - 0.33, -0.15, a, h - 0.33, -0.15);
      if (near) {
        metal(F, 0x343b3b).quad(a, h - 0.314, b + 0.015, x, y - 0.314, z + 0.015, x, y - 0.278, z + 0.015, a, h - 0.278, b + 0.015);
        metal(F, ALU, 45).beam(a, h, b, x, y, z, 0.043, 0.061);
        for (const t of [0.15, 0.86]) {
          const bolt = (x, y, z) => [x, y - 0.682 + 0.36 * t, t * z];
          metal(F, 0x51453e).beam(...bolt(a, h, b), ...bolt(x, y, z), 0.041, 0.031);
        }
        if (j % 4 === 2) metal(F, 0xffecd0, 132).cyl(a, b * 0.7, 0.058, h - 0.475, h - 0.423, 8, true);
      }
    }
  }
  for (const s of [-1, 1]) {
    const u = s * L / 2, y = top - rise, e = depth - 0.62;
    const A = [-0.15, y - 0.67, y - 0.33], B = [e, y - 0.31, y];
    const [a, b] = s < 0 ? [A, B] : [B, A];
    metal(G, WHITE, 23).quad(u, a[1], a[0], u, b[1], b[0], u, b[2], b[0], u, a[2], a[0]);
  }
  // Each saddle rests on a fork of dark steel. Offset the foot of the inner leg
  // from the shoe of the outside post to keep the Y visible from the sidewalk.
  for (let i = 0; i <= bays; i++) {
    const x = station(i), h = top - rise - 0.54, z = depth * 0.41;
    metal(G, top > 30 ? ALU : DARK).tube(x, base - 0.25, z, x, h, depth * 0.7, 0.215, 0.155, near ? 14 : 7);
    G.tube(x, base + (h - base) * 0.49, z + depth * 0.14, x, h - 0.06, 0.38, 0.165, 0.19, near ? 14 : 7);
    if (near) {
      metal(F, 0x182126).beam(x, h - 0.16, -0.12, x, h + 0.15, depth - 0.67, 0.37, 0.19, 0, 1, 0, true);
      metal(F, 0x4c565b).cyl(x, z, 0.3, base - 0.28, base + 0.11, 16);
      for (const s of [-1, 1]) metal(F, 0x7e8586).beam(x + s * 0.195, h - 0.17, 0.15, x + s * 0.195, h + 0.075, depth - 1.21, 0.04, 0.05);
    }
  }
  local(G);
  local(F);
}
