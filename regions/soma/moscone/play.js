// The garden court itself is already on the ground sheet. This is the elevated
// walk winding from the museum to the pavilion, rising towards Folsom. In the
// open side of the ring the deck comes to within half a metre of the bank.
import { STY } from '../../../src/world/assets/landmarks/styles.js';
import { ALU, RAIL, DARK, geo, local, metal, stone, glass, post, shell } from './fabric.js';

const BEIGE = 0xb6a587, TERRA = 0x9b6551, TEAL = 0x4c706c;
const way = [
  [-63.7, 79.7, 17.6], [-66.2, 76.6, 17.6], [-67.45, 72.6, 17.6], [-67.34, 68, 17.6],
  [-65.97, 63.23, 17.6], [-62.62, 59.81, 17.6], [-58.15, 57.91, 17.6], [-53.64, 57.64, 17.6],
  [-49.31, 58.94, 17.6], [-45.77, 61.13, 17.6], [-43.37, 64.74, 17.6], [-42.58, 67.63, 17.52],
  [-37.37, 67.88, 17.39], [-33.2, 68.07, 17.25], [-29.07, 69.64, 17.02], [-24.29, 71.9, 16.78],
  [-20.18, 75.52, 16.47], [-16.96, 79.5, 16.19], [-14.84, 83.58, 16.04], [-13.66, 88.22, 16.02],
  [-11.24, 89.41, 16.09], [-10.48, 93.2, 16.15], [-11.33, 96.95, 16.14], [-13.79, 98.21, 16.1],
  [-15.34, 102.58, 16.2], [-18.2, 107.35, 16.48], [-21.82, 111.66, 16.79], [-26.64, 114.96, 17.16],
  [-32.22, 116.91, 17.54], [-33.36, 121.66, 17.88], [-34.66, 124.12, 18.05], [-40.21, 123.82, 18.01],
  [-45.13, 123.02, 18], [-49.56, 121.2, 17.99], [-53.26, 118.39, 17.98], [-56.16, 115.19, 17.98],
  [-58.19, 111.81, 17.97], [-59.35, 108.17, 17.94], [-59.2, 104.03, 17.86], [-58.17, 100.09, 17.68],
  [-56.85, 96.07, 17.6], [-56.56, 91.34, 17.6], [-57.42, 86.96, 17.6], [-59.63, 83.24, 17.6],
];

function walk(ctx, G, F, W, near) {
  const n = way.length;
  const ends = way.map(([x, z, y], i) => {
    const a = way[(i + n - 1) % n], b = way[(i + 1) % n];
    const dx = b[0] - a[0], dz = b[1] - a[1], r = (i > 10 && i < 31 ? 1.12 : 1.01) / Math.hypot(dx, dz);
    return [[x - r * dz, y, z + r * dx], [x + r * dz, y, z - r * dx]];
  });
  const offset = ([x, y, z], h) => [x, y + h, z];
  const lift = ([x, y, z], h) => local.w(x, y + h, z);
  W.use(ALU);
  for (let i = 0; i < n; i++) {
    const j = (i + 1) % n, [p, q] = ends[i], [r, s] = ends[j], [x, z, y] = way[i];
    G.use(0xaca595, { sty: STY.concrete }).quad(...p, ...r, ...s, ...q);
    metal(G, 0x777974).quad(...offset(q, -0.27), ...offset(s, -0.27), ...offset(r, -0.27), ...offset(p, -0.27));
    for (const [a, b] of [[p, r], [q, s]]) {
      metal(G, TEAL).beam(...offset(a, -0.104), ...offset(b, -0.104), 0.156, 0.38, 0, 1, 0, true);
      metal(G, RAIL).beam(...offset(a, 1.01), ...offset(b, 1.01), 0.084);
      metal(G, ALU).beam(...offset(a, 0.49), ...offset(b, 0.49), 0.029);
      metal(G, RAIL);
      G.cbox(a[0], a[1] + 0.53, a[2], 0.093, 1.06, 0.093);
      if (!near) continue;
      for (const h of [0.24, 0.74]) W.seg(...lift(a, h), ...lift(b, h), 0.0145);
      for (const t of [0.333, 0.667]) {
        const p = a.map((v, i) => v + (b[i] - v) * t);
        W.seg(...lift(p, 0), ...lift(p, 1.02), 0.0245);
      }
    }
    if (i % 2 === 0) {
      post(metal(G, TEAL), x, z, 12.6, y - 0.21, 0.155, near);
      if (near) {
        metal(F, DARK).beam(...offset(p, -0.34), ...offset(q, -0.34), 0.26, 0.162);
        for (const a of [p, q]) metal(F, TEAL).beam(x, y - 1.25, z, ...offset(a, -0.39), 0.094);
      }
    }
    if (i < 11 || i >= 39 || (i > 30 && i < 37)) {
      const top = i > 30 && i < 37 ? 21.56 : 20.91;
      metal(G, TEAL).beam(p[0], top, p[2], r[0], top, r[2], 0.15, 0.19);
      G.beam(p[0], y, p[2], p[0], top, p[2], 0.15, 0.14);
      if (near) metal(F, BEIGE).beam(p[0], top - 0.17, p[2], r[0], top - 0.17, r[2], 0.12, 0.12);
    }
    if (i % 6 === 0) ctx.glow(local.w(x, y + 0.65, z), { cd: 46, tone: 1, reach: 4 });
  }
}

export default function pavilion(ctx, near) {
  const G = geo(ctx), R = geo(ctx), F = geo(ctx), W = ctx.thin();
  walk(ctx, R, F, W, near);
  // Two roof levels. The inner wall follows the curve of the garden approach.
  const hall = [[-62.85, 159.28], [-58.25, 159.28], [-58.25, 161.05], [-54.52, 161.05], [-54.52, 159.28],
    [-39.37, 159.28], [-39.37, 125.58], [-47.6, 124.24], [-54.21, 120.64], [-59.48, 115.06], [-62.85, 109.67]];
  stone(G, BEIGE).prism(hall, 5.04, 19.21, { roof: 0x9e9c8d });
  stone(G, BEIGE).box(-73.29, 12.12, 111.86, -62.1, 19.15, 122.44);
  shell(G, TERRA).prism([[-66.2, 119.18], [-62.89, 119.18], [-62.89, 136.98], [-39.55, 136.98], [-39.55, 125.7],
    [-47.79, 124.33], [-54.51, 120.73], [-59.87, 115.15], [-61.98, 110.1], [-66.2, 110.1]], 18.73, 21.58, { roof: 0xa5a49a });
  for (let i = 6; i <= 9; i++) {
    const [x, z] = hall[i], [u, v] = hall[i + 1];
    glass(G, [x + 0.031, z - 0.025], [u + 0.031, v - 0.025], 14.51, 17.41, Math.round(Math.hypot(u - x, v - z) / 2), 1);
    metal(G, 0x82948d).beam(x, 21.8, z, u, 21.8, v, 0.31, 0.27);
    metal(G, TEAL).beam(x, 17.9, z, x, 21.8, z, 0.16, 0.17);
  }
  for (const x of [-63.04, -39.47]) for (let i = 0; i < 7; i++) {
    const z = 139 + 2.97 * i;
    stone(G, TERRA).box(x - 0.23, 10, z, x + 0.37, 19.26, z + 0.43);
    if (near) {
      const side = x < -60 ? -62.89 : -39.34;
      metal(F, TEAL).box(side - 0.064, 15.59, z + 0.53, side + 0.064, 17.85, z + 2.93);
      for (const y of [16.1, 16.75, 17.4]) metal(F, ALU).box(side - 0.096, y, z + 0.53, side + 0.096, y + 0.04, z + 2.93);
    }
  }
  for (const x of [-62.33, -58.62, -54.31, -50.74, -46.86, -42.84, -39.64]) {
    stone(G, TERRA).box(x - 0.26, 5, 158.92, x + 0.26, 19.25, 159.61);
    if (near) metal(F, BEIGE).box(x - 0.34, 18.63, 159.07, x + 0.34, 18.81, 159.72);
  }
  // Stacked street and garden levels beside the rink. The service wall below
  // the elevated walk faces the Folsom sidewalk.
  shell(G, 0x758781).box(-42.06, 4.4, 165.09, -32.04, 20.13, 171.96);
  glass(G, [-41.72, 171.99], [-32.29, 171.99], 14.57, 19.51, 3, 1, 'mosGallery');
  metal(G, BEIGE).box(-42.2, 14.28, 165, -31.89, 14.67, 172.1, '');
  G.use(0x52605e, { sty: STY.louvre }).box(-38.58, 20.11, 163.82, -32.18, 21.97, 168.27, '');
  metal(G, TEAL).box(-39.58, 21.92, 163.65, -31.32, 22.13, 168.55, '');
  for (const x of [-39.52, -32.17]) metal(G, TEAL).box(x, 12.22, 160.36, x + 0.17, 22.09, 165.67);
  metal(G, TEAL).box(-35.42, 17.62, 124.77, -32.68, 18.05, 165.37, '');
  for (const x of [-35.37, -32.78]) {
    metal(G, RAIL).beam(x, 19.11, 124.77, x, 19.11, 165.27, 0.09);
    for (let i = 0; i < 18; i++) {
      const z = 124.77 + i * 2.38;
      metal(G, x < -35 ? TEAL : RAIL).cbox(x, 18.57, z, 0.083, 1.08, 0.084);
      if (i % 3 === 0) post(metal(G, TEAL), x, z, 11.07, 17.93, 0.126, near);
    }
    if (near) for (const y of [18.24, 18.49, 18.74, 18.94]) metal(F, ALU).beam(x, y, 124.77, x, y, 165.27, 0.03);
  }
  ctx.put('Garden and Folsom pavilions', G);
  ctx.put('Curved walk and colonnade', R);
  if (near) {
    ctx.put('Brackets and screens', F, { feature: 0.13 });
    ctx.wires('Railing cables', W, { round: true });
  }
}
