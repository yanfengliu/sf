// Fetches what is missing and prepares sets for index.mjs.
//   node tools/data/make.mjs                    what there is, how old it is, what is missing
//   node tools/data/make.mjs lots businesses    these sets (and nothing else)
//   node tools/data/make.mjs all                every set, in an order in which each finds what it builds on
//   add --fresh to ask the servers again instead of using data/raw
import fs from 'node:fs'; import path from 'node:path'; import { TOLD } from './catalog.mjs'; import { SETS } from './kit.mjs'; import { RAW } from './lib.mjs'; import { unread } from './names.mjs';
const args = process.argv.slice(2), fresh = args.includes('--fresh'), asked = args.filter(a => !a.startsWith('--')), all = Object.keys(TOLD), T0 = Date.now(), log = (...a) => console.log(((Date.now() - T0) / 1000).toFixed(1).padStart(7) + ' s ', ...a);
if (!asked.length) for (const n of all) { const p = path.join(SETS, n, 'about.json'); console.log(n.padEnd(14), fs.existsSync(p) ? (a => `${String(a.count ?? Object.keys(a.parts).length).padStart(8)}  made ${a.made}`)(JSON.parse(fs.readFileSync(p, 'utf8'))) : '       -  not made', ' ', TOLD[n].title); }
for (const n of asked[0] === 'all' ? all : asked) {
  if (!TOLD[n]) { console.error(`no set called ${n}`); process.exitCode = 2; continue; }
  try { const m = await import(`./sets/${TOLD[n].maker}.mjs`); if (!m[n]) throw new Error(`sets/${TOLD[n].maker}.mjs does not make ${n}`); const r = await m[n]({ fresh, log }); log(n, r ?? 'done'); } catch (e) { console.error(`${n}: ${e.stack}`); process.exitCode = 1; }
}
// Names on signs that could be those of persons, held back until somebody reads them: what is harmless goes into tools/data/names-read.txt.
if (unread.size) { const p = path.join(RAW, 'names/to-read.txt'); fs.mkdirSync(path.dirname(p), { recursive: true }); fs.writeFileSync(p, [...unread].sort().join('\n') + '\n'); log('names held back until somebody reads them', unread.size, path.relative(process.cwd(), p)); }
