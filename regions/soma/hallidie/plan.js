// Hallidie Plaza, the plan: measured in the laser points of 2023, used by the ground (ground.js) and by what is built on it (index.js), so that both agree.
// Own axes: u runs north-east along Market Street, v south-east towards it, metres from the place (1000, 1925). Heights are metres above the sea.
export const AT = [1000, 1925, Math.PI / 4], K = Math.SQRT1_2;
export const V = (u, v, y) => { const p = [+(AT[0] + (u + v) * K).toFixed(3), +(AT[1] + (v - u) * K).toFixed(3)]; return y === undefined ? p : [...p, y]; };
export const lay = P => P.map(p => V(...p)), box = (u0, v0, u1, v1) => [[u0, v0], [u1, v0], [u1, v1], [u0, v1]], disc = (u, v, r, n = 14) => Array.from({ length: n }, (_, i) => [u + r * Math.cos(i / n * 2 * Math.PI), v + r * Math.sin(i / n * 2 * Math.PI)]);
// The streets north of Market run at a slant to it: t along Eddy Street, c along Cyril Magnin Street (to the north).
const A = 35.54 * Math.PI / 180, DX = Math.cos(A), DZ = Math.sin(A);
export const P = (t, c) => [t * DX + c * DZ, t * DZ - c * DX], onC = (c, v) => [(c + DX * v) / DZ, v], onT = (t, v) => [(t - DZ * v) / DX, v], NORTH = [DZ, -DX], EAST = [DX, DZ];

export const Y = { floor: 5.75, hall: 4.5, walk: 9.87, land: 6.82, floorW: 6.65, landW: 7.75, rail: 10.65 };
// The faces of the two pits towards the bridge and towards Market Street; the passage under the bridge and its few steps; the station's opening.
export const E0 = 20.62, W0 = -4.2, SOUTH = 4.25, PASS = [-13.9, -5.2], STEP = [-2.3, -0.4], HALL = { u: [33, 56.2], front: 5.0, back: 8.75, solid: [39.8, 43.4], west: 8.2 }; // solid: the block behind the lift
// Lines at a slant: outer wall, the parapet between the upper walk and the planting, the foot of the planting.
export const OUT = 44.6, IN = [40.92, 41.34], FOOT = 39.17, OUTW = -22.07, INW = [-19.44, -19.02], MIDW = -17.83, FOOTW = -16.87;

// ---- flights of steps: [foot], [head], width, height below, height above, risers
export const FLIGHTS = {
  northwest: [P(2.96, 37.4), P(2.96, 41.6), 4.08, Y.walk, 11.83, 12],
  bridgeUpper: [[22.51, -17.9], [22.51, -24.85], 3.78, Y.land, Y.walk, 20], bridgeLower: [[22.51, -13.5], [22.51, -15.9], 3.78, Y.floor, Y.land, 7],
  eastLower: [[57.6, -6.0], [59.3, -6.0], 2.5, Y.floor, Y.land, 7], eastMiddle: [[60.9, -6.0], [66.2, -6.0], 2.5, Y.land, Y.walk, 19], eastUpper: [[67.75, -6.97], [70.9, -6.97], 4.45, Y.walk, 11.56, 11],
  westUpper: [[-6.32, -26.0], [-6.32, -30.15], 4.24, Y.walk, 11.7, 12], westMiddle: [[-6.32, -17.35], [-6.32, -22.2], 4.24, Y.landW, Y.walk, 14], westLower: [[-6.32, -13.4], [-6.32, -15.85], 4.24, Y.floorW, Y.landW, 7],
  southUpper: [[-25.2, -1.92], [-27.85, -1.92], 4.05, Y.walk, 11.43, 10], southMiddle: [[-19.85, -0.95], [-23.5, -0.95], 2.1, Y.landW, Y.walk, 13], southLower: [[-16.65, -0.95], [-18.4, -0.95], 2.1, Y.floorW, Y.landW, 7],
  passage: [[STEP[1], -9.55], [STEP[0], -9.55], 8.7, Y.floor, Y.floorW, 6],
};
// Escalators: [u, height] of the lower and the upper end of the slope, the lines of the balustrades.
export const MOVING = { east: { low: [59.25, 5.78], high: [69.15, 11.54], v: [-4.62, -2.83, -1.08], ground: [-4.74, -1.02] }, west: { low: [-18.35, 6.67], high: [-26.35, 11.36], v: [0.36, 2.28, 4.1], ground: [0.1, 4.25] } };

// ---- the street around the pits. First the row on the edge itself, as high as what lies beside it there (asked of the page), so that no lip shows; then heights from the scan.
export const STREET = {
  east: [[23.61, 10.75, 10.812], [27.67, 10.75, 10.851], [31.72, 10.75, 10.897], [35.78, 10.75, 10.944], [39.83, 10.75, 10.994], [43.89, 10.75, 11.045], [47.94, 10.75, 11.094], [52, 10.75, 11.143], [56.05, 10.75, 11.185], [60.1, 10.75, 11.214], [64.16, 10.75, 11.244], [66.19, 10.75, 11.279], [68, 10.75, 11.312], [69.6, 10.75, 11.339], [70.95, 12.07, 11.209], [72.42, 13.4, 11.232], [76.08, 13.4, 11.3], [79.75, 13.4, 11.361], [81.58, 13.4, 11.382], [82.5, 12.4, 11.462], [82.5, 8.4, 11.515], [82.5, 4.4, 11.558], [82.5, 0.4, 11.577], [82.5, -3.6, 11.606], [82.5, -7.6, 11.606], [82.5, -11.6, 11.619], [81.5, -12.8, 11.647], [79.5, -13.2, 11.684], [77.5, -13.6, 11.73], [75.47, -13.75, 11.755], [73.43, -13.65, 11.739], [71.57, -14.19, 11.714], [68.25, -16.56, 11.692], [64.94, -18.92, 11.703], [61.62, -21.29, 11.723], [58.3, -23.66, 11.749], [54.99, -26.02, 11.804], [51.67, -28.39, 11.828], [48.35, -30.76, 11.826], [45.04, -33.13, 11.847], [41.72, -35.49, 11.944], [38.4, -37.86, 11.964], [35.09, -40.23, 11.94], [33.43, -41.41, 11.976], [31.9, -42.6, 11.997], [30.5, -42.55, 11.965], [29.1, -41.25, 11.898], [27.7, -39.72, 11.866], [26.3, -37.95, 11.853], [24.9, -36.18, 11.826], [23.73, -34.6, 11.792], [22.77, -33.2, 11.757], [21.6, -31.45, 11.663],
    [20.6, 10, 10.82], [78, 11, 11.42], [24, 5, 10.92], [30, 5, 10.96], [36, 5.4, 11.05], [42, 5.4, 11.12], [48, 5.4, 11.17], [54, 5.4, 11.24], [60, 5, 11.31], [66, 5, 11.39], [72, 4, 11.46], [78, 4, 11.51], [70.5, -1, 11.54], [72, -4, 11.56], [78, -4, 11.55], [71.2, -9, 11.57], [78, -10, 11.62], [66, -9.6, 11.58], [60, -12.4, 11.59], [54, -16.4, 11.6], [48, -20.6, 11.68], [54, -21, 11.7], [42, -25.4, 11.76], [48, -26, 11.76], [38, -28, 11.79], [30, -28, 11.81], [20.4, -28, 11.62], [27, -33, 11.83], [36, -33, 11.82], [42, -32.4, 11.85], [32, -40, 11.93]],
  west: [[-7.58, 11.25, 10.862], [-11.49, 11.25, 10.907], [-15.41, 11.25, 10.97], [-19.33, 11.25, 11.039], [-23.24, 11.25, 11.1], [-27.16, 11.25, 11.153], [-31.07, 11.25, 11.196], [-34.99, 11.25, 11.234], [-38.91, 11.25, 11.27], [-42.82, 11.25, 11.308], [-43.8, 10.24, 11.366], [-43.8, 8.22, 11.396], [-43.8, 6.21, 11.443], [-43.11, 4.52, 11.482], [-40.35, 1.79, 11.541], [-37.58, -0.94, 11.569], [-34.82, -3.66, 11.551], [-32.05, -6.39, 11.523], [-29.29, -9.12, 11.515], [-28.02, -10.62, 11.527], [-25.69, -13.88, 11.56], [-23.36, -17.13, 11.58], [-21.03, -20.39, 11.619], [-18.7, -23.65, 11.656], [-16.37, -26.91, 11.678], [-14.04, -30.17, 11.711], [-11.71, -33.43, 11.776], [-9.38, -36.69, 11.933], [-7.05, -39.95, 12.071], [-5.88, -41.58, 12.127], [-5.3, -41.42, 12.062], [-5.3, -37.48, 11.905], [-5.3, -33.55, 11.763], [-5.3, -31.58, 11.72],
    [-4.4, 10.6, 10.88], [-6, 5, 10.94], [-16, 5, 11.1], [-24, 5, 11.26], [-32, 5, 11.36], [-40, 5, 11.41], [-28.4, 0, 11.43], [-34, -2, 11.46], [-27, -4.6, 11.44], [-24.6, -8, 11.49], [-19, -14, 11.54], [-14, -20, 11.6], [-9, -27, 11.66]],
};
// The same smooth skin as the ground makes of these places (a thin plate), so that kerbs and railings follow it.
export function skin(Q) {
  const bend = d => d > 1e-12 ? d * Math.log(d) : 0, u0 = Q.reduce((a, q) => a + q[0], 0) / Q.length, v0 = Q.reduce((a, q) => a + q[1], 0) / Q.length, L = Q.map(([u, v, y]) => [u - u0, v - v0, y]), n = L.length + 3, m = L.length;
  const A = [...L.map((q, i) => [...L.map((r, j) => i === j ? 0 : bend((q[0] - r[0]) ** 2 + (q[1] - r[1]) ** 2)), 1, q[0], q[1], q[2]]), ...[0, 1, 2].map(k => [...L.map(q => k ? q[k - 1] : 1), 0, 0, 0, 0])];
  for (let c = 0; c < n; c++) { let p = c; for (let r = c + 1; r < n; r++) if (Math.abs(A[r][c]) > Math.abs(A[p][c])) p = r; [A[c], A[p]] = [A[p], A[c]]; for (let r = 0; r < n; r++) if (r !== c) { const f = A[r][c] / A[c][c]; if (f) for (let k = c; k <= n; k++) A[r][k] -= f * A[c][k]; } }
  const w = A.map((r, i) => r[n] / r[i]); return (u, v) => { const x = u - u0, z = v - v0; let y = w[m] + w[m + 1] * x + w[m + 2] * z; for (let i = 0; i < m; i++) y += w[i] * bend((L[i][0] - x) ** 2 + (L[i][1] - z) ** 2); return y; };
}
const kept = {}; export const street = (side, u, v) => (kept[side] ??= skin(STREET[side]))(u, v);
export const RING = {
  east: [[E0, 10], [22.6, 10.75], [67.2, 10.75], [70.4, 10.75], [71.5, 13.4], [82.5, 13.4], [82.5, -12.6], [76.5, -13.8], [72.4, -13.6], [32.6, -42], [31.2, -43.2], [28.4, -40.6], [24.2, -35.3], [22.3, -32.5], [20.9, -30.4], [20.2, -28.3], [E0, -27.4]],
  west: [[W0, 10.65], [-6.6, 11.25], [-43.8, 11.25], [-43.8, 5.2], [-28.6, -9.8], [-5.3, -42.4], [-5.3, -30.6], [W0, -30.6]],
};

// ---- the levels inside the pits. Every terrace: its floor, and where it ends towards the one below a kerb a little higher than its soil.
export const LEVEL = {
  walkE: [[E0, -24.85], [E0, -27.35], P(0.92, 37.4), P(0.92, 41.6), P(5, 41.6), P(5, 37.4), [25.82, -27.3], onC(OUT, -27.3), onC(OUT, -9.2), [70.9, -9.2], [70.9, -4.74], [66.2, -4.74], [66.2, -7.25], onC(IN[0], -7.25), onC(IN[0], -23.1), [24.4, -23.1], [24.4, -24.85]],
  landE: box(E0, -24.85, 24.4, -15.9), landEast: box(59.3, -7.25, 66.2, -4.74),
  floorE: [[E0, -15.9], [24.4, -15.9], [24.4, -13.7], [27.2, -13.7], [30.9, -19.2], onC(FOOT, -19.2), onC(FOOT, -7.25), [59.3, -7.25], [59.3, -1.02], [56.2, -1.02], [56.2, 0.45], [33.34, 0.45], [29.02, SOUTH], [E0, SOUTH]],
  // the planting on the north side in three steps, and the narrow bed along the slanting parapet
  bedTop: [[24.4, -23.1], onC(IN[0], -23.1), onC(IN[0], -21.5), [31.2, -21.5], [30.2, -20.45], [24.4, -20.45]], bedMiddle: [[24.4, -20.45], [30.2, -20.45], [31.2, -21.5], onC(IN[0], -21.5), [39.3, -20.1], [31.1, -20.1], [29.8, -17.9], [24.4, -17.9]],
  bedLow: [[24.4, -17.9], [29.8, -17.9], [31.1, -20.1], [39.3, -20.1], onC(IN[0], -21.5), onC(IN[0], -7.25), onC(FOOT, -7.25), onC(FOOT, -19.2), [30.9, -19.2], [27.2, -13.7], [24.4, -13.7]],
  walkW: [[W0, -22.2], [W0, -30.15], [-8.45, -30.15], onT(OUTW, -26.15), onT(OUTW, -3.95), [-27.85, -3.95], [-27.85, 0.1], [-23.5, 0.1], [-23.5, -2], onT(INW[1], -2), onT(INW[1], -19), [-8.45, -19], [-8.45, -22.2]],
  landW: box(-8.45, -22.2, W0, -15.85), landSouth: box(-23.5, -2, -18.4, 0.1),
  floorW: [[W0, SOUTH], [-18.4, SOUTH], [-18.4, -2], [-16.8, -2], onT(FOOTW, -5.5), onT(FOOTW, -13.9), [-8.45, -13.9], [-8.45, -15.85], [W0, -15.85], [W0, PASS[0]], [STEP[0], PASS[0]], [STEP[0], PASS[1]], [W0, PASS[1]]],
  bedTopW: [onT(INW[1], -2), onT(INW[1], -19), [-8.45, -19], [-8.45, -17.6], onT(MIDW, -17.6), onT(MIDW, -2)], bedLowW: [[-8.45, -17.6], onT(MIDW, -17.6), onT(MIDW, -2), [-16.8, -2], onT(FOOTW, -5.5), onT(FOOTW, -13.9), [-8.45, -13.9]],
};
// Seven broad steps go down to the station and turn round its western corner: the ring inside step k, and its height.
export const DOWN = Array.from({ length: 7 }, (_, k) => { const o = k * 0.44, v = 0.45 + o, w = z => 31.75 + (o - (z - 1.85) * 0.751) / 0.66, { u: [a, b], front, back, solid: [m, n], west } = HALL; return { y: Y.floor - (k + 1) * (Y.floor - Y.hall) / 7, ring: [[Math.min(w(SOUTH), a), SOUTH], [w(v), v], [b, v], [b, back], [n, back], [n, front], [m, front], [m, west], [a, west], [a, SOUTH]] }; });
// the stepped beds beside the escalators in the east: [u0, v0, u1, v1, soil]
export const BEDS = [[56.2, -1.02, 59.6, 3.85, 6.72], [57.3, 0.5, 61.2, 3.85, 7.6], [59.6, -1.02, 62.7, 0.5, 6.95], [61.2, 0.5, 62.7, 3.85, 7.45], [62.7, -1.02, 64.15, 3.85, 8.0], [64.15, -1.02, 65.7, 3.85, 8.42]], BED_LAST = [[65.7, -1.02], [69.3, -1.02], [66.05, 3.85], [65.7, 3.85]];
// a band of even width beside a line (to its left as it runs), for kerbs and parapets
export function beside(L, w) {
  const n = L.length, at = (i, d) => { const p = L[i], a = L[i - 1], b = L[i + 1], dir = (q, r) => { const x = r[0] - q[0], y = r[1] - q[1], l = Math.hypot(x, y) || 1; return [x / l, y / l]; }, e = a ? dir(a, p) : dir(p, b), f = b ? dir(p, b) : e, N = [e[1] + f[1], -(e[0] + f[0])], l = Math.hypot(...N) || 1, k = d / Math.max(0.35, (N[0] * e[1] - N[1] * e[0]) / l); return [p[0] + N[0] / l * k, p[1] + N[1] / l * k]; };
  return [...L.map((_, i) => at(i, 0)), ...L.map((_, i) => at(n - 1 - i, w))];
}
// Kerbs of the terraces: [line (the bed on its left), height]; parapets of the upper walks: [line of the inner face, height].
export const KERBS = [
  [[[24.4, -20.45], [30.2, -20.45], [31.2, -21.5], onC(IN[0], -21.5)], 9.32], [[[24.4, -17.9], [29.8, -17.9], [31.1, -20.1], [39.3, -20.1], onC(IN[0], -21.5)], 8.32], [[[24.4, -13.7], [27.2, -13.7], [30.9, -19.2], onC(FOOT, -19.2), onC(FOOT, -7.25)], 7.2],
  [[onT(MIDW, -2), onT(MIDW, -17.6), [-8.45, -17.6]], 8.87], [[[-16.8, -2], onT(FOOTW, -5.5), onT(FOOTW, -13.9), [-8.45, -13.9]], 7.98],
];
export const PARAPETS = [[[24.4, -24.85], [24.4, -23.1], onC(IN[0], -23.1), onC(IN[0], -7.25), [66.0, -7.25]], [[-23.2, -2], onT(INW[1], -2), onT(INW[1], -19), [-8.45, -19], [-8.45, -22.2]]];
KERBS.push(...[[56.2, 6.84], [57.3, 7.72, 0.5], [62.7, 8.15], [64.15, 8.56], [65.7, 9.77]].map(([u, y, v = -1.02]) => [[[u, v], [u, 3.85]], y]));
// Round pits of the trees in the east floor: [u, v]
export const TREES = [[34.6, -13], [49.5, -7.3], [25.2, -3.6], [27.9, -0.7]];
