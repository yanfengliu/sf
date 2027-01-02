// Puts pieces of a film one behind the other without touching a picture. The pieces are MP4 files of our own making (src/app/film/mp4.js): the same size, the same speed, each beginning with a picture that needs no other.
//   await join(['a.mp4', 'b.mp4'], 'whole.mp4') → { pictures, bytes }     node tools/film/join.mjs whole.mp4 a.mp4 b.mp4
// 'a.mp4:337' takes only the first 337 pictures of a piece.
import fs from 'node:fs'; import { Readable } from 'node:stream'; import { pipeline } from 'node:stream/promises'; import { pathToFileURL } from 'node:url';
import { Mp4 } from '../../src/app/film/mp4.js';

const name = (d, o) => String.fromCharCode(d.getUint8(o + 4), d.getUint8(o + 5), d.getUint8(o + 6), d.getUint8(o + 7));
const inside = (d, from, to) => { const L = {}; for (let o = from; o < to; o += d.getUint32(o)) { const k = name(d, o), q = [o + 8, o + d.getUint32(o)]; if (k in L) (L[k].more ??= []).push(q); else L[k] = q; } return L; };
// One track: what is written in its tables. lots: [first byte, last byte] of each part of it in the file
function track(d, at) {
  const trak = inside(d, ...at), mdia = inside(d, ...trak.mdia), minf = inside(d, ...mdia.minf), T = inside(d, ...minf.stbl), many = d.getUint32(T.stsz[0] + 8), same = d.getUint32(T.stsz[0] + 4), sizes = Array.from({ length: many }, (_, i) => same || d.getUint32(T.stsz[0] + 12 + 4 * i)), far = T.co64 ?? T.stco, starts = Array.from({ length: d.getUint32(far[0] + 4) }, (_, i) => T.co64 ? Number(d.getBigUint64(far[0] + 8 + 8 * i)) : d.getUint32(far[0] + 8 + 4 * i)), rule = Array.from({ length: d.getUint32(T.stsc[0] + 4) }, (_, i) => [d.getUint32(T.stsc[0] + 8 + 12 * i), d.getUint32(T.stsc[0] + 12 + 12 * i)]), lots = []; let k = 0; starts.forEach((o, i) => { let n = 0; for (const [first, m] of rule) if (first <= i + 1) n = m; let s = 0; for (let j = 0; j < n && k < many; j++) s += sizes[k++]; lots.push([o, o + s]); });
  return { kind: String.fromCharCode(...[8, 9, 10, 11].map(i => d.getUint8(mdia.hdlr[0] + i))), trak, T, sizes, lots, scale: d.getUint32(mdia.mdhd[0] + 12), step: d.getUint32(T.stts[0] + 12), skip: trak.edts ? d.getUint32(inside(d, ...trak.edts).elst[0] + 12) : 0, entry: new Uint8Array(d.buffer.slice(d.byteOffset + T.stsd[0] + 8, d.byteOffset + T.stsd[1])) };
}
// What one piece holds: size, speed, how long every picture is in bytes, which ones stand alone, how it was encoded, and where its pictures lie in the file; its sound, if it has one.
export function piece(file) {
  const f = fs.openSync(file, 'r'), end = fs.fstatSync(f).size, view = (at, n) => { const b = Buffer.alloc(n); fs.readSync(f, b, 0, n, at); return new DataView(b.buffer, b.byteOffset, n); }, top = {};
  try {
    for (let o = 0; o + 8 <= end;) { const d = view(o, Math.min(16, end - o)); let n = d.getUint32(0), head = 8; if (n === 1) { n = Number(d.getBigUint64(8)); head = 16; } if (n < head) throw new Error(`${file} is not a whole film`); top[name(d, 0)] = [o + head, o + n]; o += n; }
    if (!top.moov || !top.mdat || top.mdat[1] > end) throw new Error(`${file} is not a whole film`); const [a, b] = top.moov, d = view(a, b - a), moov = inside(d, 0, b - a), tracks = [moov.trak, ...moov.trak.more ?? []].map(q => track(d, q.slice(0, 2))), V = tracks.find(q => q.kind === 'vide'), sound = tracks.find(q => q.kind === 'soun') ?? null, { trak, T } = V, list = ([o]) => Array.from({ length: d.getUint32(o + 4) }, (_, i) => d.getUint32(o + 8 + 4 * i));
    return { file, width: d.getUint32(trak.tkhd[1] - 8) / 65536, height: d.getUint32(trak.tkhd[1] - 4) / 65536, fps: V.scale / V.step, sizes: V.sizes, keys: list(T.stss), entry: V.entry, from: top.mdat[0], to: top.mdat[1], lots: V.lots, sound };
  } finally { fs.closeSync(f); }
}
export async function join(files, out) {
  const P = files.map(q => { const [, f, n] = /^(.*?)(?::(\d+))?$/.exec(q), p = piece(f); if (n) { if (p.sizes.length < +n) throw new Error(`${f} has only ${p.sizes.length} pictures, not ${n}`); p.sizes = p.sizes.slice(0, +n); p.keys = p.keys.filter(k => k <= +n); p.to = p.from + p.sizes.reduce((a, b) => a + b, 0); } return p; }), [first] = P, M = new Mp4(first); M.config = {}; M.entry = () => first.entry;
  for (const p of P) { if (p.width !== first.width || p.height !== first.height || p.fps !== first.fps || Buffer.compare(p.entry, first.entry)) throw new Error(`${p.file} was made in another way than ${first.file}`); if (p.keys[0] !== 1) throw new Error(`${p.file} begins with a picture that needs others before it`); if (p.sound) throw new Error(`${p.file} has a sound already: join the silent pieces, the sound comes last (tools/film/sound.mjs --into)`); for (const k of p.keys) M.keys.push(k + M.sizes.length); for (const n of p.sizes) M.sizes.push(n); M.bytes += p.to - p.from; M.stores.push((await fs.openAsBlob(p.file)).slice(p.from, p.to)); }
  await pipeline(Readable.fromWeb(M.blob().stream()), fs.createWriteStream(out)); return { pictures: M.sizes.length, bytes: fs.statSync(out).size };
}
if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) { const [,, out, ...files] = process.argv; if (!files.length) { console.log('node tools/film/join.mjs whole.mp4 piece.mp4 piece.mp4 …'); process.exit(1); } const r = await join(files, out); console.log(`${out}: ${r.pictures} pictures, ${(r.bytes / 1048576).toFixed(1)} MB`); }
