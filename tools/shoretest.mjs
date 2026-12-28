// node tools/shoretest.mjs — shared elevations, tile order and the lip along the city.
import assert from 'node:assert/strict';
import { GROUND, ground, walk } from '../src/world/shores.js';

const { N, O, S } = GROUND, M = N / 2;
function read(points, says, off, width = 0) {
  const city = [O, O, O + width * S, O + width * S];
  return ground({ city, points, data: {
    says: { array: Uint8Array.from(says) }, off: { array: Int16Array.from(off) }, slope: { array: new Int8Array(points * 2) }
  } });
}

// Both roots split on the diagonal. They share the fifth height and vertex.
const both = [2, 1, 1, 2, 1, 1], heights = [-1, 12, -2, 8, 9], h = read(5, both, heights);
assert.deepEqual([...h.pos], [N, -4, 0, 0, 0, -2, 0, 0, M, 28, M, 0, N, 24, N, 0, 0, 16, N, 0]);
assert.deepEqual([...h.index], [0, 1, 2, 1, 4, 2, 3, 0, 2, 4, 3, 2]);
assert.deepEqual([...h.start], [0, 3, 6, 9]);
assert.deepEqual([...h.count], [3, 3, 3, 3]);
for (let k = 0; k < h.start.length; k++) {
  const p = [...h.index.subarray(k * 3, k * 3 + 3)].map(i => [O + S * h.pos[i * 4], h.pos[i * 4 + 1] / 20, O + S * h.pos[i * 4 + 2]]);
  const axes = [0, 1, 2].map(j => p.map(q => q[j])), lo = axes.map(a => Math.min(...a)), hi = axes.map(a => Math.max(...a));
  const expected = [...lo.map((v, j) => (v + hi[j]) / 2), Math.hypot(...hi.map((v, j) => v - lo[j])) / 2];
  assert.deepEqual(h.ball.subarray(k * 4, k * 4 + 4), Float32Array.from(expected));
}
assert.throws(() => read(5, both, heights.slice(0, 4)), /missing a ground height/);
assert.equal(read(0, [0, 0], heights.slice(0, 4)).index.length, 0);

// Refine only the corner at the origin. The lip shares its four lower corners
// and adds two more vertices and four triangles along each side.
const says = [], middle = new Set();
walk((x, y, u, v, i, j) => {
  const s = Math.min(x, u, i) > 2 || Math.min(y, v, j) > 2 ? 0 : Math.max(Math.abs(x - u), Math.abs(y - v)) <= 2 ? 1 : 2;
  if (s === 2) middle.add((x + u) / 2 + (N + 1) * ((y + v) / 2));
  says.push(s); return s;
});
const flat = new Int16Array(middle.size + 4), bare = read(9, says, flat), edge = read(9, says, flat, 2);
assert.equal(bare.pos.length, 4 * 9);
assert.equal(edge.pos.length, bare.pos.length + 4 * 12);
assert.equal(edge.index.length, bare.index.length + 3 * 16);
assert.deepEqual(edge.index.subarray(0, bare.index.length), bare.index);
for (let i = bare.pos.length; i < edge.pos.length; i += 4) {
  assert.equal(edge.pos[i + 1], -180);
  assert.deepEqual([...edge.nrm.subarray(i, i + 4)], [0, 127, 0, 0]);
}
console.log('Bay elevations, tiles, bounds and the city edge passed.');
