// How high the ground of the hilltop lies, worked out from the same numbers from which the page grows it (ground.js; the smooth skins of ../../ground/made.js), for whatever stands or lies on it.
import { areas } from './ground.js';
import { inside } from '../landmarks/mesh.js';
const bend = d => d > 1e-12 ? d * Math.log(d) : 0;
function solve(A) { const n = A.length; for (let c = 0; c < n; c++) { let p = c; for (let r = c + 1; r < n; r++) if (Math.abs(A[r][c]) > Math.abs(A[p][c])) p = r; [A[c], A[p]] = [A[p], A[c]]; for (let r = 0; r < n; r++) { if (r === c) continue; const f = A[r][c] / A[c][c]; if (f) for (let k = c; k <= n; k++) A[r][k] -= f * A[c][k]; } } return A.map((r, i) => r[n] / r[i]); }
// A plane through three places or a thin plate over more of them: [x, z, height] -> height at any place.
function skin(y) {
  if (typeof y === 'number') return () => y; const n = y.length, X = y.reduce((a, q) => a + q[0], 0) / n, Z = y.reduce((a, q) => a + q[1], 0) / n, P = y.map(q => [q[0] - X, q[1] - Z, q[2]]);
  if (n === 3) { const c = solve(P.map(q => [1, ...q])); return (x, z) => c[0] + c[1] * (x - X) + c[2] * (z - Z); }
  const A = P.map((q, i) => [...P.map((r, j) => i === j ? 0 : bend((q[0] - r[0]) ** 2 + (q[1] - r[1]) ** 2)), 1, ...q]); for (let k = 0; k < 3; k++) A.push([...P.map(q => k ? q[k - 1] : 1), 0, 0, 0, 0]);
  const w = solve(A), c = w.slice(n); return (x, z) => { const u = x - X, v = z - Z; let h = c[0] + c[1] * u + c[2] * v; for (let i = 0; i < n; i++) h += w[i] * bend((P[i][0] - u) ** 2 + (P[i][1] - v) ** 2); return h; };
}
const LAID = areas.filter(a => a.y !== undefined).map(a => ({ name: a.name, ring: a.ring, up: a.up ?? 0, y: a.y, box: a.ring.reduce((b, [x, z]) => [Math.min(b[0], x), Math.min(b[1], z), Math.max(b[2], x), Math.max(b[3], z)], [1e9, 1e9, -1e9, -1e9]), of: null })).reverse();
// The uppermost piece of hand-laid ground at a place of the world: { name, y }, or null where nothing was laid by hand.
export function groundAt(x, z) { for (const a of LAID) if (x >= a.box[0] && x <= a.box[2] && z >= a.box[1] && z <= a.box[3] && inside(a.ring, x, z)) return { name: a.name, y: (a.of ??= skin(a.y))(x, z) + a.up }; return null; }
