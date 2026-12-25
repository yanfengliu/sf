// What the regions made by hand, for scripts in Node: regional('things') reads every regions/<region>/things.js; (await hands()).of('K4') is what their ground.js lays out on a sheet and goes into grow() as its last argument.
// As last committed, so that nobody's half-finished edit gets into a bake. { disk: true } takes the files as they lie here: only for looking, never for what is published.
import fs from 'node:fs'; import path from 'node:path'; import { execFileSync } from 'node:child_process'; import { threadId } from 'node:worker_threads'; import { pathToFileURL } from 'node:url'; import { ROOT, git } from '../own.mjs'; import { made } from '../../src/world/ground/made.js'; import { laid, ponds } from '../../src/world/ponds/list.js'; import { unpack } from '../bake/pack.mjs';
// The last commit's regions/ and src/ in a folder of their own: a region file may import its neighbours.
export function committed() {
  const key = git('rev-parse', 'HEAD:regions', 'HEAD:src').trim().split(/\s+/).map(h => h.slice(0, 10)).join('-'), all = path.join(ROOT, '.cache/head'), dir = path.join(all, key), ready = () => fs.existsSync(path.join(dir, 'ready')); if (ready()) return dir;
  // Several helpers may ask at the same moment: each unpacks into a folder of its own, and the first one done gives it the name all of them use.
  const own = path.join(all, `${key}.${process.pid}.${threadId}`), again = { recursive: true, force: true, maxRetries: 5, retryDelay: 200 }; fs.mkdirSync(own, { recursive: true }); const tar = path.join(own, 'files.tar'); git('archive', '--format=tar', '-o', tar, 'HEAD', 'regions', 'src'); execFileSync('tar', ['-xf', 'files.tar'], { cwd: own }); fs.rmSync(tar, again); fs.writeFileSync(path.join(own, 'ready'), '');
  for (let i = 0; ; i++) { if (ready()) { fs.rmSync(own, again); break; } try { fs.rmSync(dir, again); fs.renameSync(own, dir); break; } catch (e) { if (i > 20) throw e; Atomics.wait(new Int32Array(new SharedArrayBuffer(4)), 0, 0, 250); } }
  for (const d of fs.readdirSync(all)) if (d !== key && Date.now() - (fs.statSync(path.join(all, d), { throwIfNoEntry: false })?.mtimeMs ?? Infinity) > 864e5) fs.rmSync(path.join(all, d), again); return dir;
}
// What every region's file of this name exports: [{ region, value }].
export async function regional(kind, { disk = false } = {}) {
  const from = path.join(disk ? ROOT : committed(), 'regions'), out = []; for (const region of fs.readdirSync(from).sort()) { const f = path.join(from, region, kind + '.js'); if (!fs.existsSync(f)) continue; try { const value = (await import(pathToFileURL(f).href)).default; if (value) out.push({ region, value }); } catch (e) { console.log(`[regions] ${region}/${kind}.js: ${e.message}`); } }
  return out;
}
// The lakes belong to it: their shores are cut into the ground in the same way.
const water = async () => { const f = path.join(ROOT, 'public/world/ponds.bin'); return fs.existsSync(f) ? laid(ponds(await unpack(fs.readFileSync(f)))) : null; };
export const hands = async how => made(await regional('ground', how), (where, e) => console.log('[regions]', where + ':', e), await water());
