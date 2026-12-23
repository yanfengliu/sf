import { unpack } from '../pack.js';
import { open, recordOf, sampler } from './record.js';
import { Mass } from './massing.js';
import { styleOf } from '../buildings/style.js';
import { build } from '../buildings/house.js';
import { merge } from '../buildings/merge.js';
// One of a few helpers off the main thread. { from, to }: the light version of a run of houses. { cell, from, to }: a block of houses in full. { house, lod }: a single one, close up.
let T = null, ground = null, gone = null; const rec = i => recordOf(T, i, ground);
onmessage = ({ data: d }) => {
  if (d.file) { T = open(unpack(d.file)[0]); ground = sampler(d.grid); gone = new Set(d.gone); return; }
  if (d.cell !== undefined) { const list = []; for (let i = d.from; i < d.to; i++) if (!gone.has(T.id[i])) list.push(i); const g = merge(list.map(rec), 2); g.house = Uint32Array.from(list); postMessage({ cell: d.cell, g }, Object.values(g).map(a => a.buffer)); return; }
  if (d.house !== undefined) { const g = build(rec(d.house), d.lod); postMessage({ house: d.house, lod: d.lod, g }, [g.pos.buffer, g.nor.buffer, g.col.buffer, g.uv.buffer, g.sd.buffer, g.idx.buffer]); return; }
  const m = new Mass(d.to - d.from), start = new Uint32Array(d.runs.length), count = new Uint32Array(d.runs.length), ball = new Float32Array(d.runs.length * 4);
  d.runs.forEach(([a, b], k) => {
    start[k] = m.ni; let x0 = 1e9, y0 = 1e9, z0 = 1e9, x1 = -1e9, y1 = -1e9, z1 = -1e9; for (let i = a; i < b; i++) { const r = rec(i); for (const [u, v] of r.ring) { const c = Math.cos(r.a), s = Math.sin(r.a), x = r.o[0] + u * c + v * s, z = r.o[1] - u * s + v * c; x0 = Math.min(x0, x); x1 = Math.max(x1, x); z0 = Math.min(z0, z); z1 = Math.max(z1, z); } y0 = Math.min(y0, r.y - 1); y1 = Math.max(y1, r.y + r.h + 5); if (!gone.has(T.id[i])) m.house(i, d.from, r, styleOf(r)); }
    count[k] = m.ni - start[k]; ball.set([(x0 + x1) / 2, (y0 + y1) / 2, (z0 + z1) / 2, Math.hypot(x1 - x0, y1 - y0, z1 - z0) / 2], k * 4);
  });
  const quads = m.quads.slice(0, m.nq * 4), idx = m.idx.slice(0, m.ni); postMessage({ part: d.part, homes: m.homes, quads, idx, start, count, ball }, [m.homes.buffer, quads.buffer, idx.buffer, start.buffer, count.buffer, ball.buffer]);
};
