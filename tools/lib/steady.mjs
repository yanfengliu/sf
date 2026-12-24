// Vite plugin: one session's files as they are on disk, everybody else's as last committed. `role` may be a list of roles. With null everything comes from the last commit, which is how the site is published.
// So nobody's half-finished edit ever reaches somebody else's page or the people who look at the city.
import fs from 'node:fs'; import path from 'node:path'; import { ROOT, owner, changed, git } from '../own.mjs';
const PART = /^(src\/|regions\/|index\.html$|stage\.html$)/, rel = id => path.relative(ROOT, id.split('?')[0]).replaceAll('\\', '/');

export function steady(role = null) {
  let key = null, open = new Map(), building = false; const committed = f => git('show', 'HEAD:' + f);
  const look = () => { open = new Map(changed().filter(([, f]) => PART.test(f) && ![role].flat().includes(owner(f))).map(([s, f]) => [f, s])); const k = git('rev-parse', 'HEAD') + [...open].map(q => q.join(' ') + (fs.statSync(path.join(ROOT, q[0]), { throwIfNoEntry: false })?.mtimeMs ?? '')).join('|'), fresh = k !== key; key = k; return fresh; };
  return {
    name: 'steady', enforce: 'pre', config(_, env) { building = env.command === 'build'; }, buildStart() { if (building) look(); }, hotUpdate: () => [], // the page is never reloaded behind anybody's back
    configureServer(server) { look(); server.middlewares.use((q, s, next) => { if (/\.html|\/(\?|$)/.test(q.url) && /html/.test(q.headers.accept ?? '') && look()) for (const e of Object.values(server.environments)) e.moduleGraph.invalidateAll(); next(); }); },
    resolveId(from, by) { if (!by || !/^[./]/.test(from)) return null; const p = from[0] === '/' ? path.join(ROOT, from) : path.resolve(path.dirname(by.split('?')[0]), from.split('?')[0]); return open.get(rel(p)) === 'D' ? p.replaceAll('\\', '/') : null; },
    load(id) {
      const f = rel(id), s = open.get(f); if (!s) return null; if (s !== '??') return committed(f); if (f.startsWith('regions/')) return 'export default null;'; // a region file nobody has committed yet: as if it were not there
      const m = `${f} belongs to ${owner(f)} and is not committed yet`; if (building) throw new Error(m); return `throw new Error(${JSON.stringify(m)});`;
    },
    transformIndexHtml: { order: 'pre', handler(html, c) { const f = rel(c.filename); return open.has(f) && open.get(f) !== '??' ? committed(f) : html; } },
  };
}
// The state of everything the page is made of in the last commit, and whose changes are not in it.
export const commitKey = () => git('rev-parse', 'HEAD:src', 'HEAD:regions', 'HEAD:index.html').trim();
export const leftOut = () => { const n = {}; for (const [, f] of changed()) if (PART.test(f)) n[owner(f)] = (n[owner(f)] ?? 0) + 1; return Object.entries(n).map(([k, v]) => `${k} ${v}`).join(', '); };
