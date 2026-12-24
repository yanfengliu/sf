// What every place sells on a usual weekday and on a usual day off, in cents: two simulated days, each in its own process, written to data/work/life/usual.json. A shop orders by it (src/life/stock.js).
//   node tools/life/usual.mjs [--sheet J3|all] [--days 173,176]        a Wednesday and a Saturday in June, both without a feast in J3
import fs from 'node:fs'; import path from 'node:path'; import { spawn } from 'node:child_process'; import { open, box, args, LIFE, placeKey } from './open.mjs'; import { KINDS } from '../../src/life/kinds.js';
const sheet = args.sheet ?? 'J3', file = path.join(LIFE, 'usual.json');
if (args.one) { const day = +args.one, life = await open(1), run = life.day(day, { box: box(sheet) }).run(), out = {}; for (const i of run.placesIn) if (KINDS[life.W.kind(i)]?.spend > 0) out[placeKey(life.W, i)] = run.S.place.get(i)?.sold ?? 0; process.send(out); process.disconnect(); }
else {
  const days = String(args.days ?? '173,176').split(','), t0 = performance.now(), got = await Promise.all(days.map(d => new Promise((ok, no) => { const p = spawn(process.execPath, ['--max-old-space-size=14000', process.argv[1], '--sheet', sheet, '--one', d], { stdio: ['ignore', 'inherit', 'inherit', 'ipc'] }); let r = null; p.on('message', m => { r = m; }); p.on('exit', c => r ? ok(r) : no(new Error(`day ${d}: exit ${c}`))); })));
  const all = fs.existsSync(file) ? JSON.parse(fs.readFileSync(file, 'utf8')) : {}, keys = new Set(got.flatMap(g => Object.keys(g))); for (const k of keys) all[k] = got.map(g => g[k] ?? 0); fs.writeFileSync(file, JSON.stringify(all)); console.log(`${keys.size} places of ${sheet} on days ${days.join(' and ')}, ${Object.keys(all).length} in all; ${((performance.now() - t0) / 1000).toFixed(0)} s`);
}
