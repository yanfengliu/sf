// A helper that works out near heads while the page goes on. In: { id, job, args }, out: { id, out } or { id, error }.
import { unpack } from '../../../pack.js';
import { relieves } from './pores.js';
import { zones } from './zones.js';
import { body, head } from './head.js';
import { lashes } from './lashes.js';
import { pack } from './strand.pack.js';
import { traits, GROWN } from './who.js';
let cast = null; const NEEDS = new Set(['P', 'N', 'wp', 'uv', 'kind', 'idx', 'thin', 'dir']); // the packed bodies, without what nobody here reads
const people = () => cast ??= fetch('/world/folk/cast.bin').then(r => { if (!r.ok) throw new Error('cast.bin: ' + r.status); return r.arrayBuffer(); }).then(b => unpack(b, undefined, (it, key) => NEEDS.has(key)));
const JOBS = { relief: async () => relieves(), zones: async () => ({ data: zones() }), head: async ({ k }) => { const it = (await people())[k], b = body(it), full = head(it), { at, no, ...h } = full; return { ...h, hair: pack(GROWN ? lashes(b, traits(it, k)) : [], b.P, full) }; } }, buffers = o => ArrayBuffer.isView(o) ? [o.buffer] : o && typeof o === 'object' ? [...new Set(Object.values(o).flatMap(buffers))] : [];
onmessage = async ({ data: { id, job, args } }) => { try { const out = await JOBS[job](args ?? {}); postMessage({ id, out }, buffers(out)); } catch (e) { postMessage({ id, error: String(e?.stack || e) }); } };
