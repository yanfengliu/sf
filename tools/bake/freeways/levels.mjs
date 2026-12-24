// The heights of all lines. Second round: levels that belong to a deck above are taken away from the road below.
//   node tools/heavy.mjs bake --as freeways --gb 6 -- node tools/bake/freeways/levels.mjs        writes data/work/freeways/level.v8
import { chains, partAt } from './chains.mjs'; import { crew, keep, started } from './crew.mjs'; import { Points } from './points.mjs'; import { STEP, track } from './level.mjs';
// Asks for all heights of decks that lie on a higher layer of the map above a place.
export function over(decks, C = chains()) {
  const G = new Map(), S = 8; for (const { id, x, z, y, seen } of decks) for (let i = 0; i < x.length; i += 2) { if (!seen[i]) continue; const p = partAt(C[id], i * STEP), k = Math.floor(x[i] / S) * 4096 + Math.floor(z[i] / S), e = { id, x: x[i], z: z[i], y: y[i], layer: p.layer, r: Math.max(4, p.lanes * 1.85 + 2.5) }, l = G.get(k); l ? l.push(e) : G.set(k, [e]); }
  // Lines that part or join lie on one level there.
  const knots = new Map(), note = (a, b, p) => { for (const [u, v] of [[a, b], [b, a]]) { const m = knots.get(u) ?? new Map(); (m.get(v) ?? m.set(v, []).get(v)).push(p); knots.set(u, m); } }; for (const c of C) for (const [e, p] of [[c.a, c.line[0]], [c.b, c.line.at(-1)]]) if (e.chain != null) note(c.id, e.chain, p);
  return (x, z, layer, not) => { let out = null; const near = knots.get(not); const a = Math.floor(x / S), b = Math.floor(z / S); for (let u = -2; u < 3; u++) for (let v = -2; v < 3; v++) for (const e of G.get((a + u) * 4096 + b + v) ?? []) if (e.layer > layer && e.id !== not && Math.hypot(e.x - x, e.z - z) < e.r && !near?.get(e.id)?.some(p => Math.hypot(p[0] - x, p[1] - z) < 220)) (out ??= []).push(e.y); return out; };
}
export const ready = async w => { const C = chains(); return { C, P: new Points(30), decks: w?.decks ? over(w.decks, C) : null }; };
export function job(id, { C, P, decks }) { const c = C[id], t = track(P, c, decks ? (x, z, layer) => decks(x, z, layer, id) : null), n = t.lev.length, x = new Float32Array(n), z = new Float32Array(n); for (let i = 0; i < n; i++) { const q = t.L.at(i * STEP); x[i] = q.x; z[i] = q.z; } return { id, n, x, z, y: t.y ? Float32Array.from(t.y) : null, seen: t.seen, kind: t.kind }; }
if (started(import.meta.url)) {
  const C = chains(), t0 = Date.now(), ids = C.map(c => c.id), big = i => C[i].length, one = await crew('./levels.mjs', 'job', ids, { big }), two = await crew('./levels.mjs', 'job', ids, { big, with: { decks: one.filter(o => o.y) } }); keep('level', two);
  let moved = 0, m = 0; two.forEach((b, k) => { const a = one[k]; if (!a.y || !b.y) return; for (let i = 0; i < b.n; i++) { m++; if (Math.abs(a.y[i] - b.y[i]) > 0.5) moved++; } }); console.log('lines', two.length, 'without any height', two.filter(o => !o.y).map(o => o.id).join(' ') || 'none', 'stations', m, 'changed by the second round', moved, ((Date.now() - t0) / 1000).toFixed(1) + ' s');
}
