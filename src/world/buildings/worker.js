import { unpack } from '../pack.js';
import { build } from './house.js';
import { Geo } from './geo.js';
import { merge } from './merge.js';
import { ASIDE, ballOf, level, shown } from './near.js';
import { marker } from '../regions.js';
import { shopTable } from './shops.js';
import { parted } from './parted.js';
import { doorsOf } from './doors.js';
import { slimmed } from '../town/slices.js';
// Builds houses off the main thread, one of a few helpers. It fetches the records itself, so it can begin before the page knows them.
// { part, of, from }: the light version of its share of all houses, then its share of those around the place where the visit starts; with from.view only of those which that view may show. { i, lod }: one house. { lives }: other numbers for the windows (lives.js).
let recs = null, ready = null, share = [0, 0]; const file = async () => { const r = await fetch('/world/buildings.bin'); if (!r.ok || /html/.test(r.headers.get('content-type') || '')) throw new Error('buildings.bin is missing'); const [mark, { hero }] = await Promise.all([marker(), shopTable(unpack)]); recs = (await unpack(await r.arrayBuffer()))[0].list.filter(h => !h.gone).map((h, i) => { if (hero.has(i)) h.shops = hero.get(i); return mark(slimmed(h)); }); };
const send = (o, g) => postMessage({ ...o, g }, Object.values(g).filter(ArrayBuffer.isView).map(a => a.buffer)), one = (i, lod) => { const list = lod ? null : [], g = build(recs[i], lod, list), parts = parted(g, recs[i].a); send({ i, lod, parts, lives: !!recs[i].lives, ...(list ? { doors: doorsOf(recs[i], list) } : {}) }, g); };
// House i has the numbers from[i] to from[i + 1] of seeds from now on. Of the light version, which is on the card already, the page gets the column they stand in, for some houses at a time: in between come the houses that somebody who walks about needs.
async function renumber({ from, seeds }) {
  recs.forEach((r, i) => { if (from[i + 1] > from[i]) r.lives = seeds.subarray(from[i], from[i + 1]); }); const room = new Geo(true);
  for (let i = share[0]; i < share[1]; await new Promise(ok => setTimeout(ok))) { const of = [], n = [], sd = []; for (; i < share[1] && of.length < 30; i++) if (recs[i].lives) { const g = build(recs[i], 2, null, room); of.push(i); n.push(g.sd.length); sd.push(g.sd); } const all = new Uint8Array(n.reduce((s, k) => s + k, 0)); let o = 0; for (const a of sd) { all.set(a, o); o += a.length; } postMessage({ numbers: { of, n, sd: all } }, [all.buffer]); }
  postMessage({ numbers: { done: true } });
}
onmessage = async ({ data: d }) => {
  try {
    await (ready ??= file()); if (d.i !== undefined) return one(d.i, d.lod); if (d.lives) return await renumber(d.lives); const n = recs.length, a = Math.floor(n * d.part / d.of), b = Math.floor(n * (d.part + 1) / d.of); share = [a, b]; send({ part: d.part, from: a }, merge(recs.slice(a, b), 2));
    if (d.from) { const { x, z, h, y, zoom, view } = d.from, B = recs.map(ballOf), plan = B.map((q, i) => [Math.hypot(q[0] - x, q[2] - z), i]).sort((p, q) => p[0] - q[0]), eye = y ?? recs[plan[0][1]].y + h; // the height of the eye above the nearest house will do: the page asks again for the few that turn out differently
      const todo = []; for (const [, i] of plan) { const q = B[i], l = level(Math.hypot(q[0] - x, q[1] - eye, q[2] - z) - q[3] * 0.8, zoom); if (l < 2 && (!view || shown(view, q[0], q[2], q[3] + ASIDE))) todo.push([i, l]); } for (let k = d.part; k < todo.length; k += d.of) one(...todo[k]); }
    postMessage({ done: true });
  } catch (e) { postMessage({ error: String(e?.stack || e) }); }
};
