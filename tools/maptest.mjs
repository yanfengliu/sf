// SF_PAGE=http://localhost:5211 node tools/maptest.mjs
// Pointer and keyboard checks against the actual city. Never take a live
// lookup of a street or a floor plan. Both come from the drawing itself.
import assert from 'node:assert/strict';
import { chromium } from 'playwright';

const errors = [];
let browser, context;
try {
  browser = await chromium.launch({ channel: 'chromium', headless: true,
    args: ['--sf-map-test=' + process.pid, '--use-angle=d3d11', '--ignore-gpu-blocklist'] });
  context = await browser.newContext({ viewport: { width: 1280, height: 810 } });
  const p = await context.newPage(), key = k => p.keyboard.press(k);
  const click = name => p.locator('#navigator [data-act="' + name + '"]').click();
  const until = fn => p.waitForFunction(fn, null, { timeout: 120000 });
  p.on('pageerror', e => errors.push(e.message));
  await p.goto(process.env.SF_PAGE || 'http://localhost:5211');
  await until(() => window.sf?.navigation?.city && sf.navigation.view && sf.inside?.open && sf.soft);
  const nav = p.locator('#navigator'), scene = nav.locator('.scene');
  assert.equal(await nav.locator('.where span').innerText(), 'Russian Hill');
  assert.equal(await nav.locator('.tools').isVisible(), false);
  await click('fold'); assert.equal(await scene.isVisible(), false);
  await click('fold'); await key('Shift+/');
  assert.equal(await nav.locator('.keys').isVisible(), true);
  await key('m'); await click('fit');
  await until(() => sf.navigation.view?.scale < .04);
  const rect = await scene.boundingBox();
  const x = rect.x + rect.width / 2, y = rect.y + rect.height / 2;
  await p.mouse.move(x, y); await p.mouse.down();
  await p.mouse.move(x + 23, y + 7, { steps: 3 }); await p.mouse.up();
  await until(() => sf.navigation.focus?.[0] < -1700);
  assert.equal(await p.evaluate(() => sf.navigation.target), null);
  await click('center');
  await until(() => sf.navigation.view?.scale > .25);
  await p.mouse.wheel(0, -232);
  await until(() => sf.navigation.zoom > .65);
  await p.mouse.click(x + 65, y + 30);
  const target = await p.evaluate(() => sf.navigation.target);
  assert(target && target.every(Number.isFinite));
  await click('fly');
  await until(() => !sf.controls.trip && !sf.navigation.mode);
  const at = await p.evaluate(() => sf.controls.cam.position.toArray());
  assert(Math.abs(at[0] - target[0]) < .02 && Math.abs(at[2] - target[1] - 95) < .02);
  // The marker follows the eye at the walker, independent of the offset
  // of the third-person camera. Try a level above the main entrance too.
  for (const upper of [false, true]) {
    const id = await p.evaluate(async upper => {
      const i = upper ? sf.inside.stock.recs.findIndex(r => Math.hypot(r.o[0] - 34.19, r.o[1] + 41.62) < .09) : 749;
      const front = await sf.inside.spot(i, { home: upper ? 5 : 0 }, true);
      const s = upper ? { at: [30.7582, -45.5724], y: 84.14, look: [30.6119, 83.78, -47.2511], room: 67 } : front;
      const c = sf.controls;
      c.free(); sf.inside.walker.leave(); sf.inside.aimAt(i, s);
      sf.setView({ ...s, fov: 56 }); c.setMode('walk');
      return i;
    }, upper);
    await until(() => sf.exit.on && sf.navigation.plan && sf.controls.shoulder?.driver && sf.inside.walker.h);
    await key('m');
    await until(() => sf.navigation.mode === 'map' && sf.navigation.view && sf.navigation.room === sf.inside.walker.h.rooms.get(sf.inside.walker.room));
    const a = await p.evaluate(() => {
      const n = sf.navigation, v = n.view, b = n.scene.getBoundingClientRect(), arrow = n.you.getBoundingClientRect();
      const r = sf.inside.walker.h.rooms.get(sf.inside.walker.room), eye = sf.controls.cam.position;
      return [r.k, n.level.textContent, n.label.textContent,
        arrow.x + arrow.width / 2 - b.x - b.width / 2 - (eye.x - v.x) * v.scale,
        arrow.y + arrow.height / 2 - b.y - b.height / 2 - (eye.z - v.z) * v.scale];
    });
    assert.equal(a[1], a[0] < 0 ? 'Basement ' + -a[0] : 'Floor ' + (a[0] + 1));
    assert(a[2] && !/^(Small|Big)$/.test(a[2]));
    assert(Math.abs(a[3]) < 1.6 && Math.abs(a[4]) < 1.6, 'marker moved away from player');
    await key('Escape'); await until(() => !sf.navigation.mode);
    assert(await p.evaluate(() => sf.exit.on));
    if (upper) {
      assert.equal(a[1], 'Floor 2'); assert.equal(a[2], 'Bathroom');
      await p.setViewportSize({ width: 390, height: 780 });
      await key('m'); await until(() => sf.navigation.mode === 'map' && sf.navigation.view);
      const free = await p.evaluate(() => {
        const b = document.getElementById('out').getBoundingClientRect();
        return [.18, .5, .82].every(u => document.elementFromPoint(b.x + b.width * u, b.y + b.height / 2)?.closest('#out'));
      });
      assert(free, 'navigation covered the exit button');
      await p.locator('#out').click();
    } else await key('Escape');
    await until(() => !sf.exit.on && !sf.navigation.mode && !sf.navigation.plan);
    console.log(id, ...a);
  }
  assert.deepEqual(errors, []);
  console.log('Map, key guide, fly-to, room, arrow, floor and exit passed.');
} finally {
  try { await context?.close(); } finally { await browser?.close(); }
}
