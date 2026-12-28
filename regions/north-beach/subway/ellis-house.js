import { Kit, MAT } from '../../../src/world/buildings/kit.js';
import { service } from './ellis-roof.js';
import { clear, lower, recess, shop, whole, world } from './ellis-plan.js';

// Tall glazed bays separated by grey stone piers. Lower panels stand
// proud of the wall, above a dark metal sill. Higher panels lie flat.
function trim(K, F, bays, cap) {
  const edge = (a, b, h, y, d, e) => F.box(a, b, K.y(h), K.y(y), d, e);
  const L = F.L, pitch = L / bays;
  K.pen(MAT.METAL, '717979', 3);
  edge(0, L, 18.247, 18.394, 0, 0.162);
  K.pen(MAT.TRIM, 'D8D7D1', 0);
  edge(0, L, 16.862, 18.254, 0, 0.085);
  edge(0, L, 22.02, cap - 0.24, 0, 0.071);
  for (let i = 0; i <= bays; i++) {
    const mid = i * pitch, a = Math.max(0, mid - 0.267), b = Math.min(L, mid + 0.267);
    K.pen(MAT.CONCRETE, 'A9A699');
    edge(a, b, 16.84, cap - 0.307, 0, 0.227);
    if (!K.lod) {
      K.pen(MAT.TRIM, '888777');
      for (let h = 17.52; h < cap - 0.307; h += 1.14) edge(a, b, h - 0.006, h + 0.006, 0.219, 0.233);
    }
    if (i === bays || K.lod) continue;
    const x = mid + 0.28, z = mid + pitch - 0.28;
    for (let j = 0; j < 4; j++) {
      const a = x + j * (z - x) / 4 + 0.008, b = x + (j + 1) * (z - x) / 4 - 0.008;
      K.pen(MAT.TRIM, (i + j) % 3 ? 'DFDFDC' : 'D9D9D7', 1);
      for (let t = 0; t < 5; t++) {
        const h = 16.868 + t * 0.272;
        edge(a, b, h, h + 0.254, 0.067, t < 3 ? 0.157 : 0.115);
      }
      for (let t = 0; t < 2; t++) edge(a, b, 22.026 + t * 1.021, 23.032 + t * 1.021, 0.064, 0.092);
    }
  }
  K.pen(MAT.METAL, '818688', 4);
  edge(0, L, cap - 0.32, cap + 0.012, 0.02, 0.183);
  edge(0, L, 16.77, 16.865, 0.005, 0.09);
}

// The building axes differ a little from the axes of the plaza. Keep the
// measured corners and the planning model on the same street line.
export function ellisHouse(r, lod) {
  const c = Math.cos(r.a), s = Math.sin(r.a);
  const at = ([u, v]) => {
    const [x, z] = world(u, v), a = x - r.o[0], b = z - r.o[1];
    return [a * c - b * s, b * c + a * s];
  };
  const K = new Kit(r, lod, 'B4B2AC', '929698');
  const feet = lower.map(at), roof = whole.map(at);
  const bottom = 11.97, cap = 24.42;
  const panels = { col: '858A8B', mat: MAT.TRIM };
  const shopfront = (unit, a, b, center, height) => {
    const face = {
      fam: 'steel', two: 1, rec: unit === 0 ? 0.595 : 0, step: 0, splay: 0, trans: 1, open: 0, shut: 0, cover: unit === 3 ? 4 : 0, door: 0.5,
      frame: '747571', sign: 'none', awning: '', blade: '', goods: 0, papers: 0, neon: 0,
    };
    // Two equal reveals about each door. Keep the door in the existing
    // place even where the front is wider to one side than the other.
    const w = b - a, p = Math.min(0.16, w * 0.08);
    face.door = (center - a - p) / (w - 2 * p);
    return K.shop(a, b, 16.74, { unit, trade: undefined, year: 1973, floor: K.y(height), look: face });
  };
  for (let i = 0; i < feet.length; i++) {
    const a = feet[i], b = feet[(i + 1) % feet.length], shop = [];
    if (i === 2) shop.push(shopfront(0, 0.46, 10.8, 5.275, 13.29));
    if (i === 6) {
      // A separate steel doorway into the corner office. In the plan it
      // opens directly into the lobby beside the sunken public passage.
      shop.push(K.door(0.47, 2.27, 12.82, 16.45, { col: '515C5D', depth: 0.12, n: 2, kind: 2, spring: 15.14 }));
    }
    if (i === 7) {
      shop.push(shopfront(2, 1.49, 10.01, 6.82, 12.75));
      shop.push(shopfront(3, 10.01, 16.38, 13.171, 12.79));
      shop.push(shopfront(4, 16.38, 23.01, 19.541, 12.83));
    }
    const F = K.wall(a, b, bottom, clear, shop, { low: i === 2 ? 13.06 : 12.68, mat: MAT.TRIM, col: 'AAA79E' });
    if (i === 6) {
      const face = (x, u, y, h, d) => F.box(x, u, K.y(y), K.y(h), 0, d);
      K.pen(MAT.METAL, '616666', 1);
      for (const x of [0.392, 2.27]) face(x, x + 0.078, 12.781, 16.531, 0.031);
      face(0.392, 2.348, 15.12, 15.197, 0.036);
      face(0.392, 2.348, 16.455, 16.533, 0.036);
      // Carry the folded metal fronts and the pulls with each leaf.
      // Keep the outer face ahead of the inside lining and its hardware.
      for (let j = 0; j < 2; j++) K.g.moves(() => {
        const a = 0.473 + j * 0.9, bar = j ? a + 0.122 : a + 0.772;
        const plate = (s, t, y, h, d, e) => F.box(s, t, K.y(y), K.y(h), d, e);
        K.pen(MAT.METAL, '56615F', 3);
        plate(a, a + 0.894, 12.824, 15.135, -0.113, -0.048);
        if (K.lod) return;
        K.pen(MAT.METAL, '89908D', 1);
        plate(a + 0.342, a + 0.552, 13.697, 14.934, -0.05, -0.038);
        plate(a + 0.005, a + 0.889, 12.835, 13.009, -0.05, -0.043);
        K.pen(MAT.DARK, '243032');
        plate(a + 0.36, a + 0.534, 13.715, 14.916, -0.039, -0.036);
        K.pen(MAT.METAL, 'BBBDB5', 5);
        for (const h of [13.827, 14.224]) plate(bar - 0.019, bar + 0.019, h, h + 0.032, -0.049, 0);
        plate(bar - 0.016, bar + 0.016, 13.766, 14.323, -0.012, 0.01);
      }, j);
      if (!K.lod) {
        K.pen(MAT.METAL, '767875', 3);
        face(0.455, 2.285, 12.774, 12.822, 0.045);
        K.pen(MAT.METAL, '7D7F78', 1);
        face(2.484, 2.681, 13.83, 14.152, 0.064);
        K.pen(MAT.DARK, '262F2E');
        for (let k = 0; k < 4; k++) face(2.501, 2.66, 13.904 + k * 0.053, 13.92 + k * 0.053, 0.066);
      }
    }
    if (i === 6 || i === 7) {
      K.pen(MAT.CONCRETE, 'A9A699');
      const x = i === 6 ? F.L - 0.32 : 0;
      F.box(x, x + 0.32, K.y(12.679), K.y(clear), 0, 0.207);
    }
  }
  K.ceiling(recess.map(at), clear, '969895');
  for (let i = 0; i < 4; i++) {
    const a = roof[i], b = roof[(i + 1) % roof.length], openings = [];
    if (i >= 2) {
      const n = i === 2 ? 4 : 5, pitch = Math.hypot(b[0] - a[0], b[1] - a[1]) / n;
      for (let j = 0; j < n; j++) openings.push(K.win(j * pitch + 0.32, (j + 1) * pitch - 0.32, 18.445, 21.95,
        { n: 2, cover: 0, depth: 0.224, trim: 0.035, sashCol: '464C4A', trimCol: '747977' }));
    }
    const F = K.wall(a, b, clear, cap, openings, panels);
    if (i >= 2) trim(K, F, i === 2 ? 4 : 5, cap);
  }
  service(K, at, roof, cap);
  return K.done();
}
export const corner = {
  at: shop, build: ellisHouse, set: { year: 1973, shop: 1, keepLevels: true, gh: 5.22, fh: 5.57 },
  record: { up: [], fl: 2, top: 13.3 },
};
