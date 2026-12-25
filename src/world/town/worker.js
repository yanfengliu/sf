import { unpack } from '../pack.js';
import { FAR, NEAR, join, recordOf, runsOf, sampler, unfold } from './record.js';
import { Mass } from './massing.js';
import { styleOf } from '../buildings/style.js';
import { build } from '../buildings/house.js';
import { merge } from '../buildings/merge.js';
import { marker } from '../regions.js';
import { shopTable } from '../buildings/shops.js';
import { parted } from '../buildings/parted.js';
import { towersOf } from '../buildings/towers.js';
import { doorsOf } from '../buildings/doors.js';
const withShops = (T, at, mark, { city, strings }, how = NEAR) => i => { const r = recordOf(T, i, at, how), s = city.get(i), l = strings.get(i); if (s) r.shops = s; if (l) r.strings = l; return mark(r); };
// One of a few helpers off the main thread. { sections }: the light version of its share of the city, from files it fetches itself. { cell, T }: a block of houses in full. { house, lod, T }: a single one, close up. T: those houses.
// A house that cannot be built is left out and named; the others stand.
const named = r => `${r?.hand ? r.hand + ', ' : ''}house ${r?.id} at ${r?.o?.map(Math.round)}`, trouble = (r, e) => postMessage({ trouble: `${named(r)}: ${String(e?.stack || e)}` });
const file = async (n, want) => { const r = await fetch('/world/' + n); if (!r.ok || /html/.test(r.headers.get('content-type') || '')) throw new Error(n + ' is missing'); return unpack(await r.arrayBuffer(), undefined, want); };
let ground = null; const heights = () => ground ??= file('land.bin', (it, k) => k === 'city').then(([l]) => sampler({ x0: l.x0, z0: l.z0, res: l.res, W: l.W, H: l.H, k: l.k, b: l.b, a: l.data.city.array })), buffers = o => Object.values(o).filter(ArrayBuffer.isView).map(a => a.buffer);
async function light(sections) {
  const [at, mark, shops, ...tables] = await Promise.all([heights(), marker(), shopTable(unpack), ...sections.map(k => file(`homes/${k}.bin`).then(([it, tow]) => unfold(it, tow)))]), T = join(tables), from = T.from, { runs, cells } = runsOf(T), rec = withShops(T, at, mark, shops, FAR), W = T.tow, m = new Mass(T.n + (W?.n ?? 0)) /* the towers after the houses */, start = new Uint32Array(runs.length), count = new Uint32Array(runs.length), ball = new Float32Array(runs.length * 4);
  runs.forEach(([a, b], k) => {
    start[k] = m.ni; let x0 = 1e9, y0 = 1e9, z0 = 1e9, x1 = -1e9, y1 = -1e9, z1 = -1e9; for (let i = a; i < b; i++) { let r = null; const { ni, nq } = m; try { r = rec(i); if (!r.gone) { m.house(i, from, r, styleOf(r)); for (const t of towersOf(r)) { m.house(t.slot, W.first - T.n, t, styleOf(t)); y1 = Math.max(y1, r.y + t.top + 5); } } } catch (e) { m.ni = ni; m.nq = nq; trouble(r ?? { id: i }, e); if (!r) continue; } for (const [u, v] of r.ring) { const c = Math.cos(r.a), s = Math.sin(r.a), x = r.o[0] + u * c + v * s, z = r.o[1] - u * s + v * c; x0 = Math.min(x0, x); x1 = Math.max(x1, x); z0 = Math.min(z0, z); z1 = Math.max(z1, z); } y0 = Math.min(y0, r.y - 1); y1 = Math.max(y1, r.y + (r.top ?? r.h) + 5, (r.o2?.stack?.top ?? -99) + 2); }
    count[k] = m.ni - start[k]; ball.set([(x0 + x1) / 2, (y0 + y1) / 2, (z0 + z1) / 2, Math.hypot(x1 - x0, y1 - y0, z1 - z0) / 2], k * 4);
  });
  const out = { homes: m.homes, quads: m.quads.slice(0, m.nq * 4), idx: m.idx.slice(0, m.ni), start, count, ball }; postMessage({ ...out, T, runs, cells }, [...buffers(out), ...buffers(T)]);
}
onmessage = async ({ data: d }) => {
  try {
    if (d.sections) return await light(d.sections); const [at, mark, shops] = await Promise.all([heights(), marker(), shopTable(unpack)]), rec = withShops(d.T, at, mark, shops);
    if (d.cell !== undefined) { const list = Array.from({ length: d.T.n }, (_, i) => d.T.from + i), g = merge(list.map(rec), 2, trouble); g.house = Uint32Array.from(list); postMessage({ cell: d.cell, g }, buffers(g)); } else { const r = rec(d.house), list = d.lod ? null : [], g = build(r, d.lod, list), parts = parted(g, r.a); postMessage({ house: d.house, lod: d.lod, g, parts, ...(list ? { doors: doorsOf(r, list) } : {}) }, buffers(g)); }
  } catch (e) { postMessage({ error: String(e?.stack || e) }); }
};
