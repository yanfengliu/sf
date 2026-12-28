// Lanes measured anew on a new ground, for trips that are written already.
//   node tools/bake/life/keep.mjs <roads.bin of the trips> <newly measured roads.bin> [out]      after lanes.mjs and bikes.mjs
// Trips, rides and bus lines are written as turns: the straightest way out of a junction is 0, the next 1 … A few degrees more in a street's last metres can put two ways out in another order, and all trips would have to be computed again. Where that happens the street that leads there keeps its old line; everything else takes the new one. The number of the table then stays the same, and the new file can take the place of the old one at any time.
import fs from 'node:fs'; import { again, pack, unpack } from '../pack.mjs'; import { Roads } from '../../../src/world/life/roads.js';
import { passFountain } from './fountain.mjs';
const [old, now, out = now] = process.argv.slice(2), A = new Roads(await unpack(fs.readFileSync(old))), read = async f => { const items = await again(fs.readFileSync(f)); return { items, R: new Roads(await unpack(fs.readFileSync(f))) }; };
if (!now) throw new Error('two files, please'); let { items, R } = await read(now); const was = (await read(old)).items.find(i => i.name === 'edges').data, raw = (D, k) => D[k].array ?? D[k]; if (R.m !== A.m) throw new Error('other streets'); const back = new Set();
for (let round = 0; round < 4; round++) {
  const bad = []; for (let l = 0; l < A.m * 2; l++) { if (!A.lanes(l) !== !R.lanes(l)) throw new Error(`link ${l} is open in one of them only`); if (A.lanes(l) && A.exits(l).join() !== R.exits(l).join()) bad.push(l); }
  if (!bad.length) break; if (round === 3) throw new Error(`${bad.length} junctions stay in another order`);
  for (const l of bad) { back.add(l >> 1); if (round) for (const m of A.exits(l)) back.add(m >> 1); }
  const E = items.find(i => i.name === 'edges').data, get = k => E[k].array ?? E[k], ef = [0], ep = [], ey = []; for (let e = 0; e < A.m; e++) { const [X, f] = back.has(e) ? [A, A.f] : [R, R.f]; for (let i = f[e]; i < f[e + 1]; i++) { ep.push(X.p[i * 2], X.p[i * 2 + 1]); ey.push(X.y ? X.y[i] : 0); } ef.push(ep.length / 2); }
  E.ef = Uint32Array.from(ef); E.ep = { ...E.ep, array: Float32Array.from(ep) }; E.ey = { ...E.ey, array: Float32Array.from(ey) }; // and all that was measured on it: lanes, widths, stop lines, signs, crossings
  for (const e of back) for (const [k, n] of [['el', 2], ['eh', 2], ['eo', 3], ['et', 4], ['es', 1], ['eg', 1]]) for (let i = 0; i < n; i++) raw(E, k)[e * n + i] = raw(was, k)[e * n + i];
  { const xf = [0], xs = [], xk = []; for (let e = 0; e < A.m; e++) { const D = back.has(e) ? was : E, f = raw(D, 'xf'); for (let i = f[e]; i < f[e + 1]; i++) { xs.push(raw(D, 'xs')[i * 2], raw(D, 'xs')[i * 2 + 1]); xk.push(raw(D, 'xk')[i]); } xf.push(xk.length); } const put = (k, T, v) => { E[k] = E[k].array ? { ...E[k], array: T.from(v) } : T.from(v); }; put('xf', Uint32Array, xf); put('xs', Uint16Array, xs); put('xk', Uint8Array, xk); }
  const n = items.find(i => i.name === 'nodes'), put = s => { n.stamp = s; return pack(items); }, s = new Roads(await unpack(put(0))).mark(), b = put(s); fs.writeFileSync(out, b); ({ items, R } = await read(out)); if (get('ef').length !== A.m + 1) throw new Error('corners lost');
}
passFountain(R, items);
fs.writeFileSync(out, pack(items)); ({ items, R } = await read(out));
if (R.stamp !== A.stamp || R.mark() !== A.stamp) throw new Error(`the number is ${R.stamp} instead of ${A.stamp}`); console.log(`${back.size} streets keep their old line (${[...back].join(' ')}); number ${R.stamp} as before`);
