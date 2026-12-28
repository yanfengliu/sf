// Does the very first drag after the city reports ready turn through its full angle?
// node tools/heavy.mjs gpu --as lead -- node tools/firstdrag.mjs [url] [--slow]
import assert from 'node:assert/strict';
import { chromium } from 'playwright';

const args = process.argv.slice(2);
const url = args.find(a => !a.startsWith('--')) ?? 'http://127.0.0.1:5210/';
const browser = await chromium.launch({ headless: true, channel: 'chromium', args: ['--use-angle=d3d11', '--ignore-gpu-blocklist', '--sf-firstdrag'] });
let context, session;
try {
  context = await browser.newContext({ viewport: { width: 1600, height: 900 } });
  const page = await context.newPage(), errors = [];
  page.setDefaultTimeout(110000);
  page.on('pageerror', e => errors.push(e.message.slice(0, 200)));
  // A delayed response exposes a listener attached after the press. The browser still
  // loads and runs the real controls module.
  let delayed = 0;
  if (args.includes('--slow')) await page.route(/\/(?:assets\/controls-[^/]+|src\/app\/controls)\.js(?:\?.*)?$/, async route => {
    await new Promise(done => setTimeout(done, 360));
    delayed++;
    await route.continue();
  });
  await page.addInitScript(() => {
    window.gesture = [];
    for (const event of ['pointerdown', 'pointerup']) addEventListener(event, e => {
      const c = window.sf?.controls;
      window.gesture.push({ x: e.clientX, y: e.clientY, yaw: c?.tyaw, scale: c?.zoom(), soft: !!window.sf?.soft });
    }, true);
  });
  session = await context.newCDPSession(page);
  const mouse = (type, x) => session.send('Input.dispatchMouseEvent', { type, x, y: 540, button: 'right', buttons: type === 'mouseReleased' ? 0 : 2, clickCount: type === 'mouseMoved' ? 0 : 1 });
  await Promise.all([
    page.waitForEvent('console', m => m.text().startsWith('[sf] ready in')),
    page.goto(url, { waitUntil: 'commit' }),
  ]);
  try {
    await mouse('mousePressed', 800);
    await mouse('mouseMoved', 884);
  } finally {
    await mouse('mouseReleased', 884);
  }
  const [down, up] = await page.evaluate(() => window.gesture);
  assert.equal(typeof down?.yaw, 'number', 'controls missed the first press');
  assert.equal(typeof up?.yaw, 'number', 'controls missed the release');
  assert.equal(up.x - down.x, 84);
  const turn = down.yaw - up.yaw;
  assert(Math.abs(turn - 84 * 0.0032 * down.scale) < 1e-6, 'the first movement was lost');
  await page.waitForFunction(yaw => Math.abs(sf.controls.yaw - yaw) > 0.01, down.yaw);
  if (args.includes('--slow')) assert(delayed > 0, 'no controls response was delayed');
  assert.deepEqual(errors, []);
  console.log('First drag turned', (turn * 180 / Math.PI).toFixed(2), 'degrees. Detail was', down.soft ? 'ready' : 'still loading', 'at the press.');
} finally {
  await session?.detach().catch(() => {});
  try { await context?.close(); } finally { await browser.close(); }
}
