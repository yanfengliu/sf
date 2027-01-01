// A helper that puts everybody and the guests together once more (guests.js). In: anything, out: { D, wear, more } or { error }.
// D: what assemble() gives. wear: the small pictures of everybody, more: those of the guests, both as wear() gives them (assemble.js).
import { unpack } from '../../pack.js';
import { assemble, wear } from './assemble.js';
export const FILE = 'family.bin';
const file = async name => { const r = await fetch('/world/folk/' + name); if (!r.ok || /html/.test(r.headers.get('content-type') || '')) throw new Error(`${name} is missing: run tools/bake/folk/family.mjs`); return unpack(await r.arrayBuffer()); };
const PIC = /^pic/, part = (it, pics) => Object.fromEntries(Object.entries(it.data).filter(([k]) => PIC.test(k) === pics).map(([k, d]) => [k.replace(PIC, ''), d]));
const buffers = (o, out = new Set()) => { if (ArrayBuffer.isView(o)) out.add(o.buffer); else if (o && typeof o === 'object') for (const k in o) buffers(o[k], out); return out; };
onmessage = async () => { try { const [all, few, worn] = await Promise.all([file('cast.bin'), file(FILE), file('wear.bin')]), out = { D: assemble(all, few.map(it => ({ ...it, data: part(it, false) }))), wear: wear(worn), more: wear(few.map(it => ({ data: part(it, true) }))) }; postMessage(out, [...buffers(out)]); } catch (e) { postMessage({ error: String(e?.stack || e) }); } };
