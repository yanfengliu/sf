// Persistent headless browser on the real GPU. `node tools/shotd.mjs` once, then `node tools/shot.mjs <view> ...` takes seconds.
import http from 'node:http'; import fs from 'node:fs'; import path from 'node:path'; import { chromium } from 'playwright';
const PORT = +(process.env.SF_PORT || 5219), URL_ = process.env.SF_URL || (process.env.SF_PAGE ?? 'http://localhost:5211') + '/?still=1';
// The browser keeps part of the graphics memory of every page it ever showed: 4 GB with one page, 8 after a day of reloads. So it is started afresh now and then; its own folder keeps the compiled shaders in between.
const HOME = path.resolve('.cache/shot-profiles', String(PORT)), WORN = 6; let browser = null, opened = 0;
const start = async () => { if (browser && opened >= WORN) { await browser.close().catch(() => {}); browser = null; } if (!browser) { fs.mkdirSync(HOME, { recursive: true }); opened = 0; browser = await chromium.launchPersistentContext(HOME, { channel: 'chromium', headless: true, viewport: null, args: ['--use-angle=d3d11', '--ignore-gpu-blocklist', '--enable-gpu-rasterization', '--force-device-scale-factor=1', '--disable-frame-rate-limit'] }); } opened++; };
let page, log = [], where = URL_, quiet, busy = 0; const IDLE = +(process.env.SF_IDLE ?? 4) * 60000; // minutes after which an unused page closes and gives back the 7 to 16 GB of memory and 3 to 5 GB of the graphics card that the whole city takes; the next picture opens it again. 0: never
if (process.env.SF_PARENT) setInterval(() => { try { process.kill(+process.env.SF_PARENT, 0); } catch { process.exit(); } }, 3000); // never outlives the test page it belongs to
async function open(w = 1600, h = 900) {
  if (page) await page.close(); log = []; await start(); page = await browser.newPage(); await page.setViewportSize({ width: w, height: h }); page.setDefaultTimeout(180000);
  page.on('console', m => { if (m.type() === 'error' || m.type() === 'warning' || /^\[sf\]/.test(m.text())) log.push(m.type() + ': ' + m.text().slice(0, 1800)); }); page.on('pageerror', e => log.push('pageerror: ' + (e.stack || e.message).slice(0, 1500)));
  await page.goto(where, { waitUntil: 'load' }); await page.waitForFunction(() => window.sf?.ready || window.sf?.failed, null, { timeout: 170000 }).catch(e => log.push('ready timeout'));
}
http.createServer(async (q, s) => {
  let b = ''; for await (const c of q) b += c; const a = JSON.parse(b || '{}'); const out = {}; busy++; clearTimeout(quiet);
  try {
    if (a.quit) { s.end('{}'); await browser?.close(); process.exit(0); }
    if (a.url && a.url !== where) { where = a.url; a.reload = true; } if (!page || a.reload) await open(a.w, a.h); const vs = page.viewportSize(); if (a.w && (vs.width !== a.w || vs.height !== a.h)) { await page.setViewportSize({ width: a.w, height: a.h }); await page.evaluate(() => window.sf.resize()); }
    out.shots = [];
    for (const j of a.jobs || []) { const info = await page.evaluate(async j => window.sf.still(j), j); const buf = await page.screenshot({ type: 'png', omitBackground: false }); fs.mkdirSync(path.dirname(j.out), { recursive: true }); if (/\.jpg$/.test(j.out)) { const sharp = (await import('sharp')).default; let im = sharp(buf); if (j.width) im = im.resize(j.width); await im.jpeg({ quality: j.q || 88 }).toFile(j.out); } else fs.writeFileSync(j.out, buf); out.shots.push({ out: j.out, info }); }
    if (a.eval) out.eval = await page.evaluate(a.eval);
  } catch (e) { out.error = e.message.slice(0, 1500); }
  busy--; if (IDLE && !busy) { clearTimeout(quiet); quiet = setTimeout(() => { const b = browser; page = browser = null; b?.close().catch(() => {}); }, IDLE); } out.log = log.splice(0); s.end(JSON.stringify(out));
}).listen(PORT, '127.0.0.1', () => console.log('ready'));
