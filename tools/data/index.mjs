// The public data of the whole city, handed over in one shape. What each set holds, where it comes from and what is missing: docs/work/data.md.
//   import { load, about, names } from '../data/index.mjs';
//   load('lots', { sheet: 'J3' })                  the things on that sheet, as an array of plain objects
//   load('lots', { region: 'russian-hill' })       the same for all sheets of a region
//   load('lots')                                   the whole city
//   load('parks', { sheet: 'J3', reach: true })    also what lies on other sheets but comes into this one (a park, a street, a commuter's job)
//   about('lots')                                  fields and their meaning, sources with licence and date, counts, codes, gaps
//   node tools/data/index.mjs [set [sheet]]        the same from the command line
// Places are metres in the local frame, x east and z south, already moved onto the frame of the laser scan. `shape` is a list of polygons, each [outer ring, holes ...], rings open; `line` is a list of points or of lines.
// A value nobody recorded is null. Nothing in here is a guess unless its field says so.
import fs from 'node:fs'; import path from 'node:path'; import { fileURLToPath } from 'node:url';
import { WORK, ROOT } from './lib.mjs'; import { TOLD } from './catalog.mjs'; import { boxOf, sheetAt, GRID } from '../../src/world/sheets.js';
const DIR = path.join(WORK, 'sets'), json = p => JSON.parse(fs.readFileSync(p, 'utf8')), kept = new Map();
export { sheetAt, boxOf };
export const SHEETS = Array.from({ length: GRID.cols * GRID.rows }, (_, k) => 'ABCDEFGHIJKLMNO'[k % GRID.cols] + (Math.floor(k / GRID.cols) + 1));
export const names = () => Object.keys(TOLD).filter(n => fs.existsSync(path.join(DIR, n, 'about.json')));
export function about(name) {
  if (!TOLD[name]) throw new Error(`no set called ${name}. There are: ${Object.keys(TOLD).join(', ')}`);
  const p = path.join(DIR, name, 'about.json'); if (!fs.existsSync(p)) throw new Error(`${name} is not on this computer yet: node tools/data/make.mjs ${name}`);
  const at = fs.statSync(p).mtimeMs, k = kept.get(name); if (k?.at === at) return k.a; const a = { ...TOLD[name], ...json(p) }; kept.set(name, { at, a }); return a;
}
const sheetsOf = region => { const m = /sheets:\s*\[([^\]]*)\]/.exec(fs.readFileSync(path.join(ROOT, 'regions', region, 'region.js'), 'utf8')); if (!m) throw new Error('no sheets in region ' + region); return [...m[1].matchAll(/['"]([A-O]\d+)['"]/g)].map(q => q[1]); };
function part(name, file) { const p = path.join(DIR, name, file + '.json'); if (!fs.existsSync(p)) return []; const { fields, rows } = json(p), n = fields.length; return rows.map(r => { const o = {}; for (let i = 0; i < n; i++) o[fields[i]] = r[i]; return o; }); }
export function load(name, { sheet = null, region = null, reach = null } = {}) {
  const a = about(name), sheets = region ? sheetsOf(region) : sheet ? [].concat(sheet) : null; for (const s of sheets ?? []) if (!SHEETS.includes(s)) throw new Error('no such sheet: ' + s);
  if (a.grid) return grid(a, name, sheets); if (!sheets) return Object.keys(a.parts).flatMap(p => part(name, p));
  if (a.by === 'part') return [...new Set(sheets.flatMap(s => a.uses ? a.uses[s] ?? [] : Object.keys(a.parts)))].flatMap(p => part(name, p));
  const out = sheets.flatMap(s => part(name, s)); if (!(reach ?? a.reaches)) return out;
  const seen = new Set(out.map(r => r[a.key])); for (const s of sheets) for (const r of part(name, s + '.reach')) if (!seen.has(r[a.key])) { seen.add(r[a.key]); out.push(r); } return out;
}
// Grids of numbers (laser heights) and pictures: one object with its corner, its cell size in metres and its layers. Layers of numbers are read when they are first used. A picture is given as a file, because unpacking it takes `sharp` and time.
const TYPES = { f32: Float32Array, u8: Uint8Array, u16: Uint16Array };
function grid(a, name, sheets) {
  if (sheets?.length !== 1) throw new Error(`${name} comes one sheet at a time: load('${name}', { sheet: 'I3' }); there are ${Object.keys(a.parts).join(', ')}`);
  const g = a.parts[sheets[0]]; if (!g) return null; const { layers, ...out } = g; out.sheet = sheets[0];
  for (const [k, q] of Object.entries(layers)) { const file = path.join(WORK, q.file), T = TYPES[q.type]; if (!T) { out[k] = file; continue; } let v = null; Object.defineProperty(out, k, { enumerable: true, get: () => { if (!v) { const b = fs.readFileSync(file); v = new T(b.buffer, b.byteOffset, b.byteLength / T.BYTES_PER_ELEMENT); } return v; } }); }
  return out;
}
if (path.resolve(process.argv[1] ?? '') === fileURLToPath(import.meta.url)) {
  const [name, sheet] = process.argv.slice(2);
  if (!name) for (const n of names()) { const a = about(n); console.log(n.padEnd(14), String(a.count ?? Object.keys(a.parts).length).padStart(8), a.title); }
  else { const a = about(name), r = a.grid && !sheet ? Object.keys(a.parts) : load(name, sheet ? { sheet } : {}); console.log(a.title); for (const [f, t] of Object.entries(a.has ?? {})) console.log('  ' + f.padEnd(12), t); if (Array.isArray(r)) { console.log(`${r.length} rows`); for (const q of r.slice(0, 3)) console.log(JSON.stringify(q).slice(0, 900)); } else console.log(Object.keys(r ?? {}).join(' ')); }
}
