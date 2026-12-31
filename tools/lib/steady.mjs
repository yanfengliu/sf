// Vite plugin: one session's files as they are on disk, everybody else's as last committed. `role` may be a list of roles. With null everything comes from the last commit, which is how the site is published.
// So nobody's half-finished edit ever reaches somebody else's page or the people who look at the city. The same goes for the data in public/world/: other roles' files are handed out as they were released with their last commit, one's own and those never released as they lie on disk. Nothing watches them, so a file that has just been written is there at the next request, and one that is missing is a 404 and not the city's page.
import fs from 'node:fs'; import path from 'node:path'; import { ROOT, RELEASED, owner, maker, changed, git } from '../own.mjs';
const PART = /^(src\/|regions\/|index\.html$|stage\.html$)/, rel = id => path.relative(ROOT, id.split('?')[0]).replaceAll('\\', '/');

// What has to wait for somebody else's work, in tools/held.json: a whole commit ("commit 820fb07": "why") or one file of it, where a list switches something on ("file src/world/buildings/known.js 820fb07": "why"). Those files go out as they were before it. -> Map file -> where to take it from
export function before() {
  const m = new Map(); for (const [k, why] of Object.entries(JSON.parse(fs.readFileSync(path.join(ROOT, 'tools/held.json'), 'utf8')))) { const [, one, c] = /^(?:commit|file (\S+)) (\w+)$/.exec(k) ?? []; if (!c) continue; const id = git('rev-parse', c).trim(); for (const l of git('diff-tree', '--no-commit-id', '--name-status', '-r', c).trim().split('\n')) { const [s, f] = l.split('\t'); if (s === 'A' || !PART.test(f) || one && f !== one) continue; /* nobody asks for a file that was new in it */ const last = git('log', '-1', '--format=%H', '--', f).trim(); if (last !== id) throw new Error(`${f} was changed again after ${c}, which is held back (${why})`); m.set(f, c + '^'); } }
  return m;
}

// Where a file of the page comes from. state: how it differs from the last commit when the page was asked for (undefined: not at all), at: when it was last written, looked: when the page was asked for.
// Files are read long after that. Whoever begins to edit one in between would otherwise get half of their work into somebody else's page.
export const from = (state, own, at, looked) => state === '??' ? 'nowhere' : state || !own && !(at <= looked) ? 'commit' : 'disk';

export function steady(role = null) {
  let key = null, open = new Map(), building = false, back = new Map(), head = 'HEAD', looked = 0; const committed = f => git('show', head + ':' + f), mine = f => !PART.test(f) || [role].flat().includes(owner(f)), written = f => fs.statSync(path.join(ROOT, f), { throwIfNoEntry: false })?.mtimeMs;
  const look = () => { looked = Date.now(); head = git('rev-parse', 'HEAD').trim(); open = new Map(changed().filter(([, f]) => PART.test(f) && ![role].flat().includes(owner(f))).map(([s, f]) => [f, s])); const k = head + [...open].map(q => q.join(' ') + (written(q[0]) ?? '')).join('|'), fresh = k !== key; key = k; return fresh; };
  return {
    name: 'steady', enforce: 'pre', config(_, env) { building = env.command === 'build'; }, buildStart() { if (building) look(); if (building && !role) back = before(); }, hotUpdate: () => [], // the page is never reloaded behind anybody's back
    configureServer(server) { look();
      server.middlewares.use((q, s, next) => { let f; try { f = path.posix.normalize(decodeURIComponent(q.url.split('?')[0])).replace(/^\/+/, ''); } catch { return next(); } if (!f.startsWith('world/')) return next(); const own = role && [role].flat().includes(maker(f)); let p, t; for (const d of own ? [path.join(ROOT, 'public')] : [RELEASED, path.join(ROOT, 'public')]) { p = path.join(d, f); t = fs.statSync(p, { throwIfNoEntry: false }); if (t?.isFile()) break; t = null; } if (!t) { s.writeHead(404).end(); return; } const tag = `"${t.size.toString(36)}-${Math.round(t.mtimeMs).toString(36)}"`, h = { 'Content-Type': { webp: 'image/webp', avif: 'image/avif' }[f.split('.').pop()] ?? 'application/octet-stream', ETag: tag, 'Cache-Control': 'no-cache' }; if (q.headers['if-none-match'] === tag) { s.writeHead(304, h).end(); return; } s.writeHead(200, { ...h, 'Content-Length': t.size }); if (q.method === 'HEAD') { s.end(); return; } fs.createReadStream(p).on('error', () => s.destroy()).pipe(s); });
      server.middlewares.use((q, s, next) => { if (/\.html|\/(\?|$)/.test(q.url) && /html/.test(q.headers.accept ?? '') && look()) for (const e of Object.values(server.environments)) e.moduleGraph.invalidateAll(); next(); }); },
    resolveId(from, by) { if (!by || !/^[./]/.test(from)) return null; const p = from[0] === '/' ? path.join(ROOT, from) : path.resolve(path.dirname(by.split('?')[0]), from.split('?')[0]); return open.get(rel(p)) === 'D' ? p.replaceAll('\\', '/') : null; },
    load(id) {
      const f = rel(id), s = open.get(f); if (back.has(f)) return git('show', back.get(f) + ':' + f); const own = mine(f), where = from(s, own, own ? 0 : written(f), looked); if (where === 'disk') return null; if (where === 'commit') return committed(f); if (f.startsWith('regions/')) return 'export default null;'; // a region file nobody has committed yet: as if it were not there
      const m = `${f} belongs to ${owner(f)} and is not committed yet`; if (building) throw new Error(m); return `throw new Error(${JSON.stringify(m)});`;
    },
    transformIndexHtml: { order: 'pre', handler(html, c) { const f = rel(c.filename); return open.has(f) && open.get(f) !== '??' ? committed(f) : html; } },
  };
}
// The state of everything the page is made of in the last commit, and whose changes are not in it.
export const commitKey = () => git('rev-parse', 'HEAD:src', 'HEAD:regions', 'HEAD:index.html').trim() + [...before()].join(' ');
export const leftOut = () => { const n = {}; for (const [, f] of changed()) if (PART.test(f)) n[owner(f)] = (n[owner(f)] ?? 0) + 1; return Object.entries(n).map(([k, v]) => `${k} ${v}`).join(', '); };
