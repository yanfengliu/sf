// Grows cats away from the page: { id, ...what grow() is asked for } -> { id, cat } or { id, error }
// Two helpers can share one cat: { half, port: the way between the two }. The second hands its half to the first, which makes one cat of them; the page never carries a half.
import { grow, join } from './grow.js';
import { buffers, pack } from './pack.js';
const lists = o => [...new Set([o, o.hair, o.whisk, ...o.eyes].flatMap(v => Object.values(v)).filter(ArrayBuffer.isView).map(v => v.buffer))];
self.onmessage = async ({ data: { id, port, ...o } }) => {
  const second = port && o.half === 1; try {
    if (second) { const part = grow(o); port.postMessage({ part }, lists(part)); return; }
    const other = port && new Promise(ok => { port.onmessage = e => ok(e.data); }); let g = grow(o); if (other) { const { part, error } = await other; if (error) throw new Error(error); g = join(o, g, part); }
    const cat = pack(g); self.postMessage({ id, cat }, [...new Set(buffers(cat))]);
  } catch (e) { const error = String(e.stack ?? e); if (second) port.postMessage({ error }); else self.postMessage({ id, error }); }
};
