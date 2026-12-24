// Reads one file inside a zip archive line by line without unpacking it to disk, however large it is.
//   for await (const line of lines(archive, name)) ...       lines without their line end
//   names(archive)                                           what is inside
import fs from 'node:fs'; import zlib from 'node:zlib';
function entries(file) {
  const fd = fs.openSync(file, 'r'), size = fs.fstatSync(fd).size, read = (at, n) => { const b = Buffer.alloc(n); fs.readSync(fd, b, 0, n, at); return b; };
  try {
    const tail = read(Math.max(0, size - 66000), Math.min(size, 66000)); let e = tail.length - 22; while (e >= 0 && tail.readUInt32LE(e) !== 0x06054b50) e--; if (e < 0) throw new Error('not a zip archive: ' + file);
    let n = tail.readUInt16LE(e + 10), len = tail.readUInt32LE(e + 12), at = tail.readUInt32LE(e + 16);
    if (at === 0xffffffff || n === 0xffff || len === 0xffffffff) { const l = e - 20, w = read(Number(tail.readBigUInt64LE(l + 8)), 56); n = Number(w.readBigUInt64LE(32)); len = Number(w.readBigUInt64LE(40)); at = Number(w.readBigUInt64LE(48)); } // the long form for archives beyond 4 GB
    const d = read(at, len), out = []; for (let p = 0, i = 0; i < n; i++) {
      let packed = d.readUInt32LE(p + 20), full = d.readUInt32LE(p + 24), head = d.readUInt32LE(p + 42); const nl = d.readUInt16LE(p + 28), xl = d.readUInt16LE(p + 30), cl = d.readUInt16LE(p + 32), name = d.toString('utf8', p + 46, p + 46 + nl);
      for (let x = p + 46 + nl; x < p + 46 + nl + xl;) { const id = d.readUInt16LE(x), l = d.readUInt16LE(x + 2); let q = x + 4; if (id === 1) { const big = () => { const v = Number(d.readBigUInt64LE(q)); q += 8; return v; }; if (full === 0xffffffff) full = big(); if (packed === 0xffffffff) packed = big(); if (head === 0xffffffff) head = big(); } x += 4 + l; }
      const h = read(head, 30); out.push({ name, packed, full, how: d.readUInt16LE(p + 10), at: head + 30 + h.readUInt16LE(26) + h.readUInt16LE(28) }); p += 46 + nl + xl + cl; }
    return out;
  } finally { fs.closeSync(fd); }
}
export const names = file => entries(file).map(e => e.name);
export function stream(file, name) { const e = entries(file).find(q => typeof name === 'string' ? q.name === name : name.test(q.name)); if (!e) throw new Error(`${name} is not in ${file}`); const s = fs.createReadStream(file, { start: e.at, end: e.at + e.packed - 1, highWaterMark: 1 << 20 }); return e.how === 0 ? s : s.pipe(zlib.createInflateRaw({ chunkSize: 1 << 20 })); }
// want(buffer, from, to): a cheap look at the raw bytes; lines it refuses are never turned into text. That is what makes a gigabyte pass in seconds.
export async function* linesOf(source, want = null) {
  let rest = null; for await (let b of source) { if (rest) b = Buffer.concat([rest, b]); let p = 0; for (;;) { const e = b.indexOf(10, p); if (e < 0) break; const q = e > p && b[e - 1] === 13 ? e - 1 : e; if (!want || want(b, p, q)) yield b.toString('latin1', p, q); p = e + 1; } rest = p < b.length ? Buffer.from(b.subarray(p)) : null; }
  if (rest?.length && (!want || want(rest, 0, rest.length))) yield rest.toString('latin1');
}
export const lines = (file, name, want) => linesOf(stream(file, name), want);
export const gzLines = (file, want) => linesOf(fs.createReadStream(file, { highWaterMark: 1 << 20 }).pipe(zlib.createGunzip({ chunkSize: 1 << 20 })), want);
