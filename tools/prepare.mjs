// Works out once what would otherwise be worked out on every visit, by letting the page do it and taking the results away:
//   public/world/decals.bin   the lettering sheet (street signs, licence plates, cable car numbers) and the figures for house numbers (src/world/decals.js)
//   public/world/lee.bin      how much open water lies upwind of every place on the bay, piers and ships included (src/world/water.js)
//   public/world/clear.bin    where people can stand and walk without touching a wall, a bush or a post (src/world/clear.js)
//   public/world/opening.avif the opening view, which the page shows until the city itself is there (index.html); it covers screens up to 2.4 times as wide as high
// Run it after changing any lettering, sign, pier or ship, or anything that is seen in the opening view; publishing always does.   node tools/prepare.mjs [address of the page]
import fs from 'node:fs'; import path from 'node:path'; import { fileURLToPath } from 'node:url'; import { chromium } from 'playwright'; import sharp from 'sharp'; import { pack } from './bake/pack.mjs'; import { AREA } from '../src/world/clear.js';
const url = process.argv[2] || (process.env.SF_PAGE ?? 'http://localhost:5211') + '/', OUT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '../public/world');
const save = (n, items, hints) => { const u = pack(items, hints); fs.writeFileSync(path.join(OUT, n), u); return `${n} ${(u.length / 1e6).toFixed(2)} MB`; };
// Check both surveys before using their results. A failed read of the heights can leave a full-sized map where even the piers are open water.
function checkLee() {
  const maps = sf.made?.lee; if (maps?.length !== 2) throw new Error('the map of the harbour is missing');
  for (const [i, { W, H, data }] of maps.entries()) {
    const a = data?.a?.array, name = i ? 'harbour' : 'shore';
    if (!Number.isInteger(W) || !Number.isInteger(H) || W < 1 || H < 1 || a?.length !== W * H * 4) throw new Error('incomplete map of the ' + name);
    let dry = false, wet = false, relief = false;
    for (let k = 0; k < a.length; k += 4) { if (a[k]) wet = true; else dry = true; if (a[k + 2] !== a[2]) relief = true; }
    if (!dry || !wet) throw new Error('the ' + name + ' survey has no ' + (wet ? 'land' : 'water'));
    if (i && !relief) throw new Error('the harbour survey has constant water depth');
  }
}
async function capture() {
  const b = await chromium.launch({ channel: 'chromium', headless: true, args: ['--use-angle=d3d11', '--ignore-gpu-blocklist', '--sf-prepare=' + process.pid] }); let c;
  try {
    c = await b.newContext({ viewport: { width: 960, height: 540 } }); const p = await c.newPage(); p.setDefaultTimeout(180000); p.on('pageerror', e => console.log('page:', e.message.slice(0, 400)));
    const open = async q => { await p.goto(url + q); await p.waitForFunction(() => window.sf?.ready || window.sf?.failed, null, { timeout: 170000 }); const bad = await p.evaluate(() => sf.failed ?? sf.dress.problems.join('; ')); if (bad) throw new Error(bad); await p.evaluate(checkLee); };
    // First the free space on the sidewalks, since it decides where the people of the opening view are.
    { await open('?still=1&clear=1&prepare=1&skip=traffic,people'); const s = await p.evaluate(async () => { const { a, W, H } = await sf.scan(), bits = new Uint8Array(Math.ceil(a.length / 8)); a.forEach((v, i) => { if (v) bits[i >> 3] |= 1 << (i & 7); }); let t = ''; for (let i = 0; i < bits.length; i += 32768) t += String.fromCharCode(...bits.subarray(i, i + 32768)); return { W, H, bits: btoa(t) }; }); console.log('room for people:', save('clear.bin', [{ name: 'clear', ...AREA, W: s.W, H: s.H, data: { bits: { array: new Uint8Array(Buffer.from(s.bits, 'base64')), row: s.W / 8 } } }])); }
    await open('?still=1&prepare=1');
    const { list, pen, png, own, lee } = await p.evaluate(async () => { const text = a => { let s = ''; for (let i = 0; i < a.length; i += 32768) s += String.fromCharCode(...a.subarray(i, i + 32768)); return btoa(s); }, png = async c => text(new Uint8Array(await (await new Promise(r => c.toBlob(r, 'image/png'))).arrayBuffer())), { list, pen, picture } = sf.made.sheet(), own = []; for (const [n, c] of sf.made.pictures()) own.push([n, await png(c)]); return { list, pen, png: await png(picture), own, lee: sf.made.lee.map(m => ({ W: m.W, H: m.H, box: m.box, res: m.res, a: text(m.data.a.array) })) }; });
    await p.setViewportSize({ width: 3456, height: 1440 }); await p.evaluate(async () => { sf.resize(); await sf.still({ view: 'hyde', clock: 100.1, frames: 90 }); }); return { list, pen, png, own, lee, opening: await p.screenshot({ type: 'png' }) };
  } finally { try { await c?.close(); } finally { await b.close(); } }
}
const { list, pen, png, own, lee, opening } = await capture();
const { data, info: { width: W, height: H } } = await sharp(Buffer.from(png, 'base64')).ensureAlpha().raw().toBuffer({ resolveWithObject: true });
// Clear parts take the colour of what is next to them, so letters keep clean edges when the picture is packed or shrunk: averages over ever larger squares, filled in from the coarsest down.
const L = [{ w: W, h: H, c: Float32Array.from({ length: W * H * 4 }, (_, i) => i & 3 ? 0 : 0) }]; { const c = L[0].c; for (let i = 0; i < W * H; i++) { const a = data[i * 4 + 3] / 255; for (let k = 0; k < 3; k++) c[i * 4 + k] = data[i * 4 + k] * a; c[i * 4 + 3] = a; } }
while (L.at(-1).w > 4) { const p = L.at(-1), w = p.w >> 1, h = p.h >> 1, c = new Float32Array(w * h * 4); for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) for (let k = 0; k < 4; k++) c[(y * w + x) * 4 + k] = (p.c[(y * 2 * p.w + x * 2) * 4 + k] + p.c[(y * 2 * p.w + x * 2 + 1) * 4 + k] + p.c[((y * 2 + 1) * p.w + x * 2) * 4 + k] + p.c[((y * 2 + 1) * p.w + x * 2 + 1) * 4 + k]) / 4; L.push({ w, h, c }); }
{ const t = L.at(-1); for (let i = 0; i < t.w * t.h; i++) { const a = Math.max(t.c[i * 4 + 3], 1e-6); for (let k = 0; k < 3; k++) t.c[i * 4 + k] /= a; } }
for (let l = L.length - 2; l >= 0; l--) { const q = L[l], up = L[l + 1]; for (let y = 0; y < q.h; y++) for (let x = 0; x < q.w; x++) { const i = (y * q.w + x) * 4, j = ((y >> 1) * up.w + (x >> 1)) * 4, a = q.c[i + 3]; for (let k = 0; k < 3; k++) q.c[i + k] += (1 - a) * up.c[j + k]; } }
{ const c = L[0].c; for (let i = 0; i < W * H; i++) { const a = data[i * 4 + 3]; if (a < 255) for (let k = 0; k < 3; k++) { const own = data[i * 4 + k], f = c[i * 4 + k]; data[i * 4 + k] = Math.round(a > 24 ? own : f); } } }
const pic = await sharp(data, { raw: { width: W, height: H, channels: 4 } }).avif({ quality: 82, chromaSubsampling: '4:4:4', effort: 6 }).toBuffer(), small = await Promise.all(own.map(async ([name, s]) => ({ name, data: { picture: new Uint8Array(await sharp(Buffer.from(s, 'base64')).removeAlpha().webp({ lossless: true }).toBuffer()) } })));
console.log(`${list.length} pieces of lettering:`, save('decals.bin', [{ name: 'decals', list, pen, data: { picture: new Uint8Array(pic) } }, ...small]));
console.log('shelter from the wind:', save('lee.bin', lee.map(({ a, ...m }, i) => ({ name: i ? 'harbour' : 'shore', ...m, data: { a: { array: new Uint8Array(Buffer.from(a, 'base64')), size: 4, row: m.W } } }))));
{ const f = await sharp(opening).removeAlpha().avif({ quality: 58, effort: 5 }).toBuffer(); fs.writeFileSync(path.join(OUT, 'opening.avif'), f); console.log(`the opening view: opening.avif ${(f.length / 1e6).toFixed(2)} MB`); }
