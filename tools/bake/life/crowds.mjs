// The crowds of several days side by side, before any file of the page is written: each day runs in its own process, only the most people at once in every open place are kept (data/work/life/crowds.json). The ground plans (stage.mjs) then make room for all of these days.
//   node tools/bake/life/crowds.mjs [--days 179,190]
import fs from 'node:fs'; import path from 'node:path'; import { spawn } from 'node:child_process'; import { open, args, LIFE, memory } from '../../life/open.mjs'; import { View } from '../../../src/life/view.js'; import { crowds } from './page.mjs';
const file = path.join(LIFE, 'crowds.json'), t0 = performance.now();
if (args.one) { const life = await open(1), day = life.day(+args.one, { books: false }); day.run(); const out = crowds(new View(day)); console.log(`day ${args.one}: ${Object.keys(out).length} crowded places after ${((performance.now() - t0) / 1000).toFixed(0)} s; ${memory()}`); process.send({ of: life.W.nPlaces, out }); process.disconnect(); }
else {
  const days = String(args.days ?? '179,190').split(','), got = await Promise.all(days.map(d => new Promise((ok, no) => { const p = spawn(process.execPath, ['--max-old-space-size=12000', process.argv[1], '--one', d], { stdio: ['ignore', 'inherit', 'inherit', 'ipc'] }); let r = null; p.on('message', m => { r = m; }); p.on('exit', c => r ? ok(r) : no(new Error(`day ${d}: exit ${c}`))); })));
  const old = fs.existsSync(file) ? JSON.parse(fs.readFileSync(file, 'utf8')) : {}, all = old.of === got[0].of ? old : { of: got[0].of, days: {} }; days.forEach((d, i) => { all.days[d] = got[i].out; }); fs.writeFileSync(file, JSON.stringify(all)); console.log(`crowds of days ${Object.keys(all.days).join(', ')} written after ${((performance.now() - t0) / 1000).toFixed(0)} s`);
}
