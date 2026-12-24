// What every preparing script needs: readers for the files public servers send (zip, csv, dbf, Socrata pages), places in the project's frame, and the one writer for prepared sets.
import fs from 'node:fs'; import path from 'node:path'; import zlib from 'node:zlib'; import readline from 'node:readline';
import { RAW, WORK, get, pool, toLocal } from './lib.mjs'; import { sheetAt, GRID, boxOf } from '../../src/world/sheets.js';
export const SETS = path.join(WORK, 'sets'), FT = 0.3048, SQFT = FT * FT, CLIENT = 'data-fetch/1.0', TODAY = new Date().toISOString().slice(0, 10);
export const read = p => JSON.parse(fs.readFileSync(p, 'utf8')), r2 = v => Math.round(v * 100) / 100, r1 = v => Math.round(v * 10) / 10;
export const num = v => { if (v === undefined || v === null || v === '') return null; const n = +v; return Number.isFinite(n) ? n : null; }, pos = v => { const n = num(v); return n > 0 ? n : null; }; // a nought in the assessor's roll means "not known"
export const tidy = s => { const t = (s ?? '').toString().replace(/\s+/g, ' ').trim(); return t || null; };
export const tally = (list, f = x => x) => { const m = new Map(); for (const q of list) { const k = f(q); m.set(k, (m.get(k) || 0) + 1); } return new Map([...m].sort((a, b) => b[1] - a[1])); };
export const most = (list, w = () => 1) => { const m = new Map(); for (const q of list) if (q[0] !== null && q[0] !== undefined) m.set(q[0], (m.get(q[0]) || 0) + w(q)); let best = null, n = -1; for (const [k, v] of m) if (v > n) { best = k; n = v; } return best; };

// ---- places. Everything is handed over in the frame of the laser scan. Public maps lie beside it by up to 1.7 m, each by its own amount, because each went through another datum conversion; tools/data/offsets.mjs measures them.
export const SHIFT = {
  city: [-0.55, -0.6], // lot lines, centre lines, the old curb map and everything drawn on them (addresses, census blocks, parks): one frame to 2 cm, against curb steps in the laser at 14 places
  curb: [0, 0], // the digital curb lies on the real curbs as it is
  outlines: [1, 0.5], // house outlines; the shift the first area was built with. Elsewhere 1.0 to 1.3 east and 0 to 0.4 south fits best, 0.5 east in the Mission
  osm: [1, 0.2], stops: [-0.2, -0.45], none: [0, 0],
  lamps: [0.53, -0.15], // lamps of the city and high-pressure hydrants: by 12,800 lamps against the curbs, and again by 2,800 posts in the laser scan (0.55, -0.16)
};
export const place = (lon, lat, s = SHIFT.city) => { const p = toLocal(+lon, +lat); return [r2(p[0] + s[0]), r2(p[1] + s[1])]; };
export const area2 = r => { let a = 0; for (let i = 0, j = r.length - 1; i < r.length; j = i++) a += r[j][0] * r[i][1] - r[i][0] * r[j][1]; return a; };
export const inRing = (r, x, z) => { let c = false; for (let i = 0, j = r.length - 1; i < r.length; j = i++) if ((r[i][1] > z) !== (r[j][1] > z) && x < (r[j][0] - r[i][0]) * (z - r[i][1]) / (r[j][1] - r[i][1]) + r[i][0]) c = !c; return c; };
export const inShape = (s, x, z) => s.some(p => inRing(p[0], x, z) && !p.slice(1).some(h => inRing(h, x, z)));
export const boxOfShape = s => { let a = 1e9, b = 1e9, c = -1e9, d = -1e9; const walk = q => { if (typeof q[0] === 'number') { if (q[0] < a) a = q[0]; if (q[0] > c) c = q[0]; if (q[1] < b) b = q[1]; if (q[1] > d) d = q[1]; } else for (const k of q) walk(k); }; walk(s); return [a, b, c, d]; };
export const areaOf = s => s.reduce((t, p) => t + p.reduce((u, r, i) => u + (i ? -1 : 1) * Math.abs(area2(r)) / 2, 0), 0);
const open = r => { const o = []; for (const p of r) { const q = o.at(-1); if (!q || q[0] !== p[0] || q[1] !== p[1]) o.push(p); } while (o.length > 1 && o[0][0] === o.at(-1)[0] && o[0][1] === o.at(-1)[1]) o.pop(); return o; };
// Polygons as [[outer, hole, ...], ...], each ring open; lines as [[x, z], ...] or a list of those.
export const polygons = (g, s) => (!g ? [] : g.type === 'Polygon' ? [g.coordinates] : g.coordinates).map(p => p.map(r => open(r.map(c => place(c[0], c[1], s)))).filter(r => r.length > 2)).filter(p => p.length);
export const lines = (g, s) => (!g ? [] : g.type === 'LineString' ? [g.coordinates] : g.coordinates).map(l => l.map(c => place(c[0], c[1], s))).filter(l => l.length > 1);
// A place that is surely inside: the centre of gravity, or, for bent shapes, the middle of the widest crossing.
export function within(s) {
  let best = s[0], A = 0; for (const p of s) { const a = Math.abs(area2(p[0])); if (a > A) { A = a; best = p; } } const r = best[0]; let cx = 0, cz = 0, a = 0; const [ox, oz] = r[0];
  for (let i = 0, j = r.length - 1; i < r.length; j = i++) { const ax = r[j][0] - ox, az = r[j][1] - oz, bx = r[i][0] - ox, bz = r[i][1] - oz, k = ax * bz - bx * az; a += k; cx += (ax + bx) * k; cz += (az + bz) * k; }
  if (Math.abs(a) > 1e-6) { const x = r2(cx / a / 3 + ox), z = r2(cz / a / 3 + oz); if (inShape([best], x, z)) return [x, z]; }
  const [, z0, , z1] = boxOfShape(r); let wide = -1, at = r[0]; for (let k = 1; k < 16; k++) { const z = z0 + (z1 - z0) * (k + 0.137) / 16, xs = []; for (const q of best) for (let i = 0, j = q.length - 1; i < q.length; j = i++) if ((q[i][1] > z) !== (q[j][1] > z)) xs.push((q[j][0] - q[i][0]) * (z - q[i][1]) / (q[j][1] - q[i][1]) + q[i][0]); xs.sort((m, n) => m - n); for (let i = 0; i + 1 < xs.length; i += 2) if (xs[i + 1] - xs[i] > wide) { wide = xs[i + 1] - xs[i]; at = [r2((xs[i] + xs[i + 1]) / 2), r2(z)]; } }
  return at;
}
export const lengthOf = l => { let s = 0; for (let i = 1; i < l.length; i++) s += Math.hypot(l[i][0] - l[i - 1][0], l[i][1] - l[i - 1][1]); return s; };
export function middle(l) { let half = lengthOf(l) / 2; for (let i = 1; i < l.length; i++) { const d = Math.hypot(l[i][0] - l[i - 1][0], l[i][1] - l[i - 1][1]); if (d >= half && d > 0) { const t = half / d; return [r2(l[i - 1][0] + (l[i][0] - l[i - 1][0]) * t), r2(l[i - 1][1] + (l[i][1] - l[i - 1][1]) * t)]; } half -= d; } return l[0]; }
// Which shape a place lies in, for many places: shapes are filed by 64 m squares.
export class Finder {
  constructor(rows, cell = 64) { this.cell = cell; this.map = new Map(); this.rows = rows; rows.forEach((r, i) => { r.shape.forEach(p => { const [a, b, c, d] = boxOfShape(p[0]); for (let x = Math.floor(a / cell); x <= Math.floor(c / cell); x++) for (let z = Math.floor(b / cell); z <= Math.floor(d / cell); z++) { const k = x * 100003 + z, l = this.map.get(k); if (!l) this.map.set(k, [i]); else if (l.at(-1) !== i) l.push(i); } }); }); }
  at(x, z) { for (const i of this.map.get(Math.floor(x / this.cell) * 100003 + Math.floor(z / this.cell)) ?? []) if (inShape(this.rows[i].shape, x, z)) return this.rows[i]; return null; }
  near(x, z, max = 25) { const hit = this.at(x, z); if (hit) return hit; let best = null, bd = max; const seen = new Set(), c = this.cell; for (let i = Math.floor((x - max) / c); i <= Math.floor((x + max) / c); i++) for (let j = Math.floor((z - max) / c); j <= Math.floor((z + max) / c); j++) for (const k of this.map.get(i * 100003 + j) ?? []) { if (seen.has(k)) continue; seen.add(k); for (const p of this.rows[k].shape) { const d = ringDistance(p[0], x, z); if (d < bd) { bd = d; best = this.rows[k]; } } } return best; }
}
export const ringDistance = (r, x, z, closed = true) => { let b = 1e9; for (let i = closed ? 0 : 1, j = closed ? r.length - 1 : 0; i < r.length; j = i++) { const dx = r[i][0] - r[j][0], dz = r[i][1] - r[j][1], l = dx * dx + dz * dz, t = l ? Math.max(0, Math.min(1, ((x - r[j][0]) * dx + (z - r[j][1]) * dz) / l)) : 0, d = Math.hypot(x - r[j][0] - dx * t, z - r[j][1] - dz * t); if (d < b) b = d; } return b; };

// ---- files
export function* csv(text, sep = ',') { let head = null, row = [], cell = '', q = false, i = text.charCodeAt(0) === 0xfeff ? 1 : 0; const end = function* () { row.push(cell); cell = ''; if (!head) head = row.map(h => h.trim()); else if (row.length > 1 || row[0] !== '') { const o = {}; for (let k = 0; k < head.length; k++) o[head[k]] = row[k] ?? ''; yield o; } row = []; };
  for (; i < text.length; i++) { const c = text[i]; if (q) { if (c === '"') { if (text[i + 1] === '"') { cell += '"'; i++; } else q = false; } else cell += c; } else if (c === '"') q = true; else if (c === sep) { row.push(cell); cell = ''; } else if (c === '\n') yield* end(); else if (c !== '\r') cell += c; } if (cell || row.length) yield* end(); }
// The list of files in a zip, without reading the zip into memory (also past 4 GB).
export function zipList(file) {
  const fd = fs.openSync(file, 'r'), size = fs.fstatSync(fd).size, tail = Buffer.alloc(Math.min(size, 66000)); fs.readSync(fd, tail, 0, tail.length, size - tail.length); let e = tail.lastIndexOf(Buffer.from([0x50, 0x4b, 5, 6])); if (e < 0) throw new Error('not a zip: ' + file);
  let n = tail.readUInt16LE(e + 10), len = tail.readUInt32LE(e + 12), at = tail.readUInt32LE(e + 16); const l = tail.lastIndexOf(Buffer.from([0x50, 0x4b, 6, 7])); if (l >= 0) { const z = Buffer.alloc(56); fs.readSync(fd, z, 0, 56, Number(tail.readBigUInt64LE(l + 8))); n = Number(z.readBigUInt64LE(32)); len = Number(z.readBigUInt64LE(40)); at = Number(z.readBigUInt64LE(48)); }
  const d = Buffer.alloc(len), out = []; fs.readSync(fd, d, 0, len, at);
  for (let p = 0, i = 0; i < n; i++) { const nl = d.readUInt16LE(p + 28), xl = d.readUInt16LE(p + 30), cl = d.readUInt16LE(p + 32); let packed = d.readUInt32LE(p + 20), full = d.readUInt32LE(p + 24), off = d.readUInt32LE(p + 42); for (let x = p + 46 + nl; x < p + 46 + nl + xl;) { const id = d.readUInt16LE(x), sl = d.readUInt16LE(x + 2); if (id === 1) { let y = x + 4; if (full === 0xffffffff) { full = Number(d.readBigUInt64LE(y)); y += 8; } if (packed === 0xffffffff) { packed = Number(d.readBigUInt64LE(y)); y += 8; } if (off === 0xffffffff) off = Number(d.readBigUInt64LE(y)); } x += 4 + sl; } out.push({ name: d.toString('utf8', p + 46, p + 46 + nl), method: d.readUInt16LE(p + 10), packed, full, off }); p += 46 + nl + xl + cl; }
  fs.closeSync(fd); return out;
}
export function zipStream(file, want) { const e = zipList(file).find(q => typeof want === 'string' ? q.name === want : want.test(q.name)); if (!e) throw new Error(`${want} is not in ${file}`); const fd = fs.openSync(file, 'r'), h = Buffer.alloc(30); fs.readSync(fd, h, 0, 30, e.off); fs.closeSync(fd); const start = e.off + 30 + h.readUInt16LE(26) + h.readUInt16LE(28), s = fs.createReadStream(file, { start, end: start + e.packed - 1, highWaterMark: 1 << 20 }); return e.method === 0 ? s : s.pipe(zlib.createInflateRaw({ chunkSize: 1 << 20 })); }
export async function zipText(file, want) { const parts = []; for await (const c of zipStream(file, want)) parts.push(c); return Buffer.concat(parts).toString('utf8'); }
export const eachLine = stream => readline.createInterface({ input: stream, crlfDelay: Infinity });

// ---- Socrata, the server of the city's open data. Only the columns named here are asked for, so names of owners, officials and editors never reach this computer.
export const PORTAL = 'https://data.sf.gov';
export async function socrata(name, { id, select, where, page = 20000, par = 2 }, fresh = false) {
  const dir = path.join(RAW, 'sfgov', name), done = path.join(dir, 'about.json'); if (!fresh && fs.existsSync(done)) { const a = read(done); if (a.select === select && (a.where ?? null) === (where ?? null)) return { about: a, rows: a.pages.flatMap((_, i) => read(path.join(dir, i + '.json'))) }; }
  fs.rmSync(dir, { recursive: true, force: true }); fs.mkdirSync(dir, { recursive: true });
  const ask = p => get(`${PORTAL}/${p}`, { type: 'json', tries: 7, timeout: 110000, headers: { 'user-agent': CLIENT, accept: 'application/json' } }), q = o => 'resource/' + id + '.json?' + new URLSearchParams({ ...o, ...(where ? { $where: where } : {}) });
  const v = await ask(`api/views/${id}.json`), n = +(await ask(q({ $select: 'count(*) as n' })))[0].n, pages = Array.from({ length: Math.ceil(n / page) }, (_, i) => i);
  const parts = await pool(pages, par, async i => { const r = await ask(q({ $select: select, $limit: page, $offset: i * page, $order: ':id' })); fs.writeFileSync(path.join(dir, i + '.json'), JSON.stringify(r)); return r; }), rows = parts.flat(); if (rows.length !== n) console.log(`${name}: ${rows.length} rows came, ${n} were announced`);
  const about = { id, name: v.name, licence: v.license?.name ?? null, url: `${PORTAL}/d/${id}`, changed: v.rowsUpdatedAt ? new Date(v.rowsUpdatedAt * 1000).toISOString().slice(0, 10) : null, day: TODAY, rows: rows.length, select, where: where ?? null, pages: parts.map(p => p.length) }; fs.writeFileSync(done, JSON.stringify(about, null, 1)); return { about, rows };
}

// ---- the writer. A set lies in data/work/sets/<name>/ with about.json (counts, dates, sources) and one file for each part. Rows are stored as lists beside one list of field names.
// Usually a part is a sheet: a thing belongs to the sheet its place (x, z) lies on, and <sheet>.reach.json repeats the things of other sheets that come into it (outline or line, or whatever `reach` says).
// `part` puts rows into parts of another kind (a district of the census, the whole city); `uses` then tells which parts a sheet needs.
const crossed = l => { const o = new Set(); for (let i = 1; i < l.length; i++) for (const t of sheetsOfBox([Math.min(l[i - 1][0], l[i][0]), Math.min(l[i - 1][1], l[i][1]), Math.max(l[i - 1][0], l[i][0]), Math.max(l[i - 1][1], l[i][1])])) o.add(t); return o; }; // sheets a line really crosses, not those of its bounding box
// In what part of the rows each field says something. Only a field that is empty in every row gets 0: lots.beds is filled 48 times in 155,288 rows.
export const filledIn = (rows, fields) => Object.fromEntries(fields.map(k => { let n = 0; for (const r of rows) if (r[k] !== null && r[k] !== undefined) n++; return [k, n ? Math.max(0.0001, +(n / rows.length).toFixed(4)) : 0]; }));
export function put(name, rows, { from = [], part = null, uses = null, sheet = null, reach = null, note = {} } = {}) {
  const dir = path.join(SETS, name), next = dir + '.new', fields = [], known = new Set(), by = new Map(), into = new Map(), add = (m, k, r) => (m.get(k) ?? m.set(k, []).get(k)).push(r);
  fs.rmSync(next, { recursive: true, force: true }); fs.mkdirSync(next, { recursive: true }); for (const r of rows) for (const k in r) if (!known.has(k)) { known.add(k); fields.push(k); }
  const placed = known.has('x') && known.has('z'), shape = known.has('shape') ? 'shape' : known.has('line') ? 'line' : null; if (!part && !sheet && !placed && rows.length) part = () => 'city';
  for (const r of rows) {
    const s = part ? part(r) : sheet ? sheet(r) : r.x === null || r.x === undefined ? 'unplaced' : sheetAt(r.x, r.z) ?? 'outside'; add(by, s, r);
    for (const t of reach ? reach(r) : !part && shape && r[shape]?.length ? shape === 'line' && typeof r.line[0][0] === 'number' ? crossed(r.line) : sheetsOfBox(boxOfShape(r[shape])) : []) if (t !== s) add(into, t, r);
  }
  const save = (file, l) => fs.writeFileSync(path.join(next, file), JSON.stringify({ fields, rows: l.map(r => fields.map(k => r[k] ?? null)) })), parts = {}, reaching = {};
  for (const [s, l] of by) { parts[s] = l.length; save(s + '.json', l); } for (const [s, l] of into) { reaching[s] = l.length; save(s + '.reach.json', l); }
  const filled = filledIn(rows, fields);
  fs.writeFileSync(path.join(next, 'about.json'), JSON.stringify({ name, made: TODAY, count: rows.length, fields, filled, from: from.map(q => ({ name: q.name, url: q.url, licence: q.licence, changed: q.changed ?? null, fetched: q.day ?? null, rows: q.rows ?? null })), by: part ? 'part' : 'sheet', uses, parts, reaching, ...note })); swap(next, dir); return rows.length;
}
// The finished folder takes the place of the old one in one move, so a session that reads meanwhile never sees half a set.
export function swap(next, dir) { const old = dir + '.old'; fs.rmSync(old, { recursive: true, force: true }); for (let t = 0; ; t++) try { if (fs.existsSync(dir)) fs.renameSync(dir, old); fs.renameSync(next, dir); break; } catch (e) { if (t > 40) throw e; Atomics.wait(new Int32Array(new SharedArrayBuffer(4)), 0, 0, 150); } fs.rmSync(old, { recursive: true, force: true }); }
// Lines of a big file that pass a test on the raw bytes; everything else is never turned into text. `test(b, from, to)` sees one line in buffer b. The first line, the heading, always comes.
export async function pick(stream, test, each) {
  let rest = null, n = 0; const line = (b, from, to) => { if (to > from && b[to - 1] === 13) to--; if (to > from && (n === 0 || test(b, from, to))) each(b.toString('utf8', from, to), n); n++; };
  for await (let c of stream) { if (rest) { c = Buffer.concat([rest, c]); rest = null; } let p = 0; for (;;) { const q = c.indexOf(10, p); if (q < 0) break; line(c, p, q); p = q + 1; } if (p < c.length) rest = Buffer.from(c.subarray(p)); }
  if (rest) line(rest, 0, rest.length); return n;
}
export const startsWith = (b, from, text) => { for (let i = 0; i < text.length; i++) if (b[from + i] !== text.charCodeAt(i)) return false; return true; };
export const gunzip = file => fs.createReadStream(file, { highWaterMark: 1 << 20 }).pipe(zlib.createGunzip({ chunkSize: 1 << 20 }));
export const sheetsOfBox = ([a, b, c, d]) => { const out = []; for (let j = Math.max(0, Math.floor((b - GRID.z0) / GRID.h)); j <= Math.min(GRID.rows - 1, Math.floor((d - GRID.z0) / GRID.h)); j++) for (let i = Math.max(0, Math.floor((a - GRID.x0) / GRID.w)); i <= Math.min(GRID.cols - 1, Math.floor((c - GRID.x0) / GRID.w)); i++) out.push('ABCDEFGHIJKLMNO'[i] + (j + 1)); return out; };
export { boxOf, sheetAt };
// The first sheet (or the one named) of an Excel file as rows of text.
export async function xlsx(file, name = null) {
  const list = zipList(file).map(e => e.name), text = s => s.replace(/<[^>]*>/g, '').replace(/&lt;/g, '<').replace(/&gt;/g, '>').replace(/&quot;/g, '"').replace(/&#(\d+);/g, (_, n) => String.fromCodePoint(+n)).replace(/&apos;/g, "'").replace(/&amp;/g, '&'), shared = list.includes('xl/sharedStrings.xml') ? [...(await zipText(file, 'xl/sharedStrings.xml')).matchAll(/<si>([\s\S]*?)<\/si>/g)].map(m => [...m[1].matchAll(/<t[^>]*>([\s\S]*?)<\/t>/g)].map(t => text(t[1])).join('')) : [];
  const book = await zipText(file, 'xl/workbook.xml'), rel = await zipText(file, 'xl/_rels/workbook.xml.rels'), sheets = [...book.matchAll(/<sheet [^>]*?name="([^"]*)"[^>]*?r:id="([^"]*)"/g)].map(m => ({ name: text(m[1]), to: 'xl/' + (new RegExp(`Id="${m[2]}"[^>]*Target="/?(?:xl/)?([^"]*)"`).exec(rel) ?? new RegExp(`Target="/?(?:xl/)?([^"]*)"[^>]*Id="${m[2]}"`).exec(rel))?.[1] }));
  const s = name ? sheets.find(q => typeof name === 'string' ? q.name === name : name.test(q.name)) : sheets[0]; if (!s) throw new Error(`no sheet ${name} in ${file}: ${sheets.map(q => q.name).join(', ')}`); const xml = await zipText(file, s.to), out = [];
  for (const r of xml.matchAll(/<row [^>]*?(?:\/>|>([\s\S]*?)<\/row>)/g)) { const row = []; for (const c of (r[1] ?? '').matchAll(/<c r="([A-Z]+)\d+"([^>]*?)(?:\/>|>([\s\S]*?)<\/c>)/g)) { let k = 0; for (const ch of c[1]) k = k * 26 + ch.charCodeAt(0) - 64; const v = /<v>([\s\S]*?)<\/v>/.exec(c[3] ?? '')?.[1], t = /t="(\w+)"/.exec(c[2])?.[1]; row[k - 1] = t === 's' ? shared[+v] : t === 'inlineStr' ? text(c[3]) : v === undefined ? '' : text(v); } out.push(Array.from(row, q => q ?? '')); }
  return Object.assign(out, { sheets: sheets.map(q => q.name) });
}
