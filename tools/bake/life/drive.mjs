// The streets as one drives them, for the whole city (from OpenStreetMap): junctions, streets with direction, lanes and the time on a quiet morning, with hub lists (hubs-oneway.mjs) → data/work/life/drive.bin
// node tools/bake/life/drive.mjs [--dir folder]
// The freeways reach past the city line as far as they are drawn: over the Golden Gate Bridge, and south to San Bruno Mountain; there the way out is tied to the way in (TURN), which nobody drives.
import fs from 'node:fs'; import path from 'node:path'; import { pack } from '../pack.mjs'; import { hubsOneWay } from './hubs-oneway.mjs'; import { DIR, read, weave, compact, parts, length, height, words } from './weave.mjs'; import { UNIT } from '../../../src/life/way.js';
const T0 = Date.now(), log = (...a) => console.log(((Date.now() - T0) / 1000).toFixed(1).padStart(6) + ' s ', ...a), hyp = Math.hypot, W = words();
// Metres a second between stops when nobody is in the way, and the rank of a street.
const FREE = { motorway: 21, motorway_link: 12, trunk: 13.5, trunk_link: 10, primary: 12, primary_link: 9, secondary: 10.8, secondary_link: 8, tertiary: 9, tertiary_link: 8, unclassified: 7.5, residential: 7, residential_link: 7, living_street: 3 }, RANK = { motorway: 0, trunk: 1, primary: 2, secondary: 3, tertiary: 4, unclassified: 5, residential: 6, living_street: 7 };
const sign = new Map(read('corners.json').filter(c => c.t.highway === 'traffic_signals' || c.t.highway === 'stop').map(c => [c.id, c.t.highway === 'stop' ? 1 : 2])), WAIT = (kind, s) => s === 1 ? 6 : s === 2 ? [4, 4.5, 5, 6.5, 9, 14, 14, 14][kind] : 0; // seconds lost at a stop sign and, on average, at a light: the big streets have a green wave and most of the green, whoever crosses them waits
const TURN = [[[-5405, -3389], [-5416, -3386]], [[2524, 11991], [2520, 11826]], [[-4425, 12335], [-4400, 12058]]], MARIN = w => w.p.some(q => q[1] < -640 && q[0] < -4985) && !/Golden Gate Bridge|Presidio Parkway/.test(w.t.name ?? '') || w.p.every(q => q[1] < -3420 && q[0] < -4600);
const raw = read('roads.json').filter(w => FREE[w.t.highway] && !MARIN(w)); for (const [out, back] of TURN) { const end = (c, k) => { let best = 60, r = null; for (const w of raw) if (/^motorway/.test(w.t.highway)) { const i = k ? 0 : w.p.length - 1, d = hyp(w.p[i][0] - c[0], w.p[i][1] - c[1]); if (d < best) { best = d; r = [w.p[i], w.n[i]]; } } if (!r) throw Error('no end of a freeway at ' + c); return r; }, [p, n] = end(out, 0), [q, m] = end(back, 1); raw.push({ t: { highway: 'motorway_link', oneway: 'yes', lanes: '1' }, p: [p, q], n: [n, m] }); }
const ways = raw.map(w => {
  const back = w.t.oneway === '-1', one = w.t.oneway === 'yes' || back || w.t.junction === 'roundabout' || /^motorway/.test(w.t.highway) && w.t.oneway !== 'no', big = /^(motorway|trunk|primary)$/.test(w.t.highway);
  return { p: back ? [...w.p].reverse() : w.p, n: back ? [...w.n].reverse() : w.n, kind: RANK[w.t.highway.replace('_link', '')], name: W.of(w.t.name ?? ''), one, lanes: Math.min(8, +w.t.lanes || (big ? one ? 3 : 4 : one ? 1 : 2)), v: Math.min(FREE[w.t.highway], w.t.maxspeed ? parseFloat(w.t.maxspeed) * 0.447 : 99), high: Math.max(-4, Math.min(4, parseInt(w.t.layer) || 0)) };
});
const g = weave(ways);
// Stop signs and lights stand a little before the junction or on it: they count for the piece of street that ends there.
for (const e of g.edges) { const f = e.w.n.slice(e.from, e.from + e.p.length).map(id => sign.get(id) ?? 0), half = Math.max(1, f.length >> 1); e.stopB = Math.max(...f.slice(half)); e.stopA = Math.max(...f.slice(0, half)); }
{ const { find, main } = parts(g.X.length, g.edges); g.edges = g.edges.filter(e => find(e.a) === main); compact(g); }
// Only what can be reached and left again.
for (let was = -1; was !== g.edges.length;) {
  was = g.edges.length; const n = g.X.length, to = Array.from({ length: n }, () => []), from = Array.from({ length: n }, () => []); for (const e of g.edges) { to[e.a].push(e.b); from[e.b].push(e.a); if (!e.w.one) { to[e.b].push(e.a); from[e.a].push(e.b); } }
  let s = 0, best = 1e9; for (let v = 0; v < n; v++) { const d = hyp(g.X[v], g.Z[v]); if (d < best) { best = d; s = v; } }
  const reach = A => { const seen = new Uint8Array(n), q = [s]; seen[s] = 1; while (q.length) for (const u of A[q.pop()]) if (!seen[u]) { seen[u] = 1; q.push(u); } return seen; }, f = reach(to), b = reach(from); g.edges = g.edges.filter(e => f[e.a] && b[e.a] && f[e.b] && b[e.b]); compact(g);
}
const E = g.edges, N = g.X.length; for (const e of E) { const t = length(e.p) / e.w.v; e.out = Math.max(1, Math.round((t + WAIT(e.kind, e.stopB)) / UNIT)); e.back = e.w.one ? Infinity : Math.max(1, Math.round((t + WAIT(e.kind, e.stopA)) / UNIT)); }
log(`${N} junctions, ${E.length} streets, ${(E.reduce((s, e) => s + length(e.p), 0) / 1000).toFixed(0)} km, ${E.filter(e => e.w.one).length} one way`);
const H = hubsOneWay({ n: N, a: E.map(e => e.a), b: E.map(e => e.b), out: E.map(e => e.out), back: E.map(e => e.back) }, { log });
const shape = new Float32Array(E.reduce((s, e) => s + e.p.length, 0) * 2), from = new Uint32Array(E.length + 1), u16 = f => Uint16Array.from(E, e => Math.min(65535, Math.round(f(e)))), u8 = f => Uint8Array.from(E, f), xz = new Float32Array(N * 2); let q = 0;
E.forEach((e, i) => { for (const p of e.p) { shape[q * 2] = p[0]; shape[q * 2 + 1] = p[1]; q++; } from[i + 1] = q; }); g.X.forEach((x, i) => { xz[i * 2] = x; xz[i * 2 + 1] = g.Z[i]; });
const buf = pack([{ name: 'nodes', data: { xz: { array: xz, size: 2, step: 0.1 }, y: { array: Float32Array.from(g.X, (x, i) => height(x, g.Z[i])), step: 0.05 } } },
  { name: 'edges', names: W.list, unit: UNIT, data: { a: u16(e => e.a), b: u16(e => e.b), out: u16(e => e.out), back: u16(e => e.back), len: { array: Float32Array.from(E, e => length(e.p)), step: 0.1 }, kind: u8(e => e.kind), lanes: u8(e => e.w.lanes), stops: u8(e => e.stopA | e.stopB << 2), high: Int8Array.from(E, e => e.w.high), name: u16(e => e.name), from, shape: { array: shape, size: 2, step: 0.1 } } },
  { name: 'to', data: { tofirst: H.to.first, tohub: H.to.hub, totime: H.to.time } }, { name: 'from', data: { fromfirst: H.from.first, fromhub: H.from.hub, fromtime: H.from.time } }]);
const at = process.argv.indexOf('--dir'); fs.writeFileSync(path.join(at > 0 ? process.argv[at + 1] : DIR, 'drive.bin'), buf); log(`drive.bin ${(buf.length / 1e6).toFixed(1)} MB`);

// Checked against plain search in the direction of traffic.
const go = Array.from({ length: N }, () => []); for (const e of E) { go[e.a].push([e.b, e.out]); if (e.back < Infinity) go[e.b].push([e.a, e.back]); } let bad = 0, seen = 0;
for (let k = 0; k < 10; k++) {
  const s = Math.floor((k + 0.5) / 10 * N), d = new Float64Array(N).fill(Infinity), Q = [[0, s]]; d[s] = 0; while (Q.length) { let m = 0; for (let i = 1; i < Q.length; i++) if (Q[i][0] < Q[m][0]) m = i; const [t, x] = Q[m]; Q[m] = Q[Q.length - 1]; Q.pop(); if (t > d[x]) continue; for (const [y, c] of go[x]) if (t + c < d[y]) { d[y] = t + c; Q.push([d[y], y]); } }
  for (let t = k; t < N; t += 53) { seen++; let i = H.to.first[s], j = H.from.first[t], best = Infinity; while (i < H.to.first[s + 1] && j < H.from.first[t + 1]) { const a = H.to.hub[i], b = H.from.hub[j]; if (a === b) best = Math.min(best, H.to.time[i++] + H.from.time[j++]); else if (a < b) i++; else j++; } if (Math.abs(best - d[t]) > 0.51) bad++; }
}
log(`checked ${seen} pairs against plain search, ${bad} differ`); if (bad) process.exitCode = 1;
