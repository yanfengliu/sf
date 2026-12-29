// node tools/heavy.mjs gpu --as lead -- node tools/turfrooms.mjs [url]
// A hillside runs through this hallway. Plants behind the open garden
// door must remain visible, even when the house has its real floor.
import assert from 'node:assert/strict';
import { chromium } from 'playwright';
import { FLAG } from '../src/engine/materials.js';

async function compare({ ROOM, FOLIAGE }) {
  const e = sf.engine, { r, camera, gb } = e, gl = r.getContext();
  const w = gb.width, h = gb.height, turf = sf.sheets.turf, u = turf.mat.uniforms;
  const draw = r.render, under = u.uUnder, off = { value: new sf.THREE.Vector3() };
  // Store the surface without grass in the low bits. The high bit marks
  // a blade over a non-leaf surface with the room cut disabled.
  const pixels = new Uint32Array(4 * w * h), flags = new Uint8Array(w * h);
  if (!under?.value.z) throw Error('No active room footprint');
  const result = [];
  // Repeat the opaque pass in the same frame. Wind, leaf coverage,
  // camera, time of day and the room cut on the ground stay fixed.
  async function sample(label, pos, look) {
    const tips = [];
    sf.setView({ at: [pos[0], pos[2]], y: pos[1], look, fov: 60 });
    sf.step(3, 1e-6);
    r.render = function (scene, cam) {
      if (scene !== e.opaque || cam !== camera || this.getRenderTarget() !== gb) return draw.apply(this, arguments);
      const read = () => {
        r.setClearColor(0, 0); r.clear(true, true, false);
        draw.call(r, scene, cam);
        gl.readPixels(0, 0, w, h, gl.RGBA_INTEGER, gl.UNSIGNED_INT, pixels);
      };
      const visible = turf.group.visible;
      try {
        turf.group.visible = false;
        read();
        for (let i = 0; i < flags.length; i++) flags[i] = pixels[4 * i] >>> 24;
        turf.group.visible = visible;
        u.uUnder = off; read();
        let before = 0, after = 0, lost = 0, gained = 0, outside = 0;
        for (let i = 0; i < flags.length; i++) {
          const leaf = (pixels[4 * i] >>> 24) === FOLIAGE;
          if (leaf && flags[i] === ROOM) before++;
          if (leaf && flags[i] !== FOLIAGE) flags[i] |= 128;
        }
        u.uUnder = under; read();
        for (let i = 0; i < flags.length; i++) {
          const leaf = (pixels[4 * i] >>> 24) === FOLIAGE, was = flags[i], below = was & 127;
          if (leaf && below === ROOM) after++;
          if (!leaf && (was & 128)) {
            lost++;
            if (below !== ROOM) tips.push(i);
          }
          if (leaf && was < 128 && below !== FOLIAGE) gained++;
          if (leaf && below !== ROOM && below !== FOLIAGE) outside++;
        }
        // Retain the depth at any lost tips for the position check below.
        if (tips.length) { u.uUnder = off; read(); }
        result.push({ label, before, after, outside, lost, gained, tips: tips.length });
      } finally { turf.group.visible = visible; u.uUnder = under; }
    };
    try { sf.step(1, 1e-6); } finally { r.render = draw; }
    // Blades rooted under the wall can lean a few cm into view. Check
    // each tip against the same bilinear distance field as the ground
    // (foot.js, 127 units per metre), including the subpixel sample.
    if (label !== 'wall' && tips.length) throw Error('Lost planting on the ' + label);
    if (tips.length > 64) throw Error('Unexpected loss at the wall');
    for (const i of tips) {
      const x = (i % w + .5) / w, y = (Math.floor(i / w) + .5) / h;
      const d = await e.pick(x, y), q = e.view.uProj.value;
      if (!(d > 0)) throw Error('Missing blade depth');
      const at = new sf.THREE.Vector3((x * 2 - 1 + q.z) / q.x, (y * 2 - 1 + q.w) / q.y, -1)
        .normalize().applyQuaternion(camera.quaternion).multiplyScalar(d).add(camera.position);
      const b = under.value, { data, width: n } = u.tUnder.value.image;
      const X = (at.x - b.x) * b.z * n - .5, Y = (at.z - b.y) * b.z * n - .5;
      const a = Math.floor(X), c = Math.floor(Y), k = a + c * n;
      const row = j => data[j] + (data[j + 1] - data[j]) * (X - a);
      const distance = (128 - row(k) - (row(k + n) - row(k)) * (Y - c)) / 127;
      if (!(distance <= .08)) throw Error('Missing grass ' + distance + ' m from wall');
    }
  }
  await sample('hall', [-71.703, 60.227, -199.113], [-72.353, 59.827, -203.04]);
  await sample('path', [-73.05, 59.86, -206.32], [-74, 58.7, -204.75]);
  await sample('bank', [-78.2, 62, -198], [-80, 60.3, -200.8]);
  for (let k = 0; k < 16; k++) {
    sf.clock = 100 + k * .091;
    e.frameNo = k * 3;
    await sample('wall', [-78.2, 62, -198], [-77, 60.5, -202]);
  }
  return { result, error: gl.getError() };
}

const problems = [];
let browser, context, timer;
try {
  browser = await chromium.launch({ channel: 'chromium', headless: true,
    args: ['--sf-turf-rooms=' + process.pid, '--use-angle=d3d11', '--ignore-gpu-blocklist'] });
  context = await browser.newContext({ viewport: { width: 1280, height: 720 } });
  const p = await context.newPage();
  p.setDefaultTimeout(150000);
  timer = setTimeout(() => { void p.close().catch(() => {}); }, 210000);
  p.on('pageerror', e => problems.push(e.message.slice(0, 200)));
  p.on('console', m => { if (m.type() === 'error' || /GL_INVALID|INVALID_OPERATION/.test(m.text())) problems.push(m.text().slice(0, 200)); });
  await p.goto(process.argv[2] || process.env.SF_PAGE || 'http://localhost:5210/');
  await p.waitForFunction(() => window.sf?.inside?.open && sf.soft || window.sf?.failed);
  assert(!await p.evaluate(() => sf.failed));
  await p.evaluate(async () => {
    sf.controls.free();
    await sf.inside.spot(118, { home: 0 }, true);
    sf.setView({ at: [-71.703, -199.113], y: 60.227, look: [-72.353, 59.827, -203.04], fov: 60 });
  });
  await p.waitForFunction(() => sf.inside.at(sf.engine.camera.position) && sf.sheets.turf?.ready);
  // Room geometry can arrive before the next terrain update. Wait for
  // this particular house, since a neighbor can also activate uUnder.
  const start = Date.now();
  await p.waitForFunction(() => sf.inside.dug.k.split(',').includes('118') &&
    sf.sheets.turf.mat.uniforms.uUnder.value.z > 0, null, { timeout: 15000 });
  console.log('hall footprint ready after', Date.now() - start, 'ms');
  await p.waitForTimeout(1500);
  await p.evaluate(() => { sf.pacer.due = () => false; sf.engine.scale = 1; sf.resize(); });
  const { result, error } = await p.evaluate(compare, FLAG);
  assert.deepEqual(problems, []);
  assert.equal(error, 0);
  assert.equal(result.length, 19);
  const wall = result.filter(q => q.label === 'wall');
  console.log(wall.length, 'views along wall, tips checked', wall.reduce((n, q) => n + q.tips, 0));
  for (const q of result) {
    if (q.label !== 'wall') console.log(q.label, 'over the interior', q.before, 'to', q.after, 'outside', q.outside, 'lost', q.lost, 'gained', q.gained);
    assert.equal(q.after, 0);
    assert.equal(q.gained, 0);
    if (q.label === 'hall') assert.ok(q.before > 1000, 'No overlap in the control picture');
    else {
      assert.ok(q.outside > 100, 'Missing outdoor planting');
      assert.equal(q.lost, q.label === 'wall' ? q.tips : 0);
    }
  }
} finally {
  clearTimeout(timer);
  try { await context?.close(); } finally { await browser?.close(); }
}
