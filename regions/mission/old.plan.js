// Plan of the old church of Mission Dolores (1791) and its cemetery, used by the house, the ground, the trees and the list of buildings. Pure numbers, no imports.
// Own axes: u along the front to the right as seen from Dolores Street (north), v out of the front towards the street (east), y metres above the sea. u = 0 is the door, v = 0 the wall of the front.
// Position and roof: laser scan of 2023. Everything below the eaves: the survey drawings of 1934 and 1936 (Historic American Buildings Survey), one foot = 0.3048 m, their zero = 23.45.
export const X = -592.51, Z = 4140.87, A = 1.715659, cos = Math.cos(A), sin = Math.sin(A);
const r2 = v => Math.round(v * 100) / 100;
export const world = P => P.map(([u, v, ...rest]) => [r2(X + u * cos + v * sin), r2(Z - u * sin + v * cos), ...rest]);
export const local = (x, z) => { const a = x - X, b = z - Z; return [a * cos - b * sin, a * sin + b * cos]; };
// a place on a line of [place, value], …
export const along = (L, v) => { let i = 0; while (i + 2 < L.length && (L[0][0] < L.at(-1)[0] ? v > L[i + 1][0] : v < L[i + 1][0])) i++; const [a, p] = L[i], [b, q] = L[i + 1]; return p + (q - p) * (v - a) / (b - a); };
// The roof sinks towards the back, as an old roof does: height of the boards at the ridge and at the eaves, 6.3 m to both sides.
export const RIDGE = [[1.85, 34.4], [0, 34.39], [-10, 34.22], [-20, 34.02], [-30, 33.81], [-40, 33.39], [-44.3, 33.23]], EAVE = [[1.85, 32.02], [0, 32.02], [-10, 31.84], [-20, 31.72], [-30, 31.48], [-40, 31.02], [-44.3, 30.81]], HALF = 6.3;
export const boards = (u, v) => { const t = Math.abs(u) / HALF, r = along(RIDGE, v); return r + (along(EAVE, v) - r) * t; };

// ---- cemetery ----
export const WALL = [[-30.05, -2.32], [-8.7, -0.92]], LANE = [[-33.2, -61.1], [-30.05, -2.32]], BACK = [[4.65, -58.4], [-33.2, -61.1]]; // walls on Dolores Street, on Chula Lane, to the school yard; each from left to right as seen from outside
// Height of the soil: about a metre above the sidewalk, rising to the west (laser ground of 2023). The ground and everything that stands on it use the same smooth surface: a thin plate through these places, as in src/world/ground/made.js.
export const SOIL = [[-9.5, -2.6, 24.36], [-20, -3, 24.3], [-29, -4, 24.22], [-5.5, -14, 24.78], [-13, -14, 24.6], [-21, -14, 24.36], [-28.5, -14, 24.3], [-5.5, -30, 25.08], [-13, -30, 24.85], [-21, -30, 24.58], [-30, -30, 24.6], [-5.5, -44, 25.16], [-14, -44, 25.02], [-22, -46, 24.84], [-31, -46, 24.8], [4, -50, 25.35], [-10, -57, 25.36], [-31.5, -58, 25.0]];
const bend = d => d > 1e-12 ? d * Math.log(d) : 0;
export function skin(P) {
  const n = P.length, m = n + 3, R = P.map(([a, b, h]) => [...P.map(([c, d]) => bend((a - c) ** 2 + (b - d) ** 2)), 1, a, b, h]); for (let k = 0; k < 3; k++) R.push([...P.map(q => k ? q[k - 1] : 1), 0, 0, 0, 0]);
  for (let c = 0; c < m; c++) { let p = c; for (let r = c + 1; r < m; r++) if (Math.abs(R[r][c]) > Math.abs(R[p][c])) p = r; [R[c], R[p]] = [R[p], R[c]]; for (let r = 0; r < m; r++) if (r !== c) { const q = R[r][c] / R[c][c]; if (q) for (let k = c; k <= m; k++) R[r][k] -= q * R[c][k]; } }
  const w = R.map((r, i) => r[m] / r[i]); return (a, b) => { let y = w[n] + w[n + 1] * a + w[n + 2] * b; for (let i = 0; i < n; i++) y += w[i] * bend((a - P[i][0]) ** 2 + (b - P[i][1]) ** 2); return y; };
}
export const soil = skin(SOIL);
// Paths of reddish cement: [middle line, width]. They run where the scan shows nothing that is higher than a hand; the plan of 1936 has more of them.
export const PATHS = [[[[-7.75, -11.2], [-7.6, -30], [-7.35, -58.4]], 1.25], [[[-8.1, -11.55], [-26.3, -11.75]], 1.15], [[[-12.55, -11.2], [-12.6, -2.4]], 0.9], [[[-26.3, -3.4], [-26.35, -19.6], [-24.2, -24.5], [-22.7, -28], [-23.1, -36.9]], 1.05], [[[-8.1, -23.9], [-18.9, -24.3]], 1.15], [[[-8.1, -36.8], [-23.6, -37.1]], 1.2], [[[-14.3, -36.9], [-14.15, -31], [-14.9, -27.4], [-15.6, -24.2]], 1.05], [[[-8.1, -43.6], [-29.6, -44.3]], 1.15], [[[-20.1, -37], [-20.3, -44]], 1]];
export const strip = ([P, w]) => { const n = P.length, o = P.map((p, i) => { const a = P[Math.max(0, i - 1)], b = P[Math.min(n - 1, i + 1)], x = b[0] - a[0], z = b[1] - a[1], l = Math.hypot(x, z); return [-z / l * w / 2, x / l * w / 2]; }); return [...P.map((p, i) => [p[0] + o[i][0], p[1] + o[i][1]]), ...P.map((p, i) => [p[0] - o[i][0], p[1] - o[i][1]]).reverse()]; };
export const YARD = [[-9.1, -1], [-30, -2.4], [-33.1, -61], [4.6, -58.4], [4.6, -44.2], [-4.75, -44.2], [-4.75, -11], [-11.7, -11], [-11.7, -2.8], [-9.1, -2.8]];
// The hut of reeds, the friar and Our Lady; the first two stand where scan and photographs put them, she where a photograph of 2013 shows her.
export const HUT = [-20.8, -23.2], SERRA = [-16.3, -31.2], MARY = [-12.3, -33.9];
