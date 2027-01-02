// The field's helper: makes the surface and its maps from the heights it is sent, and the pieces of ground that repeat. One task, then the page lets it go.
import { lay } from './lay.js';
import { tile } from './tiles.js';
import { make } from '../savanna/make.js';
onmessage = ({ data: { id, job, args } }) => { try { const out = job === 'lay' ? lay(...args) : job === 'make' ? make() : tile(...args), pass = []; const walk = o => { if (ArrayBuffer.isView(o)) pass.push(o.buffer); else if (o && typeof o === 'object') Object.values(o).forEach(walk); }; walk(out); postMessage({ id, out }, [...new Set(pass)]); } catch (e) { postMessage({ id, error: e.stack || e.message }); } };
