// The long ballroom on the east side of the garden. The sides have two very
// different scales of diagonal work, a deep lattice above a much finer truss.
import { STY } from '../../../src/world/assets/landmarks/styles.js';
import { ESPLANADE } from './plan.js';
import { ALU, DARK, geo, local, metal, stone, glass, shell } from './fabric.js';

const PALE = 0xb9af99, LIMESTONE = 0xc7bfa9, STEEL = 0x687272, TRIM = 0x947867;

function truss(G, F, near, s) {
  const x = s < 0 ? 48.94 : 111.56, z0 = 70.51, pitch = 11.07;
  for (const y of [18.51, 20.03, 23.64]) metal(G, STEEL).beam(x, y, z0, x, y, z0 + 8 * pitch, 0.25, 0.25);
  for (let i = 0; i < 8; i++) {
    const z = z0 + i * pitch, end = z + pitch, mid = (z + end) / 2;
    for (const a of [z, end]) metal(G, STEEL).beam(x, 23.59, a, x, 20.01, mid, 0.195, 0.26);
    if (near) {
      for (let j = 0; j < 10; j++) {
        const a = z + j * pitch / 10, b = z + (j + 1) * pitch / 10;
        metal(F, STEEL).beam(x, j % 2 ? 20 : 18.55, a, x, j % 2 ? 18.55 : 20, b, 0.12, 0.17);
      }
      metal(F, 0x555e61).cbox(x, 20.05, mid, 0.36, 0.49, 0.55);
      for (const y of [18.57, 20.13, 23.58]) {
        metal(F, STEEL).beam(x - s * 2.94, y, z, x, y, end, 0.14, 0.12);
        F.beam(x - s * 2.94, y, end, x, y, z, 0.14, 0.12);
      }
    }
  }
  const end = z0 + 8 * pitch, back = x - s * 7.03;
  for (const z of [z0, z0 + 2 * pitch, z0 + 6 * pitch, end]) {
    metal(G, TRIM).cbox(x, 18.97, z, 0.79, 10.11, 0.84);
    if (near) {
      metal(F, PALE).cbox(x + s * 0.05, 23.59, z, 1.01, 0.16, 1.23);
      for (const y of [18.71, 21.77, 23.25]) metal(F, DARK).cbox(x, y, z, 0.93, 0.18, 0.96);
    }
    metal(G, STEEL).beam(x, 23.69, z, back, 23.69, z, 0.22, 0.24);
    G.beam(x, 23.62, z, x, 27.61, z, 0.26, 0.25);
    G.beam(x, 27.6, z, back, 27.6, z, 0.27, 0.23);
    G.beam(x, 23.65, z, back, 27.6, z, 0.16, 0.18);
    G.beam(x, 27.6, z, back, 23.65, z, 0.16, 0.18);
  }
  metal(G, ALU).beam(x, 27.59, z0, x, 27.59, end, 0.23, 0.19);
  if (near) for (const y of [20.31, 22.61]) metal(F, STEEL).beam(x - 2.98 * s, y, z0, x - 2.98 * s, y, end, 0.18, 0.12);
}

export default function esplanade(ctx, near) {
  const G = geo(ctx), F = geo(ctx), A = geo(ctx);
  stone(G, PALE).prism(ESPLANADE, 5.16, 18.46, { roof: 0xb4ada3 });
  // Two enclosed links span the service way into South, one on each side of the roof court.
  for (const [x, w] of [[74.55, 11.07], [106.2, 3.99]]) {
    shell(G, 0xb2aa9d).box(x, 14.76, 60.73, x + w, 18.51, 70.52, '');
    metal(G, STEEL).box(x - 0.07, 18.52, 60.7, x + w + 0.07, 18.71, 70.55, '');
  }
  stone(G, LIMESTONE).box(51.86, 18.39, 70.36, 108.52, 23.9, 167.03);
  shell(G, 0x989da0).box(55.57, 23.82, 80.42, 104.58, 27.85, 158.91);
  G.use(0x9d9d94, { sty: STY.roof }).box(56.11, 27.76, 80.64, 104.06, 28.04, 158.59);
  for (const s of [-1, 1]) {
    truss(A, F, near, s);
    const x = s < 0 ? 55.56 : 104.59;
    metal(G, 0xabab9d).box(x - 0.17, 27.67, 80.39, x + 0.17, 28.43, 159.1, '');
    for (let i = 0; i < 7; i++) {
      const z = 81.73 + i * 11.07;
      G.use(0x646e71, { sty: STY.louvre }).box(x - 0.11, 24.58, z, x + 0.11, 26.68, z + 9.01);
      if (near) for (let j = 0; j < 7; j++) {
        const v = z + 1.5 * j;
        metal(F, ALU).box(x - 0.15, 24.54, v, x + 0.15, 26.73, v + 0.054);
      }
    }
  }
  // Folsom elevation. The middle bay projects into a round-ended niche below
  // a solid crosswall, flanked by two banks of metal screens.
  metal(G, STEEL).box(49.31, 23.71, 166.93, 111.05, 24.12, 167.39, '');
  G.use(0x747770, { sty: STY.louvre }).box(97.52, 28, 84.2, 100.91, 29.83, 90.21);
  for (const [x, w] of [[49.4, 4.93], [57.08, 16.45], [86.96, 16.4], [106.19, 4.88]]) {
    stone(G, LIMESTONE).box(x, 18.24, 161.68, x + w, 23.81, 166.92);
    for (const y of [13.17, 18.45, 21.27]) {
      const z = y > 19 ? 169.12 : 170.82;
      metal(G, 0x998877).box(x, y - 0.13, 166.57, x + w, y + 0.13, z, '');
      if (near) metal(F, LIMESTONE).box(x, y + 0.09, z - 0.15, x + w, y + 0.17, z + 0.04, '');
    }
    G.use(0x5d686b, { sty: STY.louvre }).box(x + 0.32, 18.71, 166.88, x + w - 0.29, 21.15, 167.21);
    for (let u = x + 0.48; u < x + w; u += 2.59) {
      metal(G, 0x9b947e).box(u - 0.08, 18.42, 167.01, u + 0.08, 21.27, 169.07, '');
      if (near) for (const h of [13.51, 14.79, 16.07, 17.35]) stone(F, 0xa49686).cbox(u, h, 170.61, 0.51, 0.51, 0.15);
    }
  }
  for (const x of [48.8, 55.59, 104.78, 111.71]) {
    stone(G, TRIM).box(x - 0.51, 5.64, 164.66, x + 0.51, 24.16, 170.98);
    metal(G, STEEL).box(x - 0.59, 18.31, 164.61, x + 0.59, 18.58, 171.07, '');
  }
  for (let i = 0; i < 17; i++) {
    const p = ESPLANADE[i], q = ESPLANADE[i + 1];
    for (const y of [13.15, 18.38]) metal(G, TRIM).beam(p[0], y, p[1], q[0], y, q[1], 0.29, 0.21);
    if (i < 1 || i > 4) continue;
    glass(G, [p[0], p[1] + 0.02], [q[0], q[1] + 0.02], 13.22, 18.26, 2, 1, 'mosGallery');
  }
  for (const x of [52.81, 69.52, 90.89, 107.36]) ctx.flood(local.w(x, 7.85, 172.5), local.w(x, 17.1, 170.36), { cd: 1390, tone: 1, wide: 0.63 });
  ctx.put('Esplanade Ballroom', G);
  ctx.put('East and west trusses', A);
  if (near) ctx.put('Truss ties and louvre blades', F, { feature: 0.13 });
}
