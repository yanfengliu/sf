// Fourth Street bends more gently than it looks from Howard. The outward bow and the
// angle of the four projecting bays come from the 2023 laser returns between 25 and 40 m.
import { STY } from '../../../src/world/assets/landmarks/styles.js';
import { DOORS } from './plan.js';
import { ALU, DARK, RAIL, geo, local, metal, stone, shell, glass, portal, rail } from './fabric.js';

const LIGHT = 0x989d99, STONE = 0x9f9d92, CAP = 0x796d62;
const radius = z => { const d = -36 - z; return -140.48 - 0.046 * d - 0.00129 * d * d; };
const bend = [[-175.22, -20.1], [-146.1, -28.34], [-143.96, -29.25], [-142.39, -30.52], [-141.14, -32.39], [-140.55, -34.36], [-140.48, -36]];
for (let i = 1; i <= 16; i++) { const z = -36 - i * 5.7; bend.push([radius(z), z]); }

// Set out the curtain wall by distance along the arc. Each bay has three narrow lights.
// Housed behind it are full-height columns, a warm return at the slab and a pale rail
// projecting from the two long tracks around the corner.
function facade(G, F, near, P, y0, y1, panes, run = false) {
  let start = 0;
  for (let i = 0; i < P.length - 1; i++) {
    const [x, z] = P[i], [X, Z] = P[i + 1], d = Math.hypot(X - x, Z - z);
    const nx = (z - Z) / d, nz = (X - x) / d, at = (t, h, off) => [x + (X - x) * t + off * nx, h, z + (Z - z) * t + off * nz];
    const count = Math.max(1, Math.round(d / 2.84));
    const middle = y0 + (y1 - y0) * 3 / panes;
    glass(G, P[i], P[i + 1], y0, middle, count, 3, 'mosWest', start);
    glass(G, P[i], P[i + 1], middle, y1, count, panes - 3, 'mosShade', start);
    start += count;
    for (const y of [19.21, 30.67, 42.18]) {
      metal(G, LIGHT).beam(...at(0, y, 0.04), ...at(1, y, 0.04), 0.223, 0.18);
      metal(G, 0x3c494c).beam(...at(0, y - 0.39, 0.013), ...at(1, y - 0.39, 0.013), 0.113, 0.64);
      if (near) for (const d of [0.155, 0.37, 0.585]) metal(F, DARK).beam(...at(0, y - d, 0.11), ...at(1, y - d, 0.11), 0.117, 0.067);
    }
    metal(G, CAP).beam(...at(0, y1 - 0.23, 0), ...at(1, y1 - 0.23, 0), 0.41, 0.49, 0, 1, 0, true);
    if (run) for (const y of [19.02, 35.49]) {
      metal(G, 0x69737b).beam(...at(0, y, 1), ...at(1, y, 1), 0.39, 0.45, 0, 1, 0, true);
      if (near) {
        metal(F, ALU).beam(...at(0, y + 0.26, 1.18), ...at(1, y + 0.26, 1.18), 0.19, 0.09);
        for (let j = 0; j < count; j++) {
          const t = j / count;
          metal(F, RAIL).beam(...at(t, y - 0.03, -0.03), ...at(t, y - 0.03, 1.1), 0.123, 0.151);
          metal(F, 0x546470).beam(...at(t, y + 0.73, -0.03), ...at(t, y + 0.08, 0.85), 0.092, 0.086);
        }
      }
    }
    if (!near) continue;
    for (let j = 0; j < count; j += 2) {
      const t = j / count;
      metal(F, 0x8d8e82).beam(...at(t, y0, 0.08), ...at(t, y1 - 0.14, 0.08), 0.18, 0.24);
      metal(F, 0xacafa6).beam(...at(t, y0, 0.18), ...at(t, y1 - 0.14, 0.18), 0.054, 0.18);
    }
    for (let j = 0; j < count * 2; j++) {
      const [u, , v] = at(j / (count * 2), 0, 0.046);
      metal(F, j % 2 ? RAIL : 0x90999c).box(u - 0.058, y0, v - 0.062, u + 0.058, y1 - 0.15, v + 0.062, 'bt');
    }
    for (let j = 1; j < panes * 3; j++) {
      const h = y0 + j / (panes * 3) * (y1 - y0);
      metal(F, j % 3 ? LIGHT : ALU).beam(...at(0, h, 0.11), ...at(1, h, 0.11), j % 3 ? 0.14 : 0.24, 0.071);
    }
  }
}

export default function west(ctx, near) {
  const G = geo(ctx), F = geo(ctx), H = geo(ctx), W = geo(ctx), R = geo(ctx);
  // Low solid returns along Minna and the loading dock are stepped back from the glass.
  stone(G, STONE).box(-307.9, 6.5, -102.8, -170.5, 35.98, -25.56);
  stone(G, 0x98988d).box(-293.7, 6.52, -127.28, -168.5, 35.86, -102.6);
  stone(G, 0x9a9b92).box(-308, 6.51, -127.17, -293.55, 19.63, -102.68);
  stone(G, 0x81837c).box(-173.08, 6.75, -127.03, -157.12, 35.54, -32.29);
  for (const z of [-96.1, -86.6, -77.1, -67.6, -58.1, -48.6]) {
    R.use(0x525c60, { sty: STY.louvre }).box(-308.13, 8.62, z - 3.7, -307.85, 14.3, z + 3.7);
    metal(R, CAP).box(-308.78, 14.3, z - 3.82, -307.9, 14.57, z + 3.82, '');
  }
  // Nine projecting stone panels along Minna. The shadows in between run to the ground.
  for (let j = 0; j < 9; j++) {
    const x = -293.66 + j * 13.72;
    shell(G, STONE).box(x, 8, -127.76, x + 10.61, 36.26, -122.04);
    metal(G, CAP).box(x, 36.21, -127.79, x + 10.63, 36.52, -121.92, '');
    if (near) {
      metal(F, RAIL).box(x + 0.72, 14.1, -127.84, x + 9.91, 14.21, -127.66);
      for (let i = 0; i < 4; i++) F.use(0x404a4b, { sty: STY.louvre }).box(x + 2.11 + 1.8 * i, 28.45, -127.86, x + 3.21 + 1.8 * i, 31.52, -127.69);
    }
  }
  // Four folded bays at Howard. Each ends in a thin white triangular return.
  for (let i = 0; i < 4; i++) {
    const x = -284.95 + i * 27.43, a = [x, -19.89], b = [x + 16.73, -24.61], q = [x + 16.73, -32.23], t = [x, -32.23];
    const P = [a, b, q, t];
    shell(G, 0x889395).prism(P, 19.3, 43.24, { skip: n => n === 0, roof: 0x888b89 });
    metal(G, 0x716f66).cap2(P, 19.3, false);
    facade(W, F, near, [a, b], 19.28, 43.21, 7);
    glass(G, [x, -25.49], [x + 16.75, -25.49], 9.2, 19.33, 6, 3);
    metal(G, CAP).box(x - 0.98, 36.1, -27.19, x, 44.4, -20.06);
    for (let j = 0; j < 4; j++) {
      const u = x + j * 5.57;
      metal(G, 0x838c91).box(u - 0.16, 8, -25.79, u + 0.16, 19.45, -25.16);
    }
    for (const u of [x - 5.11, x + 5.55]) ctx.flood(local.w(u, 9.61, -22.45), local.w(u, 28, -25.42), { cd: 3100, wide: 0.36, tone: 1 });
  }
  // The main visor sweeps round the block. The ground floor is set back below
  // this wall at the corner. The doorway runs along Fourth, under a metal canopy.
  const arc = [...bend, [-176.28, -127.2], [-176.28, -32.2]];
  metal(W, 0x8f9492).prism(arc, 19.27, 43.67, { skip: j => j < bend.length - 1, roof: 0x737c7b });
  metal(W, 0x756f67).cap2(arc, 19.27, false);
  facade(W, F, near, bend, 19.26, 43.52, 7, true);
  const hall = [[-175.6, -25.51], [-147.8, -30.83], [-145.91, -33.07], [-145.91, -116.49], [-155.24, -127.19]];
  for (let i = 1; i < hall.length; i++) {
    const a = hall[i - 1], b = hall[i], L = Math.hypot(b[0] - a[0], b[1] - a[1]);
    glass(G, a, b, 9.28, 19.38, Math.round(L / 3.05), 3);
    metal(G, 0x637076).beam(a[0], 9.11, a[1], b[0], 9.11, b[1], 0.27, 3.1, 0, 1, 0, true);
    metal(G, ALU).beam(a[0], 10.61, a[1], b[0], 10.61, b[1], 0.31, 0.15);
    if (near) for (let j = 0, n = Math.round(L / 2.3); j < n; j++) {
      const x = a[0] + (b[0] - a[0]) * j / n, z = a[1] + (b[1] - a[1]) * j / n;
      metal(F, 0x889092).box(x - 0.075, 9.6, z - 0.078, x + 0.075, 19.27, z + 0.078, 'bt');
    }
  }
  // The stainless-steel eyebrow rides on short lattice cantilevers.
  metal(H, 0x7d8a8c).box(-152.7, 16.26, -118.2, -139.03, 16.83, -83.76, '');
  metal(H, 0xd5c2a5, 37).box(-151.86, 16.19, -118.14, -139.14, 16.28, -83.87, 't');
  shell(H, 0x44555d).box(-150, 9.35, -117.71, -141.94, 16.21, -84.01);
  glass(H, [-141.91, -84.02], [-141.91, -117.67], 10.12, 16.13, 11, 2);
  for (const [x, y, z] of DOORS.west) portal(ctx, H, F, near, x, y, z, Math.PI / 2, 3, 1.77);
  for (let i = 0; i <= 6; i++) {
    const z = -117.98 + i * 5.62;
    metal(H, ALU).beam(-146.65, 15.24, z, -139.24, 16.25, z, 0.14, 0.26);
    metal(H, RAIL).beam(radius(z), 21.18, z, -139.48, 16.87, z, 0.09);
    if (near) {
      for (let j = 0; j < 5; j++) {
        const x = -145.73 + j * 1.12;
        metal(F, 0xbcb59f).beam(x, 15.49 + j * 0.112, z, x + 0.56, 16.24, z, 0.073);
        F.beam(x + 0.56, 16.24, z, x + 1.12, 15.60 + j * 0.112, z, 0.073);
      }
      metal(F, 0xf0d6b1, 95).beam(-140.06, 16.14, z, -145.68, 16.14, z, 0.12, 0.07);
    }
  }
  // Grey horizontal panels on the blank returns catch light differently from glass.
  for (let i = 0; i < 5; i++) {
    const x = -307.91 + i * 27.41 + (i ? 10.94 : 0), w = i ? 10.86 : 21.88;
    metal(G, CAP).box(x, 36.02, -25.75, x + w, 36.47, -25.19, '');
    if (near) for (let j = 0; j < 17; j++) metal(F, 0x7b817d).box(x, 10.87 + j * 1.45, -25.59, x + w, 10.905 + j * 1.45, -25.51);
  }
  // A rooftop plant room on each side of the broad pale membrane.
  R.use(0x7c807c, { sty: STY.louvre }).box(-307.84, 35.53, -102.41, -286.83, 44.24, -32.14);
  R.use(0x868881, { sty: STY.louvre }).box(-293.97, 35.41, -122.01, -286.83, 44.22, -102.29);
  R.use(0x6b7578, { sty: STY.louvre }).box(-287.1, 35.88, -122.62, -176.06, 45.29, -32.08);
  R.use(0xbcbdb4, { sty: STY.roof }).box(-287.29, 45.2, -122.81, -190.86, 45.94, -31.98);
  for (const [x, z, w, d] of [[-307.74, -102.4, 20.7, 32.5], [-191.2, -122.92, 17.51, 90.96]]) {
    R.use(0xb7bab4, { sty: STY.louvre }).box(x, 43.46, z, x + w, 49.74, z + d);
    metal(R, 0xb7bcb9).box(x - 0.15, 49.69, z - 0.13, x + w + 0.15, 49.95, z + d + 0.13, '');
    if (near) for (let u = x + 0.11; u < x + w - 0.16; u += 2.4) metal(F, 0x949999).box(u, 49.93, z - 0.08, u + 0.086, 50.01, z + d + 0.12);
  }
  rail(R, F, near, [-286.81, -32.17], [-191.28, -32.17], 45.94);
  for (const z of [-85.73, -65.41, -45.11]) ctx.glow(local.w(-144.3, 16.86, z), { cd: 520, tone: 1, reach: 13 });
  ctx.put('West hall', G);
  ctx.put('Curtain wall and tracks', W);
  ctx.put('Fourth Street entrance', H);
  ctx.put('Roof and screens', R);
  if (near) ctx.put('Mullions, lattice and handrails', F, { feature: 0.15 });
}
