// Are people at courts and playgrounds really playing? Opens the page as a visitor does, in real time, goes there and counts.   node tools/playtest.mjs [place,place…] [seconds,seconds…]   Pictures go to .cache/shots/play-*.jpg
import fs from 'node:fs'; import { chromium } from 'playwright';
const PLACES = { // the view, the middle and size of the place, the hour
  marble: { view: { at: [-36, 9], h: 4.2, look: [-52, 0.6, -6], fov: 66 }, at: [-54, -8], r: 34 },
  civic: { view: { at: [246, 2492], h: 5, look: [224, 1, 2478], fov: 60 }, at: [224, 2478], r: 24 },
  dolores: { view: { at: [-602, 4752], h: 5, look: [-614.8, 1, 4740], fov: 62 }, at: [-614.8, 4740], r: 24 },
};
const only = (process.argv[2] ?? 'marble').split(','), at = (process.argv[3] ?? '4,12,25').split(',').map(Number), b = await chromium.launch({ channel: 'chromium', headless: true, args: ['--use-angle=d3d11', '--ignore-gpu-blocklist'] }), p = await b.newPage({ viewport: { width: 1600, height: 900 } }), errs = []; p.on('pageerror', e => errs.push(e.message.slice(0, 300)));
await p.goto((process.env.SF_PAGE ?? 'http://localhost:5211') + '/' + (process.env.SF_HOUR ? `?t=${process.env.SF_HOUR}` : '')); const T0 = Date.now(); await p.waitForFunction(() => window.sf?.engine?.sets?.some(s => s.poses && s.tAtlas) && sf.groundAt || window.sf?.failed, null, { timeout: 100000 });
const look = () => p.evaluate(([x, z, r]) => {
  const F = sf.engine.sets.find(s => s.poses && s.tAtlas), P = sf.engine.sets.find(s => s.swings), W = 13, RING = 16, K = F.ready.length / F.people.length, out = {}; let there = 0, playing = 0, unready = 0, nothing = 0;
  for (let s = 0; s < F.top; s++) { if (!F.on[s] || !(Math.hypot(F.x[s] - x, F.z[s] - z) < r)) continue; there++; let m = -1; for (let j = 0; j < F.many[s]; j++) { const i = (s * RING + (F.head[s] + j) % RING) * W; if (F.Q[i] <= F.clock + 0.02 && F.Q[i + 1] > F.clock) m = F.Q[i + 9]; } if (m < 0) nothing++; else if (!F.can(s, m)) unready++; if (m >= 29 || F.gear[s]) playing++; const k = `${m}${m >= 0 && !F.can(s, m) ? '!' : ''}${F.gear[s] ? 'g' : ''}`; out[k] = (out[k] ?? 0) + 1; }
  const known = []; for (let m = 29; m < K; m++) { let n = 0; for (let v = 0; v < F.people.length; v++) n += F.ready[v * K + m]; known.push(Math.round(n / F.people.length * 100)); } return { clock: +F.clock.toFixed(1), work: !!F.work, there, playing, unready, nothing, balls: P?.see?.length ?? null, moves: out, known: known.join(' ') };
}, look.at);
const shoot = f => p.evaluate(() => new Promise(ok => requestAnimationFrame(() => { const c = document.createElement('canvas'), s = document.querySelector('canvas'); c.width = 1600; c.height = 900; c.getContext('2d').drawImage(s, 0, 0, 1600, 900); ok(c.toDataURL('image/jpeg', 0.88)); }))).then(d => fs.writeFileSync(f, Buffer.from(d.split(',')[1], 'base64')));
for (const n of only) { const q = PLACES[n]; look.at = [...q.at, q.r]; await p.evaluate(v => { const y = sf.groundAt(v.look[0], v.look[2]); sf.setView({ ...v, look: [v.look[0], y + v.look[1], v.look[2]] }); }, q.view); const t0 = Date.now(); for (const t of at) { await p.waitForTimeout(Math.max(0, t * 1000 - (Date.now() - t0))); console.log(n, `${t} s there, page open ${((Date.now() - T0) / 1000).toFixed(0)} s`, JSON.stringify(await look())); await shoot(`.cache/shots/play-${n}-${t}.jpg`); } }
if (errs.length) console.log('errors', errs.join(' | ')); await b.close();
