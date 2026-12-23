// node tools/probe.mjs <url> [js]: open a page in a throwaway browser, print its console, load time and the value of a js expression. For debugging pages that fail to start.
import { chromium } from 'playwright';
const b = await chromium.launch({ channel: 'chromium', headless: true, args: ['--use-angle=d3d11', '--ignore-gpu-blocklist'] }); const p = await b.newPage({ viewport: { width: 800, height: 450 } }); const t = Date.now(), T = () => ((Date.now() - t) / 1000).toFixed(1) + 's';
const open = new Set(); p.on('request', r => open.add(r.url())); p.on('requestfinished', r => open.delete(r.url())); p.on('requestfailed', r => { open.delete(r.url()); console.log(T(), 'failed', r.url()); });
p.on('console', m => console.log(T(), m.type(), m.text().slice(0, 1500))); p.on('pageerror', e => console.log(T(), 'pageerror', e.message));
await p.goto(process.argv[2], { waitUntil: 'commit' }); const ok = await p.waitForFunction(() => window.sf?.ready || window.sf?.failed, null, { timeout: 15000 }).then(() => 'loaded', () => 'timed out'); console.log(T(), ok, 'pending requests:', [...open].join(' ') || 'none');
console.log(await Promise.race([p.evaluate(process.argv[3] || 'JSON.stringify({ ready: sf.ready, failed: sf.failed })'), new Promise(r => setTimeout(() => r('main thread is blocked'), 6000))])); setTimeout(() => process.exit(0), 1500); await b.close(); process.exit(0);
