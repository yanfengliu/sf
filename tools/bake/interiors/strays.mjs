// What of the outside of a house shows inside its rooms: walls of bays that begin inside, bands that run on across a bay, things on the roof that reach into a higher part.
//   node tools/bake/interiors/strays.mjs [step at] [--list n]     counted by the function of the house generator that draws it, with places
//   node tools/bake/interiors/strays.mjs 286,376                  room by room
// Counted is only what can be seen from inside: the front of a surface, more than 12 mm inside the room. Less than 100 square centimetres in a room do not count.
import fs from 'node:fs'; import path from 'node:path'; import { isMainThread } from 'node:worker_threads'; import { fileURLToPath } from 'node:url';
import { ROOT, overAll, records } from './pool.mjs'; import { build } from '../../../src/world/buildings/house.js'; import { Geo } from '../../../src/world/buildings/geo.js'; import { openings } from '../../../src/world/buildings/openings.js'; import { layout } from '../../../src/world/interiors/inside.js'; import { box, holds } from '../../../src/world/interiors/shape.js';
const facts = path.join(ROOT, 'data/work/interiors.json'), known = fs.existsSync(facts) ? JSON.parse(fs.readFileSync(facts, 'utf8')) : [], key = r => r.seed + ':' + r.o.join(), place = new Map(records().map((r, i) => [key(r), i])), DEEP = 12, LEAST = 0.01;
const off = (loops, x, z) => { let d = 1e9; for (const p of loops) for (let i = 0; i < p.length; i++) { const a = p[i], b = p[(i + 1) % p.length], ex = b[0] - a[0], ez = b[1] - a[1], k = Math.max(0, Math.min(1, ((x - a[0]) * ex + (z - a[1]) * ez) / (ex * ex + ez * ez || 1))); d = Math.min(d, Math.hypot(a[0] + ex * k - x, a[1] + ez * k - z)); } return d; };

// The lines of the generator that made the corners in want. n: corners of the whole house.
function makers(r, want, n) {
  const v0 = Geo.prototype.v, all = new Map(), was = Error.stackTraceLimit; Error.stackTraceLimit = 14;
  const name = t => t.trim().replace(/^at (new )?/, '').replace(/\(?file:.*\//, '').replace(/[()]/g, '').replace(/^Array\.\w+ <anonymous> /, '').replace(/:\d+$/, '');
  Geo.prototype.v = function (...a) { if (want.has(this.n)) { let m = all.get(this); if (!m) all.set(this, m = new Map()); m.set(this.n, new Error().stack.split('\n').slice(2).filter(t => /\.js:/.test(t) && !/geo\.js/.test(t)).map(name).filter((t, i, l) => l.indexOf(t) === i).slice(0, 3).join(' < ')); } return v0.apply(this, a); };
  try { build(r, 0); } finally { Geo.prototype.v = v0; Error.stackTraceLimit = was; }
  return [...all].filter(([g]) => g.n === n)[0]?.[1] ?? new Map();
}

export function each(r) {
  if (!r || r.gone) return null;
  const { P, W } = layout(r, openings(r), known[place.get(key(r))]), g = build(r, 0), I = g.idx ?? g.index, c = Math.cos(r.a), s = Math.sin(r.a), floors = new Map(), hits = []; let rooms = 0;
  const V = k => { const x = g.pos[k * 3] - r.o[0], z = g.pos[k * 3 + 2] - r.o[1], [u, v] = P.S.plan([x * c - z * s, x * s + z * c]); return [u, (g.pos[k * 3 + 1] - r.y) * 1000, v]; };
  for (const z of P.zones) { const w = W.get(z.id); if (!w || /stair|lift|shaft/.test(z.use)) continue; rooms++; const e = { z, w, b: box(w.loops), y0: z.y * 1000, y1: (z.y + z.h) * 1000 }; for (let k = Math.floor(e.y0 / 1000); k <= Math.floor(e.y1 / 1000); k++) (floors.get(k) ?? floors.set(k, []).get(k)).push(e); }
  for (let t = 0; t < I.length; t += 3) {
    const p = [V(I[t]), V(I[t + 1]), V(I[t + 2])], e = p[1].map((v, k) => v - p[0][k]), f = p[2].map((v, k) => v - p[0][k]), l = Math.hypot(e[1] * f[2] - e[2] * f[1], e[2] * f[0] - e[0] * f[2], e[0] * f[1] - e[1] * f[0]); if (l < 200) continue;
    const ny = g.nor[I[t] * 4 + 1] / 127, n = Math.max(1, Math.min(40, Math.ceil(Math.max(Math.hypot(...e), Math.hypot(...f), Math.hypot(...f.map((v, k) => v - e[k]))) / 150))), a = l / 2e6 / (n * n), by = new Map();
    for (let u = 0; u < n; u++) for (let v = 0; v < 2 * (n - u) - 1; v++) {
      const odd = v & 1, q = (u + (odd ? 2 : 1) / 3) / n, w = ((v >> 1) + (odd ? 2 : 1) / 3) / n, x = p[0].map((o, k) => o + e[k] * q + f[k] * w), L = floors.get(Math.floor(x[1] / 1000)); if (!L) continue;
      for (const o of L) {
        if (x[0] < o.b[0] + DEEP || x[0] > o.b[2] - DEEP || x[2] < o.b[1] + DEEP || x[2] > o.b[3] - DEEP || x[1] < o.y0 + DEEP || x[1] > o.y1 - DEEP) continue;
        if ((ny < -0.7 && x[1] < o.y0 + 700) || (o.w.lid && x[1] > o.w.lid.at(x[0], x[2]) - DEEP) || !holds(o.w.loops, x[0], x[2])) continue; // nobody looks at the underside of what lies on the floor
        const d = off(o.w.loops, x[0], x[2]); if (d < DEEP) continue; const h = by.get(o) ?? by.set(o, { o, m2: 0, lo: 1e9, hi: -1e9, at: x, d: 0 }).get(o); h.m2 += a; h.lo = Math.min(h.lo, x[1] - o.y0); h.hi = Math.max(h.hi, x[1] - o.y0); if (d > h.d) { h.d = d; h.at = x; }
      }
    }
    for (const h of by.values()) hits.push({ ...h, v: I[t] });
  }
  const who = hits.length && !r.o2?.traced ? makers(r, new Set(hits.map(h => h.v)), g.pos.length / 3) : null, out = new Map();
  for (const h of hits) {
    const by = who ? who.get(h.v) ?? '?' : 'made by hand', k = h.o.z.id + '|' + by, o = out.get(k) ?? out.set(k, { room: h.o.z.id, name: h.o.z.name, by, m2: 0, lo: 1e9, hi: -1e9, deep: 0 }).get(k);
    o.m2 += h.m2; o.lo = Math.min(o.lo, h.lo); o.hi = Math.max(o.hi, h.hi); if (h.d > o.deep) { o.deep = h.d; o.at = P.S.house(h.at[0], h.at[2]).map(v => +v.toFixed(2)); o.y = +(h.at[1] / 1000).toFixed(2); }
  }
  return { rooms, list: [...out.values()].filter(o => o.m2 > LEAST).map(o => ({ ...o, m2: +o.m2.toFixed(3), lo: Math.round(o.lo), hi: Math.round(o.hi), deep: Math.round(o.deep) })) };
}

if (isMainThread) {
  const a = process.argv.slice(2), at = a.indexOf('--list'), most = at < 0 ? 28 : +a.splice(at, 2)[1], few = a[0]?.includes(',') || a.length === 1, all = records().map((_, i) => i), ids = few ? a[0].split(',').filter(Boolean).map(Number) : all.filter(i => i % +(a[0] ?? 1) === +(a[1] ?? 0));
  const out = await overAll(fileURLToPath(import.meta.url), {}, ids, Math.min(14, ids.length)), T = new Map(), rooms = new Set(), houses = new Set(), dump = []; let n = 0, err = 0, m2 = 0;
  out.forEach((q, k) => {
    const i = ids[k]; if (q?.error) { if (err++ < 3) console.log(i, q.error); return; } if (!q) return; n += q.rooms;
    for (const o of q.list) { rooms.add(i + ':' + o.room); houses.add(i); m2 += o.m2; dump.push({ i, ...o }); const t = T.get(o.by) ?? T.set(o.by, { rooms: new Set(), houses: new Set(), m2: 0, at: [] }).get(o.by); t.rooms.add(i + ':' + o.room); t.houses.add(i); t.m2 += o.m2; t.at.push([o.m2, `${i} (${o.at.join(', ')}, ${o.y})`]); }
  });
  console.log(`${ids.length} houses, errors ${err}: ${rooms.size} of ${n} rooms (${(rooms.size / n * 100).toFixed(2)} %) in ${houses.size} houses show ${m2.toFixed(0)} m2 of the outside`);
  if (few) for (const o of dump.sort((p, q) => q.m2 - p.m2).slice(0, 60)) console.log(`${o.i} r${o.room} ${o.name} ${o.m2} m2, ${o.lo} to ${o.hi} mm above the floor, ${o.deep} mm deep, at ${o.at.join(', ')}, ${o.y}: ${o.by}`);
  else for (const [by, t] of [...T].sort((p, q) => q[1].m2 - p[1].m2).slice(0, most)) console.log(`${String(t.rooms.size).padStart(5)} rooms ${String(t.houses.size).padStart(4)} houses ${t.m2.toFixed(1).padStart(7)} m2  ${by}   ${t.at.sort((p, q) => q[0] - p[0]).slice(0, 4).map(q => q[1]).join('; ')}`);
  fs.mkdirSync(path.join(ROOT, '.cache/interiors'), { recursive: true }); fs.writeFileSync(path.join(ROOT, '.cache/interiors/strays.json'), JSON.stringify(dump));
}
