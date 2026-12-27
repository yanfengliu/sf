// The cable car turntables at Beach and Hyde Street and at Bay and Taylor Street as numbers. Tracks and tables from the open map (ODbL), heights, bay, lamps and bollards from laser points of 2023, looks after photographs of 2007 to 2022 (Commons 3483747, 66982488, 59910048, 121496649, 121496659).
// Both lie on the sheet of the first block, whose ground is made by hand: nothing is laid here. The table at Beach Street lies 3 cm over the highest point of the scan under it, for the street is not level.
// The same smooth skin as the ground makes of single heights (a thin plate), so that rails and posts follow it.
export function skin(Q) {
  const bend = d => d > 1e-12 ? d * Math.log(d) : 0, u0 = Q.reduce((a, q) => a + q[0], 0) / Q.length, v0 = Q.reduce((a, q) => a + q[1], 0) / Q.length, L = Q.map(([u, v, y]) => [u - u0, v - v0, y]), n = L.length + 3, m = L.length;
  const A = [...L.map((q, i) => [...L.map((r, j) => i === j ? 0 : bend((q[0] - r[0]) ** 2 + (q[1] - r[1]) ** 2)), 1, q[0], q[1], q[2]]), ...[0, 1, 2].map(k => [...L.map(q => k ? q[k - 1] : 1), 0, 0, 0, 0])];
  for (let c = 0; c < n; c++) { let p = c; for (let r = c + 1; r < n; r++) if (Math.abs(A[r][c]) > Math.abs(A[p][c])) p = r; [A[c], A[p]] = [A[p], A[c]]; for (let r = 0; r < n; r++) if (r !== c) { const f = A[r][c] / A[c][c]; if (f) for (let k = c; k <= n; k++) A[r][k] -= f * A[c][k]; } }
  const w = A.map((r, i) => r[n] / r[i]); return (u, v) => { const x = u - u0, z = v - v0; let y = w[m] + w[m + 1] * x + w[m + 2] * z; for (let i = 0; i < m; i++) y += w[i] * bend((L[i][0] - x) ** 2 + (L[i][1] - z) ** 2); return y; };
}
const grid = (xs, rows) => rows.flatMap(([z, ...h]) => xs.flatMap((x, i) => h[i] ? [[x, z, h[i]]] : []));

export const HYDE = {
  id: 'hyde', at: [-152.15, -613.8], r: 4.4, y: 9.225, deck: 0x5a4b3e, look: 37, // look: the way the rails of the table point at rest, degrees from the x axis towards the south
  places: grid([-160, -151, -142, -133], [[-623.5, 9.05, 9.04, 9.12, 9.16], [-614.5, 9.08, 9.17, 9.22, 9.31], [-608.5, 9.07, 9.13, 9.25, 9.37], [-602.5, 9.12, 9.11, 9.17, 9.36], [-596.5, 9.03, 9.18, 9.16, 9.16]]),
  tracks: [[[-148.6, -613.4], [-147, -613.2], [-144.5, -612.5], [-141.5, -611], [-129, -601.5]], [[-148.75, -611.4], [-143.7, -607.7], [-130.4, -598], [-128.9, -596.9]], [[-147.6, -618.8], [-141.1, -614.2], [-139.3, -612.9], [-136.4, -609.9], [-133.5, -606], [-130.8, -603.3], [-129, -601.5]]],
  lamps: [[-144.1, -624.9], [-136, -618.8], [-155.9, -626.2], [-158.1, -605], [-162.4, -615.8]], posts: [],
};
export const TAYLOR = {
  id: 'taylor', at: [377.2, -416.3], r: 4.4, y: 4.335, deck: 0x6a655d, look: 81,
  places: grid([371, 377, 383, 389], [[-429.5, 4.28, 4.31, 4.32, 4.29], [-420.5, 4.35, 4.32, 4.3, 4.34], [-414.5, 4.37, 4.34, 4.29, 4.39], [-408.5, 4.45, 4.32, 4.37, 4.4], [-402.5, 4.5, 4.3, 4.43, 4.51], [-396.5, 4.5, 4.42, 4.46, 4.57]]),
  tracks: [[[377.9, -411.95], [380.3, -396.4]], [[379.6, -412.9], [380.3, -412], [381.1, -410.3], [381.7, -408.5], [382.3, -405.1], [384.8, -390.7]], [[383.8, -416.2], [385.4, -407.1], [385.5, -404.2], [384.6, -397.4], [384.5, -394], [384.8, -390.7]]],
  bay: [[371.8, -421.6], [373.6, -423.4], [380.6, -424.4], [384.6, -422.6], [386, -416.4], [387.3, -406.4], [386.6, -395], [377.7, -395.4], [375, -405.4], [372.6, -411.4]],
  lamps: [], posts: [[[371.3, -416.8], [371.9, -414.6], [372.8, -412.3], [374.2, -408.4]], [[386.3, -411], [387, -406], [386.9, -403.3], [386.4, -399.6], [386.2, -396.2]]], rail: [[372, -420.6], [373.2, -422.4], [375.2, -423.4], [379.6, -424], [382.6, -423.2], [384.4, -421.4]],
};
