// Are people at courts, playgrounds and other places made for something really doing it? Opens the page as a visitor does, in real time, goes there and counts.   node tools/playtest.mjs [place,place…] [seconds,seconds…]   Pictures go to .cache/shots/play-*.jpg
//   SF_HOUR=11.2 SF_DAY=190 for another time. A place is a name from PLACES or a kind and a number from the list of places in play.json: skate:0, ball:3, volley, fit:2, bowls, bocce, dogs:1; tennis:12, pickleball, basketball:4, half, soccer for the courts
import fs from 'node:fs'; import { chromium } from 'playwright';
const PLACES = { // the view, the middle and size of the place, the hour
  marble: { view: { at: [-36, 9], h: 4.2, look: [-52, 0.6, -6], fov: 66 }, at: [-54, -8], r: 34 },
  civic: { view: { at: [246, 2492], h: 5, look: [224, 1, 2478], fov: 60 }, at: [224, 2478], r: 24 },
  dolores: { view: { at: [-602, 4752], h: 5, look: [-614.8, 1, 4740], fov: 62 }, at: [-614.8, 4740], r: 24 },
};
const COURTS = { tennis: 0, pickleball: 1, basketball: 2, half: 3, soccer: 5 }; // numbers as in src/world/ground/yards.js
const spot = n => { const [kind, i = 0] = n.split(':'), all = JSON.parse(fs.readFileSync('public/world/play.json')), q = (kind in COURTS ? all.courts.filter(c => c[0] === COURTS[kind]).map(c => [kind, ...c.slice(1), 'court']) : all.spots.filter(s => s[0] === kind))[+i]; if (!q) throw new Error(`no place ${n}`); const [, x, z, turn, L, W, , name] = q, c = Math.cos(turn), s = Math.sin(turn), at = (u, v) => [x + u * c - v * s, z + u * s + v * c], ball = kind === 'ball', from = ball ? at(-10, 6) : at(-Math.min(L * 0.32, 14), W / 2 + Math.min(7, 2 + L * 0.2)), to = ball ? at(L * 0.8, 0) : at(0, 0); console.log(n, name, `at ${x.toFixed(0)}, ${z.toFixed(0)}, ${L.toFixed(0)} by ${W.toFixed(0)} m`); return { view: { at: from, h: ball ? 3.4 : 2.9, look: [to[0], 0.7, to[1]], fov: 62 }, at: ball ? at(L, 0) : [x, z], r: ball ? L * 2 : Math.hypot(L, W) / 2 + 3 }; };
const only = (process.argv[2] ?? 'marble').split(','), at = (process.argv[3] ?? '4,12,25').split(',').map(Number), b = await chromium.launch({ channel: 'chromium', headless: true, args: ['--use-angle=d3d11', '--ignore-gpu-blocklist', '--sf-activity-check=' + process.pid] });
try {
const p = await b.newPage({ viewport: { width: 1600, height: 900 } }), errs = []; p.on('pageerror', e => errs.push(e.message.slice(0, 300)));
await p.goto((process.env.SF_PAGE ?? 'http://localhost:5211') + '/' + (process.env.SF_HOUR ? `?t=${process.env.SF_HOUR}${process.env.SF_DAY ? `&day=${process.env.SF_DAY}` : ''}` : '')); const T0 = Date.now(); await p.waitForFunction(() => window.sf?.engine?.sets?.some(s => s.moves && s.tAtlas && s.ready?.length) && sf.groundAt || window.sf?.failed, null, { timeout: 100000 });
if (await p.evaluate(() => !!sf.failed)) throw new Error('City failed to load');
fs.mkdirSync('.cache/shots', { recursive: true });
// Inspect every animation frame during arrival. A single photograph
// can miss seats appearing a few frames before their support.
if (only.includes('civic')) await p.evaluate(() => {
  const report = window.swingArrival = { air: 0, count: 0, steel: 0 };
  const sample = () => {
    const camera = sf.engine.camera.position;
    if (Math.hypot(camera.x - 246, camera.z - 2492) > 12) {
      requestAnimationFrame(sample);
      return;
    }
    const play = sf.engine.sets.find(o => o.swings);
    const w = sf.dress?.landmarks?.works?.list?.find(o => o.id === 'civic-center-plaza');
    const steel = (w?.far?.lines?.show ?? 0) + (w?.near?.lines?.show ?? 0);
    let count = 0;
    for (const item of play?.see ?? []) if (item[0] === play.part?.seat &&
        Math.hypot(item[4] - 224, item[6] - 2478) < 125 && item[2] > 0) count++;
    if (count && steel <= 0) report.air++;
    report.count = Math.max(report.count, count);
    report.steel = Math.max(report.steel, steel);
    requestAnimationFrame(sample);
  };
  sample();
});
const look = () => p.evaluate(([x, z, r]) => {
  const F = sf.engine.sets.find(s => s.moves && s.tAtlas && s.ready?.length), P = sf.engine.sets.find(s => s.swings), W = 13, RING = 16, K = F.ready.length / F.people.length, out = {}; let there = 0, playing = 0, unready = 0, nothing = 0;
  for (let s = 0; s < F.top; s++) {
    if (!F.on[s] || !(Math.hypot(F.x[s] - x, F.z[s] - z) < r)) continue;
    there++;
    let m = -1;
    for (let j = 0; j < F.many[s]; j++) {
      // The current movement is contiguous, with future moves pooled.
      // Older published pages have the full ring at each slot.
      const ring = s * RING + (F.head[s] + j) % RING;
      const A = F.queue && j ? F.pool : F.Q, i = !F.queue ? ring * W : j ? F.queue[ring] : s * W;
      if (A[i] <= F.clock + 0.02 && A[i + 1] > F.clock) m = A[i + 9];
    }
    if (m < 0) nothing++; else if (!F.can(s, m)) unready++; if (m >= 29 || F.gear[s]) playing++; const k = `${m}${m >= 0 && !F.can(s, m) ? '!' : ''}${F.gear[s] ? 'g' : ''}`; out[k] = (out[k] ?? 0) + 1;
  }
  const known = []; for (let m = 29; m < K; m++) { let n = 0; for (let v = 0; v < F.people.length; v++) n += F.ready[v * K + m]; known.push(Math.round(n / F.people.length * 100)); } return { clock: +F.clock.toFixed(1), work: !!F.work, there, playing, unready, nothing, balls: P?.see?.length ?? null, moves: out, known: known.join(' ') };
}, look.at);
const shoot = async (f, n = 0) => { const u = await picture(), b = Buffer.from(u.split(',')[1], 'base64'); if (b.length < 14000 && n < 12) return shoot(f, n + 1); fs.writeFileSync(f, b); }; // a frame in which the page drew nothing is black
const picture = () => p.evaluate(() => new Promise(ok => { const P = sf.engine.pFinal; P.render = function (...a) { const v = Object.getPrototypeOf(P).render.apply(P, a); if (a[1]) return v; delete P.render; const c = document.createElement('canvas'); c.width = 1600; c.height = 900; c.getContext('2d').drawImage(sf.engine.r.domElement, 0, 0, 1600, 900); ok(c.toDataURL('image/jpeg', 0.88)); return v; }; })) /* right after the page has drawn: in a frame it leaves out the canvas is empty */;
for (const n of only) { const q = PLACES[n] ?? spot(n); look.at = [...q.at, q.r]; await p.evaluate(v => { const y = sf.groundAt(v.look[0], v.look[2]); sf.setView({ ...v, look: [v.look[0], y + v.look[1], v.look[2]] }); }, q.view); const t0 = Date.now(); for (const t of at) { await p.waitForTimeout(Math.max(0, t * 1000 - (Date.now() - t0))); console.log(n, `${t} s there, page open ${((Date.now() - T0) / 1000).toFixed(0)} s`, JSON.stringify(await look())); await shoot(`.cache/shots/play-${n.replace(':', '')}-${t}.jpg`); } }
if (errs.length) throw new Error('Page errors during activity check: ' + errs.join(' | '));
if (only.includes('civic')) {
  const arrival = await p.evaluate(() => window.swingArrival);
  console.log('Civic Center swings', arrival);
  if (arrival.air) throw new Error('The swings appeared before their frame');
  if (arrival.steel > .99 && !arrival.count) throw new Error('Missing swing seats');
}
} finally {
  try { await Promise.all(b.contexts().map(c => c.close())); } finally { await b.close(); }
}
