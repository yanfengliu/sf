// A helper that makes hands fine and sews gloves (hands.js, bare.js, skin.js, glove.js, leather.js) while the page goes on. In: { id, job, args }, out: { id, out } or { id, error }.
import { glove } from './glove.js';
import { leather } from './leather.js';
import { bare } from './bare.js';
import { skin } from './skin.js';
const JOBS = { glove: ({ part, seed }) => glove(part, seed), leather: () => leather(), bare: ({ part, ...o }) => bare(part, o), skin: () => skin() }, buffers = o => ArrayBuffer.isView(o) ? [o.buffer] : o && typeof o === 'object' ? [...new Set(Object.values(o).flatMap(buffers))] : [];
onmessage = ({ data: { id, job, args } }) => { try { const out = JOBS[job](args); postMessage({ id, out }, buffers(out)); } catch (e) { postMessage({ id, error: String(e?.stack || e) }); } };
