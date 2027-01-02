// Paints everything that is written or painted in the flat of the film: node tools/bake/interiors/prints.mjs [name ...]
// -> src/world/interiors/lombard/prints.webp (what lies about and stands on shelves), walls.webp (what hangs on walls), photos.webp (the photographs, finest of all: the lens passes them at 70 cm), prints.list.js (where each picture lies, see prints.js there).
// With names it paints only those, as png into .cache/film/living/sheets/, to look at. Ink, washes, wood and paper are worked out here; letters come from the fonts of this computer (Noto, KaiTi and others) as masks and are then pressed, smeared and worn like print or brush, so no font is shipped.
// Photographs: .cache/film/living/photos/photo01.png and so on, taken in our own engine, are toned like old prints and put in their places; without them those places stay a plain print.
import fs from 'node:fs'; import path from 'node:path'; import { createRequire } from 'node:module'; import { fileURLToPath } from 'node:url';
import { scroll, calligraphy } from './prints/brush.mjs';
import { Pic, css, hex, paper } from './prints/raster.mjs';
import { OLD, SPINES, boundOf, cover, spine } from './prints/books.mjs';
import { CLOTH } from './prints/cloth.mjs';
import { THINGS } from './prints/things.mjs';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '../../..'), OUT = path.join(ROOT, 'src/world/interiors/lombard'), SEE = path.join(ROOT, '.cache/film/living/sheets'), PHOTOS = path.join(ROOT, '.cache/film/living/photos'), sharp = createRequire(ROOT + '/package.json')('sharp');
const SIZE = [[2048, 2048], [2048, 2560], [2048, 2304]], GAP = 4, QUALITY = [74, 80, 90], NAMES = ['prints', 'walls', 'photos'], ID = [0, 1, 3], items = []; // ID: the number of the sheet in the list; 2 is the kitchen's (prints.kitchen.mjs)
const item = (name, sheet, W, H, ppm, draw) => items.push({ name, sheet, W, H, w: Math.round(W * ppm), h: Math.round(H * ppm), draw }); // ppm: dots to a metre

item('scroll', 1, 0.46, 1.45, 1700, scroll);
item('calligraphy', 1, 0.95, 0.30, 1300, calligraphy);
// A photograph: as an old colour print looks after thirty years, or black and white. old: how far its colours have faded
const photo = (name, W, H, old, bw = false) => item(name, 2, W, H, 3200, async (p, q) => {
  const f = path.join(PHOTOS, name + '.png'), rim = Math.round(q.w * (bw ? 0.045 : 0.03)); paper(p, bw ? '#e3dac4' : '#e9e3d3', { seed: q.w + q.h + name.charCodeAt(6), age: 0.5 }); const w = q.w - 2 * rim, h = q.h - 2 * rim; let D = null; if (fs.existsSync(f)) D = await sharp(f).resize(w, h, { fit: 'cover' }).blur(0.5).removeAlpha().raw().toBuffer();
  p.each((x, y, c) => { const i = x - rim, j = y - rim; if (i < 0 || j < 0 || i >= w || j >= h) return; let r = 0.47, g = 0.42, b = 0.36; if (D) { const k = (j * w + i) * 3; r = D[k] / 255; g = D[k + 1] / 255; b = D[k + 2] / 255; } else { const t = j / h; r += 0.14 * (1 - t) - 0.06; g += 0.13 * (1 - t) - 0.06; b += 0.11 * (1 - t) - 0.06; }
    const k = 0.17 * old; r += (0.52 - r) * k; g += (0.52 - g) * k; b += (0.52 - b) * k; const l = 0.3 * r + 0.59 * g + 0.11 * b; if (bw) { const v = 0.10 + 0.76 * Math.pow(l, 0.95); r = v * 1.0; g = v * 0.955; b = v * 0.87; } else { const s = 1 - 0.38 * old; r = l + (r - l) * s; g = l + (g - l) * s; b = l + (b - l) * s; r = 0.07 * old + 0.02 + r * (0.93 - 0.05 * old); g = 0.055 * old + 0.02 + g * (0.91 - 0.09 * old); b = 0.06 * old + 0.02 + b * (0.88 - 0.16 * old); } c[0] = r; c[1] = g; c[2] = b; });
});
photo('photo01', 0.20, 0.25, 1); photo('photo02', 0.13, 0.18, 0.6); photo('photo03', 0.25, 0.20, 0.25); photo('photo04', 0.15, 0.20, 1, true); for (const [i, flat, old, bw] of [[5, 0, 0.1], [6, 1, 0.2], [7, 0, 0.9], [8, 1, 0.9], [9, 0, 0.5], [10, 1, 0.1], [11, 0, 0.8, true], [12, 1, 0.4], [13, 1, 0.3], [14, 0, 0.8], [15, 1, 0.6], [16, 0, 0.1]]) photo('photo' + String(i).padStart(2, '0'), flat ? 0.15 : 0.10, flat ? 0.10 : 0.15, old, bw);
SPINES.forEach((s, i) => item('spine' + String(i + 1).padStart(2, '0'), s.sheet ?? 0, s.w / 1000, s.h / 1000, s.ppm ?? 1600, (p, q) => spine(p, q, s, i)));
for (const [name, W, H, ppm, sheet, draw] of OLD) item(name, sheet, W, H, ppm, draw);
for (let i = 0; i < 8; i++) { const [W, H, ppm] = cover.sizes[i]; item('cover0' + (i + 1), 0, W, H, ppm, (p, q) => cover(p, q, i)); }
for (const [name, W, H, ppm, draw, sheet = 0] of THINGS) item(name, sheet, W, H, ppm, draw);
for (const [name, W, H, ppm, draw] of CLOTH) item(name, 1, W, H, ppm, draw);

// The colour a back has at its sides, in the middle of its height: that of the boards beside it
const rimOf = p => { const v = [[], [], []]; for (let y = Math.round(p.h * 0.35); y < p.h * 0.85; y++) for (const x of [2, 3, p.w - 4, p.w - 3]) for (let j = 0; j < 3; j++) v[j].push(p.p[(y * p.w + x) * 3 + j]); return v.map(a => a.sort((m, n) => m - n)[a.length >> 1]); };
const only = process.argv.slice(2), t0 = Date.now(), todo = only.length ? items.filter(q => only.some(n => q.name === n || n.endsWith('*') && q.name.startsWith(n.slice(0, -1)))) : items;
for (const q of todo) { q.pic = new Pic(q.w, q.h, hex('#e8e0cc')); await q.draw(q.pic, q); }
if (only.length) { fs.mkdirSync(SEE, { recursive: true }); for (const q of todo) await sharp(q.pic.bytes(), { raw: { width: q.w, height: q.h, channels: 3 } }).png().toFile(path.join(SEE, q.name + '.png')); console.log('painted', todo.map(q => `${q.name} ${q.w}x${q.h}`).join(', '), Date.now() - t0, 'ms'); process.exit(0); }
// The sheets: tallest first, in rows from left to right; whatever is lower fills the end of a row
const LIST = {}; for (const s of [0, 1, 2]) {
  const [W, H] = SIZE[s], all = items.filter(q => q.sheet === s).sort((a, b) => b.h - a.h || b.w - a.w), sheet = new Pic(W, H, hex('#cfc6b2')), free = [[0, 0, W, H]]; // rectangles that are still empty
  for (const q of all) { const w = q.w + 2 * GAP, h = q.h + 2 * GAP; let best = null; for (const f of free) if (f[2] >= w && f[3] >= h) { const v = f[1] * 4 + Math.min(f[2] - w, f[3] - h); if (!best || v < best[0]) best = [v, f]; } if (!best) throw new Error('no room for ' + q.name + ' on sheet ' + s); const [x, y] = best[1]; q.x = x + GAP; q.y = y + GAP; sheet.put(q.pic, q.x, q.y, GAP);
    const next = []; for (const f of free) { const [a, b, c, d] = f; if (x >= a + c || x + w <= a || y >= b + d || y + h <= b) { next.push(f); continue; } if (x > a) next.push([a, b, x - a, d]); if (x + w < a + c) next.push([x + w, b, a + c - x - w, d]); if (y > b) next.push([a, b, c, y - b]); if (y + h < b + d) next.push([a, y + h, c, b + d - y - h]); } free.length = 0; for (const f of next) if (!next.some(g => g !== f && g[0] <= f[0] && g[1] <= f[1] && g[0] + g[2] >= f[0] + f[2] && g[1] + g[3] >= f[1] + f[3] && !(g[0] === f[0] && g[1] === f[1] && g[2] === f[2] && g[3] === f[3] && next.indexOf(g) > next.indexOf(f)))) free.push(f);
    const r = v => Math.round(v * 1e5) / 1e5; const tint = q.name.startsWith('spine') ? [`'${css(rimOf(q.pic))}'`, `'${boundOf(SPINES[+q.name.slice(5) - 1])}'`] : []; LIST[q.name] = [ID[s], r((q.x + 0.5) / W), r((q.y + 0.5) / H), r((q.x + q.w - 0.5) / W), r((q.y + q.h - 0.5) / H), q.W, q.H, ...tint]; }
  const f = path.join(OUT, NAMES[s] + '.webp'); let k = QUALITY[s], buf; do { buf = await sharp(sheet.bytes(), { raw: { width: W, height: H, channels: 3 } }).webp({ quality: k, smartSubsample: true, effort: 6 }).toBuffer(); k -= 4; } while (buf.length > 450e3 && k > 30); fs.writeFileSync(f, buf); console.log(f, Math.round(buf.length / 1024), 'KB, quality', k + 4, 'filled', Math.round(all.reduce((a, q) => a + q.w * q.h, 0) / W / H * 100) + ' %'); fs.mkdirSync(SEE, { recursive: true }); await sharp(buf).png().toFile(path.join(SEE, NAMES[s] + '-sheet.png'));
}
fs.writeFileSync(path.join(OUT, 'prints.list.js'), `// Written by tools/bake/interiors/prints.mjs. name: [sheet: 0 prints.webp, 1 walls.webp, 3 photos.webp, left, top, right, bottom in shares of the sheet, width, height in metres, and for the back of a book the colour of its boards and how it is bound: l limp, b in boards, c in linen, a an album, f a folder]\n// fu is painted for a square that has been turned to the left by 45 degrees: its lower left corner is the lower tip of the diamond, and the character stands upright then.\nexport const LIST = {\n${Object.keys(LIST).sort().map(n => `  '${n}': [${LIST[n].join(', ')}],`).join('\n')}\n};\n`);
console.log('done', Object.keys(LIST).length, 'pictures', Date.now() - t0, 'ms'); console.log(await (await import('./check-titles.mjs')).check());
