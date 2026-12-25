// The finished site: bundles the page and hands it out together with the data in public/.
//   node tools/site.mjs [port] [names]     build and serve it, to try out what publishing would bring; names: functions keep their names, for looking at what takes time (tools/visit.mjs <address> again profile)
// It is built from the last commit, never from files somebody is still working on.
import fs from 'node:fs'; import http from 'node:http'; import path from 'node:path'; import zlib from 'node:zlib'; import { fileURLToPath } from 'node:url'; import { steady } from './lib/steady.mjs'; import { checkNames } from './names.mjs'; import { PUB, RELEASED } from './own.mjs';
export const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
export function* files(dir, base = dir) { for (const f of fs.existsSync(dir) ? fs.readdirSync(dir, { withFileTypes: true }) : []) { const p = path.join(dir, f.name); if (f.isDirectory()) yield* files(p, base); else yield path.relative(base, p).replaceAll('\\', '/'); } }

// Scripts and page into `out`, small copies beside them for browsers that take brotli. The data stays where it is.
export async function build(out, { names = false } = {}) {
  const { build: run } = await import('vite'); await run({ root: ROOT, logLevel: 'warn', plugins: [steady(), checkNames()], worker: { plugins: () => [steady(), checkNames()] }, build: { outDir: out, emptyOutDir: true, copyPublicDir: false, minify: !names } });
  for (const f of files(out)) if (/\.(js|css|html|svg)$/.test(f)) { const b = fs.readFileSync(path.join(out, f)); fs.writeFileSync(path.join(out, f + '.br'), zlib.brotliCompressSync(b, { params: { [zlib.constants.BROTLI_PARAM_QUALITY]: 9, [zlib.constants.BROTLI_PARAM_SIZE_HINT]: b.length } })); } return out;
}

const TYPE = { html: 'text/html; charset=utf-8', js: 'text/javascript; charset=utf-8', css: 'text/css; charset=utf-8', svg: 'image/svg+xml', webp: 'image/webp', avif: 'image/avif', jpg: 'image/jpeg', png: 'image/png', txt: 'text/plain; charset=utf-8', json: 'application/json' };
// dirs: looked through in this order. Names with a fingerprint (assets/) never change and may be kept for good; everything else is asked for again, and answered with "still the same" where that is so.
// `sent` on the server that comes back counts the bytes handed out so far.
export function serve(dirs, port, host = '127.0.0.1') {
  const tally = { sent: 0 };
  const answer = (q, r) => {
    let name; try { name = path.posix.normalize(decodeURIComponent(new URL(q.url, 'http://x').pathname)).replace(/^\/+/, '') || 'index.html'; } catch { r.writeHead(400).end(); return; } if (name.startsWith('..') || !/^(GET|HEAD)$/.test(q.method)) { r.writeHead(name.startsWith('..') ? 403 : 405).end(); return; }
    for (const d of dirs) { const p = path.join(d, name); let s; try { s = fs.statSync(p); } catch { continue; } if (!s.isFile() || name.endsWith('.br')) continue;
      const fixed = name.startsWith('assets/'), tag = `"${s.size.toString(36)}-${Math.round(s.mtimeMs).toString(36)}"`, h = { 'Content-Type': TYPE[name.split('.').pop()] ?? 'application/octet-stream', ETag: tag, 'Cache-Control': fixed ? 'public, max-age=31536000, immutable' : 'no-cache', Vary: 'Accept-Encoding' }; if (q.headers['if-none-match'] === tag) { r.writeHead(304, h).end(); return; }
      let send = p, size = s.size; if (/\bbr\b/.test(q.headers['accept-encoding'] ?? '') && fs.existsSync(p + '.br')) { send = p + '.br'; size = fs.statSync(send).size; h['Content-Encoding'] = 'br'; } r.writeHead(200, { ...h, 'Content-Length': size }); if (q.method === 'HEAD') { r.end(); return; } tally.sent += size; fs.createReadStream(send).on('error', () => r.destroy()).pipe(r); return; }
    r.writeHead(404, { 'Content-Type': 'text/plain; charset=utf-8' }).end('no such file');
  };
  return new Promise((ok, no) => { const s = http.createServer(answer); Object.defineProperty(s, 'sent', { get: () => tally.sent }); s.keepAliveTimeout = 60000; s.on('error', no); s.listen(port, host, () => ok(s)); });
}
if (process.argv[1] && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url)) { const t = Date.now(), names = process.argv.includes('names'), out = await build(path.join(ROOT, '.cache', names ? 'site-names' : 'site'), { names }); console.log(`built in ${((Date.now() - t) / 1000).toFixed(1)} s`); const port = +(process.argv[2] || 5212); await serve([out, RELEASED, PUB], port); console.log(`http://127.0.0.1:${port}/`); }
