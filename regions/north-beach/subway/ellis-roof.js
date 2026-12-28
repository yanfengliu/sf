import { MAT } from '../../../src/world/buildings/kit.js';

// A tilted circular rooflight. The 2023 points rise about 15 cm per
// metre to the south, with a uniform height on each east-west chord.
function rooflight(K, at) {
  const [cx, cz] = at([-8.197, -9.772]), r = 5.055;
  const plane = z => K.y(25.21) - 0.155 * (z - cz);
  const side = K.lod === 2 ? 12 : K.lod ? 24 : 52;
  const p = i => {
    const a = i * Math.PI * 2 / side, z = cz + r * Math.sin(a);
    return [cx + r * Math.cos(a), plane(z), z];
  };
  const sill = ([x, , z]) => [x, K.y(23.755), z];
  K.pen(MAT.METAL, 'ABAFB0', 3);
  for (let i = 0; i < side; i++) {
    const a = p(i), b = p(i + 1), t = (i + 0.5) * Math.PI * 2 / side;
    K.g.poly([a, b, sill(b), sill(a)], [Math.cos(t), 0, Math.sin(t)]);
    if (!K.lod) {
      K.bar(a, b, 0.052);
      if (i % 2 === 0) K.bar(a, sill(a), 0.021);
    }
  }
  K.pen(MAT.PANE, '758890', 8);
  const up = [0, 0.9882, 0.1532];
  for (let i = 0; i < side; i++) K.g.poly([[cx, plane(cz), cz], p(i), p(i + 1)], up);
  if (K.lod > 1) return;
  K.pen(MAT.METAL, 'BEC2BD', 4);
  for (let i = -5; i <= 5; i++) {
    const v = i * 0.862, d = Math.sqrt(r * r - v * v) - 0.026;
    K.bar([cx - d, plane(cz + v) + 0.019, cz + v], [cx + d, plane(cz + v) + 0.019, cz + v], 0.033);
    if (!K.lod || !(i % 2)) K.bar([cx + v, plane(cz - d) + 0.017, cz - d], [cx + v, plane(cz + d) + 0.017, cz + d], 0.026);
  }
}

export function service(K, at, roof, cap) {
  const rim = [...roof, roof[0]];
  K.flat(roof, 23.83, 1, 'B4B6B1');
  K.parapet(rim, 23.83, cap - 23.83, { col: '919795', mat: MAT.TRIM });
  K.coping(rim, cap, 0.226, 0.062, '777D80', 0.14);
  rooflight(K, at);
  for (const [u, v, width, depth, height] of [
    [-9.18, -0.93, 3.25, 1.68, 25.16], [-6.24, -1.04, 1.96, 2.95, 25.88],
    [-14.98, -3.23, 3.7, 0.79, 25.06], [-18.11, -7.61, 1.7, 2.55, 24.99],
    [-22.42, -6.83, 2.06, 1.4, 24.72],
  ]) {
    const [x, z] = at([u, v]), a = x - width / 2, b = z - depth / 2, c = x + width / 2, d = z + depth / 2;
    K.box(a, b, c, d, 23.81, height, MAT.METAL, 'BBBAB6');
    if (K.lod) continue;
    K.box(a - 0.027, b - 0.027, c + 0.027, d + 0.027, height - 0.062, height + 0.018, MAT.METAL, '9C9C99');
    K.box(a + 0.09, b + 0.08, c - 0.09, d - 0.08, height, height + 0.033, MAT.DARK, '535659');
    for (let t = a + 0.098; t < c - 0.086; t += 0.115) K.pipe([t, height + 0.054, b + 0.053], [t, height + 0.054, d - 0.053], 0.013, 'A1A2A0', 4);
  }
}
