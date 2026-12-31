// Builds the models of goods.js away from the page and hands their corners over.
import { flat } from '../../flat.js';
import { made } from './goods.js';
onmessage = ({ data }) => {
  try { const out = {}, move = []; for (const n of data) { const it = made(n), pack = g => { if (!g) return null; const f = flat(g); for (const p of f.parts) move.push(p[1].buffer); if (f.index) move.push(f.index.buffer); return f; }; out[n] = { ...it, lods: it.lods.map(l => ({ ...l, geo: pack(l.geo), glass: pack(l.glass) })) }; } postMessage({ out }, move); }
  catch (e) { postMessage({ error: String(e?.stack || e) }); }
};
