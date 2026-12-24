// Runs one function over all buildings of a sheet, spread over the processor's cores. A module that exports `each(record, args)` is loaded in every helper thread; its results come back in the order of the records.
import fs from 'node:fs'; import os from 'node:os'; import path from 'node:path'; import { Worker, isMainThread, parentPort, workerData } from 'node:worker_threads'; import { fileURLToPath, pathToFileURL } from 'node:url';
import { unpack } from '../../../src/world/pack.js'; import { openShops } from '../../../src/world/buildings/shops.js';
export const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '../../..');
// The houses with their shops, as the page puts them together: the table of shops counts without the houses that are gone.
const table = path.join(ROOT, 'public/world/shops.bin'), hero = fs.existsSync(table) ? await (async () => { const b = fs.readFileSync(table); return openShops(await unpack(b.buffer.slice(b.byteOffset, b.byteOffset + b.length))).hero; })() : new Map(); if (!hero.size && isMainThread) console.error('no shops: public/world/shops.bin is missing (tools/bake/shops.mjs)');
export const records = () => { let k = 0; return JSON.parse(fs.readFileSync(path.join(ROOT, 'data/work/buildings.json'), 'utf8')).map(r => { if (r.gone) return r; const s = hero.get(k++); return s ? { ...r, shops: s } : r; }); };
export async function overAll(file, args = {}, ids = null, threads = Math.max(2, Math.min(8, os.cpus().length - 4))) {
  const all = records(), list = ids ?? all.map((_, i) => i), out = new Map(); let next = 0; // small portions, so that a tower does not hold up the rest
  await Promise.all(Array.from({ length: Math.min(threads, list.length) }, () => new Promise((ok, no) => { const w = new Worker(fileURLToPath(import.meta.url), { workerData: { file: pathToFileURL(path.resolve(file)).href, args } }); const give = () => { if (next >= list.length) { w.terminate(); ok(); return; } const part = list.slice(next, next + 12); next += part.length; w.postMessage(part); }; w.on('message', r => { for (const [i, v] of r) out.set(i, v); give(); }); w.on('error', no); give(); })));
  return list.map(i => out.get(i));
}
if (!isMainThread && workerData?.file) import(workerData.file).then(m => { const all = records(); parentPort.on('message', async ids => { const r = []; for (const i of ids) { let v; try { v = await m.each(all[i], workerData.args); } catch (e) { v = { error: e.message + ' | ' + (e.stack.split('\n')[1] ?? '').trim() }; } r.push([i, v]); } parentPort.postMessage(r); }); });
