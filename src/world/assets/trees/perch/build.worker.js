// Builds the wood one can look at from a hand's breadth away from the page: the branch of ../perch.js or the top of the poplar, ../roost.js, with its leaves. Three levels one after the other, joined into one set of buffers.
import { branch, thread } from './grow.js';
import { top } from './poplar.js';
import { crown, meshes } from './crown.js';

const SIZE = { P: 3, N: 3, S: 4, W: 4, K: 4, L: 2, A: 4, V: 4 };
export function pack(levels) {
  const out = {}, share = [];
  for (const [name, keys] of [['wood', 'PNSWKL'], ['green', 'PNAKVW']]) {
    if (!levels[0][name]) continue; const parts = levels.map(l => l[name]), n = parts.reduce((s, p) => s + p.n, 0), at = {}, index = new Uint32Array(parts.reduce((s, p) => s + p.I.length, 0)), start = [], count = []; let v = 0, o = 0;
    for (const k of keys) at[k] = k === 'N' ? new Int16Array(n * 4) : new Float32Array(n * SIZE[k]);
    for (const p of parts) { for (const k of keys) if (k === 'N') for (let i = 0; i < p.n; i++) for (let c = 0; c < 3; c++) at.N[(v + i) * 4 + c] = Math.round(p.N[i * 3 + c] * 32767); else at[k].set(p[k], v * SIZE[k]); start.push(o); count.push(p.I.length); for (const i of p.I) index[o++] = i + v; v += p.n; }
    out[name] = { at, index, start, count, n }; share.push(index.buffer, ...Object.values(at).map(a => a.buffer));
  }
  return [out, share];
}
if (typeof WorkerGlobalScope !== 'undefined') self.onmessage = ({ data }) => { const t = performance.now(), levels = [0, 1, 2].map(data === 'roost' ? top : branch), [out, share] = pack(levels); out.leaves = levels[2].leaves; if (data !== 'roost') out.thread = thread(levels[2].twigs); else { const c = crown(), m = meshes(); out.crown = { rows: c.rows, meshes: m }; share.push(c.rows.buffer, ...m.flatMap(x => [x.G.buffer, x.I.buffer])); } out.ms = performance.now() - t; self.postMessage(out, share); };
