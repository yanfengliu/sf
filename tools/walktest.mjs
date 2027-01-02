// SF_PAGE=http://localhost:5211 node tools/walktest.mjs
// Use real input on the served city, including a door with a deep recess.
import assert from 'node:assert/strict';
import { chromium } from 'playwright';

const errors = [];
let browser, context;
try {
  browser = await chromium.launch({ channel: 'chromium', headless: true,
    args: ['--sf-player-test=' + process.pid, '--use-angle=d3d11', '--ignore-gpu-blocklist'] });
  context = await browser.newContext({ viewport: { width: 1280, height: 800 } });
  const page = await context.newPage();
  const key = page.keyboard, wait = n => page.waitForTimeout(n);
  page.on('pageerror', e => errors.push(e.message));
  page.on('console', m => { if (/GL_INVALID|INVALID_OPERATION/.test(m.text())) errors.push(m.text()); });
  await page.goto(process.env.SF_PAGE || 'http://localhost:5210/');
  await page.waitForFunction(() => window.sf?.inside?.open && sf.dress?.people && sf.exit || window.sf?.failed, null, { timeout: 160000 });
  assert.equal(await page.evaluate(() => sf.failed), undefined);
  async function state(want = true) {
    const q = await page.evaluate(() => {
      const c = sf.controls, a = c.shoulder?.driver, d = sf.dress.people, m = sf.engine.camera;
      const p = a && new sf.THREE.Vector3(a.x, a.y + 1.36, a.z).project(m);
      return { walking: c.mode === 'walk', actor: !!a, registered: !!d.driver, speed: a?.v, run: a?.run,
        length: c.shoulder?.length, inside: sf.inside.walker.h?.i, centre: p && [p.x, p.y],
        gl: sf.engine.r.getContext().getError(), broken: d.broken ?? 0 };
    });
    assert.deepEqual(errors, []);
    assert.equal(q.actor, want);
    assert.equal(q.registered, want);
    assert.equal(q.gl + q.broken, 0);
    if (want) {
      assert.ok(q.walking && q.centre.every(v => Math.abs(v) < 1));
      assert.ok(Number.isFinite(q.length));
    }
    return q;
  }
  // Hit the divider head-on, continue through its gap in both directions,
  // then stop at a tennis net. All runs use the heights of the actual park.
  async function cross(x, z, dx, dz, open) {
    const n = Math.hypot(dx, dz); dx /= n; dz /= n;
    await page.evaluate(({ x, z, dx, dz }) => {
      const c = sf.controls;
      c.free();
      sf.setView({ at: [x - dx * 1.85, z - dz * 1.85], h: 1.68, look: [x + dx, 100.6, z + dz], fov: 58 });
    }, { x, z, dx, dz });
    await key.press('f');
    await page.waitForFunction(() => sf.controls.shoulder?.driver && !sf.controls.drop);
    await key.down('ShiftLeft'); await key.down('w');
    await page.waitForFunction(() => sf.controls.shoulder.driver.v > 1);
    await wait(850);
    await key.up('w'); await key.up('ShiftLeft');
    await page.waitForFunction(() => !sf.controls.shoulder.driver.active);
    const q = await page.evaluate(() => sf.controls.cam.position.toArray());
    const d = dx * (q[0] - x) + dz * (q[2] - z);
    assert.ok(open ? d > .5 : d > -.5 && d < -.33, 'signed distance ' + d);
    await state();
  }
  await cross(-57, 15.8 - 17.4 * 8.2 / 54.4, -8.2, -54.4, false);
  for (const dir of [-1, 1]) await cross(-34, 9.7, dir * 8.2, dir * 54.4, true);
  await cross(-57.4, -3.9, .15, 1, false);
  await key.press('f');
  await wait(200);
  await page.evaluate(() => {
    sf.controls.free();
    sf.setView({ at: [-57, 10], h: 1.69, look: [-57, 99.58, -6], fov: 55 });
  });
  await key.press('f');
  await page.waitForFunction(() => sf.controls.shoulder?.driver);
  await wait(950);
  await key.down('w');
  await page.waitForFunction(() => sf.controls.shoulder.driver.v > 1);
  await state();
  await key.down('ShiftLeft');
  await page.waitForFunction(() => sf.controls.shoulder.driver.run > .8);
  for (let k = 0; k < 40 && (await state()).speed <= 3; k++) await wait(250); // a busy computer draws few pictures a second, and the walker gains speed from picture to picture
  assert.ok((await state()).speed > 3);
  await key.up('ShiftLeft'); await key.up('w');
  await page.waitForFunction(() => !sf.controls.shoulder.driver.active);
  const rest = await state();
  await page.mouse.wheel(0, -300); await wait(500);
  assert.ok((await state()).length < rest.length);
  for (let i = 0; i < 3; i++) {
    await key.press('c'); await wait(150);
    assert.ok((await state(false)).walking);
    await key.press('c'); await wait(210);
    await state();
  }
  await key.press('f'); await wait(180);
  assert.ok(!(await state(false)).walking);
  await page.evaluate(async () => {
    sf.setView({ at: [-8, -60], h: 1.68, look: [2, 88, -72], fov: 60 });
    const i = 749;
    await sf.inside.spot(i, { home: 0 }, true);
    const W = sf.inside.houses.get(i).ways, g = W.gates[0], [a, b] = W.toWorld(...g.at);
    const [x, z] = W.toWorld(g.at[0] - g.n[0] * (g.reach + 1.6), g.at[1] - g.n[1] * (g.reach + 1.6));
    sf.setView({ at: [x, z], h: 1.68, look: [a, sf.groundAt(x, z) + 1.6, b], fov: 60 });
  });
  await key.press('f'); await wait(2200);
  await key.down('w');
  await page.waitForFunction(() => sf.exit.h && sf.inside.walker.room >= 0);
  await key.up('w'); await wait(600);
  assert.equal((await state()).inside, 749);
  await page.mouse.move(640, 350); await page.mouse.down({ button: 'right' });
  await page.mouse.move(870, 365, { steps: 14 }); await wait(190);
  await page.mouse.up({ button: 'right' }); await wait(400);
  await state();
  await key.press('Escape'); await wait(1350);
  assert.equal((await state()).inside, undefined);
  await page.waitForFunction(() => {
    const s = sf.exit.sheet;
    return s.hidden && s.width === 0 && s.height === 0;
  }, null, { timeout: 4000 });
  console.log('Fences, gate, net, walk, sprint, stop, zoom, repeated view switches, fly, enter, turn and exit passed.');
} finally {
  try { await context?.close(); } finally { await browser?.close(); }
}
