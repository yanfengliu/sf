// From single ways to a graph: joining them where they share a point, dropping points where nothing meets, finding what hangs together. Heights and the names of streets come from here too.
import fs from 'node:fs'; import path from 'node:path'; import { WORK } from '../../data/lib.mjs'; import { unpack } from '../pack.mjs';
const hyp = Math.hypot;
export const DIR = process.env.LIFE_FACTS ?? path.join(WORK, 'life') /* another folder for a trial */, read = n => JSON.parse(fs.readFileSync(path.join(DIR, n), 'utf8'));

// The surveyed ground, a height every 7.5 m.
const land = (await unpack(fs.readFileSync(path.join(WORK, '../../public/world/land.bin')))).find(i => i.name === 'land'), G = land.data.city.array;
export const height = (x, z) => { const fx = Math.max(0, Math.min(land.W - 1.01, (x - land.x0) / land.res - 0.5)), fz = Math.max(0, Math.min(land.H - 1.01, (z - land.z0) / land.res - 0.5)), i = fx | 0, k = fz | 0, u = fx - i, v = fz - k, q = k * land.W + i; return ((G[q] * (1 - u) + G[q + 1] * u) * (1 - v) + (G[q + land.W] * (1 - u) + G[q + land.W + 1] * u) * v) * land.k + land.b; };

export const length = p => { let s = 0; for (let i = 1; i < p.length; i++) s += hyp(p[i][0] - p[i - 1][0], p[i][1] - p[i - 1][1]); return s; };
// ways: { p: points, n: a name for each point, kind, name } → places X, Z and edges { a, b, p, kind, name, w: the way }. Every edge keeps its shape.
export function weave(ways) {
  const uses = new Map(); for (const w of ways) w.n.forEach((id, i) => uses.set(id, (uses.get(id) ?? 0) + (i === 0 || i === w.n.length - 1 ? 2 : 1)));
  const at = new Map(), X = [], Z = [], edges = [], node = (id, p) => { let i = at.get(id); if (i === undefined) { at.set(id, i = X.length); X.push(p[0]); Z.push(p[1]); } return i; };
  for (const w of ways) { let from = 0; for (let i = 1; i < w.n.length; i++) if (i === w.n.length - 1 || uses.get(w.n[i]) > 1) { const p = w.p.slice(from, i + 1), a = node(w.n[from], p[0]), b = node(w.n[i], p[p.length - 1]); if (a !== b || p.length > 2) edges.push({ a, b, p, kind: w.kind, name: w.name, w, from }); from = i; } }
  return { at, X, Z, edges };
}
// Two edges of a kind that meet where nothing else does become one.
export function straighten(g) {
  const E = g.edges, of = Array.from({ length: g.X.length }, () => []); E.forEach((e, i) => { of[e.a].push(i); of[e.b].push(i); });
  for (let v = 0; v < of.length; v++) {
    const l = of[v]; if (l.length !== 2 || l[0] === l[1]) continue; const e = E[l[0]], f = E[l[1]]; if (e.kind !== f.kind || e.name !== f.name) continue;
    const p = e.b === v ? e.p : [...e.p].reverse(), q = f.a === v ? f.p : [...f.p].reverse(), a = e.b === v ? e.a : e.b, b = f.a === v ? f.b : f.a; if (a === b) continue;
    e.a = a; e.b = b; e.p = [...p, ...q.slice(1)]; const o = of[b], i = o.indexOf(l[1]); if (i >= 0) o[i] = l[0]; f.dead = true; of[v] = [];
  }
  g.edges = E.filter(e => !e.dead);
}
// Leaves out places nobody uses.
export function compact(g) { const map = new Int32Array(g.X.length).fill(-1); let n = 0; const X = [], Z = []; for (const e of g.edges) for (const k of ['a', 'b']) { if (map[e[k]] < 0) { map[e[k]] = n++; X.push(g.X[e[k]]); Z.push(g.Z[e[k]]); } e[k] = map[e[k]]; } g.X = X; g.Z = Z; return map; }
// What hangs together, with the length of each part in metres.
export function parts(n, edges) {
  const f = Int32Array.from({ length: n }, (_, i) => i), find = a => { while (f[a] !== a) a = f[a] = f[f[a]]; return a; }; for (const e of edges) { const a = find(e.a), b = find(e.b); if (a !== b) f[a] = b; }
  const size = new Map(); for (const e of edges) { const r = find(e.a); size.set(r, (size.get(r) ?? 0) + length(e.p)); } return { find, size, main: [...size].sort((p, q) => q[1] - p[1])[0][0] };
}
// nearest(X, Z)(x, z, ok, reach): the place closest to a point that is ok(place), or -1.
export function nearest(X, Z, cell = 25) {
  const m = new Map(), k = (x, z) => Math.floor(x / cell) * 65536 + Math.floor(z / cell); for (let i = 0; i < X.length; i++) { const q = k(X[i], Z[i]), l = m.get(q); if (l) l.push(i); else m.set(q, [i]); }
  return (x, z, ok = () => true, reach = cell) => { let best = reach, r = -1; const R = Math.ceil(reach / cell); for (let i = -R; i <= R; i++) for (let j = -R; j <= R; j++) for (const v of m.get(k(x + i * cell, z + j * cell)) ?? []) { const d = hyp(X[v] - x, Z[v] - z); if (d < best && ok(v)) { best = d; r = v; } } return r; };
}
// Words that are numbered as they come.
export function words() { const list = [''], at = new Map([['', 0]]); return { list, of(w) { let i = at.get(w); if (i === undefined) { at.set(w, i = list.length); list.push(w); } return i; } }; }
// Names of streets as people write them: { street: 'HYDE', st_type: 'ST' } → 'Hyde Street'
const TYPE = { AVE: 'Avenue', ST: 'Street', DR: 'Drive', BLVD: 'Boulevard', WAY: 'Way', RD: 'Road', ALY: 'Alley', PL: 'Place', TER: 'Terrace', LN: 'Lane', CT: 'Court', CIR: 'Circle', HWY: 'Highway', PLZ: 'Plaza', PARK: 'Park', LOOP: 'Loop', ROW: 'Row', WALK: 'Walk', STWY: 'Stairway', STPS: 'Steps', PATH: 'Path', HL: 'Hill', PSGE: 'Passage', XING: 'Crossing' };
export const proper = r => { const w = (r.street ?? '').toLowerCase().replace(/^0/, '').replace(/\b[a-z]/g, c => c.toUpperCase()).replace(/^(\d+)(St|Nd|Rd|Th)\b/, (m, n, s) => n + s.toLowerCase()).replace(/\bMc([a-z])/g, (m, c) => 'Mc' + c.toUpperCase()).replace(/\bO'([a-z])/g, (m, c) => "O'" + c.toUpperCase()); return (w + ' ' + (TYPE[r.st_type] ?? '')).trim(); };
