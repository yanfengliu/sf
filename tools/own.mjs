// Many sessions work in this one folder, on main, at the same time. Each file has exactly one owner (owners.json), and nobody edits or commits another owner's files.
//   node tools/own.mjs who <path> ...            whose files these are
//   node tools/own.mjs mine <role>               what has changed: yours, and what others have open
//   node tools/own.mjs commit <role> "title" ["more text" ...]     commits all your changed files and nothing else, and releases your data files with them
//   Append --files path ... for an exact subset. Data stays local if other files of that role remain open.
//   node tools/own.mjs release <role>            only the data: what your scripts wrote into public/ now goes to everybody else's page and to the published city
//   node tools/own.mjs check                     the table itself: every pattern still fits something, no two owners tie
//   node tools/own.mjs ask <from> <to> "text"     a wish for another owner's files; it shows whenever that session runs `mine`
//   node tools/own.mjs urgent <from> <to> "text"  the same for something others are waiting for: the job queue (heavy.mjs) reads it out as well, whenever that session starts a job
//   node tools/own.mjs tell <from> <to> "text"    news that asks for nothing (to: a role or all); `mine` shows it for three hours and then it is gone by itself
//   node tools/own.mjs done <number> ["answer"]   the wish is met (or not: say why); the answer goes back as news. News need no answer
// A role is a name of owners.json (engine, streets, life ...) or region:<name>, which owns regions/<name>/.
import fs from 'node:fs'; import path from 'node:path'; import { execFileSync } from 'node:child_process'; import { fileURLToPath } from 'node:url';
export const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const TABLE = JSON.parse(fs.readFileSync(path.join(ROOT, 'tools/owners.json'), 'utf8')), { about, number, made: MADE, ...LISTS } = TABLE; void about; delete MADE.about;
const rules = lists => Object.entries(lists).flatMap(([who, list]) => list.map(p => ({ who, p, bare: p.replace(/\*/g, '').length + (p.includes('*') ? 0 : 1000), re: new RegExp('^' + p.replace(/[.+^${}()|[\]\\]/g, '\\$&').replace(/\*\*/g, '\u0001').replace(/\*/g, '[^/]*').replace(/\u0001/g, '.*') + '$') }))), RULES = rules(LISTS), DATA = rules(MADE), first = (list, f) => { let best = null; for (const q of list) if (q.re.test(f) && (!best || q.bare > best.bare)) best = q; return best.who; };
export const owner = file => { const f = file.replaceAll('\\', '/'), r = /^regions\/([a-z0-9-]+)\//.exec(f); return r ? 'region:' + r[1] : first(RULES, f); };
// Data files (named as in public/): who makes them, and where the state that belongs to the last commit lies.
export const PUB = path.join(ROOT, 'public'), RELEASED = path.join(ROOT, '.cache/released'), maker = file => first(DATA, file.replaceAll('\\', '/'));
export function* under(dir, base = dir) { for (const f of fs.existsSync(dir) ? fs.readdirSync(dir, { withFileTypes: true }) : []) { const p = path.join(dir, f.name); if (f.isDirectory()) yield* under(p, base); else yield path.relative(base, p).replaceAll('\\', '/'); } }
const stat = p => fs.statSync(p, { throwIfNoEntry: false }), same = (a, b) => a && b && a.size === b.size && Math.abs(a.mtimeMs - b.mtimeMs) < 2;
// What a role has made anew, changed or taken away since it last released anything.
export const unreleased = role => role === 'lead' ? [] : [...new Set([...under(PUB), ...under(RELEASED)])].filter(f => maker(f) === role && !same(stat(path.join(PUB, f)), stat(path.join(RELEASED, f))));
export function release(role) { const list = unreleased(role); for (const f of list) { const a = path.join(PUB, f), b = path.join(RELEASED, f), s = stat(a); if (!s) { fs.unlinkSync(b); continue; } fs.mkdirSync(path.dirname(b), { recursive: true }); fs.copyFileSync(a, b + '.new'); fs.utimesSync(b + '.new', s.atime, s.mtime); fs.renameSync(b + '.new', b); } return list; }
const few = l => l.slice(0, 5).join(', ') + (l.length > 5 ? ` and ${l.length - 5} more` : '');
export const roles = () => [...Object.keys(number), ...(fs.existsSync(path.join(ROOT, 'regions')) ? fs.readdirSync(path.join(ROOT, 'regions'), { withFileTypes: true }).filter(d => d.isDirectory()).map(d => 'region:' + d.name) : [])];
export const numberOf = role => number[role] ?? 20 + roles().filter(r => r.startsWith('region:')).indexOf(role);
export const git = (...a) => execFileSync('git', ['-c', 'core.safecrlf=false', '-c', 'core.quotepath=false', ...a], { cwd: ROOT, encoding: 'utf8', maxBuffer: 1e9, stdio: ['ignore', 'pipe', 'pipe'] });
// [state, path] of everything that differs from the last commit; a renamed file counts as one gone and one new
export const changed = () => git('status', '--porcelain', '--no-renames', '-uall').split('\n').filter(Boolean).map(l => [l.slice(0, 2).trim(), l.slice(3).replace(/^"|"$/g, '')]);
// Match literal outstanding paths. An omitted path may be an unfinished asset
// or a different piece being checked by a helper for the same owner.
export function forCommit(role, changes, messages) {
  const all = changes.filter(([, f]) => owner(f) === role), sep = messages.indexOf('--files');
  if (sep < 0) return { mine: all, notes: messages, complete: true };
  const paths = messages.slice(sep + 1), names = new Set(paths);
  const mine = all.filter(([, f]) => names.has(f));
  if (!sep || !paths.length || paths.length !== names.size || mine.length !== paths.length)
    throw new Error('Give a title and distinct changed paths belonging to ' + role);
  return { mine, notes: messages.slice(0, sep), complete: mine.length === all.length };
}
const known = role => { if (!roles().includes(role)) { console.error(`no such role: ${role}. There are ${roles().join(', ')}`); process.exit(2); } return role; };
// now.md groups several roles in a single row. Give each of them the whole order,
// including the start date and the meaning of "as above" when read in isolation.
export function plans(board = fs.readFileSync(path.join(ROOT, 'docs/work/now.md'), 'utf8')) {
  const result = new Map(), owners = roles();
  // A standing notice on the board stays visible even after mailbox news expires.
  const notice = board.match(/^\*\*All sessions\.\*\* (.+)$/m)?.[1];
  let headings, previous;
  for (const line of board.split(/\r?\n/)) {
    if (!line.startsWith('|')) { headings = undefined; continue; }
    const [session, ...cells] = line.split('|').slice(1, -1).map(s => s.trim());
    if (session === 'Session (roles)') { headings = cells; previous = []; continue; }
    if (!headings || /^:?-+:?$/.test(session)) continue;
    const values = cells.map((s, i) => s === 'as above' ? previous[i] : s);
    const order = headings.map((label, i) => `${label} — ${values[i] || 'open'}`).join('\n');
    const names = session.replaceAll('**', '').split(/[,()]/).map(s => s.trim());
    const message = notice ? notice + '\n' + order : order;
    for (const role of owners) if (names.includes(role) || names.includes(role.replace(/^region:/, ''))) result.set(role, message);
    previous = values;
  }
  return result;
}
const wait = ms => Atomics.wait(new Int32Array(new SharedArrayBuffer(4)), 0, 0, ms);
// One at a time through git's index: the lock is a folder, which only one process can make.
export function alone(name, f) {
  const dir = path.join(ROOT, '.cache/locks', name); fs.mkdirSync(path.dirname(dir), { recursive: true });
  for (let i = 0; ; i++) { try { fs.mkdirSync(dir); break; } catch (e) { if (e.code !== 'EEXIST') throw e; const age = Date.now() - (fs.statSync(dir, { throwIfNoEntry: false })?.mtimeMs ?? Date.now()); if (age > 120000) { fs.rmdirSync(dir); continue; } if (i > 400) throw new Error(`${name} has been busy for too long: ${dir}`); wait(150); } }
  try { return f(); } finally { fs.rmdirSync(dir); }
}
// Wishes between sessions: one small file each in .cache/asks, so two can write at once.
const ASKS = path.join(ROOT, '.cache/asks'), asks = () => fs.existsSync(ASKS) ? fs.readdirSync(ASKS).filter(f => /^\d+\.json$/.test(f)).map(f => ({ n: f.slice(0, -5), ...JSON.parse(fs.readFileSync(path.join(ASKS, f), 'utf8')) })).sort((a, b) => a.n - b.n) : [];
function ask(from, to, text, news, urgent) { fs.mkdirSync(ASKS, { recursive: true }); return alone('asks', () => { const last = path.join(ASKS, 'last.txt'), n = (fs.existsSync(last) ? +fs.readFileSync(last, 'utf8') : 0) + 1; fs.writeFileSync(last, String(n)); fs.writeFileSync(path.join(ASKS, n + '.json'), JSON.stringify({ from, to, at: new Date().toISOString().slice(0, 16), text, ...(news && { news: true }), ...(urgent && { urgent: true }) })); return n; }); }
const news = q => q.news || q.text.startsWith('Answer to "'); // answers and announcements: nothing to do about them
// What must never reach the repository, whoever owns it.
function faults(files) {
  const bad = []; for (const [state, f] of files) { if (state === 'D') continue; const p = path.join(ROOT, f), b = fs.readFileSync(p), bin = b.subarray(0, 8000).includes(0);
    if (b.length > 1048576) bad.push(`${f}: ${(b.length / 1048576).toFixed(1)} MiB, more than 1`); else if (bin && b.length > 524288) bad.push(`${f}: binary and more than 512 KiB`);
    if (/\.m?js$/.test(f)) try { execFileSync(process.execPath, ['--check', p], { stdio: 'pipe' }); } catch (e) { bad.push(`${f}: ${String(e.stderr).split('\n').filter(Boolean).slice(0, 4).join(' ')}`); }
    if (/\.json$/.test(f)) try { JSON.parse(b); } catch (e) { bad.push(`${f}: ${e.message}`); } } return bad;
}
if (path.resolve(process.argv[1] ?? '') === fileURLToPath(import.meta.url)) {
  const [what, role, ...text] = process.argv.slice(2);
  if (what === 'who') for (const f of [role, ...text]) console.log(owner(f).padEnd(22), f);
  else if (what === 'ask') { known(role); known(text[0]); console.log('asked:', ask(role, text[0], text.slice(1).join(' '))); }
  else if (what === 'urgent') { known(role); known(text[0]); console.log('asked:', ask(role, text[0], text.slice(1).join(' '), false, true)); }
  else if (what === 'tell') { known(role); for (const to of text[0] === 'all' ? roles().filter(r => r !== role) : [known(text[0])]) ask(role, to, text.slice(1).join(' '), true); console.log('told'); }
  else if (what === 'done') { const q = asks().find(a => a.n === role); if (!q) { console.error('no such wish: ' + role); process.exit(2); } fs.rmSync(path.join(ASKS, role + '.json')); if (text[0] && !news(q)) ask(q.to, q.from, `Answer to "${q.text.slice(0, 80)}": ${text.join(' ')}`, true); console.log('done'); }
  else if (what === 'mine') {
    known(role);
    const order = plans().get(role);
    if (order) console.log(order);
    for (const q of asks().filter(a => a.to === role)) { const f = path.join(ASKS, q.n + '.json'); if (!news(q)) { console.log(`wish ${q.n} from ${q.from} (${q.at})${q.urgent ? ', URGENT' : ''}: ${q.text}`); continue; } if (q.seen && Date.now() - q.seen > 3 * 3600e3) { fs.rmSync(f, { force: true }); continue; } console.log(`news from ${q.from} (${q.at}): ${q.text}`); if (!q.seen) fs.writeFileSync(f, JSON.stringify({ ...q, n: undefined, seen: Date.now() })); } const all = changed(), mine = all.filter(([, f]) => owner(f) === role), rest = {}; for (const [, f] of all) if (owner(f) !== role) (rest[owner(f)] ??= []).push(f); console.log(mine.length ? 'yours:\n' + mine.map(([s, f]) => `  ${s.padEnd(3)}${f}`).join('\n') : 'nothing of yours has changed'); { const d = unreleased(role); if (d.length) console.log(`your data, not released yet (goes out with your next commit): ${few(d)}`); } for (const k in rest) console.log(`open at ${k}: ${rest[k].length} (${rest[k].slice(0, 4).join(', ')}${rest[k].length > 4 ? ', …' : ''})`); }
  else if (what === 'release') { known(role); const l = release(role); console.log(l.length ? `released: ${few(l)}` : 'no new data of yours'); }
  else if (what === 'commit') {
    known(role); if (!text[0]) { console.error('a commit needs a title'); process.exit(2); }
    alone('commit', () => {
      const branch = git('branch', '--show-current').trim(); if (branch !== 'main') throw new Error(`this folder is on ${branch}, not on main`);
      const { mine, notes, complete } = forCommit(role, changed(), text); if (!mine.length) { console.log('nothing of yours has changed'); return; }
      const bad = faults(mine); if (bad.length) { console.error('not committed:\n  ' + bad.join('\n  ')); process.exitCode = 1; return; }
      const list = path.join(ROOT, '.cache/locks/paths.txt'); fs.writeFileSync(list, mine.map(q => q[1]).join('\0'));
      git('--literal-pathspecs', 'add', '--all', '--pathspec-from-file=' + list, '--pathspec-file-nul');
      git('--literal-pathspecs', 'commit', '--only', '--quiet', ...notes.flatMap(t => ['-m', t]), '--pathspec-from-file=' + list, '--pathspec-file-nul');
      console.log(git('log', '--oneline', '-1').trim(), `(${mine.length} files)`);
      if (!complete) return console.log('Other files of this role are open. Data held for a later release.');
      const l = release(role); if (l.length) console.log(`data released with it: ${few(l)}`);
    });
  } else if (what === 'check') {
    const files = git('ls-files').split('\n').filter(Boolean), bad = [], n = {}; for (const f of files) { n[owner(f)] = (n[owner(f)] || 0) + 1; const fit = RULES.filter(q => q.re.test(f)), top = Math.max(...fit.map(q => q.bare)), who = new Set(fit.filter(q => q.bare === top).map(q => q.who)); if (who.size > 1) bad.push(`${f}: ${[...who].join(' and ')} tie`); }
    const later = /interiors|src\/life|bake\/life|tools\/life|docs\/work/; for (const q of RULES) if (!files.some(f => q.re.test(f)) && !later.test(q.p)) bad.push(`${q.who}: nothing fits ${q.p}`); console.log(Object.entries(n).map(([k, v]) => `${k} ${v}`).join(', ')); if (bad.length) { console.error(bad.join('\n')); process.exitCode = 1; } else console.log('every file has one owner');
  } else { console.error('who <path> | mine <role> | commit <role> "title" | release <role> | ask <from> <to> "text" | urgent <from> <to> "text" | tell <from> <to> "text" | done <number> | check'); process.exitCode = 2; }
}
