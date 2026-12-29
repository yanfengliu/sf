// Plays with the page through real mouse and keyboard events and measures how the camera responds.
// node tools/navtest.mjs [part,part...] [url]   parts: frames speed turn pan select wheel walk trip (default: all, about a minute; separate parts can run side by side)
import { chromium } from 'playwright';
const args = process.argv.slice(2), url = args.find(a => /^http/.test(a)) || (process.env.SF_PAGE ?? 'http://localhost:5211') + '/', parts = args.find(a => !/^http/.test(a))?.split(','), on = n => !parts || parts.includes(n), W = 1600, H = 900;
let b, context;
try {
b = await chromium.launch({ channel: 'chromium', headless: true,
  args: ['--sf-nav=' + process.pid, '--use-angle=d3d11', '--ignore-gpu-blocklist', '--enable-gpu-rasterization'] });
context = await b.newContext({ viewport: { width: W, height: H } });
const p = await context.newPage(), errs = [];
p.on('console', m => { if (m.type() === 'error' && !/404/.test(m.text())) errs.push(m.text().slice(0, 300)); }); p.on('pageerror', e => errs.push(e.message.slice(0, 300)));
await p.goto(url); await p.waitForFunction(() => window.sf?.controls || window.sf?.failed, null, { timeout: 60000 }); const failed = await p.evaluate(() => sf.failed); if (failed) throw Error('City failed to load');
// The trailing camera can pull forward or lag behind at a wall.
// Sample the actual eye and the animation together after collision.
await p.evaluate(() => {
  window.rec = [];
  const update = sf.tick;
  sf.tick = function (dt, clock) {
    const c = sf.controls.cam;
    rec.push([performance.now(), dt, c.position.x, c.position.y, c.position.z, sf.controls.yaw, sf.controls.pitch, c.fov, sf.controls.shoulder?.driver?.v]);
    if (rec.length > 4000) rec.shift();
    return update.call(this, dt, clock);
  };
});
const wait = ms => p.waitForTimeout(ms), clear = () => p.evaluate(() => { rec.length = 0; }), get = () => p.evaluate(() => rec.slice()), set = v => p.evaluate(v => { sf.controls.free(); sf.setView(v); }, v), out = {};
const speeds = r => r.slice(1).map((q, i) => Math.hypot(q[2] - r[i][2], q[3] - r[i][3], q[4] - r[i][4]) / q[1]);
const drag = async (button, x, y, dx, dy, n, hold = 0) => { await p.mouse.move(x, y); await p.mouse.down({ button }); await wait(40); for (let i = 1; i <= n; i++) { await p.mouse.move(x + dx * i / n, y + dy * i / n); await wait(8); } if (hold) await wait(hold); await p.mouse.up({ button }); };
const world = (x, y) => p.evaluate(async ([x, y]) => { let d; while ((d = await sf.engine.pick(x / innerWidth, 1 - y / innerHeight)) === undefined) await new Promise(r => setTimeout(r, 5)); const c = sf.engine.camera, v = new sf.THREE.Vector3(x / innerWidth * 2 - 1, 1 - y / innerHeight * 2, 0.5).unproject(c).sub(c.position).normalize().multiplyScalar(d).add(c.position); return [v.x, v.y, v.z, c.position.x, c.position.y, c.position.z, sf.controls.yaw]; }, [x, y]);
if (on('frames')) {
await wait(1200); await clear(); await wait(1500); { const r = await get(), d = r.map(q => q[1] * 1000).sort((a, b) => a - b); out.frames = { n: r.length, median: +d[d.length >> 1].toFixed(2), p95: +d[Math.floor(d.length * 0.95)].toFixed(2), max: +d.at(-1).toFixed(2), gpu: await p.evaluate(() => +sf.pacer.gpu.toFixed(2)), cpu: await p.evaluate(() => +sf.pacer.cpu.toFixed(2)), every: await p.evaluate(() => sf.pacer.every), scale: await p.evaluate(() => sf.engine.scale) }; }
}
if (on('speed')) {
// speed at several heights, normal and fast; ramp up and stopping
out.speed = {}; for (const h of [2.4, 10, 50, 200, 800]) { await set({ at: [-30, -190], h, look: [-300, 60 + h, -2200] }); await wait(500); await p.keyboard.down('KeyW'); await wait(900); await clear(); await wait(300); const v = speeds(await get()); await p.keyboard.down('ShiftLeft'); await wait(700); await clear(); await wait(250); const f = speeds(await get()); await p.keyboard.up('ShiftLeft'); await p.keyboard.up('KeyW'); await wait(500); out.speed[h] = [v[v.length >> 1], f[f.length >> 1]].map(x => +x.toFixed(1)); }
await set({ at: [-30, -190], h: 60, look: [-300, 60, -2200] }); await wait(600); await clear(); await p.keyboard.down('KeyW'); await wait(900); await p.keyboard.up('KeyW'); await wait(900); { const r = await get(), v = speeds(r), top = Math.max(...v), i0 = v.findIndex(x => x > 0.01 * top), i9 = v.findIndex(x => x > 0.9 * top), e = v.length - 1 - [...v].reverse().findIndex(x => x > 0.9 * top), z = v.findIndex((x, i) => i > e && x < 0.05 * top); const jumps = v.slice(1).map((x, i) => Math.abs(x - v[i]) / top); out.ramp = { startMs: Math.round(r[i9][0] - r[i0][0]), stopMs: Math.round(r[z][0] - r[e][0]), biggestStep: +Math.max(...jumps).toFixed(3) }; }
}
if (on('turn')) {
// right-drag turns the view: steady hand, then a flick with coasting
await clear(); await drag('right', 800, 450, 240, 60, 30, 150); await wait(400); { const r = await get(); out.turn = { yawDeg: +((r.at(-1)[5] - r[0][5]) * 57.3).toFixed(1), pitchDeg: +((r.at(-1)[6] - r[0][6]) * 57.3).toFixed(1), movedM: +Math.hypot(r.at(-1)[2] - r[0][2], r.at(-1)[4] - r[0][4]).toFixed(2), afterReleaseDeg: +((r.at(-1)[5] - r.at(-20)[5]) * 57.3).toFixed(3) }; }
await clear(); await drag('right', 700, 450, 220, 0, 10); const at = await p.evaluate(() => sf.controls.yaw); await wait(700); out.flickCoastDeg = +(((await p.evaluate(() => sf.controls.yaw)) - at) * 57.3).toFixed(1);
}
if (on('pan')) {
// middle-drag pans: the grabbed point must stay under the cursor, looking down and at street level
out.pan = {}; for (const [n, v] of [['above', { at: [230, 150], y: 200, look: [-20, 60, -140] }], ['street', { at: [-6.5, -44], h: 2.4, look: [-42, 74, -262] }]]) { await set(v); await wait(700); const a = await world(800, 520); await clear(); await drag('middle', 800, 520, -170, 90, 40, 200); await wait(300); const b = await world(630, 610), at = await p.evaluate(([x, y, z]) => { const v = new sf.THREE.Vector3(x, y, z).project(sf.engine.camera); return [(v.x + 1) / 2 * innerWidth, (1 - v.y) / 2 * innerHeight]; }, a), r = await get(), vs = speeds(r), top = Math.max(...vs); out.pan[n] = { slipPx: +Math.hypot(at[0] - 630, at[1] - 610).toFixed(1), // how far the grabbed point ended up from the cursor
       movedM: +Math.hypot(a[3] - b[3], a[4] - b[4], a[5] - b[5]).toFixed(1), rose: +(b[4] - a[4]).toFixed(2), turnedDeg: +((b[6] - a[6]) * 57.3).toFixed(2), biggestStep: +Math.max(...vs.slice(1).map((q, i) => Math.abs(q - vs[i]) / top)).toFixed(2) }; }
}
if (on('select')) {
// left button: a drag does nothing, a click selects
await set({ at: [230, 150], y: 200, look: [-20, 60, -140] }); await wait(500); const c0 = await world(800, 450); await drag('left', 800, 450, 200, 80, 20); await wait(300); const c1 = await world(800, 450); out.leftDrag = { movedM: +Math.hypot(c0[3] - c1[3], c0[4] - c1[4], c0[5] - c1[5]).toFixed(3), turnedDeg: +((c0[6] - c1[6]) * 57.3).toFixed(3), selected: await p.evaluate(() => sf.select.item?.title || null) };
out.click = []; for (const [x, y] of [[560, 330], [980, 520], [700, 640]]) { await p.mouse.click(x, y); await wait(260); out.click.push(await p.evaluate(() => sf.select.item ? [sf.select.item.title, sf.select.item.text.replace(/\n/g, ', ')].join(': ') : null)); if (x === 980) await p.screenshot({ path: '.cache/select.png' }); } await p.keyboard.press('Escape'); await wait(80); out.escapeClears = await p.evaluate(() => !sf.select.item);
}
if (on('wheel')) {
// wheel toward a point on the ground: each notch should cover the same share of the way
await set({ at: [230, 150], y: 200, look: [-20, 60, -140] }); await wait(700); await p.mouse.move(800, 560); await wait(400); const dist = async () => { for (let i = 0; i < 12; i++) { const d = await p.evaluate(() => sf.engine.pick(0.5, 1 - 560 / 900)); if (d != null) return d; await wait(25); } /* the page may be asking the same at this moment */ }; const ds = [await dist()]; for (let i = 0; i < 6; i++) { await p.mouse.wheel(0, -100); await wait(450); ds.push(await dist()); } out.wheel = ds.map(d => Math.round(d)); await p.mouse.wheel(0, 600); await wait(700); out.wheelBack = Math.round(await dist());
}
if (on('walk')) {
// on foot: pace, eye height on the hill, walking into a house
await set({ at: [-25, -120], h: 1.7, look: [-42, 74, -262] });
await wait(300); await p.keyboard.press('KeyF');
await p.waitForFunction(() => sf.controls.shoulder?.driver && !sf.controls.drop);
async function pace() {
  await wait(900); await clear(); await wait(750);
  const r = await get();
  if (r.length < 3) throw Error('Missed the walk');
  let distance = 0, motion = 0, seconds = 0;
  for (let i = 1; i < r.length; i++) {
    distance += Math.hypot(r[i][2] - r[i - 1][2], r[i][4] - r[i - 1][4]);
    motion += r[i][8] * r[i][1];
    seconds += r[i][1];
  }
  if (!Number.isFinite(motion) || !seconds) throw Error('Missing animated walker');
  const eye = await p.evaluate(() => {
    const at = sf.controls.cam.position;
    return at.y - sf.groundAt(at.x, at.z);
  });
  return { pace: +(distance / seconds).toFixed(2), animation: +(motion / seconds).toFixed(2), eye: +eye.toFixed(2),
    bumps: +Math.max(...r.slice(2).map((q, i) => Math.abs(q[3] - 2 * r[i + 1][3] + r[i][3]) * 1000)).toFixed(1) };
}
await p.keyboard.down('KeyW');
out.walk = await pace();
await p.keyboard.up('KeyW');
// The hilly route soon runs into steps. Time the sprint on an open
// stretch of court at Alice Marble, stopping short of the net.
await set({ at: [-57, 10], h: 1.68, look: [-57, 99.58, -6], fov: 55 });
await p.keyboard.press('KeyF');
await p.waitForFunction(() => sf.controls.shoulder?.driver && !sf.controls.drop);
await p.keyboard.down('ShiftLeft'); await p.keyboard.down('KeyW');
out.run = await pace();
await p.keyboard.up('ShiftLeft'); await p.keyboard.up('KeyW');
await p.evaluate(() => { const o = sf.solids.list.filter(o => o.p.length > 3).map(o => ({ o, d: Math.hypot((o.b[0] + o.b[2]) / 2 + 25, (o.b[1] + o.b[3]) / 2 + 120) })).sort((a, b) => a.d - b.d)[0].o; const c = [(o.b[0] + o.b[2]) / 2, (o.b[1] + o.b[3]) / 2]; sf.setView({ at: [-25, -120], h: 1.7, look: [c[0], sf.groundAt(-25, -120) + 1.7, c[1]] }); }); await clear(); await p.keyboard.down('KeyW'); await p.keyboard.down('ShiftLeft'); await wait(4200); await p.keyboard.up('KeyW'); await p.keyboard.up('ShiftLeft'); out.wall = await p.evaluate(() => { const c = sf.controls.cam.position; return { insideHouse: rec.some(q => sf.solids.inside(q[2], q[4])), moved: +Math.hypot(c.x + 25, c.z + 120).toFixed(1) }; });
}
if (on('trip')) {
// trips between viewpoints
await clear(); await p.keyboard.press('Digit7'); await wait(5200); { const r = await get(), v = speeds(r), top = Math.max(...v); out.trip = { arrived: await p.evaluate(() => !sf.controls.trip), biggestStep: +Math.max(...v.slice(1).map((x, i) => Math.abs(x - v[i]) / top)).toFixed(3), mode: await p.evaluate(() => sf.controls.mode) }; }
}
for (const [k, v] of Object.entries(out)) console.log(k.padEnd(14), JSON.stringify(v)); console.log('errors', errs.length ? errs : 'none');
} finally {
  try { await context?.close(); } finally { await b?.close(); }
}
