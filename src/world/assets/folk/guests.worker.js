// A helper that puts everybody and the guests together once more (guests.js). In: anything, out: { D, wear, more } or { error }.
// D: what assemble() gives. wear: the small pictures of everybody, more: those of the guests, both as wear() gives them (assemble.js).
import { unpack } from '../../pack.js';
import { assemble, wear } from './assemble.js';
export const FILE = 'family.bin', WORN = 'family.wear.bin';
const file = async name => { const r = await fetch('/world/folk/' + name); if (!r.ok || /html/.test(r.headers.get('content-type') || '')) throw new Error(`${name} is missing: run tools/bake/folk/family.mjs`); return unpack(await r.arrayBuffer()); };
const buffers = (o, out = new Set()) => { if (ArrayBuffer.isView(o)) out.add(o.buffer); else if (o && typeof o === 'object') for (const k in o) buffers(o[k], out); return out; };
onmessage = async () => { try { const [all, few, worn, more] = await Promise.all(['cast.bin', FILE, 'wear.bin', WORN].map(file)), out = { D: assemble(all, few), wear: wear(worn), more: wear(more) }; postMessage(out, [...buffers(out)]); } catch (e) { postMessage({ error: String(e?.stack || e) }); } };
