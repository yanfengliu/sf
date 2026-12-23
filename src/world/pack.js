// One small binary container for geometry and grids, written by the build scripts and read by the page.
// Layout: u32 header length, JSON header, then 4-byte aligned buffers.
const T = { f32: Float32Array, i16: Int16Array, u16: Uint16Array, i8: Int8Array, u8: Uint8Array, u32: Uint32Array, i32: Int32Array };
const nameOf = a => Object.keys(T).find(k => a instanceof T[k]);
export function pack(items) {
  const bufs = []; let off = 0; const head = items.map(it => { const o = { ...it, data: {} }; for (const [k, d] of Object.entries(it.data)) { const a = d.array ?? d; o.data[k] = { t: nameOf(a), o: off, n: a.length, s: d.size ?? 1, z: d.norm ? 1 : 0 }; bufs.push([off, a]); off += (a.byteLength + 3) & ~3; } return o; });
  let h = new TextEncoder().encode(JSON.stringify(head)); const pad = (4 - (h.length % 4)) % 4; const hl = h.length + pad, out = new Uint8Array(4 + hl + off); new DataView(out.buffer).setUint32(0, hl, true); out.fill(32, 4, 4 + hl); out.set(h, 4);
  for (const [o, a] of bufs) out.set(new Uint8Array(a.buffer, a.byteOffset, a.byteLength), 4 + hl + o); return out;
}
export function unpack(ab) {
  const hl = new DataView(ab).getUint32(0, true), head = JSON.parse(new TextDecoder().decode(new Uint8Array(ab, 4, hl))), base = 4 + hl;
  for (const it of head) for (const [k, d] of Object.entries(it.data)) it.data[k] = { array: new T[d.t](ab, base + d.o, d.n), size: d.s, norm: !!d.z }; return head;
}
