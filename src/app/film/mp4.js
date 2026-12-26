// Writes a video file (MP4) around pictures that the browser has encoded. One picture track, all pictures equally long, everything about them at the beginning of the file so that it plays while it is still being loaded.
//   const M = new Mp4({ width, height, fps });   M.add(chunk, meta) for every EncodedVideoChunk;   M.blob() → the file
const text = s => Uint8Array.from(s, c => c.charCodeAt(0)), join = L => { const n = L.reduce((a, b) => a + b.length, 0), out = new Uint8Array(n); let o = 0; for (const b of L) { out.set(b, o); o += b.length; } return out; };
const be = (n, bytes) => { const a = new Uint8Array(bytes); let v = n; for (let i = bytes - 1; i >= 0; i--) { a[i] = v % 256; v = Math.floor(v / 256); } return a; }, u8 = n => be(n, 1), u16 = n => be(n, 2), u32 = n => be(n, 4), u64 = n => be(n, 8), zero = n => new Uint8Array(n);
const box = (type, ...parts) => { const body = join(parts); return join([u32(body.length + 8), text(type), body]); }, full = (type, version, flags, ...parts) => box(type, u8(version), be(flags, 3), ...parts), table = v => { const a = new Uint8Array(v.length * 4), d = new DataView(a.buffer); v.forEach((n, i) => d.setUint32(i * 4, n)); return a; };
const MATRIX = join([u32(0x10000), zero(12), u32(0x10000), zero(12), u32(0x40000000)]);
const PRIMARIES = { bt709: 1, bt470bg: 5, smpte170m: 6, bt2020: 9, smpte432: 12 }, TRANSFER = { bt709: 1, smpte170m: 6, linear: 8, 'iec61966-2-1': 13, pq: 16, hlg: 18 }, YUV = { rgb: 0, bt709: 1, bt470bg: 5, smpte170m: 6, 'bt2020-ncl': 9 };

export class Mp4 {
  constructor({ width, height, fps }) { Object.assign(this, { width, height, fps, sizes: [], keys: [], stores: [], loose: [], held: 0, bytes: 0, config: null }); }
  add(chunk, meta) {
    if (meta?.decoderConfig && !this.config) this.config = { ...meta.decoderConfig, description: meta.decoderConfig.description ? new Uint8Array(ArrayBuffer.isView(meta.decoderConfig.description) ? meta.decoderConfig.description.buffer.slice(meta.decoderConfig.description.byteOffset, meta.decoderConfig.description.byteOffset + meta.decoderConfig.description.byteLength) : meta.decoderConfig.description) : null };
    const a = new Uint8Array(chunk.byteLength); chunk.copyTo(a); this.sizes.push(a.length); if (chunk.type === 'key') this.keys.push(this.sizes.length); this.loose.push(a); this.held += a.length; this.bytes += a.length; if (this.held > 3.2e7) this.store();
  }
  store() { if (this.loose.length) this.stores.push(new Blob(this.loose)); this.loose = []; this.held = 0; } // out of the memory of the page, the browser keeps it on disk
  entry() {
    const { codec, description: d, colorSpace: c } = this.config, kind = codec.slice(0, 4), lv = codec.split('.'), own = kind === 'avc1' ? box('avcC', d) : kind === 'hvc1' || kind === 'hev1' ? box('hvcC', d) : kind === 'vp09' ? full('vpcC', 1, 0, u8(+lv[1]), u8(+lv[2]), u8(+lv[3] << 4 | 1 << 1), u8(PRIMARIES[c?.primaries] ?? 1), u8(TRANSFER[c?.transfer] ?? 1), u8(YUV[c?.matrix] ?? 1), u16(0)) : box('av1C', d ?? new Uint8Array([0x81, +lv[1] << 5 | parseInt(lv[2]), 0x0c, 0]));
    const colour = c?.matrix ? box('colr', text('nclx'), u16(PRIMARIES[c.primaries] ?? 1), u16(TRANSFER[c.transfer] ?? 1), u16(YUV[c.matrix] ?? 1), u8(c.fullRange ? 0x80 : 0)) : new Uint8Array(0);
    return box(kind === 'hev1' ? 'hvc1' : kind, zero(6), u16(1), zero(16), u16(this.width), u16(this.height), u32(0x480000), u32(0x480000), zero(4), u16(1), zero(32), u16(24), u16(0xffff), own, colour, box('pasp', u32(1), u32(1)));
  }
  moov(at) {
    const n = this.sizes.length, scale = Math.round(this.fps * 1000), long = n * 1000, wide = at + this.bytes > 0xffffffff;
    const stbl = box('stbl', full('stsd', 0, 0, u32(1), this.entry()), full('stts', 0, 0, u32(1), u32(n), u32(1000)), full('stss', 0, 0, u32(this.keys.length), table(this.keys)), full('stsc', 0, 0, u32(1), u32(1), u32(n), u32(1)), full('stsz', 0, 0, u32(0), u32(n), table(this.sizes)), wide ? full('co64', 0, 0, u32(1), u64(at)) : full('stco', 0, 0, u32(1), u32(at)));
    const minf = box('minf', full('vmhd', 0, 1, zero(8)), box('dinf', full('dref', 0, 0, u32(1), full('url ', 0, 1))), stbl), mdia = box('mdia', full('mdhd', 0, 0, zero(8), u32(scale), u32(long), u16(0x55c4), zero(2)), full('hdlr', 0, 0, zero(4), text('vide'), zero(12), text('San Francisco\0')), minf);
    return box('moov', full('mvhd', 0, 0, zero(8), u32(scale), u32(long), u32(0x10000), u16(0x100), zero(10), MATRIX, zero(24), u32(2)), box('trak', full('tkhd', 0, 3, zero(8), u32(1), zero(4), u32(long), zero(8), zero(4), zero(4), MATRIX, u32(this.width * 65536), u32(this.height * 65536)), mdia));
  }
  blob() {
    if (!this.config) throw new Error('nothing was encoded'); this.store(); const ftyp = box('ftyp', text('isom'), u32(0x200), text('isomiso2avc1mp41')), big = this.bytes + 16 > 0xffffffff, head = big ? join([u32(1), text('mdat'), u64(this.bytes + 16)]) : join([u32(this.bytes + 8), text('mdat')]); let at = ftyp.length + this.moov(0).length + head.length; at = ftyp.length + this.moov(at).length + head.length;
    return new Blob([ftyp, this.moov(at), head, ...this.stores], { type: 'video/mp4' });
  }
}
