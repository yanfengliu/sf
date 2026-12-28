// Two quite different crossings. At Third the enclosed gallery tapers at midspan.
// Towards Fourth a garden walk bends from the terrace to an inclined run beside South.
import { STY } from '../../../src/world/assets/landmarks/styles.js';
import { ALU, DARK, WHITE, RAIL, metal, glass, local, post } from './fabric.js';

const length = 44.7, front = -32.8, mid = 38.54;
const zAt = t => front + length * t;
const span = t => 3.73 + 1.16 * (2 * t - 1) ** 2;
const roof = t => 24.93 + 0.42 * Math.sin(t * Math.PI);
const wall = t => roof(t) - 0.4;
const bands = [0xe6935d, 0xbc4447, 0xcd5e83, 0xd9a853, 0x84ac78, 0x42aab4, 0x4d78bd, 0x49528e, 0x787fb9, 0x64babb, 0xb4c67a, 0xe4a366];

export function gallery(ctx, G, F, near) {
  const n = 12;
  for (let i = 0; i < n; i++) {
    const a = i / n, b = (i + 1) / n, z = zAt(a), w = zAt(b);
    // Steel box girder below the floor. The outer faces are pitched inwards.
    metal(G, 0x434b4e).quad(mid - span(a) + 0.5, 18.66, z, mid + span(a) - 0.5, 18.66, z,
      mid + span(b) - 0.5, 18.66, w, mid - span(b) + 0.5, 18.66, w);
    metal(G, 0xd8d8ce).quad(mid - span(b), roof(b), w, mid + span(b), roof(b), w,
      mid + span(a), roof(a), z, mid - span(a), roof(a), z);
    for (const s of [-1, 1]) {
      const t = s < 0 ? a : b, u = s < 0 ? b : a, x = mid + s * span(t), X = mid + s * span(u), v = zAt(t), V = zAt(u);
      metal(G, 0x767f83).quad(x - 0.5 * s, 18.66, v, X - 0.5 * s, 18.66, V, X, 19.41, V, x, 19.41, v);
      metal(G, WHITE, 19).quad(x, wall(t), v, X, wall(u), V, X, roof(u), V, x, roof(t), v);
      glass(G, [x, v], [X, V], 19.4, Math.max(wall(u), wall(t)) + 0.015, 2, 1, 'mosGallery');
      metal(G, ALU, 17).beam(x, 19.44, v, X, 19.44, V, 0.12, 0.17);
      const p = mid + s * (span(a) + 0.09), q = mid + s * (span(b) + 0.09);
      metal(G, 0xa2a8a8, 12).beam(p, i % 2 ? wall(a) : 19.41, z, q, i % 2 ? 19.41 : wall(b), w, 0.19, 0.24);
      metal(G, WHITE).box(p - 0.076, 19.4, z - 0.082, p + 0.076, wall(a), z + 0.082, 'bt');
      // Coloured vertical sun fins. Their rhythm and palette are our own.
      const count = 12;
      for (let j = 0; j < count; j++) {
        const k = (i + (j + 0.5) / count) / n;
        const color = bands[(i + (s > 0 ? 2 : 0) + (j === count - 1 ? 1 : 0)) % bands.length];
        const X = mid + s * (span(k) + 0.25), Z = zAt(k);
        const d = 0.081, p = X - 0.13 * s, q = X + 0.13 * s;
        metal(G, color, 64).quad(p, 19.58, Z + d * s, q, 19.58, Z - d * s, q, wall(k) - 0.08, Z - d * s, p, wall(k) - 0.08, Z + d * s);
        G.quad(q, 19.58, Z - d * s, p, 19.58, Z + d * s, p, wall(k) - 0.08, Z + d * s, q, wall(k) - 0.08, Z - d * s);
        // A folded nose catches the light even looking straight down the blade.
        const face = Z - d * s;
        G.quad(q, 19.58, face + 0.018 * s, q, 19.58, face - 0.018 * s, q, wall(k) - 0.08, face - 0.018 * s, q, wall(k) - 0.08, face + 0.018 * s);
      }
      if (near) {
        metal(F, DARK).beam(p, 21.93, z, q, 21.93, w, 0.15, 0.06);
        for (const h of [20.3, 22.75, 24.15]) metal(F, ALU).beam(p, h, z, q, h, w, 0.32, 0.03);
      }
    }
    metal(G, 0x363d40).beam(mid - span(a) + 0.62, 18.55, z, mid + span(a) - 0.62, 18.55, z, 0.16, 0.22);
  }
  for (const s of [-1, 1]) metal(G, 0x303b3d).box(mid + s * 2.15 - 0.28, 18.07, front, mid + s * 2.15 + 0.28, 18.66, zAt(1), '');
  for (const z of [-22.2, 1.7]) {
    for (const s of [-1, 1]) {
      const x = mid + 2.14 * s;
      post(metal(G, 0x637077), x, z, 8.77, 18.63, 0.32, near);
      if (near) {
        metal(F, 0x4b5658).cyl(x, z, 0.45, 9.25, 9.83, 20);
        for (const y of [10, 17.6]) F.cyl(x, z, 0.35, y, y + 0.17, 20);
      }
    }
    ctx.glow(local.w(mid, 17.8, z), { cd: 530, tone: 1, reach: 14 });
  }
}

const path = [[-47.3, -46, 16.89], [-47.3, -22, 16.88], [-46.8, -18, 16.9], [-39.4, 1.1, 16.86], [-35.8, 10, 16.4], [-35, 14.2, 16.2], [-35, 25, 15.89], [-35, 46.5, 14.78]];
export function promenade(G, F, near) {
  for (let i = 0; i < path.length - 1; i++) {
    const [x, z, y] = path[i], [u, v, h] = path[i + 1], width = 4.13;
    G.use(0xb5ae9f, { sty: STY.concrete }).quad(u - width, h, v, u + width, h, v, x + width, y, z, x - width, y, z);
    metal(G, 0x859295).quad(x - width, y - 0.65, z, x + width, y - 0.65, z, u + width, h - 0.65, v, u - width, h - 0.65, v);
    for (const s of [-1, 1]) {
      const a = x + width * s, b = u + width * s;
      metal(G, 0xbcbdb7).beam(a, y - 0.31, z, b, h - 0.31, v, 0.28, 0.77, 0, 1, 0, true);
      metal(G, DARK).beam(a, y + 1.13, z, b, h + 1.13, v, 0.105);
      metal(G, RAIL).beam(x + 1.69 * s, y - 0.77, z, u + 1.69 * s, h - 0.77, v, 0.24, 0.41);
      const count = Math.ceil(Math.hypot(v - z, u - x) / (near ? 1.6 : 4));
      for (let j = 0; j < count; j++) {
        const t = j / count;
        metal(G, RAIL).cbox(a + (b - a) * t, y + (h - y) * t + 0.57, z + (v - z) * t, 0.068, 1.14, 0.078, 'bt');
      }
      if (near) for (let j = 1; j <= 8; j++) metal(F, ALU).beam(a, y + j * 0.122, z, b, h + j * 0.122, v, 0.021);
    }
  }
  for (const i of [0, 1, 3, 5, 6]) {
    const [x, z, y] = path[i];
    metal(G, 0x849193).cyl(x, z, 0.5, 8.76, y - 0.85, near ? 16 : 8);
    G.beam(x - 3.1, y - 1.06, z, x + 3.1, y - 1.06, z, 0.63, 0.45, 0, 1, 0, true);
  }
  metal(G, 0xb8bdba).box(-43, 16.22, -48.1, -25.4, 16.9, -44.4, '');
}
