// The page people look at while work goes on. It is the finished site, built from the last commit, so half-finished edits never reach it. Data files are the ones their makers released with their commits (tools/own.mjs), or those in public/ where nothing was released.
//   node tools/live.mjs [port]     serve it (port 5210)
//   node tools/live.mjs publish    build the site, bring everything it needs up to date, try it out, and only then let it take the place of the old one; open pages then offer to reload
import fs from 'node:fs'; import path from 'node:path'; import crypto from 'node:crypto'; import { execFile } from 'node:child_process'; import { fileURLToPath } from 'node:url'; import { ROOT, files, build, serve } from './site.mjs'; import { commitKey, leftOut } from './lib/steady.mjs'; import { PUB, RELEASED } from './own.mjs';
const LIVE = path.join(ROOT, '.cache', 'live'), at = f => { const p = path.join(RELEASED, f); return fs.existsSync(p) ? p : path.join(PUB, f); }, all = () => [...new Set([...files(PUB), ...files(RELEASED)])].filter(f => !f.endsWith('.new')), SITE = path.join(ROOT, '.cache', 'site');
// What a first visit may fetch before the picture stands and everything near it is there, and what the whole city may weigh. Parts of the city are only fetched by those who go there.
const FIRST = 100e6, WHOLE = 400e6;
// Data that must not go out yet, with the reason: { "world/<file>": "why" }.
const HELD = JSON.parse(fs.readFileSync(path.join(ROOT, 'tools', 'held.json'), 'utf8'));
const run = (...a) => new Promise((ok, no) => execFile(process.execPath, a, { cwd: ROOT, maxBuffer: 1e8 }, (e, out, err) => e ? no(new Error(`${a.join(' ')}: ${(err || out || e.message).slice(-1500)}`)) : ok(out.trim())));
const same = (a, b) => { const s = fs.statSync(a), t = fs.existsSync(b) && fs.statSync(b); return t && t.size === s.size && Math.abs(t.mtimeMs - s.mtimeMs) < 2; };
const bring = (from, to, list) => { let n = 0; for (const f of list) { const a = from(f), b = path.join(to, f); if (same(a, b)) continue; fs.mkdirSync(path.dirname(b), { recursive: true }); fs.copyFileSync(a, b); const s = fs.statSync(a); fs.utimesSync(b, s.atime, s.mtime); n++; } return n; };

// Files the page works out itself when asked to (tools/prepare.mjs, tools/shaders.mjs) are made again whenever the code or the data has changed.
const MADE = ['world/decals.bin', 'world/lee.bin', 'world/opening.avif', 'world/shaders.bin'];
function state() { const h = crypto.createHash('sha256'); h.update(commitKey()); for (const f of all().sort()) if (!MADE.includes(f)) { const s = fs.statSync(at(f)); h.update(`${f} ${s.size} ${Math.round(s.mtimeMs)}`); } for (const f of ['tools/prepare.mjs', 'tools/shaders.mjs']) h.update(fs.readFileSync(path.join(ROOT, f))); return h.digest('hex'); }

// One visit with a browser that has never seen the page: does everything arrive, does anything complain, how much is fetched?
async function visit(url) {
  const { chromium } = await import('playwright'), b = await chromium.launch({ channel: 'chromium', headless: true, args: ['--use-angle=d3d11', '--ignore-gpu-blocklist'] }), p = await b.newPage({ viewport: { width: 1600, height: 900 } }), bad = []; p.setDefaultTimeout(120000);
  p.on('pageerror', e => bad.push(e.message.slice(0, 300))); p.on('console', m => { if (m.type() === 'error' && !/stamp\.txt|404/.test(m.text() + m.location().url)) bad.push(m.text().slice(0, 300)); }); p.on('response', r => { if (r.status() >= 400 && !/stamp\.txt/.test(r.url())) bad.push(`${r.status()} ${new URL(r.url()).pathname}`); });
  await p.goto(url); await p.waitForFunction(() => window.sf?.ready || window.sf?.failed, null, { timeout: 110000 }); const r = await p.evaluate(() => ({ failed: sf.failed, problems: sf.dress?.problems ?? [], ms: Math.round(sf.laps.picture), people: sf.dress?.people?.stands?.length ?? 0 })); await p.waitForTimeout(3000);
  const seen = await p.evaluate(() => { const c = document.createElement('canvas'); c.width = 64; c.height = 36; sf.step(1); const x = c.getContext('2d'); x.drawImage(document.getElementById('c'), 0, 0, 64, 36); const d = x.getImageData(0, 0, 64, 36).data; let m = 0, q = 0; for (let i = 0; i < d.length; i += 4) { const v = (d[i] + d[i + 1] + d[i + 2]) / 3; m += v; q += v * v; } m /= 2304; return { mean: m, spread: Math.sqrt(q / 2304 - m * m) }; }); await b.close();
  if (r.failed) bad.push(r.failed); bad.push(...r.problems); if (!(seen.mean > 40 && seen.mean < 225 && seen.spread > 15)) bad.push(`the picture looks empty (${seen.mean.toFixed(0)}, ${seen.spread.toFixed(0)})`); if (bad.length) throw new Error('not published, the new version has faults:\n  ' + [...new Set(bad)].join('\n  ')); return r.ms;
}

export async function publish() {
  const { made } = await import('./bake/grown.mjs'), { unpack } = await import('./bake/pack.mjs'); if ((await unpack(fs.readFileSync(at('world/grown.bin'))))[0].made !== made()) throw new Error('the trees have changed since they were last grown: node --max-old-space-size=6000 tools/bake/grown.mjs');
  const out = leftOut(); if (out) console.log(`not committed, so not in it: ${out}`);
  await build(SITE); const s = await serve([SITE, RELEASED, PUB], 0), url = `http://127.0.0.1:${s.address().port}/`, note = path.join(ROOT, '.cache', 'prepared.txt'), key = state();
  try {
    if (!MADE.every(f => fs.existsSync(path.join(PUB, f))) || !fs.existsSync(note) || fs.readFileSync(note, 'utf8') !== key) { console.log(await run('tools/prepare.mjs', url)); console.log(await run('tools/shaders.mjs', url)); fs.writeFileSync(note, key); }
    const old = s.sent, ms = await visit(url), got = s.sent - old; console.log(`a first visit takes ${(ms / 1000).toFixed(1)} s and fetches ${(got / 1e6).toFixed(1)} MB`); if (got > FIRST) throw new Error(`not published: a first visit fetches more than ${FIRST / 1e6} MB`);
  } finally { s.close(); s.closeAllConnections(); }
  for (const [f, why] of Object.entries(HELD)) if (fs.existsSync(path.join(PUB, f))) console.log(`held back: ${f} (${why})`);
  const data = all().filter(f => f !== 'stamp.txt' && !HELD[f]), code = [...files(SITE)].filter(f => f.startsWith('assets/')), size = data.reduce((a, f) => a + fs.statSync(at(f)).size, 0) + [...files(SITE)].filter(f => !f.endsWith('.br')).reduce((a, f) => a + fs.statSync(path.join(SITE, f)).size, 0);
  console.log(`everything together ${(size / 1e6).toFixed(1)} MB`); if (size > WHOLE) throw new Error(`not published: more than ${WHOLE / 1e6} MB`);
  // Data first, then scripts, the page last. Pages that are still open may ask for scripts of the version before, so those stay for one more round; what is older goes.
  const to = path.join(LIVE, 'public'), list = path.join(LIVE, 'assets.json'), before = fs.existsSync(list) ? JSON.parse(fs.readFileSync(list, 'utf8')) : []; let n = bring(at, to, data) + bring(f => path.join(SITE, f), to, code); fs.copyFileSync(path.join(SITE, 'index.html'), path.join(LIVE, 'index.html')); fs.writeFileSync(path.join(to, 'stamp.txt'), String(Date.now()));
  const keep = new Set([...data, ...code, ...before, 'stamp.txt']); let gone = 0; for (const f of [...files(to)]) if (!keep.has(f)) { fs.unlinkSync(path.join(to, f)); gone++; } fs.writeFileSync(list, JSON.stringify(code)); console.log(`${n} files updated, ${gone} old ones removed`);
}
if (process.argv[2] === 'publish') await publish().catch(e => { console.error(e.message); process.exit(1); });
else { if (!fs.existsSync(path.join(LIVE, 'index.html'))) await publish(); const port = +(process.argv[2] || 5210); await serve([path.join(LIVE, 'public'), LIVE], port); console.log(`http://127.0.0.1:${port}/`); }
