// Each row starts at the centre of its first stall. The angle in degrees
// runs east through south. Reverse rows where the aisle is on the right.
// Width and depth match the other rows drawn by the yard baker.
const rows = [
  // Macalla. The lower edge already has seven stalls at its change of bearing.
  [4435.45, -1150.21, 22.9, 28, true],
  [4437.43, -1136.40, 22.9, 17],
  [4497.80, -1111.20, 12, 9],
  // Service lot below the new junction. Retain the entrances on the west.
  [4599.50, -1082.10, 0, 16, true],
  [4595.70, -1070.40, 0, 8],
  [4621.80, -1069.80, 0, 7],
  [4641.0, -1080.5, 0, 3, true],
  [4651.4, -1080.5, 0, 5, true],
  [4640.0, -1071.5, 0, 4],
  // Lay-by on the summit loop. Break the nearer row at the bench.
  [4493.9, -1018.9, 14, 10, true],
  [4488.9, -1007.0, .5, 3],
  [4499.3, -1006.9, .5, 2],
  // Two separate levels at Healy Avenue below the bridge.
  [5060.20, -1241.17, -36.7, 18, true],
  [5076.40, -1275.80, -32.5, 7, true],
  // Follow the foot of the bank, across the former walk along Healy.
  [4992.14, -1112.49, 65.25, 16],
  // Upper return of the Northgate lot.
  [4947.00, -1381.00, 83, 3, true],
];

export function islandBays([x0, z0, x1, z1]) {
  const out = [], wide = 2.6, deep = 5;
  for (const [x, z, degrees, n, reverse] of rows) {
    if (x < x0 || x >= x1 || z < z0 || z >= z1) continue;
    const a = degrees * Math.PI / 180 + (reverse ? Math.PI : 0);
    const dx = Math.cos(a), dz = Math.sin(a), u = wide * (reverse ? n - .5 : .5);
    out.push({ x: x - u * dx + 2.5 * dz, z: z - u * dz - 2.5 * dx, dx, dz, n, wide, deep });
  }
  return out;
}

// The aerial shows a continuous aisle between the staggered rows.
// The old inventory placed a small tree and its soil pit in that aisle.
export const macalla = [[4431, -1154], [4469, -1138], [4501, -1126], [4524, -1119],
  [4526, -1103], [4494, -1108], [4470, -1118], [4432, -1134]];

// The aerial is dark under the crown at the far end of the parking aisle.
// The 2023 ground returns continue on one level across this part of the lot.
// Leave room around both trunks and keep the bank beyond the bend.
export const northgate = [[4931.7, -1388], [4947, -1388], [4949, -1374.3], [4955, -1374.3], [4961, -1342],
  [4958.6, -1327.3], [4943, -1328], [4933.3, -1331.2]];
export function atTrunk(x, z) {
  return Math.hypot(x - 4952.44, z + 1335.81) < .89 || Math.hypot(x - 4937.81, z + 1328.56) < 1.05;
}

// The automatic row on Healy sits on the wooded bank. Three stalls at
// Northgate continued up a steep return beyond the last parking aisle.
export function keepIslandRow({ x, z, dx, dz, wide, deep }) {
  const first = x + (dx * wide - dz * deep) / 2, second = z + (dz * wide + dx * deep) / 2;
  return Math.hypot(first - 4987.32, second + 1110.30) > .25 &&
    Math.hypot(first - 4942.3, second + 1326.0) > .25;
}
