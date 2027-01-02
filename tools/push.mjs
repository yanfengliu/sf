// One command for a push, so that it follows every finished piece and is not saved up.
//   node tools/push.mjs [--dry 1] [--pages 0] [--at-once 6] [--port 5216]
// It takes the last commit, whatever else lies unfinished in the folder, and pushes exactly that one:
//   1. origin/main holds nothing this folder does not know
//   2. what would leave this computer: no user name, home folder, address or key in any added line or message, no file over 512 KB, nothing from folders that stay here
//   3. the site can be built from it (tools/weigh.mjs)
//   4. every test that needs no page, side by side, in a copy of the commit: .cache/push/copy
//   5. the tests that use a page as a visitor does, on that copy, in the queue of the graphics card. --pages 0 leaves them out, and the last line says so
//   6. git push origin <commit>:main
// One run names everything that is wrong; only when nothing is, it pushes. What the tests said lies in .cache/push/*.txt. --dry 1: everything but the push
import fs from 'node:fs'; import os from 'node:os'; import path from 'node:path'; import { execFileSync, spawn } from 'node:child_process'; import { createRequire } from 'node:module'; import { pathToFileURL } from 'node:url'; import { ROOT, RELEASED } from './own.mjs';

export const STAY = /^(data|public\/world|renders|\.cache|docs\/devlog|node_modules|dist|tools\/build)\//, MOST = 512 * 1024, PAGES = ['clicktest', 'navtest', 'walktest', 'maptest', 'insidetest button', 'playtest civic 9,14,22'];
const SLOW = ['soundtest', 'rooftest', 'folkdrawtest', 'facetest', 'cabintest', 'hilltest'], HOME = path.join(ROOT, '.cache/push'), COPY = path.join(HOME, 'copy');

// What must not leave: a function that returns the piece of a line that gives somebody away, or null. The owner's name is fine where it is part of the address of this repository.
export function finder({ user = '', name = '', email = '', owner = '' }) {
  const esc = s => s.replace(/[.*+?^${}()|[\]\\]/g, '\\$&'), words = [...name.split(/\s+/), /[a-z]/i.test(user) ? user : ''].filter(w => w.length > 3).map(esc);
  const person = new RegExp(['[A-Z]:[/\\\\]+Users[/\\\\]', 'App[D]ata', user && `[/\\\\]${esc(user)}\\b`, email && esc(email), '[a-z0-9._%+-]+@(gmail|outlook|yahoo|hotmail|icloud)\\.', ...words].filter(Boolean).join('|'), 'i');
  const key = /-----BEGIN [A-Z ]*PRIVATE KEY|\bAKIA[0-9A-Z]{16}\b|\bAIza[\w-]{35}|\bgh[pousr]_\w{36}|\bgithub_pat_\w{40}|\bsk-[\w-]{24,}|\bxox[baprs]-[\w-]{10,}|\b([Pp]assword|[Ss]ecret|[Aa]pi_?[Kk]ey|[Tt]oken)\s*[=:]\s*['"][^'"\s]{12,}['"]/;
  const own = owner && new RegExp('github\\.com[/:]' + esc(owner), 'gi');
  return line => { const l = own ? line.replace(own, '') : line, m = person.exec(l) ?? key.exec(l); return m && l.slice(Math.max(0, m.index - 30), m.index + m[0].length + 20); };
}

const git = (...a) => execFileSync('git', a, { cwd: ROOT, encoding: 'utf8', maxBuffer: 1 << 30, stdio: ['ignore', 'pipe', 'ignore'] }), config = k => { try { return git('config', k).trim(); } catch { return ''; } };

// Every line that any of the commits adds: what a later commit took away again leaves with the history all the same.
async function leaving(range) {
  const find = finder({ user: os.userInfo().username, name: config('user.name'), email: config('user.email'), owner: /github\.com[/:]([^/]+)/.exec(config('remote.origin.url'))?.[1] }), bad = [], p = spawn('git', ['log', '-p', '-U0', '--no-color', '--no-ext-diff', range], { cwd: ROOT, stdio: ['ignore', 'pipe', 'ignore'] }); let rest = '', file = '';
  for await (const d of p.stdout.setEncoding('utf8')) { const L = (rest + d).split('\n'); rest = L.pop(); for (const l of L) if (l.startsWith('+++ ')) file = l.slice(6); else { const hit = (l[0] === '+' || l.startsWith('    ')) && find(l); if (hit) bad.push(`${file}: ${hit}`); } }
  for (const f of git('diff', '--name-only', range).split('\n')) if (STAY.test(f)) bad.push(`${f} stays here`);
  const ids = git('rev-list', '--objects', range), big = execFileSync('git', ['cat-file', '--batch-check=%(objecttype) %(objectsize) %(rest)'], { cwd: ROOT, input: ids, encoding: 'utf8', maxBuffer: 1 << 30 }); for (const l of big.split('\n')) { const [kind, size, ...name] = l.split(' '); if (kind === 'blob' && +size > MOST) bad.push(`${name.join(' ')} has ${(size / 1024).toFixed(0)} KB`); }
  return [...new Set(bad)];
}

// The commit by itself. Libraries and data are linked into it; the links go first before an old copy is removed, so that nothing behind them is touched.
function layOut(sha) {
  const mark = path.join(COPY, '.sha'), LINKS = ['node_modules', 'data', 'public/world']; if (fs.existsSync(mark) && fs.readFileSync(mark, 'utf8') === sha) return;
  const unlink = d => { const s = fs.lstatSync(d, { throwIfNoEntry: false }); if (s?.isSymbolicLink()) fs.unlinkSync(d); else if (s?.isDirectory()) for (const n of fs.readdirSync(d)) { const q = path.join(d, n); if (fs.lstatSync(q).isSymbolicLink()) fs.unlinkSync(q); } };
  for (const l of LINKS) unlink(path.join(COPY, l)); if (fs.existsSync(COPY)) { const left = fs.readdirSync(COPY, { recursive: true, withFileTypes: true }).find(e => e.isSymbolicLink()); if (left) throw new Error(`a link is left in ${COPY}: ${left.name}`); fs.rmSync(COPY, { recursive: true, force: true }); }
  fs.mkdirSync(COPY, { recursive: true }); execFileSync('git', ['archive', '--format=tar', '-o', COPY + '.tar', sha], { cwd: ROOT }); execFileSync('tar', ['-xf', '../copy.tar'], { cwd: COPY }); fs.rmSync(COPY + '.tar');
  for (const l of LINKS) { const from = path.join(ROOT, l), to = path.join(COPY, l); if (!fs.existsSync(from)) continue; if (!fs.existsSync(to)) { fs.mkdirSync(path.dirname(to), { recursive: true }); fs.symlinkSync(from, to, 'junction'); } else for (const n of fs.readdirSync(from)) if (!fs.existsSync(path.join(to, n))) fs.symlinkSync(path.join(from, n), path.join(to, n), fs.statSync(path.join(from, n)).isDirectory() ? 'junction' : 'file'); }
  fs.writeFileSync(mark, sha);
}

const run = (what, cwd, env = {}, limit = 900) => new Promise(ok => { const t0 = Date.now(), [name, ...more] = what.split(' '), out = fs.createWriteStream(path.join(HOME, name + '.txt')), p = spawn(process.execPath, [`tools/${name}.mjs`, ...more], { cwd, env: { ...process.env, ...env }, windowsHide: true }); let s = ''; for (const o of [p.stdout, p.stderr]) o.on('data', d => { s += d; out.write(d); }); const late = setTimeout(() => p.kill(), limit * 1000); p.on('exit', c => { clearTimeout(late); out.end(); const why = s.split('\n').find(l => /Error|WRONG|FAIL|not ok/.test(l)) ?? s.trim().split('\n').at(-1); console.log(c === 0 ? 'ok    ' : 'WRONG ', what, `${((Date.now() - t0) / 1000).toFixed(0)} s`, c === 0 ? '' : why.trim().slice(0, 240)); ok(c === 0 ? null : what); }); });

// A page of the copy, with the data as they were released.
async function serve(port) {
  const req = createRequire(path.join(ROOT, 'package.json')), { createServer } = await import(pathToFileURL(path.join(path.dirname(req.resolve('vite/package.json')), 'dist/node/index.js')).href), TYPE = { webp: 'image/webp', avif: 'image/avif' };
  const data = { name: 'released data', configureServer(s) { s.middlewares.use((q, r, next) => { const f = path.posix.normalize(decodeURIComponent(q.url.split('?')[0])).replace(/^\/+/, ''); if (!f.startsWith('world/')) return next(); for (const d of [RELEASED, path.join(ROOT, 'public')]) { const p = path.join(d, f), t = fs.statSync(p, { throwIfNoEntry: false }); if (!t?.isFile()) continue; r.writeHead(200, { 'Content-Type': TYPE[f.split('.').pop()] ?? 'application/octet-stream', 'Content-Length': t.size, 'Cache-Control': 'no-cache' }); fs.createReadStream(p).on('error', () => r.destroy()).pipe(r); return; } r.writeHead(404).end(); }); } };
  const s = await createServer({ root: COPY, configFile: false, publicDir: false, cacheDir: path.join(ROOT, '.cache/vite/push'), server: { host: '127.0.0.1', port, strictPort: true, hmr: false, watch: null, fs: { strict: false } }, logLevel: 'error', plugins: [data] }); await s.listen(); return s;
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  const opt = (k, d) => { const i = process.argv.indexOf('--' + k); return i < 0 ? d : process.argv[i + 1]; }, port = +opt('port', 5216); fs.mkdirSync(HOME, { recursive: true });
  if (opt('only-pages', 0)) { const s = await serve(port), wrong = []; for (const t of PAGES) wrong.push(await run(t, COPY, { SF_PAGE: `http://localhost:${port}` }, 480)); await s.close(); process.exit(wrong.some(Boolean) ? 1 : 0); }
  git('fetch', 'origin', 'main'); const sha = git('rev-parse', 'HEAD').trim(), range = `origin/main..${sha}`, wrong = [], behind = +git('rev-list', '--count', `${sha}..origin/main`), ahead = +git('rev-list', '--count', range);
  console.log(`${sha.slice(0, 8)}: ${ahead} commits to push`); if (behind) { console.log(`WRONG  origin/main has ${behind} commits this folder does not know: fetch and merge them first`); process.exit(1); } if (!ahead) process.exit(0);
  const bad = await leaving(range); fs.writeFileSync(path.join(HOME, 'leaving.txt'), bad.join('\n')); console.log(bad.length ? `WRONG  ${bad.length} things must not leave this computer, the list is in .cache/push/leaving.txt` : 'ok     nothing private and nothing too large leaves this computer'); if (bad.length) wrong.push('leaving');
  layOut(sha); const all = fs.readdirSync(path.join(COPY, 'tools')).filter(f => f.endsWith('test.mjs')), plain = all.filter(f => !/playwright|chromium|puppeteer|shotd/.test(fs.readFileSync(path.join(COPY, 'tools', f), 'utf8'))).map(f => f.slice(0, -4)).sort((a, b) => SLOW.includes(b) - SLOW.includes(a));
  const Q = ['weigh ' + sha, ...plain], many = +opt('at-once', Math.max(2, Math.min(10, Math.floor(os.freemem() / 1.2e9)))); console.log(`${plain.length} tests without a page, ${many} at a time`); await Promise.all(Array.from({ length: many }, async () => { while (Q.length) { const q = Q.shift(), w = await run(q, q.startsWith('weigh') ? ROOT : COPY); if (w) wrong.push(w); } }));
  const pages = +opt('pages', 1); if (pages) { const c = await new Promise(ok => spawn(process.execPath, ['tools/heavy.mjs', 'gpu', '--first', '1', '--as', 'lead', '--', 'node', 'tools/push.mjs', '--only-pages', '1', '--port', port], { cwd: ROOT, stdio: 'inherit', windowsHide: true }).on('exit', ok)); if (c) wrong.push('pages'); }
  if (wrong.length) { console.log('not pushed. Wrong: ' + wrong.join(', ')); process.exit(1); }
  if (+opt('dry', 0)) { console.log('everything is right; not pushed, because of --dry'); process.exit(0); }
  execFileSync('git', ['push', 'origin', `${sha}:main`], { cwd: ROOT, stdio: 'inherit' }); const there = git('ls-remote', 'origin', 'main').split(/\s/)[0]; console.log(there === sha ? `pushed: origin/main is ${sha.slice(0, 8)} now, ${ahead} commits${pages ? '' : '. The tests with a page were left out'}` : `WRONG  origin/main is ${there.slice(0, 8)}`); process.exit(there === sha ? 0 : 1);
}
