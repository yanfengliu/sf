import { flat } from '../../../flat.js';
import { Geo } from '../mesh.js';
import { Lines } from '../members.js';
import { table } from '../styles.js';
import { crown, top } from './head.js';
import { cradles } from './cradle.js';
import { GG, LG } from './plan.js';
import { hands, places, units } from './rope.js';

// Builds what is added to the Golden Gate Bridge close by (close.js), off the main thread.
const lines = L => ({ A: L.A.slice(0, L.n * 4), B: L.B.slice(0, L.n * 4), K: L.K.slice(0, L.n), n: L.n });
// The same thin members, given in the frame of a tower, for the one that stands at s; the northern one stands turned round.
const placed = (L, s) => { const q = lines(L), e = s ? -1 : 1; for (const V of [q.A, q.B]) for (let i = 0; i < V.length; i += 4) { const a = V[i] * e + s, t = V[i + 2] * e; V[i] = GG.X(a, t); V[i + 2] = GG.Z(a, t); } for (let i = 3; i < q.B.length; i += 4) q.B[i] = 0; return q; };
export function make() {
  const G = new Geo(1 << 16), L = new Lines(), H = new Lines(), own = [0, LG].map(s => { const G = new Geo(1 << 13), L = new Lines(); crown(G, L, !s); if (!s) cradles(G, L); return { geo: flat(G.build()), rods: placed(L, s) }; }); top(G, L); hands(H); const h = lines(H); for (let i = 3; i < h.B.length; i += 4) h.B[i] = 0.35; // the hand ropes go when 35 cm are less than a pixel
  return { top: flat(G.build()), own, rods: [0, LG].map(s => placed(L, s)), hands: h, units: units().map(({ name, G }) => ({ name, geo: flat(G.build()) })), places: places(), styles: table.map(r => Array.from(r)) };
}
if (typeof WorkerGlobalScope !== 'undefined') { const out = make(), keep = []; const geo = g => { for (const p of g.parts) keep.push(p[1].buffer); if (g.index) keep.push(g.index.buffer); }; geo(out.top); for (const o of out.own) geo(o.geo); for (const u of out.units) geo(u.geo); for (const l of [...out.rods, ...out.own.map(o => o.rods), out.hands]) keep.push(l.A.buffer, l.B.buffer, l.K.buffer); postMessage(out, [...new Set(keep)]); }
