// Builds single houses again for the lens that is near them and takes their walls apart (cut.js), off the main thread. { hero: number }: a house of the first area, whose record it fetches itself; { T }: one house of the rest of the city, cut out by the page; { r }: a record, for tests.
import { unpack } from '../../pack.js';
import { marker } from '../../regions.js';
import { shopTable } from '../shops.js';
import { heightsFrom } from '../../town/grid.js';
import { NEAR, recordOf } from '../../town/record.js';
import { wallsOf } from './house.js';

const file = async (n, want) => { const r = await fetch('/world/' + n); if (!r.ok || /html/.test(r.headers.get('content-type') || '')) throw new Error(n + ' is missing'); return unpack(await r.arrayBuffer(), undefined, want); };
const once = {}, all = () => once.all ??= Promise.all([marker(), shopTable(unpack)]), heights = () => once.ground ??= heightsFrom(null, file);
const heroes = () => once.hero ??= Promise.all([file('buildings.bin'), all()]).then(([b, [mark, { hero }]]) => b[0].list.filter(h => !h.gone).map((h, i) => { if (hero.has(i)) h.shops = hero.get(i); return mark(h); }));
onmessage = async ({ data: d }) => {
  try {
    let r = d.r; if (d.hero !== undefined) r = (await heroes())[d.hero]; else if (d.T) { const [at, [mark, { city, strings }]] = await Promise.all([heights(), all()]), i = d.T.from; r = recordOf(d.T, i, at, NEAR); if (city.get(i)) r.shops = city.get(i); if (strings.get(i)) r.strings = strings.get(i); r = mark(r); }
    const w = wallsOf(r); postMessage({ job: d.job, w }, Object.values(w.parts).flatMap(p => p ? Object.values(p).filter(ArrayBuffer.isView).map(a => a.buffer) : []));
  } catch (e) { postMessage({ job: d.job, error: String(e?.stack || e) }); }
};
