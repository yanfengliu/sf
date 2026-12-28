// Howard lobby, meeting rooms and the setback ballroom. The sloping garden at the
// rear climbs nearly five metres from Third to the foot of the open bridge.
import { STY } from '../../../src/world/assets/landmarks/styles.js';
import { DOORS } from './plan.js';
import { ALU, WHITE, RAIL, geo, local, metal, stone, shell, portal, glass, solar, rail } from './fabric.js';
import { canopy } from './canopy.js';

export default function south(ctx, near) {
  const G = geo(ctx), F = geo(ctx), H = geo(ctx), C = geo(ctx), R = geo(ctx);

  stone(G, 0xb6b8b3).box(-26.8, 5.4, 9.5, 134.4, 18.43, 58, 'k');
  stone(G, 0xcacbc6).box(1.3, 5.5, 57.9, 134.4, 18.46, 61.6);
  stone(G, 0x777e7b).box(-26.87, 6.5, 9.34, 134.48, 9.73, 10.1);
  glass(G, [134.4, 9.45], [-26.8, 9.45], 9.7, 18.94, 53, 2);
  for (const [x, y, z] of DOORS.south) {
    const n = 5, w = n * 1.035 + 0.76;
    metal(G, 0x455259).box(x - w, y - 0.42, z, x + w, y + 3.95, 9.61, 'k');
    for (const s of [-1, 1]) glass(G, [x + s * (w + 0.01), s > 0 ? 9.5 : z], [x + s * (w + 0.01), s > 0 ? z : 9.5], y, y + 3.15, 2, 1);
    portal(ctx, G, F, near, x, y, z - 0.06, Math.PI, n, 0.9);
    metal(G, 0x404342).box(x - w - 0.1, y + 3.57, z - 0.12, x + w + 0.1, y + 4.06, 9.51, '');
  }
  for (let i = 0; i <= 18; i++) {
    const x = -26.8 + i * (161.2 / 18);
    metal(G, 0x849396).box(x - 0.115, 9.21, 9.15, x + 0.115, 18.66, 9.51);
    if (near) for (let h = 0; h < 3; h++) metal(F, 0x53636b).box(x - 0.19, 11.95 + h * 2.13, 9.02, x + 0.19, 12.06 + h * 2.13, 9.48);
  }
  // The lower scallops hang on dark forked steel posts. The enclosed bridge
  // clears their fascia, and the white eyebrow above spans ten shorter bays.
  canopy(C, F, near, -29.5, 134.4, 9.6, Math.PI, 18.37, 5.38, 6, 9.72, 0.83, [-29.5, -4.4, 20.4, 47.2, 74, 100.8, 134.4]);
  metal(G, WHITE, 17).box(-29.4, 18.24, 5.69, 134.41, 18.72, 14.65, '');
  for (const [a, b] of [[-29.12, 33.45], [43.58, 134.25]]) rail(H, F, near, [a, 5.74], [b, 5.74], 18.72);
  shell(G).box(-27, 18.72, 11.65, 134.34, 30.79, 58, 'lk');
  shell(G, 0xd3d3c9).box(1.27, 18.5, 57.96, 134.38, 30.82, 61.3);
  glass(G, [134.34, 11.65], [-27, 11.65], 18.72, 30.79, 53, 2, 'mosGallery');
  glass(G, [-27, 11.65], [-27, 58], 18.72, 30.79, 15, 2, 'mosGallery');
  for (const y of [18.85, 24.61, 30.1]) {
    metal(G, 0xd0d3d0, 12).box(-27.36, y - 0.2, 11.26, 134.6, y + 0.15, 11.75, '');
    metal(G, WHITE).box(-27.36, y - 0.2, 11.48, -26.9, y + 0.15, 58.05, '');
  }
  for (let i = 0; i < 54; i++) {
    const x = -27 + i * (161.34 / 53);
    if (x > 33.6 && x < 43.2) continue;
    if (near || !(i % 3)) metal(H, ALU).box(x - 0.089, 18.74, 11.13, x + 0.089, 30.04, 11.74, 'bt');
  }
  canopy(C, F, near, -29.5, 112.55, 12.04, Math.PI, 31.16, 7.6, 10, 18.62, 1.23);
  metal(G, WHITE, 22).box(-29.52, 30.94, 7.7, 134.44, 31.17, 42.2, '');
  metal(G, 0x959e9d).box(-27, 30.71, 42.16, 54.71, 30.98, 57.98);
  glass(G, [134.35, 10.26], [-29.14, 10.26], 31.17, 36.91, 54, 1, 'mosGallery');
  glass(G, [-29.14, 10.26], [-29.14, 42.16], 31.17, 37, 10, 1, 'mosGallery');
  shell(G).box(-29.14, 31.17, 10.26, 134.35, 37.05, 42.16, 'kl');
  shell(G, 0xcacbc6).box(54.53, 30.78, 42.02, 134.51, 37.04, 61.55);
  // Splayed braces beneath the angular band at the top of the setback floor.
  for (let i = 0; i <= 27; i++) {
    const x = -29.17 + i * (163.57 / 27);
    metal(H, 0xd3d6d3).beam(x, 31.07, 9.91, x, 37.01, 6.56, 0.135, 0.23);
    if (near) {
      metal(F, WHITE).beam(x, 36.88, 6.57, x, 36.86, 10.3, 0.10, 0.21);
      metal(F, RAIL).beam(x, 34, 8.25, x, 34, 10.32, 0.06, 0.14);
    }
  }
  metal(G, WHITE, 20).box(-29.4, 36.73, 6.23, 134.58, 37.26, 12.5, '');
  for (let i = 0; i < 27; i++) {
    const x = -29.18 + i * (163.57 / 27);
    shell(G).quad(x, 38.63, 11.78, x + 6.06, 38.63, 11.78, x + 6.06, 37.27, 6.25, x, 37.27, 6.25, 0, 0, 6.06, 5.62);
    if (near) metal(F, 0xd9dad6).beam(x, 37.26, 6.25, x, 38.65, 11.78, 0.07);
  }
  // Four measured levels on the roof. Panel rows stop before the east service plant.
  shell(R, 0xc7c7be).box(-28.4, 36.98, 11.62, 134, 38.64, 42.09);
  shell(R, 0xc7cac4).box(54.72, 36.96, 41.83, 134, 38.65, 61.31);
  solar(R, F, near, -22.8, 13.2, 1.8, 39.9, 38.73, 12);
  solar(R, F, near, 2.5, 14.25, 53.9, 39.8, 39.85, 12);
  for (const [x, z, w, d] of [[59, 13, 14, 8], [56, 28, 18, 4], [77, 22, 11, 18], [94, 14, 7, 28], [107, 19, 11, 7], [78, 46, 20, 12], [113, 34, 16, 24]]) {
    R.use(0xa4abaa, { sty: STY.louvre }).box(x, 38.61, z, x + w, 42.8, z + d);
    metal(R, 0x888f92).box(x - 0.09, 42.78, z - 0.09, x + w + 0.09, 42.97, z + d + 0.09);
    if (near) for (let u = x + 1.7; u < x + w - 1.4; u += 3.52) for (let v = z + 1.57; v < z + d - 1.35; v += 3.67) {
      metal(F, 0x464e50).cyl(u, v, 1.23, 42.96, 43.07, 12);
      metal(F, 0xa6acaa).cyl(u, v, 0.26, 43.05, 43.2, 10);
      for (let j = 0; j < 4; j++) F.beam(u, 43.13, v, u + Math.cos(j * Math.PI / 2) * 1.2, 43.12, v + Math.sin(j * Math.PI / 2) * 1.2, 0.18, 0.04);
    }
  }
  rail(R, F, near, [-26.8, 57.81], [54.36, 57.81], 30.94);
  rail(R, F, near, [-26.8, 42.52], [-26.8, 57.79], 30.94);
  for (let i = 0; i < 6; i++) {
    const x = 10 + i * 22.43;
    G.use(0x657175, { sty: STY.louvre }).box(x - 3.95, 12.03, 61.54, x + 3.95, 18.04, 61.69);
    if (near) for (let j = 0; j < 5; j++) metal(F, ALU).box(x - 3.7 + j * 1.83, 11.95, 61.65, x - 3.54 + j * 1.83, 18.09, 61.82);
  }
  for (const x of [-12, 16, 44, 72, 100]) {
    ctx.flood(local.w(x, 18.32, 5.7), local.w(x, 28.8, 10), { cd: 3200, tone: 1, wide: 0.96 });
    ctx.glow(local.w(x, 16.5, 7.8), { cd: 390, tone: 1, reach: 13 });
  }
  ctx.put('South hall', G);
  ctx.put('Howard Street eaves', C);
  ctx.put('Curtain wall fins', H);
  ctx.put('Ballroom roof', R);
  if (near) ctx.put('Door furniture, ribs and plant', F, { feature: 0.14 });
}
