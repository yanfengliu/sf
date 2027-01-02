// A large tree is built in eight pieces at once, each by a helper of its own: the triangles are halved three times by where they lie, and one node on top joins what comes back.
import { WORDS } from './tree.js';

// Halves the triangles named in ix by the longer side of the space they fill. T: nine numbers a triangle
function halved(T, ix) {
  const n = ix.length, lo = [Infinity, Infinity, Infinity], hi = [-Infinity, -Infinity, -Infinity], at = (t, k) => T[t * 9 + k] + T[t * 9 + 3 + k] + T[t * 9 + 6 + k]; for (let i = 0; i < n; i++) for (let k = 0; k < 3; k++) { const v = at(ix[i], k); if (v < lo[k]) lo[k] = v; if (v > hi[k]) hi[k] = v; }
  const k = [0, 1, 2].reduce((a, b) => (hi[b] - lo[b] > hi[a] - lo[a] ? b : a), 0), M = 4096, f = (M - 1e-3) / Math.max(hi[k] - lo[k], 1e-9), H = new Uint32Array(M); for (let i = 0; i < n; i++) H[(at(ix[i], k) - lo[k]) * f | 0]++;
  let cut = 0, sum = 0; while (cut < M - 1 && sum + H[cut] <= n / 2) sum += H[cut++]; if (!sum) sum = H[cut++]; const a = new Uint32Array(sum), b = new Uint32Array(n - sum); let p = 0, q = 0; for (let i = 0; i < n; i++) { const t = ix[i]; if (((at(t, k) - lo[k]) * f | 0) < cut) a[p++] = t; else b[q++] = t; } return [a, b];
}
export function parts(T, kind, n, deep = 3) {
  let list = [Uint32Array.from({ length: n }, (_, i) => i)]; for (let d = 0; d < deep; d++) list = list.flatMap(ix => (ix.length > 1000 ? halved(T, ix) : [ix]).filter(x => x.length));
  return list.map(ix => { const t = new Float32Array(ix.length * 9), k = new Uint16Array(ix.length); for (let i = 0; i < ix.length; i++) { const a = ix[i] * 9, o = i * 9; for (let j = 0; j < 9; j++) t[o + j] = T[a + j]; k[i] = kind[ix[i]]; } return { T: t, kind: k, n: ix.length }; });
}
const F = new Float32Array(1), U = new Uint32Array(F.buffer), bits = x => (F[0] = x, U[0]), real = u => (U[0] = u, F[0]);
// What the root of a tree says about its size: least corner and the largest box its bytes can name
const span = N => { const lo = [real(N[0]), real(N[1]), real(N[2])], hi = [...lo]; for (let j = 0; j < 3; j++) { const s = 2 ** ((N[3] >>> 8 * j & 255) - 127); for (let c = 0; c < 8; c++) if (N[6 + (c >> 2)] >>> 8 * (c & 3) & 255) hi[j] = Math.max(hi[j], lo[j] + s * (N[14 + j * 2 + (c >> 2)] >>> 8 * (c & 3) & 255)); } return [...lo, ...hi]; };
// trees: [{ nodes, tri, n, count }], up to eight. -> one of them
export function joined(trees) {
  if (trees.length === 1) return trees[0]; const k = trees.length, B = trees.map(t => span(t.nodes)), lo = [0, 1, 2].map(j => Math.min(...B.map(b => b[j]))), hi = [3, 4, 5].map(j => Math.max(...B.map(b => b[j]))), mid = lo.map((v, j) => v + hi[j]), pairs = [];
  B.forEach((b, i) => { for (let s = 0; s < 8; s++) pairs.push([[0, 1, 2].reduce((w, j) => w + (b[j] + b[j + 3] - mid[j]) * (s >> j & 1 ? 1 : -1), 0), i, s]); }); pairs.sort((a, b) => b[0] - a[0]); const slot = new Array(8).fill(-1), done = new Set(); for (const [, i, s] of pairs) if (slot[s] < 0 && !done.has(i)) { slot[s] = i; done.add(i); }
  const order = slot.filter(i => i >= 0), nodes = new Uint32Array((1 + trees.reduce((s, t) => s + t.count, 0)) * WORDS), tri = new Float32Array(trees.reduce((s, t) => s + t.tri.length, 0)); let exps = 0, mask = 0; const step = []; for (let j = 0; j < 3; j++) { const e = Math.ceil(Math.log2(Math.max(hi[j] - lo[j], 1e-9) / 254.5)); step[j] = 2 ** e; exps |= e + 127 << 8 * j; nodes[j] = bits(lo[j]); }
  nodes[4] = 1; nodes[5] = 0; slot.forEach((i, s) => { const w = s >> 2, h = 8 * (s & 3); if (i < 0) { for (let j = 0; j < 3; j++) nodes[8 + j * 2 + w] |= 255 << h; return; } mask |= 1 << s; nodes[6 + w] |= (1 << 5 | 24 + s) << h; for (let j = 0; j < 3; j++) { const a = Math.max(Math.floor((B[i][j] - lo[j]) / step[j]), 0), b = Math.min(Math.max(Math.ceil((B[i][j + 3] - lo[j]) / step[j]), a + 1), 255); nodes[8 + j * 2 + w] |= a << h; nodes[14 + j * 2 + w] |= b << h; } }); nodes[3] = (exps | mask << 24) >>> 0;
  let rest = 1 + k, laid = 0; order.forEach((i, j) => { const t = trees[i], N = t.nodes; for (let q = 0; q < t.count; q++) { const o = (q ? rest + q - 1 : 1 + j) * WORDS, a = q * WORDS; for (let w = 0; w < WORDS; w++) nodes[o + w] = N[a + w]; nodes[o + 4] = rest + N[a + 4] - 1; nodes[o + 5] = laid + N[a + 5]; } tri.set(t.tri, laid * 12); rest += t.count - 1; laid += t.n; });
  return { nodes, tri, n: laid, count: nodes.length / WORDS };
}
const one = job => { const w = new Worker(new URL('./tree.worker.js', import.meta.url), { type: 'module' }); return new Promise((ok, no) => { w.onmessage = e => (e.data.failed ? no(new Error(e.data.failed)) : ok(e.data)); w.onerror = e => no(new Error(e.message || 'the worker for the tree did not start')); w.postMessage(job, [job.T.buffer, job.kind.buffer]); }).finally(() => w.terminate()); };
export async function grown({ T, kind, n, let: through }) { const list = n > 150000 ? parts(T, kind, n) : [{ T, kind, n }]; return joined(await Promise.all(list.map(p => one({ ...p, let: through })))); }
