// Clicks on one of everything through real mouse events and checks what gets selected. node tools/clicktest.mjs [case,case...]   Pictures go to .cache/shots/sel-*.jpg
// With "pagoda --delay-town", leave a distant city file in transit
// until the pagoda has been clicked. Its own outline is already here.
import { chromium } from 'playwright';
import { SECTIONS } from '../src/world/town/record.js';
const delay = process.argv.includes('--delay-town');
if (delay && process.argv[2] !== 'pagoda') throw Error('Use pagoda --delay-town');
let release, held = false;
const only = process.argv[2]?.split(','), b = await chromium.launch({ channel: 'chromium', headless: true, args: ['--use-angle=d3d11', '--ignore-gpu-blocklist', '--sf-click-test=' + process.pid] });
try {
  const p = await b.newPage({ viewport: { width: 1600, height: 900 } }), errs = [];
  let where = 'start';
  p.on('pageerror', e => {
    console.log('ERR', where, e.stack || e.message);
    errs.push(e.message.slice(0, 300));
  });
  if (delay) {
    const wait = new Promise(ok => { release = ok; });
    await p.context().route(url => url.pathname.endsWith('/world/homes/' + (SECTIONS - 1) + '.bin'), async r => {
      held = true;
      await wait;
      await r.continue().catch(() => {});
    });
  }
  await p.goto((process.env.SF_PAGE ?? 'http://localhost:5211') + '/'); await p.waitForFunction(() => window.sf?.controls || window.sf?.failed, null, { timeout: 100000 }); await p.waitForTimeout(1200);
  // On a busy computer the houses come a minute or two after the first picture. What is not there cannot be clicked (1 January: a hill without Coit Tower).
  if (!delay) await p.evaluate(() => Promise.race([sf.whole, new Promise(ok => setTimeout(ok, 180000))]));
  // view: where to stand. at: the world point to click (or a function that finds it when the time comes). off: miss by this many pixels.
  const CASES = {
    house: { view: 'corner', at: () => { const r = sf.houses.find(r => r.no == 2310 && /HYDE/i.test(r.st)); return [r.o[0] + 4, r.y + r.h - 2.4, r.o[1] + 1]; }, want: /^(?:Hyde|Lombard) Street\b/ }, tree: { view: 'corner', at: () => { const F = sf.dress.trees.forest, { step = 12, foot = 1 } = F.columns ?? {}, c = sf.engine.camera; let b = null, bd = 1e9; for (let i = 0; i < F.n; i++) { const x = F.C[i * 4], z = F.C[i * 4 + 2]; if (Math.abs(x + 25) > 60 || Math.abs(z + 60) > 60) continue; const y = F.D[i * step + foot], v = new sf.THREE.Vector3(x, y + (F.C[i * 4 + 1] - y) * 1.3, z), d = Math.abs(v.distanceTo(c.position) - 14 - 9 * window.__try), q = v.clone().project(c); if (Math.abs(q.x) < 0.8 && Math.abs(q.y) < 0.8 && q.z > 0 && q.z < 1 && d < bd) { bd = d; b = [v.x, v.y, v.z]; } } return b; }, want: /^(?!.*Street).*(plane|tree|fig|box|bay|plum|olive|Shrub|magnolia|privet|pine)/i },
    bed: { view: { at: [97, -72], h: 4, look: [80, 66, -67], fov: 45 }, at: () => { const c = sf.engine.camera, d = new sf.THREE.Vector3(0, -0.1, 0.5).unproject(c).sub(c.position).normalize(); return c.position.clone().addScaledVector(d, 6).toArray(); }, want: /Hydrangeas/ },
    alcatraz: { view: 'alcatraz', at: [-300, 30, -2790], want: /Alcatraz/ }, golden: { view: 'marina', at: [-5144.5, 150, -1358], want: /Golden Gate/ }, coit: { there: 'coit', view: { at: [900, -60], y: 120, look: [1206, 110, -104], fov: 30 }, at: [1206, 125, -104], want: /Coit/ }, pyramid: { there: 'transamerica', view: 'skyline', at: [1479.6, 136, 693.4], want: /Pyramid/ },
    pagoda: { view: { at: [-880, 1790], h: 1.8, look: [-896.6, 58, 1828], fov: 55 }, at: [-896.6, 57.2, 1821.6], want: /Peace Pagoda/ },
    ship: { view: { at: [-150, -760], y: 30, look: [-265, 8, -917], fov: 40 }, at: [-268, 5, -920], want: /Balclutha/ }, ferry: { view: () => { const o = sf.dress.boats.boats.find(o => o.name === 'ferry 1'); return { at: [o.x + 60, o.z + 60], y: 20, look: [o.x, 4, o.z], fov: 40 }; }, at: () => { const o = sf.dress.boats.boats.find(o => o.name === 'ferry 1'); return [o.x, 4, o.z]; }, want: /Ferry/ },
    // Somebody who is out near the crooked block, from the simulated day: the card says who they are, how old, and what they are about.
    person: { view: async () => { sf.setView('crooked'); /* people exist only within 1.1 km of the camera, and the case before may have left it out on the bay */ const R = sf.dress.people.residents; let l = []; for (let k = 0; k < 40 && !(l = (await R.near(2, -62, 60, 60)).filter(q => Number.isFinite(R.F.x[q.slot]))).length; k++) await new Promise(f => setTimeout(f, 250)); /* the neighbourhood's day has to arrive first */ const q = l[window.__try * 3 % l.length], F = R.F; window.__q = q.slot; return { at: [F.x[q.slot] - 4, F.z[q.slot] + 2.5], h: 1.7, look: [F.x[q.slot], F.y[q.slot] + 1, F.z[q.slot]], fov: 45 }; }, at: () => { const F = sf.dress.people.residents.F, i = window.__q; return [F.x[i], F.y[i] + 1.1, F.z[i]]; }, want: /^[A-Z][^:,]*, \d+: .{12}/ },
    sign: { view: () => { const o = [...sf.things.cells.values()].flat().find(o => /sign/i.test(o.name()[0]) && Math.hypot(o.x + 8, o.z + 55) < 40); window.__s = o; return { at: [o.x + 5, o.z + 4], h: 1.7, look: [o.x, o.y1 - 0.5, o.z], fov: 50 }; }, at: () => [window.__s.x, window.__s.y0 + 1.2, window.__s.z], off: [3, 0], want: /sign/i },
    car: { view: () => { const o = [...sf.things.cells.values()].flat().find(o => o.box && Math.hypot(o.x + 25, o.z + 120) < 40); window.__c = o; return { at: [o.x + 5, o.z + 5], h: 2, look: [o.x, o.y0 + 0.8, o.z], fov: 50 }; }, at: () => [window.__c.x, window.__c.y0 + 0.9, window.__c.z], want: /Parked/ },
    // On Anza Street, looking toward Wood Street. The front door must show its street without a house number.
    far: { view: { at: [-2598.5, 2309.2], y: 82, look: [-2539.3, 84.4, 2299.4], fov: 62 }, part: [0.369, 0.489], want: /^Front door: Wood Street$/ }, farcar: { view: { at: [-2598.5, 2309.2], y: 82, look: [-2539.3, 84.4, 2299.4], fov: 62 }, part: [0.287, 0.525], want: /Parked/ },
    sky: { view: 'corner', at: [-19, 300, -260], want: /^nothing$/ }, road: { view: 'corner', at: () => [-14, sf.groundAt(-14, -53), -53], want: /^nothing$/ },
  };
  let bad = 0; for (const [n, c] of Object.entries(CASES)) {
    if (only && !only.includes(n)) continue;
    where = n;
    let got, x, y, tries = 0; for (let k = 0; k < 4 && !c.want.test(got ?? ''); k++) { tries++; // something may be passing or standing in front: try again, or another one
      await p.evaluate(async ([v, k]) => { window.__try = k; sf.select.clear(); sf.setView(v.startsWith('(') ? await (0, eval)(v)() : JSON.parse(v)); }, [typeof c.view === 'function' ? `(${c.view})` : JSON.stringify(c.view), k]); await p.waitForTimeout(k ? 1500 : 800);
      // A famous building comes by itself once it is large enough in the picture
      if (c.there) await p.waitForFunction(id => { const w = sf.dress.landmarks.works?.list.find(w => w.id === id); return w?.near?.state === 'here' || w?.far?.state === 'here'; }, c.there, { timeout: 90000 }).catch(() => console.log('     ', n, 'has not come'));
      if (delay && !k) {
        await p.waitForFunction(() => sf.town.lots.length >= 2 && sf.dress.landmarks.works?.list.find(w => w.id === 'peace-pagoda')?.near?.state === 'here', null, { timeout: 60000 });
        if (!held) throw Error('The distant file was not delayed');
      }
      if (c.part) { await p.waitForTimeout(1500); [x, y] = [c.part[0] * 1600, c.part[1] * 900]; } else [x, y] = await p.evaluate(a => { const q = a.startsWith('(') ? (0, eval)(a)() : JSON.parse(a), v = new sf.THREE.Vector3(...q).project(sf.engine.camera); return [(v.x + 1) / 2 * innerWidth, (1 - v.y) / 2 * innerHeight]; }, typeof c.at === 'function' ? `(${c.at})` : JSON.stringify(c.at));
      await p.mouse.click(x + (c.off?.[0] || 0), y + (c.off?.[1] || 0)); await p.waitForTimeout(400); await p.waitForFunction(() => !sf.select.item || sf.select.item.title.trim(), null, { timeout: 3000 }).catch(() => {}); /* people's cards come from a helper */ got = await p.evaluate(() => sf.select.item ? `${sf.select.item.title}: ${(sf.select.item.text || '').replace(/\n/g, ', ')}` : 'nothing'); }
    const ok = c.want.test(got); if (!ok) bad++; console.log(ok ? 'ok  ' : 'FAIL', n.padEnd(9), got, `(${x.toFixed(0)}, ${y.toFixed(0)})`, tries > 1 ? `at try ${tries}` : ''); /* more than one try now and then is somebody walking past; often the same one is a fault (flowers over the edge of their bed, 26 December) */ await p.screenshot({ path: `.cache/shots/sel-${n}.jpg`, type: 'jpeg', quality: 85 });
  }
  console.log(bad ? `${bad} failed` : 'all ok', errs.length ? errs : '');
  if (bad || errs.length) process.exitCode = 1;
} finally {
  release?.();
  try { await Promise.all(b.contexts().map(c => c.close())); } finally { await b.close(); }
}
