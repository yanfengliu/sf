// The container for geometry, grids and tables: written by the bake scripts (tools/bake/pack.mjs), read by the page.
// Every number is stored as the difference to what its neighbours suggest, low and high bytes apart. That leaves long runs of nearly equal bytes, which `deflate` then shrinks to a fifth or less.
// Layout: "SFP2", length of the packed header, length of the packed body, then both, then arrays that would not shrink (pictures), 4-byte aligned.
export const TYPES = { f32: Float32Array, i16: Int16Array, u16: Uint16Array, i8: Int8Array, u8: Uint8Array, u32: Uint32Array, i32: Int32Array }, MAGIC = 0x32504653;
const native = async u8 => new Uint8Array(await new Response(new Blob([u8]).stream().pipeThrough(new DecompressionStream('deflate-raw'))).arrayBuffer());

// -> the items as they were packed, each array as { array, size, norm }. All arrays share one buffer, so handing them to another thread costs nothing.
// want(item, key): say false for arrays nobody will read; they are skipped.
export async function unpack(ab, inflate = native, want = null) {
  const v = new DataView(ab); if (v.getUint32(0, true) !== MAGIC) return plain(ab); const hl = v.getUint32(4, true), bl = v.getUint32(8, true), { items, cols } = JSON.parse(new TextDecoder().decode(await inflate(new Uint8Array(ab, 12, hl)))), Z = bl ? await inflate(new Uint8Array(ab, 12 + hl, bl)) : new Uint8Array(0), raw = (12 + hl + bl + 3) & ~3;
  let size = 0; const plan = items.map(it => Object.entries(it.data).map(([k, d]) => { const t = TYPES[cols[k].t], r = { k, d, t, o: size, skip: want?.(it, k) === false }; if (!r.skip) size += (d.n * t.BYTES_PER_ELEMENT + 3) & ~3; return r; })), out = new ArrayBuffer(size), done = {};
  items.forEach((it, i) => { for (const { k, d, t, o, skip } of plan[i]) {
    const c = cols[k], s = c.s, n = d.n / s; if (skip) { if (d.o === undefined) done[k] = (done[k] ?? 0) + n; delete it.data[k]; continue; } const a = new t(out, o, d.n); it.data[k] = { array: a, size: s, norm: !!c.z }; if (d.o !== undefined) { new Uint8Array(out, o, a.byteLength).set(new Uint8Array(ab, raw + d.o, a.byteLength)); continue; }
    const first = done[k] ?? 0; done[k] = first + n; for (let j = 0; j < s; j++) { const { m, p, o: at, w = 0 } = c.c[j], q = c.q ? c.q[j] : 0, b = d.b ? d.b[j] : 0; column(Z, at + first, c.n, p, m, a, j, s, n, q, b, w); }
  } }); return items;
}
// One component of one array: p byte planes, N apart. How each number was foretold: n and u not at all, d by the one before, e by the last two, v by the highest so far (triangles), g by the ones to the left and above in rows of w.
// First the bytes are put together, then the prediction is undone; plain loops over plain arrays, because millions of numbers pass through here while somebody waits.
let room = new Int32Array(0);
// Undo first differences, or differences to the left and above in rows of w. A single byte plane with no scaling can go straight to the result.
// For the curb map's 48 million cells this avoids keeping another 242 MB on the helper between jobs.
function differences(src, o, dst, n, w) {
  if (!w) { let x = 0; for (let i = 0; i < n; i++) { const v = src[o + i]; dst[i] = x = (x + ((v >>> 1) ^ -(v & 1))) | 0; } return; }
  const row = new Int32Array(w);
  for (let i = 0; i < n; i += w) {
    const e = Math.min(w, n - i); let r = 0;
    for (let c = 0; c < e; c++) { const v = src[o + i + c]; r = (r + ((v >>> 1) ^ -(v & 1))) | 0; dst[i + c] = row[c] = (row[c] + r) | 0; }
  }
}
function column(Z, o, N, p, m, a, j, s, n, q, b, w) {
  if (p === 1 && !q && s === 1) {
    if (m === 'u') { a.set(Z.subarray(o, o + n)); return; }
    if (m === 'd' || m === 'g') return differences(Z, o, a, n, m === 'g' ? w : 0);
  }
  if (room.length < n) room = new Int32Array(n + (n >> 2)); const z = room, o1 = o + N, o2 = o1 + N, o3 = o2 + N;
  if (p === 1) for (let i = 0; i < n; i++) z[i] = Z[o + i]; else if (p === 2) for (let i = 0; i < n; i++) z[i] = Z[o + i] | Z[o1 + i] << 8; else if (p === 3) for (let i = 0; i < n; i++) z[i] = Z[o + i] | Z[o1 + i] << 8 | Z[o2 + i] << 16; else for (let i = 0; i < n; i++) z[i] = Z[o + i] | Z[o1 + i] << 8 | Z[o2 + i] << 16 | Z[o3 + i] << 24;
  if (m === 'f') { const f = new Float32Array(z.buffer, 0, n); for (let i = 0, k = j; i < n; i++, k += s) a[k] = f[i]; return; }
  if (m === 'u') { if (q) for (let i = 0, k = j; i < n; i++, k += s) a[k] = z[i] * q + b; else for (let i = 0, k = j; i < n; i++, k += s) a[k] = z[i]; return; }
  if (m === 'v') { let x = 0; for (let i = 0, k = j; i < n; i++, k += s) { const v = z[i], e = x - ((v >>> 1) ^ -(v & 1)); a[k] = e; if (e === x) x++; } return; }
  if (m === 'g' || m === 'd') differences(z, 0, z, n, m === 'g' ? w : 0);
  else if (m === 'e') { let x = 0, y = 0; for (let i = 0; i < n; i++) { const v = z[i]; y = (y + ((v >>> 1) ^ -(v & 1))) | 0; z[i] = x = (x + y) | 0; } }
  else for (let i = 0; i < n; i++) { const v = z[i]; z[i] = (v >>> 1) ^ -(v & 1); }
  if (q) for (let i = 0, k = j; i < n; i++, k += s) a[k] = z[i] * q + b; else if (s === 1) for (let i = 0; i < n; i++) a[i] = z[i]; else for (let i = 0, k = j; i < n; i++, k += s) a[k] = z[i];
}

// The simple form without any packing: u32 header length, JSON, then the arrays as they are. Only used between bake scripts.
function plain(ab) { const hl = new DataView(ab).getUint32(0, true), head = JSON.parse(new TextDecoder().decode(new Uint8Array(ab, 4, hl))), base = 4 + hl; for (const it of head) for (const [k, d] of Object.entries(it.data)) it.data[k] = { array: new TYPES[d.t](ab, base + d.o, d.n), size: d.s, norm: !!d.z }; return head; }
export function pack(items) {
  const bufs = []; let off = 0; const head = items.map(it => { const o = { ...it, data: {} }; for (const [k, d] of Object.entries(it.data)) { const a = d.array ?? d; o.data[k] = { t: Object.keys(TYPES).find(k => a instanceof TYPES[k]), o: off, n: a.length, s: d.size ?? 1, z: d.norm ? 1 : 0 }; bufs.push([off, a]); off += (a.byteLength + 3) & ~3; } return o; });
  const h = new TextEncoder().encode(JSON.stringify(head)), hl = (h.length + 3) & ~3, out = new Uint8Array(4 + hl + off); new DataView(out.buffer).setUint32(0, hl, true); out.fill(32, 4, 4 + hl); out.set(h, 4); for (const [o, a] of bufs) out.set(new Uint8Array(a.buffer, a.byteOffset, a.byteLength), 4 + hl + o); return out;
}
