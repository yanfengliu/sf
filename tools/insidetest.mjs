// Goes into buildings the way a visitor does and out again in every way there is, with real clicks and keys.   node tools/insidetest.mjs [case,case...]   Pictures go to .cache/shots/out-*.jpg
import { chromium } from 'playwright';
const only = process.argv[2]?.split(','), errs = [];
let b, context;
try {
  b = await chromium.launch({ channel: 'chromium', headless: true, args: ['--sf-inside-test=' + process.pid, '--use-angle=d3d11', '--ignore-gpu-blocklist'] });
  context = await b.newContext({ viewport: { width: 1600, height: 900 } });
  const p = await context.newPage();
  p.on('pageerror', e => errs.push(e.message.slice(0, 300)));
  await visits(p);
} finally {
  try { await context?.close(); } finally { await b?.close(); }
}

// The GL camera takes a different subpixel sample on every draw. The
// button must stay still while the player and its anchor are stationary.
// Count distinct renders so skipped display callbacks cannot mask motion.
async function travelOfLabel(p, count) {
  return p.evaluate(count => new Promise(resolve => {
    const el = document.querySelector('#card button'), e = sf.engine;
    const xs = [], ys = [], start = performance.now();
    let last = e.frameNo;
    function measure() {
      if (last !== e.frameNo) {
        const rect = el.getBoundingClientRect();
        if (rect.width && rect.height) { xs.push(rect.x); ys.push(rect.y); }
        last = e.frameNo;
      }
      if (xs.length === count || performance.now() - start > 6000) {
        const span = a => a.length < count ? Infinity : Math.max(...a) - Math.min(...a);
        resolve({ x: span(xs), y: span(ys) });
      } else requestAnimationFrame(measure);
    }
    requestAnimationFrame(measure);
  }), count);
}

// Separate the first draw, the return of control and the fade.
// The full test also waits for a stable label and saves pictures.
async function watchTravel(p, entering) {
  await p.evaluate(entering => {
    const button = document.querySelector(entering ? '#card button' : '#out');
    window.__travel = null;
    button?.addEventListener('click', () => {
      const start = performance.now(), w = sf.inside.walker, gaps = [];
      let frame = sf.engine.frameNo, previous = start, first, ready, reveal;
      function check() {
        const now = performance.now(), ms = Math.round(now - start);
        if (sf.engine.frameNo !== frame) {
          frame = sf.engine.frameNo;
          gaps.push(now - previous);
          previous = now;
          first ??= ms;
          const reached = !!sf.exit.h === entering;
          if (reached) ready ??= ms;
          // On exit, a still of the room covers the first outdoor draws.
          if (!entering && reached && sf.exit.held < 0) reveal ??= ms;
          if (reached && !sf.controls.trip && !w.going && (entering || sf.exit.sheet.hidden)) {
            gaps.sort((a, b) => a - b);
            window.__travel = {
              first, [entering ? 'inside' : 'outside']: ready, reveal, settled: ms, frames: gaps.length,
              p95: Math.round(gaps[Math.ceil(gaps.length * .95) - 1]),
              longest: Math.round(gaps.at(-1))
            };
            return;
          }
        }
        if (ms < 60000) requestAnimationFrame(check);
      }
      requestAnimationFrame(check);
    }, { capture: true, once: true });
  }, entering);
}

async function visits(p) {
await p.goto((process.env.SF_PAGE ?? 'http://localhost:5211') + '/'); await p.waitForFunction(() => window.sf?.inside?.open && sf.exit || window.sf?.failed, null, { timeout: 100000 });
const HYDE = "sf.houses.find(r => r.no == 2310 && /HYDE/i.test(r.st))", near = (a, b, d) => Math.hypot(...a.map((v, i) => v - b[i])) < d;
// from: where the visitor is before. house: which one. in: how they get in. out: what they press. want: where that has to lead
const CASES = {
  button: { from: 'corner', house: HYDE, out: 'button', want: (s, f) => near(s.at, f.at, 1) && s.mode === 'fly' }, // back to the view one came from
  escape: { from: { at: [-8, -60], h: 1.68, look: [2, 88, -72], fov: 60, foot: true }, house: HYDE, walk: true, out: 'Escape', want: s => s.mode === 'walk' && s.far < 9 }, // onto the pavement
  fly: { from: 'corner', house: HYDE, out: 'f', want: s => s.mode === 'fly' && s.far < 100 },
  number: { from: 'corner', house: HYDE, out: '8', want: s => near(s.at, [230, 200, 150], 2) && s.mode === 'fly' }, // to a place far away, not through the roof
  door: { from: { at: [-8, -60], h: 1.68, look: [2, 88, -72], fov: 60, foot: true }, house: HYDE, walk: true, out: 'door', want: s => s.mode === 'walk' && s.far < 9 }, // a click on the front door from inside, then the button on its label; before that one on a wall, which means nothing
  // elsewhere, straight into a room: about: where to look for a house; tall: the highest one there; work: a shop or an office. Leading back: the view one had before, or the front of the house
  shop: { from: { at: [1010, 420], h: 14, look: [1060, 30, 470], fov: 60 }, about: [1060, 470], work: true, out: 'button', want: s => s.mode === 'fly' && s.far < 120 },
  tall: { from: { at: [330, 330], h: 40, look: [420, 90, 420], fov: 60 }, about: [420, 420], tall: true, out: 'Escape', want: s => s.mode === 'fly' && s.far < 320 },
  sunset: { from: { at: [-5200, 4300], h: 12, look: [-5250, 40, 4350], fov: 60 }, about: [-5250, 4350], out: 'button', want: s => s.mode === 'fly' && s.far < 120 },
  far: { from: 'aerial', house: "sf.houses.filter(r => r.un === 1 && Math.hypot(r.o[0] - 60, r.o[1] + 160) < 60)[0]", out: 'Escape', want: (s, f) => near(s.at, f.at, 1) || s.far < 100 },
};
CASES.first = { ...CASES.door, first: true };
const state = () => p.evaluate(() => { const c = sf.controls, q = c.cam.position, h = sf.exit.where(), o = window.__house, m = o.ring ? [o.o[0], o.o[1]] : [0, 0], S = sf.solids.inside(q.x, q.z); let far = 1e9; if (window.__door) far = Math.hypot(q.x - window.__door[0], q.z - window.__door[1]); return { mode: c.mode, trip: !!c.trip, inside: h ? h.i : null, wall: !!S && S.top > q.y, at: [q.x, q.y, q.z].map(v => +v.toFixed(2)), far: +far.toFixed(1), house: +Math.hypot(q.x - m[0], q.z - m[1]).toFixed(1), button: getComputedStyle(document.getElementById('out')).visibility === 'visible' }; });
let bad = 0; for (const [n, c] of Object.entries(CASES)) {
  if (only && !only.includes(n)) continue; const why = [];
  await p.evaluate(([v, h, foot]) => { sf.select.clear(); sf.controls.free(); sf.setView(v); if (foot) sf.controls.setMode('walk'); window.__house = h ? (0, eval)(h) : { o: [0, 0] }; window.__door = null; }, [c.from, c.house, !!c.from.foot]); await p.waitForTimeout(700); const from = await state(); if (from.button) why.push('the button shows outside');
  const t0 = Date.now(); if (c.about) { // a house near a place, by where it stands
    const where = await p.evaluate(async ([[x, z], tall, work]) => { const I = sf.inside, end = Date.now() + 25000; for (;;) { const seen = new Map(); for (let r = 0; r < (tall ? 130 : 60); r += 4) for (let a = 0; a < 6.28; a += 4 / Math.max(4, r)) { const X = x + Math.sin(a) * r, Z = z + Math.cos(a) * r, i = I.houseAt(X, Z); if (i < 0 || seen.has(i)) continue; const S = sf.solids.inside(X, Z); seen.set(i, [tall ? (S ? S.top - sf.groundAt(X, Z) : 0) : 1000 - r, X, Z, i]); } for (const best of [...seen.values()].sort((a, b) => b[0] - a[0]).slice(0, 12)) { window.__house = { o: [best[1], best[2]] }; const ok = work ? await I.walker.workAt(best[1], best[2]) : await I.walker.homeAt(best[1], best[2], tall ? 40 : 0); if (ok) return { ok, at: best.slice(1).map(v => Math.round(v)), high: tall ? Math.round(best[0]) : undefined }; } if (Date.now() > end) return null; await new Promise(f => setTimeout(f, 500)); } }, [c.about, !!c.tall, !!c.work]); if (!where?.ok) why.push(`no way in: ${JSON.stringify(where)}`); await p.waitForFunction(() => sf.exit.h && !sf.controls.trip && !sf.inside.walker.going, null, { timeout: 45000 }).catch(() => why.push('never got in'));
    await p.evaluate(() => { const h = sf.exit.h, d = h && sf.exit.door(h); window.__door = d ? [d.x, d.z] : null; }); if (c.tall) console.log('  the tall house:', JSON.stringify(where));
  } else if (c.walk) { // on foot to the door, then in with W
    if (c.first) await p.keyboard.press('c');
    const ok = await p.evaluate(async deep => { let i = sf.homes.recs.indexOf(window.__house); await sf.inside.spot(i, { home: 0 }, true); if (deep) for (const [k, r] of sf.homes.recs.map((r, k) => [k, r]).filter(([, r]) => r.o && Math.hypot(r.o[0] + 8, r.o[1] + 60) < 170).slice(0, 60)) { await sf.inside.spot(k, { home: 0 }, true); const h = sf.inside.houses.get(k), g = h?.ways?.gates[0]; if (!g) continue; const rooms = [0.7, 1.3, 1.9, 2.5, 3.1].map(d => { const [x, z] = h.ways.toWorld(g.at[0] + g.n[0] * (g.reach + d), g.at[1] + g.n[1] * (g.reach + d)); return sf.inside.at({ x, y: h.y + g.y + 1.6, z }); }); if (rooms.every(q => q && q === rooms[0])) { i = k; window.__house = r; break; } } const W = sf.inside.houses.get(i).ways, g = W.gates[0], [x, z] = W.toWorld(g.at[0] - g.n[0] * (g.reach + 1.6), g.at[1] - g.n[1] * (g.reach + 1.6)), [a, b] = W.toWorld(...g.at); window.__door = [a, b]; sf.setView({ at: [x, z], h: 1.68, look: [a, sf.groundAt(x, z) + 1.6, b], fov: 60 }); return true; }, c.out === 'door'); await p.waitForTimeout(2500); await p.keyboard.down('w'); await p.waitForFunction(() => sf.exit.h, null, { timeout: 15000 }).catch(() => why.push('could not walk in')); if (c.out === 'door') await p.waitForFunction(() => Math.hypot(sf.controls.cam.position.x - window.__door[0], sf.controls.cam.position.z - window.__door[1]) > 2.2, null, { timeout: 6000 }).catch(() => {}); else await p.waitForTimeout(500); await p.keyboard.up('w'); await p.waitForTimeout(400); void ok;
  } else { // a label with a button, as after a click on the house
    await p.evaluate(() => { sf.select.mark(sf.select.house({ id: window.__house.id })); });
    await p.waitForTimeout(250);
    const span = await travelOfLabel(p, 16);
    if (Math.max(span.x, span.y) > 0.1) why.push(`entry label moved by ${span.x.toFixed(2)}, ${span.y.toFixed(2)} px`);
    await watchTravel(p, true);
    const clicked = await p.click('#card button', { timeout: 4000 }).then(() => true, e => {
      why.push('entry click failed: ' + e.message.replace(/\s+/g, ' ').slice(0, 320));
      return false;
    });
    if (clicked) {
      await p.waitForFunction(() => window.__travel, null, { timeout: 60000 }).catch(() => why.push('no settled indoor frame'));
      console.log('  button entry (ms)', JSON.stringify(await p.evaluate(() => window.__travel)));
    }
    await p.evaluate(() => { const h = sf.exit.h, d = h && sf.exit.door(h); window.__door = d ? [d.x, d.z] : null; });
  } const light = await p.evaluate(() => new Promise(ok => { const c = document.createElement('canvas'), g = c.getContext('2d', { willReadFrequently: true }), L = [], draw = sf.engine.draw ?? null; c.width = 32; c.height = 18; void draw; const tick = () => { g.drawImage(document.querySelector('canvas'), 0, 0, 32, 18); const d = g.getImageData(0, 0, 32, 18).data; let s = 0; for (let i = 0; i < d.length; i += 4) s += d[i] + d[i + 1] + d[i + 2]; L.push(Math.round(s / d.length * 4 / 3)); if (L.length < 40) requestAnimationFrame(tick); else ok(L); }; requestAnimationFrame(tick); })); console.log('  light after arriving:', light.join(' ')); await p.waitForTimeout(300); const inside = await state(); await p.screenshot({ path: `.cache/shots/out-${n}-1.jpg`, type: 'jpeg', quality: 85 }); if (inside.inside === null) why.push('not inside'); if (!inside.button) why.push('no button inside');
  if (c.out === 'button') await watchTravel(p, false);
  const t1 = Date.now(); if (c.out === 'button') await p.click('#out', { timeout: 4000 }).catch(() => why.push('the button cannot be clicked')); else if (c.out === 'door') { await p.mouse.click(300, 200); await p.waitForTimeout(600); const it = await p.evaluate(() => sf.select.item?.title); if (it) why.push(`the wall is ${it}`);
    const [x, y] = await p.evaluate(async first => {
      const c = sf.controls, d = sf.exit.door(sf.exit.h);
      if (first !== !!c.firstPerson || !first && !c.shoulder?.driver) throw Error('Wrong walking view');
      c.tyaw = Math.atan2(c.cam.position.x - d.x, c.cam.position.z - d.z);
      c.tpitch = -0.1;
      await new Promise(f => setTimeout(f, 700));
      // Aim from the walker, project from the display. The centre of the
      // opening is behind the player when looking over their shoulder.
      const side = first ? 0 : 0.34;
      const v = new sf.THREE.Vector3(d.x - side * d.n[1], d.y + (first ? 1.1 : 1.9), d.z + side * d.n[0]).project(sf.engine.camera);
      if (!(Math.abs(v.x) < 1 && Math.abs(v.y) < 1 && Math.abs(v.z) < 1)) throw Error('Door missing from the display');
      return [(v.x + 1) / 2 * innerWidth, (1 - v.y) / 2 * innerHeight];
    }, !!c.first);
    await p.mouse.click(x, y); await p.waitForTimeout(700); const text = await p.evaluate(() => document.querySelector('#card.on.open button')?.textContent ?? 'none'); if (text !== 'Go outside') why.push(`the label offers: ${text}, ${await p.evaluate(([x, y]) => { const c = sf.controls.cam.position, h = sf.exit.h, d = sf.exit.door(h), W = h.ways, r = v => v.map(q => +q.toFixed(2)); return JSON.stringify({ it: sf.select.item?.title, click: r([x, y]), cam: r([c.x, c.y, c.z]), door: r([d.x, d.y, d.z]), plan: r(W.toPlan(c.x, c.z)), gates: W.gates.map(g => r([...g.at, ...g.n, g.w, g.y, g.reach])), hy: h.y, turned: r([sf.controls.yaw ?? 0, sf.controls.tyaw]) }); }, [x, y])}`); await p.screenshot({ path: `.cache/shots/out-${n}-label.jpg`, type: 'jpeg', quality: 85 });
    const slid = await travelOfLabel(p, 50);
    await p.screenshot({ path: `.cache/shots/out-${n}-view.jpg`, type: 'jpeg', quality: 85 });
    console.log('  the label moves within 50 pictures by', slid.x.toFixed(2), slid.y.toFixed(2));
    if (slid.x > 3 || slid.y > 3) why.push('the label does not keep still');
    await p.click('#card button', { timeout: 3000 }).catch(e => why.push('no button on the label: ' + e.message.replace(/\s+/g, ' ').slice(0, 300)));
  } else await p.keyboard.press(c.out);
  await p.waitForTimeout(60); const first = await state(); if (first.inside !== null && c.out !== 'button') why.push('still inside after the first picture'); for (const [k, t] of [[2, 120], [3, 220], [4, 500]]) { await p.waitForTimeout(t); await p.screenshot({ path: `.cache/shots/out-${n}-${k}.jpg`, type: 'jpeg', quality: 85 }); }
  await p.waitForFunction(() => !sf.controls.trip, null, { timeout: 15000 }).catch(() => why.push('the flight does not end')); const took = (Date.now() - t1) / 1000;
  if (c.out === 'button' && !why.length) {
    await p.waitForFunction(() => window.__travel, null, { timeout: 15000 }).catch(() => why.push('no settled outdoor frame'));
    console.log('  button exit (ms)', JSON.stringify(await p.evaluate(() => window.__travel)));
  }
  await p.waitForTimeout(600); const s = await state(); await p.screenshot({ path: `.cache/shots/out-${n}-5.jpg`, type: 'jpeg', quality: 85 });
  if (c.walk && s.mode === 'walk') {
    // Coordinates alone passed even with a hedge filling the picture.
    // Check what the depth buffer actually shows at the walker's chest.
    const visible = await p.evaluate(async first => {
      const a = sf.controls.shoulder?.driver, e = sf.engine;
      if (first === !!a) return false;
      const t = a && new sf.THREE.Vector3(a.x, a.y + 1.24, a.z);
      const length = t?.distanceTo(e.camera.position), v = t?.project(e.camera);
      if (v && (Math.abs(v.x) >= 1 || Math.abs(v.y) >= 1 || Math.abs(v.z) >= 1)) return false;
      const samples = await e.pickAround(t ? (v.x + 1) / 2 : .5, t ? (v.y + 1) / 2 : .5, 4);
      return !!samples && samples.filter(([depth, , , leaf]) =>
        first ? depth === 0 || depth > 1 : !leaf && Math.abs(depth - length) < .4
      ).length >= 5;
    }, !!c.first);
    if (!visible) why.push('obstructed view on returning outside');
  }
  if (s.inside !== null) why.push('still inside'); if (s.wall) why.push('in a wall'); if (s.button) why.push('the button stays'); if (!c.want(s, from)) why.push('in the wrong place'); if (why.length) bad++; console.log(why.length ? 'FAIL' : 'ok  ', n.padEnd(7), `entry checks ${((t1 - t0) / 1000).toFixed(1)} s, exit checks ${took.toFixed(1)} s`, JSON.stringify({ mode: s.mode, at: s.at, door: s.far }), why.join('; '));
}
console.log(bad ? `${bad} failed` : 'all ok', errs.length ? errs : ''); if (bad || errs.length) process.exitCode = 1;
}
