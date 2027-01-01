// No title stands in the flat of the film twice: the three bookcases are built, every back says what it shows (b.seen in lombard/books.js), and what lies about elsewhere is read from the other files. A work of several volumes may repeat its name, if the volumes differ, stand together and follow each other. node tools/bake/interiors/check-titles.mjs; prints.mjs runs it after every bake.
import assert from 'node:assert/strict'; import fs from 'node:fs'; import path from 'node:path'; import { fileURLToPath } from 'node:url';
import { Pen } from '../../../src/world/interiors/pen.js'; import { LIVING } from '../../../src/world/interiors/lombard/plan.js'; import { cover, TITLES } from './prints/books.mjs';
const FLAT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '../../../src/world/interiors/lombard'), pad = n => String(n).padStart(2, '0');

export async function check() {
  const { BOOKS, furnish } = await import('../../../src/world/interiors/lombard/books.js'), { LIST } = await import('../../../src/world/interiors/lombard/prints.list.js');
  // The cases as the flat has them: how wide, high and deep each is, comes from the plan
  const cases = [], h = { L: { close: [] }, in_: () => [], near: (_, kind) => { const p = { kind }; cases.push(p); return p; } }; furnish(h); void LIVING;
  const SIZE = { a: [1.2, 0.3, 1.74], b: [1.2, 0.3, 1.62], c: [0.8, 0.3, 2.1] }, all = []; let long = []; const warn = console.warn; console.warn = (...t) => long.push(t.join(' '));
  try { for (const { what } of cases) { const [w, d, H] = SIZE[what]; let n = 1; const R = () => (n = n * 16807 % 2147483647) / 2147483647, b = { pen: new Pen(0), p: { what }, w, d, h: H, flip: true, R, lod: 0, seen: (name, i) => all.push({ what, name, i }) }; BOOKS.flatshelf(b); } } finally { console.warn = warn; }
  assert.deepEqual(long, [], 'every row fits into its case'); assert.equal(cases.length, 3); for (const q of all) assert.ok(LIST[q.name], `case ${q.what} shows a picture that is on no sheet: ${q.name}`);
  // What lies about in the other rooms: the front or the back of a book by its name, and papers and labels with a title
  for (const f of fs.readdirSync(FLAT).filter(f => f.endsWith('.js') && !/list|books/.test(f))) { const own = new Set(); for (const [, kind, no] of fs.readFileSync(path.join(FLAT, f), 'utf8').matchAll(/'(cover|spine|old|sihai|sea|harbor|gilt)(\d+)'/g)) own.add(kind === 'cover' ? 'spine' + pad(cover.of[no - 1]) : kind + no); for (const name of own) all.push({ what: f, name }); }
  const at = new Map(), works = new Map(), say = q => `${q.what === q.what.toUpperCase() || q.what.length > 1 ? q.what : 'case ' + q.what}`;
  all.forEach((q, i) => { const T = TITLES[q.name], [title, vol] = T ?? [`${q.name} ${q.i ?? ''}`.trim(), ''], key = title + (vol && ' ' + vol), first = at.get(key); assert.ok(!first, `"${key}" stands in ${say(first ?? q)} and in ${say(q)}`); at.set(key, q); if (vol) { const w = works.get(title) ?? []; w.push(i); works.set(title, w); } });
  for (let i = 1; i < all.length; i++) { const [a, c] = [all[i - 1], all[i]].map(q => TITLES[q.name]); if (a && c && all[i - 1].what === all[i].what && a[0] === c[0]) assert.ok(a[1] && c[1] && a[1] !== c[1], `"${a[0]}" on two backs side by side in case ${all[i].what}`); }
  for (const [title, L] of works) assert.ok(L.every((v, i) => !i || v === L[i - 1] + 1), `the volumes of "${title}" stand apart`);
  const count = k => all.filter(q => q.what === k && TITLES[q.name]).length; return `No title stands in the flat twice: ${at.size} different ones, ${count('a')}, ${count('b')} and ${count('c')} books with a title in the three cases, ${works.size} works of several volumes (${[...works].map(([t, L]) => `${t} ${L.length}`).join(', ')}): passed.`;
}
if (process.argv[1] && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url)) console.log(await check());
