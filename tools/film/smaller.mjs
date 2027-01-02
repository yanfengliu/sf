// Makes a smaller copy of a silent film, picture for picture, with the browser's own decoder and encoder. The sound comes afterwards (tools/film/sound.mjs --into).
//   node tools/film/smaller.mjs big.mp4 small.mp4 [1920x1080] [millions of bits a second]
import fs from 'node:fs'; import http from 'node:http'; import path from 'node:path'; import { chromium } from 'playwright';
import { ROOT } from '../own.mjs'; import { piece } from './join.mjs';

const [,, file, out, size = '1920x1080', rate] = process.argv; if (!out) { console.log('node tools/film/smaller.mjs big.mp4 small.mp4 [1920x1080] [Mbit/s]'); process.exit(1); }
const P = piece(file), [w, h] = size.split('x').map(Number), t0 = Date.now(); if (P.lots.length !== 1) throw new Error(`${file} has a sound already: make the small copy first, the sound comes last`);
// The box in the file that tells a decoder how the pictures were made: its name lies four bytes after its length
const E = Buffer.from(P.entry), h265 = E.indexOf('avcC') < 0, at = E.indexOf(h265 ? 'hvcC' : 'avcC'); if (at < 0) throw new Error(`${file} is neither H.264 nor H.265`); const avcC = E.subarray(at + 4, at - 4 + E.readUInt32BE(at - 4));

const server = http.createServer((q, r) => {
  const u = q.url.split('?')[0]; if (q.method === 'POST') { q.pipe(fs.createWriteStream(out)).on('finish', () => r.end('ok')); return; }
  if (u === '/film') { const [a, b] = /bytes=(\d+)-(\d+)/.exec(q.headers.range).slice(1).map(Number); r.writeHead(206, { 'Content-Length': b - a + 1, 'Content-Range': `bytes ${a}-${b}/${P.to}` }); fs.createReadStream(file, { start: a, end: b }).pipe(r); return; }
  if (/^\/src\/app\/film\/\w+\.js$/.test(u)) { r.writeHead(200, { 'Content-Type': 'text/javascript' }); fs.createReadStream(path.join(ROOT, u)).pipe(r); return; } r.writeHead(200, { 'Content-Type': 'text/html' }).end('<!doctype html><title>smaller</title>');
}); await new Promise(ok => server.listen(0, '127.0.0.1', ok));

const browser = await chromium.launch({ channel: 'chromium', headless: true, args: ['--use-angle=d3d11', '--ignore-gpu-blocklist'] });
try {
  const page = await browser.newPage(); await page.goto(`http://127.0.0.1:${server.address().port}/`); page.on('console', m => console.log(m.text()));
  const n = await page.evaluate(async ({ sizes, keys, from, codec, avcC, width, height, fps, w, h, rate }) => {
    const { Recorder } = await import('/src/app/film/record.js'), R = await Recorder.open({ width: w, height: h, fps, ...(rate ? { rate } : {}) }), c = new OffscreenCanvas(w, h), g = c.getContext('2d', { alpha: false }); g.imageSmoothingQuality = 'high';
    const ready = [], alone = new Set(keys), D = new VideoDecoder({ output: f => ready.push(f), error: e => { failed = e; } }); let failed = null, n = 0, o = from; D.configure({ codec, description: new Uint8Array(avcC), codedWidth: width, codedHeight: height });
    const draw = async () => { while (ready.length) { const f = ready.shift(); g.drawImage(f, 0, 0, w, h); f.close(); R.add(c); await R.room(); n++; } if (failed) throw failed; };
    for (let i = 0; i < sizes.length; i += 30) {
      const lot = sizes.slice(i, i + 30), all = lot.reduce((a, b) => a + b, 0), bytes = await (await fetch('/film', { headers: { Range: `bytes=${o}-${o + all - 1}` } })).arrayBuffer(); let k = 0; o += all;
      lot.forEach((s, j) => { D.decode(new EncodedVideoChunk({ type: alone.has(i + j + 1) ? 'key' : 'delta', timestamp: Math.round((i + j) * 1e6 / fps), data: new Uint8Array(bytes, k, s) })); k += s; });
      while (D.decodeQueueSize > 6 || ready.length) { await draw(); await new Promise(ok => setTimeout(ok, 1)); }
    }
    await D.flush(); await draw(); D.close(); await fetch('/out', { method: 'POST', body: await R.close() }); return n;
  }, { sizes: P.sizes, keys: P.keys, from: P.from, codec: h265 ? 'hvc1.1.6.L156.B0' : 'avc1.' + [...avcC.subarray(1, 4)].map(v => v.toString(16).padStart(2, '0')).join(''), avcC: [...avcC], width: P.width, height: P.height, fps: P.fps, w, h, rate: +rate || 0 });
  const Q = piece(out); if (n !== P.sizes.length || Q.sizes.length !== n || Q.width !== w || Q.height !== h) throw new Error(`${n} pictures of ${P.sizes.length} arrived`);
  console.log(`${out}: ${n} pictures of ${w} by ${h}, ${(fs.statSync(out).size / 1048576).toFixed(1)} MB, ${((Date.now() - t0) / 1000).toFixed(0)} s`);
} finally { await browser.close(); server.close(); }
