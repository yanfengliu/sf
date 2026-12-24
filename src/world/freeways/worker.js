import { unpack } from '../pack.js';
import { open } from './recipe.js';
import { grow } from './grow.js';
// Fetches the recipe of the freeways and grows all of them off the main thread. { url }: answers with buffers for the graphics card and the opened recipe for the page.
onmessage = async ({ data: d }) => {
  try { const r = await fetch(d.url); if (!r.ok) throw new Error(`${d.url}: ${r.status}`); const items = await unpack(await r.arrayBuffer()), F = open(items), G = grow(F), list = []; for (const o of Object.values(G)) for (const a of Object.values(o)) if (ArrayBuffer.isView(a)) list.push(a.buffer); postMessage({ G, items }, [...new Set(list)]); } catch (e) { postMessage({ error: String(e?.stack || e) }); }
};
