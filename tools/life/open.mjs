// Opens the simulation in Node: the files of data/work/life as the modules want them, and the box of a map sheet.
import fs from 'node:fs'; import path from 'node:path'; import { fileURLToPath } from 'node:url'; import { Life } from '../../src/life/index.js';
export const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '../..'), LIFE = path.join(ROOT, 'data/work/life');
export const files = async name => { const b = fs.readFileSync(path.join(LIFE, name + '.bin')); return b.buffer.slice(b.byteOffset, b.byteOffset + b.byteLength); };
// A place is found again after a new bake by where it is and what it is.
export const placeKey = (W, i) => { const [x, z] = W.xz(i); return `${W.kind(i)} ${Math.round(x)} ${Math.round(z)}`; };
export async function open(seed) { const life = await Life.open(files, seed), W = life.W, file = path.join(LIFE, 'usual.json'); if (fs.existsSync(file)) { const all = JSON.parse(fs.readFileSync(file, 'utf8')); W.usual = new Map(); for (let i = 0; i < W.nPlaces; i++) { const v = all[placeKey(W, i)]; if (v) W.usual.set(i, v); } } const lie = path.join(LIFE, 'rests.json'); if (fs.existsSync(lie)) { const all = JSON.parse(fs.readFileSync(lie, 'utf8')); W.rests = new Map(); for (let i = 0; i < W.nPlaces; i++) { const v = all[placeKey(W, i)]; if (v !== undefined) W.rests.set(i, v); } } return life; }
// Sheets are 1040 m wide and 1320 m high; J3 begins at (-420, -900).
export function box(sheet) { if (!sheet || sheet === 'all') return null; const m = /^([A-Z])(\d+)$/.exec(sheet); if (!m) throw new Error('a sheet is called like J3'); const c = m[1].charCodeAt(0) - 74, r = +m[2] - 3; return [-420 + c * 1040, -900 + r * 1320, 620 + c * 1040, 420 + r * 1320]; }
// How much memory this process has taken at most, for the queue (tools/heavy.mjs --gb).
export const memory = () => `memory: ${(process.resourceUsage().maxRSS / 2 ** 20).toFixed(1)} GB at most`;
export const args = Object.fromEntries(process.argv.slice(2).join(' ').split('--').filter(Boolean).map(s => { const [k, ...v] = s.trim().split(/\s+/); return [k, v.join(' ') || true]; }));
