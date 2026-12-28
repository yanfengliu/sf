// The streets of a sheet in two parts: what lies level, for the shader of roadway, sidewalks and yards (streets.js), and what stands upright or is laid in steps, for that of masonry.js.
import { GROUND as M } from '../heights.js';

const UPRIGHT = new Uint8Array(256); for (const m of [M.CURB, M.WALL, M.KERB, M.STAIR]) UPRIGHT[m] = 1;
// Triangles of the streets, block by block -> the level ones, and in `up` the upright ones for the shader above. Blocks stay blocks; those without anything upright are left out there.
export function apart(d) {
  const { position: P, normal: N, aG: G, aT: T, index: I, start, count, ball } = d, nv = P.length / 3;
  // Count only the triangles drawn. The measured blocks can have extra triangles for walking heights.
  let total = 0, upright = 0;
  for (let b = 0; b < start.length; b++) {
    total += count[b];
    for (let q = start[b], end = q + count[b]; q < end; q += 3) if (UPRIGHT[T[I[q] * 4]]) upright += 3;
  }
  // The two parts reuse the same maps. A vertex gets its new number on its first appearance in each part.
  const number = new Uint32Array(nv), from = new Uint32Array(nv);
  function part(up, length) {
    const index = new Uint32Array(length), S = [], C = [], balls = [];
    let vertices = 0, at = 0;
    if (up) number.fill(0);
    for (let b = 0; b < start.length; b++) {
      const first = at;
      for (let q = start[b], end = q + count[b]; q < end; q += 3) {
        if (UPRIGHT[T[I[q] * 4]] !== up) continue;
        for (let e = 0; e < 3; e++) {
          const v = I[q + e];
          if (!number[v]) { from[vertices] = v; number[v] = ++vertices; }
          index[at++] = number[v] - 1;
        }
      }
      if (up && at === first) continue;
      S.push(first); C.push(at - first);
      if (up) balls.push(...ball.subarray(b * 4, b * 4 + 4));
    }
    const position = new P.constructor(vertices * 3), normal = new N.constructor(vertices * 4), aG = new G.constructor(vertices * 4), aT = new T.constructor(vertices * 4);
    for (let i = 0; i < vertices; i++) {
      const v = from[i], t = v * 3, p = i * 3;
      position[p] = P[t]; position[p + 1] = P[t + 1]; position[p + 2] = P[t + 2];
      for (let e = 0; e < 4; e++) { const a = i * 4 + e, b = v * 4 + e; normal[a] = N[b]; aG[a] = G[b]; aT[a] = T[b]; }
    }
    return { position, normal, aG, aT, index, start: Uint32Array.from(S), count: Uint32Array.from(C), ball: up ? Float32Array.from(balls) : ball };
  }
  return { ...d, ...part(0, total - upright), up: upright ? part(1, upright) : null };
}
