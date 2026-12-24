// Several helpers for one list of jobs: crew('./level.mjs', 'job', list, { with: anything every helper gets }). Answers come back in the order of the list.
import { Worker, isMainThread, parentPort, workerData } from 'node:worker_threads'; import { fileURLToPath } from 'node:url'; import fs from 'node:fs'; import path from 'node:path'; import v8 from 'node:v8';
const WORK = fileURLToPath(new URL('../../../data/work/freeways/', import.meta.url));
// Not awaited here: the stage imports this file, and would wait for it for ever.
if (!isMainThread && workerData?.crew) import(workerData.crew).then(async m => { const f = m[workerData.name], ctx = m.ready ? await m.ready(workerData.with) : workerData.with; parentPort.on('message', async ({ i, v }) => { try { parentPort.postMessage({ i, r: await f(v, ctx) }); } catch (e) { parentPort.postMessage({ i, error: e.stack }); } }); parentPort.postMessage({ i: -1 }); }).catch(e => parentPort.postMessage({ i: -2, error: e.stack }));
export function crew(module, name, list, { with: w, helpers = 8, big = () => 0, log } = {}) {
  const out = new Array(list.length), order = list.map((v, i) => i).sort((a, b) => big(list[b]) - big(list[a])); let next = 0, done = 0; if (!list.length) return Promise.resolve(out);
  return Promise.all(Array.from({ length: Math.min(helpers, list.length) }, () => new Promise((ok, bad) => {
    const k = new Worker(fileURLToPath(import.meta.url), { workerData: { crew: new URL(module, import.meta.url).href, name, with: w } }), more = () => { if (next < order.length) { const i = order[next++]; k.postMessage({ i, v: list[i] }); } else { k.terminate(); ok(); } };
    k.on('error', bad); k.on('message', ({ i, r, error }) => { if (error) { k.terminate(); bad(new Error(error)); return; } if (i >= 0) { out[i] = r; done++; if (log && done % log === 0) console.log(' ', done, 'of', list.length); } more(); }); }))).then(() => out);
}
// True only in the program that was started, not in its helpers: they see the same command line, and would each start helpers of their own.
export const started = url => isMainThread && process.argv[1] && new URL(url).pathname.toLowerCase().endsWith(process.argv[1].replaceAll('\\', '/').split('/').slice(-2).join('/').toLowerCase());
// Results of a stage, kept between runs.
export const keep = (name, v) => { fs.mkdirSync(WORK, { recursive: true }); const f = path.join(WORK, name + '.v8'); fs.writeFileSync(f + '.new', v8.serialize(v)); fs.renameSync(f + '.new', f); return v; };
export const kept = name => { const f = path.join(WORK, name + '.v8'); return fs.existsSync(f) ? v8.deserialize(fs.readFileSync(f)) : null; };
