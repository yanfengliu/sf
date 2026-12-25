// Does something in a room go through its walls? Every piece of furniture, lamp and curtain is drawn as the page does, and each of its points must lie in its own room or at most a few centimetres behind the face of a wall, where nobody sees it: walls between rooms are 12 cm thick, what goes further hangs in the next room.
//   node tools/bake/interiors/through.mjs [step] [offset]      or   ids 3,17      --list 20   the deepest ones
import path from 'node:path'; import { isMainThread } from 'node:worker_threads'; import { fileURLToPath } from 'node:url';
import { overAll, records, facts } from './pool.mjs'; import { openings } from '../../../src/world/buildings/openings.js'; import { layout } from '../../../src/world/interiors/inside.js'; import { cell, divide } from '../../../src/world/interiors/cell.js'; import { Pen } from '../../../src/world/interiors/pen.js'; import { holds } from '../../../src/world/interiors/shape.js';
const known = facts(), DEEP = 0.03, SHAFT = /stair|well|lift|void/;

// Every piece is drawn inside one call of frame(); what the drawing adds afterwards to the same piece (folding it back into the room) has happened when the next one begins.
let see = null, last = null; const flush = () => { const l = last; last = null; if (l && see && l.pen.n === l.end) see(l); }, frame = Pen.prototype.frame;
Pen.prototype.frame = function (x, z, at, draw) { if (!see || this.nested) return frame.call(this, x, z, at, draw); flush(); this.nested = true; const from = this.n; try { return frame.call(this, x, z, at, draw); } finally { this.nested = false; last = { pen: this, from, end: this.n, n: z, at }; } };
const away = (loops, x, y) => { let best = 1e9; for (const p of loops) for (let i = 0, j = p.length - 1; i < p.length; j = i++) { const a = p[j], b = p[i], u = b[0] - a[0], v = b[1] - a[1], t = Math.max(0, Math.min(1, ((x - a[0]) * u + (y - a[1]) * v) / (u * u + v * v || 1))); best = Math.min(best, Math.hypot(x - a[0] - u * t, y - a[1] - v * t)); } return best; };

export function each(r) {
  const L = layout(r, openings(r), known[r.id]), P = L.P, out = { n: 0, bad: [] };
  for (const [id, w] of L.W) {
    const z = P.zones[id], list = z && w.segs?.length ? L.F.pieces.filter(p => p.room === id) : []; if (!list.length) continue; const loops = [...w.loops, ...(w.caps ?? []).map(c => c.loop)].map(l => l.map(p => [p[0] / 1000, p[1] / 1000]));
    see = ({ pen, from, end, n, at }) => {
      const p = list.find(p => Math.abs(p.at[0] / 1000 - at[0]) < 1e-6 && Math.abs(p.at[1] / 1000 - at[2]) < 1e-6 && (p.kind === 'lamp' || p.n === n && Math.abs((p.y ?? 0) / 1000 - at[1]) < 1e-6)); if (!p || end === from) return; out.n++; const Q = pen.pos; let deep = 0, where = null, lo = 0, hi = 0;
      for (let i = from; i < end; i++) { let x = Q[i * 3], y = Q[i * 3 + 1], v = Q[i * 3 + 2]; lo = Math.min(lo, y); hi = Math.max(hi, y - z.h); if (p.kind === 'curtain') { const l = -0.04 - (x - at[0]) * n[0] - (v - at[2]) * n[1]; if (l > 0) { x += n[0] * l; v += n[1] * l; } } /* a curtain may fill the opening behind it */ if (holds(loops, x, v)) continue; const g = away(loops, x, v); if (g > deep) { deep = g; where = [x, v, y].map(q => +q.toFixed(2)); } }
      if (deep > DEEP) out.bad.push([p.kind, z.name + ' ' + id, 'wall', deep, where]); else if (!SHAFT.test(z.use) && !z.step && lo < -DEEP) out.bad.push([p.kind, z.name + ' ' + id, 'floor', -lo]); else if (!SHAFT.test(z.use) && hi > DEEP) out.bad.push([p.kind, z.name + ' ' + id, 'ceiling', hi]);
    };
    try { const parts = divide(list.slice()).length; for (let k = parts > 1 ? 1 : 0; k < parts; k++) { cell(L, id, 0, k); flush(); } } finally { see = last = null; }
  }
  return out;
}

if (isMainThread && process.argv[1] && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  const A = process.argv.slice(2), at = A.indexOf('--list'), show = at < 0 ? 20 : +A[at + 1]; if (at >= 0) A.splice(at, 2); const all = records(), [step, off] = [+A[0] || 1, +A[1] || 0], ids = A[0] === 'ids' ? A[1].split(',').map(Number) : all.filter(r => !r.gone && r.id % step === off).map(r => r.id), t0 = Date.now(), R = await overAll(fileURLToPath(import.meta.url), {}, ids);
  let n = 0, wrong = 0; const bad = [], kinds = new Map(); R.forEach((o, k) => { if (!o || o.error) { if (wrong++ < 3) console.log(ids[k], o?.error); return; } n += o.n; for (const b of o.bad) { bad.push([ids[k], ...b]); const q = kinds.get(b[0] + ', ' + b[2]) ?? [0, 0]; q[0]++; q[1] = Math.max(q[1], b[3]); kinds.set(b[0] + ', ' + b[2], q); } });
  const part = bad.length / n * 100; console.log(`${ids.length} houses in ${Math.round((Date.now() - t0) / 1000)} s, errors ${wrong}; ${part > 0.2 ? '!' : ' '} ${bad.length} of ${n} things go through a wall, a floor or a ceiling (${part.toFixed(3)} %, limit 0.2 %)`);
  for (const [k, [c, d]] of [...kinds].sort((a, b) => b[1][0] - a[1][0])) console.log(`   ${k.padEnd(24)} ${String(c).padStart(5)}   deepest ${d.toFixed(2)} m`); for (const b of bad.sort((a, c) => c[4] - a[4]).slice(0, show)) console.log(`      house ${b[0]}, ${b[2]}: ${b[1]} through the ${b[3]} by ${b[4].toFixed(2)} m${b[5] ? ' at ' + b[5].join(', ') : ''}`);
}
