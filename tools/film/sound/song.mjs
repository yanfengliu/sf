// Puts a piece of a recording one owns under a finished film. The recording is only read; neither it nor the film with it belongs into Git (.gitignore keeps both out), and a film with somebody else's music needs a licence before it is shown in public.
//   node tools/film/sound/song.mjs "renders/Ask Me Why.mp3" 2:13 3:23 film.mp4 film-with-music.mp4 [--in 0.35] [--out 1.6]
//   await piece('song.flac', 133, 203, { rise: 0.35, fall: 1.6 }) → { L, R, rate, whole }     whole: seconds of the whole recording
// A browser unpacks it: MP3, FLAC, WAV, Opus and Vorbis in the one that also records the films, AAC (.m4a) in an installed Chrome. Nothing is made louder or flatter: what was soft stays soft. --in and --out: seconds in which the music rises and fades at the ends of the piece.
import fs from 'node:fs'; import http from 'node:http'; import { pathToFileURL } from 'node:url'; import { into } from './into.mjs'; import { RATE } from './dsp.mjs';

export const second = s => { const p = String(s).split(':').map(Number); if (!p.length || p.some(v => !Number.isFinite(v) || v < 0)) throw new Error(`"${s}" is no time: write 2:13 or 133`); return p.reduce((a, v) => a * 60 + v, 0); };
const bell = u => 0.5 - 0.5 * Math.cos(Math.PI * Math.min(1, Math.max(0, u)));

async function unpack(file, from, to, channel) {
  const { chromium } = await import('playwright'); let got = null; const server = http.createServer((q, r) => { if (q.method === 'POST') { const L = []; q.on('data', c => L.push(c)); q.on('end', () => { got = Buffer.concat(L); r.end(); }); } else if (q.url === '/song') { r.setHeader('content-type', 'application/octet-stream'); fs.createReadStream(file).pipe(r); } else { r.setHeader('content-type', 'text/html'); r.end('<!doctype html><title>song</title>'); } }); await new Promise(ok => server.listen(0, '127.0.0.1', ok)); let b = null;
  try {
    b = await chromium.launch({ channel, headless: true }); const p = await b.newPage(); await p.goto(`http://127.0.0.1:${server.address().port}/`);
    const whole = await p.evaluate(async ({ rate, from, to }) => { const c = new OfflineAudioContext(2, 1, rate), S = await c.decodeAudioData(await (await fetch('/song')).arrayBuffer()), a = Math.round(from * rate), n = Math.round((to - from) * rate), y = new Float32Array(n * 2); for (const k of [0, 1]) { const x = S.getChannelData(Math.min(k, S.numberOfChannels - 1)).subarray(a, a + n); y.set(x, k * n); } await fetch('/piece', { method: 'POST', body: new Blob([y]) }); return S.duration; }, { rate: RATE, from, to });
    const y = new Float32Array(new Uint8Array(got).buffer), n = y.length >> 1; return { L: y.slice(0, n), R: y.slice(n), rate: RATE, whole };
  } finally { await b?.close(); server.close(); server.closeAllConnections?.(); }
}
export async function piece(file, from, to, { rise = 0.35, fall = 1.6 } = {}) {
  if (!(to > from)) throw new Error('the piece ends before it begins'); let S = null, why = null; for (const channel of ['chromium', 'chrome']) try { S = await unpack(file, from, to, channel); break; } catch (e) { why ??= e; } if (!S) throw new Error(`no browser here can unpack ${file}: ${String(why.message).split('\n')[0]}`); if (S.whole < to - 0.05) throw new Error(`the recording is only ${S.whole.toFixed(1)} s long, the piece would end at ${to}`);
  const n = S.L.length; for (const x of [S.L, S.R]) for (let i = 0; i < n; i++) x[i] *= bell(i / RATE / Math.max(1e-3, rise)) * bell((n - 1 - i) / RATE / Math.max(1e-3, fall)); return S;
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  const a = process.argv.slice(2), o = {}, pos = []; for (let i = 0; i < a.length; i++) if (a[i].startsWith('--')) o[a[i].slice(2)] = +a[++i]; else pos.push(a[i]); const [song, from, to, film, out] = pos; if (!out) { console.log('node tools/film/sound/song.mjs <recording> <from> <to> <film.mp4> <new film.mp4> [--in 0.35] [--out 1.6]'); process.exit(1); }
  const S = await piece(song, second(from), second(to), { rise: o.in, fall: o.out }), r = await into(film, S, out); console.log(`${out}: ${r.pictures} pictures, ${r.seconds?.toFixed?.(2) ?? r.seconds} s, music from ${from} to ${to} of ${S.whole.toFixed(0)} s, packed as ${r.codec}, highest peak ${r.top?.toFixed?.(1)} dB`);
}
