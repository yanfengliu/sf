// The page people look at while work goes on. It serves a copy, so half-finished edits in src/ never reach it.
//   node tools/live.mjs           serve the copy on port 5210
//   node tools/live.mjs publish   bring the copy up to date; open pages then offer to reload
import fs from 'node:fs'; import path from 'node:path'; import { fileURLToPath } from 'node:url';
const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..'), LIVE = path.join(ROOT, '.cache', 'live');

function* files(dir, base = dir) { for (const f of fs.existsSync(dir) ? fs.readdirSync(dir, { withFileTypes: true }) : []) { const p = path.join(dir, f.name); if (f.isDirectory()) yield* files(p, base); else yield path.relative(base, p); } }
const same = (a, b) => { const s = fs.statSync(a), t = fs.existsSync(b) && fs.statSync(b); return t && t.size === s.size && Math.abs(t.mtimeMs - s.mtimeMs) < 2; };
export function publish() {
  let n = 0; for (const d of ['public', 'src']) { // data goes first, so new code never meets old data
    for (const f of files(path.join(ROOT, d))) { if (f === 'stamp.txt') continue; const a = path.join(ROOT, d, f), b = path.join(LIVE, d, f); if (same(a, b)) continue; fs.mkdirSync(path.dirname(b), { recursive: true }); fs.copyFileSync(a, b); const s = fs.statSync(a); fs.utimesSync(b, s.atime, s.mtime); n++; }
  }
  fs.copyFileSync(path.join(ROOT, 'index.html'), path.join(LIVE, 'index.html')); fs.writeFileSync(path.join(LIVE, 'public', 'stamp.txt'), String(Date.now())); return n;
}
if (process.argv[2] === 'publish') console.log(publish(), 'files updated');
else {
  if (!fs.existsSync(path.join(LIVE, 'index.html'))) publish(); const { createServer } = await import('vite');
  const s = await createServer({ configFile: false, root: LIVE, cacheDir: path.join(ROOT, '.cache', 'live-deps'), optimizeDeps: { include: ['three', 'earcut'] }, server: { host: '127.0.0.1', port: 5210, strictPort: true, hmr: false, fs: { allow: [ROOT] } } }); await s.listen(); s.printUrls();
}
