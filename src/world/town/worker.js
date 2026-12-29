import { unpack } from '../pack.js';
import { ACROSS, CELL, FAR, NEAR, join, recordOf, runsOf, unfold } from './record.js';
import { heightsFrom } from './grid.js';
import { Mass } from './massing.js';
import { styleOf } from '../buildings/style.js';
import { build } from '../buildings/house.js';
import { merge } from '../buildings/merge.js';
import { marker } from '../regions.js';
import { shopTable } from '../buildings/shops.js';
import { parted } from '../buildings/parted.js';
import { towersOf } from '../buildings/towers.js';
import { doorsOf } from '../buildings/doors.js';
import { shown } from '../buildings/near.js';
const withShops = (T, at, mark, { city, strings }, how = NEAR) => i => { const r = recordOf(T, i, at, how), s = city.get(i), l = strings.get(i); if (s) r.shops = s; if (l) r.strings = l; return mark(r); };
// One of a few helpers off the main thread. { sections }: the light version of a share of the city, from files it fetches itself; with `view` only the blocks which that view may show, with `but` all others; first: the number of the first house of these files, which count from 0.
// { glue }: several such shares as one. { cell, T }: a block of houses in full. { house, lod, T }: a single one, close up. T: those houses.
// A house that cannot be built is left out and named; the others stand.
const named = r => `${r?.hand ? r.hand + ', ' : ''}house ${r?.id} at ${r?.o?.map(Math.round)}`, trouble = (r, e) => postMessage({ trouble: `${named(r)}: ${String(e?.stack || e)}` });
const file = async (n, want) => { const r = await fetch('/world/' + n); if (!r.ok || /html/.test(r.headers.get('content-type') || '')) throw new Error(n + ' is missing'); return unpack(await r.arrayBuffer(), undefined, want); };
let ground = null, shared = null;
function heights() {
  if (!ground) { ground = heightsFrom(shared, file).catch(e => { ground = null; throw e; }); shared = null; }
  return ground;
}
const buffers = (...l) => [...new Set(l.flatMap(o => Object.values(o ?? {}).filter(ArrayBuffer.isView).map(a => a.buffer)))]; // arrays of one file share its memory
// Whether a view may show a block (a cell of runsOf). Houses beside it throw their shadows into the picture, hence the margin.
const shows = (view, T, c) => shown(view, T.x0 + (c % ACROSS + 0.5) * CELL, T.z0 + (Math.floor(c / ACROSS) + 0.5) * CELL, CELL * 0.71 + 90);
// -> quads and homes, padded to whole rows of their textures (4096 pieces of wall or roof, 1024 houses), of which nq and rows are used; idx; and for every block (run) start, count, ball and fine. Houses are numbered as they come here, each followed by its towers.
async function light({ sections, view, but, first = 0 }) {
  const [at, mark, shops, ...tables] = await Promise.all([heights(), marker(), shopTable(unpack), ...sections.map(k => file(`homes/${k}.bin`).then(([it, tow]) => { it.from += first; return unfold(it, tow); }))]), T = join(tables), all = runsOf(T), use = all.cells.map(c => view ? shows(view, T, c) : !but || !shows(but, T, c)), runs = all.runs.filter((_, k) => use[k]), cells = all.cells.filter((_, k) => use[k]), rec = withShops(T, at, mark, shops, FAR);
  const n = runs.length, m = new Mass(runs.reduce((a, [p, q]) => a + q - p, 0) + (T.tow?.n ?? 0)), H = m.homes, start = new Uint32Array(n), count = new Uint32Array(n), ball = new Float32Array(n * 4), fine = new Float32Array(n).fill(1); let rows = 0;
  runs.forEach(([a, b], k) => {
    // Where a tower has uprights closer than 2.6 m, its block turns to the far version sooner: real uprights as thin as a pixel jump from frame to frame, the far version fades them to their mean (material.js). See H[o + 15] in massing.js.
    const put = (r, st) => { const o = rows++; m.house(o, 0, r, st); const w = H[o * 20 + 15]; if (!(w >>> 31) && w & 2047) fine[k] = Math.max(0.36, Math.min(fine[k], (w & 2047) / 52)); };
    start[k] = m.ni; let x0 = 1e9, y0 = 1e9, z0 = 1e9, x1 = -1e9, y1 = -1e9, z1 = -1e9; for (let i = a; i < b; i++) { let r = null; const { ni, nq } = m; try { r = rec(i); if (!r.gone) { put(r, styleOf(r)); for (const t of towersOf(r)) { put(t, styleOf(t)); y1 = Math.max(y1, r.y + t.top + 5); } } } catch (e) { m.ni = ni; m.nq = nq; trouble(r ?? { id: i }, e); if (!r) continue; } for (const [u, v] of r.ring) { const c = Math.cos(r.a), s = Math.sin(r.a), x = r.o[0] + u * c + v * s, z = r.o[1] - u * s + v * c; x0 = Math.min(x0, x); x1 = Math.max(x1, x); z0 = Math.min(z0, z); z1 = Math.max(z1, z); } y0 = Math.min(y0, r.y - 1); y1 = Math.max(y1, r.y + (r.top ?? r.h) + 5, (r.o2?.stack?.top ?? -99) + 2); }
    count[k] = m.ni - start[k]; ball.set([(x0 + x1) / 2, (y0 + y1) / 2, (z0 + z1) / 2, Math.hypot(x1 - x0, y1 - y0, z1 - z0) / 2], k * 4);
  });
  return { ...padded(m.nq, rows, Q => Q.set(m.quads.subarray(0, m.nq * 4)), O => O.set(H.subarray(0, rows * 20))), idx: m.idx.slice(0, m.ni), start, count, ball, fine, runs, cells, T: but ? null : T };
}
const padded = (nq, rows, q, h) => { const quads = new Uint32Array(16384 * Math.max(1, Math.ceil(nq / 4096))), homes = new Uint32Array(20480 * Math.max(1, Math.ceil(rows / 1024))); q(quads); h(homes); return { quads, homes, nq, rows }; };
// Several shares as one: the numbers of houses in the quads and of corners in the index move on by whatever stands before them.
function glue(parts) {
  const sum = f => parts.reduce((a, p) => a + f(p), 0), n = sum(p => p.start.length), idx = new Uint32Array(sum(p => p.idx.length)), start = new Uint32Array(n), count = new Uint32Array(n), ball = new Float32Array(n * 4), fine = new Float32Array(n), T = parts.map(p => p.T).filter(Boolean);
  const big = padded(sum(p => p.nq), sum(p => p.rows), Q => { let q = 0, h = 0; for (const p of parts) { Q.set(p.quads.subarray(0, p.nq * 4), q); const e = q + p.nq * 4; if (h) for (let j = q + 3; j < e; j += 4) Q[j] += h; /* its lowest 18 bits */ q = e; h += p.rows; } }, H => { let h = 0; for (const p of parts) { H.set(p.homes.subarray(0, p.rows * 20), h); h += p.rows * 20; } });
  let v = 0, i = 0, r = 0; for (const p of parts) { const X = p.idx, m = p.start.length; for (let j = 0; j < X.length; j++) idx[i + j] = X[j] + v; for (let j = 0; j < m; j++) start[r + j] = p.start[j] + i; count.set(p.count, r); ball.set(p.ball, r * 4); fine.set(p.fine, r); v += p.nq * 4; i += X.length; r += m; }
  return { ...big, idx, start, count, ball, fine, runs: parts.flatMap(p => p.runs), cells: parts.flatMap(p => p.cells), T: T.length ? join(T) : null };
}
// A request that cannot be decoded has no job number.
globalThis.onmessageerror = () => postMessage({ broken: 'unreadable request' });
onmessage = async ({ data: d }) => {
  try {
    if (d.grid) { shared = d.grid; return; }
    if (d.sections || d.glue) { const o = d.glue ? glue(d.glue) : await light(d); return postMessage({ ...o, job: d.job }, buffers(o, o.T)); } const [at, mark, shops] = await Promise.all([heights(), marker(), shopTable(unpack)]), rec = withShops(d.T, at, mark, shops);
    if (d.cell !== undefined) { const list = Array.from({ length: d.T.n }, (_, i) => d.T.from + i), g = merge(list.map(rec), 2, trouble); g.house = Uint32Array.from(list); postMessage({ job: d.job, cell: d.cell, g }, buffers(g)); } else { const r = rec(d.house), list = d.lod ? null : [], g = build(r, d.lod, list), parts = parted(g, r.a); postMessage({ job: d.job, house: d.house, lod: d.lod, g, parts, ...(list ? { doors: doorsOf(r, list) } : {}) }, buffers(g)); }
  } catch (e) { postMessage({ error: String(e?.stack || e), job: d.job }); }
};
