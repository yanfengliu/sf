// The upper garden is already on the map (regions/squares/yerba.plan.js).
// Only the street hall and the skylights standing above the garden belong here.
import { STY } from '../../../src/world/assets/landmarks/styles.js';
import { DOORS } from './plan.js';
import { ALU, WHITE, RAIL, geo, local, metal, shell, stone, glass, portal, rail } from './fabric.js';
import { canopy } from './canopy.js';
import { gallery, promenade } from './crossings.js';

function lantern(G, F, near, x0, x1) {
  // A quarter of a shallow barrel. Stations from a north-south cut through the scan.
  const n = near ? 15 : 5, p = t => [-45.3 + 11.13 * t, 21.31 + 2.92 * Math.sqrt(Math.max(0, 1 - t * t))];
  for (let i = 0; i < n; i++) {
    const [z, y] = p(i / n), [v, h] = p((i + 1) / n);
    G.use(0x758e99, { sty: STY.glass, rough: 0.28 }).quad(x0, h, v, x1, h, v, x1, y, z, x0, y, z);
    for (const x of [x0, x1]) {
      if (x === x0) metal(G, WHITE).quad(x, 20.55, z, x, 20.55, v, x, h, v, x, y, z);
      else metal(G, WHITE).quad(x, 20.55, v, x, 20.55, z, x, y, z, x, h, v);
      if (near) metal(F, ALU).beam(x, y, z, x, h, v, 0.14, 0.13);
    }
    if (near) {
      for (let j = 1; j < 9; j++) {
        const x = x0 + (x1 - x0) * (j / 9);
        metal(F, WHITE).beam(x, y, z, x, h, v, 0.062, 0.071);
      }
      if (!(i % 3)) metal(F, RAIL).beam(x0, y, z, x1, y, z, 0.063);
    }
  }
  glass(G, [x1, -45.3], [x0, -45.3], 20.4, 24.23, 6, 1, 'mosGallery');
  metal(G, WHITE).box(x0, 20.2, -34.22, x1, 21.41, -33.84);
}

export default function north(ctx, near) {
  const G = geo(ctx), F = geo(ctx), B = geo(ctx), C = geo(ctx);
  stone(G, 0x9d9e93).box(-26.1, 8.2, -48, 46.8, 9.95, -32.8);
  shell(G, 0x96a2a3).box(-26.1, 9.94, -48, 46.8, 17.37, -32.8, 'f');
  glass(G, [-26.1, -32.8], [46.8, -32.8], 9.93, 17.5, 24, 2);
  for (let i = 0; i <= 12; i++) metal(G, ALU).box(-26.21 + i * 6.075, 9.35, -32.9, -26.01 + i * 6.075, 17.52, -32.49);
  // Upper terrace, all-glass garden loggia, and the two curved skylights above it.
  metal(G, WHITE, 15).box(-26.25, 17.34, -48.25, 46.96, 17.86, -32.58, '');
  for (const x of [-26.01, 29.01]) {
    glass(G, [x, -34.02], [x + 17.65, -34.02], 17.83, 20.8, 6, 1);
    shell(G, 0x99a8a7).box(x, 17.84, -45.43, x + 17.65, 20.73, -34.04, 'f');
    lantern(G, F, near, x, x + 17.65);
  }
  rail(G, F, near, [-8.1, -33.12], [28.72, -33.12], 17.86);
  metal(G, WHITE, 12).box(-39.6, 20.67, -49.48, 70.63, 21.22, -45.3, '');
  // Across the lane on the Third Street side, the garden roof ends but the
  // covered walk continues. Leave the public way at street level underneath.
  metal(G, 0xb3b4ac).box(58.82, 15.71, -50.56, 70.42, 16.17, -45.74, '');
  // A sloping plate meets the roof garden. The paving of the terrace covers
  // it on the landward side, with a straight underside above the stairs.
  metal(G, 0xb3b4ac).box(48.69, 15.68, -50.55, 58.86, 16.11, -45.75, '');
  G.quad(48.69, 16.67, -45.75, 58.82, 16.14, -45.75, 58.82, 16.14, -50.55, 48.69, 16.67, -50.55);
  for (const z of [-50.55, -45.75]) {
    const a = [48.69, 16.67, z], b = [58.82, 16.14, z];
    const [p, q] = z < -48 ? [b, a] : [a, b];
    G.quad(p[0], 16.11, z, q[0], 16.11, z, ...q, ...p);
  }
  for (const z of [-50.43, -45.88]) {
    rail(G, F, near, [58.94, z], [70.31, z], 16.17);
    metal(G, RAIL).box(58.85, 15.42, z - 0.14, 70.35, 15.73, z + 0.14, '');
  }
  if (near) for (let i = 0; i < 6; i++) {
    const x = 59.61 + 1.92 * i;
    metal(F, RAIL).box(x, 15.51, -50.43, x + 0.13, 15.81, -45.88, '');
  }
  for (let i = 0; i <= 11; i++) metal(G, ALU).cyl(-39.27 + i * 9.9, -47.25, 0.155, 16.05, 20.88, near ? 12 : 6, false);
  if (near) for (let i = 0; i < 74; i++) metal(F, ALU).box(-39.27 + i * 1.49, 21.17, -49.42, -39.2 + i * 1.49, 21.32, -45.39);
  // Portal wall flanked by glazing. The two vestibules share the soffit.
  metal(G, 0x777b7a).box(-6.7, 8.88, -32.92, 33.4, 9.96, -29.71);
  metal(G, 0x657379).box(-6.7, 9.91, -32.91, 33.4, 18.05, -29.71, 'f');
  glass(G, [-6.7, -29.7], [33.4, -29.7], 9.85, 18.08, 13, 2);
  for (const [x, y, z] of DOORS.north) portal(ctx, G, F, near, x, y, z, 0, 3, 1.45);
  metal(G, WHITE).box(-6.9, 17.51, -33.11, 33.61, 18.17, -30.22, '');
  canopy(G, F, near, -6.7, 33.4, -29.95, 0, 18.46, 5.45, 3, 9.87, 1.12);
  for (const x of [-3, 10.55, 24]) ctx.glow(local.w(x, 15.34, -27.4), { cd: 390, reach: 11, tone: 1 });
  // The two-storey bridge landing at Third has a solid service core to the east.
  shell(G).box(46.8, 8.71, -39.86, 54.2, 25.76, -25.8);
  shell(G).box(54.18, 8.7, -33.83, 60.11, 25.72, -25.8);
  glass(G, [47.15, -25.78], [54.5, -25.78], 9.92, 24.8, 3, 3, 'mosGallery');
  glass(G, [60.13, -26.1], [60.13, -33.57], 10, 20.92, 3, 2, 'mosGallery');
  shell(G).box(33.11, 24.74, -39.82, 47.16, 25.86, -32.58, '');
  glass(G, [33.2, -32.54], [47.13, -32.54], 17.54, 24.76, 4, 1, 'mosGallery');
  metal(G, WHITE).box(33.11, 18.13, -33.21, 47.2, 19.28, -32.44, '');
  gallery(ctx, B, F, near);
  promenade(C, F, near);
  ctx.put('North lobby and terrace', G);
  ctx.put('Enclosed gallery', B);
  ctx.put('Garden bridge', C);
  if (near) ctx.put('Soffit joints, lanterns and handrails', F, { feature: 0.12 });
}
