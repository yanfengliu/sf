// A test page of your own: your edits as they are on disk, and everybody else's files as last committed. A half-finished edit of another session never breaks your page.
//   node tools/desk.mjs <role>            keeps running (start it in the background): the page, and a capture browser for tools/shot.mjs
//   node tools/desk.mjs <role> --page     the page only
// The page is on port 5300 + n, captures on 5400 + n (SF_PORT for tools/shot.mjs and the tests); n is the role's number in owners.json, regions count from 20.
// A commit of somebody else shows after the next reload. The capture page closes after ten quiet minutes, since every open page holds gigabytes on the graphics card, and opens again when asked.
import path from 'node:path'; import fs from 'node:fs'; import { spawn } from 'node:child_process'; import { createServer } from 'vite'; import { ROOT, owner, roles, numberOf, changed, git } from './own.mjs';
const role = process.argv[2]; if (!roles().includes(role)) { console.error(`node tools/desk.mjs <role>. Roles: ${roles().join(', ')}`); process.exit(2); }
const n = numberOf(role), page = 5300 + n, shots = 5400 + n, PART = /^(src\/|regions\/|index\.html$|stage\.html$)/, rel = id => path.relative(ROOT, id.split('?')[0]).replaceAll('\\', '/');

function steady() {
  let key = null, open = new Map(); const committed = f => git('show', 'HEAD:' + f);
  const look = () => { open = new Map(changed().filter(([, f]) => PART.test(f) && owner(f) !== role).map(([s, f]) => [f, s])); const k = git('rev-parse', 'HEAD') + [...open].map(q => q.join(' ') + (fs.statSync(path.join(ROOT, q[0]), { throwIfNoEntry: false })?.mtimeMs ?? '')).join('|'), fresh = k !== key; key = k; return fresh; };
  return {
    name: 'steady', enforce: 'pre',
    configureServer(server) { look(); server.middlewares.use((q, s, next) => { if (/\.html|\/(\?|$)/.test(q.url) && /html/.test(q.headers.accept ?? '') && look()) for (const e of Object.values(server.environments)) e.moduleGraph.invalidateAll(); next(); }); },
    resolveId(from, by) { if (!by || !/^[./]/.test(from)) return null; const p = from[0] === '/' ? path.join(ROOT, from) : path.resolve(path.dirname(by.split('?')[0]), from.split('?')[0]); return open.get(rel(p)) === 'D' ? p.replaceAll('\\', '/') : null; },
    load(id) { const f = rel(id), s = open.get(f); if (!s) return null; if (s === '??') return `throw new Error(${JSON.stringify(`${f} belongs to ${owner(f)} and is not committed yet`)});`; return committed(f); },
    transformIndexHtml: { order: 'pre', handler(html, c) { const f = rel(c.filename); return open.has(f) && open.get(f) !== '??' ? committed(f) : html; } },
  };
}
const server = await createServer({ root: ROOT, cacheDir: path.join(ROOT, '.cache/vite', role.replace(':', '-')), server: { host: '127.0.0.1', port: page, strictPort: true, hmr: { overlay: false } /* a broken file of somebody else must not cover the picture */ }, plugins: [steady()], logLevel: 'warn' }); await server.listen();
console.log(`${role}: http://localhost:${page}/`);
if (!process.argv.includes('--page')) { const c = spawn(process.execPath, [path.join(ROOT, 'tools/shotd.mjs')], { cwd: ROOT, stdio: 'inherit', windowsHide: true, env: { ...process.env, SF_PORT: String(shots), SF_URL: `http://localhost:${page}/?still=1`, SF_IDLE: '10', SF_PARENT: String(process.pid) } }); console.log(`captures: SF_PORT=${shots} node tools/shot.mjs <view>`); const stop = () => { c.kill(); process.exit(); }; process.on('SIGINT', stop); process.on('SIGTERM', stop); }
