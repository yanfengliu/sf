// The queue for heavy work. Several sessions share one graphics card and one memory; this lets their jobs run one after the other instead of on top of each other.
//   node tools/heavy.mjs gpu   [--as role] -- <command>     anything that draws: captures, tests with a browser      one at a time
//   node tools/heavy.mjs bake  [--as role] [--gb 12] -- <command>     anything that needs gigabytes of memory         as many as fit
//   node tools/heavy.mjs alone [--as role] -- <command>     publishing: starts when nothing else runs, and nothing else starts meanwhile
//   node tools/heavy.mjs list                               who runs and who waits
// First come, first served within a kind. The command's own exit code comes back. A job whose process has died leaves the queue by itself.
import fs from 'node:fs'; import os from 'node:os'; import path from 'node:path'; import { spawn, execFileSync } from 'node:child_process'; import { fileURLToPath } from 'node:url';
const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..'), DIR = path.join(ROOT, '.cache/queue'), ROOM = 26, SPARE = 4; // gigabytes: for all bakes together, and what must stay free for everything else on this computer
fs.mkdirSync(DIR, { recursive: true });
const alive = pid => { try { process.kill(pid, 0); return true; } catch (e) { return e.code === 'EPERM'; } };
export function tickets() { const out = []; for (const f of fs.readdirSync(DIR)) { if (!/^\d+-\d+\.json$/.test(f)) continue; const p = path.join(DIR, f); let t; try { t = JSON.parse(fs.readFileSync(p, 'utf8')); } catch { continue; } if (!alive(t.pid)) { fs.rmSync(p, { force: true }); continue; } out.push({ ...t, file: p }); } return out.sort((a, b) => a.since - b.since || a.pid - b.pid); }
// Gigabytes a job may count on. Windows promises programs no more than memory and page file together, but a page file it manages itself grows when somebody asks
// (tried: 2 GB in about three seconds, the program just waits), to three times the memory at most, an eighth of the disk, and never so far that the disk fills up. What really counts then is the memory that is free.
const ASK = "$o = Get-CimInstance Win32_OperatingSystem; $d = Get-CimInstance Win32_LogicalDisk -Filter \"DeviceID='$($env:SystemDrive)'\"; $p = (Get-CimInstance Win32_PageFileUsage | Measure-Object AllocatedBaseSize -Sum).Sum; \"$($o.FreeVirtualMemory * 1KB) $($o.TotalVisibleMemorySize * 1KB) $([int](Get-CimInstance Win32_ComputerSystem).AutomaticManagedPagefile) $($d.FreeSpace) $($d.Size) $($p * 1MB)\"";
export const room = (promised, memory, grows, disk, whole, file) => promised + (grows ? Math.max(0, Math.min(3 * memory, whole / 8, file + disk - 40 * 2 ** 30) - file) : 0);
function free() { const real = os.freemem() / 2 ** 30; if (process.platform !== 'win32') return real; try { return Math.min(real, room(...execFileSync('powershell', ['-NoProfile', '-Command', ASK], { encoding: 'utf8', windowsHide: true }).trim().split(/\s+/).map(Number)) / 2 ** 30); } catch { return real; } }
export function mayStart(me, all, left = free) {
  const run = all.filter(t => t.running), first = all.filter(t => !t.running && (t.since < me.since || t.since === me.since && t.pid < me.pid));
  if (run.some(t => t.kind === 'alone') || first.some(t => t.kind === 'alone')) return false; // a publisher that waits lets nobody pass
  if (me.kind === 'alone') return !run.length;
  if (first.some(t => t.kind === me.kind)) return false;
  if (me.kind === 'gpu') return !run.some(t => t.kind === 'gpu');
  const used = run.filter(t => t.kind === 'bake').reduce((s, t) => s + t.gb, 0); return used === 0 ? left() > Math.min(me.gb, 8) + SPARE : used + me.gb <= ROOM && left() > me.gb + SPARE;
}
if (path.resolve(process.argv[1] ?? '') === fileURLToPath(import.meta.url)) {
  const at = process.argv.indexOf('--'), opts = process.argv.slice(2, at < 0 ? undefined : at), kind = opts[0], cmd = at < 0 ? [] : process.argv.slice(at + 1), opt = n => { const i = opts.indexOf('--' + n); return i < 0 ? null : opts[i + 1]; }, since = Date.now(), min = ms => (ms / 60000).toFixed(1) + ' min';
  if (kind === 'list') { const all = tickets(); if (!all.length) console.log('nothing runs, nobody waits'); for (const t of all) console.log(`${t.running ? 'runs ' : 'waits'} ${t.kind.padEnd(5)} ${(t.as || '?').padEnd(20)} ${min(Date.now() - (t.running || t.since)).padStart(9)}  ${t.what}`); process.exit(); }
  if (!['gpu', 'bake', 'alone'].includes(kind) || !cmd.length) { console.error('node tools/heavy.mjs gpu|bake|alone [--as role] [--gb n] -- <command>, or list'); process.exit(2); }
  // A job started from inside another one belongs to it and does not queue again.
  const inside = process.env.SF_HEAVY, me = { kind, as: opt('as') || process.env.SF_ROLE || '', gb: +(opt('gb') || 12), pid: process.pid, since, running: 0, what: cmd.join(' ').slice(0, 160) }, file = path.join(DIR, `${since}-${process.pid}.json`), write = () => { fs.writeFileSync(file + '.new', JSON.stringify(me)); for (let k = 0; ; k++) try { return fs.renameSync(file + '.new', file); } catch (e) { if (k > 20) throw e; Atomics.wait(new Int32Array(new SharedArrayBuffer(4)), 0, 0, 25); } } /* another session may be reading it */, leave = () => fs.rmSync(file, { force: true });
  if (!inside) { write(); process.on('exit', leave); let told = 0; for (;;) { const all = tickets(); if (mayStart(me, all)) { me.running = Date.now(); write(); const again = tickets().filter(t => t.pid !== me.pid); if (mayStart(me, again.filter(t => !t.running || t.running < me.running || t.running === me.running && t.pid < me.pid))) break; me.running = 0; write(); } if (Date.now() - told > 60000) { told = Date.now(); const r = all.find(t => t.running); console.error(`waiting${r ? ` for ${r.as || 'someone'}: ${r.what.slice(0, 90)}` : ' for memory'}`); } await new Promise(r => setTimeout(r, 700 + Math.random() * 600)); } }
  // Somebody waits for this session: a session in the middle of long work reads no messages, but it reads what its jobs print.
  if (!inside && me.as) try { const asks = path.join(ROOT, '.cache/asks'); for (const f of fs.readdirSync(asks)) if (/^\d+\.json$/.test(f)) { const q = JSON.parse(fs.readFileSync(path.join(asks, f), 'utf8')); if (q.urgent && q.to === me.as) console.error(`\nURGENT wish ${f.slice(0, -5)} from ${q.from}, others are waiting: ${q.text}\n(node tools/own.mjs done ${f.slice(0, -5)} "answer" ends this reminder)\n`); } } catch { /* the next job tells */ }
  const c = spawn(cmd[0] === 'node' ? process.execPath : cmd[0], cmd.slice(1), { cwd: process.cwd(), stdio: 'inherit', env: { ...process.env, SF_HEAVY: '1', SF_ROLE: me.as }, shell: false, windowsHide: true }); for (const s of ['SIGINT', 'SIGTERM']) process.on(s, () => c.kill(s));
  if (kind === 'bake') try { os.setPriority(c.pid, os.constants.priority.PRIORITY_BELOW_NORMAL); } catch { /* gone already */ } // bakes get what is left of the processor: tests and the page somebody is looking at go first
  c.on('error', e => { console.error(e.message); process.exit(1); }); c.on('exit', (code, sig) => { if (!inside) fs.appendFileSync(path.join(DIR, 'log.jsonl'), JSON.stringify({ at: new Date().toISOString(), kind, as: me.as, waited: Math.round((me.running - since) / 1000), took: Math.round((Date.now() - me.running) / 1000), code: code ?? sig, what: me.what }) + '\n'); process.exit(code ?? 1); });
}
