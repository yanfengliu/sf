// node tools/groundtest.mjs — street triangles, including the ones kept only for walking heights.
import assert from 'node:assert/strict';
import { Plan } from '../src/world/ground/plan.js';
import { apart, apartTiles } from '../src/world/ground/apart.js';
import { GROUND as M } from '../src/world/heights.js';

// Five blocks. One empty, one with only uprights, two sharing vertices across parts.
const tags = [M.ASPHALT, M.WALK, M.LOT, M.CURB, M.WALL, M.STAIR, M.KERB, M.PAVE, M.WALL];
const values = (n, Type) => Type.from({ length: n * tags.length }, (_, i) => i - 9);
const d = {
  position: values(3, Float32Array), normal: values(4, Int8Array), aG: values(4, Float32Array), aT: values(4, Uint8Array),
  index: Uint32Array.of(0, 1, 2, 3, 1, 0, 4, 2, 1, 8, 8, 8, 1, 0, 1, 5, 4, 0, 6, 4, 5, 7, 0, 2),
  start: Uint32Array.of(0, 12, 12, 15, 21), count: Uint32Array.of(9, 0, 3, 6, 3),
  ball: Float32Array.from({ length: 20 }, (_, i) => i / 4), name: 'street'
};
tags.forEach((t, i) => { d.aT[4 * i] = t; });
function check(part, vertices, indices, counts, blocks) {
  for (const key of ['position', 'normal', 'aG', 'aT']) {
    const a = d[key], n = key === 'position' ? 3 : 4;
    assert.deepEqual(part[key], a.constructor.from(vertices.flatMap(i => [...a.subarray(i * n, (i + 1) * n)])), key);
  }
  assert.deepEqual(part.index, Uint32Array.from(indices));
  assert.deepEqual(part.count, Uint32Array.from(counts));
  let start = 0;
  assert.deepEqual(part.start, Uint32Array.from(counts, n => { start += n; return start - n; }));
  assert.deepEqual(part.ball, Float32Array.from(blocks.flatMap(b => [...d.ball.subarray(4 * b, 4 * b + 4)])));
}
const both = apart(d);
assert.equal(both.name, d.name);
check(both, [0, 1, 2, 7], [0, 1, 2, 1, 0, 1, 3, 0, 2], [3, 0, 3, 0, 3], [0, 1, 2, 3, 4]);
check(both.up, [3, 1, 0, 4, 2, 5, 6], [0, 1, 2, 3, 4, 1, 5, 3, 2, 6, 3, 5], [6, 6], [0, 3]);
for (const n of [0, 3]) {
  const flat = apart({ ...d, count: Uint32Array.of(n, 0, 0, 0, 0) });
  assert.equal(flat.up, null);
  check(flat, n ? [0, 1, 2] : [], n ? [0, 1, 2] : [], [n, 0, 0, 0, 0], [0, 1, 2, 3, 4]);
}
// Packed street blocks start their numbering over at zero. The first two
// contain a triangle for the height grids only, and block 1 keeps no faces.
const items = Array.from(d.start, (start, i) => {
  const index = Uint16Array.from(d.index.subarray(i === 1 ? 9 : start, d.start[i + 1]));
  const data = Object.fromEntries(['position', 'normal', 'aG', 'aT'].map(k => [k, { array: d[k] }]));
  data.index = { array: index };
  return { data, keep: i < 2 ? d.count[i] : undefined };
});
const measured = apartTiles(items, d.ball);
check(measured, [0, 1, 2, 1, 0, 7, 0, 2], [0, 1, 2, 3, 4, 3, 5, 6, 7], [3, 0, 3, 0, 3], [0, 1, 2, 3, 4]);
check(measured.up, [3, 1, 0, 4, 2, 5, 4, 0, 6], [0, 1, 2, 3, 4, 1, 5, 6, 7, 8, 6, 5], [6, 6], [0, 3]);
// Identical corners can share a number within a measured block. A change
// to any attribute, even a signed zero or one material byte, must survive.
function pair(key, component, offset = 0) {
  const data = { index: { array: Uint16Array.of(0, 1, 2, 3, 4, 5) } };
  for (const k of ['position', 'normal', 'aG', 'aT']) {
    const T = d[k].constructor, n = k === 'position' ? 3 : 4;
    const skip = T.BYTES_PER_ELEMENT === 1 ? offset : 0;
    const array = new T(new ArrayBuffer(6 * n * T.BYTES_PER_ELEMENT + skip), skip);
    data[k] = { array };
    if (k === 'aT') for (let i = 0; i < 6; i++) array[i * n] = M.CURB;
    if (k === 'position') for (let i = 0; i < 6; i++) array[i * n] = i % 3;
    if (key === k) array[3 * n + component] = T === Float32Array ? -0 : k === 'aT' && !component ? M.STAIR : 1;
  }
  return { data };
}
const mesh = (...a) => apartTiles(a, d.ball).up;
assert.deepEqual(mesh(pair(), pair()).index, Uint32Array.of(0, 1, 2, 0, 1, 2, 3, 4, 5, 3, 4, 5));
assert.deepEqual(mesh(pair(null, 0, 1)).index, Uint32Array.of(0, 1, 2, 3, 4, 5));
for (const k of ['position', 'normal', 'aG', 'aT']) {
  const n = k === 'position' ? 3 : 4;
  for (let i = 0; i < n; i++) {
    const a = pair(k, i), up = mesh(a);
    assert.deepEqual(up.index, Uint32Array.of(0, 1, 2, 3, 1, 2));
    assert.equal(up[k][3 * n + i], a.data[k].array[3 * n + i]);
  }
}
console.log('Street meshes match for mixed, empty, level and repeated corners');

// A raster sample in the middle of a narrow wall can read the yard below.
// Protect surveyed boundaries even when all three neighbours are at the top.
for (const marked of [false, true]) {
  const plan = new Plan([-3, -4, 7, 6]);
  for (const [x, z] of [[0, 0], [4, 0], [2, 3.5], [2, -3], [6, 3], [-2, 3]]) plan.point(x, z);
  if (marked) plan.line(0, 1, 7, 1);
  const { cls, m } = plan.cut((x, z) => Math.abs(x - 2) < 0.5 && Math.abs(z - 1) < 0.5 ? 1 : 7);
  assert.equal(m, 4);
  assert.equal(cls.filter(c => c === 1).length, marked ? 1 : 0);
}
console.log('Retaining walls stay closed without crossing surveyed edges');
