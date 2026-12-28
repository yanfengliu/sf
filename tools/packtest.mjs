// node tools/packtest.mjs — differences in SFP2, including the curb map's two kinds of byte plane.
import assert from 'node:assert/strict';
import { deflateRawSync } from 'node:zlib';
import { MAGIC, TYPES, unpack } from '../src/world/pack.js';

// Force each encoding rather than depending on which one the baker finds smallest. Include short final rows, an empty array and a skipped item between two kept ones.
const lengths = [11, 17, 6, 0], items = lengths.map((_, id) => ({ id, data: {} })), cols = {}, bytes = [], expected = lengths.map(() => ({}));
for (const [t, T] of Object.entries(TYPES)) for (const m of ['d', 'g']) for (const p of [1, 2, 3, 4]) for (const s of [1, 2]) for (const w of [1, 3, 19]) for (const q of t === 'f32' ? [0, 0.25] : [0]) {
  const key = [t, m, p, s, w, q].join('-'), col = cols[key] = { t, s, n: lengths.reduce((a, b) => a + b), c: [], q: Array(s).fill(q) };
  const values = lengths.map((n, id) => {
    const a = Array.from({ length: n * s }, (_, i) => ((i * 17 + id * 19) % 61 - 30) * 256 ** (p - 1));
    items[id].data[key] = { n: a.length, b: Array(s).fill(2) };
    expected[id][key] = T.from(a, x => q ? x * q + 2 : x);
    return a;
  });
  for (let j = 0; j < s; j++) {
    const codes = [];
    for (const a of values) for (let i = j, k = 0; i < a.length; i += s, k++) {
      const left = k && (m === 'd' || k % w), up = m === 'g' && k >= w;
      const d = a[i] - (left ? a[i - s] : 0) - (up ? a[i - w * s] : 0) + (left && up ? a[i - w * s - s] : 0);
      codes.push(d < 0 ? -2 * d - 1 : 2 * d);
    }
    col.c.push({ m, p, w, o: bytes.length });
    for (let plane = 0; plane < p; plane++) for (const code of codes) bytes.push(code >>> (8 * plane) & 255);
  }
}
// A height grid uses both byte planes, including 0xffff for a -32768 step.
// Compute expected cells directly from the three neighbours, wrapping at 16 bits.
const width = 3, codes = [];
for (const { id, data } of items) {
  const a = expected[id].heights = new Int16Array(lengths[id]);
  data.heights = { n: a.length };
  for (let i = 0; i < a.length; i++) {
    const d = [-32768, 32767, 128, -1, 0, 257, -130][(i + id) % 7];
    const left = i % width !== 0, top = i - width;
    a[i] = d + (left ? a[i - 1] : 0) + (a[top] ?? 0) - (left ? a[top - 1] ?? 0 : 0);
    codes.push((d << 1) ^ (d >> 31));
  }
}
cols.heights = { t: 'i16', s: 1, n: codes.length, c: [{ m: 'g', p: 2, w: width, o: bytes.length }] };
bytes.push(...codes.map(n => n & 255), ...codes.map(n => n >> 8));
const head = deflateRawSync(Buffer.from(JSON.stringify({ items, cols }))), body = deflateRawSync(Uint8Array.from(bytes));
const file = new Uint8Array(12 + head.length + body.length), view = new DataView(file.buffer);
view.setUint32(0, MAGIC, true); view.setUint32(4, head.length, true); view.setUint32(8, body.length, true); file.set(head, 12); file.set(body, 12 + head.length);
for (const skip of [-1, 1]) {
  const result = await unpack(file.buffer, undefined, it => it.id !== skip);
  assert.equal(result.length, items.length);
  for (const { id, data } of result) {
    if (id === skip) assert.deepEqual(data, {});
    else for (const key in cols) assert.deepEqual(data[key].array, expected[id][key], `item ${id}, ${key}`);
  }
}
console.log(`${Object.keys(cols).length} difference encodings match, with and without skipped arrays`);
