// Looks for places on the garden walls of a map sheet away from the page: { n: sheet } -> { n, squares: see walls() in places.js, loud: [x, z, x, z, ...] the streets where no cat sits } or { n, error }
import { unpack } from '../../pack.js';
import { boxOf } from '../../sheets.js';
import { walls } from './places.js';

const G = new Set(['what', 'lp', 'ln', 'lk', 'wy', 'wp', 'wn', 'wa']), Y = new Set(['fa', 'fk']);
const read = async (n, file, keys) => { const r = await fetch(`/world/sheets/${n}/${file}.bin`); if (!r.ok) throw new Error(`${file} ${r.status}`); const [it] = await unpack(await r.arrayBuffer(), undefined, (_, k) => keys.has(k)); return Object.fromEntries(Object.entries(it.data).map(([k, v]) => [k, v.array])); };
self.onmessage = async ({ data: { n } }) => {
  try {
    const [g, y] = await Promise.all([read(n, 'ground', G), read(n, 'yard', Y).catch(() => null)]), loud = []; for (let i = 0, a = 0; i < g.wn.length; a += g.wn[i++]) if (g.wa[i * 9 + 2] > 1) for (let j = 0; j + 1 < g.wn[i]; j++) loud.push(...g.wp.subarray((a + j) * 2, (a + j) * 2 + 4));
    self.postMessage({ n, squares: walls(g, y, boxOf(n)), loud: Float32Array.from(loud) });
  } catch (e) { self.postMessage({ n, error: String(e?.message ?? e) }); }
};
