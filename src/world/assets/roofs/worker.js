// Lays out the roofs of one block of houses at a time, off the main thread. { hero: [numbers] }: houses of the first area, whose records it fetches itself; { T }: a run of houses of the rest of the city, cut out by the page; { famous: [numbers] }: roofs of landmarks. things, skin: what is wanted of them, the things on their roofs, their surfaces, or both.
import { unpack } from '../../pack.js';
import { marker } from '../../regions.js';
import { shopTable } from '../../buildings/shops.js';
import { heightsFrom } from '../../town/grid.js';
import { NEAR, recordOf } from '../../town/record.js'; import { slimmed } from '../../town/slices.js';
import { blockOf, plansOf, skinOfBlock } from './block.js';
import { FAMOUS } from './famous.js';

const file = async (n, want) => { const r = await fetch('/world/' + n); if (!r.ok || /html/.test(r.headers.get('content-type') || '')) throw new Error(n + ' is missing'); return unpack(await r.arrayBuffer(), undefined, want); };
let first = null, ground = null; const once = {}, all = () => once.all ??= Promise.all([marker(), shopTable(unpack)]), heights = () => ground ??= heightsFrom(null, file);
const heroes = () => once.hero ??= Promise.all([file('buildings.bin'), all()]).then(([b, [mark, { hero }]]) => { first = b[0].list.filter(h => !h.gone).map((h, i) => { if (hero.has(i)) h.shops = hero.get(i); return mark(slimmed(h)); }); /* without the slices that no room fits into, as the houses themselves are built */ });
const trouble = (r, e) => postMessage({ trouble: `roof of house ${r?.id} at ${r?.o?.map(Math.round)}: ${String(e?.stack || e)}` });
onmessage = async ({ data: d }) => {
  try {
    let list; if (d.famous) list = d.famous.map(i => FAMOUS[i]); else if (d.hero) { await heroes(); list = d.hero.map(i => first[i]); } else { const [at, [mark, { city, strings }]] = await Promise.all([heights(), all()]), { T } = d; list = Array.from({ length: T.n }, (_, k) => { const i = T.from + k, r = recordOf(T, i, at, NEAR), s = city.get(i), l = strings.get(i); if (s) r.shops = s; if (l) r.strings = l; return mark(r); }); }
    const plans = plansOf(list, trouble), out = { job: d.job }, send = []; if (d.things) { const b = out.b = blockOf(list, trouble, plans); send.push(b.A.buffer, b.L.buffer, b.bulbs.buffer); } if (d.skin) { const s = out.skin = skinOfBlock(list, trouble, plans); if (s) send.push(s.covers.buffer, s.quads.buffer, s.map.buffer); } postMessage(out, send);
  } catch (e) { postMessage({ job: d.job, error: String(e?.stack || e) }); }
};
