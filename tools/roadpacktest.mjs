// Exact byte order of a road texture and all the ordinary unpack fallbacks.
import assert from 'node:assert/strict';
import { deflateRawSync, inflateRawSync } from 'node:zlib';
import { MAGIC, pack as plain, unpack } from '../src/world/pack.js';
import { pack } from './bake/pack.mjs';

const pair = { first: 'd', grid: 'w', key: 'edge', allocate: it => new Uint8Array(2 * it.n + 6) };
const read = (ab, want) => unpack(ab, undefined, want, pair);
const bytes = a => a.buffer.slice(a.byteOffset, a.byteOffset + a.byteLength);

// Force these two predictors, even on tiny grids the writer would encode
// differently. The columns need not be stored in the order of the channels.
function sample(n, w, reverse, change) {
  const items = [{ name: 'test', n, data: { d: { n }, w: { n } } }];
  const col = (m, o) => ({ t: 'u8', n, s: 1, c: [{ m, p: 1, o, w }] });
  const cols = { d: col('d', reverse ? n : 0), w: col('g', reverse ? 0 : n) };
  change?.(cols);
  const h = deflateRawSync(JSON.stringify({ items, cols }));
  const b = deflateRawSync(Uint8Array.from({ length: n * 2 }, (_, i) => [255, 1, 2, 254, 0, 17, 119, 25, 140][i % 9]));
  const out = new Uint8Array(12 + h.length + b.length), v = new DataView(out.buffer);
  v.setUint32(0, MAGIC, true); v.setUint32(4, h.length, true); v.setUint32(8, b.length, true);
  out.set(h, 12); out.set(b, 12 + h.length); return out.buffer;
}
for (const [n, w] of [[0, 4], [1, 1], [12, 1], [13, 5], [40, 8], [7701, 7000], [130333, 7000]]) {
  for (const reverse of [true, false]) {
    const file = sample(n, w, reverse), [{ data }] = await unpack(file);
    const edge = new Uint8Array(2 * n + 6);
    for (let i = 0; i < n; i++) { edge[2 * i] = data.d.array[i]; edge[2 * i + 1] = data.w.array[i]; }
    assert.deepEqual(await read(file), [{ name: 'test', n, data: { edge: { array: edge, size: 2, norm: false } } }]);
    const want = (_, k) => k === 'w';
    assert.deepEqual(await read(file, want), await unpack(file, undefined, want));
  }
}
const regular = sample(97, 4, false);
assert.deepEqual(await unpack(regular, inflateRawSync, null, pair), await unpack(regular));
await assert.rejects(unpack(regular, undefined, null, { ...pair, allocate: () => new Uint8Array(90) }), /Short byte pair/);
for (const change of [c => c.d.z = 1, c => c.w.c[0].m = 'd', c => c.d.c[0].m = 'u', c => c.d.t = 'i8', c => c.w.q = [0.5]]) {
  const file = sample(24, 6, true, change);
  assert.deepEqual(await read(file), await unpack(file));
}

// Exercise the real writers too. Preserve extra keys, separate items,
// component counts, raw pictures, normalization and quantized floats.
const d = Uint8Array.of(255, 255, 4, 4), w = Uint8Array.of(3, 127, 35, 86);
const picture = new Uint8Array(240); picture.set([0xff, 0xd8]);
const mixed = { d, w, picture, a: Int8Array.of(-128, 126), b: Int16Array.of(2001, -4),
  c: { array: Uint16Array.of(1, 10, 9, 11), size: 2, norm: true },
  u: Uint32Array.of(4294967295, 127), i: Int32Array.of(-2147483648, 777),
  f: Float32Array.of(1.25, -2.5), q: { array: Float32Array.of(0.5, 1.75), step: 0.25 } };
for (const grids of [[mixed], [{ d, w }, { d, w }], [{ d: picture, w }], [{ d: { array: d, size: 2 }, w }]]) {
  const items = grids.map((data, id) => ({ id, data }));
  const raw = bytes(plain(items)), packed = bytes(pack(items));
  assert.deepEqual(await read(raw), await unpack(raw));
  assert.deepEqual(await read(packed), await unpack(raw));
}
console.log('Paired byte grids, reserved rows and ordinary layouts match');
