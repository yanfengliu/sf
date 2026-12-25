// The lower Filbert Steps at Sansome Street: what the ground (ground.js) and the stairs themselves (filbert.js) both have to know. Plain numbers, no building code.
// Measured in the laser scan of 2023 (107 points a square metre). Frame: x east along Filbert Street, z south, heights above the sea; the street runs 9.56 degrees off the compass.
export const AT = [1420, -72], TURN = 0.1668;
const C = Math.cos(TURN), S = Math.sin(TURN), { min, max, floor } = Math;
export const world = (x, z) => [+(AT[0] + x * C + z * S).toFixed(3), +(AT[1] - x * S + z * C).toFixed(3)];

// The long flight climbs aslant. s: metres up along its axis, d: metres to its right, which is east.
export const UP = [-0.47379, -0.88064];
export const aslant = (s, d = 0) => [-4.69 + s * UP[0] - d * UP[1], -0.10 + s * UP[1] + d * UP[0]];
const along = (x, z) => { const a = x + 4.69, b = z + 0.10; return [a * UP[0] + b * UP[1], -a * UP[1] + b * UP[0]]; };

// at: the middle of the first riser; to: the way up; n equal risers between foot and head; tread: from nose to nose.
export const FLIGHTS = {
  a: { at: [6.725, -0.40], to: [0, -1], n: 9, tread: 0.30, foot: 6.09, head: 7.63, wide: 1.25 },
  b: { at: [5.235, -2.95], to: [0, 1], n: 14, tread: 0.28, foot: 7.63, head: 10.03, wide: 1.27 },
  c1: { at: [4.575, 2.10], to: [-1, 0], n: 8, tread: 0.25, foot: 10.03, head: 11.59, wide: 0.95 },
  c2: { at: [1.675, 2.10], to: [-1, 0], n: 19, tread: 0.25, foot: 11.59, head: 15.22, wide: 0.95 },
  d1: { at: aslant(-1.731, -0.025), to: UP, n: 19, tread: 0.258, foot: 15.22, head: 18.86, wide: 0.97 },
  d2: { at: aslant(4.264, -0.025), to: UP, n: 19, tread: 0.264, foot: 18.86, head: 22.50, wide: 0.97 },
  // the old wooden stairs that go on from the top landing
  w1: { at: [-9.85, -8.72], to: [-1, 0], n: 8, tread: 0.30, foot: 22.50, head: 24.0, wide: 0.92 },
  w2: { at: [-12.89, -8.95], to: [-1, 0], n: 22, tread: 0.2864, foot: 24.0, head: 28.0, wide: 1.1 },
};
// The landings, seen from above.
export const LANDINGS = {
  mid: { y: 11.59, ring: [[2.86, 1.62], [1.64, 1.62], [1.64, 2.58], [2.86, 2.58]] },
  turn: { y: 15.22, ring: [[-2.79, 1.62], [-3.41, 1.16], [-4.33, 1.64], [-4.5, 1.76], [-4.5, 2.76], [-2.79, 2.76]] },
  half: { y: 18.86, ring: [aslant(2.89, 0.46), aslant(4.31, 0.46), aslant(4.31, -0.56), aslant(2.89, -0.56)] },
  top: { y: 22.50, ring: [aslant(8.98, 0.46), [-8.66, -9.27], [-10.0, -9.27], [-10.0, -8.17], aslant(8.98, -0.56)] },
  side: { y: 23.55, ring: [[-9.0, -8.08], [-11.2, -8.08], [-11.2, -6.0], [-9.0, -6.0]] },
};
export const ROUND = { at: [6.0, -2.85], inner: 1.36, outer: 1.58 }, BALCONY = { at: [5.97, 2.1], inner: 0.75, outer: 0.93 };
// The fence that closes the end of the road, from the corner of the house in the north to the foot of the stairs.
export const FENCE = [[-1.1, -12.75], [4.65, -11.35], [4.6, -7.7], [5.2, -6.6], [6.1, -5.2], [6.35, -4.42]];

// The cliff without its plants: heights every metre, x from -14.5 to 4.5, z from -15.5 to 6.5.
const X0 = -14.5, Z0 = -18.5, HILL = [
  [22.9, 22.7, 22.5, 22.2, 21.5, 20.9, 20.4, 19.5, 16.6, 13.9, 11.3, 9.1, 7.4, 6.4, 6.3, 6.3, 6.3, 6.3, 6.2, 6.2],
  [23.6, 23.2, 22.7, 22.4, 21.9, 21.2, 20.6, 19.4, 17.6, 14.5, 11.3, 9.3, 7.6, 6.6, 6.3, 6.3, 6.3, 6.3, 6.2, 6.2],
  [24.5, 23.7, 22.9, 22.9, 22.3, 21.4, 20.9, 19.6, 18.3, 15.3, 11.7, 9.6, 7.9, 6.8, 6.3, 6.3, 6.3, 6.3, 6.2, 6.2],
  [25.5, 24.5, 23.1, 23.3, 22.8, 21.8, 21.3, 19.8, 17.9, 14.7, 11.2, 9.3, 7.9, 7.2, 6.3, 6.3, 6.3, 6.3, 6.2, 6.2],
  [25.6, 24.6, 23.1, 23.1, 22.8, 21.7, 21.0, 19.5, 16.8, 13.4, 10.5, 8.6, 7.6, 6.5, 6.3, 6.3, 6.3, 6.3, 6.2, 6.2],
  [24.9, 24.2, 23.2, 23.2, 22.9, 22.0, 20.6, 18.6, 16.4, 12.6, 9.9, 7.8, 7.2, 6.4, 6.3, 6.3, 6.3, 6.3, 6.2, 6.2],
  [24.8, 24.3, 23.3, 23.3, 22.9, 22.2, 20.3, 18.5, 16.6, 13.0, 10.3, 7.7, 7.1, 6.4, 6.3, 6.3, 6.3, 6.3, 6.2, 6.2],
  [24.5, 24.2, 23.3, 23.4, 23.0, 22.2, 20.3, 18.6, 16.5, 13.8, 10.9, 7.6, 7.1, 6.4, 6.2, 6.2, 6.2, 6.2, 6.2, 6.1],
  [25.0, 24.2, 23.9, 23.5, 23.0, 22.2, 19.9, 18.3, 16.5, 14.9, 10.4, 7.5, 7.1, 6.5, 6.3, 6.2, 6.2, 6.1, 6.1, 6.1],
  [24.9, 24.2, 23.9, 23.4, 22.5, 22.0, 20.2, 17.9, 16.6, 15.5, 11.2, 7.9, 7.3, 6.7, 6.3, 6.2, 6.1, 6.1, 6.1, 6.1],
  [24.9, 24.3, 24.0, 23.4, 23.0, 22.4, 20.2, 18.1, 16.8, 15.7, 13.0, 9.3, 7.6, 7.0, 6.5, 6.3, 6.2, 6.1, 6.1, 6.1],
  [25.1, 24.6, 24.0, 23.3, 23.1, 22.4, 20.1, 18.2, 17.0, 15.8, 14.3, 10.4, 8.3, 7.4, 7.1, 6.7, 6.3, 6.2, 6.1, 6.0],
  [25.5, 25.0, 24.0, 23.2, 23.0, 22.5, 20.8, 18.6, 17.3, 16.2, 14.8, 11.2, 8.9, 8.1, 7.6, 7.4, 6.9, 6.6, 6.2, 6.1],
  [25.7, 25.1, 24.0, 23.4, 22.9, 21.9, 20.8, 19.2, 17.7, 16.6, 15.2, 11.8, 9.8, 8.8, 8.5, 8.1, 7.7, 7.1, 6.6, 6.3],
  [26.4, 25.9, 24.7, 23.7, 22.9, 21.9, 20.8, 19.4, 18.0, 16.8, 15.2, 13.0, 11.2, 10.2, 9.3, 8.7, 8.1, 7.3, 6.9, 6.5],
  [27.6, 27.4, 26.6, 25.2, 23.6, 22.4, 20.9, 19.4, 18.3, 16.6, 14.9, 13.3, 12.2, 10.7, 9.4, 8.6, 8.0, 7.5, 7.1, 6.9],
  [28.7, 28.4, 27.8, 27.1, 25.6, 24.0, 21.8, 20.0, 18.5, 16.7, 14.4, 12.9, 11.9, 10.5, 9.3, 8.5, 8.0, 7.7, 7.6, 7.4],
  [29.6, 29.4, 29.0, 28.5, 27.4, 25.8, 23.4, 20.7, 18.4, 16.6, 14.2, 12.0, 11.2, 10.0, 9.0, 8.5, 8.3, 8.2, 8.0, 7.9],
  [30.3, 29.8, 29.5, 28.8, 27.8, 26.0, 23.4, 20.7, 18.3, 16.2, 14.1, 11.6, 10.7, 9.6, 8.9, 8.7, 8.6, 8.5, 8.4, 8.4],
  [30.8, 30.5, 30.2, 29.2, 27.0, 24.4, 22.4, 20.4, 18.0, 15.9, 14.0, 11.5, 10.4, 9.4, 9.0, 8.7, 8.6, 8.7, 8.7, 8.7],
  [31.2, 31.0, 30.5, 29.4, 26.6, 23.9, 21.1, 18.5, 16.5, 15.3, 14.0, 11.6, 10.5, 9.3, 8.9, 8.8, 8.9, 8.9, 8.9, 9.0],
  [31.6, 31.3, 30.0, 28.7, 26.6, 24.3, 21.2, 17.9, 15.4, 14.9, 14.0, 11.9, 10.9, 9.7, 9.3, 9.0, 8.9, 9.0, 9.0, 9.1],
  [32.0, 31.7, 30.0, 29.0, 27.2, 25.2, 21.6, 17.4, 14.9, 14.4, 13.7, 12.1, 11.2, 9.8, 9.3, 9.0, 9.0, 9.0, 9.1, 9.1],
  [32.0, 31.9, 30.4, 29.3, 28.0, 25.6, 21.0, 16.4, 13.9, 13.5, 13.0, 12.0, 11.1, 10.1, 9.4, 9.1, 9.2, 9.2, 9.2, 9.2],
  [32.0, 31.8, 30.8, 29.1, 27.8, 24.8, 18.8, 15.3, 13.4, 12.4, 11.8, 10.8, 10.4, 9.9, 9.6, 9.4, 9.4, 9.4, 9.4, 9.4],
  [31.8, 31.2, 30.4, 28.7, 26.3, 22.0, 17.4, 15.2, 13.5, 12.1, 11.4, 10.8, 10.2, 9.7, 9.5, 9.4, 9.4, 9.4, 9.4, 9.4]];
const W = t => [(1 - t) ** 3 / 6, (3 * t ** 3 - 6 * t * t + 4) / 6, (-3 * t ** 3 + 3 * t * t + 3 * t + 1) / 6, t ** 3 / 6], NZ = HILL.length, NX = HILL[0].length;
const soil = (x, z) => { const a = x - X0, b = z - Z0, i = floor(a), j = floor(b), p = W(a - i), q = W(b - j); let h = 0; for (let k = 0; k < 4; k++) { const R = HILL[min(NZ - 1, max(0, j + k - 1))]; for (let l = 0; l < 4; l++) h += q[k] * p[l] * R[min(NX - 1, max(0, i + l - 1))]; } return h; };
// The height at which one walks along a chain of [way, height] pairs.
const chain = (L, t) => { if (t <= L[0][0]) return L[0][1]; for (let i = 1; i < L.length; i++) if (t <= L[i][0]) return L[i - 1][1] + (L[i][1] - L[i - 1][1]) * (t - L[i - 1][0]) / (L[i][0] - L[i - 1][0]); return L.at(-1)[1]; };
const LONG = [[-1.86, 15.22], [3.04, 18.86], [4.13, 18.86], [9.15, 22.5]], BRIDGE = [[-4.7, 10.03], [-2.7, 11.59], [-1.8, 11.59], [2.95, 15.22]], OLD = [[9.75, 22.5], [12.0, 24.0], [12.75, 24.0], [19.05, 28.0]];
// How high plants and rock may reach there so that the stairs stay free: below the beam, steep beside the inner edge of the treads, falling away on the outer side.
export const free = (x, z) => {
  let y = 99; const [s, d] = along(x, z);
  if (s > -2.4 && s < 9.6 && d < 2.6 && d > -3) { const t = chain(LONG, s); y = min(y, d < -0.56 ? t - 0.5 + (-0.56 - d) * 4.5 : d < 0.25 ? t - 0.5 : d < 0.8 ? t - 0.5 - (d - 0.25) * 1.1 : t - 1.1 - (d - 0.8) * 2.2); }
  if (x > -4.8 && x < 4.8 && z > 0.6 && z < 3.6) { const t = chain(BRIDGE, -x) - (x < -2.8 ? 0.22 : 0.62), e = max(0, 1.35 - z, z - 2.85); y = min(y, t + e * (x < -2.8 ? 0.3 : 1.2)); }
  if (x < -8.3 && x > -10.3 && z < -7.9 && z > -9.6) y = min(y, 22.2); if (x < -8.8 && x > -11.5 && z < -5.8 && z >= -8.15) y = min(y, 23.3);
  if (x < -9.6 && z < -8.15 && z > -9.75) y = min(y, chain(OLD, -x) - 0.22);
  return y;
};
export const hill = (x, z) => min(soil(x, z), free(x, z));
// The ivy climbs up to the beam of the long flight and lies there in a heap; at the piers of its landings it stays lower.
const heap = (x, z) => { const [s, d] = along(x, z); if (s < -4.4 || s > 9.6 || d < -3 || d > 3.5) return -99; const pier = (a, r) => max(0, 1 - Math.abs(s - a) / r); return chain(LONG, s) - 0.54 - 0.62 * min(1, 1.5 * pier(3.7, 1.5)) - 0.75 * min(1, 1.6 * pier(9.6, 1.7)) - max(0, d - 0.22) * 1.45 - max(0, -0.5 - d) * 3 - max(0, -1.95 - s) * 1.5; };
// Where the plants end above. thick: how deep they are there.
export const green = (x, z, thick = 0) => min(max(soil(x, z) + thick, heap(x, z) + thick * 0.35), free(x, z));
