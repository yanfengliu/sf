// The streets of a sheet in two parts: what lies level, for the shader of roadway, sidewalks and yards (streets.js), and what stands upright or is laid in steps, for that of masonry.js.
import { GROUND as M } from '../heights.js';

const UPRIGHT = new Uint8Array(256); for (const m of [M.CURB, M.WALL, M.KERB, M.STAIR]) UPRIGHT[m] = 1;
// Triangles of the streets, block by block -> the level ones, and in `up` the upright ones for the shader above. Blocks stay blocks; those without anything upright are left out there.
export function apart(d) {
  return { ...d, ...split([d], d.ball, d.position.constructor, d.normal.constructor, d.aG.constructor, d.aT.constructor) };
}

// In streets.bin each block has its own indices. Number the two final meshes
// directly, without first copying every vertex and widening every index.
export function apartTiles(items, ball) {
  const blocks = items.map(({ data: t, keep }) => ({
    position: t.position.array, normal: t.normal.array, aG: t.aG.array, aT: t.aT.array,
    index: t.index.array, start: [0], count: [keep ?? t.index.array.length]
  }));
  return split(blocks, ball, Float32Array, Int8Array, Float32Array, Uint8Array);
}

function split(sources, ball, Position, Normal, G, T) {
  let total = 0, upright = 0, nv = 0, largest = 0;
  for (const { position, aT, index, start, count } of sources) {
    nv += position.length / 3; largest = Math.max(largest, position.length / 3);
    // Count only the triangles drawn. The measured blocks can have extra triangles for walking heights.
    for (let b = 0; b < start.length; b++) {
      total += count[b];
      for (let q = start[b], end = q + count[b]; q < end; q += 3) if (UPRIGHT[aT[index[q] * 4]]) upright += 3;
    }
  }
  const number = new Uint32Array(largest), from = new Uint32Array(nv), ends = new Uint32Array(sources.length);
  function part(up, length) {
    const index = new Uint32Array(length), S = [], C = [], balls = [];
    let vertices = 0, at = 0, block = 0;
    if (up) number.fill(0);
    for (let j = 0; j < sources.length; j++) {
      const { aT, index: I, start, count } = sources[j], base = vertices;
      for (let b = 0; b < start.length; b++, block++) {
        const first = at;
        for (let q = start[b], end = q + count[b]; q < end; q += 3) {
          if (UPRIGHT[aT[I[q] * 4]] !== up) continue;
          for (let e = 0; e < 3; e++) {
            // Older numbers are from earlier sources. Within a source shared
            // vertices keep their first number, even across several blocks.
            const v = I[q + e];
            if (number[v] <= base) { from[vertices] = v; number[v] = ++vertices; }
            index[at++] = number[v] - 1;
          }
        }
        if (up && at === first) continue;
        S.push(first); C.push(at - first);
        if (up) balls.push(...ball.subarray(block * 4, block * 4 + 4));
      }
      ends[j] = vertices;
    }
    const position = new Position(vertices * 3), normal = new Normal(vertices * 4), aG = new G(vertices * 4), aT = new T(vertices * 4);
    for (let j = 0, i = 0; j < sources.length; j++) {
      const d = sources[j];
      for (; i < ends[j]; i++) {
        const v = from[i], t = v * 3, p = i * 3;
        position[p] = d.position[t]; position[p + 1] = d.position[t + 1]; position[p + 2] = d.position[t + 2];
        for (let e = 0; e < 4; e++) { const a = i * 4 + e, b = v * 4 + e; normal[a] = d.normal[b]; aG[a] = d.aG[b]; aT[a] = d.aT[b]; }
      }
    }
    return { position, normal, aG, aT, index, start: Uint32Array.from(S), count: Uint32Array.from(C), ball: up ? Float32Array.from(balls) : ball };
  }
  return { ...part(0, total - upright), up: upright ? part(1, upright) : null };
}
