// Opens the simulation in Node: the files of data/work/life as the modules want them, and the box of a map sheet.
import fs from 'node:fs'; import path from 'node:path'; import { fileURLToPath } from 'node:url'; import { Life } from '../../src/life/index.js';
export const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '../..'), LIFE = path.join(ROOT, 'data/work/life');
export const files = async name => { const b = fs.readFileSync(path.join(LIFE, name + '.bin')); return b.buffer.slice(b.byteOffset, b.byteOffset + b.byteLength); };
export const open = seed => Life.open(files, seed);
// Sheets are 1040 m wide and 1320 m high; J3 begins at (-420, -900).
export function box(sheet) { if (!sheet || sheet === 'all') return null; const m = /^([A-Z])(\d+)$/.exec(sheet); if (!m) throw new Error('a sheet is called like J3'); const c = m[1].charCodeAt(0) - 74, r = +m[2] - 3; return [-420 + c * 1040, -900 + r * 1320, 620 + c * 1040, 420 + r * 1320]; }
export const args = Object.fromEntries(process.argv.slice(2).join(' ').split('--').filter(Boolean).map(s => { const [k, ...v] = s.trim().split(/\s+/); return [k, v.join(' ') || true]; }));
