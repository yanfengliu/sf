// The streets of a sheet in two parts: what lies level, for the shader of roadway, sidewalks and yards (streets.js), and what stands upright or is laid in steps, for that of masonry.js.
import { GROUND as M } from '../heights.js';

const UPRIGHT = new Set([M.CURB, M.WALL, M.KERB, M.STAIR]);
// Triangles of the streets, block by block -> the level ones, and in `up` the upright ones for the shader above. Blocks stay blocks; those without anything upright are left out there.
export function apart(d) {
  const { position: P, normal: N, aG: G, aT: T, index: I, start, count, ball } = d, nv = P.length / 3, as = [0, 1].map(() => new Int32Array(nv).fill(-1)), from = [[], []], list = [[], []], S = [[], []], C = [[], []], balls = [];
  for (let b = 0; b < start.length; b++) { const s = list.map(l => l.length); for (let q = start[b]; q < start[b] + count[b]; q += 3) { const k = UPRIGHT.has(T[I[q] * 4]) ? 1 : 0, a = as[k]; for (let e = 0; e < 3; e++) { const v = I[q + e]; if (a[v] < 0) { a[v] = from[k].length; from[k].push(v); } list[k].push(a[v]); } }
    for (const k of [0, 1]) { const n = list[k].length - s[k]; if (k && !n) continue; S[k].push(s[k]); C[k].push(n); if (k) balls.push(...ball.subarray(b * 4, b * 4 + 4)); } }
  const part = k => { const f = from[k], pick = (A, n) => { const o = new A.constructor(f.length * n); for (let i = 0; i < f.length; i++) { const v = f[i] * n, w = i * n; for (let e = 0; e < n; e++) o[w + e] = A[v + e]; } return o; }; return { position: pick(P, 3), normal: pick(N, 4), aG: pick(G, 4), aT: pick(T, 4), index: Uint32Array.from(list[k]), start: Uint32Array.from(S[k]), count: Uint32Array.from(C[k]) }; };
  return { ...d, ...part(0), ball, up: from[1].length ? { ...part(1), ball: Float32Array.from(balls) } : null };
}
