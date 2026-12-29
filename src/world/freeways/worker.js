import { unpack } from '../pack.js';
import { open } from './recipe.js';
import { grow } from './grow.js';
// Fetches the recipe of the freeways and grows all of them off the main thread. { url }: answers with buffers for the graphics card and the opened recipe for the page.
globalThis.onmessageerror = () => postMessage({ error: 'freeways: unreadable request' });
onmessage = async ({ data: d }) => {
  try {
    const r = await fetch(d.url); if (!r.ok) throw new Error(`${d.url}: ${r.status}`);
    const items = await unpack(await r.arrayBuffer()), F = open(items), G = grow(F), list = new Set();
    for (const o of Object.values(G)) for (const a of Object.values(o)) if (ArrayBuffer.isView(a)) list.add(a.buffer);
    // The recipe columns share one backing buffer. Hand it over with the meshes.
    for (const item of items) for (const { array } of Object.values(item.data)) list.add(array.buffer);
    postMessage({ G, items }, [...list]);
  } catch (e) { postMessage({ error: String(e?.stack || e) }); }
};
