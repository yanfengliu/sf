// SF_PAGE=http://localhost:5211 node tools/maptest.mjs
// Pointer and keyboard checks against the actual city. Never take a live
// lookup of a street or a floor plan. Both come from the drawing itself.
import assert from 'node:assert/strict';
import { chromium } from 'playwright';
import { drawFloor, floorPlan } from '../src/app/map.js';

// A concave room can have its midpoint in a hall, a courtyard or a notch.
// Capture the coordinates the real renderer sends to the canvas.
function plans() {
  const ring = [[0, 0], [12, 0], [12, 3], [3, 3], [3, 9], [0, 9]];
  const room = { k: -1, id: 1, loops: [ring], name: 'kitchen', residential: true, home: 0 };
  const h = { rooms: new Map([[1, room]]), ways: { gates: [{ room: 1, at: [0, 1] }], doors: [], toWorld: (...p) => p } };
  assert.equal(floorPlan(h, -1).floor, 'Floor 1');
  h.rooms.set(2, { ...room, id: 2, k: 0 });
  assert.equal(floorPlan(h, -1).floor, 'Basement 1');
  h.ways.gates = [];
  const scale = 20, found = [];
  let x, y;
  const c = {
    fillRect() {}, beginPath() {}, moveTo() {}, lineTo() {}, closePath() {}, fill() {}, stroke() {},
    save() {}, restore() {}, rotate() {}, strokeText() {}, translate(a, b) { x = a; y = b; },
    measureText: () => ({ width: 64 }), fillText(name) { found.push([name, x, y]); },
  };
  const plot = (big = true, avoid) => {
    found.length = 0;
    const p = floorPlan(h, -1);
    drawFloor(c, p, { ...p, w: p.w * scale, h: p.h * scale, scale, dpr: 1, avoid }, big);
  };
  plot(false);
  assert.equal(found.length, 0);
  for (const loops of [[ring], [[[0, 0], [12, 0], [12, 9], [0, 9]], [[3, 3], [9, 3], [9, 6], [3, 6]]]]) {
    room.loops = loops;
    plot();
    assert.equal(found.length, 1);
    const [label, a, b] = found[0];
    assert.equal(label, 'Kitchen');
    assert(a > 32 && a < 208 && (b < 53 || b > 127));
    plot(true, [[a, b, 34, 15]]);
    assert.equal(found.length, 0, 'room name underneath the toolbar');
  }
  h.rooms.set(3, { ...room, id: 3, name: 'studio', home: 1 });
  h.rooms.set(4, { ...room, id: 4, name: 'bath', home: 1 });
  h.rooms.set(5, { ...room, id: 5, name: 'wc', k: 0, home: 1 });
  const u = floorPlan(h, -1).units.get(1);
  assert.deepEqual([u.label, u.studio, u.beds, u.baths, u.wcs, u.rooms.length], ['Apt B', true, 0, 1, 1, 2]);
}
plans();
if (process.argv.includes('--plans')) {
  console.log('Room labels, compact mode, entrance level and basement passed.');
  process.exit(0);
}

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
  async function fitUnit(id) {
    const scale = await (await until(() => sf.navigation.view?.scale)).jsonValue();
    await click('fit');
    const [factor, shown, visible] = await (await until(() => {
      const n = sf.navigation, v = n.view;
      if (!v || !n.detail) return;
      const home = n.inspect ?? n.room.home;
      const rooms = n.plan.units.size > 1 ? n.plan.units.get(home).rooms : [n.room];
      return [v.scale, home, rooms.every(r => r.loops.every(loop => loop.every(([x, z]) =>
        Math.abs(x - v.x) * v.scale < v.w / 2 && Math.abs(z - v.z) * v.scale < v.h / 2)))];
    })).jsonValue();
    assert.equal(shown, id);
    assert(visible && factor >= scale, 'apartment clipped or zoomed out');
    assert.equal(await nav.locator('[data-act=fit]').innerText(), 'Full floor');
    return scale;
  }
  async function compact() {
    const b = await nav.boundingBox(), height = p.viewportSize().height;
    assert(b.x >= 0 && b.x <= 18 && b.y >= 0 && b.width <= 180 && b.height <= 170);
    const bottom = b.y + b.height;
    assert(height - bottom <= 40 && bottom <= (await p.locator('#credit').boundingBox()).y);
  }
  await compact();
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
    const [id, room] = await p.evaluate(async upper => {
      const [x, z] = upper ? [34.19, -41.62] : [10.28, -79.12];
      const i = sf.inside.stock.recs.findIndex(r => Math.hypot(r.o[0] - x, r.o[1] - z) < .09);
      if (i < 0) throw Error('Test building missing');
      const front = await sf.inside.spot(i, { home: upper ? 5 : 0 }, true);
      let s = front;
      if (upper) {
        // The bathroom can move when partitioning changes. Find a clear
        // spot IN that bathroom, independently of the map's room label.
        const house = sf.inside.houses.get(i), walk = house.ways;
        const bath = [...house.rooms.values()].find(r => r.home === 5 && r.k === 1 && r.name === 'bath');
        if (!bath) throw Error('No upstairs bathroom for apartment 5');
        const door = walk.doors.find(d => d.a === bath.id || d.b === bath.id);
        const [tx, tz] = walk.toWorld(...door.at);
        const pts = bath.loops.flat().map(q => walk.toPlan(...q));
        const xs = pts.map(q => q[0]), zs = pts.map(q => q[1]);
        s = null;
        for (let x = Math.min(...xs) + .32; !s && x < Math.max(...xs); x += .1)
          for (let z = Math.min(...zs) + .32; z < Math.max(...zs); z += .1) {
            if (walk.free(x, z, door.y + .02, .32)?.room !== bath.id) continue;
            const at = walk.toWorld(x, z);
            if (Math.hypot(at[0] - tx, at[1] - tz) < .8) continue;
            const y = sf.inside.walker.base(house) + door.y + 1.68;
            s = { at, y, look: [tx, y - .2, tz], room: bath.id };
            break;
          }
        if (!s) throw Error('No clear standing spot in the upstairs bathroom');
      }
      const c = sf.controls;
      c.free(); sf.inside.walker.leave(); sf.inside.aimAt(i, s);
      sf.setView({ ...s, fov: 56 }); c.setMode('walk');
      return [i, s.room];
    }, upper);
    await until(() => sf.exit.on && sf.navigation.plan && sf.controls.shoulder?.driver && sf.inside.walker.h);
    await compact();
    await key('m');
    // Read the marker and transform together. ResizeObserver can
    // invalidate the view between two Playwright calls.
    const a = await (await until(() => {
      const n = sf.navigation, v = n.view, b = n.scene.getBoundingClientRect(), arrow = n.you.getBoundingClientRect();
      const r = sf.inside.walker.h.rooms.get(sf.inside.walker.room), eye = sf.controls.cam.position;
      if (n.mode !== 'map' || !v || n.room !== r || !r || v.w !== n.scene.clientWidth || v.h !== n.scene.clientHeight) return;
      return [r.k, n.level.textContent, n.label.textContent,
        arrow.x + arrow.width / 2 - b.x - b.width / 2 - (eye.x - v.x) * v.scale,
        arrow.y + arrow.height / 2 - b.y - b.height / 2 - (eye.z - v.z) * v.scale, r.id, r.home, r.name];
    })).jsonValue();
    assert.equal(a[5], room, 'standing in a different room');
    if (upper) assert.deepEqual(a.slice(6), [5, 'bath']);
    assert.equal(a[1], a[0] < 0 ? 'Basement ' + -a[0] : 'Floor ' + (a[0] + 1));
    assert(a[2] && !/^(Small|Big)$/.test(a[2]));
    assert(Math.abs(a[3]) < 1.6 && Math.abs(a[4]) < 1.6, 'marker moved away from player');
    if (!upper) {
      const unit = nav.locator('.where i');
      assert.equal(await unit.innerText(), 'Apt A');
      const [baths, entries, px, py] = await (await until(() => {
        const n = sf.navigation, { units, doors } = n.plan, v = n.view;
        if (!v) return;
        const box = n.scene.getBoundingClientRect(), [x, z] = units.get(1).at;
        return [Array.from(units.values(), u => u.rooms.filter(r => r.name === 'bath').length),
          doors.filter(d => d.entry).length, box.x + box.width / 2 + (x - v.x) * v.scale,
          box.y + box.height / 2 + (z - v.z) * v.scale];
      })).jsonValue();
      assert.deepEqual(baths, [2, 2]); assert.equal(entries, 2);
      await p.mouse.click(px, py);
      await until(() => sf.navigation.inspect === 1);
      assert.equal(await unit.innerText(), 'Apt A', 'inspecting a neighbor moved the player');
      assert.equal(await nav.locator('[data-act=unit]').innerText(), 'Back to me');
      const floor = await fitUnit(1);
      assert.equal(await unit.innerText(), 'Apt A');
      await click('fit');
      await until(() => sf.navigation.view && !sf.navigation.detail);
      assert.deepEqual(await p.evaluate(() => [sf.navigation.inspect, sf.navigation.view.scale]), [1, floor]);
      await fitUnit(1);
      await click('unit'); await until(() => sf.navigation.inspect === null);
      assert(await p.evaluate(() => sf.navigation.detail?.rooms.every(r => r.home === 0)));
      await click('unit'); await until(() => sf.navigation.inspect === 1);
    }
    await key('Escape'); await until(() => !sf.navigation.mode);
    assert.deepEqual(await p.evaluate(() => [sf.navigation.inspect, sf.navigation.detail]), [null, null]);
    assert(await p.evaluate(() => sf.exit.on));
    if (upper) {
      assert.equal(a[1], 'Floor 2'); assert.equal(a[2], 'Bathroom');
      await p.setViewportSize({ width: 390, height: 780 });
      await compact();
      await key('m'); await until(() => sf.navigation.mode === 'map' && sf.navigation.view);
      await fitUnit(5);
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
  console.log('Compact map, key guide, fly-to, apartments, room, arrow, floor and exit passed.');
} finally {
  try { await context?.close(); } finally { await browser?.close(); }
}
