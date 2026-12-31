// What the lens flies past: roofs and crowns of trees close to its way, out of the same files the page reads (public/world). Where these are missing nothing passes, and the wind is only wind.
//   const P = await passing(S);   P.near(t) → [left, right] how close something is on each side: 1 at arm's length, 0.35 at six metres, 0.1 at twenty, 0 in open air
//   P.things: [{ t, d, at, side, kind, size }] every roof and crown at the moment it is closest: second of the film, metres, its place, metres to the right of the lens. P.ground(x, z): how high the ground lies there, null where nobody can say
import fs from 'node:fs'; import path from 'node:path'; import { clamp } from './dsp.mjs';
const { floor, hypot, max, min } = Math, WORLD = path.resolve(import.meta.dirname, '../../../public/world'), HZ = 240, FAR = 24, OFF = [-16, -11, -7, -4, -2, 0, 2, 4, 7, 11, 16];
export const close = d => (6 / (6 + max(0, d))) ** 1.5;
let kept = null;
export async function passing(S) {
  if (kept?.T === S.T && kept.name === S.film.name) return kept; const m = Math.ceil(S.T * HZ) + 2, L = new Float32Array(m), R = new Float32Array(m), things = []; let ready = false, floor0 = null;
  try {
    const { unpack } = await import('../../bake/pack.mjs'), Rec = await import('../../../src/world/town/record.js'), { Solids } = await import('../../../src/world/solids.js'), open = f => unpack(fs.readFileSync(path.join(WORLD, f))), [land] = await open('land.bin'), ground = floor0 = Rec.sampler({ ...land, a: land.data.city.array });
    // only what stands within thirty metres of the way counts
    const cell = 32, key = (x, z) => floor(x / cell) * 65536 + floor(z / cell), way = new Set(); for (let t = 0; t < S.T; t += 1 / 60) { const [x, , z] = S.at(t); for (let i = -1; i < 2; i++) for (let k = -1; k < 2; k++) way.add(key(x + i * cell, z + k * cell)); }
    const list = (await open('buildings.bin'))[0].list.filter(h => !h.gone && way.has(key(h.o[0], h.o[1]))); for (const f of fs.readdirSync(path.join(WORLD, 'homes')).filter(f => f.endsWith('.bin')).sort()) { const T = Rec.unfold(...await open(`homes/${f}`)); for (let i = 0; i < T.n; i++) if (way.has(key(...Rec.centre(T, i)))) list.push(Rec.recordOf(T, T.from + i, ground)); }
    const H = new Solids(list), number = new Map(H.list.map((h, i) => [h, i])), trees = new Map(); { const [t] = await open('trees.bin'), at = t.data.at.array, size = t.data.size.array; for (let i = 0; i < t.n; i++) { const x = at[i * 2], z = at[i * 2 + 1], k = key(x, z); if (!way.has(k)) continue; const h = size[i * 2], r = size[i * 2 + 1]; (trees.get(k) ?? trees.set(k, []).get(k)).push({ at: [x, ground(x, z) + max(h * 0.55, h - r), z], r: r * 0.85, id: i }); } }
    const seen = new Map(), note = (id, t, d, at, side, kind, size) => { const q = seen.get(id); if (q && t - q.last < 1.5) { q.last = t; if (d < q.d) Object.assign(q, { d, t, at, side }); } else { if (q) things.push(q); seen.set(id, { t, d, at, side, kind, size, last: t }); } };
    for (let i = 0; i < m; i++) { const t = min(S.T, i / HZ), [x, y, z, rx, , rz] = S.lensAt(t), l = hypot(rx, rz) || 1; if (S.pace(t) < 3 || S.inFlat(t) > 0.1) continue; let a = 0, b = 0; const put = (d, side) => { const w = close(d), s = clamp(0.5 + side / 7); a = max(a, w * (1 - s * s)); b = max(b, w * (1 - (1 - s) ** 2)); };
      for (const o of OFF) { const px = x + rx / l * o, pz = z + rz / l * o, h = H.inside(px, pz); if (!h) continue; const d = hypot(o, max(0, y - h.top)); if (d > FAR) continue; put(d, o); note(`h${number.get(h)}`, t, d, [px, min(y, h.top), pz], o, 'roof', 7); }
      for (let p = -1; p < 2; p++) for (let q = -1; q < 2; q++) for (const T of trees.get(key(x + p * cell, z + q * cell)) ?? []) { const dx = T.at[0] - x, dy = T.at[1] - y, dz = T.at[2] - z, d = max(0, hypot(dx, dy, dz) - T.r), side = (dx * rx + dz * rz) / l; if (d > FAR) continue; put(d, side); note(`t${T.id}`, t, d, T.at, side, 'tree', T.r); }
      L[i] = a; R[i] = b; }
    things.push(...seen.values()); things.sort((a, b) => a.t - b.t || a.d - b.d); ready = true;
  } catch (e) { console.warn('sound: the houses along the way cannot be read, only the wind is heard there:', e.message); }
  const get = (c, t) => { const u = clamp(t * HZ, 0, m - 2), i = floor(u), f = u - i; return c[i] + (c[i + 1] - c[i]) * f; }; return kept = { T: S.T, name: S.film.name, near: t => [get(L, t), get(R, t)], things, ready, ground: floor0 };
}
