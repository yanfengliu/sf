// The Palace of Fine Arts after dark: what its floodlights throw on the stone, worked out corner by corner in lux and drawn as a glow, the same in both versions and without a lamp for the engine. Read off three photographs taken at night (notes.md): the attic brightest, from lamps on the great cornice; the vaults of the arches from lamps on their imposts; the columns from below, brightest where they face the lamps between them; lamps behind the attic at the foot of the dome; the terraces dark.
const { exp, max, min, sin, cos, hypot, atan2, floor } = Math, A = 99.45 * Math.PI / 180, CA = cos(A), SA = sin(A), OX = -2541.88, OZ = -142.31, A4 = Math.PI / 4;
// The shader draws the third power: 35 of 255 is a wall under 54 lux.
// The lux below are the ones a camera sees on a tripod; DIM brings them to what the eye finds there beside the street lamps, so that the stone stays amber.
const DIM = 0.36, code = lux => Math.round(9.26 * Math.cbrt(max(0, lux * DIM)));

// f(x, y, z, nx, ny, nz) gives lux in the palace's own axes (x north, z to the lagoon). Whatever glows already (vaults, ceiling) is only dimmed; grooves and corners get less.
export function floodlit(G, f) {
  if (!G) return; for (let i = 0; i < G.n; i++) {
    const own = G.S[i] >>> 24; if (own) { G.S[i] = ((G.S[i] & 0xffffff) | (Math.round(own * 0.76) << 24)) >>> 0; continue; } const X = G.P[i * 3] - OX, Z = G.P[i * 3 + 2] - OZ, N = G.N[i], a = (N << 24 >> 24) / 127, b = (N << 16 >> 24) / 127, c = (N << 8 >> 24) / 127, v = code(f(X * CA - Z * SA, G.P[i * 3 + 1], X * SA + Z * CA, a * CA - c * SA, b, a * SA + c * CA) * (0.25 + 0.75 * min(1, (N >>> 24) / 127))); if (v > 3) G.S[i] = ((G.S[i] & 0xffffff) | (min(60, v) << 24)) >>> 0;
  }
}
// By day: how much of the sky and of the bright ground a corner under the dome still sees; the engine takes the rest off its even light. From the open air (the outer face of the arches, 20.1 m from the middle) inwards it gets darker, and up to the ceiling once more. Read off photographs taken from the lagoon: the ceiling is a dozen times darker than stone in the sun.
export function indoors(G) {
  if (!G) return; for (let i = 0; i < G.n; i++) { const y = G.P[i * 3 + 1], r = hypot(G.P[i * 3] - OX, G.P[i * 3 + 2] - OZ); if (r > 20.1 || y > 40.6) continue; const t = min(1, max(0, (r - 15) / 5.1)), h = min(1, max(0, (y - 6) / 20)), deep = 0.62 - 0.4 * h * h * (3 - 2 * h), k = deep + (1 - deep) * t * t * (3 - 2 * t); G.N[i] = ((G.N[i] & 0xffffff) | (Math.round((G.N[i] >>> 24) * k) << 24)) >>> 0; }
}
// One lamp at [lx, ly, lz] that shines upwards: lux on what faces it at its foot; tall and wide: metres in which that falls to half.
function lamp(x, y, z, nx, ny, nz, lx, ly, lz, lux, tall, wide) { const h = y - ly; if (h < -0.8) return 0; const dx = lx - x, dz = lz - z, q = hypot(dx, dz) + 1e-3, a = min(atan2(max(h, 0), q), 1.05), face = (nx * dx + nz * dz) / q * cos(a) - ny * sin(a); return face <= 0 ? 0 : lux * face / (1 + (h / tall) ** 2) / (1 + (q / wide) ** 2); }

// The rotunda: r is the distance from its middle, o how far a face looks outward.
export function rotunda(x, y, z, nx, ny, nz) {
  const r = hypot(x, z), o = r > 0.01 ? (nx * x + nz * z) / r : 0;
  if (y > 38.05 && r < 20.6) return 2.5 + lamp(-r, y, 0, -o, ny, 0, -21.4, 39.4, 0, 105, 3.6, 5); // roll, drum and the foot of the dome
  if (y > 31.02 && r > 18.6) return 5 + lamp(-r, y, 0, -o, ny, 0, -max(r + 1.6, 23.6), 30.9, 0, 118, 6.5, 6) + 14 * max(0, o); // attic
  const t = (floor(atan2(x, z) / A4) + 0.5) * A4, c = cos(t), s = sin(t), X = x * c - z * s, m = X < 0 ? -1 : 1, px = X * m, pz = x * s + z * c, qx = (nx * c - nz * s) * m, qz = nx * s + nz * c; // a pier's own axes, folded in its middle
  if (r < 17.4 || (r < 20.6 && o < 0.35 && pz < 20.8)) return y < 22 ? (3 + 17 * exp(-(y - 2.8) / 5.5)) * (0.55 + 0.45 * Math.abs(o)) : 3; // jambs and inner columns, seen against the light
  if (y < 7.6) return 1.5; const front = 15 * max(0, qz * 0.8 - ny * 0.5);
  return 2 + front + lamp(px, y, pz, qx, ny, qz, 0, 8.6, 24.2, 95, 7.5, 3.2) + lamp(px, y, pz, qx, ny, qz, 4.3, 8.6, 23.9, 95, 7.5, 3.2);
}
// The arms: lamps in the ground on the lagoon's side between the columns, weaker ones on the side of the path. [x, z, strength]
const IN = (a, b, d) => { const x = (a[0] + b[0]) / 2, z = (a[1] + b[1]) / 2, l = hypot(x, 62 - z); return [x - x / l * d, z + (62 - z) / l * d, d > 0 ? 1 : 0.45]; };
const LINE = [[31.19, -28.92], [34.38, -28.05], [39.05, -25.84], [43.58, -23.69], [47.99, -21.25], [50.87, -19.62], [53.68, -17.86], [57.77, -14.81], [61.69, -11.69], [65.45, -8.38], [67.93, -6.07], [70.15, -3.87], [73.16, 0.4], [75.74, 4.7], [77.8, 9.66]];
const LAMPS = [...LINE.slice(1).map((p, i) => IN(LINE[i], p, 1.9)), ...LINE.slice(1).map((p, i) => IN(LINE[i], p, -1.9)), ...[0, 5, 10].flatMap(i => [IN(LINE[i], LINE[i], 4.4), IN(LINE[i], LINE[i], -4.4)]), [72.3, 15.7, 1], [72.3, 28.4, 1], [79.3, 35.2, 1], [104.4, 8.5, 0.8], [112, 15.7, 0.8], [112, 28.5, 0.8], [104.4, 36.2, 0.8], [83.6, 18.4, 0.8], [84, 27.4, 0.8], [100.4, 18, 0.8], [99.8, 27.8, 0.8], [89.9, 28.1, 0.8], [94.1, 28.3, 0.8], [80, 22, 0.8]];
const CELLS = new Map(), around = (x, z) => { const i = floor(x / 4), j = floor(z / 4), k = i * 1000 + j; let L = CELLS.get(k); if (!L) CELLS.set(k, L = LAMPS.filter(([lx, lz]) => hypot(lx - (i + 0.5) * 4, lz - (j + 0.5) * 4) < 10)); return L; };
export function arm(x, y, z, nx, ny, nz) { let e = 2.5; for (const [lx, lz, k] of around(x, z)) e += lamp(x, y, z, nx, ny, nz, lx, 2.9, lz, 88 * k, 8, 3); return e; }
