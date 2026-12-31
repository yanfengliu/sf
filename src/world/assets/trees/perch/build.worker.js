// Builds the branch of ../perch.js away from the page: the three levels one after the other, joined into one set of buffers.
import { branch } from './grow.js';

const SIZE = { P: 3, N: 3, S: 4, W: 4, K: 4, L: 2, A: 4, V: 4 };
export function pack(levels) {
  const out = {}, share = [];
  for (const [name, keys] of [['wood', 'PNSWKL'], ['green', 'PNAKVW']]) {
    const parts = levels.map(l => l[name]), n = parts.reduce((s, p) => s + p.n, 0), at = {}, index = new Uint32Array(parts.reduce((s, p) => s + p.I.length, 0)), start = [], count = []; let v = 0, o = 0;
    for (const k of keys) at[k] = k === 'N' ? new Int16Array(n * 4) : new Float32Array(n * SIZE[k]);
    for (const p of parts) { for (const k of keys) if (k === 'N') for (let i = 0; i < p.n; i++) for (let c = 0; c < 3; c++) at.N[(v + i) * 4 + c] = Math.round(p.N[i * 3 + c] * 32767); else at[k].set(p[k], v * SIZE[k]); start.push(o); count.push(p.I.length); for (const i of p.I) index[o++] = i + v; v += p.n; }
    out[name] = { at, index, start, count, n }; share.push(index.buffer, ...Object.values(at).map(a => a.buffer));
  }
  return [out, share];
}
if (typeof WorkerGlobalScope !== 'undefined') self.onmessage = () => { const t = performance.now(), levels = [0, 1, 2].map(branch), [out, share] = pack(levels); out.leaves = levels[2].leaves; out.ms = performance.now() - t; self.postMessage(out, share); };
